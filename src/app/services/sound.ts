import { grandDownloadBytes, grandRate, grandRegions } from './grand-piano-regions';
import type { InstrumentPack } from './instrument-pack';
import { fullOrganRegions, pipeOrganLoopCrossfade, pipeOrganRate, quietOrganRegions } from './pipe-organ-regions';
import type { Voice } from './psalter.service';
import { uprightRate, uprightRegions } from './upright-piano-regions';

export interface InstrumentPreset {
  readonly label: string;
  readonly harmonics: readonly number[];
  readonly fundamentalRatio: number;
  readonly level: number;
  readonly attack: number;
  readonly sustain: number;
  readonly decay: number;
  readonly release: number;
  readonly brassBrightness?: number;
  readonly brassAttackCents?: number;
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

// Hand-shaped harmonic profiles informed by sustained University of Iowa MIS brass notes.
// https://theremin.music.uiowa.edu/MIS.html
const brassEnvelope = { fundamentalRatio: 1, sustain: 0.87, decay: 0.38 } as const;
export const brassVoices: Readonly<Record<Voice, InstrumentPreset>> = {
  soprano: {
    ...brassEnvelope,
    label: 'Trumpet',
    harmonics: [0, 0.49, 0.70, 1, 0.86, 0.61, 0.39, 0.26, 0.17, 0.12, 0.075, 0.049, 0.032],
    level: 0.14, attack: 0.045, release: 0.075, brassBrightness: 11,
  },
  alto: {
    ...brassEnvelope,
    label: 'French horn',
    harmonics: [0, 0.85, 1, 0.54, 0.28, 0.16, 0.12, 0.083, 0.05, 0.037, 0.021],
    level: 0.12, attack: 0.063, release: 0.095, brassBrightness: 7,
  },
  tenor: {
    ...brassEnvelope,
    label: 'Trombone',
    harmonics: [0, 0.56, 0.76, 1, 0.86, 0.59, 0.59, 0.43, 0.35, 0.26, 0.21, 0.16, 0.12, 0.091],
    level: 0.124, attack: 0.062, release: 0.082, brassBrightness: 10,
  },
  bass: {
    ...brassEnvelope,
    label: 'Tuba',
    harmonics: [0, 0.72, 0.85, 1, 0.69, 0.45, 0.25, 0.16, 0.1, 0.064, 0.044, 0.026],
    level: 0.16, attack: 0.078, release: 0.105, brassBrightness: 6,
  },
};

// Reference: soft and medium sustains from VSCO 2 Community Edition (CC0).
// https://github.com/sgossner/VSCO-2-CE/tree/master/Brass
const warmBrassEnvelope = { fundamentalRatio: 1, sustain: 0.74, decay: 0.26 } as const;
export const warmBrassVoices: Readonly<Record<Voice, InstrumentPreset>> = {
  soprano: {
    ...warmBrassEnvelope,
    label: 'Trumpet',
    harmonics: [0, 1, 0.76, 0.58, 0.33, 0.17, 0.10, 0.063, 0.04],
    level: 0.148, attack: 0.033, release: 0.068, brassBrightness: 5.8, brassAttackCents: -9,
  },
  alto: {
    ...warmBrassEnvelope,
    label: 'French horn',
    harmonics: [0, 1, 0.52, 0.25, 0.10, 0.056, 0.03, 0.012],
    level: 0.144, attack: 0.061, release: 0.099, brassBrightness: 4.1, brassAttackCents: -6,
  },
  tenor: {
    ...warmBrassEnvelope,
    label: 'Trombone',
    harmonics: [0, 1, 0.72, 0.57, 0.45, 0.27, 0.12, 0.057, 0.031],
    level: 0.155, attack: 0.042, release: 0.081, brassBrightness: 5.3, brassAttackCents: -13,
  },
  bass: {
    ...warmBrassEnvelope,
    label: 'Tuba',
    harmonics: [0, 1, 0.59, 0.32, 0.11, 0.07, 0.035, 0.02],
    level: 0.194, attack: 0.055, release: 0.104, brassBrightness: 4.3, brassAttackCents: -8,
  },
};

const fullOrganPack = {
  file: 'instruments/vcsl-pipe-organ-full-v1.bin', rate: pipeOrganRate, regions: fullOrganRegions,
  loopCrossfadeFrames: pipeOrganLoopCrossfade, softenOvertones: true,
} satisfies InstrumentPack;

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
  kawaiGrandPiano: {
    label: 'Kawai grand piano',
    family: 'Piano',
    format: 'recording',
    level: 0.45,
    release: 0.6,
    downloadBytes: 1467130,
    // The Kawai pack follows the same pitch and frame layout as the Steinway.
    pack: {
      file: 'instruments/kawai-grand-v2.flac', previousFile: 'instruments/kawai-grand-v1.flac',
      rate: grandRate, regions: grandRegions,
    } satisfies InstrumentPack,
  },
  modeledGrandPiano: {
    label: 'Synthesized Steinway',
    family: 'Piano',
    format: 'model',
    level: 0.48,
    release: 0.6,
    pack: { file: 'instruments/steinway-b-model-v1.bin', rate: grandRate, regions: grandRegions } satisfies InstrumentPack,
  },
  modeledFullOrgan: {
    label: 'Pipe organ (Full)',
    family: 'Organ',
    format: 'model',
    level: 0.30,
    release: 0.15,
    pack: fullOrganPack,
  },
  modeledQuietOrgan: {
    label: 'Pipe organ (Quiet)',
    family: 'Organ',
    format: 'model',
    level: 0.28,
    release: 0.15,
    pack: {
      file: 'instruments/vcsl-pipe-organ-quiet-v1.bin', rate: pipeOrganRate, regions: quietOrganRegions,
      loopCrossfadeFrames: pipeOrganLoopCrossfade,
    } satisfies InstrumentPack,
  },
} as const;

