import { Component, computed, DestroyRef, effect, ElementRef, HostListener, inject, input, linkedSignal, model, output, signal, viewChild } from '@angular/core';
import { AbcElem, AbcVisualParams, renderAbc } from 'abcjs';
import { AudioService } from '../../services/audio.service';
import { filterScoreVoices, readVerse, transpositionOptions } from '../../services/notation';
import { Psalter, Voice, voices } from '../../services/psalter.service';
import { instrumentOptions, instruments } from '../../services/sound';
import { clampScoreZoom, ScoreHighlight, StorageService, WrappedFollowPosition } from '../../services/storage.service';
import {
  engraveOpeningUnison, engraveSharedHarmonyStems, hideDuplicateTuplets, markScoreBarlines, measureScore, prepareInlineKeySignatures,
  scoreMeasureEnds, scoreMeasureIndex, wrapScore,
} from './score-layout';
import { alignHorizontalLyrics, alignScoreLyrics } from './score-lyrics';
import { observeScorePinch } from './score-pinch';
import { HorizontalScore } from './horizontal-score';

interface ScoreAnchor {
  readonly note: number;
  readonly x: number;
  readonly y: number;
}

interface ScorePassage {
  readonly system: Element;
  readonly start: number;
  readonly middle: number;
}

interface ScoreOnset {
  readonly notehead: Element;
  readonly system: Element;
  readonly measure: number;
  readonly start: number;
}

interface ScorePlayhead {
  readonly system: Element;
  readonly measure: number;
  readonly x: number;
}

@Component({
  selector: 'app-psalter-page',
  templateUrl: './psalter-page.component.html',
  styleUrl: './psalter-page.component.scss',
  host: { '[class.compact-reader]': 'compact()', '[class.expanded-reader]': 'expanded()' },
  standalone: false,
})
export class PsalterPageComponent {
  private readonly storage = inject(StorageService);
  readonly psalter = input.required<Psalter>();
  readonly audio = inject(AudioService);
  readonly instruments = instruments;
  readonly instrumentOptions = instrumentOptions;
  readonly tab = model<'score' | 'lyrics'>('score');
  readonly hasPrevious = input(false);
  readonly hasNext = input(false);
  readonly favorite = input(false);
  readonly favoriteToggled = output<void>();
  readonly stepRequested = output<-1 | 1>();
  readonly findRequested = output<void>();
  readonly minBpm = 48;
  readonly maxBpm = 180;
  readonly bpm = linkedSignal(() => {
    const { identifier, bpm } = this.psalter();
    const saved = this.storage.psalterSetting(identifier, 'tempo');
    return saved !== undefined && saved >= this.minBpm && saved <= this.maxBpm ? saved : bpm;
  });
  readonly transposition = linkedSignal(() => {
    const saved = this.storage.psalterSetting(this.psalter().identifier, 'transposition');
    return saved !== undefined && this.keyOptions().some(option => option.shift === saved) ? saved : 0;
  });
  readonly compact = input(false);
  readonly expanded = input(false);
  readonly horizontalScore = input(false);
  readonly scoreHighlight = input<ScoreHighlight>('notes');
  readonly wrappedFollowPosition = input<WrappedFollowPosition>('center');
  readonly expandRequested = output<void>();
  readonly followPlayback = signal(this.storage.followPlayback);
  readonly followSuspended = signal(false);
  readonly activeStanza = computed(() =>
    this.followPlayback() && (this.audio.playing() || this.audio.paused()) ? this.audio.verseNumber() : 0);
  readonly scoreZoom = signal(this.storage.scoreZoom);
  readonly scoreWidth = computed(() => Math.min(100, this.scoreZoom() * 100));
  readonly keyOptions = computed(() => transpositionOptions(this.psalter().key));
  readonly voices = voices;
  readonly enabledVoices = signal<ReadonlySet<Voice>>(new Set(this.storage.soundVoices));
  readonly music = computed(() => readVerse(this.psalter(), this.transposition(), this.enabledVoices()));
  readonly scoreKeyLabel = computed(() =>
    `${this.music().key} ${this.psalter().key.endsWith('m') ? 'minor' : 'major'}`);
  readonly scoreStanzaLabel = computed(() => {
    const count = this.psalter().stanzasInScore;
    return count === 1 ? 'Stanza 1' : `Stanzas 1–${count}`;
  });
  readonly scoreVoiceLabel = computed(() => {
    const enabled = this.enabledVoices();
    if (enabled.size === voices.length) return 'Four-part harmony';
    return voices.filter(voice => enabled.has(voice)).map(voice => voice[0].toUpperCase() + voice.slice(1)).join(', ');
  });
  readonly verseCount = computed(() => Math.max(1, this.psalter().verses.length));
  readonly scrubPreview = signal<number | null>(null);
  readonly progress = computed(() => {
    const start = this.audio.segmentStart();
    const duration = this.music().duration - start;
    return Math.min(100, Math.max(0, 100 * (this.audio.position() - start) / duration));
  });
  readonly playbackLabel = computed(() => this.audio.introducing() ? 'Intro' :
    `Verse ${this.audio.verseNumber()} of ${this.verseCount()}`);
  readonly scrubValue = computed(() => this.scrubPreview() ?? this.progress());

