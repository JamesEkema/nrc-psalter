"""Fit a compact additive model to the CC0 Steinway recordings. Requires NumPy, SciPy, and FFmpeg."""

from pathlib import Path
from subprocess import check_output

import numpy as np

from additive_model import encode_model

INSTRUMENTS = Path(__file__).resolve().parents[1] / 'public' / 'instruments'
SOURCE = INSTRUMENTS / 'steinway-b-v1.flac'
MODEL = INSTRUMENTS / 'steinway-b-model-v1.bin'
SAMPLE_RATE = 32000
NOTE_FRAMES = 204800
TIMES = np.unique(np.hstack([
    [0, .004, .008, .012, .017, .023, .030, .038, .048, .060, .074, .090, .108, .129, .152, .176, .2],
    np.arange(.222, .905, .022),
    np.arange(.92, 2.01, .033),
    np.arange(2.037, 3.54, .063),
    np.arange(3.57, 6.4, .115),
    [6.4],
]))
FRAME_MARKS = np.round(TIMES * SAMPLE_RATE).astype(int)
TIMES = FRAME_MARKS / SAMPLE_RATE


full = check_output(['ffmpeg', '-v', 'error', '-i', str(SOURCE), '-f', 's16le', 'pipe:1'])
notes = np.frombuffer(full, dtype='<i2').reshape(-1, NOTE_FRAMES)
assert len(notes) == 23
MODEL.write_bytes(encode_model(notes, SAMPLE_RATE, FRAME_MARKS, max_partials=34))
print(f'Piano model written to {MODEL} ({MODEL.stat().st_size} bytes)')
