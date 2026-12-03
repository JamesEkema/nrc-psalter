import { grandDownloadBytes, grandRate, grandRegions } from './grand-piano-regions';
import type { InstrumentPack } from './instrument-pack';
import {
  fullOrganDownloadBytes, fullOrganRegions, pipeOrganLoopCrossfade, pipeOrganRate,
  quietOrganDownloadBytes, quietOrganRegions,
} from './pipe-organ-regions';
import { uprightRate, uprightRegions } from './upright-piano-regions';

interface InstrumentPreset {
  readonly label: string;
  readonly harmonics: readonly number[];
  readonly fundamentalRatio: number;
  readonly level: number;
  readonly attack: number;
  readonly sustain: number;
  readonly decay: number;
  readonly release: number;
}

export const synthesizedInstruments = {
  organ: {
    label: 'Organ',
    fundamentalRatio: 1,
    harmonics: [0, 1, 0.26, 0.13, 0.06],
    level: 0.145,
    attack: 0.032,
    sustain: 0.95,
    decay: 0.4,
    release: 0.062,
  },
  grandOrgan: {
    label: 'Grand church organ',
    // The second harmonic carries the written pitch, with a 16-foot stop an octave below.
    fundamentalRatio: 0.5,
    harmonics: [
      0, 0.30, 1, 0.05, 0.65, 0.035, 0.34, 0.02, 0.32,
      0.015, 0.14, 0.012, 0.10, 0.008, 0.07, 0.005, 0.045,
    ],
    level: 0.17,
    attack: 0.051,
    sustain: 0.96,
    decay: 0.53,
    release: 0.105,
  },
  piano: {
    label: 'Soft piano',
    fundamentalRatio: 1,
    harmonics: [0, 1, 0.64, 0.28, 0.20, 0.13, 0.08, 0.045, 0.028],
    level: 0.23,
    attack: 0.007,
    sustain: 0.08,
    decay: 0.24,
    release: 0.13,
  },
  strings: {
    label: 'Soft strings',
    fundamentalRatio: 1,
    harmonics: [0, 1, 0.54, 0.40, 0.26, 0.19, 0.13, 0.1, 0.08, 0.055],
    level: 0.145,
    attack: 0.11,
    sustain: 0.89,
    decay: 0.48,
    release: 0.17,
  },
} as const satisfies Record<string, InstrumentPreset>;

const fullOrganPack = { rate: pipeOrganRate, regions: fullOrganRegions } as const;
const quietOrganPack = { rate: pipeOrganRate, regions: quietOrganRegions } as const;

export const bufferedInstruments = {
  uprightPiano: {
    label: 'Acoustic upright piano',
    family: 'Piano',
    format: 'recording',
    level: 0.29,
    release: 0.6,
    downloadBytes: 1926233,
    pack: { file: 'instruments/upright-kw-v1.flac', rate: uprightRate, regions: uprightRegions } satisfies InstrumentPack,
  },
  grandPiano: {
    label: 'Acoustic grand piano',
    family: 'Piano',
    format: 'recording',
    level: 0.52,
    release: 0.6,
    downloadBytes: grandDownloadBytes,
    pack: { file: 'instruments/steinway-b-v1.flac', rate: grandRate, regions: grandRegions } satisfies InstrumentPack,
  },
  modeledGrandPiano: {
    label: 'Synthesized Steinway',
    family: 'Piano',
    format: 'model',
    level: 0.48,
    release: 0.6,
    pack: { file: 'instruments/steinway-b-model-v1.bin', rate: grandRate, regions: grandRegions } satisfies InstrumentPack,
  },
  sampledFullOrgan: {
    label: 'Pipe organ (Full, sampled)',
    family: 'Organ',
    format: 'recording',
    level: 0.28,
    release: 0.15,
    downloadBytes: fullOrganDownloadBytes,
    pack: { ...fullOrganPack, file: 'instruments/vcsl-pipe-organ-full-v1.flac' } satisfies InstrumentPack,
  },
  modeledFullOrgan: {
    label: 'Pipe organ (Full, synthesized)',
    family: 'Organ',
    format: 'model',
    level: 0.28,
    release: 0.15,
    pack: {
      ...fullOrganPack, file: 'instruments/vcsl-pipe-organ-full-v1.bin', loopCrossfadeFrames: pipeOrganLoopCrossfade,
    } satisfies InstrumentPack,
  },
  sampledQuietOrgan: {
    label: 'Pipe organ (Quiet, sampled)',
    family: 'Organ',
    format: 'recording',
    level: 0.28,
    release: 0.15,
    downloadBytes: quietOrganDownloadBytes,
    pack: { ...quietOrganPack, file: 'instruments/vcsl-pipe-organ-quiet-v1.flac' } satisfies InstrumentPack,
  },
  modeledQuietOrgan: {
    label: 'Pipe organ (Quiet, synthesized)',
    family: 'Organ',
    format: 'model',
    level: 0.28,
    release: 0.15,
    pack: {
      ...quietOrganPack, file: 'instruments/vcsl-pipe-organ-quiet-v1.bin', loopCrossfadeFrames: pipeOrganLoopCrossfade,
    } satisfies InstrumentPack,
  },
} as const;

export const instruments = {
  ...synthesizedInstruments,
  ...bufferedInstruments,
} as const;

export type SynthInstrument = keyof typeof synthesizedInstruments;
export type BufferedInstrument = keyof typeof bufferedInstruments;
export type Instrument = keyof typeof instruments;
export const instrumentOptions = Object.keys(instruments) as Instrument[];

export function isInstrument(value: string | null): value is Instrument {
  return value !== null && Object.hasOwn(instruments, value);
}

export function usesInstrumentBuffer(instrument: Instrument): instrument is BufferedInstrument {
  return Object.hasOwn(bufferedInstruments, instrument);
}

export const roomTailSeconds = 1.65;

export function createRoomImpulse(context: AudioContext): AudioBuffer {
  const sampleRate = context.sampleRate;
  const impulse = context.createBuffer(2, Math.ceil(sampleRate * roomTailSeconds), sampleRate);
  let random = 47;
  for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
    const samples = impulse.getChannelData(channel);
    const diffusionStart = Math.round(sampleRate * (0.024 + channel * 0.006));
    let smoothed = 0;
    for (let sample = diffusionStart; sample < samples.length; sample++) {
      // Seeded, low-pass noise keeps the same short, warm room on each device.
      random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
      smoothed = 0.68 * smoothed + 0.32 * (random / 0x80000000 - 1);
      const time = (sample - diffusionStart) / sampleRate;
      samples[sample] = smoothed * Math.min(1, time / 0.025) * Math.exp(-5.5 * time);
    }
    const reflections = [0.013, 0.023, 0.041, 0.061];
    for (const [index, delay] of reflections.entries()) {
      samples[Math.round((delay + channel * 0.004) * sampleRate)] += 0.55 / (index + 1);
    }
  }
  return impulse;
}
