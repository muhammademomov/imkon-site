import React from 'react';
import {
  AbsoluteFill,
  Easing,
  interpolate,
  Sequence,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from 'remotion';
import { BODY, C, DISPLAY } from './theme';

/* ---------------- timeline (30 fps) ---------------- */
const T = {
  hook: [0, 96],
  logo: [96, 204],
  tagline: [204, 312],
  whatHead: [312, 366],
  services: [366, 366 + 6 * 66],
  process: [762, 888],
  cta: [888, 1020],
} as const;
export const TOTAL = 1020;
const SVC_LEN = 66;

const clamp = { extrapolateLeft: 'clamp', extrapolateRight: 'clamp' } as const;
const ease = Easing.bezier(0.2, 0.75, 0.15, 1);

/** Opacity for a scene of `len` frames: fade in, hold, fade out. */
const sceneFade = (f: number, len: number, inF = 10, outF = 10) =>
  interpolate(f, [0, inF, len - outF, len], [0, 1, 1, 0], clamp);

const rise = (f: number, start: number, dist = 40, dur = 18) => {
  const p = interpolate(f, [start, start + dur], [0, 1], { ...clamp, easing: ease });
  return { opacity: p, transform: `translateY(${(1 - p) * dist}px)` };
};

/* ---------------- background ---------------- */
const Background: React.FC = () => {
  const f = useCurrentFrame();
  const a = f / 90;
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: 'hidden' }}>
      <div
        style={{
          position: 'absolute',
          width: 1400,
          height: 1400,
          left: -500 + Math.sin(a) * 120,
          top: -380 + Math.cos(a * 0.8) * 140,
          background: `radial-gradient(circle, ${C.jade}66 0%, transparent 60%)`,
          filter: 'blur(40px)',
        }}
      />
      <div
        style={{
          position: 'absolute',
          width: 1300,
          height: 1300,
          right: -560 + Math.cos(a * 0.7) * 120,
          bottom: -420 + Math.sin(a * 0.9) * 160,
          background: `radial-gradient(circle, ${C.mint}33 0%, transparent 62%)`,
          filter: 'blur(50px)',
        }}
      />
      {/* fine grid */}
      <AbsoluteFill
        style={{
          backgroundImage: `linear-gradient(${C.line}55 1px, transparent 1px), linear-gradient(90deg, ${C.line}55 1px, transparent 1px)`,
          backgroundSize: '90px 90px',
          backgroundPosition: `0 ${(f * 0.6) % 90}px`,
          opacity: 0.35,
        }}
      />
    </AbsoluteFill>
  );
};

/* ---------------- shared bits ---------------- */
const Wordmark: React.FC<{ size: number; f: number; delay?: number }> = ({ size, f, delay = 0 }) => {
  const { fps } = useVideoConfig();
  const letters = 'FourEM'.split('');
  return (
    <div style={{ display: 'flex', fontFamily: DISPLAY, fontWeight: 600, fontSize: size, letterSpacing: '-0.05em', lineHeight: 1 }}>
      {letters.map((ch, i) => {
        const s = spring({ frame: f - delay - i * 3, fps, config: { damping: 14, stiffness: 160 } });
        return (
          <span
            key={i}
            style={{
              display: 'inline-block',
              color: i >= 4 ? C.mint : C.white,
              opacity: s,
              transform: `translateY(${(1 - s) * size * 0.5}px)`,
            }}
          >
            {ch}
          </span>
        );
      })}
    </div>
  );
};

const Kicker: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div
    style={{
      fontFamily: BODY,
      fontWeight: 500,
      fontSize: 34,
      letterSpacing: '0.18em',
      textTransform: 'uppercase',
      color: C.mint,
      ...style,
    }}
  >
    {children}
  </div>
);

