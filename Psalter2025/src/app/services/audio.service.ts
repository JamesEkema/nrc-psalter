import { inject, Injectable, NgZone, signal } from '@angular/core';
import { VerseMusic } from './notation';
import { createRoomImpulse, Instrument, instruments, isInstrument, roomTailSeconds } from './sound';
import { StorageService } from './storage.service';

interface Room {
  readonly dry: GainNode;
  readonly wet: GainNode;
  readonly convolver: ConvolverNode;
  readonly output: GainNode;
}

interface ScheduledVerse {
  readonly input: GainNode;
  readonly oscillators: Set<OscillatorNode>;
}

@Injectable({ providedIn: 'root' })
export class AudioService {
  private readonly zone = inject(NgZone);
  private readonly storage = inject(StorageService);
  private readonly savedInstrument = this.storage.soundInstrument;
  private readonly currentInstrument = signal<Instrument>(isInstrument(this.savedInstrument) ? this.savedInstrument : 'organ');
  private readonly currentReverb = signal(this.storage.soundReverb);
  private readonly waves = new Map<Instrument, PeriodicWave>();

  private context?: AudioContext;
  private impulse?: AudioBuffer;
  private room?: Room;
  private verse?: ScheduledVerse;
  private tailTimer?: number;
  private frame?: number;
  private generation = 0;
  private startTime = 0;
  private offset = 0;
  private wholeNoteSeconds = 1;

  readonly playing = signal(false);
  readonly error = signal('');
  readonly position = signal(0);
  readonly instrument = this.currentInstrument.asReadonly();
  readonly reverb = this.currentReverb.asReadonly();

  async play(music: VerseMusic, bpm: number): Promise<void> {
    const generation = ++this.generation;
    this.error.set('');
    try {
      this.context ??= new AudioContext();
      await this.context.resume();
      if (generation !== this.generation) return;
      this.cancelSchedule();
      this.closeRoom();
      this.room = this.createRoom();
      this.schedule(music, bpm, 0);
      this.playing.set(true);
    } catch {
      if (generation !== this.generation) return;
      this.stop();
      this.error.set('Playback could not start. Tap Play verse to try again.');
    }
  }

  setInstrument(instrument: string, music: VerseMusic, bpm: number): void {
    if (!isInstrument(instrument) || instrument === this.instrument()) return;
    this.currentInstrument.set(instrument);
    this.storage.soundInstrument = instrument;
    this.update(music, bpm);
  }

  setReverb(amount: number): void {
    if (!Number.isInteger(amount) || amount < 0 || amount > 100 || amount === this.reverb()) return;
    this.currentReverb.set(amount);
    this.storage.soundReverb = amount;
    if (this.room) {
      const time = this.context!.currentTime;
      const mix = amount / 100;
      this.room.dry.gain.setTargetAtTime(1 - mix * 0.22, time, 0.018);
      this.room.wet.gain.setTargetAtTime(mix * 0.65, time, 0.018);
    }
  }

  update(music: VerseMusic, bpm: number): void {
    if (!this.playing()) return;
    const offset = this.currentPosition();
    if (offset >= music.duration) {
      this.finish();
      return;
    }
    this.cancelSchedule();
    this.schedule(music, bpm, offset);
  }

  stop(): void {
    this.generation++;
    this.cancelSchedule();
    this.closeRoom();
    this.playing.set(false);
    this.position.set(0);
    this.error.set('');
  }

  private createRoom(): Room {
    const context = this.context!;
    const mix = this.reverb() / 100;
    const dry = context.createGain();
    const wet = context.createGain();
    const convolver = context.createConvolver();
    const output = context.createGain();
    this.impulse ??= createRoomImpulse(context);
    convolver.buffer = this.impulse;
    dry.gain.value = 1 - mix * 0.22;
    wet.gain.value = mix * 0.65;
    // Keep headroom when several voices sound at once.
    output.gain.value = 0.78;
    convolver.connect(wet);
    dry.connect(output);
    wet.connect(output);
    output.connect(context.destination);
    return { dry, wet, convolver, output };
  }

