export type InstrumentRegion = readonly [
  highestKey: number, rootKey: number, startFrame: number, frameCount: number,
  loopStartFrame?: number, loopEndFrame?: number,
];

export interface InstrumentPack {
  readonly file: string;
  readonly rate: number;
  readonly regions: readonly InstrumentRegion[];
  readonly loopCrossfadeFrames?: number;
  readonly softenOvertones?: boolean;
}

const instrumentCache = 'nrc-psalter-instruments';

export async function loadSamplePack(context: BaseAudioContext, pack: InstrumentPack): Promise<{ buffer: AudioBuffer; cached: boolean }> {
  const url = new URL(pack.file, document.baseURI).href;
  const cache = await globalThis.caches?.open(instrumentCache).catch((): undefined => undefined);
  const saved = await cache?.match(url).catch((): undefined => undefined);
  if (saved) {
    try {
      return { buffer: await context.decodeAudioData(await saved.arrayBuffer()), cached: true };
    } catch {
      await cache?.delete(url).catch(() => false);
    }
  }

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Instrument download failed (${response.status}).`);
  const copy = cache && response.clone();
  const buffer = await context.decodeAudioData(await response.arrayBuffer());
  const cached = !!(cache && copy && await cache.put(url, copy).then(() => true, () => false));
  return { buffer, cached };
}

export async function removeRetiredOrganSamples(): Promise<void> {
  try {
    if (!(await globalThis.caches?.has(instrumentCache))) return;
    const cache = await globalThis.caches.open(instrumentCache);
    await Promise.all([
      cache.delete(new URL('instruments/vcsl-pipe-organ-full-v1.flac', document.baseURI).href),
      cache.delete(new URL('instruments/vcsl-pipe-organ-quiet-v1.flac', document.baseURI).href),
    ]);
  } catch {
    // Cache storage can be unavailable in private or restricted browsing.
  }
}

export function startBufferedNote(
  context: AudioContext, buffer: AudioBuffer, pack: InstrumentPack, destination: AudioNode, pitch: number, when: number,
): AudioBufferSourceNode {
  const { regions, rate } = pack;
  const region = regions.find(([highestKey]) => pitch <= highestKey) ?? regions[regions.length - 1];
  const [, rootKey, startFrame, frameCount, loopStart, loopEnd] = region;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = 2 ** ((pitch - rootKey) / 12);
  source.connect(destination);
  if (loopStart !== undefined && loopEnd !== undefined) {
    source.loop = true;
    source.loopStart = (startFrame + loopStart) / rate;
    source.loopEnd = (startFrame + loopEnd) / rate;
    source.start(when, startFrame / rate);
  } else {
    source.start(when, startFrame / rate, frameCount / rate);
  }
  return source;
}