/* ---------------- 1. hook ---------------- */
const Hook: React.FC = () => {
  const f = useCurrentFrame();
  const len = T.hook[1] - T.hook[0];
  const words = ['Сколько', 'часов', 'ваш', 'бизнес', 'тратит', 'на', 'ручную', 'работу?'];
  return (
    <AbsoluteFill style={{ opacity: sceneFade(f, len, 1, 10), justifyContent: 'center', padding: '0 90px' }}>
      <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: 112, lineHeight: 1.05, letterSpacing: '-0.04em', color: C.white }}>
        {words.map((w, i) => {
          const st = rise(f, 4 + i * 5, 50, 14);
          const hl = w === 'ручную' || w === 'работу?';
          return (
            <span key={i} style={{ display: 'inline-block', marginRight: 26, ...st, color: hl ? C.mint : C.white }}>
              {w}
            </span>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 2. logo ---------------- */
const Logo: React.FC = () => {
  const f = useCurrentFrame();
  const len = T.logo[1] - T.logo[0];
  const line = interpolate(f, [22, 50], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ opacity: sceneFade(f, len), justifyContent: 'center', alignItems: 'center' }}>
      <Wordmark size={250} f={f} delay={4} />
      <div style={{ width: 620 * line, height: 4, background: C.mint, borderRadius: 4, margin: '48px 0 40px' }} />
      <div style={{ ...rise(f, 34), fontFamily: BODY, fontSize: 48, color: C.paper, textAlign: 'center' }}>
        IT-студия для бизнеса
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 3. tagline ---------------- */
const Tagline: React.FC = () => {
  const f = useCurrentFrame();
  const len = T.tagline[1] - T.tagline[0];
  const lines: [string, string][] = [
    ['Больше', C.white],
    ['возможностей.', C.mint],
    ['Меньше', C.white],
    ['ручной', C.white],
    ['работы.', C.mint],
  ];
  return (
    <AbsoluteFill style={{ opacity: sceneFade(f, len), justifyContent: 'center', padding: '0 90px' }}>
      {lines.map(([t, col], i) => (
        <div
          key={i}
          style={{
            ...rise(f, 4 + i * 6, 70, 18),
            fontFamily: DISPLAY,
            fontWeight: i % 2 ? 300 : 600,
            fontSize: 128,
            lineHeight: 1.04,
            letterSpacing: '-0.05em',
            color: col,
          }}
        >
          {t}
        </div>
      ))}
    </AbsoluteFill>
  );
};

/* ---------------- 4. services ---------------- */
const WhatHead: React.FC = () => {
  const f = useCurrentFrame();
  const len = T.whatHead[1] - T.whatHead[0];
  return (
    <AbsoluteFill style={{ opacity: sceneFade(f, len, 8, 8), justifyContent: 'center', padding: '0 90px' }}>
      <Kicker style={rise(f, 2)}>Что мы делаем</Kicker>
      <div style={{ ...rise(f, 8, 60), fontFamily: DISPLAY, fontWeight: 600, fontSize: 130, letterSpacing: '-0.05em', lineHeight: 1, color: C.white, marginTop: 30 }}>
        Шесть направлений.
        <br />
        <span style={{ color: C.mint, fontWeight: 300 }}>Одна команда.</span>
      </div>
    </AbsoluteFill>
  );
};

const Card: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <div
    style={{
      width: 900,
      height: 640,
      borderRadius: 44,
      background: C.ink2,
      border: `2px solid ${C.line}`,
      boxShadow: '0 40px 120px rgba(0,0,0,.45)',
      overflow: 'hidden',
      position: 'relative',
      ...style,
    }}
  >
    {children}
  </div>
);

const bar = (w: number, h = 22, col = C.ink3, extra: React.CSSProperties = {}) => (
  <div style={{ width: w, height: h, borderRadius: h / 2, background: col, ...extra }} />
);

const VisSite: React.FC<{ f: number }> = ({ f }) => {
  const g = (s: number) => interpolate(f, [s, s + 16], [0, 1], { ...clamp, easing: ease });
  return (
    <Card>
      <div style={{ height: 70, background: C.ink3, display: 'flex', alignItems: 'center', gap: 14, padding: '0 30px' }}>
        {[C.gold, C.mint, C.jade2].map((c, i) => <div key={i} style={{ width: 18, height: 18, borderRadius: 9, background: c }} />)}
        <div style={{ marginLeft: 30, flex: 1, height: 36, borderRadius: 18, background: C.ink2, color: C.mute, fontFamily: BODY, fontSize: 22, display: 'flex', alignItems: 'center', paddingLeft: 24 }}>
          вашсайт.tj
        </div>
      </div>
      <div style={{ padding: 56, display: 'flex', flexDirection: 'column', gap: 22 }}>
        {bar(520 * g(6), 54, C.white)}
        {bar(380 * g(12), 54, C.mint)}
        {bar(640 * g(18), 20)}
        {bar(560 * g(22), 20)}
        <div style={{ marginTop: 26, opacity: g(28), transform: `scale(${0.8 + 0.2 * g(28)})`, transformOrigin: 'left', width: 280, height: 76, borderRadius: 38, background: C.mint, color: C.ink, fontFamily: BODY, fontWeight: 600, fontSize: 28, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          Оставить заявку
        </div>
      </div>
    </Card>
  );
};

const VisStore: React.FC<{ f: number }> = ({ f }) => {
  const { fps } = useVideoConfig();
  const cart = Math.min(3, Math.max(0, Math.floor((f - 24) / 9) + 1));
  const prices = ['290', '420', '560', '180'];
  return (
    <Card style={{ padding: 44 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 32 }}>
        {bar(260, 30, C.ink3)}
        <div style={{ position: 'relative', width: 70, height: 70, borderRadius: 20, background: C.ink3, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 36 }}>
          🛒
          {cart > 0 && (
            <div style={{ position: 'absolute', top: -12, right: -12, width: 40, height: 40, borderRadius: 20, background: C.mint, color: C.ink, fontFamily: BODY, fontWeight: 700, fontSize: 24, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${spring({ frame: f - 24 - (cart - 1) * 9, fps, config: { damping: 9 } })})` }}>
              {cart}
            </div>
          )}
        </div>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 26 }}>
        {prices.map((p, i) => {
          const s = spring({ frame: f - 2 - i * 4, fps, config: { damping: 14 } });
          return (
            <div key={i} style={{ height: 210, borderRadius: 28, background: C.ink3, padding: 22, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 10, opacity: s, transform: `scale(${0.85 + 0.15 * s})` }}>
              <div style={{ flex: 1, borderRadius: 18, background: [`${C.jade}`, `${C.gold}aa`, `${C.mint}88`, `${C.jade2}aa`][i] }} />
              <div style={{ fontFamily: BODY, fontWeight: 600, fontSize: 26, color: C.white }}>{p} сом.</div>
            </div>
          );
        })}
      </div>
    </Card>
  );
};

const Bubble: React.FC<{ f: number; at: number; me?: boolean; children: React.ReactNode }> = ({ f, at, me, children }) => {
  const { fps } = useVideoConfig();
  const s = spring({ frame: f - at, fps, config: { damping: 14 } });
  return (
    <div
      style={{
        alignSelf: me ? 'flex-end' : 'flex-start',
        maxWidth: 600,
        padding: '22px 30px',
        borderRadius: 32,
        borderBottomRightRadius: me ? 8 : 32,
        borderBottomLeftRadius: me ? 32 : 8,
        background: me ? C.jade : C.ink3,
        color: C.white,
        fontFamily: BODY,
        fontSize: 30,
        lineHeight: 1.35,
        opacity: s,
        transform: `translateY(${(1 - s) * 30}px) scale(${0.9 + 0.1 * s})`,
        transformOrigin: me ? 'right bottom' : 'left bottom',
      }}
    >
      {children}
    </div>
  );
};

const VisBot: React.FC<{ f: number }> = ({ f }) => (
  <Card style={{ padding: 44, display: 'flex', flexDirection: 'column', gap: 22, justifyContent: 'flex-end' }}>
    <Bubble f={f} at={2} me>Здравствуйте! Можно заказать на завтра?</Bubble>
    <Bubble f={f} at={16}>Конечно! Выберите время 👇</Bubble>
    <div style={{ display: 'flex', gap: 16 }}>
      {['10:00', '14:00', '18:00'].map((t, i) => (
        <div key={t} style={{ ...rise(f, 24 + i * 3, 20, 10), padding: '16px 28px', borderRadius: 22, border: `2px solid ${i === 1 ? C.mint : C.line}`, color: i === 1 ? C.mint : C.paper, fontFamily: BODY, fontSize: 28 }}>
          {t}
        </div>
      ))}
    </div>
    <Bubble f={f} at={38}>Готово ✅ Заказ принят, напомним заранее.</Bubble>
  </Card>
);

const VisAuto: React.FC<{ f: number }> = ({ f }) => {
  const nodes = ['Заявка', 'Обработка', 'Отчёт'];
  const ys = [110, 300, 490];
  const draw = interpolate(f, [8, 44], [0, 1], clamp);
  const dot = interpolate(f, [8, 52], [0, 1], { ...clamp, easing: ease });
  const dotY = ys[0] + (ys[2] - ys[0]) * dot;
  return (
    <Card>
      <svg width={900} height={640} style={{ position: 'absolute', inset: 0 }}>
        <line x1={450} y1={ys[0]} x2={450} y2={ys[0] + (ys[2] - ys[0]) * draw} stroke={C.mint} strokeWidth={6} strokeDasharray="14 12" />
        <circle cx={450} cy={dotY} r={16} fill={C.mint} />
      </svg>
      {nodes.map((n, i) => {
        const on = dot >= i / 2 - 0.01;
        return (
          <div key={n} style={{ position: 'absolute', left: 450 - 210, top: ys[i] - 52, width: 420, height: 104, borderRadius: 52, background: on ? C.jade : C.ink3, border: `2px solid ${on ? C.mint : C.line}`, color: C.white, fontFamily: BODY, fontWeight: 500, fontSize: 34, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 14 }}>
            {on ? '✓' : '•'} {n}
          </div>
        );
      })}
    </Card>
  );
};

const VisStock: React.FC<{ f: number }> = ({ f }) => {
  const rows: [string, number, number][] = [
    ['Товар A', 128, 0.82],
    ['Товар B', 64, 0.45],
    ['Товар C', 312, 1],
    ['Товар D', 17, 0.16],
  ];
  return (
    <Card style={{ padding: 50, display: 'flex', flexDirection: 'column', gap: 34, justifyContent: 'center' }}>
      {rows.map(([name, n, w], i) => {
        const p = interpolate(f, [4 + i * 4, 34 + i * 4], [0, 1], { ...clamp, easing: ease });
        const low = n < 20;
        return (
          <div key={name} style={{ display: 'flex', alignItems: 'center', gap: 26, ...rise(f, i * 4, 20, 12) }}>
            <div style={{ width: 180, fontFamily: BODY, fontSize: 30, color: C.paper }}>{name}</div>
            <div style={{ flex: 1, height: 30, borderRadius: 15, background: C.ink3, overflow: 'hidden' }}>
              <div style={{ width: `${w * p * 100}%`, height: '100%', borderRadius: 15, background: low ? C.gold : C.mint }} />
            </div>
            <div style={{ width: 110, textAlign: 'right', fontFamily: DISPLAY, fontWeight: 600, fontSize: 36, color: low ? C.gold : C.white }}>
              {Math.round(n * p)}
            </div>
          </div>
        );
      })}
    </Card>
  );
};

const VisApp: React.FC<{ f: number }> = ({ f }) => {
  const { fps } = useVideoConfig();
  const s = spring({ frame: f, fps, config: { damping: 15 } });
  return (
    <div style={{ width: 360, height: 680, borderRadius: 60, border: `10px solid ${C.ink3}`, background: C.ink2, padding: 26, display: 'flex', flexDirection: 'column', gap: 18, transform: `translateY(${(1 - s) * 120}px) rotate(${(1 - s) * -6}deg)`, opacity: s, boxShadow: '0 40px 120px rgba(0,0,0,.5)' }}>
      <div style={{ alignSelf: 'center', width: 110, height: 26, borderRadius: 13, background: C.ink }} />
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ ...rise(f, 10 + i * 6, 40, 14), height: 130, borderRadius: 26, background: i === 0 ? C.jade : C.ink3, padding: 20, display: 'flex', flexDirection: 'column', gap: 12 }}>
          {bar(140, 16, i === 0 ? C.mint : C.line)}
          {bar(200, 12, i === 0 ? '#ffffff55' : C.line)}
        </div>
      ))}
      <div style={{ marginTop: 'auto', display: 'flex', justifyContent: 'space-around' }}>
        {[0, 1, 2, 3].map((i) => <div key={i} style={{ width: 34, height: 34, borderRadius: 10, background: i === 0 ? C.mint : C.line }} />)}
      </div>
    </div>
  );
};

const SERVICES: { title: string; text: string; Vis: React.FC<{ f: number }> }[] = [
  { title: 'Сайты', text: 'Быстрые, удобные с телефона\nи заметные в поиске', Vis: VisSite },
  { title: 'Интернет-магазины', text: 'Каталог, корзина, оплата онлайн\nи все заказы в одном месте', Vis: VisStore },
  { title: 'Telegram-боты', text: 'Принимают заявки и заказы 24/7,\nпока вы заняты делом', Vis: VisBot },
  { title: 'Автоматизация', text: 'Рутину делает система,\nа не сотрудник', Vis: VisAuto },
  { title: 'Склад и учёт', text: 'Остатки, приход и расход\nвидны в реальном времени', Vis: VisStock },
  { title: 'Приложения', text: 'Мобильные приложения\nдля клиентов и команды', Vis: VisApp },
];

const Service: React.FC<{ i: number }> = ({ i }) => {
  const f = useCurrentFrame();
  const { title, text, Vis } = SERVICES[i];
  const inX = interpolate(f, [0, 12], [80, 0], { ...clamp, easing: ease });
  const outX = interpolate(f, [SVC_LEN - 8, SVC_LEN], [0, -80], { ...clamp, easing: Easing.in(Easing.cubic) });
  const op = sceneFade(f, SVC_LEN, 8, 8);
  return (
    <AbsoluteFill style={{ opacity: op, transform: `translateX(${inX + outX}px)`, alignItems: 'center', justifyContent: 'center', paddingBottom: 60 }}>
      <div style={{ width: 900 }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 24 }}>
          <span style={{ fontFamily: DISPLAY, fontWeight: 300, fontSize: 44, color: C.mint }}>0{i + 1}</span>
          <span style={{ fontFamily: BODY, fontSize: 30, color: C.mute }}>/ 06</span>
        </div>
        <div style={{ fontFamily: DISPLAY, fontWeight: 600, fontSize: title.length > 14 ? 104 : 124, letterSpacing: '-0.05em', lineHeight: 1.02, color: C.white, marginTop: 14 }}>
          {title}
        </div>
        <div style={{ ...rise(f, 6, 24, 14), fontFamily: BODY, fontSize: 40, lineHeight: 1.35, color: C.paper, marginTop: 26, whiteSpace: 'pre-line', opacity: 0.85 }}>
          {text}
        </div>
      </div>
      <div style={{ marginTop: 70, display: 'flex', justifyContent: 'center', width: 1080 }}>
        <Vis f={f} />
      </div>
      {/* progress dots */}
      <div style={{ position: 'absolute', bottom: 120, display: 'flex', gap: 14 }}>
        {SERVICES.map((_, k) => (
          <div key={k} style={{ width: k === i ? 54 : 14, height: 14, borderRadius: 7, background: k === i ? C.mint : C.line }} />
        ))}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 5. process ---------------- */
const Process: React.FC = () => {
  const f = useCurrentFrame();
  const len = T.process[1] - T.process[0];
  const steps = ['Продумываем', 'Рисуем дизайн', 'Программируем', 'Запускаем', 'Остаёмся рядом'];
  const prog = interpolate(f, [10, 80], [0, 1], { ...clamp, easing: ease });
  return (
    <AbsoluteFill style={{ opacity: sceneFade(f, len), justifyContent: 'center', padding: '0 110px' }}>
      <Kicker style={rise(f, 0)}>Как мы работаем</Kicker>
      <div style={{ ...rise(f, 4, 40), fontFamily: DISPLAY, fontWeight: 600, fontSize: 96, letterSpacing: '-0.05em', lineHeight: 1.02, color: C.white, margin: '26px 0 70px' }}>
        Берём задачу <span style={{ color: C.mint, fontWeight: 300 }}>целиком</span>
      </div>
      <div style={{ position: 'relative', paddingLeft: 80 }}>
        <div style={{ position: 'absolute', left: 21, top: 30, width: 4, height: 520, background: C.line, borderRadius: 2 }} />
        <div style={{ position: 'absolute', left: 21, top: 30, width: 4, height: 520 * prog, background: C.mint, borderRadius: 2 }} />
        {steps.map((s, i) => {
          const on = prog >= i / (steps.length - 1) - 0.02;
          return (
            <div key={s} style={{ ...rise(f, 10 + i * 9, 30, 14), position: 'relative', height: 130, display: 'flex', alignItems: 'center' }}>
              <div style={{ position: 'absolute', left: -80, width: 46, height: 46, borderRadius: 23, background: on ? C.mint : C.ink3, border: `3px solid ${on ? C.mint : C.line}`, color: C.ink, fontFamily: BODY, fontWeight: 700, fontSize: 22, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {on ? '✓' : ''}
              </div>
              <div style={{ fontFamily: DISPLAY, fontWeight: 500, fontSize: 62, letterSpacing: '-0.03em', color: on ? C.white : C.mute }}>{s}</div>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- 6. CTA ---------------- */
const Cta: React.FC = () => {
  const f = useCurrentFrame();
  const len = T.cta[1] - T.cta[0];
  const { fps } = useVideoConfig();
  const pulse = 1 + Math.sin(f / 6) * 0.015;
  const btn = spring({ frame: f - 40, fps, config: { damping: 12 } });
  return (
    <AbsoluteFill style={{ opacity: sceneFade(f, len, 10, 1), justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '0 80px' }}>
      <Wordmark size={190} f={f} delay={2} />
      <div style={{ ...rise(f, 22, 40), fontFamily: DISPLAY, fontWeight: 500, fontSize: 70, lineHeight: 1.15, letterSpacing: '-0.03em', color: C.white, marginTop: 70 }}>
        Расскажите о задаче —
        <br />
        <span style={{ color: C.mint }}>предложим решение</span>
      </div>
      <div
        style={{
          marginTop: 80,
          padding: '34px 60px',
          borderRadius: 999,
          background: C.mint,
          color: C.ink,
          fontFamily: BODY,
          fontWeight: 600,
          fontSize: 48,
          display: 'flex',
          alignItems: 'center',
          gap: 22,
          opacity: btn,
          transform: `scale(${(0.8 + 0.2 * btn) * pulse})`,
        }}
      >
        <svg width={46} height={46} viewBox="0 0 24 24" fill={C.ink}>
          <path d="M21.9 4.3 18.7 19.5c-.2 1-.9 1.3-1.8.8l-4.9-3.6-2.4 2.3c-.3.3-.5.5-1 .5l.3-5 9.1-8.2c.4-.4-.1-.6-.6-.2L6.2 13.2l-4.8-1.5c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3Z" />
        </svg>
        @FourEM_bot
      </div>
      <div style={{ ...rise(f, 56, 20), fontFamily: BODY, fontSize: 40, color: C.paper, marginTop: 56 }}>fourem.tj</div>
      <div style={{ ...rise(f, 62, 20), fontFamily: BODY, fontSize: 30, letterSpacing: '0.16em', textTransform: 'uppercase', color: C.mute, marginTop: 20 }}>
        Таджикистан · США
      </div>
    </AbsoluteFill>
  );
};

/* ---------------- composition ---------------- */
const seq = ([a, b]: readonly [number, number]) => ({ from: a, durationInFrames: b - a });

export const FourEMIntro: React.FC = () => (
  <AbsoluteFill style={{ background: C.ink }}>
    <Background />
    <Sequence {...seq(T.hook)}><Hook /></Sequence>
    <Sequence {...seq(T.logo)}><Logo /></Sequence>
    <Sequence {...seq(T.tagline)}><Tagline /></Sequence>
    <Sequence {...seq(T.whatHead)}><WhatHead /></Sequence>
    {SERVICES.map((_, i) => (
      <Sequence key={i} from={T.services[0] + i * SVC_LEN} durationInFrames={SVC_LEN}>
        <Service i={i} />
      </Sequence>
    ))}
    <Sequence {...seq(T.process)}><Process /></Sequence>
    <Sequence {...seq(T.cta)}><Cta /></Sequence>
  </AbsoluteFill>
);
