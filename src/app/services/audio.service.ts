import { computed, inject, Injectable, NgZone, signal } from '@angular/core';
import { renderInstrument } from './modeled-instrument';
import { VerseMusic } from './notation';
import { loadSamplePack, removeRetiredOrganSamples, startBufferedNote } from './instrument-pack';
import {
  BufferedInstrument, bufferedInstruments, churchReverbGains, createRoomImpulse, Instrument, instruments, isInstrument, roomTailSeconds,
  SynthInstrument, synthesizedInstruments, usesInstrumentBuffer,
} from './sound';
import { StorageService } from './storage.service';

function instrumentLoadMessage(instrument: BufferedInstrument): string {
  const { format, family } = bufferedInstruments[instrument];
  return format === 'model'
    ? `Could not generate the ${family.toLowerCase()} sound. Tap Play to try again.`
    : `Could not load the ${family.toLowerCase()}. Connect to the internet and tap Play to try again.`;
}

type InstrumentStatus = 'idle' | 'loading' | 'cached' | 'ready' | 'previous' | 'error';

interface Room {
  readonly dry: GainNode;
  readonly wet: GainNode;
  readonly convolver: ConvolverNode;
  readonly lowShelf: BiquadFilterNode;
  readonly presence: BiquadFilterNode;
  readonly output: GainNode;
}

interface ScheduledVerse {
  readonly input: GainNode;
  readonly sources: Map<AudioScheduledSourceNode, number>;
  readonly fadeIn: number;
}

interface Playback {
  readonly music: VerseMusic;
  readonly bpm: number;
  readonly instrument: Instrument;
  readonly verseCount: number;
}

const verseGapSeconds = 0.65;
const scheduleLeadSeconds = 0.025;
const transitionSeconds = 0.024;
const toneGains = {
  original: { lows: 0, presence: 0, dryTrim: 1 },
  // Compensate for the bass cut so the A/B comparison stays close in loudness.
  clear: { lows: -4.5, presence: 5, dryTrim: 10 ** (1.5 / 20) },
} as const;

@Injectable({ providedIn: 'root' })
export class AudioService {
  private readonly zone = inject(NgZone);
  private readonly storage = inject(StorageService);
  private readonly savedInstrument = this.storage.soundInstrument;
  private readonly currentInstrument = signal<Instrument>(isInstrument(this.savedInstrument) ? this.savedInstrument : 'organ');
  private readonly currentReverb = signal(this.storage.soundReverb);
  private readonly currentTone = signal(this.storage.soundTone);
  private readonly waves = new Map<SynthInstrument, PeriodicWave>();
  private readonly instrumentBuffers = new Map<BufferedInstrument, AudioBuffer>();
  private readonly instrumentLoads = new Map<BufferedInstrument, Promise<void>>();
  private readonly instrumentStates = signal<Partial<Record<BufferedInstrument, InstrumentStatus>>>({});

  private context?: AudioContext;
  private impulse?: AudioBuffer;
  private room?: Room;
  private verse?: ScheduledVerse;
  private playback?: Playback;
  private tailTimer?: number;
  private frame?: number;
  private generation = 0;
  private startTime = 0;
  private offset = 0;
  private wholeNoteSeconds = 1;

  readonly playing = signal(false);
  readonly error = signal('');
  readonly position = signal(0);
  readonly verseNumber = signal(1);
  readonly instrument = this.currentInstrument.asReadonly();
  readonly reverb = this.currentReverb.asReadonly();
  readonly tone = this.currentTone.asReadonly();
  readonly bufferedInstrument = computed(() => {
    const instrument = this.instrument();
    return usesInstrumentBuffer(instrument) ? bufferedInstruments[instrument] : undefined;
  });
  readonly instrumentStatus = computed<InstrumentStatus>(() => {
    const instrument = this.instrument();
    return usesInstrumentBuffer(instrument) ? this.instrumentStates()[instrument] ?? 'idle' : 'idle';
  });

  constructor() {
    void removeRetiredOrganSamples();
  }

