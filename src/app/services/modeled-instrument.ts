import type { InstrumentPack, InstrumentRegion } from './instrument-pack';

export async function renderInstrument(context: BaseAudioContext, pack: InstrumentPack): Promise<AudioBuffer> {
  const response = await fetch(new URL(pack.file, document.baseURI));
  if (!response.ok) throw new Error(`Instrument model download failed (${response.status}).`);
  const model = await response.arrayBuffer();
  const worker = new Worker(new URL('./modeled-instrument.worker', import.meta.url), { type: 'module' });
  try {
    const rendered = await new Promise<{ rate: number; samples: Float32Array<ArrayBuffer> }>((resolve, reject) => {
      worker.onmessage = ({ data }) => {
        if (data) resolve(data);
        else reject(new Error('Instrument synthesis failed.'));
      };
      worker.onerror = event => reject(new Error(event.message));
      worker.onmessageerror = () => reject(new Error('Could not read synthesized instrument.'));
      const softenedRoots = pack.softenOvertones ? pack.regions.map(([, root]) => root) : undefined;
      worker.postMessage({ model, softenedRoots }, [model]);
    });
    const [, , lastStart, lastLength] = pack.regions[pack.regions.length - 1];
    if (rendered.rate !== pack.rate || rendered.samples.length !== lastStart + lastLength) {
      throw new Error('Synthesized instrument does not match its note regions.');
    }
    if (pack.loopCrossfadeFrames) smoothLoops(rendered.samples, pack.regions, pack.loopCrossfadeFrames);
    const buffer = context.createBuffer(1, rendered.samples.length, rendered.rate);
    buffer.copyToChannel(rendered.samples, 0);
    return buffer;
  } finally {
    worker.terminate();
  }
}

function smoothLoops(samples: Float32Array, regions: readonly InstrumentRegion[], length: number): void {
  const blend = Float64Array.from({ length }, (_, index) =>
    (1 - Math.cos(Math.PI * index / (length - 1))) / 2);
  for (const [, , start, , loopStart, loopEnd] of regions) {
    if (loopStart === undefined || loopEnd === undefined) continue;
    const from = start + loopEnd - length;
    const into = start + loopStart - length;
    for (let i = 0; i < length; i++) {
      samples[from + i] = samples[from + i] * (1 - blend[i]) + samples[into + i] * blend[i];
    }
  }
}
