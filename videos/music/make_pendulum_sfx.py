"""Pendulum sound for the FourEM pendulum clip: a soft whoosh as the bob passes the
centre and a wooden tick at each end of the swing. Writes public/pendulum-sfx.wav."""
import numpy as np
import wave
from pathlib import Path

SR = 44100
FPS = 30
PERIOD = 72  # frames, must match src/Pendulum.tsx
TOTAL = PERIOD * 5
n = int(SR * TOTAL / FPS)
rng = np.random.default_rng(3)
L = np.zeros(n)
R = np.zeros(n)

def band(x, lo, hi):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (lo / np.maximum(f, 1)) ** 4) / (1 + (f / hi) ** 4)
    return np.fft.irfft(X, len(x))

def place(buf, sig, at):
    i = int(at * SR)
    m = min(len(sig), len(buf) - i)
    if m > 0:
        buf[i:i + m] += sig[:m]

def tick():
    t = np.arange(int(SR * 0.12)) / SR
    body = np.sin(2 * np.pi * 1850 * t) * np.exp(-t * 90) + 0.6 * np.sin(2 * np.pi * 920 * t) * np.exp(-t * 60)
    click = band(rng.standard_normal(len(t)), 2000, 9000) * np.exp(-t * 400) * 0.6
    return (body + click) * 0.32

def whoosh(dur):
    t = np.arange(int(SR * dur)) / SR
    env = np.sin(np.pi * t / dur) ** 2.2
    noise = rng.standard_normal(len(t))
    # sweep the band up then down so it feels like passing by
    lo = band(noise, 300, 1400)
    hi = band(noise, 1200, 4000)
    mixk = np.sin(np.pi * t / dur)
    return (lo * (1 - mixk) + hi * mixk) * env * 0.16

half = PERIOD / 2 / FPS
for k in range(int(TOTAL / (PERIOD / 2)) + 1):
    t_end = k * half
    place(L, tick() * (1.0 if k % 2 == 0 else 0.55), t_end)   # right end louder on left? keep subtle pan
    place(R, tick() * (0.55 if k % 2 == 0 else 1.0), t_end)
    centre = t_end + half / 2
    w = whoosh(half * 0.9)
    place(L, w, centre - half * 0.45)
    place(R, w * 0.95, centre - half * 0.45 + 0.004)

mix = np.stack([L, R], 1)
mix = mix / (np.max(np.abs(mix)) + 1e-9) * 0.8
out = Path(__file__).resolve().parent.parent / 'public' / 'pendulum-sfx.wav'
with wave.open(str(out), 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print(out)
