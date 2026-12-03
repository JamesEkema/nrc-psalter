interface SynthesisRequest {
  readonly model: ArrayBuffer;
  readonly softenedRoots?: readonly number[];
}

function softenedOrganGain(ratio: number): number {
  if (Math.abs(ratio - 1) < 0.065) return 1.14;
  // Tame the sub-octave and off-harmonic mixture pipes more than the principal overtones.
  if (ratio < 0.8 || Math.abs(ratio - Math.round(ratio)) > 0.19) return 0.56;
  return 0.89 - 0.28 * Math.min(1, Math.max(0, ratio - 2) / 6);
}

async function synthesizeInstrument({ model, softenedRoots }: SynthesisRequest): Promise<{
  rate: number;
  samples: Float32Array<ArrayBuffer>;
}> {
  const stream = new Blob([model]).stream().pipeThrough(new DecompressionStream('deflate'));
  const data = new DataView(await new Response(stream).arrayBuffer());
  const rate = data.getUint16(0, true);
  const framesPerNote = data.getUint32(2, true);
  const noteCount = data.getUint16(6, true);
  const frameCount = data.getUint16(8, true);
  let cursor = 10;
  // Every partial shares these amplitude control points in time.
  const frames = Array.from({ length: frameCount }, () => {
    const frame = data.getUint32(cursor, true);
    cursor += 4;
    return frame;
  });
  const samples = new Float32Array(noteCount * framesPerNote);
  for (let note = 0; note < noteCount; note++) {
    const noteStart = note * framesPerNote;
    const partials = data.getUint8(cursor++);
    const fundamental = softenedRoots ? 440 * 2 ** ((softenedRoots[note] - 69) / 12) : undefined;
    for (let partial = 0; partial < partials; partial++) {
      const frequency = data.getFloat32(cursor, true);
      const points = data.getUint16(cursor + 4, true);
      cursor += 6;
      const step = 2 * Math.PI * frequency / rate;
      const cosStep = Math.cos(step);
      const sinStep = Math.sin(step);
      const scale = (fundamental === undefined ? 1 : softenedOrganGain(frequency / fundamental)) / 32768;
      for (let point = 0; point < points - 1; point++) {
        const start = frames[point];
        const end = frames[point + 1];
        const length = end - start;
        let real = data.getInt16(cursor, true) * scale;
        let imaginary = data.getInt16(cursor + 2, true) * scale;
        const realStep = (data.getInt16(cursor + 4, true) * scale - real) / length;
        const imaginaryStep = (data.getInt16(cursor + 6, true) * scale - imaginary) / length;
        cursor += 4;
        let cos = Math.cos(step * start);
        let sin = Math.sin(step * start);
        // Rotate the oscillator one sample at a time while interpolating amplitude and phase.
        for (let frame = noteStart + start; frame < noteStart + end; frame++) {
          samples[frame] += cos * real - sin * imaginary;
          real += realStep;
          imaginary += imaginaryStep;
          const nextCos = cos * cosStep - sin * sinStep;
          sin = sin * cosStep + cos * sinStep;
          cos = nextCos;
        }
      }
      cursor += 4;
    }
  }
  if (cursor !== data.byteLength) throw new Error('Unexpected instrument model length.');
  return { rate, samples };
}

addEventListener('message', async ({ data }: MessageEvent<SynthesisRequest>) => {
  try {
    const rendered = await synthesizeInstrument(data);
    postMessage(rendered, [rendered.samples.buffer]);
  } catch {
    postMessage(null);
  }
});
