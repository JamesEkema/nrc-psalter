import { uprightRate, uprightRegions } from './upright-piano-regions';

export async function loadUprightPiano(context: BaseAudioContext): Promise<{ buffer: AudioBuffer; cached: boolean }> {
  const url = new URL('instruments/upright-kw-v1.flac', document.baseURI).href;
  const cache = await globalThis.caches?.open('nrc-psalter-instruments').catch((): undefined => undefined);
  const saved = await cache?.match(url).catch((): undefined => undefined);
  if (saved) {
    try {
      return { buffer: await context.decodeAudioData(await saved.arrayBuffer()), cached: true };
    } catch {
      await cache?.delete(url).catch(() => false);
    }
  }

  const response = await fetch(url);
  if (!response.ok) throw new Error(`Piano download failed (${response.status}).`);
  const copy = cache && response.clone();
  const buffer = await context.decodeAudioData(await response.arrayBuffer());
  const cached = !!(cache && copy && await cache.put(url, copy).then(() => true, () => false));
  return { buffer, cached };
}

export function startPianoNote(
  context: AudioContext, buffer: AudioBuffer, destination: AudioNode, pitch: number, when: number,
): AudioBufferSourceNode {
  const region = uprightRegions.find(([highestKey]) => pitch <= highestKey) ?? uprightRegions[uprightRegions.length - 1];
  const [, rootKey, startFrame, frameCount, loopStart, loopEnd] = region;
  const source = context.createBufferSource();
  source.buffer = buffer;
  source.playbackRate.value = 2 ** ((pitch - rootKey) / 12);
  source.connect(destination);
  if (loopStart !== undefined && loopEnd !== undefined) {
    source.loop = true;
    source.loopStart = (startFrame + loopStart) / uprightRate;
    source.loopEnd = (startFrame + loopEnd) / uprightRate;
    source.start(when, startFrame / uprightRate);
  } else {
    source.start(when, startFrame / uprightRate, frameCount / uprightRate);
  }
  return source;
}