  private readonly readerBody = viewChild<ElementRef<HTMLDivElement>>('readerBody');
  private readonly readerToolbar = viewChild<ElementRef<HTMLElement>>('readerToolbar');
  private readonly expandedHeader = viewChild<ElementRef<HTMLElement>>('expandedHeader');
  private readonly score = viewChild<ElementRef<HTMLDivElement>>('score');
  private readonly scoreViewport = viewChild<ElementRef<HTMLDivElement>>('scoreViewport');
  private readonly scoreStack = viewChild<ElementRef<HTMLDivElement>>('scoreStack');
  private readonly scorePreviews = viewChild<ElementRef<HTMLDivElement>>('scorePreviews');
  private readonly scoreFrame = viewChild<ElementRef<HTMLDivElement>>('scoreFrame');
  private readonly scoreCursor = viewChild<ElementRef<HTMLSpanElement>>('scoreCursor');
  private horizontalStrip?: HorizontalScore;
  private readonly drawnNotes = new Map<number, SVGElement>();
  private scorePassages: readonly ScorePassage[] = [];
  private scoreOnsets: readonly ScoreOnset[] = [];
  private readonly measureEnds = new WeakMap<Element, ReadonlyMap<number, Element>>();
  private activeNotes = new Set<SVGElement>();
  private playingNote?: SVGElement;
  private lastFollowTarget?: Element;
  private followTouchStart?: Touch;
  private followScrollFrame?: number;
  private followScrollDestination?: number;
  private readonly reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  private swipeStart?: PointerEvent;
  private zoomAnchor?: ScoreAnchor;
  private readonly engravingOptions = computed<AbcVisualParams>(() => ({
    responsive: 'resize',
    expandToWidest: true,
    visualTranspose: this.transposition(),
    paddingleft: 5,
    paddingright: this.music().repeatMeasures.some(Boolean) ? 16 : 5,
    paddingtop: 7,
    paddingbottom: 7,
    add_classes: true,
    minPadding: this.enabledVoices().has('soprano') ? 6 : 9,
    ariaLabel: `${this.psalter().tune}, in ${this.scoreKeyLabel()}, ${this.scoreVoiceLabel()}, ${this.scoreStanzaLabel()}`,
    afterParsing: tune => {
      prepareInlineKeySignatures(tune);
      const unisonEnd = this.music().openingUnisonEnd;
      if (unisonEnd !== undefined) engraveOpeningUnison(tune, unisonEnd, this.enabledVoices());
      if (this.psalter().sharedHarmonyStems) engraveSharedHarmonyStems(tune, this.enabledVoices());
      return filterScoreVoices(tune, this.enabledVoices());
    },
    foregroundColor: '#292c25',
    format: { vocalfont: 'Georgia 12', stretchlast: 1 },
  }));
  private readonly scoreMeasurements = computed(() => measureScore(this.music(), this.engravingOptions()));

