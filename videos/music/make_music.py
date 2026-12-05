"""Synthesizes the FourEM background track (original, no samples).

Upbeat 112 BPM groove in A minor: Am – F – C – G.
Writes public/music.wav (44.1 kHz stereo, ~26 s).
Run: python3 music/make_music.py
"""
import numpy as np
import wave
from pathlib import Path

SR = 44100
BPM = 112
BEAT = 60 / BPM
BAR = BEAT * 4
BARS = 12
LEN = int(SR * (BAR * BARS + 3))
rng = np.random.default_rng(7)

def t_(sec):
    return np.arange(int(SR * sec)) / SR

def midi(n):
    return 440 * 2 ** ((n - 69) / 12)

def lowpass(x, cutoff):
    a = np.exp(-2 * np.pi * cutoff / SR)
    y = np.empty_like(x)
    acc = 0.0
    for i, v in enumerate(x):
        acc = (1 - a) * v + a * acc
        y[i] = acc
    return y

def lowpass_fast(x, cutoff, passes=2):
    # FFT brick-ish lowpass with soft knee (fast for long buffers)
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 / (1 + (f / cutoff) ** (2 * passes))
    return np.fft.irfft(X, len(x))

def highpass_fast(x, cutoff):
    X = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / SR)
    X *= 1 - 1 / (1 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x))

def place(buf, sig, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    n = min(len(sig), len(buf) - i)
    buf[i:i + n] += sig[:n] * gain

# chords (MIDI): Am, F, C, G
chords = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]]
roots = [45, 41, 48, 43]

L = np.zeros(LEN)
R = np.zeros(LEN)
kick_env = np.ones(LEN)  # sidechain gain

# ---- drums ----
def kick():
    t = t_(0.45)
    f = 45 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * np.exp(-t * 7.5) + 0.3 * np.sin(ph * 2) * np.exp(-t * 40)

def clap():
    t = t_(0.25)
    n = rng.standard_normal(len(t))
    n = highpass_fast(lowpass_fast(n, 2500), 900)
    env = np.exp(-t * 22) * (1 + 0.6 * (np.sin(2 * np.pi * 90 * t) > 0) * (t < 0.03))
    return n * env

def hat(open_=False):
    t = t_(0.18 if open_ else 0.05)
    n = highpass_fast(rng.standard_normal(len(t)), 7000)
    return n * np.exp(-t * (18 if open_ else 90))

K, CL, HC, HO = kick(), clap(), hat(), hat(True)
drums = np.zeros(LEN)
for bar in range(BARS):
    b0 = bar * BAR
    full = 1 <= bar < BARS - 1
    for beat in range(4):
        at = b0 + beat * BEAT
        if full or (bar == 0 and beat >= 2):
            place(drums, K, at, 0.9)
            i = int(at * SR)
            dur = int(BEAT * SR * 0.6)
            env = 1 - 0.65 * np.exp(-np.arange(dur) / (SR * 0.09))
            kick_env[i:i + dur] = np.minimum(kick_env[i:i + dur], env[: len(kick_env[i:i + dur])])
        if full and beat in (1, 3):
            place(drums, CL, at, 0.35)
        if full or bar == 0:
            place(drums, HC, at + BEAT / 2, 0.16 if bar else 0.08)
            if beat == 3 and bar % 2 == 1:
                place(drums, HO, at + BEAT * 0.75, 0.1)
    # small fill into the drop
    if bar == 0:
        for k in range(4):
            place(drums, CL, b0 + 3 * BEAT + k * BEAT / 4, 0.12 + k * 0.05)

# ---- bass ----
bass = np.zeros(LEN)
for bar in range(1, BARS):
    root = roots[bar % 4] if bar < BARS - 1 else 45
    for e in range(8):
        at = bar * BAR + e * BEAT / 2
        t = t_(BEAT / 2 * 0.95)
        fr = midi(root + (12 if e in (3, 7) else 0))
        s = np.sin(2 * np.pi * fr * t) + 0.25 * np.sin(4 * np.pi * fr * t)
        s *= np.minimum(1, t * 200) * np.exp(-t * 3)
        place(bass, s, at, 0.32)
        if bar == BARS - 1:
            break

