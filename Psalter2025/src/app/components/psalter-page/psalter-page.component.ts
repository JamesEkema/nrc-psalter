import { Component, computed, effect, ElementRef, HostListener, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { renderAbc } from 'abcjs';
import { AudioService } from '../../services/audio.service';
import { readVerse } from '../../services/notation';
import { Psalter, scanUrl } from '../../services/psalter.service';
import { instrumentOptions, instruments } from '../../services/sound';

@Component({
  selector: 'app-psalter-page',
  templateUrl: './psalter-page.component.html',
  styleUrl: './psalter-page.component.scss',
  standalone: false,
})
export class PsalterPageComponent {
  readonly psalter = input.required<Psalter>();
  readonly audio = inject(AudioService);
  readonly instruments = instruments;
  readonly instrumentOptions = instrumentOptions;
  readonly tab = signal<'score' | 'lyrics'>('score');
  readonly bpm = linkedSignal(() => this.psalter().bpm);
  readonly transposition = signal(0);
  readonly compact = signal(matchMedia('(max-width: 760px)').matches);
  readonly shifts = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  readonly music = computed(() => readVerse(this.psalter(), this.transposition(), this.compact()));
  readonly source = computed(() => `${scanUrl}/page/n${this.psalter().scanLeaf}/mode/1up`);
  readonly progress = computed(() => Math.min(1, this.audio.position() / this.music().duration));

  private readonly score = viewChild<ElementRef<HTMLDivElement>>('score');
  private readonly drawnNotes = new Map<number, SVGElement>();
  private activeNotes = new Set<SVGElement>();

  constructor() {
    effect(() => {
      const score = this.score()?.nativeElement;
      this.drawnNotes.clear();
      if (!score) return;

      const music = this.music();
      const [engraved] = renderAbc(score, music.abc, {
        responsive: 'resize',
        staffwidth: this.compact() ? 385 : 660,
        paddingleft: 5,
        paddingright: 5,
        paddingtop: 7,
        paddingbottom: 7,
        add_classes: true,
        minPadding: 6,
        ariaLabel: `${this.psalter().tune}, in ${music.key} major, four-part harmony with the first stanza`,
        foregroundColor: '#292c25',
        format: { vocalfont: 'Georgia 12' },
      });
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

  @HostListener('window:resize')
  onResize(): void {
    this.compact.set(matchMedia('(max-width: 760px)').matches);
  }

  changeKey(event: Event): void {
    this.transposition.set(Number((event.target as HTMLSelectElement).value));
    this.audio.update(this.music(), this.bpm());
  }

  changeTempo(event: Event): void {
    this.bpm.set((event.target as HTMLInputElement).valueAsNumber);
    this.audio.update(this.music(), this.bpm());
  }

  changeInstrument(event: Event): void {
    this.audio.setInstrument((event.target as HTMLSelectElement).value, this.music(), this.bpm());
  }

  changeReverb(event: Event): void {
    this.audio.setReverb((event.target as HTMLInputElement).valueAsNumber);
  }

  togglePlayback(): void {
    if (this.audio.playing()) this.audio.stop();
    else void this.audio.play(this.music(), this.bpm());
  }
}