  constructor() {
    inject(DestroyRef).onDestroy(() => this.cancelFollowScroll());
    effect(() => {
      if (!this.audio.playing()) this.scrubPreview.set(null);
    });
    effect(() => {
      this.psalter().identifier;
      const viewport = this.scoreViewport()?.nativeElement;
      if (this.horizontalScore() && viewport) viewport.scrollLeft = 0;
    });
    effect(() => {
      const score = this.score()?.nativeElement;
      this.drawnNotes.clear();
      this.scorePassages = [];
      this.scoreOnsets = [];
      if (!score || !this.enabledVoices().size) return;

      const music = this.music();
      const measurements = this.scoreMeasurements();
      const horizontal = this.horizontalScore();
      const staffwidth = horizontal
        ? measurements.barWidths.reduce((total, width) => total + width, measurements.margins)
        : measurements.overviewWidth / Math.max(1, this.scoreZoom());
      const breaks = horizontal ? [] : wrapScore(music, measurements, staffwidth);
      // abcjs writes layout styles to the host. A new engraving needs fresh sizing.
      score.removeAttribute('style');
      score.classList.remove('abcjs-container');
      const [engraved] = renderAbc(score, music.abc, {
        ...this.engravingOptions(),
        selectTypes: false,
        ...(horizontal ? { responsive: undefined, scale: 1 } : {}),
        staffwidth,
        // abcjs expects one array of zero-based bar indices per music section.
        lineBreaks: [breaks.map(end => end - 1)] as unknown as number[],
      });
      hideDuplicateTuplets(score, engraved);
      if (horizontal) {
        alignHorizontalLyrics(score, music.repeatMeasures);
        const svg = score.querySelector('svg');
        if (svg) {
          const width = svg.width.baseVal.value;
          const height = svg.height.baseVal.value;
          score.style.removeProperty('height');
          svg.setAttribute('viewBox', `0 0 ${width} ${height}`);
          svg.style.setProperty('--strip-width', `${width * this.scoreZoom()}px`);
          svg.style.setProperty('--strip-ratio', String(width / height));
        }
      } else alignScoreLyrics(score, [0, ...breaks].map(start => music.repeatMeasures[start]));
      markScoreBarlines(score, music, breaks, horizontal);
      // abcjs attaches the rendered element to each note even with tap selection disabled.
      for (const line of engraved.lines) {
        for (const staff of line.staff ?? []) {
          for (const voice of staff.voices ?? []) {
            for (const note of voice) {
              if (note.el_type !== 'note') continue;
              const element = (note as typeof note & Partial<Pick<AbcElem, 'abselem'>>).abselem;
              if (element?.type === 'note' && element.elemset[0]) this.drawnNotes.set(note.startChar, element.elemset[0]);
            }
          }
        }
      }
      const systems = new Map(Array.from(this.drawnNotes, ([character, note]) =>
        [character, note.closest('.abcjs-staff-wrapper')] as const));
      const passages: { system: Element; start: number }[] = [];
      const onsets: ScoreOnset[] = [];
      let lastOnset = -Infinity;
      // Walk playback order, including returns to the same printed system at a repeat.
      for (const { start, startChar } of [...music.notes].sort((a, b) => a.start - b.start)) {
        const system = systems.get(startChar);
        if (!system || start - lastOnset < 0.000001) continue;
        lastOnset = start;
        if (system !== passages.at(-1)?.system) passages.push({ system, start });
        const note = this.drawnNotes.get(startChar);
        const notehead = note?.querySelector('.abcjs-notehead');
        if (note && notehead) onsets.push({ notehead, system, measure: scoreMeasureIndex(note), start });
      }
      this.scoreOnsets = onsets;
      if (horizontal) this.horizontalStrip?.setEngraving(onsets);
      this.scorePassages = passages.map(({ system, start }, index) => ({
        system,
        start,
        middle: (start + (passages[index + 1]?.start ?? music.duration)) / 2,
      }));

      const anchor = this.zoomAnchor;
      this.zoomAnchor = undefined;
      const note = anchor && this.drawnNotes.get(anchor.note);
      if (note) {
        requestAnimationFrame(() => {
          if (!note.isConnected) return;
          const bounds = note.getBoundingClientRect();
          const viewport = this.scoreViewport()?.nativeElement;
          if (horizontal && viewport) viewport.scrollLeft += bounds.left - anchor.x;
          this.scrollReaderBy(bounds.top - anchor.y);
        });
      }
    });

    effect(onCleanup => {
      const viewport = this.scoreViewport()?.nativeElement;
      const frame = this.scoreFrame()?.nativeElement;
      const previews = this.scorePreviews()?.nativeElement;
      const cursor = this.scoreCursor()?.nativeElement;
      if (!viewport || !frame || !previews || !cursor) return;

      const strip = new HorizontalScore(viewport, frame, previews, cursor,
        this.readerToolbar()?.nativeElement, this.expandedHeader()?.nativeElement,
        () => this.followCurrentPosition());
      this.horizontalStrip = strip;
      strip.setEngraving(this.scoreOnsets);
      onCleanup(() => {
        this.horizontalStrip = undefined;
        strip.destroy();
      });
    });

    effect(onCleanup => {
      const viewport = this.scoreViewport()?.nativeElement;
      const frame = this.scoreFrame()?.nativeElement;
      if (!viewport || !frame) return;

      let anchor: ScoreAnchor | undefined;
      onCleanup(observeScorePinch(viewport, frame, () => this.scoreZoom(), clampScoreZoom, (x, y) => {
        this.cancelSwipe();
        anchor = this.scoreAnchorAt(x, y);
      }, zoom => this.setScoreZoom(zoom, anchor)));
    });

    effect(() => {
      const notes = this.music().notes;
      const position = this.audio.position();
      const playbackActive = this.audio.playing() || this.audio.paused();
      const mode = this.scoreHighlight();
      this.horizontalScore();
      this.scoreZoom();
      this.score();

      const active = new Set<SVGElement>();
      let latestStart = -Infinity;
      this.playingNote = undefined;
      if (playbackActive) {
        for (const note of notes) {
          if (position < note.start || position >= note.start + note.duration) continue;
          const element = this.drawnNotes.get(note.startChar);
          if (!element) continue;
          if (mode === 'notes') active.add(element);
          if (note.start > latestStart) {
            latestStart = note.start;
            this.playingNote = element;
          }
        }
      }

      for (const element of this.activeNotes) {
        if (!active.has(element)) element.classList.remove('is-playing');
      }
      for (const element of active) {
        if (!this.activeNotes.has(element)) element.classList.add('is-playing');
      }
      this.activeNotes = active;
      const playhead = playbackActive && mode !== 'notes' ? this.scorePlayhead(position) : undefined;
      this.drawScoreCursor(mode, playhead);
      this.followCurrentPosition(false, playhead);
      this.horizontalStrip?.syncHighlights(active);
      if (!playbackActive) this.followSuspended.set(false);
    });
  }

