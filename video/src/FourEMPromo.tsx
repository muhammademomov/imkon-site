import React from 'react';
import {
  AbsoluteFill,
  Audio,
  Easing,
  interpolate,
  random,
  Sequence,
  spring,
  staticFile,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { BODY, C, DISPLAY } from './theme';
import { BEAT, SC, WORDS } from './timeline';

/* ================= helpers ================= */
const CL = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const EO = Easing.bezier(0.16, 1, 0.3, 1); // expo-ish out
const EI = Easing.bezier(0.7, 0, 0.84, 0); // expo-ish in
const lerp = (f: number, a: number, b: number, from = 0, to = 1, easing = EO) =>
  interpolate(f, [a, b], [from, to], { ...CL, easing });
const len = (s: readonly [number, number]) => s[1] - s[0];
const sp = (f: number, fps: number, damping = 13, stiffness = 170, mass = 1) =>
  spring({ frame: f, fps, config: { damping, stiffness, mass } });

/** Whip-pan in/out for a scene of length L. Returns style for the scene wrapper. */
const whip = (f: number, L: number, dirIn = 1, dirOut = 1): React.CSSProperties => {
  const inP = lerp(f, 0, 9, 1, 0);
  const outP = interpolate(f, [L - 7, L], [0, 1], { ...CL, easing: EI });
  const x = inP * 1100 * dirIn - outP * 1100 * dirOut;
  const blur = (inP + outP) * 26;
  const skew = (inP * dirIn - outP * dirOut) * -12;
  return { transform: `translateX(${x}px) skewX(${skew}deg)`, filter: blur > 0.3 ? `blur(${blur}px)` : undefined };
};

/* ================= global layers ================= */
const Background: React.FC = () => {
  const f = useCurrentFrame();
  const a = f / 70;
  // intensity: dim during chaos, alive after the drop
  const live = lerp(f, 170, 200, 0.35, 1);
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: 'hidden' }}>
      <div style={{ position: 'absolute', width: 1500, height: 1500, left: -560 + Math.sin(a) * 160, top: -420 + Math.cos(a * 0.8) * 200, background: `radial-gradient(circle, ${C.jade}${Math.round(live * 140).toString(16).padStart(2, '0')} 0%, transparent 60%)`, filter: 'blur(30px)' }} />
      <div style={{ position: 'absolute', width: 1300, height: 1300, right: -600 + Math.cos(a * 0.7) * 160, bottom: -380 + Math.sin(a * 0.9) * 200, background: `radial-gradient(circle, ${C.mint}${Math.round(live * 70).toString(16).padStart(2, '0')} 0%, transparent 62%)`, filter: 'blur(40px)' }} />
      <div style={{ position: 'absolute', width: 900, height: 900, left: 300 + Math.sin(a * 1.3) * 260, top: 900 + Math.cos(a * 1.1) * 300, background: `radial-gradient(circle, ${C.gold}${Math.round(live * 30).toString(16).padStart(2, '0')} 0%, transparent 60%)`, filter: 'blur(40px)' }} />
      {/* perspective floor grid */}
      <div style={{ position: 'absolute', left: -1000, right: -1000, bottom: -200, height: 1100, transform: 'perspective(700px) rotateX(68deg)', transformOrigin: 'bottom', backgroundImage: `linear-gradient(${C.mint}22 2px, transparent 2px), linear-gradient(90deg, ${C.mint}22 2px, transparent 2px)`, backgroundSize: '120px 120px', backgroundPosition: `0 ${(f * 4) % 120}px`, maskImage: 'linear-gradient(to top, black 10%, transparent 90%)', WebkitMaskImage: 'linear-gradient(to top, black 10%, transparent 90%)', opacity: live }} />
      <Particles />
    </AbsoluteFill>
  );
};

const Particles: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill>
      {new Array(46).fill(0).map((_, i) => {
        const z = random(`z${i}`);
        const x = random(`x${i}`) * 1080;
        const speed = 0.6 + z * 2.4;
        const y = ((random(`y${i}`) * 2100 - f * speed) % 2100 + 2100) % 2100 - 90;
        const s = 2 + z * 6;
        return <div key={i} style={{ position: 'absolute', left: x + Math.sin(f / 40 + i) * 20, top: y, width: s, height: s, borderRadius: s, background: i % 5 === 0 ? C.gold : C.mint, opacity: 0.15 + z * 0.45, filter: `blur(${(1 - z) * 2}px)` }} />;
      })}
    </AbsoluteFill>
  );
};

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <AbsoluteFill style={{ pointerEvents: 'none' }}>
      <svg width="100%" height="100%" style={{ position: 'absolute', opacity: 0.09, mixBlendMode: 'overlay' }}>
        <filter id="g">
          <feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed={f % 24} />
        </filter>
        <rect width="100%" height="100%" filter="url(#g)" />
      </svg>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.55) 100%)' }} />
    </AbsoluteFill>
  );
};

/** Flash + shockwave at impact frames. */
const Impact: React.FC<{ at: number; color?: string }> = ({ at, color = C.white }) => {
  const f = useCurrentFrame() - at;
  if (f < -2 || f > 40) return null;
  const flash = interpolate(f, [-2, 0, 10], [0, 1, 0], CL);
  const ring = lerp(f, 0, 30, 0, 1);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', alignItems: 'center', justifyContent: 'center' }}>
      <AbsoluteFill style={{ background: color, opacity: flash * 0.85 }} />
      <div style={{ position: 'absolute', width: 2400 * ring, height: 2400 * ring, borderRadius: '50%', border: `${30 * (1 - ring) + 2}px solid ${C.mint}`, opacity: 1 - ring }} />
      <div style={{ position: 'absolute', width: 1500 * lerp(f, 2, 26), height: 1500 * lerp(f, 2, 26), borderRadius: '50%', border: `${16 * (1 - ring) + 1}px solid ${C.white}`, opacity: (1 - lerp(f, 2, 26)) * 0.6 }} />
    </AbsoluteFill>
  );
};

/** Diagonal light slash on scene cuts. */
const Slash: React.FC<{ at: number }> = ({ at }) => {
  const f = useCurrentFrame() - at;
  if (f < -6 || f > 8) return null;
  const p = interpolate(f, [-6, 8], [-1, 1], CL);
  return (
    <AbsoluteFill style={{ pointerEvents: 'none', overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: -600 + p * 1600, top: -400, width: 260, height: 2800, transform: 'rotate(18deg)', background: `linear-gradient(90deg, transparent, ${C.mint}cc, ${C.white}, ${C.mint}cc, transparent)`, filter: 'blur(6px)', opacity: 1 - Math.abs(p) * 0.6 }} />
    </AbsoluteFill>
  );
};

