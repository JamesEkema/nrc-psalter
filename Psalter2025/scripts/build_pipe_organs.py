"""Pack the VCSL church organ registrations. Requires NumPy, SciPy, and FFmpeg."""

import argparse
from pathlib import Path
from subprocess import check_output, run

import numpy as np
from scipy.signal import correlate

from additive_model import encode_model

PROJECT = Path(__file__).resolve().parents[1]
INSTRUMENTS = PROJECT / 'public' / 'instruments'
REGIONS = PROJECT / 'src' / 'app' / 'services' / 'pipe-organ-regions.ts'
KEYS = range(36, 85, 3)
RATE = 32000
FRAMES = round(2.52 * RATE)
LOOP_START = round(.79 * RATE)
CROSSFADE = round(.060 * RATE)
MARKS = np.rint(np.hstack([
    [0, .004, .008, .012, .017, .023, .030, .038, .048, .060, .074, .090, .108, .129,
     .152, .176, .2],
    np.arange(.222, 2.50, .026),
    [FRAMES / RATE],
]) * RATE).astype(int)


def source_file(folder, registration, key):
    # VCSL labels middle C as C3 in these two folders.
    octave = key // 12 - 2
    name = ['C', 'D#', 'F#', 'A'][key % 12 // 3] + str(octave)
    if registration == 'full':
        return folder / 'Loud' / f'Rode_Man3Open_{name}.wav'
    return folder / 'Quiet' / f'NT5_Man3Quiet_{name}_rr1.wav'


def read_note(path):
    raw = check_output([
        'ffmpeg', '-v', 'error', '-i', str(path), '-ac', '1', '-ar', str(RATE), '-f', 'f32le', 'pipe:1',
    ])
    samples = np.frombuffer(raw, dtype='<f4')
    width = RATE // 200
    blocks = samples[:len(samples) // width * width].reshape(-1, width)
    envelope = np.sqrt(np.mean(blocks**2, axis=1))
    steady = np.percentile(envelope[:round(.9 * RATE / width)], 80)
    onset = int(np.flatnonzero(envelope > steady * .09)[0]) * width
    start = max(0, onset - round(.012 * RATE))
    return samples[start:start + FRAMES]


def choose_loop_end(note):
    # Match the pipe waveforms around the wrap before applying the crossfade.
    low, high = (round(t * RATE) for t in (2.20, 2.39))
    reference = note[LOOP_START - CROSSFADE:LOOP_START].astype(float)
    search = note[low - CROSSFADE:high].astype(float)
    energy = np.hstack([0, np.cumsum(search**2)])
    norms = np.sqrt((energy[CROSSFADE:] - energy[:-CROSSFADE]) * np.dot(reference, reference))
    similarity = correlate(search, reference, mode='valid') / norms
    return low + int(np.argmax(similarity))


def write_pack(source, registration):
    signal = np.stack([read_note(source_file(source, registration, key)) for key in KEYS])
    signal *= .94 / np.max(np.abs(signal))
    ends = [choose_loop_end(note) for note in signal]
    dry = np.rint(signal * 32767).astype('<i2')
    stem = INSTRUMENTS / f'vcsl-pipe-organ-{registration}-v1'
    model = stem.with_suffix('.bin')
    model.write_bytes(encode_model(dry, RATE, MARKS, max_partials=26))
    blend = (1 - np.cos(np.linspace(0, np.pi, CROSSFADE))) / 2
    for note, end in zip(signal, ends):
        note[end - CROSSFADE:end] = (
            note[end - CROSSFADE:end] * (1 - blend) + note[LOOP_START - CROSSFADE:LOOP_START] * blend
        )
    recording = stem.with_suffix('.flac')
    run([
        'ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(RATE), '-ac', '1',
        '-i', 'pipe:0', '-c:a', 'flac', '-compression_level', '8', str(recording),
    ], input=np.rint(signal * 32767).astype('<i2').tobytes(), check=True)
    rows = [
        [key + 1 if key != KEYS[-1] else 127, key, i * FRAMES, FRAMES, LOOP_START, end]
        for i, (key, end) in enumerate(zip(KEYS, ends))
    ]
    print(registration, recording.stat().st_size, 'bytes sampled,', model.stat().st_size, 'bytes modeled')
    return rows, recording.stat().st_size


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source', type=Path, help='The VCSL Pipe Organ directory with Loud and Quiet folders')
    source = parser.parse_args().source
    metadata = [
        "import type { InstrumentRegion } from './instrument-pack';",
        '',
        '// The two organ registrations share note pitches and loop start. Loop ends are phase-aligned per note.',
        f'export const pipeOrganRate = {RATE};',
        f'export const pipeOrganLoopCrossfade = {CROSSFADE};',
        '',
    ]
    for registration in ('full', 'quiet'):
        rows, download = write_pack(source, registration)
        metadata.extend([
            f'export const {registration}OrganDownloadBytes = {download};',
            f'export const {registration}OrganRegions: readonly InstrumentRegion[] = [',
            *[f'  {row},' for row in rows],
            '];',
            '',
        ])
    REGIONS.write_text('\n'.join(metadata))


if __name__ == '__main__':
    main()
