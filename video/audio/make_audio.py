"""Builds the soundtrack for the FourEM intro: synthesized music + SFX + voiceover.

Usage: python3 make_audio.py <voice_dir> <out_dir>
  voice_dir: holds vo_1.wav … vo_9.wav (Piper TTS, any sample rate)
Writes out_dir/soundtrack.wav (44.1 kHz stereo) and prints the VO timing used.
All timing is in seconds and mirrors src/timeline.ts.
"""
import sys, wave
import numpy as np
from scipy.signal import resample_poly, butter, sosfilt

SR = 44100
BPM = 120
BEAT = 60 / BPM
TOTAL = 36.0
rng = np.random.default_rng(7)

# voiceover start times (s) — keep in sync with src/timeline.ts
VO_AT = [0.45, 6.30, 10.60, 12.60, 15.10, 18.60, 21.60, 24.70, 29.80]
# scene cuts (whoosh) and impacts
CUTS = [10.5, 12.5, 15.0, 18.5, 21.5, 24.5]
IMPACTS = [6.0, 29.5]

N = int(TOTAL * SR)
t_all = np.arange(N) / SR


def env(n, a=0.005, d=0.2, curve=4.0):
    t = np.arange(n) / SR
    att = np.clip(t / max(a, 1e-4), 0, 1)
    dec = np.exp(-curve * np.clip(t - a, 0, None) / max(d, 1e-4))
    return att * dec


def place(buf, sig, at, gain=1.0):
    i = int(at * SR)
    if i >= len(buf):
        return
    j = min(len(buf), i + len(sig))
    buf[i:j] += sig[: j - i] * gain


def lp(x, f, order=2):
    return sosfilt(butter(order, f, 'low', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, 'high', fs=SR, output='sos'), x)


def note(n):  # midi -> Hz
    return 440 * 2 ** ((n - 69) / 12)


# ---------------- instruments ----------------
def kick(strong=1.0):
    n = int(0.45 * SR)
    t = np.arange(n) / SR
    f = 48 + 110 * np.exp(-t * 28)
    ph = 2 * np.pi * np.cumsum(f) / SR
    s = np.sin(ph) * env(n, 0.001, 0.35, 5)
    click = hp(rng.standard_normal(n), 2000) * env(n, 0.0005, 0.01, 8) * 0.25
    return np.tanh((s + click) * 1.6 * strong) * 0.9


def snare():
    n = int(0.3 * SR)
    t = np.arange(n) / SR
    tone = np.sin(2 * np.pi * 190 * t) * env(n, 0.001, 0.08, 5) * 0.5
    noise = hp(rng.standard_normal(n), 1500) * env(n, 0.001, 0.18, 5) * 0.6
    return (tone + noise) * 0.7


def clap():
    n = int(0.35 * SR)
    noise = sosfilt(butter(2, [900, 4000], 'band', fs=SR, output='sos'), rng.standard_normal(n))
    e = np.zeros(n)
    for k, off in enumerate([0, 0.011, 0.022]):
        i = int(off * SR)
        e[i:] += env(n - i, 0.0005, 0.02 if k < 2 else 0.2, 4)
    return noise * e * 0.55


def hat(open_=False):
    n = int((0.25 if open_ else 0.06) * SR)
    s = hp(rng.standard_normal(n), 7000) * env(n, 0.0005, 0.2 if open_ else 0.03, 4)
    return s * 0.28