/** Scale bump on every beat inside [from, to). */
const useBeatPunch = (from: number, to: number) => {
  const f = useCurrentFrame();
  if (f < from || f >= to) return 1;
  const k = (f - from) % BEAT;
  return 1 + 0.028 * Math.exp(-k / 2.2);
};

/* ================= captions ================= */
const Captions: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const idx = WORDS.findIndex((w) => f >= w.start - 2 && f < w.end + 6);
  if (idx < 0) return null;
  const cur = WORDS[idx];
  // chunk of up to 3 words within the same line
  const lineWords = WORDS.map((w, i) => ({ ...w, i })).filter((w) => w.line === cur.line);
  const pos = lineWords.findIndex((w) => w.i === idx);
  const chunkStart = Math.floor(pos / 3) * 3;
  const chunk = lineWords.slice(chunkStart, chunkStart + 3);
  const enter = sp(f - chunk[0].start + 2, fps, 12, 220);
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', paddingBottom: 290, pointerEvents: 'none' }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '0 4px', maxWidth: 980, transform: `scale(${0.85 + 0.15 * enter})`, opacity: enter }}>
        {chunk.map((w) => {
          const active = f >= w.start - 1;
          const now = f >= w.start - 1 && f < w.end;
          const pop = sp(f - w.start + 1, fps, 10, 260);
          return (
            <span key={w.i} style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 66, lineHeight: 1.12, padding: '0 16px', letterSpacing: '-0.03em', textTransform: 'uppercase', color: w.hl ? C.mint : C.white, opacity: active ? 1 : 0.35, transform: `scale(${now ? 1 + 0.05 * pop : 1}) translateY(${now ? -6 * pop : 0}px)`, display: 'inline-block', textShadow: '0 6px 0 rgba(0,0,0,.55), 0 0 40px rgba(0,0,0,.6)', WebkitTextStroke: '2px rgba(0,0,0,.35)' }}>
              {w.w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ================= shared UI bits ================= */
const Glass: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode }> = ({ style, children }) => (
  <div style={{ background: 'linear-gradient(160deg, #1d2925ee, #101715ee)', border: `2px solid ${C.mint}33`, borderRadius: 36, boxShadow: `0 50px 120px rgba(0,0,0,.6), inset 0 1px 0 ${C.mint}33`, overflow: 'hidden', position: 'relative', ...style }}>
    {children}
  </div>
);

const Phone: React.FC<{ style?: React.CSSProperties; children?: React.ReactNode; w?: number; h?: number }> = ({ style, children, w = 430, h = 880 }) => (
  <div style={{ width: w, height: h, borderRadius: 70, background: '#050807', padding: 14, boxShadow: `0 60px 140px rgba(0,0,0,.7), 0 0 0 3px ${C.ink3}, 0 0 80px ${C.jade}44`, position: 'relative', ...style }}>
    <div style={{ width: '100%', height: '100%', borderRadius: 58, background: C.ink2, overflow: 'hidden', position: 'relative' }}>
      <div style={{ position: 'absolute', top: 16, left: '50%', marginLeft: -60, width: 120, height: 34, borderRadius: 17, background: '#000', zIndex: 5 }} />
      {children}
    </div>
  </div>
);

const Bar: React.FC<{ w: number | string; h?: number; c?: string; style?: React.CSSProperties }> = ({ w, h = 18, c = C.ink3, style }) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: c, ...style }} />
);

const Cursor: React.FC<{ x: number; y: number; press: number }> = ({ x, y, press }) => (
  <svg width={60} height={60} viewBox="0 0 24 24" style={{ position: 'absolute', left: x, top: y, transform: `scale(${1 - press * 0.18})`, filter: 'drop-shadow(0 6px 10px rgba(0,0,0,.6))', zIndex: 20 }}>
    <path d="M4 2l15 9-6.5 1.6L16 20l-3 1.4-3.4-7.4L4 18z" fill={C.white} stroke={C.ink} strokeWidth={1.2} />
  </svg>
);

/** Big outlined title drifting in the background of a scene. */
const GhostTitle: React.FC<{ text: string; f: number; y?: number }> = ({ text, f, y = 250 }) => (
  <div style={{ position: 'absolute', top: y, left: 0, whiteSpace: 'nowrap', fontFamily: DISPLAY, fontWeight: 700, fontSize: 300, letterSpacing: '-0.06em', color: 'transparent', WebkitTextStroke: `2px ${C.mint}30`, transform: `translateX(${60 - f * 6}px)` }}>
    {text} · {text}
  </div>
);

/** Scene heading with per-letter 3D flip. */
const Heading: React.FC<{ n: string; title: string; f: number; size?: number }> = ({ n, title, f, size = 120 }) => {
  const { fps } = useVideoConfig();
  return (
    <div style={{ position: 'absolute', top: 190, left: 80, right: 80, perspective: 900 }}>
      <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 32, letterSpacing: '0.2em', color: C.mint, opacity: lerp(f, 2, 10), transform: `translateX(${(1 - lerp(f, 2, 12)) * -40}px)` }}>
        {n} / 06
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', marginTop: 10 }}>
        {title.split('').map((ch, i) => {
          const s = sp(f - 3 - i * 1.2, fps, 14, 200);
          return (
            <span key={i} style={{ display: 'inline-block', whiteSpace: 'pre', fontFamily: DISPLAY, fontWeight: 700, fontSize: size, letterSpacing: '-0.05em', lineHeight: 1, color: C.white, transform: `rotateX(${(1 - s) * -95}deg) translateZ(0)`, transformOrigin: '50% 100%', opacity: Math.min(1, s * 1.5) }}>
              {ch}
            </span>
          );
        })}
      </div>
    </div>
  );
};

/* ================= A. chaos ================= */
const CHAOS = [
  { i: '📞', t: 'Пропущенный вызов', s: '7 пропущенных', c: '#E5484D' },
  { i: '💬', t: 'Где мой заказ??', s: 'Клиент · сейчас', c: C.gold },
  { i: '📊', t: 'остатки_final_v3.xlsx', s: 'Изменён 2 мин назад', c: '#2F9E62' },
  { i: '📒', t: 'Тетрадь учёта', s: 'Стр. 48 из ?', c: '#8E9B95' },
  { i: '💬', t: 'А доставка есть?', s: 'Instagram · 3 мин', c: C.gold },
  { i: '🧾', t: 'Счёт не оплачен', s: 'Просрочен 5 дней', c: '#E5484D' },
  { i: '📞', t: 'Пропущенный вызов', s: '12 пропущенных', c: '#E5484D' },
  { i: '📦', t: 'Товар закончился', s: 'Никто не заметил', c: C.gold },
  { i: '💬', t: 'Вы работаете?', s: 'WhatsApp · 1 мин', c: C.gold },
  { i: '⏰', t: 'Сдать отчёт сегодня', s: 'Осталось 2 часа', c: '#E5484D' },
  { i: '🔢', t: 'Пересчитать вручную', s: 'Опять', c: '#8E9B95' },
  { i: '💬', t: 'Ответьте пожалуйста!!', s: 'Клиент · сейчас', c: C.gold },
];

