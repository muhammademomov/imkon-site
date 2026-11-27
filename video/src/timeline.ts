// Shared timing (30 fps). Keep VO_AT in sync with audio/make_audio.py.
export const FPS = 30;
export const TOTAL = 36 * FPS; // 1080
export const BEAT = 15; // 120 bpm

export const SC = {
  chaos: [0, 180],
  brand: [180, 315],
  sites: [315, 375],
  store: [375, 450],
  bot: [450, 555],
  auto: [555, 645],
  apps: [645, 735],
  process: [735, 885],
  cta: [885, 1080],
} as const;

// Voice lines: start (s), length (s), caption text (display spelling).
export const VO: { at: number; dur: number; text: string }[] = [
  { at: 0.45, dur: 5.33, text: 'Ваш бизнес растёт. А вместе с ним — таблицы, звонки и бесконечная *ручная *работа.' },
  { at: 6.3, dur: 4.04, text: 'Мы — *FourEM. Студия, которая превращает рутину в *систему.' },
  { at: 10.6, dur: 1.74, text: 'Сайты, которые *продают.' },
  { at: 12.6, dur: 2.31, text: 'Интернет-магазины с оплатой *онлайн.' },
  { at: 15.1, dur: 3.16, text: 'Telegram-боты, которые принимают заказы *круглосуточно.' },
  { at: 18.6, dur: 2.84, text: 'Автоматизация, склад и учёт — всё под *контролем.' },
  { at: 21.6, dur: 2.5, text: 'И мобильные *приложения для ваших клиентов.' },
  { at: 24.7, dur: 4.74, text: 'Мы берём задачу *целиком: от идеи до запуска. И остаёмся *рядом.' },
  { at: 29.8, dur: 5.37, text: '*FourEM. Больше *возможностей — меньше ручной работы. Пишите нам в *Telegram.' },
];

export type Word = { w: string; hl: boolean; start: number; end: number; line: number };

// Approximate word timings: spread each line's duration over its words by length.
export const WORDS: Word[] = (() => {
  const out: Word[] = [];
  VO.forEach((l, li) => {
    const toks = l.text.split(/\s+/).filter((t) => t !== '—');
    const weights = toks.map((t) => t.replace(/[*.,:—]/g, '').length + 2 + (/[.,:]$/.test(t) ? 3 : 0));
    const sum = weights.reduce((a, b) => a + b, 0);
    const lead = 0.06;
    const usable = l.dur - 0.18;
    let acc = 0;
    toks.forEach((t, i) => {
      const s = l.at + lead + (acc / sum) * usable;
      acc += weights[i];
      const e = l.at + lead + (acc / sum) * usable;
      out.push({ w: t.replace(/\*/g, ''), hl: t.includes('*'), start: s * FPS, end: e * FPS, line: li });
    });
  });
  return out;
})();