def bass(freq, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    saw = 2 * ((t * freq) % 1) - 1
    sub = np.sin(2 * np.pi * freq * t)
    s = lp(saw * 0.6 + sub * 0.8, 700) * env(n, 0.004, dur * 0.9, 2.2)
    return np.tanh(s * 1.4) * 0.55


def pad(freqs, dur, bright=1800):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.zeros(n)
    for fq in freqs:
        for det in (-0.12, 0.0, 0.12):
            f = fq * 2 ** (det / 12)
            s += 2 * ((t * f + rng.random()) % 1) - 1
    s = lp(s / (len(freqs) * 3), bright, 2)
    a = np.minimum(1, t / 0.6) * np.minimum(1, (dur - t) / 0.6)
    return s * a * 0.5


def stab(freqs, dur=0.22):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = sum(2 * ((t * f) % 1) - 1 for f in freqs) / len(freqs)
    return lp(s, 3200) * env(n, 0.002, dur, 5) * 0.45


def pluck(freq, dur=0.35):
    n = int(dur * SR)
    t = np.arange(n) / SR
    s = np.sin(2 * np.pi * freq * t) + 0.4 * np.sin(4 * np.pi * freq * t)
    return s * env(n, 0.002, dur, 6) * 0.25


# ---------------- sfx ----------------
def whoosh(dur=0.6, up=True):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    seg = 512
    for i in range(0, n, seg):
        p = i / n
        fc = 300 + 7000 * (p if up else 1 - p) ** 2
        lo, hi = max(80, fc * 0.6), min(SR / 2 - 100, fc * 1.6)
        out[i:i + seg] = sosfilt(butter(2, [lo, hi], 'band', fs=SR, output='sos'), noise[i:i + seg])
    shape = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 1.5
    return out * shape * 0.6


def riser(dur=3.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    noise = rng.standard_normal(n)
    out = np.zeros(n)
    seg = 1024
    for i in range(0, n, seg):
        p = i / n
        fc = 400 + 9000 * p ** 2
        out[i:i + seg] = sosfilt(butter(2, [fc * 0.5, min(SR / 2 - 100, fc * 1.5)], 'band', fs=SR, output='sos'), noise[i:i + seg])
    tone = np.sin(2 * np.pi * np.cumsum(200 + 600 * (t / dur) ** 2) / SR) * 0.25
    return (out * 0.5 + tone) * (t / dur) ** 2


def impact():
    n = int(2.2 * SR)
    t = np.arange(n) / SR
    boom = np.sin(2 * np.pi * np.cumsum(35 + 80 * np.exp(-t * 6)) / SR) * env(n, 0.001, 1.6, 3)
    crash = hp(rng.standard_normal(n), 3000) * env(n, 0.001, 1.4, 3) * 0.35
    return np.tanh((boom * 1.2 + crash)) * 0.9


def ding(freq=1320):
    n = int(0.5 * SR)
    t = np.arange(n) / SR
    s = (np.sin(2 * np.pi * freq * t) + 0.5 * np.sin(2 * np.pi * freq * 1.5 * t)) * env(n, 0.002, 0.4, 5)
    return s * 0.18


def click():
    n = int(0.03 * SR)
    return hp(rng.standard_normal(n), 3000) * env(n, 0.0003, 0.01, 6) * 0.35


def pop(freq=900):
    n = int(0.09 * SR)
    t = np.arange(n) / SR
    f = freq * (1 + 1.5 * np.exp(-t * 60))
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * env(n, 0.001, 0.07, 5) * 0.22


# ---------------- music ----------------
music = np.zeros(N)
drums = np.zeros(N)

# progression (A minor): Am  F  C  G   — one chord per bar (4 beats = 2 s)
prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [55, 60, 64]), (55, [55, 59, 62])]

# Intro 0–6 s: tension — ticking hats, low pad, heartbeat kick, riser into the drop
music += 0  # placeholder for clarity
place(music, pad([note(45), note(52), note(57)], 6.2, 900), 0.0, 0.8)
b = 0.0
while b < 6.0:
    place(drums, hat() * 0.8, b + BEAT / 2)
    if int(round(b / BEAT)) % 2 == 0:
        place(drums, kick(0.6) * 0.6, b)
    b += BEAT
place(music, riser(3.0), 3.0, 0.9)

# Main 6–24.5 s: full groove
b = 6.0
bar = 0
while b < 24.5 - 1e-6:
    root, chord = prog[bar % 4]
    for k in range(4):
        tb = b + k * BEAT
        if tb >= 24.5:
            break
        place(drums, kick(), tb)
        if k in (1, 3):
            place(drums, clap(), tb)
        place(drums, hat(), tb + BEAT / 2)
        place(drums, hat() * 0.5, tb + BEAT / 4)
        place(drums, hat() * 0.5, tb + 3 * BEAT / 4)
        # offbeat bass
        place(music, bass(note(root - 12), BEAT * 0.45), tb + BEAT / 2)
        place(music, bass(note(root - 12), BEAT * 0.3), tb)
    place(music, pad([note(n + 12) for n in chord], 2.0, 2400), b, 0.55)
    # stabs on the "and" of 2 and 4
    place(music, stab([note(n + 12) for n in chord]), b + 1.5 * BEAT, 0.8)
    place(music, stab([note(n + 12) for n in chord]), b + 3.5 * BEAT, 0.6)
    # little arpeggio
    for k, n in enumerate(chord + [chord[1] + 12]):
        place(music, pluck(note(n + 24)), b + k * BEAT / 2 + 2 * BEAT, 0.7)
    b += 4 * BEAT
    bar += 1