  changeFollowPlayback(event: Event): void {
    const enabled = (event.target as HTMLInputElement).checked;
    this.followPlayback.set(enabled);
    this.storage.followPlayback = enabled;
    this.followSuspended.set(false);
  }

  backToPlaying(): void {
    this.followSuspended.set(false);
    this.followCurrentPosition(true);
  }

  // Safari can deliver scroll events after playback, focus, or the browser chrome moves the page.
  @HostListener('window:touchstart', ['$event'])
  onFollowTouchStart(event: TouchEvent): void {
    const target = event.target;
    this.followTouchStart = event.touches.length === 1 && target instanceof Element &&
      !target.closest('dialog, .selection-library, .reader-toolbar, input, select') ? event.touches[0] : undefined;
  }

  @HostListener('window:touchmove', ['$event'])
  onFollowTouchMove(event: TouchEvent): void {
    const start = this.followTouchStart;
    if (!start || event.touches.length !== 1) return;
    const touch = event.touches[0];
    const vertical = Math.abs(touch.clientY - start.clientY);
    const horizontal = Math.abs(touch.clientX - start.clientX);
    const strip = start.target instanceof Element && !!start.target.closest('.horizontal-notation');
    if (touch.identifier === start.identifier && (strip ? Math.max(vertical, horizontal) > 10 : vertical > 10 && vertical > horizontal)) {
      this.followTouchStart = undefined;
      this.suspendFollowing();
    }
  }

  @HostListener('window:wheel', ['$event'])
  onFollowWheel(event: Event): void {
    if (event instanceof WheelEvent && (event.deltaY || (this.horizontalScore() && event.deltaX)) && !event.ctrlKey &&
        !(event.target instanceof Element && event.target.closest('dialog, .selection-library'))) {
      this.suspendFollowing();
    }
  }

  @HostListener('window:keydown', ['$event'])
  onFollowKey(event: KeyboardEvent): void {
    const target = event.target;
    const inStrip = target instanceof Element && target.closest('.horizontal-notation');
    const scrollsSideways = inStrip && (event.key === 'ArrowLeft' || event.key === 'ArrowRight');
    if (event.defaultPrevented || event.altKey || event.metaKey || event.ctrlKey ||
        (!scrollsSideways && !['ArrowUp', 'ArrowDown', 'PageUp', 'PageDown', 'Home', 'End', ' '].includes(event.key))) return;
    if (target instanceof Element && (target.closest('dialog, .selection-library, input, select, textarea, [contenteditable]') ||
        (event.key === ' ' && target.closest('button, [role="button"]')))) return;
    this.suspendFollowing();
  }