  async play(music: VerseMusic, bpm: number, verseCount: number): Promise<void> {
    const generation = ++this.generation;
    this.error.set('');
    try {
      this.context ??= new AudioContext();
      await this.context.resume();
      if (generation !== this.generation) return;
      const instrument = this.instrument();
      if (usesInstrumentBuffer(instrument)) await this.prepareInstrument(instrument);
      if (generation !== this.generation) return;
      this.cancelSchedule();
      this.closeRoom();
      this.room = this.createRoom();
      this.playback = { music, bpm, instrument, verseCount };
      this.verseNumber.set(1);
      this.scheduleVerse(0, this.context.currentTime + scheduleLeadSeconds);
      this.playing.set(true);
    } catch {
      if (generation !== this.generation) return;
      this.stop();
      const instrument = this.instrument();
      this.error.set(this.instrumentStatus() === 'error' && usesInstrumentBuffer(instrument)
        ? instrumentLoadMessage(instrument) : 'Playback could not start. Tap Play to try again.');
    }
  }

  setInstrument(instrument: string): void {
    if (!isInstrument(instrument) || instrument === this.instrument()) return;
    this.error.set('');
    if (!this.playback) this.stop();
    this.currentInstrument.set(instrument);
    this.storage.soundInstrument = instrument;
    if (usesInstrumentBuffer(instrument) && !this.instrumentBuffers.has(instrument)) {
      void this.prepareInstrument(instrument)
        .then(() => {
          const playback = this.playback;
          if (this.instrument() === instrument && playback && playback.instrument !== instrument) {
            this.reschedule({ ...playback, instrument });
          }
        })
        .catch(() => {
          if (this.instrument() === instrument) this.error.set(instrumentLoadMessage(instrument));
        });
    } else if (this.playback && this.playback.instrument !== instrument) {
      this.reschedule({ ...this.playback, instrument });
    }
  }

  setReverb(amount: number): void {
    if (!Number.isInteger(amount) || amount < 0 || amount > 100 || amount === this.reverb()) return;
    this.currentReverb.set(amount);
    this.storage.soundReverb = amount;
    if (this.room) {
      const time = this.context!.currentTime;
      const gains = churchReverbGains(amount);
      this.room.dry.gain.setTargetAtTime(gains.dry * toneGains[this.tone()].dryTrim, time, 0.018);
      this.room.wet.gain.setTargetAtTime(gains.wet, time, 0.018);
    }
  }

  setTone(tone: string): void {
    if ((tone !== 'original' && tone !== 'clear') || tone === this.tone()) return;
    this.currentTone.set(tone);
    this.storage.soundTone = tone;
    if (this.room) {
      const time = this.context!.currentTime;
      const gains = toneGains[tone];
      this.room.dry.gain.setTargetAtTime(churchReverbGains(this.reverb()).dry * gains.dryTrim, time, 0.018);
      this.room.lowShelf.gain.setTargetAtTime(gains.lows, time, 0.018);
      this.room.presence.gain.setTargetAtTime(gains.presence, time, 0.018);
    }
  }

  update(music: VerseMusic, bpm: number): void {
    if (!this.playback) {
      this.generation++;
      return;
    }
    this.reschedule({ ...this.playback, music, bpm });
  }

  seek(fraction: number): void {
    const playback = this.playback;
    if (!playback || !Number.isFinite(fraction)) return;
    const offset = Math.min(1, Math.max(0, fraction)) * playback.music.duration;
    this.cancelSchedule();
    this.closeRoom();
    this.room = this.createRoom();
    this.scheduleVerse(offset, this.context!.currentTime + scheduleLeadSeconds, transitionSeconds);
  }

  private reschedule(playback: Playback): void {
    const handoff = Math.max(this.context!.currentTime + scheduleLeadSeconds, this.startTime);
    const offset = this.positionAt(handoff);
    const previousWholeNoteSeconds = this.wholeNoteSeconds;
    this.playback = playback;
    if (offset >= playback.music.duration) return;
    this.cancelSchedule(handoff);
    this.scheduleVerse(offset, handoff, transitionSeconds, previousWholeNoteSeconds);
  }

  stop(): void {
    this.generation++;
    this.playback = undefined;
    this.cancelSchedule();
    this.closeRoom();
    this.playing.set(false);
    this.position.set(0);
    this.verseNumber.set(1);
    this.error.set('');
  }