# Process 24.5–29.5 s: lighter — kick on 1 and 3, hats, pad; riser into the CTA
b = 24.5
bar = 0
while b < 29.5 - 1e-6:
    root, chord = prog[bar % 4]
    for k in range(4):
        tb = b + k * BEAT
        if tb >= 29.5:
            break
        if k in (0, 2):
            place(drums, kick(0.8) * 0.8, tb)
        place(drums, hat(), tb + BEAT / 2)
        place(music, pluck(note(chord[k % 3] + 24)), tb, 0.9)
    place(music, pad([note(n + 12) for n in chord], 2.0, 3000), b, 0.6)
    place(music, bass(note(root - 12), 1.8), b, 0.7)
    b += 4 * BEAT
    bar += 1
place(music, riser(2.0), 27.5, 0.7)

# CTA 29.5–36 s: big chords, groove, final hit and tail
b = 29.5
bar = 0
while b < 34.5 - 1e-6:
    root, chord = prog[bar % 4]
    for k in range(4):
        tb = b + k * BEAT
        if tb >= 34.5:
            break
        place(drums, kick(), tb)
        if k in (1, 3):
            place(drums, clap(), tb)
        place(drums, hat(), tb + BEAT / 2)
        place(music, bass(note(root - 12), BEAT * 0.45), tb + BEAT / 2)
    place(music, pad([note(n + 12) for n in chord] + [note(chord[0] + 24)], 2.0, 3200), b, 0.6)
    b += 4 * BEAT
    bar += 1
place(music, pad([note(57), note(60), note(64), note(69)], 3.0, 2000), 34.5, 0.9)
place(drums, kick(1.2), 34.5)

# ---------------- sfx ----------------
sfx = np.zeros(N)
for c in CUTS:
    place(sfx, whoosh(0.55), c - 0.3, 0.9)
for im in IMPACTS:
    place(sfx, impact(), im, 1.0)
place(sfx, impact() * 0.7, 34.5)
# chaos notifications in the intro
for k, tt in enumerate(np.linspace(0.6, 5.4, 14)):
    place(sfx, ding(1100 + 180 * (k % 4)), tt + rng.random() * 0.1, 0.8)
# UI pops / clicks in the service scenes
for tt in [11.0, 11.4, 11.8, 13.0, 13.3, 13.6, 14.2, 15.5, 16.4, 17.3, 19.0, 19.5, 20.0, 22.0, 22.4, 22.8]:
    place(sfx, pop(800 + rng.random() * 600), tt, 0.9)
for tt in [11.9, 14.0, 17.6]:
    place(sfx, click(), tt, 1.0)
# process ticks (on beats as steps light up)
for k in range(5):
    place(sfx, pop(1200 + k * 120), 25.2 + k * 0.85, 1.0)
place(sfx, whoosh(0.8), 29.0, 0.7)

# ---------------- voice ----------------
vo = np.zeros(N)
vdir = sys.argv[1]
for i, at in enumerate(VO_AT, start=1):
    with wave.open(f'{vdir}/vo_{i}.wav') as w:
        sr = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    if sr != SR:
        g = np.gcd(sr, SR)
        x = resample_poly(x, SR // g, sr // g)
    x = hp(x, 90)
    # gentle presence boost + soft compression
    x = x + 0.35 * sosfilt(butter(2, [2500, 6000], 'band', fs=SR, output='sos'), x)
    x = np.tanh(x * 2.2) / np.tanh(2.2)
    place(vo, x, at, 0.95)

# ducking: music sits lower under the voice
vo_env = np.abs(vo)
win = int(0.25 * SR)
vo_env = np.convolve(vo_env, np.ones(win) / win, mode='same')
duck = 1 - 0.55 * np.clip(vo_env / (vo_env.max() * 0.25 + 1e-9), 0, 1)

beds = (music * 0.55 + drums * 0.6) * duck
# stereo: little width from delayed copy on music
d = int(0.012 * SR)
L = beds + sfx * 0.8 + vo
R = np.concatenate([np.zeros(d), beds[:-d]]) + sfx * 0.8 + vo

# fade out tail
fade = np.ones(N)
fo = int(1.2 * SR)
fade[-fo:] = np.linspace(1, 0, fo)
L, R = L * fade, R * fade

peak = max(np.abs(L).max(), np.abs(R).max())
L, R = L / peak * 0.95, R / peak * 0.95
L, R = np.tanh(L * 1.3) / np.tanh(1.3), np.tanh(R * 1.3) / np.tanh(1.3)

out = np.stack([L, R], axis=1)
out = (out * 32767).astype(np.int16)
with wave.open(f'{sys.argv[2]}/soundtrack.wav', 'wb') as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes(out.tobytes())
print('ok', TOTAL, 's')