  private suspendFollowing(): void {
    if (this.followPlayback() && (this.audio.playing() || this.audio.paused())) {
      this.cancelFollowScroll();
      this.followSuspended.set(true);
    }
  }

  private followCurrentPosition(force = false, playhead?: ScorePlayhead): void {
    const verse = this.activeStanza();
    if (!verse || this.followSuspended()) {
      this.lastFollowTarget = undefined;
      this.cancelFollowScroll();
      return;
    }
    if (document.querySelector('dialog[open]')) return;

    const headerBottom = this.expandedHeader()?.nativeElement.getBoundingClientRect().bottom ?? 0;
    const top = Math.max(0, headerBottom) + 12;
    const bottom = (this.readerToolbar()?.nativeElement.getBoundingClientRect().top ?? window.innerHeight) - 12;
    const score = this.tab() === 'score';
    const horizontal = score && this.horizontalScore();
    if (horizontal) this.followHorizontalScore(force, playhead ?? this.scorePlayhead(this.audio.position()));
    if (score && !horizontal && this.scorePassages.length > 1 && !this.reducedMotion.matches) {
      this.cancelFollowScroll();
      this.lastFollowTarget = undefined;
      this.followScore(top, bottom);
      return;
    }

    const note = score && !horizontal ? this.playingNote : undefined;
    const target = horizontal ? this.scoreStack()?.nativeElement : score ? note?.closest('.abcjs-staff-wrapper') :
      this.readerBody()?.nativeElement.querySelector(`[data-stanza="${verse}"]`);
    if (!target) return;

    const viewportHeight = Math.max(1, bottom - top);
    let bounds = target.getBoundingClientRect();
    // A zoomed system can exceed the viewport. Keep its sounding notes visible in that case.
    if (note && bounds.height > viewportHeight) bounds = note.getBoundingClientRect();
    else if (target === this.lastFollowTarget && !force) return;

    this.lastFollowTarget = target;
    const readingBottom = bottom - Math.min(64, viewportHeight / 7);
    if (bounds.top < top) {
      if (bounds.height <= viewportHeight || bounds.bottom < bottom || force) {
        this.scrollFollowBy(bounds.top - top);
      }
    } else if (bounds.bottom > readingBottom) {
      this.scrollFollowBy(Math.min(bounds.top - top, bounds.bottom - readingBottom));
    }
  }

  private scorePlayhead(position: number): ScorePlayhead | undefined {
    if (position < 0 || !this.scoreOnsets.length) return undefined;

    const nextIndex = this.scoreOnsets.findIndex(onset => onset.start > position);
    const index = nextIndex < 0 ? this.scoreOnsets.length - 1 : Math.max(0, nextIndex - 1);
    const current = this.scoreOnsets[index];
    const next = this.scoreOnsets[index + 1];
    const centerOf = ({ notehead }: ScoreOnset) => {
      const note = notehead.getBoundingClientRect();
      return (note.left + note.right) / 2;
    };
    let x = centerOf(current);

    if (next?.system === current.system && !this.reducedMotion.matches) {
      const nextX = centerOf(next);
      // A line break or backward repeat moves the cursor when the next note begins.
      if (nextX >= x) x += (nextX - x) * Math.max(0, (position - current.start) / (next.start - current.start));
    }
    return { system: current.system, measure: current.measure, x };
  }

  private drawScoreCursor(mode: ScoreHighlight, playhead?: ScorePlayhead): void {
    const cursor = this.scoreCursor()?.nativeElement;
    const frame = this.scoreFrame()?.nativeElement;
    if (!cursor || !frame) return;

    cursor.hidden = !playhead;
    if (!playhead) return;
    const frameBounds = frame.getBoundingClientRect();
    const system = playhead.system.getBoundingClientRect();
    const scale = frameBounds.width / (frame.offsetWidth || 1) || 1;
    let left = playhead.x - 1;
    let width = '';
    if (mode === 'measure') {
      let ends = this.measureEnds.get(playhead.system);
      if (!ends) {
        ends = scoreMeasureEnds(playhead.system);
        this.measureEnds.set(playhead.system, ends);
      }
      left = ends.get(playhead.measure - 1)?.getBoundingClientRect().right ?? system.left;
      const right = ends.get(playhead.measure)?.getBoundingClientRect().right ?? system.right;
      width = `${Math.max(0, (right - left) / scale)}px`;
    }
    const x = (left - frameBounds.left) / scale;
    const y = (system.top - frameBounds.top) / scale;
    cursor.style.height = `${system.height / scale}px`;
    cursor.style.width = width;
    cursor.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  }

