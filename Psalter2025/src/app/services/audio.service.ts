import { computed, inject, Injectable, NgZone, signal } from '@angular/core';
import { renderPiano } from './modeled-piano';
import { VerseMusic } from './notation';
import { loadPiano, startPianoNote } from './sampled-piano';
import {
  BufferedPiano, bufferedPianos, createRoomImpulse, Instrument, instruments, isInstrument, roomTailSeconds,
  SynthInstrument, synthesizedInstruments, usesPianoBuffer,
} from './sound';
import { StorageService } from './storage.service';

function pianoLoadMessage(instrument: Instrument): string {
  return instrument === 'modeledGrandPiano'
    ? 'Could not generate the Steinway sound. Tap Play verse to try again.'
    : 'Could not load the piano. Connect to the internet and tap Play verse to try again.';
}

type PianoStatus = 'idle' | 'loading' | 'cached' | 'ready' | 'error';

interface Room {
  readonly dry: GainNode;
  readonly wet: GainNode;
  readonly convolver: ConvolverNode;
  readonly output: GainNode;
}

interface ScheduledVerse {
  readonly input: GainNode;
  readonly sources: Set<AudioScheduledSourceNode>;
}

@Injectable({ providedIn: 'root' })
export class AudioService {
  private readonly zone = inject(NgZone);
  private readonly storage = inject(StorageService);
  private readonly savedInstrument = this.storage.soundInstrument;
  private readonly currentInstrument = signal<Instrument>(isInstrument(this.savedInstrument) ? this.savedInstrument : 'organ');
  private readonly currentReverb = signal(this.storage.soundReverb);
  private readonly waves = new Map<SynthInstrument, PeriodicWave>();
  private readonly pianoBuffers = new Map<BufferedPiano, AudioBuffer>();
  private readonly pianoLoads = new Map<BufferedPiano, Promise<void>>();
  private readonly pianoStates = signal<Partial<Record<BufferedPiano, PianoStatus>>>({});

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
  readonly piano = computed(() => {
    const instrument = this.instrument();
    return usesPianoBuffer(instrument) ? bufferedPianos[instrument] : undefined;
  });
  readonly pianoStatus = computed<PianoStatus>(() => {
    const instrument = this.instrument();
    return usesPianoBuffer(instrument) ? this.pianoStates()[instrument] ?? 'idle' : 'idle';
  });

  async play(music: VerseMusic, bpm: number): Promise<void> {
    const generation = ++this.generation;
    this.error.set('');
    try {
      this.context ??= new AudioContext();
      await this.context.resume();
      if (generation !== this.generation) return;
      const instrument = this.instrument();
      if (usesPianoBuffer(instrument)) await this.preparePiano(instrument);
      if (generation !== this.generation) return;
      this.cancelSchedule();
      this.closeRoom();
      this.room = this.createRoom();
      this.schedule(music, bpm, 0);
      this.playing.set(true);
    } catch {
      if (generation !== this.generation) return;
      this.stop();
      this.error.set(this.pianoStatus() === 'error'
        ? pianoLoadMessage(this.instrument()) : 'Playback could not start. Tap Play verse to try again.');
    }
  }

  setInstrument(instrument: string, music: VerseMusic, bpm: number): void {
    if (!isInstrument(instrument) || instrument === this.instrument()) return;
    this.currentInstrument.set(instrument);
    this.storage.soundInstrument = instrument;
    if (usesPianoBuffer(instrument) && !this.pianoBuffers.has(instrument)) {
      this.stop();
      void this.preparePiano(instrument).catch(() => {
        if (this.instrument() === instrument) this.error.set(pianoLoadMessage(instrument));
      });
    } else if (this.playing()) {
      this.update(music, bpm);
    } else {
      this.stop();
    }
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
    if (!this.playing()) {
      this.generation++;
      return;
    }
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

  private preparePiano(instrument: BufferedPiano): Promise<void> {
    if (this.pianoBuffers.has(instrument)) return Promise.resolve();
    const pending = this.pianoLoads.get(instrument);
    if (pending) return pending;
    this.setPianoStatus(instrument, 'loading');
    const loading = Promise.resolve()
      .then(async () => {
        const context = this.context ??= new AudioContext();
        const piano = bufferedPianos[instrument];
        return piano.format === 'model'
          ? { buffer: await renderPiano(context, piano.pack), cached: false }
          : loadPiano(context, piano.pack);
      })
      .then(({ buffer, cached }) => {
        this.pianoBuffers.set(instrument, buffer);
        this.setPianoStatus(instrument, cached ? 'cached' : 'ready');
      })
      .catch(error => {
        this.setPianoStatus(instrument, 'error');
        throw error;
      })
      .finally(() => { this.pianoLoads.delete(instrument); });
    this.pianoLoads.set(instrument, loading);
    return loading;
  }

  private setPianoStatus(instrument: BufferedPiano, status: PianoStatus): void {
    this.pianoStates.update(states => ({ ...states, [instrument]: status }));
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
    const sources = new Set<AudioScheduledSourceNode>();
    this.verse = { input, sources };
    this.offset = offset;
    this.wholeNoteSeconds = 240 / bpm;
    this.startTime = context.currentTime + 0.025;

    const instrument = this.instrument();
    const preset = instruments[instrument];
    const buffered = usesPianoBuffer(instrument);
    const buffer = buffered ? this.pianoBuffers.get(instrument) : undefined;

    for (const note of music.notes) {
      const end = note.start + note.duration;
      if (end <= offset) continue;

      const start = this.startTime + (Math.max(note.start, offset) - offset) * this.wholeNoteSeconds;
      const release = this.startTime + (end - offset) * this.wholeNoteSeconds;
      const peak = preset.level * (0.65 + 0.0035 * note.volume);
      const envelope = context.createGain();
      envelope.connect(input);
      let source: AudioScheduledSourceNode;
      if (buffered) {
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(peak, start + Math.min(0.003, (release - start) * 0.5));
        envelope.gain.setValueAtTime(peak, release);
        source = startPianoNote(context, buffer!, bufferedPianos[instrument].pack, envelope, note.pitch, start);
      } else {
        source = this.startSynthNote(context, instrument, envelope, note.pitch, start, release, peak);
      }
      envelope.gain.linearRampToValueAtTime(0, release + preset.release);
      source.stop(release + preset.release + 0.005);
      sources.add(source);
      source.onended = () => {
        sources.delete(source);
        source.disconnect();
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

  private startSynthNote(
    context: AudioContext, instrument: SynthInstrument, envelope: GainNode, pitch: number,
    start: number, release: number, peak: number,
  ): OscillatorNode {
    const preset = synthesizedInstruments[instrument];
    let wave = this.waves.get(instrument);
    if (!wave) {
      wave = context.createPeriodicWave(new Float32Array(preset.harmonics.length), new Float32Array(preset.harmonics));
      this.waves.set(instrument, wave);
    }

    const attackEnd = start + Math.min(preset.attack, (release - start) * 0.55);
    const sustain = preset.sustain + (1 - preset.sustain) * Math.exp(-(release - attackEnd) / preset.decay);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(peak, attackEnd);
    envelope.gain.exponentialRampToValueAtTime(peak * sustain, release);
    const oscillator = context.createOscillator();
    oscillator.setPeriodicWave(wave);
    oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12) * preset.fundamentalRatio;
    oscillator.connect(envelope);
    oscillator.start(start);
    return oscillator;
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
    for (const source of verse.sources) source.stop(time + 0.024);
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