export const instruments = {
  ...synthesizedInstruments,
  brassQuartet: { label: 'Brass quartet (SATB)', release: Math.max(...Object.values(brassVoices).map(voice => voice.release)) },
  warmBrassQuartet: {
    label: 'Brass quartet (Fuller)',
    release: Math.max(...Object.values(warmBrassVoices).map(voice => voice.release)),
  },
  ...bufferedInstruments,
} as const;

export type BufferedInstrument = keyof typeof bufferedInstruments;
export type Instrument = keyof typeof instruments;
export const instrumentOptions = Object.keys(instruments) as Instrument[];

export function isInstrument(value: string | null): value is Instrument {
  return value !== null && Object.hasOwn(instruments, value);
}

export function usesInstrumentBuffer(instrument: Instrument): instrument is BufferedInstrument {
  return Object.hasOwn(bufferedInstruments, instrument);
}

export const roomTailSeconds = 3.25;

export function churchReverbGains(amount: number): { dry: number; wet: number } {
  // Give the lower half of the slider more range while keeping zero completely dry.
  const mix = Math.sqrt(amount / 100);
  return { dry: 1 - 0.11 * mix, wet: 0.24 * mix };
}

export function createRoomImpulse(context: AudioContext): AudioBuffer {
  const sampleRate = context.sampleRate;
  const impulse = context.createBuffer(2, Math.ceil(sampleRate * roomTailSeconds), sampleRate);
  let random = 1944;
  const nextNoise = () => {
    random = (Math.imul(random, 1664525) + 1013904223) >>> 0;
    return random / 0x80000000 - 1;
  };
  // Shared reflections give the reverb a center that still comes through on a mono speaker.
  const common = Float32Array.from({ length: impulse.length }, nextNoise);
  const smoothing = (hz: number) => 1 - Math.exp(-2 * Math.PI * hz / sampleRate);
  const bassCut = smoothing(135);
  const brightCut = smoothing(3300);
  const darkCut = smoothing(1350);
  const brightDecay = Math.log(1000) / 1.9;
  const darkDecay = Math.log(1000) / 2.75;
  const reflections = [[0.031, 0.27], [0.045, 0.21], [0.065, 0.14], [0.082, 0.10], [0.104, 0.075]];

  for (let channel = 0; channel < impulse.numberOfChannels; channel++) {
    const samples = impulse.getChannelData(channel);
    const diffusionStart = Math.round(sampleRate * (0.051 + channel * 0.006));
    let bass = 0;
    let filtered = 0;
    let bright = 0;
    let dark = 0;
    for (let sample = diffusionStart; sample < samples.length; sample++) {
      const noise = 0.62 * common[sample - diffusionStart] + 0.66 * nextNoise();
      bass += bassCut * (noise - bass);
      filtered += brightCut * (noise - bass - filtered);
      bright += brightCut * (filtered - bright);
      dark += darkCut * (bright - dark);
      const time = (sample - diffusionStart) / sampleRate;
      const rise = Math.min(1, time / 0.028);
      samples[sample] = rise * (0.63 * dark * Math.exp(-darkDecay * time)
        + 0.37 * bright * Math.exp(-brightDecay * time));
    }
    for (const [index, [delay, gain]] of reflections.entries()) {
      const offset = index % 2 === channel ? 0.004 : 0;
      samples[Math.round((delay + offset) * sampleRate)] += gain;
    }
  }
  return impulse;
}