  private prepareInstrument(instrument: BufferedInstrument): Promise<void> {
    const buffered = this.instrumentBuffers.has(instrument);
    if (buffered && (this.instrumentStates()[instrument] !== 'previous' || !navigator.onLine)) return Promise.resolve();
    const pending = this.instrumentLoads.get(instrument);
    if (pending) return pending;
    this.setInstrumentStatus(instrument, 'loading');
    const loading = Promise.resolve()
      .then(async () => {
        const context = this.context ??= new AudioContext();
        const preset = bufferedInstruments[instrument];
        return preset.format === 'model'
          ? { buffer: await renderInstrument(context, preset.pack), status: 'ready' as const }
          : loadSamplePack(context, preset.pack);
      })
      .then(({ buffer, status }) => {
        this.instrumentBuffers.set(instrument, buffer);
        this.setInstrumentStatus(instrument, status);
      })
      .catch(error => {
        if (buffered) {
          this.setInstrumentStatus(instrument, 'previous');
          return;
        }
        this.setInstrumentStatus(instrument, 'error');
        throw error;
      })
      .finally(() => { this.instrumentLoads.delete(instrument); });
    this.instrumentLoads.set(instrument, loading);
    return loading;
  }

  private setInstrumentStatus(instrument: BufferedInstrument, status: InstrumentStatus): void {
    this.instrumentStates.update(states => ({ ...states, [instrument]: status }));
  }

  private createRoom(): Room {
    const context = this.context!;
    const gains = churchReverbGains(this.reverb());
    const dry = context.createGain();
    const wet = context.createGain();
    const convolver = context.createConvolver();
    const lowShelf = context.createBiquadFilter();
    const presence = context.createBiquadFilter();
    const output = context.createGain();
    this.impulse ??= createRoomImpulse(context);
    convolver.buffer = this.impulse;
    const tone = toneGains[this.tone()];
    dry.gain.value = gains.dry * tone.dryTrim;
    wet.gain.value = gains.wet;
    lowShelf.type = 'lowshelf';
    lowShelf.frequency.value = 300;
    lowShelf.gain.value = tone.lows;
    presence.type = 'peaking';
    presence.frequency.value = 2400;
    presence.Q.value = 0.8;
    presence.gain.value = tone.presence;
    // Keep headroom when several voices sound at once.
    output.gain.value = 0.78;
    convolver.connect(wet);
    // Shape the direct sound so the reverb stays the same during comparisons.
    dry.connect(lowShelf).connect(presence).connect(output);
    wet.connect(output);
    output.connect(context.destination);
    return { dry, wet, convolver, lowShelf, presence, output };
  }

  private scheduleVerse(offset: number, startTime: number, fadeIn = 0, previousWholeNoteSeconds?: number): void {
    const context = this.context!;
    const room = this.room!;
    const { music, bpm, instrument } = this.playback!;
    const input = context.createGain();
    if (fadeIn) {
      input.gain.setValueAtTime(0, startTime);
      input.gain.linearRampToValueAtTime(1, startTime + fadeIn);
    }
    input.connect(room.dry);
    input.connect(room.convolver);
    const sources = new Map<AudioScheduledSourceNode, number>();
    this.verse = { input, sources, fadeIn };
    this.offset = offset;
    this.wholeNoteSeconds = 240 / bpm;
    this.startTime = startTime;
    this.position.set(offset);

    const preset = instruments[instrument];
    const buffered = usesInstrumentBuffer(instrument);
    const buffer = buffered ? this.instrumentBuffers.get(instrument) : undefined;

    for (const note of music.notes) {
      const end = note.start + note.duration;
      if (end <= offset || note.duration <= 0) continue;

      const start = startTime + (Math.max(note.start, offset) - offset) * this.wholeNoteSeconds;
      const release = startTime + (end - offset) * this.wholeNoteSeconds;
      const elapsed = Math.max(0, offset - note.start) * (previousWholeNoteSeconds ?? this.wholeNoteSeconds);
      const peak = preset.level * (0.65 + 0.0035 * note.volume);
      const envelope = context.createGain();
      envelope.connect(input);
      let source: AudioScheduledSourceNode | undefined;
      if (buffered) {
        envelope.gain.setValueAtTime(0, start);
        envelope.gain.linearRampToValueAtTime(peak, start + Math.min(elapsed > 0 ? .014 : .003, (release - start) * .5));
        envelope.gain.setValueAtTime(peak, release);
        source = startBufferedNote(context, buffer!, bufferedInstruments[instrument].pack, envelope, note.pitch, start, elapsed);
        if (!source) {
          envelope.disconnect();
          continue;
        }
      } else {
        source = this.startSynthNote(context, instrument, envelope, note.pitch, start, release, peak, elapsed);
      }
      envelope.gain.linearRampToValueAtTime(0, release + preset.release);
      source.stop(release + preset.release + 0.005);
      sources.set(source, start);
      source.onended = () => {
        sources.delete(source);
        source.disconnect();
        envelope.disconnect();
        if (!sources.size) input.disconnect();
      };
    }
    if (!sources.size) input.disconnect();

    const tick = () => {
      const now = context.currentTime;
      const position = this.positionAt(now);
      if (position >= music.duration) {
        this.advanceVerse();
        return;
      }
      this.position.set(now < startTime && offset === 0 ? -1 : position);
      this.frame = requestAnimationFrame(tick);
    };

    this.zone.runOutsideAngular(() => {
      this.frame = requestAnimationFrame(tick);
    });
  }

