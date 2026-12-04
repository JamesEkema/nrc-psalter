"""Build the noise-reduced VCSL Kawai grand pack from the Sustains WAV folder."""

import argparse
from pathlib import Path
import re
from subprocess import check_output, run

import numpy as np
from scipy.ndimage import gaussian_filter1d, percentile_filter
from scipy.signal import stft, istft

rate = 32000
length = 204800
roots = range(38, 83, 2)
notes = 'C C# D D# E F F# G G# A A# B'.split()
destination = Path(__file__).resolve().parents[1] / 'public' / 'instruments' / 'kawai-grand-v2.flac'


def wav(path):
    return np.frombuffer(check_output([
        'ffmpeg','-v','error','-i',str(path),'-t','8','-ac','1','-ar',str(rate),'-f','f32le','pipe:1',
    ]),dtype='<f4').astype(float)

def original_note(path, source_key, key):
    mono = wav(path)
    width = rate//200
    rms = np.sqrt(np.mean(mono[:len(mono)//width*width].reshape(-1,width)**2,axis=1))
    attack = int(np.flatnonzero(rms > rms.max()*.035)[0])*width
    start = max(0,attack-round(.006*rate))
    frames = start + np.arange(length)*2**((key-source_key)/12)
    return np.interp(frames,np.arange(len(mono)),mono)*(.93*16)

def clean_note(mono):
    size = 2048
    overlap = 1536
    frequencies, times, spectrum = stft(mono, fs=rate, nperseg=size, noverlap=overlap)
    power = abs(spectrum)**2
    # In the decay, most bins contain only room/mic noise. Exclude the loudest bins from the noise estimate.
    quiet = np.median(power[:, (times >= 2.8) & (times < 5.3)],axis=1)
    noise = percentile_filter(quiet, percentile=40, size=11)
    noise = gaussian_filter1d(noise, sigma=1.5)
    smoothed = gaussian_filter1d(power, sigma=1.1, axis=1)
    ratio = smoothed / np.maximum(noise[:,None], 1e-14)
    strength = np.interp(frequencies, [0,650,2000,3200,rate/2], [0,0,.65,1,1])
    attenuation = np.sqrt(np.clip(1 - 2.7 / np.maximum(ratio, 1e-10), .018, 1))
    attenuation = gaussian_filter1d(attenuation, sigma=.75, axis=1)
    gain = 1 - strength[:,None]*(1-attenuation)
    # Protect the broadband hammer onset and apply the reduction smoothly during decay.
    amount = np.interp(times,[0,.012,.067],[.48,.68,1.])
    _, clean = istft(spectrum*(1-amount*(1-gain)),fs=rate,nperseg=size,noverlap=overlap)
    return clean[:len(mono)]

def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('sustains', type=Path, help='Path to Grand Piano, Kawai/Sustains')
    source = parser.parse_args().sustains
    samples = {}
    for path in sorted(source.glob('GPiano_sus_*_v2_rr1_Player.wav')):
        note, octave = re.fullmatch(r'GPiano_sus_([A-G]#?)(-?\d+)_v2_rr1_Player',path.stem).groups()
        key = 12 * (int(octave) + 2) + notes.index(note)
        samples[key] = path
    if not samples:
        parser.error('No Player microphone velocity layer 2 WAVs found')

    result = []
    ending = round(.12 * rate)
    for key in roots:
        source_key = min(samples, key=lambda pitch: abs(key - pitch))
        cleaned = clean_note(original_note(samples[source_key], source_key, key))
        cleaned[-ending:] *= np.linspace(1, 0, ending)
        result.append(cleaned)

    signal = np.concatenate(result)
    if np.max(np.abs(signal)) >= 1:
        raise ValueError('Kawai pack exceeds PCM headroom')
    pcm = (np.rint(signal * 8191).astype(np.int16) * 4).astype('<i2')
    run([
        'ffmpeg', '-v', 'error', '-y', '-f', 's16le', '-ar', str(rate), '-ac', '1',
        '-i', 'pipe:0', '-c:a', 'flac', '-compression_level', '8', str(destination),
    ], input=pcm.tobytes(), check=True)
    print(f'{destination} ({destination.stat().st_size} bytes)')


if __name__ == '__main__':
    main()