  private followHorizontalScore(force: boolean, playhead?: ScorePlayhead): void {
    if (playhead) this.horizontalStrip?.follow(this.audio.position(), playhead.x, force, this.reducedMotion.matches);
  }

  private followScore(top: number, bottom: number): void {
    const position = this.audio.position();
    const passages = this.scorePassages;
    if (position < 0 || bottom <= top) return;

    const nextIndex = passages.findIndex(passage => passage.start > position);
    const index = nextIndex === -1 ? passages.length - 1 : Math.max(0, nextIndex - 1);
    const current = passages[index];
    const bounds = current.system.getBoundingClientRect();
    const readingLine = top + (bottom - top) * (this.wrappedFollowPosition() === 'upper' ? 1 / 3 : 1 / 2);
    const center = (bounds.top + bounds.bottom) / 2 - readingLine;
    const beforeMiddle = position < current.middle;
    const neighbor = passages[index + (beforeMiddle ? -1 : 1)];
    let edgeTime = beforeMiddle ? 0 : this.music().duration;
    let edge = beforeMiddle ? Math.min(center, bounds.top - top) : Math.max(center, bounds.bottom - bottom);

    if (neighbor) {
      const neighborBounds = neighbor.system.getBoundingClientRect();
      const neighborCenter = (neighborBounds.top + neighborBounds.bottom) / 2 - readingLine;
      const forward = beforeMiddle ? neighborCenter <= center : neighborCenter >= center;
      // A backward repeat repositions when it starts, keeping the current line in view until then.
      edgeTime = forward ? neighbor.middle : beforeMiddle ? current.start : neighbor.start;
      edge = forward ? neighborCenter : center;
    }

    const span = Math.abs(edgeTime - current.middle);
    const fraction = span ? Math.min(1, Math.abs(position - current.middle) / span) : 0;
    let distance = center + (edge - center) * fraction;
    // At high zoom, a whole system may be taller than the reading area.
    const note = this.playingNote?.getBoundingClientRect();
    if (note) distance = Math.max(note.bottom - bottom, Math.min(distance, note.top - top));
    if (Math.abs(distance) >= 1) this.scrollReaderBy(distance);
  }

  private scrollFollowBy(amount: number): void {
    const start = window.scrollY;
    const scrollLimit = (document.scrollingElement?.scrollHeight ?? document.documentElement.scrollHeight) - window.innerHeight;
    const destination = Math.max(0, Math.min(scrollLimit, start + amount));
    const distance = destination - start;
    if (Math.abs(distance) < 2 || Math.abs(destination - (this.followScrollDestination ?? Infinity)) < 8) return;

    this.cancelFollowScroll();
    if (this.reducedMotion.matches) {
      this.scrollReaderBy(distance);
      return;
    }

    this.followScrollDestination = destination;
    const began = performance.now();
    const duration = Math.min(650, Math.max(260, Math.abs(distance) * 0.8));
    const step = (now: number) => {
      if (document.querySelector('dialog[open]')) {
        this.lastFollowTarget = undefined;
        this.cancelFollowScroll();
        return;
      }

      const progress = Math.min(1, (now - began) / duration);
      const eased = progress * progress * (3 - 2 * progress);
      this.scrollReaderBy(start + distance * eased - window.scrollY);
      if (progress < 1) this.followScrollFrame = requestAnimationFrame(step);
      else this.cancelFollowScroll();
    };
    this.followScrollFrame = requestAnimationFrame(step);
  }

  private cancelFollowScroll(): void {
    if (this.followScrollFrame !== undefined) cancelAnimationFrame(this.followScrollFrame);
    this.followScrollFrame = undefined;
    this.followScrollDestination = undefined;
  }

  private scrollReaderBy(amount: number): void {
    window.scrollBy({ top: amount, behavior: 'instant' });
  }

