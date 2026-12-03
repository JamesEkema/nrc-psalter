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
  readonly previousFile?: string;
}

const instrumentCache = 'nrc-psalter-instruments';

async function decodeSaved(context: BaseAudioContext, cache: Cache | undefined, url: string): Promise<AudioBuffer | undefined> {
  const saved = await cache?.match(url).catch((): undefined => undefined);
  if (saved) {
    try {
      return await context.decodeAudioData(await saved.arrayBuffer());
    } catch {
      await cache?.delete(url).catch(() => false);
    }
  }
  return undefined;
}

export async function loadSamplePack(context: BaseAudioContext, pack: InstrumentPack): Promise<{
  buffer: AudioBuffer; status: 'cached' | 'ready' | 'previous';
}> {
  const url = new URL(pack.file, document.baseURI).href;
  const previousUrl = pack.previousFile ? new URL(pack.previousFile, document.baseURI).href : undefined;
  const cache = await globalThis.caches?.open(instrumentCache).catch((): undefined => undefined);
  const saved = await decodeSaved(context, cache, url);
  if (saved) return { buffer: saved, status: 'cached' };

  try {
    const response = await fetch(url);
    if (!response.ok) throw new Error(`Instrument download failed (${response.status}).`);
    const copy = cache && response.clone();
    const buffer = await context.decodeAudioData(await response.arrayBuffer());
    const cached = !!(cache && copy && await cache.put(url, copy).then(() => true, () => false));
    if (cached && previousUrl) await cache?.delete(previousUrl).catch(() => false);
    return { buffer, status: cached ? 'cached' : 'ready' };
  } catch (error) {
    // Keep an earlier download playable when the replacement cannot be fetched.
    const previous = previousUrl && await decodeSaved(context, cache, previousUrl);
    if (previous) return { buffer: previous, status: 'previous' };
    throw error;
  }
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
  elapsed: number,
): AudioBufferSourceNode | undefined {
  const { regions, rate } = pack;
  const region = regions.find(([highestKey]) => pitch <= highestKey) ?? regions[regions.length - 1];
  const [, rootKey, startFrame, frameCount, loopStart, loopEnd] = region;
  const playbackRate = 2 ** ((pitch - rootKey) / 12);
  const sampleFrame = elapsed * playbackRate * rate;
  const loops = loopStart !== undefined && loopEnd !== undefined;
  if (!loops && sampleFrame >= frameCount) return undefined;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = playbackRate;
  source.connect(destination);
  if (loops) {
    source.loop = true;
    source.loopStart = (startFrame + loopStart) / rate;
    source.loopEnd = (startFrame + loopEnd) / rate;
    const frame = sampleFrame < loopEnd ? sampleFrame : loopStart + (sampleFrame - loopStart) % (loopEnd - loopStart);
    source.start(when, (startFrame + frame) / rate);
  } else {
    source.start(when, (startFrame + sampleFrame) / rate, (frameCount - sampleFrame) / rate);
  }
  return source;
}
