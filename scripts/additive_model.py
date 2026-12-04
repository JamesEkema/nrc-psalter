"""Analyze recorded notes and compress the coefficients for the browser instrument worker."""

import zlib
from struct import pack

import numpy as np
from scipy.fft import rfft
from scipy.signal import find_peaks, hilbert, windows


def choose_frequencies(signal, rate, max_partials):
    fft_frames = 131072
    scores = np.zeros(fft_frames // 2 + 1)
    for start, end, weight in [(0, .18, .36), (.12, .82, .48), (.72, 2.75, .16)]:
        segment = signal[round(start * rate):round(end * rate)]
        window = windows.hann(len(segment))
        magnitude = np.abs(rfft(segment * window, fft_frames)) / window.sum()
        scores += weight * magnitude**2
    bins = np.arange(len(scores)) * rate / fft_frames
    # Give quieter high partials a chance to carry the character of the strike.
    scores *= np.minimum((1 + bins / 300)**.8, 7)
    peaks, _ = find_peaks(scores, distance=23 * fft_frames / rate)
    peaks = peaks[(bins[peaks] > 55) & (bins[peaks] < 12500)]
    peaks = peaks[np.argsort(scores[peaks])[::-1]]
    for peak in peaks[:max_partials]:
        if scores[peak] < scores[peaks[0]] * 1e-6:
            break
        left, mid, right = np.log(scores[peak - 1:peak + 2])
        fraction = .5 * (left - right) / (left - 2 * mid + right)
        yield (peak + fraction) * rate / fft_frames


def fit_note(signal, rate, frame_marks, max_partials):
    times = frame_marks / rate
    analytic = hilbert(signal)
    padding = .10
    # Retain faster amplitude and phase changes during the attack.
    fast_mix = np.clip((.095 - times) / .053, 0, 1)
    partials = []
    extended = np.pad(analytic, round(rate * padding))
    sample_times = np.arange(len(extended)) / rate - padding
    for frequency in choose_frequencies(signal, rate, max_partials):
        # Low-pass the demodulated waveform at the control points, retaining beating and phase.
        shifted = extended * np.exp(-2j * np.pi * frequency * sample_times)
        values = np.empty(len(times), dtype=np.complex128)
        for index, frame in enumerate(frame_marks):
            sigma = rate * (.015 - .0065 * fast_mix[index])
            radius = round(sigma * 3.6)
            offsets = np.arange(-radius, radius + 1)
            kernel = np.exp(-.5 * (offsets / sigma)**2)
            center = frame + round(padding * rate)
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


def encode_model(notes, rate, frame_marks, max_partials):
    model = bytearray(pack('<HIHH', rate, notes.shape[1], len(notes), len(frame_marks)))
    model.extend(frame_marks.astype('<u4').tobytes())
    for note in notes:
        partials = fit_note(note.astype(float) / 32768, rate, frame_marks, max_partials)
        model.extend(pack('<B', len(partials)))
        for frequency, amplitude in partials:
            model.extend(pack('<fH', frequency, len(amplitude)))
            model.extend(amplitude.tobytes())
    return zlib.compress(model, level=9)
