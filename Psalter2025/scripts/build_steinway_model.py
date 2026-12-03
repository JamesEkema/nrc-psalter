"""Fit a compact additive model to the CC0 Steinway recordings. Requires NumPy, SciPy, and FFmpeg."""

import zlib
from pathlib import Path
from struct import pack
from subprocess import check_output

import numpy as np
from scipy.fft import rfft
from scipy.signal import find_peaks, hilbert, windows

INSTRUMENTS = Path(__file__).resolve().parents[1] / 'public' / 'instruments'
SOURCE = INSTRUMENTS / 'steinway-b-v1.flac'
MODEL = INSTRUMENTS / 'steinway-b-model-v1.bin'
SAMPLE_RATE = 32000
NOTE_FRAMES = 204800
FFT_FRAMES = 131072
MAX_PARTIALS = 34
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


def choose_frequencies(signal):
    scores = np.zeros(FFT_FRAMES // 2 + 1)
    for start, end, weight in [(0, .18, .36), (.12, .82, .48), (.72, 2.75, .16)]:
        segment = signal[round(start * SAMPLE_RATE):round(end * SAMPLE_RATE)]
        window = windows.hann(len(segment))
        magnitude = np.abs(rfft(segment * window, FFT_FRAMES)) / window.sum()
        scores += weight * magnitude**2
    bins = np.arange(len(scores)) * SAMPLE_RATE / FFT_FRAMES
    # Give quieter high partials a chance to carry the character of the strike.
    scores *= np.minimum((1 + bins / 300)**.8, 7)
    peaks, _ = find_peaks(scores, distance=23 * FFT_FRAMES / SAMPLE_RATE)
    peaks = peaks[(bins[peaks] > 55) & (bins[peaks] < 12500)]
    peaks = peaks[np.argsort(scores[peaks])[::-1]]
    for peak in peaks[:MAX_PARTIALS]:
        if scores[peak] < scores[peaks[0]] * 1e-6:
            break
        left, mid, right = np.log(scores[peak - 1:peak + 2])
        fraction = .5 * (left - right) / (left - 2 * mid + right)
        yield (peak + fraction) * SAMPLE_RATE / FFT_FRAMES


def fit_note(signal):
    analytic = hilbert(signal)
    padding = .10
    # Retain faster amplitude and phase changes during the attack.
    fast_mix = np.clip((.095 - TIMES) / .053, 0, 1)
    partials = []
    extended = np.pad(analytic, round(SAMPLE_RATE * padding))
    sample_times = np.arange(len(extended)) / SAMPLE_RATE - padding
    for frequency in choose_frequencies(signal):
        # Low-pass the demodulated waveform at the control points, retaining beating and phase.
        shifted = extended * np.exp(-2j * np.pi * frequency * sample_times)
        values = np.empty(len(TIMES), dtype=np.complex128)
        for index, frame in enumerate(FRAME_MARKS):
            sigma = SAMPLE_RATE * (.015 - .0065 * fast_mix[index])
            radius = round(sigma * 3.6)
            offsets = np.arange(-radius, radius + 1)
            kernel = np.exp(-.5 * (offsets / sigma)**2)
            center = frame + round(padding * SAMPLE_RATE)
            values[index] = np.dot(shifted[center + offsets], kernel / kernel.sum())
        # Start and end each regenerated note at silence.
        values[0] = 0
        values[-1] = 0
        fixed = np.rint(np.stack([values.real, values.imag], axis=-1) * 32768).astype('<i2')
        active = np.where(np.any(fixed != 0, axis=-1))[0]
        if active.size:
            end = active[-1] + 2
            partials.append((frequency, fixed[:end]))
    return partials


full = check_output(['ffmpeg', '-v', 'error', '-i', str(SOURCE), '-f', 's16le', 'pipe:1'])
notes = np.frombuffer(full, dtype='<i2').reshape(-1, NOTE_FRAMES)
assert len(notes) == 23
model = bytearray(pack('<HIHH', SAMPLE_RATE, NOTE_FRAMES, len(notes), len(FRAME_MARKS)))
model.extend(FRAME_MARKS.astype('<u4').tobytes())
for note in notes:
    partials = fit_note(note.astype(float) / 32768)
    model.extend(pack('<B', len(partials)))
    for frequency, amplitude in partials:
        model.extend(pack('<fH', frequency, len(amplitude)))
        model.extend(amplitude.tobytes())

MODEL.write_bytes(zlib.compress(model, level=9))
print(f'Piano model written to {MODEL} ({MODEL.stat().st_size} bytes)')
