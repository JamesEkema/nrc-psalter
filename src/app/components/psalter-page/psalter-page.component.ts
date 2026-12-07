import { Component, computed, effect, ElementRef, inject, input, linkedSignal, model, output, signal, viewChild } from '@angular/core';
import { renderAbc } from 'abcjs';
import { AudioService } from '../../services/audio.service';
import { filterScoreVoices, readVerse, transpositionOptions } from '../../services/notation';
import { Psalter, scanUrl, Voice, voices } from '../../services/psalter.service';
import { instrumentOptions, instruments } from '../../services/sound';
import { StorageService } from '../../services/storage.service';
import { alignScoreLyrics } from './score-lyrics';

@Component({
  selector: 'app-psalter-page',
  templateUrl: './psalter-page.component.html',
  styleUrl: './psalter-page.component.scss',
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
  readonly maxBpm = 160;
  readonly bpm = linkedSignal(() => this.psalter().bpm);
  readonly transposition = signal(0);
  readonly compact = input(false);
  readonly keyOptions = computed(() => transpositionOptions(this.psalter().key));
  readonly voices = voices;
  readonly enabledVoices = signal<ReadonlySet<Voice>>(new Set(this.storage.soundVoices));
  readonly music = computed(() => readVerse(this.psalter(), this.transposition(), this.compact(), this.enabledVoices()));
  readonly source = computed(() => `${scanUrl}/page/n${this.psalter().scanLeaf}/mode/1up`);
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
  readonly progress = computed(() =>
    Math.min(100, Math.max(0, 100 * this.audio.position() / this.music().duration)));
  readonly scrubValue = computed(() => this.scrubPreview() ?? this.progress());

  private readonly score = viewChild<ElementRef<HTMLDivElement>>('score');
  private readonly drawnNotes = new Map<number, SVGElement>();
  private activeNotes = new Set<SVGElement>();
  private swipeStart?: PointerEvent;

  constructor() {
    effect(() => {
      if (!this.audio.playing()) this.scrubPreview.set(null);
    });
    effect(() => {
      const score = this.score()?.nativeElement;
      const enabled = this.enabledVoices();
      this.drawnNotes.clear();
      if (!score || !enabled.size) return;

      const music = this.music();
      const [engraved] = renderAbc(score, music.abc, {
        responsive: 'resize',
        expandToWidest: true,
        visualTranspose: this.transposition(),
        staffwidth: this.compact() ? 385 : 660,
        paddingleft: 5,
        paddingright: music.repeatLyricSystems.some(Boolean) ? 16 : 5,
        paddingtop: 7,
        paddingbottom: 7,
        add_classes: true,
        minPadding: enabled.has('soprano') ? 6 : 9,
        ariaLabel: `${this.psalter().tune}, in ${music.key} major, ${this.scoreVoiceLabel()}, ${this.scoreStanzaLabel()}`,
        afterParsing: tune => filterScoreVoices(tune, enabled),
        foregroundColor: '#292c25',
        format: { vocalfont: 'Georgia 12', stretchlast: 1 },
      });
      alignScoreLyrics(score, music.repeatLyricSystems);
      for (const { absEl, svgEl } of engraved.getSelectableArray()) {
        if (absEl.type === 'note') this.drawnNotes.set(absEl.abcelem.startChar, svgEl);
      }
    });

    effect(() => {
      const notes = this.music().notes;
      const position = this.audio.position();
      const playing = this.audio.playing();
      this.score();

      const active = new Set<SVGElement>();
      if (playing) {
        for (const note of notes) {
          if (position < note.start || position >= note.start + note.duration) continue;
          const element = this.drawnNotes.get(note.startChar);
          if (element) active.add(element);
        }
      }

      for (const element of this.activeNotes) {
        if (!active.has(element)) element.classList.remove('is-playing');
      }
      for (const element of active) {
        if (!this.activeNotes.has(element)) element.classList.add('is-playing');
      }
      this.activeNotes = active;
    });
  }

  beginSwipe(event: PointerEvent): void {
    const target = event.target;
    this.swipeStart = this.compact() && event.pointerType === 'touch' && event.isPrimary &&
      !(target instanceof Element && target.closest('a, button, input, select'))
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

  changeKey(event: Event): void {
    this.transposition.set(Number((event.target as HTMLSelectElement).value));
    this.audio.update(this.music(), this.bpm());
  }

  previewTempo(event: Event): void {
    this.bpm.set((event.target as HTMLInputElement).valueAsNumber);
  }

  changeTempo(event: Event): void {
    this.previewTempo(event);
    this.audio.update(this.music(), this.bpm());
  }

  changeInstrument(event: Event): void {
    this.audio.setInstrument((event.target as HTMLSelectElement).value);
  }

  changeReverb(event: Event): void {
    this.audio.setReverb((event.target as HTMLInputElement).valueAsNumber);
  }

  changeTone(event: Event): void {
    this.audio.setTone((event.target as HTMLSelectElement).value);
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
    if (this.audio.playing()) this.audio.stop();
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
