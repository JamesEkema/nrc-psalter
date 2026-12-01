import { Component, computed, effect, ElementRef, HostListener, inject, input, linkedSignal, signal, viewChild } from '@angular/core';
import { renderAbc } from 'abcjs';
import { AudioService } from '../../services/audio.service';
import { readVerse } from '../../services/notation';
import { Psalter, scanUrl } from '../../services/psalter.service';

@Component({
  selector: 'app-psalter-page',
  templateUrl: './psalter-page.component.html',
  styleUrl: './psalter-page.component.scss',
  standalone: false,
})
export class PsalterPageComponent {
  readonly psalter = input.required<Psalter>();
  readonly audio = inject(AudioService);
  readonly tab = signal<'score' | 'lyrics'>('score');
  readonly bpm = linkedSignal(() => this.psalter().bpm);
  readonly transposition = signal(0);
  readonly compact = signal(matchMedia('(max-width: 760px)').matches);
  readonly shifts = [-4, -3, -2, -1, 0, 1, 2, 3, 4];
  readonly music = computed(() => readVerse(this.psalter(), this.transposition(), this.compact()));
  readonly source = computed(() => `${scanUrl}/page/n${this.psalter().scanLeaf}/mode/1up`);
  readonly progress = computed(() => Math.min(1, this.audio.position() / this.music().duration));

  private readonly score = viewChild<ElementRef<HTMLDivElement>>('score');
  private drawnNotes: Element[] = [];
  private activeNote?: Element;

  constructor() {
    effect(() => {
      const score = this.score()?.nativeElement;
      if (!score) {
        this.drawnNotes = [];
        this.activeNote = undefined;
        return;
      }

      const music = this.music();
      renderAbc(score, music.abc, {
        responsive: 'resize',
        staffwidth: this.compact() ? 385 : 660,
        paddingleft: 5,
        paddingright: 5,
        paddingtop: 7,
        paddingbottom: 7,
        add_classes: true,
        minPadding: 6,
        ariaLabel: `${this.psalter().tune}, in ${music.key} major, melody with the first stanza`,
        foregroundColor: '#292c25',
        format: { vocalfont: 'Georgia 12' },
      });
      this.drawnNotes = Array.from(score.querySelectorAll('.abcjs-note'));
      this.activeNote = undefined;
    });

    effect(() => {
      const notes = this.music().notes;
      const position = this.audio.position();
      const playing = this.audio.playing();
      this.score();

      const index = playing ? notes.findIndex(note => position >= note.start && position < note.start + note.duration) : -1;
      const active = this.drawnNotes[index];
      if (active === this.activeNote) return;
      this.activeNote?.classList.remove('is-playing');
      active?.classList.add('is-playing');
      this.activeNote = active;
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

  togglePlayback(): void {
    if (this.audio.playing()) this.audio.stop();
    else void this.audio.play(this.music(), this.bpm());
  }
}