# ---- pad ----
pad_l = np.zeros(LEN)
pad_r = np.zeros(LEN)
for bar in range(BARS):
    ch = chords[bar % 4] if bar < BARS - 1 else chords[0]
    dur = BAR * (2.5 if bar == BARS - 1 else 1.02)
    t = t_(dur)
    sl = np.zeros(len(t))
    sr_ = np.zeros(len(t))
    for n in ch + [ch[0] + 12]:
        for d, side in ((-0.09, 0), (0.09, 1), (0.0, 2)):
            fr = midi(n) * 2 ** (d / 12)
            saw = 2 * ((fr * t + rng.random()) % 1) - 1
            if side == 0:
                sl += saw
            elif side == 1:
                sr_ += saw
            else:
                sl += saw * 0.5
                sr_ += saw * 0.5
    env = np.minimum(1, t / 0.25) * np.minimum(1, (dur - t) / 0.2)
    place(pad_l, sl * env, bar * BAR, 0.035)
    place(pad_r, sr_ * env, bar * BAR, 0.035)
pad_l = lowpass_fast(pad_l, 1500)
pad_r = lowpass_fast(pad_r, 1500)

# ---- pluck arpeggio ----
def pluck(fr, dur=0.35):
    t = t_(dur)
    s = sum((0.6 ** k) * np.sin(2 * np.pi * fr * (k + 1) * t) for k in range(5))
    return s * np.exp(-t * 9) * np.minimum(1, t * 400)

arp_l = np.zeros(LEN)
arp_r = np.zeros(LEN)
pattern = [0, 1, 2, 3, 2, 1, 2, 3, 0, 2, 1, 3, 2, 1, 3, 2]
for bar in range(BARS - 1):
    ch = chords[bar % 4]
    notes = [ch[0] + 12, ch[1] + 12, ch[2] + 12, ch[0] + 24]
    for s in range(16):
        if bar == 0 and s < 8:
            continue
        at = bar * BAR + s * BEAT / 4
        p = pluck(midi(notes[pattern[s]]))
        pan = 0.5 + 0.35 * np.sin(s / 16 * 2 * np.pi)
        place(arp_l, p, at, 0.07 * (1 - pan) * 2)
        place(arp_r, p, at, 0.07 * pan * 2)
# final chord bell
for n in chords[0]:
    place(arp_l, pluck(midi(n + 12), 2.5), (BARS - 1) * BAR, 0.08)
    place(arp_r, pluck(midi(n + 12), 2.5), (BARS - 1) * BAR + 0.01, 0.08)

# ---- reverb (simple convolution) ----
def reverb(x, sec=1.6, mix=0.18):
    ir_t = t_(sec)
    ir = rng.standard_normal(len(ir_t)) * np.exp(-ir_t * 4)
    ir = lowpass_fast(ir, 5000)
    n = len(x) + len(ir)
    y = np.fft.irfft(np.fft.rfft(x, n) * np.fft.rfft(ir, n), n)[: len(x)]
    y /= np.max(np.abs(y)) + 1e-9
    return x + y * mix * np.max(np.abs(x))

L = (pad_l + arp_l) * kick_env + bass * kick_env + drums
R = (pad_r + arp_r) * kick_env + bass * kick_env + drums
L = reverb(L)
R = reverb(R)

# gentle master: soft clip + fade out
mix = np.stack([L, R], 1)
mix /= np.max(np.abs(mix)) * 1.05
mix = np.tanh(mix * 1.6) / np.tanh(1.6)
fade = np.ones(LEN)
fade_len = int(SR * 2.5)
fade[-fade_len:] = np.linspace(1, 0, fade_len) ** 2
mix *= fade[:, None] * 0.89

out = Path(__file__).resolve().parent.parent / 'public' / 'music.wav'
with wave.open(str(out), 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mix * 32767).astype('<i2').tobytes())
print(out, round(LEN / SR, 1), 's')