  beginSwipe(event: PointerEvent): void {
    const target = event.target;
    this.swipeStart = this.compact() && event.pointerType === 'touch' && event.isPrimary &&
      !(target instanceof Element && target.closest('a, button, input, select, .horizontal-score-stack'))
      ? event
      : undefined;
  }

  finishSwipe(event: PointerEvent): void {
    const start = this.swipeStart;
    this.cancelSwipe();
    if (!start || start.pointerId !== event.pointerId) return;

    const across = event.clientX - start.clientX;
    const down = event.clientY - start.clientY;
    if (Math.abs(across) < 64 || Math.abs(across) < Math.abs(down) * 1.5) return;

    if (across < 0 && this.hasNext()) this.stepRequested.emit(1);
    if (across > 0 && this.hasPrevious()) this.stepRequested.emit(-1);
  }

  cancelSwipe(): void {
    this.swipeStart = undefined;
  }

  zoomWithKeyboard(event: KeyboardEvent): void {
    if (event.ctrlKey || event.metaKey || event.altKey) return;
    const current = this.scoreZoom();
    const next = event.key === '0' ? 1 :
      event.key === '+' || event.key === '=' ? current * 1.25 :
      event.key === '-' ? current / 1.25 : undefined;
    if (next === undefined) return;

    event.preventDefault();
    const box = this.scoreViewport()!.nativeElement.getBoundingClientRect();
    const y = (Math.max(0, box.top) + Math.min(window.innerHeight, box.bottom)) / 2;
    this.setScoreZoom(next, this.scoreAnchorAt(box.left + box.width / 2, y));
  }

  private setScoreZoom(zoom: number, anchor?: ScoreAnchor): void {
    const next = Math.round(clampScoreZoom(zoom) * 100) / 100;
    if (Math.abs(next - this.scoreZoom()) < .03 && next !== 1) return;
    if (next !== this.scoreZoom()) this.suspendFollowing();
    this.zoomAnchor = next === this.scoreZoom() ? undefined : anchor;
    this.scoreZoom.set(next);
    this.storage.scoreZoom = next;
  }

  private scoreAnchorAt(x: number, y: number): ScoreAnchor | undefined {
    let nearest: ScoreAnchor | undefined;
    let distance = Infinity;
    for (const [note, element] of this.drawnNotes) {
      const bounds = element.getBoundingClientRect();
      const offset = Math.hypot(bounds.left - x, bounds.top - y);
      if (offset >= distance) continue;
      nearest = { note, x: bounds.left, y: bounds.top };
      distance = offset;
    }
    return nearest;
  }

  changeKey(event: Event): void {
    const shift = Number((event.target as HTMLSelectElement).value);
    this.transposition.set(shift);
    this.storage.savePsalterSetting(this.psalter().identifier, 'transposition', shift);
    this.audio.update(this.music(), this.bpm());
  }

  previewTempo(event: Event): void {
    this.bpm.set((event.target as HTMLInputElement).valueAsNumber);
  }

  changeTempo(event: Event): void {
    this.previewTempo(event);
    this.storage.savePsalterSetting(this.psalter().identifier, 'tempo', this.bpm());
    this.audio.update(this.music(), this.bpm());
  }

  changeInstrument(event: Event): void {
    this.audio.setInstrument((event.target as HTMLSelectElement).value);
  }

  changeReverb(event: Event): void {
    this.audio.setReverb((event.target as HTMLInputElement).valueAsNumber);
  }

  changeVoice(voice: Voice, event: Event): void {
    const enabled = new Set(this.enabledVoices());
    if ((event.target as HTMLInputElement).checked) enabled.add(voice);
    else enabled.delete(voice);
    this.enabledVoices.set(enabled);
    this.storage.soundVoices = [...enabled];

    if (enabled.size && (this.audio.playing() || this.audio.paused())) this.audio.update(this.music(), this.bpm());
    else this.audio.stop();
  }

  togglePlayback(): void {
    if (this.audio.playing()) this.audio.pause();
    else if (this.enabledVoices().size) void this.audio.play(this.psalter(), this.music(), this.bpm(), this.verseCount());
  }

  previewSeek(event: Event): void {
    this.scrubPreview.set((event.target as HTMLInputElement).valueAsNumber);
  }

  seek(event: Event): void {
    this.audio.seek((event.target as HTMLInputElement).valueAsNumber / 100);
    this.scrubPreview.set(null);
  }
}
