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
rng = np.random.default_rng(7)

# All timing comes from src/timeline.json (written by prepare_voice.py).
import json, os
TL = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'src', 'timeline.json')))
FPS = TL['fps']
TOTAL = TL['total'] / FPS
SCN = {k: v[0] / FPS for k, v in TL['scenes'].items()}
VO_AT = [l['at'] for l in TL['vo']]
CUTS = [SCN[k] for k in ('sites', 'store', 'bot', 'auto', 'apps', 'process')]
DROP = SCN['brand']
PROC = SCN['process']
CTA = SCN['cta']
FINAL = CTA + 195 / FPS          # final hit (matches Cta component)
IMPACTS = [DROP, CTA]
# beat grid anchored on the drop, so the drop and every bar land on a beat
grid = lambda t: DROP + round((t - DROP) / BEAT) * BEAT
PROC_G, CTA_G, FINAL_G = grid(PROC), grid(CTA), grid(FINAL)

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

# Intro: tension — ticking hats, low pad, heartbeat kick, riser into the drop
place(music, pad([note(45), note(52), note(57)], DROP + 0.2, 900), 0.0, 0.8)
b = DROP - BEAT * int(DROP / BEAT)
k = 0
while b < DROP - 1e-6:
    place(drums, hat() * 0.8, b + BEAT / 2)
    if k % 2 == 0:
        place(drums, kick(0.6) * 0.6, b)
    b += BEAT
    k += 1
place(music, riser(3.0), DROP - 3.0, 0.9)


def groove(start, end, full=True):
    b, bar = start, 0
    while b < end - 1e-6:
        root, chord = prog[bar % 4]
        for k in range(4):
            tb = b + k * BEAT
            if tb >= end - 1e-6:
                break
            if full:
                place(drums, kick(), tb)
                if k in (1, 3):
                    place(drums, clap(), tb)
                place(drums, hat(), tb + BEAT / 2)
                place(drums, hat() * 0.5, tb + BEAT / 4)
                place(drums, hat() * 0.5, tb + 3 * BEAT / 4)
                place(music, bass(note(root - 12), BEAT * 0.45), tb + BEAT / 2)
                place(music, bass(note(root - 12), BEAT * 0.3), tb)
            else:
                if k in (0, 2):
                    place(drums, kick(0.8) * 0.8, tb)
                place(drums, hat(), tb + BEAT / 2)
                place(music, pluck(note(chord[k % 3] + 24)), tb, 0.9)
        seg = min(4 * BEAT, end - b)
        if full:
            place(music, pad([note(n + 12) for n in chord], seg, 2400), b, 0.55)
            place(music, stab([note(n + 12) for n in chord]), b + 1.5 * BEAT, 0.8)
            if b + 3.5 * BEAT < end:
                place(music, stab([note(n + 12) for n in chord]), b + 3.5 * BEAT, 0.6)
            for k, n in enumerate(chord + [chord[1] + 12]):
                if b + k * BEAT / 2 + 2 * BEAT < end:
                    place(music, pluck(note(n + 24)), b + k * BEAT / 2 + 2 * BEAT, 0.7)
        else:
            place(music, pad([note(n + 12) for n in chord], seg, 3000), b, 0.6)
            place(music, bass(note(root - 12), seg * 0.9), b, 0.7)
        b += 4 * BEAT
        bar += 1


groove(DROP, PROC_G, True)          # main groove under the services
groove(PROC_G, CTA_G, False)        # lighter under "how we work"
place(music, riser(2.0), CTA_G - 2.0, 0.7)

# CTA: big chords + groove up to the final hit
b, bar = CTA_G, 0
while b < FINAL_G - 1e-6:
    root, chord = prog[bar % 4]
    for k in range(4):
        tb = b + k * BEAT
        if tb >= FINAL_G - 1e-6:
            break
        place(drums, kick(), tb)
        if k in (1, 3):
            place(drums, clap(), tb)
        place(drums, hat(), tb + BEAT / 2)
        place(music, bass(note(root - 12), BEAT * 0.45), tb + BEAT / 2)
    place(music, pad([note(n + 12) for n in chord] + [note(chord[0] + 24)], min(2.0, FINAL_G - b), 3200), b, 0.6)
    b += 4 * BEAT
    bar += 1
place(music, pad([note(57), note(60), note(64), note(69)], TOTAL - FINAL_G, 2000), FINAL_G, 0.9)
place(drums, kick(1.2), FINAL_G)

# ---------------- sfx (synced to on-screen events, see FourEMPromo.tsx) ----------------
sfx = np.zeros(N)
for c in CUTS:
    place(sfx, whoosh(0.55), c - 0.3, 0.9)
for im in IMPACTS:
    place(sfx, impact(), im, 1.0)
place(sfx, impact() * 0.7, FINAL_G)
# chaos notifications: one per card (cards pop at frame 18 + i*13)
for k in range(12):
    place(sfx, ding(1100 + 180 * (k % 4)), (18 + k * 13) / FPS, 0.8)
F = lambda scene, frame: SCN[scene] + frame / FPS
ev_pop = [F('sites', 8), F('sites', 18), F('store', 4), F('store', 36), F('store', 58),
          F('bot', 4), F('bot', 24), F('bot', 70), F('auto', 4), F('auto', 10), F('auto', 56)]
ev_click = [F('sites', 33), F('store', 17), F('bot', 51)]
ev_ding = [F('sites', 38), F('store', 60), F('bot', 72)]
for tt in ev_pop:
    place(sfx, pop(800 + rng.random() * 600), tt, 0.9)
for tt in ev_click:
    place(sfx, click(), tt, 1.0)
for tt in ev_ding:
    place(sfx, ding(1560), tt, 0.9)
place(sfx, whoosh(0.7, up=True), F('apps', 0), 0.5)
# process steps light up
for k, fr in enumerate([12, 40, 68, 96, 142]):
    place(sfx, pop(1200 + k * 120), F('process', fr), 1.0)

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
    x = hp(x, 70)  # voice is already cleaned in prepare_voice.py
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