const Chaos: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = len(SC.chaos);
  const suck = interpolate(f, [158, L], [0, 1], { ...CL, easing: EI });
  const shake = lerp(f, 20, 150, 0, 14, Easing.linear) * (1 - suck);
  const sx = (random(`sx${f}`) - 0.5) * shake;
  const sy = (random(`sy${f}`) - 0.5) * shake;
  const redPulse = 0.15 + 0.15 * Math.sin(f / 4) * lerp(f, 60, 150);
  return (
    <AbsoluteFill style={{ transform: `translate(${sx}px, ${sy}px)`, perspective: 1400 }}>
      <AbsoluteFill style={{ background: `radial-gradient(ellipse at center, transparent 40%, rgba(229,72,77,${redPulse}) 100%)` }} />
      {/* big counter of hours */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: 1 - suck }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 420, lineHeight: 1, letterSpacing: '-0.07em', color: 'transparent', WebkitTextStroke: `3px ${C.mint}40`, transform: `scale(${1 + f / 900})` }}>
          {Math.round(lerp(f, 10, 160, 0, 42, Easing.out(Easing.quad)))}ч
        </div>
      </AbsoluteFill>
      {CHAOS.map((c, i) => {
        const at = Math.round(18 + i * 13);
        const s = sp(f - at, fps, 11, 210);
        if (f < at - 1) return null;
        const bx = 540 + (random(`cx${i}`) - 0.5) * 360;
        const by = 300 + (i / CHAOS.length) * 1250 + (random(`cy${i}`) - 0.5) * 160;
        const rot = (random(`cr${i}`) - 0.5) * 22;
        const drift = Math.sin((f + i * 20) / 18) * 12;
        const x = bx + (540 - bx) * suck;
        const y = by + (960 - by) * suck;
        const z = (random(`cz${i}`) - 0.5) * 300 - suck * 600;
        return (
          <div key={i} style={{ position: 'absolute', left: x - 330, top: y - 70 + drift, width: 660, transform: `translateZ(${z}px) rotate(${rot + suck * 180 * (i % 2 ? 1 : -1)}deg) scale(${s * (1 - suck * 0.9)})`, opacity: 1 - suck * 0.6, filter: suck > 0 ? `blur(${suck * 10}px)` : undefined }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 24, padding: '24px 30px', borderRadius: 34, background: 'rgba(28,36,33,.92)', border: '2px solid rgba(255,255,255,.08)', boxShadow: '0 30px 80px rgba(0,0,0,.6)' }}>
              <div style={{ width: 86, height: 86, borderRadius: 24, background: `${c.c}33`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 46 }}>{c.i}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 36, color: C.white }}>{c.t}</div>
                <div style={{ fontFamily: BODY, fontSize: 26, color: C.mute, marginTop: 4 }}>{c.s}</div>
              </div>
              <div style={{ width: 22, height: 22, borderRadius: 11, background: c.c, boxShadow: `0 0 20px ${c.c}` }} />
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};

/* ================= B. brand ================= */
const ICONS: { p: string }[] = [
  { p: 'M3 5h18v12H3zM8 21h8M12 17v4' }, // monitor
  { p: 'M5 7h14l-1.5 10h-11zM9 7a3 3 0 0 1 6 0' }, // bag
  { p: 'M4 5h16v11H9l-5 4z' }, // chat
  { p: 'M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6' }, // gear-ish
  { p: 'M3 8l9-5 9 5v8l-9 5-9-5zM3 8l9 5 9-5M12 13v8' }, // box
  { p: 'M8 2h8a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2zM11 18h2' }, // phone
];

