import { inject, Injectable, NgZone, signal } from '@angular/core';
import { VerseMusic } from './notation';

@Injectable({ providedIn: 'root' })
export class AudioService {
  private readonly zone = inject(NgZone);
  private context?: AudioContext;
  private wave?: PeriodicWave;
  private verseOutput?: GainNode;
  private frame: number | undefined;
  private generation = 0;
  private startTime = 0;
  private offset = 0;
  private wholeNoteSeconds = 1;

  readonly playing = signal(false);
  readonly error = signal('');
  readonly position = signal(0);

  async play(music: VerseMusic, bpm: number): Promise<void> {
    const generation = ++this.generation;
    this.error.set('');
    try {
      this.context ??= new AudioContext();
      this.wave ??= this.context.createPeriodicWave(
        new Float32Array(5),
        new Float32Array([0, 1, 0.26, 0.13, 0.06]),
      );
      await this.context.resume();
      if (generation !== this.generation) return;
      this.schedule(music, bpm, 0);
      this.playing.set(true);
    } catch {
      if (generation !== this.generation) return;
      this.stop();
      this.error.set('Playback could not start. Tap Play verse to try again.');
    }
  }

  update(music: VerseMusic, bpm: number): void {
    if (!this.playing()) return;
    const offset = this.currentPosition();
    this.cancelSchedule();
    if (offset >= music.duration) {
      this.stop();
      return;
    }
    this.schedule(music, bpm, offset);
  }

  stop(): void {
    this.generation++;
    this.cancelSchedule();
    this.playing.set(false);
    this.position.set(0);
    this.error.set('');
  }

  private schedule(music: VerseMusic, bpm: number, offset: number): void {
    const context = this.context!;
    const output = context.createGain();
    // Leave headroom when four voices sound together, including at unisons.
    output.gain.value = 0.7;
    output.connect(context.destination);
    this.verseOutput = output;
    this.offset = offset;
    this.wholeNoteSeconds = 240 / bpm;
    this.startTime = context.currentTime + 0.025;

    for (const note of music.notes) {
      const end = note.start + note.duration;
      if (end <= offset) continue;

      const start = this.startTime + (Math.max(note.start, offset) - offset) * this.wholeNoteSeconds;
      const release = this.startTime + (end - offset) * this.wholeNoteSeconds;
      const duration = release - start;
      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.setPeriodicWave(this.wave!);
      oscillator.frequency.value = 440 * 2 ** ((note.pitch - 69) / 12);
      oscillator.connect(envelope);
      envelope.connect(output);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(0.20, start + Math.min(0.03, duration * 0.25));
      envelope.gain.setValueAtTime(0.20, release - Math.min(0.035, duration * 0.35));
      envelope.gain.linearRampToValueAtTime(0, release + 0.018);
      oscillator.start(start);
      oscillator.stop(release + 0.02);
      oscillator.onended = () => {
        oscillator.disconnect();
        envelope.disconnect();
      };
    }

    const tick = () => {
      const position = this.currentPosition();
      if (position >= music.duration) {
        this.stop();
        return;
      }
      this.position.set(position);
      this.frame = requestAnimationFrame(tick);
    };

    this.zone.runOutsideAngular(() => {
      this.frame = requestAnimationFrame(tick);
    });
  }

  private currentPosition(): number {
    return this.offset + Math.max(0, this.context!.currentTime - this.startTime) / this.wholeNoteSeconds;
  }

  private cancelSchedule(): void {
    if (this.frame !== undefined) {
      cancelAnimationFrame(this.frame);
      this.frame = undefined;
    }
    this.verseOutput?.disconnect();
    this.verseOutput = undefined;
  }
}