  private startSynthNote(
    context: AudioContext, instrument: SynthInstrument, envelope: GainNode, pitch: number,
    start: number, release: number, peak: number, elapsed: number,
  ): OscillatorNode {
    const preset = synthesizedInstruments[instrument];
    let wave = this.waves.get(instrument);
    if (!wave) {
      wave = context.createPeriodicWave(new Float32Array(preset.harmonics.length), new Float32Array(preset.harmonics));
      this.waves.set(instrument, wave);
    }

    const length = elapsed + release - start;
    const attack = Math.min(preset.attack, length * .55);
    const fade = elapsed ? Math.min(.014, (release - start) * .5) : attack;
    const tail = preset.sustain + (1 - preset.sustain) * Math.exp(-(length - attack) / preset.decay);
    const sustainProgress = Math.max(0, elapsed + fade - attack) / (length - attack);
    envelope.gain.setValueAtTime(0, start);
    envelope.gain.linearRampToValueAtTime(peak * tail ** sustainProgress, start + fade);
    envelope.gain.exponentialRampToValueAtTime(peak * tail, release);
    const oscillator = context.createOscillator();
    oscillator.setPeriodicWave(wave);
    oscillator.frequency.value = 440 * 2 ** ((pitch - 69) / 12) * preset.fundamentalRatio;
    oscillator.connect(envelope);
    oscillator.start(start);
    return oscillator;
  }

  private positionAt(time: number): number {
    return this.offset + Math.max(0, time - this.startTime) / this.wholeNoteSeconds;
  }

  private advanceVerse(): void {
    this.frame = undefined;
    const playback = this.playback!;
    if (this.verseNumber() < playback.verseCount) {
      const end = this.startTime + (playback.music.duration - this.offset) * this.wholeNoteSeconds;
      const next = Math.max(end + verseGapSeconds, this.context!.currentTime + scheduleLeadSeconds);
      this.verseNumber.update(verse => verse + 1);
      this.scheduleVerse(0, next);
      return;
    }
    this.playback = undefined;
    this.playing.set(false);
    this.position.set(0);
    this.verseNumber.set(1);
    // Let the last chord release and its room tail decay naturally.
    this.tailTimer = window.setTimeout(() => {
      this.verse?.input.disconnect();
      this.verse = undefined;
      this.closeRoom();
    }, (roomTailSeconds + instruments[playback.instrument].release + 0.05) * 1000);
  }

  private cancelSchedule(handoff?: number): void {
    if (this.frame !== undefined) {
      cancelAnimationFrame(this.frame);
      this.frame = undefined;
    }
    const verse = this.verse;
    if (!verse) return;
    this.verse = undefined;

    const now = this.context!.currentTime;
    const time = handoff ?? now;
    const gain = verse.fadeIn ? Math.max(0, Math.min(1, (time - this.startTime) / verse.fadeIn)) : 1;
    verse.input.gain.cancelScheduledValues(time);
    verse.input.gain.setValueAtTime(gain, time);
    verse.input.gain.setTargetAtTime(0, time, .006);
    for (const [source, start] of verse.sources) source.stop(start < time ? time + .035 : time);
    window.setTimeout(() => verse.input.disconnect(), (time - now + .044) * 1000);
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
      room.lowShelf.disconnect();
      room.presence.disconnect();
      room.convolver.disconnect();
      room.wet.disconnect();
      room.output.disconnect();
    }, 30);
  }
}