const Brand: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = len(SC.brand);
  const letters = 'FourEM'.split('');
  const glitch = f < 14 ? (1 - f / 14) : 0;
  const sweep = lerp(f, 26, 56, -0.3, 1.3, Easing.inOut(Easing.cubic));
  const out = interpolate(f, [L - 8, L], [0, 1], { ...CL, easing: EI });
  const orbitIn = lerp(f, 18, 50);
  const conv = lerp(f, 62, 80); // "рутину"
  const strike = lerp(f, 76, 88);
  const sys = sp(f - 84, fps, 11, 200);
  const Word = ({ dx = 0, dy = 0, color = C.white, blend }: { dx?: number; dy?: number; color?: string; blend?: boolean }) => (
    <div style={{ position: 'absolute', inset: 0, display: 'flex', justifyContent: 'center', transform: `translate(${dx}px, ${dy}px)`, mixBlendMode: blend ? 'screen' : undefined }}>
      {letters.map((ch, i) => {
        const s = sp(f - i * 2.2, fps, 12, 150);
        const fromX = (random(`lx${i}`) - 0.5) * 1600;
        const fromY = (random(`ly${i}`) - 0.5) * 1400;
        return (
          <span key={i} style={{ display: 'inline-block', fontFamily: DISPLAY, fontWeight: 700, fontSize: 270, letterSpacing: '-0.06em', lineHeight: 1, color: blend ? color : i >= 4 ? C.mint : C.white, transform: `translate3d(${(1 - s) * fromX}px, ${(1 - s) * fromY}px, ${(1 - s) * 900}px) rotateY(${(1 - s) * 140}deg)`, opacity: Math.min(1, s * 1.6) }}>
            {ch}
          </span>
        );
      })}
    </div>
  );
  return (
    <AbsoluteFill style={{ perspective: 1200, transform: `scale(${1 + out * 0.6})`, opacity: 1 - out, filter: out > 0 ? `blur(${out * 14}px)` : undefined }}>
      {/* orbit of service icons */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: 'translateY(-120px)' }}>
        {ICONS.map((ic, i) => {
          const ang = (i / ICONS.length) * Math.PI * 2 + f / 38;
          const rx = 470 * orbitIn;
          const ry = 170 * orbitIn;
          const x = Math.cos(ang) * rx;
          const y = Math.sin(ang) * ry;
          const depth = (Math.sin(ang) + 1) / 2; // 0 back … 1 front
          return (
            <div key={i} style={{ position: 'absolute', transform: `translate(${x}px, ${y}px) scale(${0.6 + depth * 0.6})`, opacity: orbitIn * (0.35 + depth * 0.65), zIndex: depth > 0.5 ? 3 : 1 }}>
              <div style={{ width: 110, height: 110, borderRadius: 32, background: `linear-gradient(150deg, ${C.jade}, #0a3b2b)`, border: `2px solid ${C.mint}66`, display: 'flex', alignItems: 'center', justifyContent: 'center', boxShadow: `0 20px 50px rgba(0,0,0,.5), 0 0 40px ${C.jade}66` }}>
                <svg width={58} height={58} viewBox="0 0 24 24" fill="none" stroke={C.mint} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"><path d={ic.p} /></svg>
              </div>
            </div>
          );
        })}
        <div style={{ position: 'relative', width: 1080, height: 280, zIndex: 2 }}>
          {glitch > 0 && <Word dx={-18 * glitch} color="#ff2d55" blend />}
          {glitch > 0 && <Word dx={18 * glitch} dy={6 * glitch} color="#00e5ff" blend />}
          <Word />
          {/* light sweep */}
          <div style={{ position: 'absolute', inset: 0, background: `linear-gradient(105deg, transparent ${sweep * 100 - 12}%, rgba(255,255,255,.75) ${sweep * 100}%, transparent ${sweep * 100 + 12}%)`, mixBlendMode: 'overlay', WebkitMaskImage: 'linear-gradient(black, black)' }} />
        </div>
      </AbsoluteFill>
      {/* routine → system */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: 'translateY(260px)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 34, fontFamily: DISPLAY, fontWeight: 600, fontSize: 84, letterSpacing: '-0.04em' }}>
          <span style={{ position: 'relative', color: C.mute, opacity: conv, transform: `translateX(${(1 - conv) * -80}px)` }}>
            рутину
            <span style={{ position: 'absolute', left: -6, top: '54%', height: 8, width: `${strike * 104}%`, background: '#E5484D', borderRadius: 4 }} />
          </span>
          <svg width={90} height={60} viewBox="0 0 90 60" style={{ opacity: strike }}>
            <path d={`M5 30 H${5 + 70 * strike}`} stroke={C.mint} strokeWidth={7} strokeLinecap="round" />
            <path d="M60 12 L82 30 L60 48" stroke={C.mint} strokeWidth={7} fill="none" strokeLinecap="round" strokeLinejoin="round" opacity={strike > 0.9 ? 1 : 0} />
          </svg>
          <span style={{ color: C.mint, display: 'inline-block', transform: `scale(${0.4 + 0.6 * sys})`, opacity: sys, textShadow: `0 0 40px ${C.mint}88` }}>в систему</span>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ================= C. sites ================= */
const Sites: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = len(SC.sites);
  const g = (s: number) => lerp(f, s, s + 10);
  const cx = interpolate(f, [8, 30], [760, 330], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const cy = interpolate(f, [8, 30], [620, 455], { ...CL, easing: Easing.inOut(Easing.cubic) });
  const press = interpolate(f, [32, 35, 40], [0, 1, 0], CL);
  const ripple = lerp(f, 35, 50);
  const toast = sp(f - 38, fps, 12, 200);
  return (
    <AbsoluteFill style={whip(f, L, 1, 1)}>
      <GhostTitle text="САЙТЫ" f={f} y={1180} />
      <Heading n="01" title="Сайты" f={f} />
      <AbsoluteFill style={{ perspective: 1600, alignItems: 'center', paddingTop: 520 }}>
        <div style={{ transform: `rotateY(${-16 + f * 0.18}deg) rotateX(8deg) translateZ(${f * 1.5}px)`, transformStyle: 'preserve-3d' }}>
          <Glass style={{ width: 900, height: 640 }}>
            <div style={{ height: 70, background: '#0d1412', display: 'flex', alignItems: 'center', gap: 12, padding: '0 28px' }}>
              {['#E5484D', C.gold, C.mint].map((c) => <div key={c} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />)}
              <div style={{ marginLeft: 24, flex: 1, height: 38, borderRadius: 19, background: C.ink3, color: C.mute, fontFamily: BODY, fontSize: 22, display: 'flex', alignItems: 'center', paddingLeft: 22 }}>🔒 вашсайт.tj</div>
            </div>
            <div style={{ display: 'flex', padding: '28px 40px 0', justifyContent: 'space-between', opacity: g(2) }}>
              <Bar w={140} h={26} c={C.mint} />
              <div style={{ display: 'flex', gap: 18 }}>{[70, 90, 60].map((w, i) => <Bar key={i} w={w} h={14} c={C.line} />)}</div>
            </div>
            <div style={{ display: 'flex', gap: 30, padding: '40px 40px' }}>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 18 }}>
                <Bar w={`${g(6) * 100}%`} h={46} c={C.white} />
                <Bar w={`${g(9) * 75}%`} h={46} c={C.white} />
                <Bar w={`${g(12) * 90}%`} h={16} c={C.line} style={{ marginTop: 8 }} />
                <Bar w={`${g(14) * 70}%`} h={16} c={C.line} />
                <div style={{ position: 'relative', marginTop: 28, width: 260, height: 76, borderRadius: 38, background: C.mint, color: C.ink, fontFamily: BODY, fontWeight: 700, fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${(0.6 + 0.4 * g(18)) * (1 - press * 0.08)})`, opacity: g(18), overflow: 'visible' }}>
                  Оставить заявку
                  <div style={{ position: 'absolute', width: 400 * ripple, height: 400 * ripple, borderRadius: '50%', border: `4px solid ${C.mint}`, opacity: 1 - ripple }} />
                </div>
              </div>
              <div style={{ width: 300, height: 320, borderRadius: 28, background: `linear-gradient(140deg, ${C.jade}, ${C.gold}88)`, clipPath: `inset(0 ${100 - g(8) * 100}% 0 0 round 28px)` }} />
            </div>
            <Cursor x={cx} y={cy} press={press} />
          </Glass>
        </div>
        {/* toast */}
        <div style={{ position: 'absolute', top: 470, right: 70, transform: `translateY(${(1 - toast) * -60}px) scale(${0.7 + 0.3 * toast})`, opacity: toast }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 16, padding: '20px 30px', borderRadius: 26, background: C.white, color: C.ink, fontFamily: BODY, fontWeight: 600, fontSize: 30, boxShadow: '0 30px 60px rgba(0,0,0,.5)' }}>
            <span style={{ width: 44, height: 44, borderRadius: 22, background: C.jade, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>✓</span>
            Новая заявка +1
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ================= D. store ================= */
const Store: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = len(SC.store);
  const tap = interpolate(f, [16, 19, 24], [0, 1, 0], CL);
  const fly = lerp(f, 20, 36, 0, 1, Easing.inOut(Easing.cubic));
  const badge = sp(f - 36, fps, 8, 260);
  const sheet = sp(f - 44, fps, 15, 160);
  const paid = sp(f - 58, fps, 10, 220);
  const products = [`linear-gradient(140deg, ${C.jade}, #0a3b2b)`, `linear-gradient(140deg, ${C.gold}, #7a5a22)`, `linear-gradient(140deg, ${C.mint}, ${C.jade})`, `linear-gradient(140deg, #3a4a44, ${C.ink3})`];
  // product flight path (inside phone coords)
  const px = 40 + (300 - 40) * fly;
  const py = 260 - Math.sin(fly * Math.PI) * 200 + (60 - 260) * fly;
  return (
    <AbsoluteFill style={whip(f, L, 1, 1)}>
      <GhostTitle text="МАГАЗИНЫ" f={f} y={1220} />
      <Heading n="02" title="Интернет-магазины" f={f} size={82} />
      <AbsoluteFill style={{ perspective: 1600, alignItems: 'center', paddingTop: 470 }}>
        <div style={{ transform: `rotateY(${14 - f * 0.25}deg) rotateZ(${-3 + f * 0.04}deg)` }}>
          <Phone w={420} h={820}>
            <div style={{ padding: '70px 26px 0', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <Bar w={150} h={22} c={C.white} />
              <div style={{ position: 'relative', width: 64, height: 64, borderRadius: 20, background: C.ink3, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <svg width={34} height={34} viewBox="0 0 24 24" fill="none" stroke={C.white} strokeWidth={2}><path d="M5 7h14l-1.5 10h-11zM9 7a3 3 0 0 1 6 0" /></svg>
                {f > 34 && <div style={{ position: 'absolute', top: -10, right: -10, width: 36, height: 36, borderRadius: 18, background: C.mint, color: C.ink, fontFamily: BODY, fontWeight: 700, fontSize: 22, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${badge})` }}>1</div>}
              </div>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, padding: 26, transform: `translateY(${-f * 0.8}px)` }}>
              {products.map((bg, i) => {
                const s = sp(f - 2 - i * 3, fps, 14, 200);
                return (
                  <div key={i} style={{ borderRadius: 26, background: C.ink3, padding: 14, transform: `scale(${(0.7 + 0.3 * s) * (i === 0 ? 1 - tap * 0.06 : 1)})`, opacity: s }}>
                    <div style={{ height: 150, borderRadius: 18, background: bg }} />
                    <Bar w="80%" h={14} c={C.line} style={{ marginTop: 14 }} />
                    <div style={{ marginTop: 10, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span style={{ fontFamily: BODY, fontWeight: 700, fontSize: 24, color: C.white }}>{[290, 420, 560, 180][i]} с.</span>
                      <span style={{ width: 40, height: 40, borderRadius: 14, background: i === 0 && f > 16 ? C.mint : C.line, color: C.ink, fontWeight: 700, fontSize: 26, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>+</span>
                    </div>
                  </div>
                );
              })}
            </div>
            {f > 20 && fly < 1 && <div style={{ position: 'absolute', left: px, top: py, width: 90 - fly * 50, height: 90 - fly * 50, borderRadius: 16, background: products[0], boxShadow: `0 0 30px ${C.mint}` }} />}
            {/* payment sheet */}
            <div style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 420, transform: `translateY(${(1 - sheet) * 440}px)`, background: '#0f1714', borderTopLeftRadius: 40, borderTopRightRadius: 40, borderTop: `2px solid ${C.mint}44`, padding: 34, display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div style={{ fontFamily: BODY, fontSize: 26, color: C.mute }}>К оплате</div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, color: C.white }}>{Math.round(lerp(f, 44, 58, 0, 290))} сом.</div>
              <div style={{ marginTop: 'auto', height: 96, borderRadius: 30, background: paid > 0.05 ? C.jade : C.mint, color: paid > 0.05 ? C.white : C.ink, fontFamily: BODY, fontWeight: 700, fontSize: 32, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
                {paid > 0.05 ? <><span style={{ transform: `scale(${paid})`, display: 'inline-block' }}>✓</span> Оплачено</> : 'Оплатить картой'}
              </div>
            </div>
          </Phone>
        </div>
        {/* confetti */}
        {f > 58 && new Array(36).fill(0).map((_, i) => {
          const t = (f - 58) / 20;
          const ang = random(`ca${i}`) * Math.PI * 2;
          const v = 300 + random(`cv${i}`) * 500;
          const x = Math.cos(ang) * v * t;
          const y = Math.sin(ang) * v * t + 500 * t * t;
          return <div key={i} style={{ position: 'absolute', left: 540 + x, top: 1150 + y, width: 16, height: 26, borderRadius: 4, background: [C.mint, C.gold, C.white, C.jade2][i % 4], transform: `rotate(${f * 20 + i * 40}deg)`, opacity: 1 - t * 0.6 }} />;
        })}
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ================= E. bot ================= */
const Msg: React.FC<{ f: number; at: number; me?: boolean; children: React.ReactNode }> = ({ f, at, me, children }) => {
  const { fps } = useVideoConfig();
  const s = sp(f - at, fps, 13, 220);
  if (f < at - 1) return null;
  return (
    <div style={{ alignSelf: me ? 'flex-end' : 'flex-start', maxWidth: 320, padding: '16px 22px', borderRadius: 26, borderBottomRightRadius: me ? 6 : 26, borderBottomLeftRadius: me ? 26 : 6, background: me ? C.jade : C.ink3, color: C.white, fontFamily: BODY, fontSize: 24, lineHeight: 1.35, transform: `scale(${0.6 + 0.4 * s}) translateY(${(1 - s) * 20}px)`, transformOrigin: me ? 'right bottom' : 'left bottom', opacity: s }}>
      {children}
    </div>
  );
};

const Typing: React.FC<{ f: number; from: number; to: number }> = ({ f, from, to }) => {
  if (f < from || f >= to) return null;
  return (
    <div style={{ alignSelf: 'flex-start', padding: '18px 22px', borderRadius: 26, background: C.ink3, display: 'flex', gap: 8 }}>
      {[0, 1, 2].map((i) => <div key={i} style={{ width: 12, height: 12, borderRadius: 6, background: C.mute, transform: `translateY(${Math.sin((f + i * 4) / 3) * -5}px)` }} />)}
    </div>
  );
};

const Bot: React.FC = () => {
  const f = useCurrentFrame();
  const L = len(SC.bot);
  const spin = f * 9; // fast clock = round the clock
  return (
    <AbsoluteFill style={whip(f, L, 1, 1)}>
      {/* giant 24/7 */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', transform: 'translateY(180px)' }}>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 380, letterSpacing: '-0.07em', color: 'transparent', WebkitTextStroke: `3px ${C.mint}55`, transform: `scale(${0.9 + f * 0.002}) rotate(-8deg)` }}>24/7</div>
      </AbsoluteFill>
      <Heading n="03" title="Telegram-боты" f={f} size={110} />
      <AbsoluteFill style={{ perspective: 1600, alignItems: 'center', paddingTop: 480 }}>
        <div style={{ position: 'relative', transform: `rotateY(${-12 + f * 0.15}deg)` }}>
          <Phone w={420} h={820}>
            <div style={{ height: 150, background: '#17212b', display: 'flex', alignItems: 'flex-end', padding: '0 24px 18px', gap: 16 }}>
              <div style={{ width: 64, height: 64, borderRadius: 32, background: `linear-gradient(140deg, ${C.mint}, ${C.jade})`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: 26, color: C.ink }}>4M</div>
              <div>
                <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 28, color: C.white }}>Ваш бот</div>
                <div style={{ fontFamily: BODY, fontSize: 20, color: C.mint }}>онлайн · 24/7</div>
              </div>
            </div>
            <div style={{ position: 'absolute', top: 150, left: 0, right: 0, bottom: 0, padding: 22, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 14, background: '#0e1621' }}>
              <Msg f={f} at={4} me>Здравствуйте! Можно заказать на завтра? 🙂</Msg>
              <Typing f={f} from={12} to={24} />
              <Msg f={f} at={24}>Конечно! Выберите время:</Msg>
              {f >= 32 && (
                <div style={{ display: 'flex', gap: 10 }}>
                  {['10:00', '14:00', '18:00'].map((t, i) => (
                    <div key={t} style={{ flex: 1, padding: '14px 0', textAlign: 'center', borderRadius: 16, background: i === 1 && f > 52 ? C.jade : '#2b5278', color: C.white, fontFamily: BODY, fontWeight: 600, fontSize: 22, opacity: lerp(f, 32 + i * 3, 40 + i * 3), transform: `scale(${i === 1 && f > 50 && f < 56 ? 0.92 : 1})` }}>{t}</div>
                  ))}
                </div>
              )}
              <Typing f={f} from={58} to={70} />
              <Msg f={f} at={70}>Готово ✅ Заказ №1042 принят. Напомним заранее!</Msg>
            </div>
          </Phone>
          {/* spinning clock badge */}
          <div style={{ position: 'absolute', right: -80, top: 120, width: 170, height: 170, borderRadius: 85, background: C.ink2, border: `4px solid ${C.mint}`, boxShadow: `0 0 50px ${C.mint}55`, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            <div style={{ position: 'absolute', width: 6, height: 60, background: C.mint, borderRadius: 3, bottom: 85, left: 82, transformOrigin: 'bottom', transform: `rotate(${spin}deg)` }} />
            <div style={{ position: 'absolute', width: 6, height: 42, background: C.white, borderRadius: 3, bottom: 85, left: 82, transformOrigin: 'bottom', transform: `rotate(${spin / 12}deg)` }} />
            <div style={{ width: 16, height: 16, borderRadius: 8, background: C.white }} />
          </div>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ================= F. automation + stock ================= */
const Auto: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = len(SC.auto);
  const nodes = [
    { x: 150, y: 120, t: 'Заказ' },
    { x: 450, y: 120, t: 'CRM' },
    { x: 750, y: 120, t: 'Склад' },
    { x: 300, y: 330, t: 'Счёт' },
    { x: 600, y: 330, t: 'Отчёт' },
  ];
  const edges: [number, number][] = [[0, 1], [1, 2], [1, 3], [2, 4], [3, 4]];
  const draw = lerp(f, 4, 26);
  const stock = Math.round(lerp(f, 20, 70, 0, 1284, Easing.out(Easing.cubic)));
  const bars = [0.45, 0.7, 0.55, 0.9, 0.62, 1, 0.8];
  const alert = sp(f - 56, fps, 10, 220);
  return (
    <AbsoluteFill style={whip(f, L, 1, 1)}>
      <GhostTitle text="АВТОМАТИЗАЦИЯ" f={f} y={1250} />
      <Heading n="04 · 05" title="Автоматизация и учёт" f={f} size={84} />
      <AbsoluteFill style={{ perspective: 1800, alignItems: 'center', paddingTop: 470 }}>
        <div style={{ transform: `rotateX(${14 - f * 0.08}deg) rotateY(${8 - f * 0.12}deg)`, display: 'flex', flexDirection: 'column', gap: 28 }}>
          <Glass style={{ width: 900, height: 450 }}>
            <svg width={900} height={450} style={{ position: 'absolute', inset: 0 }}>
              {edges.map(([a, b], i) => {
                const A = nodes[a];
                const B = nodes[b];
                const lenE = Math.hypot(B.x - A.x, B.y - A.y);
                return <line key={i} x1={A.x} y1={A.y} x2={A.x + (B.x - A.x) * draw} y2={A.y + (B.y - A.y) * draw} stroke={`${C.mint}88`} strokeWidth={4} strokeDasharray={`${lenE}`} />;
              })}
              {f > 20 && edges.map(([a, b], i) => {
                const A = nodes[a];
                const B = nodes[b];
                const p = (((f - 20) / 22 + i * 0.27) % 1 + 1) % 1;
                return <circle key={`p${i}`} cx={A.x + (B.x - A.x) * p} cy={A.y + (B.y - A.y) * p} r={10} fill={C.mint} style={{ filter: `drop-shadow(0 0 10px ${C.mint})` }} />;
              })}
            </svg>
            {nodes.map((n, i) => {
              const s = sp(f - 2 - i * 3, fps, 12, 200);
              const lit = f > 24 && Math.sin((f - i * 7) / 5) > 0.3;
              return (
                <div key={n.t} style={{ position: 'absolute', left: n.x - 95, top: n.y - 44, width: 190, height: 88, borderRadius: 44, background: lit ? C.jade : C.ink3, border: `2px solid ${lit ? C.mint : C.line}`, color: C.white, fontFamily: BODY, fontWeight: 600, fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${s})`, boxShadow: lit ? `0 0 30px ${C.mint}66` : 'none' }}>
                  {n.t}
                </div>
              );
            })}
          </Glass>
          <Glass style={{ width: 900, height: 330, padding: 36, display: 'flex', gap: 40 }}>
            <div style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div style={{ fontFamily: BODY, fontSize: 26, color: C.mute }}>Остаток на складе</div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 96, color: C.white, letterSpacing: '-0.04em' }}>{stock.toLocaleString('ru-RU')}</div>
              <div style={{ alignSelf: 'flex-start', padding: '10px 20px', borderRadius: 20, background: `${C.gold}33`, color: C.gold, fontFamily: BODY, fontWeight: 600, fontSize: 22, transform: `scale(${alert})`, transformOrigin: 'left' }}>⚠ Товар B заканчивается</div>
            </div>
            <div style={{ flex: 1, display: 'flex', alignItems: 'flex-end', gap: 14 }}>
              {bars.map((h, i) => (
                <div key={i} style={{ flex: 1, height: `${h * lerp(f, 14 + i * 3, 34 + i * 3) * 100}%`, borderRadius: 12, background: i === bars.length - 2 ? C.mint : `${C.mint}55` }} />
              ))}
            </div>
          </Glass>
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ================= G. apps ================= */
const AppScreen: React.FC<{ f: number; accent: string; variant: number }> = ({ f, accent, variant }) => {
  const g = (s: number) => lerp(f, s, s + 12);
  return (
    <div style={{ padding: '70px 22px 22px', display: 'flex', flexDirection: 'column', gap: 16, height: '100%' }}>
      <Bar w={130} h={20} c={C.white} />
      {variant === 0 && (
        <div style={{ height: 220, borderRadius: 28, background: `linear-gradient(140deg, ${accent}, #0a3b2b)`, padding: 22, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', transform: `scale(${0.8 + 0.2 * g(10)})` }}>
          <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 52, color: C.white }}>{Math.round(lerp(f, 10, 50, 0, 2480)).toLocaleString('ru-RU')}</div>
          <Bar w={120} h={12} c="#ffffff66" />
        </div>
      )}
      {variant === 1 && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
          {[0, 1, 2, 3].map((i) => <div key={i} style={{ height: 120, borderRadius: 20, background: i === 0 ? accent : C.ink3, opacity: g(8 + i * 3) }} />)}
        </div>
      )}
      {variant === 2 && (
        <div style={{ height: 220, borderRadius: 28, background: C.ink3, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <svg width={160} height={160} viewBox="0 0 100 100">
            <circle cx={50} cy={50} r={40} stroke={C.line} strokeWidth={10} fill="none" />
            <circle cx={50} cy={50} r={40} stroke={accent} strokeWidth={10} fill="none" strokeDasharray={251} strokeDashoffset={251 * (1 - 0.72 * g(10))} strokeLinecap="round" transform="rotate(-90 50 50)" />
          </svg>
        </div>
      )}
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ display: 'flex', gap: 14, alignItems: 'center', opacity: g(14 + i * 4), transform: `translateX(${(1 - g(14 + i * 4)) * 60}px)` }}>
          <div style={{ width: 54, height: 54, borderRadius: 16, background: i === 0 ? accent : C.ink3 }} />
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
            <Bar w="70%" h={14} c={C.line} />
            <Bar w="45%" h={10} c={C.ink3} />
          </div>
        </div>
      ))}
      <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-around' }}>
        {[0, 1, 2, 3].map((i) => <div key={i} style={{ width: 30, height: 30, borderRadius: 10, background: i === variant ? accent : C.line }} />)}
      </div>
    </div>
  );
};

