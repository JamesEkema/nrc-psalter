import type { PianoSamplePack } from './sampled-piano';

export async function renderPiano(context: BaseAudioContext, pack: PianoSamplePack): Promise<AudioBuffer> {
  const response = await fetch(new URL(pack.file, document.baseURI));
  if (!response.ok) throw new Error(`Piano model download failed (${response.status}).`);
  const model = await response.arrayBuffer();
  const worker = new Worker(new URL('./modeled-piano.worker', import.meta.url), { type: 'module' });
  try {
    const rendered = await new Promise<{ rate: number; samples: Float32Array<ArrayBuffer> }>((resolve, reject) => {
      worker.onmessage = ({ data }) => {
        if (data) resolve(data);
        else reject(new Error('Piano synthesis failed.'));
      };
      worker.onerror = event => reject(new Error(event.message));
      worker.onmessageerror = () => reject(new Error('Could not read synthesized piano.'));
      worker.postMessage(model, [model]);
    });
    const [, , lastStart, lastLength] = pack.regions[pack.regions.length - 1];
    if (rendered.rate !== pack.rate || rendered.samples.length !== lastStart + lastLength) {
      throw new Error('Synthesized piano does not match its note regions.');
    }
    const buffer = context.createBuffer(1, rendered.samples.length, rendered.rate);
    buffer.copyToChannel(rendered.samples, 0);
    return buffer;
  } finally {
    worker.terminate();
  }
}