  private schedule(music: VerseMusic, bpm: number, offset: number): void {
    const context = this.context!;
    const room = this.room!;
    const input = context.createGain();
    input.connect(room.dry);
    input.connect(room.convolver);
    const oscillators = new Set<OscillatorNode>();
    this.verse = { input, oscillators };
    this.offset = offset;
    this.wholeNoteSeconds = 240 / bpm;
    this.startTime = context.currentTime + 0.025;

    const instrument = this.instrument();
    const preset = instruments[instrument];
    let wave = this.waves.get(instrument);
    if (!wave) {
      wave = context.createPeriodicWave(
        new Float32Array(preset.harmonics.length),
        new Float32Array(preset.harmonics),
      );
      this.waves.set(instrument, wave);
    }

    for (const note of music.notes) {
      const end = note.start + note.duration;
      if (end <= offset) continue;

      const start = this.startTime + (Math.max(note.start, offset) - offset) * this.wholeNoteSeconds;
      const release = this.startTime + (end - offset) * this.wholeNoteSeconds;
      const duration = release - start;
      const attackEnd = start + Math.min(preset.attack, duration * 0.55);
      const peak = preset.level * (0.65 + 0.0035 * note.volume);
      const sustain = preset.sustain + (1 - preset.sustain) * Math.exp(-(release - attackEnd) / preset.decay);

      const oscillator = context.createOscillator();
      const envelope = context.createGain();
      oscillator.setPeriodicWave(wave);
      oscillator.frequency.value = 440 * 2 ** ((note.pitch - 69) / 12) * preset.fundamentalRatio;
      oscillator.connect(envelope);
      envelope.connect(input);
      envelope.gain.setValueAtTime(0, start);
      envelope.gain.linearRampToValueAtTime(peak, attackEnd);
      envelope.gain.exponentialRampToValueAtTime(peak * sustain, release);
      envelope.gain.linearRampToValueAtTime(0, release + preset.release);
      oscillator.start(start);
      oscillator.stop(release + preset.release + 0.005);
      oscillators.add(oscillator);
      oscillator.onended = () => {
        oscillators.delete(oscillator);
        oscillator.disconnect();
        envelope.disconnect();
      };
    }

    const tick = () => {
      const position = this.currentPosition();
      if (position >= music.duration) {
        this.finish();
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

  private finish(): void {
    if (this.frame !== undefined) cancelAnimationFrame(this.frame);
    this.frame = undefined;
    this.playing.set(false);
    this.position.set(0);
    // Let the last chord release and its room tail decay naturally.
    this.tailTimer = window.setTimeout(() => {
      this.verse?.input.disconnect();
      this.verse = undefined;
      this.closeRoom();
    }, (roomTailSeconds + instruments[this.instrument()].release + 0.05) * 1000);
  }

  private cancelSchedule(): void {
    if (this.frame !== undefined) {
      cancelAnimationFrame(this.frame);
      this.frame = undefined;
    }
    const verse = this.verse;
    if (!verse) return;
    this.verse = undefined;

    const time = this.context!.currentTime;
    verse.input.gain.setTargetAtTime(0, time, 0.004);
    for (const oscillator of verse.oscillators) oscillator.stop(time + 0.024);
    window.setTimeout(() => verse.input.disconnect(), 30);
  }

  private closeRoom(): void {
    window.clearTimeout(this.tailTimer);
    this.tailTimer = undefined;
    const room = this.room;
    if (!room) return;
    this.room = undefined;

    room.output.gain.setTargetAtTime(0, this.context!.currentTime, 0.004);
    window.setTimeout(() => {
      room.dry.disconnect();
      room.convolver.disconnect();
      room.wet.disconnect();
      room.output.disconnect();
    }, 30);
  }
}