const Apps: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = len(SC.apps);
  const fan = sp(f - 4, fps, 16, 120);
  const orbit = Math.sin(f / 30) * 6;
  const phones = [
    { r: -24, x: -300, z: -200, a: C.gold, v: 1 },
    { r: 24, x: 300, z: -200, a: C.jade2, v: 2 },
    { r: 0, x: 0, z: 80, a: C.jade, v: 0 },
  ];
  return (
    <AbsoluteFill style={whip(f, L, 1, 1)}>
      <GhostTitle text="ПРИЛОЖЕНИЯ" f={f} y={1300} />
      <Heading n="06" title="Приложения" f={f} />
      <AbsoluteFill style={{ perspective: 1700, alignItems: 'center', justifyContent: 'center', paddingTop: 120 }}>
        <div style={{ position: 'relative', width: 10, height: 10, transformStyle: 'preserve-3d', transform: `rotateY(${orbit}deg) rotateX(6deg)` }}>
          {phones.map((p, i) => (
            <div key={i} style={{ position: 'absolute', left: -175, top: -400, transform: `translateX(${p.x * fan}px) translateZ(${p.z * fan}px) rotateY(${p.r * fan}deg) translateY(${(1 - fan) * 400}px)`, opacity: Math.min(1, fan * 1.4) }}>
              <Phone w={350} h={720}>
                <AppScreen f={f} accent={p.a} variant={p.v} />
              </Phone>
            </div>
          ))}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ================= H. process ================= */
const STEPS = [
  { t: 'Идея', s: 'Разбираем задачу', p: 'M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z' },
  { t: 'Дизайн', s: 'Рисуем интерфейс', p: 'M12 19l7-7 3 3-7 7zM18 13l-1.5-7.5L2 2l3.5 14.5L13 18zM2 2l7.6 7.6' },
  { t: 'Код', s: 'Программируем', p: 'M16 18l6-6-6-6M8 6l-6 6 6 6' },
  { t: 'Запуск', s: 'Выходим в работу', p: 'M5 15c-1.5 1.3-2 5-2 5s3.7-.5 5-2M12 15l-3-3a22 22 0 0 1 2-4A13 13 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2z' },
  { t: 'Рядом', s: 'Поддерживаем', p: 'M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21.2l8.8-8.8a5.5 5.5 0 0 0 0-7.8z' },
];

const Process: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = len(SC.process);
  const stepAt = (i: number) => 21 + i * 25.5;
  const active = STEPS.reduce((a, _, i) => (f >= stepAt(i) ? i : a), -1);
  const gap = 520;
  const camX = -interpolate(f, STEPS.map((_, i) => stepAt(i)), STEPS.map((_, i) => i * gap), { ...CL, easing: Easing.inOut(Easing.cubic) });
  const prog = interpolate(f, [stepAt(0), stepAt(STEPS.length - 1)], [0, 1], CL);
  return (
    <AbsoluteFill style={whip(f, L, 1, 1)}>
      <div style={{ position: 'absolute', top: 200, left: 80, right: 80 }}>
        <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 32, letterSpacing: '0.2em', color: C.mint, opacity: lerp(f, 2, 10) }}>КАК МЫ РАБОТАЕМ</div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 112, letterSpacing: '-0.05em', lineHeight: 1, color: C.white, marginTop: 14, clipPath: `inset(0 ${100 - lerp(f, 4, 22) * 100}% 0 0)` }}>
          От идеи
          <br />
          <span style={{ color: C.mint }}>до запуска</span>
        </div>
      </div>
      <AbsoluteFill>
        <div style={{ position: 'absolute', top: 720, left: 540, transform: `translateX(${camX}px)` }}>
          <div style={{ position: 'absolute', left: 0, top: 118, width: gap * (STEPS.length - 1), height: 8, background: C.line, borderRadius: 4 }} />
          <div style={{ position: 'absolute', left: 0, top: 118, width: gap * (STEPS.length - 1) * prog, height: 8, background: C.mint, borderRadius: 4, boxShadow: `0 0 24px ${C.mint}` }} />
          {STEPS.map((s, i) => {
            const on = i <= active;
            const pop = sp(f - stepAt(i), fps, 9, 240);
            const cur = i === active;
            return (
              <div key={s.t} style={{ position: 'absolute', left: i * gap - 125, top: 0, width: 250, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 26 }}>
                <div style={{ width: 250, height: 250, borderRadius: 70, background: on ? `linear-gradient(150deg, ${C.jade}, #0a3b2b)` : C.ink2, border: `3px solid ${on ? C.mint : C.line}`, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${on ? 0.85 + 0.15 * pop + (cur ? 0.08 : 0) : 0.8})`, boxShadow: cur ? `0 0 80px ${C.mint}88` : 'none' }}>
                  <svg width={120} height={120} viewBox="0 0 24 24" fill="none" stroke={on ? C.mint : C.mute} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round"><path d={s.p} /></svg>
                </div>
                <div style={{ fontFamily: DISPLAY, fontWeight: 700, fontSize: 64, letterSpacing: '-0.03em', color: on ? C.white : C.mute }}>{s.t}</div>
                <div style={{ fontFamily: BODY, fontSize: 30, color: C.mute, whiteSpace: 'nowrap', opacity: on ? 1 : 0.4 }}>{s.s}</div>
              </div>
            );
          })}
        </div>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

/* ================= I. CTA ================= */
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  const L = len(SC.cta);
  const logo = sp(f, fps, 11, 140);
  const finalHit = sp(f - 150, fps, 8, 260);
  const hitScale = f >= 150 ? 1 + 0.12 * (1 - finalHit) : 1;
  const tag1 = lerp(f, 30, 44);
  const tag2 = lerp(f, 52, 66);
  const btn = sp(f - 92, fps, 10, 200);
  const beatK = (f % BEAT) / BEAT;
  const end = lerp(f, L - 18, L, 0, 1);
  return (
    <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: 1 - end * 0.9 }}>
      {/* rotating rays */}
      <AbsoluteFill style={{ alignItems: 'center', justifyContent: 'center', opacity: 0.5 * logo }}>
        <div style={{ width: 2600, height: 2600, transform: `translateY(-260px) rotate(${f * 0.4}deg)`, background: `repeating-conic-gradient(from 0deg, ${C.jade}33 0deg 6deg, transparent 6deg 18deg)`, maskImage: 'radial-gradient(circle, black 0%, transparent 55%)', WebkitMaskImage: 'radial-gradient(circle, black 0%, transparent 55%)' }} />
      </AbsoluteFill>
      <div style={{ transform: `translateY(-260px) scale(${(0.5 + 0.5 * logo) * hitScale})`, fontFamily: DISPLAY, fontWeight: 700, fontSize: 250, letterSpacing: '-0.06em', lineHeight: 1, color: C.white, textShadow: `0 0 80px ${C.mint}66`, opacity: Math.min(1, logo * 1.5) }}>
        Four<span style={{ color: C.mint }}>EM</span>
      </div>
      <div style={{ position: 'absolute', top: 1010, left: 0, right: 0, textAlign: 'center', fontFamily: DISPLAY, fontWeight: 700, fontSize: 84, lineHeight: 1.05, letterSpacing: '-0.04em' }}>
        <div style={{ color: C.white, clipPath: `inset(0 ${100 - tag1 * 100}% 0 0)` }}>Больше возможностей.</div>
        <div style={{ color: C.mint, clipPath: `inset(0 ${100 - tag2 * 100}% 0 0)` }}>Меньше ручной работы.</div>
      </div>
      <div style={{ position: 'absolute', top: 1290, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 30 }}>
        <div style={{ position: 'relative', padding: '34px 64px', borderRadius: 999, background: C.mint, color: C.ink, fontFamily: BODY, fontWeight: 700, fontSize: 52, display: 'flex', alignItems: 'center', gap: 22, transform: `scale(${(0.5 + 0.5 * btn) * (1 + 0.04 * Math.exp(-beatK * 6) * (f > 92 ? 1 : 0))})`, opacity: btn, boxShadow: `0 0 ${60 + 40 * Math.exp(-beatK * 5)}px ${C.mint}88` }}>
          {f > 100 && [0, 1].map((k) => {
            const r = (((f - 100) / 30 + k * 0.5) % 1);
            return <div key={k} style={{ position: 'absolute', inset: -r * 60, borderRadius: 999, border: `4px solid ${C.mint}`, opacity: 1 - r }} />;
          })}
          <svg width={52} height={52} viewBox="0 0 24 24" fill={C.ink}><path d="M21.9 4.3 18.7 19.5c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2l-4.8-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3Z" /></svg>
          @FourEM_bot
        </div>
        <div style={{ fontFamily: BODY, fontWeight: 500, fontSize: 40, color: C.paper, opacity: lerp(f, 110, 124) }}>fourem.tj · Таджикистан · США</div>
      </div>
    </AbsoluteFill>
  );
};

/* ================= composition ================= */
const S = (s: readonly [number, number]) => ({ from: s[0], durationInFrames: s[1] - s[0] });

export const FourEMPromo: React.FC = () => {
  const punch = useBeatPunch(SC.brand[0], SC.process[0]) * useBeatPunch(SC.cta[0], SC.cta[0] + 150);
  const f = useCurrentFrame();
  const showCaptions = f < SC.cta[0];
  return (
    <AbsoluteFill style={{ background: C.ink }}>
      <Audio src={staticFile('audio/soundtrack.wav')} />
      <Background />
      <AbsoluteFill style={{ transform: `scale(${punch})` }}>
        <Sequence {...S(SC.chaos)}><Chaos /></Sequence>
        <Sequence {...S(SC.brand)}><Brand /></Sequence>
        <Sequence {...S(SC.sites)}><Sites /></Sequence>
        <Sequence {...S(SC.store)}><Store /></Sequence>
        <Sequence {...S(SC.bot)}><Bot /></Sequence>
        <Sequence {...S(SC.auto)}><Auto /></Sequence>
        <Sequence {...S(SC.apps)}><Apps /></Sequence>
        <Sequence {...S(SC.process)}><Process /></Sequence>
        <Sequence {...S(SC.cta)}><Cta /></Sequence>
      </AbsoluteFill>
      {[SC.sites[0], SC.store[0], SC.bot[0], SC.auto[0], SC.apps[0], SC.process[0]].map((at) => <Slash key={at} at={at} />)}
      <Impact at={SC.brand[0]} />
      <Impact at={SC.cta[0]} />
      <Impact at={SC.cta[0] + 150} color={C.mint} />
      {showCaptions && <Captions />}
      <Grain />
    </AbsoluteFill>
  );
};
