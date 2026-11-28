"""Clean up a recorded voiceover, cut it into lines and build the video timeline.

Usage: python3 prepare_voice.py <raw_audio> <words.json> <plan.json>
  raw_audio : the recording (any format ffmpeg reads)
  words.json: word timestamps from Whisper: [{w, s, e}, ...] in raw-recording seconds
  plan.json : audio/voice_plan.json

Writes:
  audio/vo/vo_<n>.wav   — processed voice per line (48 kHz mono, gaps included)
  src/timeline.json     — scenes (frames), voice lines and caption words in video time
"""
import json, os, subprocess, sys, wave
import numpy as np

FPS = 30
SR = 48000
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.dirname(HERE)

raw, words_path, plan_path = sys.argv[1:4]
plan = json.load(open(plan_path))
words = json.load(open(words_path))

# 1) whole-recording cleanup with ffmpeg (same chain for every line keeps the tone even)
clean = os.path.join(HERE, 'vo', '_clean.wav')
os.makedirs(os.path.dirname(clean), exist_ok=True)
chain = ','.join([
    'highpass=f=80',
    'afftdn=nr=10:nf=-45:tn=1',          # light broadband denoise
    'equalizer=f=250:t=q:w=1.0:g=-2.5',   # less boxy/muddy
    'equalizer=f=3500:t=q:w=1.2:g=3',     # presence / intelligibility
    'equalizer=f=10000:t=q:w=1.0:g=2',    # air
    'deesser=i=0.35',
    'acompressor=threshold=-22dB:ratio=3.5:attack=6:release=90:makeup=4',
    'loudnorm=I=-16:TP=-1.5:LRA=7',
])
subprocess.run(['ffmpeg', '-loglevel', 'error', '-y', '-i', raw, '-ac', '1', '-af', chain, '-ar', str(SR), clean], check=True)

with wave.open(clean) as w:
    x = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768


def cut(a, b):
    i, j = int(a * SR), int(b * SR)
    seg = x[i:j].copy()
    f = int(0.03 * SR)  # short fades, no clicks
    seg[:f] *= np.linspace(0, 1, f)
    seg[-f:] *= np.linspace(1, 0, f)
    return seg


# map raw-recording time -> video time per line
lines_out = []
cap_words = []
for n, line in enumerate(plan['lines'], start=1):
    clips = line['clips']
    gaps = line.get('gaps', [])
    parts, segmap, t = [], [], line['at']
    for k, (a, b) in enumerate(clips):
        parts.append(cut(a, b))
        segmap.append((a, b, t))
        t += b - a
        if k < len(gaps):
            parts.append(np.zeros(int(gaps[k] * SR)))
            t += gaps[k]
    audio = np.concatenate(parts)
    with wave.open(os.path.join(HERE, 'vo', f'vo_{n}.wav'), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes((np.clip(audio, -1, 1) * 32767).astype(np.int16).tobytes())
    dur = len(audio) / SR
    lines_out.append({'at': line['at'], 'dur': round(dur, 3), 'text': line['text']})

    def to_video(ts):
        # nearest clip; times past a clip edge are pinned to that edge
        best = min(segmap, key=lambda c: 0 if c[0] <= ts <= c[1] else min(abs(ts - c[0]), abs(ts - c[1])))
        a, b, start = best
        return start + (min(max(ts, a), b) - a)

    # ASR words inside this line, as a char-position -> time map
    asr = [wd for wd in words if any(a - 0.1 <= wd['s'] <= b + 0.05 for a, b in clips)]
    pts = []  # (char_pos, time)
    pos = 0
    for wd in asr:
        s, e = to_video(wd['s']), to_video(wd['e'])
        if s is None or e is None:
            continue
        L = max(1, len(wd['w'].strip(' .,:-—')))
        pts.append((pos, s))
        pos += L
        pts.append((pos, e))
    if not pts:
        pts = [(0, line['at']), (1, line['at'] + dur)]
    cp = np.array([p[0] for p in pts], dtype=float)
    ct = np.array([p[1] for p in pts], dtype=float)

    toks = [tk for tk in line['text'].split() if tk != '—']
    lens = [max(1, len(tk.replace('*', '').strip('.,:—'))) for tk in toks]
    scale = cp[-1] / sum(lens)
    acc = 0.0
    for tk, L in zip(toks, lens):
        s = float(np.interp(acc * scale, cp, ct))
        acc += L
        e = float(np.interp(acc * scale, cp, ct))
        cap_words.append({'w': tk.replace('*', ''), 'hl': '*' in tk, 'start': round(s * FPS, 2), 'end': round(e * FPS, 2), 'line': n - 1})

sc = plan['scenes']
order = list(sc.keys())
total_f = int(round(plan['total'] * FPS))
scenes = {}
for i, k in enumerate(order):
    a = int(round(sc[k] * FPS))
    b = int(round(sc[order[i + 1]] * FPS)) if i + 1 < len(order) else total_f
    scenes[k] = [a, b]

json.dump({'fps': FPS, 'total': total_f, 'scenes': scenes, 'vo': lines_out, 'words': cap_words},
          open(os.path.join(ROOT, 'src', 'timeline.json'), 'w'), ensure_ascii=False, indent=1)
os.remove(clean)
print('lines:', [(l['at'], l['dur']) for l in lines_out])
print('scenes:', scenes)
