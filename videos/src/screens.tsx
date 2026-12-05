import React from 'react';
import {interpolate, useCurrentFrame} from 'remotion';
import {AppBar, C, fmt, prog, Toast} from './kit';
import {useT} from './i18n';

/* All screens run on the Main sequence's local frame (phone lands around frame 20). */

/* 1. Сайты и интернет-магазины */
export const ShopScreen: React.FC = () => {
	const f = useCurrentFrame();
	const t = useT();
	const items = [
		{n: t('Сумка Mira'), p: 340, c: '#E9D8C4'},
		{n: t('Кеды Aero'), p: 520, c: '#CFE3DA'},
		{n: t('Часы Nord'), p: 780, c: '#D9DCE6'},
		{n: t('Парфюм Lale'), p: 290, c: '#EBD3D6'},
	];
	const scroll = interpolate(f, [120, 170], [0, -150], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const tapped = f > 70;
	const cart = f > 78 ? (f > 150 ? 2 : 1) : 0;
	const cats = [t('Все'), t('Сумки'), t('Обувь'), t('Часы')];
	return (
		<div style={{position: 'absolute', inset: 0, background: C.paper}}>
			<div style={{padding: '78px 30px 18px', background: C.white, display: 'flex', justifyContent: 'space-between', alignItems: 'center'}}>
				<div style={{fontFamily: C.display, fontWeight: 800, fontSize: 38}}>Gulnoz Store</div>
				<div style={{position: 'relative', width: 64, height: 64, borderRadius: 20, background: C.paper2, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 32}}>
					🛍
					{cart ? <div style={{position: 'absolute', top: -8, right: -8, width: 34, height: 34, borderRadius: 17, background: C.jade, color: C.white, fontSize: 20, fontWeight: 700, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${1 + Math.max(0, 1 - Math.abs(f - (cart === 1 ? 80 : 152)) / 8) * 0.4})`}}>{cart}</div> : null}
				</div>
			</div>
			<div style={{display: 'flex', gap: 12, padding: '18px 30px', background: C.white}}>
				{cats.map((c, i) => (
					<div key={c} style={{padding: '10px 22px', borderRadius: 999, fontSize: 24, fontWeight: 600, background: i === 0 ? C.ink : C.paper2, color: i === 0 ? C.white : C.ink}}>{c}</div>
				))}
			</div>
			<div style={{transform: `translateY(${scroll}px)`, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 18, padding: 24}}>
				{[...items, ...items].map((it, i) => {
					const p = prog(f, 18 + i * 6, 36 + i * 6);
					const active = (i === 0 && tapped && f < 100) || (i === 3 && f > 140 && f < 165);
					return (
						<div key={i} style={{opacity: p, transform: `translateY(${(1 - p) * 40}px) scale(${active ? 0.96 : 1})`, background: C.white, borderRadius: 26, padding: 14, boxShadow: '0 10px 24px -18px rgba(0,0,0,.4)'}}>
							<div style={{height: 210, borderRadius: 18, background: it.c, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 80}}>{['👜', '👟', '⌚', '🧴'][i % 4]}</div>
							<div style={{fontSize: 25, fontWeight: 600, marginTop: 12}}>{it.n}</div>
							<div style={{display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginTop: 6}}>
								<div style={{fontSize: 26, fontWeight: 700, color: C.jade}}>{it.p} с.</div>
								<div style={{width: 46, height: 46, borderRadius: 14, background: active ? C.jade : C.ink, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30}}>+</div>
							</div>
						</div>
					);
				})}
			</div>
			<Toast at={190} icon="🛒" title={t('Новый заказ · 630 с.')} text={t('Фарида · оплачено онлайн')} />
		</div>
	);
};

/* 2. Telegram-боты */
export const BotScreen: React.FC = () => {
	const f = useCurrentFrame();
	const t = useT();
	type Msg = {at: number; me?: boolean; text: string; buttons?: string[]; pick?: number};
	const msgs: Msg[] = [
		{at: 22, me: true, text: t('Здравствуйте! Хочу записаться на стрижку')},
		{at: 48, text: t('Здравствуйте, Рустам! 👋 Выберите удобное время на завтра:'), buttons: ['10:00', '12:30', '15:00', '18:00'], pick: 2},
		{at: 112, me: true, text: '15:00'},
		{at: 136, text: t('Готово ✅ Вы записаны на завтра в 15:00. Мастер — Аброр. Напомню за час до визита.')},
		{at: 196, me: true, text: t('Спасибо! 🙏')},
	];
	const typing = (f > 34 && f < 48) || (f > 120 && f < 136);
	const shown = msgs.filter((m) => f >= m.at);
	return (
		<div style={{position: 'absolute', inset: 0, background: '#DCE8E2'}}>
			<div style={{padding: '74px 26px 18px', background: C.white, display: 'flex', gap: 18, alignItems: 'center', borderBottom: `1px solid ${C.line}`, position: 'relative', zIndex: 5}}>
				<div style={{width: 70, height: 70, borderRadius: 35, background: C.jade, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontFamily: C.display, fontWeight: 800, fontSize: 30}}>B</div>
				<div>
					<div style={{fontWeight: 700, fontSize: 30}}>Barber Bot</div>
					<div style={{fontSize: 22, color: typing ? C.jade : C.mute}}>{typing ? t('печатает…') : t('бот · онлайн')}</div>
				</div>
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, bottom: 110, padding: '0 22px', display: 'flex', flexDirection: 'column', gap: 16}}>
				{shown.map((m, i) => {
					const p = prog(f, m.at, m.at + 12);
					return (
						<div key={i} style={{alignSelf: m.me ? 'flex-end' : 'flex-start', maxWidth: '82%', opacity: p, transform: `translateY(${(1 - p) * 30}px) scale(${0.9 + p * 0.1})`, transformOrigin: m.me ? 'right bottom' : 'left bottom'}}>
							<div style={{background: m.me ? '#D6F5C9' : C.white, borderRadius: 26, padding: '16px 22px', fontSize: 27, lineHeight: 1.35, boxShadow: '0 4px 10px -6px rgba(0,0,0,.25)'}}>{m.text}</div>
							{m.buttons ? (
								<div style={{display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginTop: 10}}>
									{m.buttons.map((b, bi) => {
										const on = bi === m.pick && f > 100;
										return (
											<div key={b} style={{textAlign: 'center', padding: '14px 0', borderRadius: 16, fontWeight: 700, fontSize: 26, background: on ? C.jade : 'rgba(255,255,255,.75)', color: on ? C.white : C.jade, transform: `scale(${on && f < 110 ? 0.94 : 1})`}}>{b}</div>
										);
									})}
								</div>
							) : null}
						</div>
					);
				})}
				{typing ? (
					<div style={{alignSelf: 'flex-start', background: C.white, borderRadius: 26, padding: '18px 24px', display: 'flex', gap: 8}}>
						{[0, 1, 2].map((d) => (
							<div key={d} style={{width: 12, height: 12, borderRadius: 6, background: C.mute, opacity: 0.4 + 0.6 * Math.abs(Math.sin((f + d * 5) / 5))}} />
						))}
					</div>
				) : null}
			</div>
			<div style={{position: 'absolute', left: 0, right: 0, bottom: 0, height: 100, background: C.white, display: 'flex', alignItems: 'center', padding: '0 26px', gap: 16}}>
				<div style={{flex: 1, height: 60, borderRadius: 30, background: C.paper, color: C.mute, fontSize: 25, display: 'flex', alignItems: 'center', paddingLeft: 26}}>{t('Сообщение')}</div>
				<div style={{width: 60, height: 60, borderRadius: 30, background: C.jade}} />
			</div>
			<Toast at={160} icon="📅" title={t('Новая запись')} text={t('Рустам · завтра 15:00 · Аброр')} />
		</div>
	);
};

/* 3. CRM и автоматизация */
export const CrmScreen: React.FC = () => {
	const f = useCurrentFrame();
	const t = useT();
	const cols = [
		{t: t('Новые'), c: C.gold},
		{t: t('В работе'), c: C.jade2},
		{t: t('Оплачено'), c: C.jade},
	];
	// deals: [name, sum, column changes at frames]
	const deals = [
		{n: t('Малика'), s: 4200, src: 'Instagram', moves: [70, 160]},
		{n: t('ООО «Сино»'), s: 12800, src: t('Сайт'), moves: [110]},
		{n: t('Далер'), s: 1900, src: 'Telegram', moves: [200]},
		{n: t('Нигина'), s: 6500, src: t('Звонок'), moves: [] as number[]},
		{n: t('Фаррух'), s: 3300, src: 'Instagram', moves: [] as number[], appear: 120},
		{n: t('Зарина'), s: 2700, src: t('Сайт'), moves: [] as number[], appear: 215},
	];
	const start = [0, 0, 1, 2, 0, 0];
	const colOf = (i: number) => start[i] + deals[i].moves.filter((m) => f >= m + 14).length;
	const rowIdx = (i: number) => deals.slice(0, i).filter((_, j) => colOf(j) === colOf(i)).length;
	const paid = deals.reduce((a, d, i) => a + (colOf(i) === 2 ? d.s : 0), 0);
	const paidAnim = interpolate(f, [0, 20], [0, 1], {extrapolateRight: 'clamp'}) * paid;
	const colW = 178;
	return (
		<div style={{position: 'absolute', inset: 0, background: C.paper}}>
			<AppBar title={t('Заявки')} sub={t('Все каналы в одном месте')} />
			<div style={{display: 'flex', gap: 14, padding: '20px 22px 8px'}}>
				<div style={{flex: 1, background: C.ink, color: C.white, borderRadius: 22, padding: '16px 20px'}}>
					<div style={{fontSize: 21, color: '#ffffff99'}}>{t('Оплачено сегодня')}</div>
					<div style={{fontFamily: C.display, fontWeight: 800, fontSize: 40, color: C.mint}}>{fmt(paidAnim)} с.</div>
				</div>
				<div style={{width: 170, background: C.white, borderRadius: 22, padding: '16px 20px'}}>
					<div style={{fontSize: 21, color: C.mute}}>{t('Потеряно')}</div>
					<div style={{fontFamily: C.display, fontWeight: 800, fontSize: 40}}>0</div>
				</div>
			</div>
			<div style={{position: 'relative', margin: '14px 22px', height: 640}}>
				{cols.map((c, ci) => (
					<div key={c.t} style={{position: 'absolute', left: ci * (colW + 12), top: 0, width: colW, height: '100%', background: C.paper2, borderRadius: 22, padding: 12}}>
						<div style={{display: 'flex', alignItems: 'center', gap: 8, fontWeight: 700, fontSize: 22}}>
							<div style={{width: 12, height: 12, borderRadius: 6, background: c.c}} />
							{c.t}
						</div>
					</div>
				))}
				{deals.map((d, i) => {
					const col = colOf(i);
					const lastMove = [...d.moves].reverse().find((m) => f >= m) ?? -99;
					const x = (start[i] + d.moves.reduce((acc, m) => acc + prog(f, m, m + 14), 0)) * (colW + 12) + 12;
					const y = 50 + rowIdx(i) * 150;
					const ap = (d as {appear?: number}).appear ?? 20 + i * 8;
					const inP = prog(f, ap, ap + 16);
					const lifting = f >= lastMove && f < lastMove + 14;
					return (
						<div key={d.n} style={{position: 'absolute', left: x, top: y, width: colW - 24, opacity: inP, transform: `scale(${lifting ? 1.06 : 1}) rotate(${lifting ? -3 : 0}deg)`, background: C.white, borderRadius: 18, padding: 14, boxShadow: lifting ? '0 24px 40px -12px rgba(0,0,0,.35)' : '0 6px 14px -10px rgba(0,0,0,.3)', zIndex: lifting ? 5 : 1}}>
							<div style={{fontWeight: 700, fontSize: 22}}>{d.n}</div>
							<div style={{fontSize: 19, color: C.mute, marginTop: 2}}>{d.src}</div>
							<div style={{fontFamily: C.display, fontWeight: 700, fontSize: 24, color: C.jade, marginTop: 8}}>{fmt(d.s)} с.</div>
						</div>
					);
				})}
			</div>
			<Toast at={150} icon="🧾" title={t('Счёт отправлен автоматически')} text={t('ООО «Сино» · 12 800 с.')} />
		</div>
	);
};

/* 4. Склад и учёт */
export const StockScreen: React.FC = () => {
	const f = useCurrentFrame();
	const t = useT();
	const rows = [
		{n: t('Парацетамол 500 мг'), b: '0425', e: '04.2027', q: 1240, d: 860},
		{n: t('Ибупрофен 200 мг'), b: '0311', e: '01.2027', q: 860, d: 610},
		{n: t('Амоксициллин 250'), b: '0198', e: '12.2026', q: 410, d: 380, warn: true},
		{n: t('Цетиризин 10 мг'), b: '0507', e: '09.2027', q: 970, d: 820},
		{n: t('Витамин C 500'), b: '0466', e: '06.2027', q: 1520, d: 1180},
	];
	const ship = prog(f, 70, 170);
	return (
		<div style={{position: 'absolute', inset: 0, background: C.paper}}>
			<AppBar title={t('Склад · партии')} sub={t('Остатки обновляются сами')} />
			<div style={{padding: '18px 22px 0', display: 'flex', flexDirection: 'column', gap: 12}}>
				{rows.map((r, i) => {
					const p = prog(f, 16 + i * 7, 34 + i * 7);
					const q = interpolate(ship, [0, 1], [r.q, r.d]);
					const warnOn = r.warn && f > 190;
					return (
						<div key={r.b} style={{opacity: p, transform: `translateX(${(1 - p) * 60}px)`, background: C.white, borderRadius: 22, padding: '16px 20px', border: `3px solid ${warnOn ? C.red : 'transparent'}`}}>
							<div style={{display: 'flex', justifyContent: 'space-between', fontSize: 25, fontWeight: 700}}>
								<span>{r.n}</span>
								<span style={{fontFamily: C.display}}>{fmt(q)} {t('шт.')}</span>
							</div>
							<div style={{display: 'flex', justifyContent: 'space-between', fontSize: 20, color: C.mute, marginTop: 4}}>
								<span>{t('Партия')} {r.b} · {t('годен до')} {r.e}</span>
								<span style={{color: warnOn ? C.red : C.jade, fontWeight: 700}}>{warnOn ? t('Истекает') : t('Годен')}</span>
							</div>
							<div style={{height: 10, borderRadius: 5, background: C.paper2, marginTop: 10, overflow: 'hidden'}}>
								<div style={{height: '100%', width: `${(q / 1600) * 100}%`, background: warnOn ? C.red : C.jade, borderRadius: 5}} />
							</div>
						</div>
					);
				})}
			</div>
			<div style={{margin: '16px 22px', background: C.ink, color: C.white, borderRadius: 24, padding: '18px 22px', opacity: prog(f, 60, 76)}}>
				<div style={{display: 'flex', justifyContent: 'space-between', fontSize: 24, fontWeight: 600}}>
					<span>{t('Отгрузка · Аптека №14')}</span>
					<span style={{color: C.mint}}>{Math.round(ship * 38)} {t('из')} 38</span>
				</div>
				<div style={{height: 12, borderRadius: 6, background: '#ffffff22', marginTop: 12}}>
					<div style={{height: '100%', width: `${ship * 100}%`, background: C.mint, borderRadius: 6}} />
				</div>
			</div>
			<Toast at={196} icon="⚠️" title={t('Срок годности истекает')} text={t('Амоксициллин · партия 0198 · 30 дней')} />
		</div>
	);
};

/* 5. Карго и логистика */
export const CargoScreen: React.FC = () => {
	const f = useCurrentFrame();
	const t = useT();
	const stops = [
		{c: t('Иу'), s: t('Принято на складе'), at: 20},
		{c: t('Урумчи'), s: t('Отправлено'), at: 70},
		{c: t('Граница'), s: t('Таможня пройдена'), at: 120},
		{c: t('Душанбе'), s: t('Можно забирать'), at: 175},
	];
	const pos = interpolate(f, [20, 70, 120, 175], [0, 1, 2, 3], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const kg = interpolate(f, [30, 70], [0, 12.4], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const mapW = 520;
	const pts = [
		[40, 210],
		[190, 110],
		[330, 185],
		[455, 80],
	];
	const seg = Math.min(2, Math.floor(pos));
	const segT = pos - seg;
	const px = pts[seg][0] + (pts[seg + 1][0] - pts[seg][0]) * segT;
	const py = pts[seg][1] + (pts[seg + 1][1] - pts[seg][1]) * segT;
	const path = `M${pts.map((p) => p.join(' ')).join(' L')}`;
	return (
		<div style={{position: 'absolute', inset: 0, background: C.paper}}>
			<AppBar title={t('Посылка FM-20481')} sub={t('Кроссовки · 2 места')} />
			<div style={{margin: '18px 22px', height: 300, borderRadius: 26, background: C.ink, position: 'relative', overflow: 'hidden'}}>
				<svg width={mapW + 20} height={300} style={{position: 'absolute', left: 10, top: 0}}>
					{Array.from({length: 12}).map((_, i) => (
						<line key={i} x1={i * 48} y1={0} x2={i * 48} y2={300} stroke="#ffffff0d" />
					))}
					<path d={path} stroke="#ffffff30" strokeWidth={4} fill="none" strokeDasharray="10 12" />
					<path d={path} stroke={C.mint} strokeWidth={6} fill="none" pathLength={3} strokeDasharray={`${pos} 3`} strokeLinecap="round" />
					{pts.map((p, i) => (
						<g key={i}>
							<circle cx={p[0]} cy={p[1]} r={11} fill={pos >= i ? C.mint : '#ffffff40'} />
							<text x={p[0]} y={p[1] + 44} fill="#ffffffcc" fontSize={22} fontFamily={C.body} textAnchor="middle">{stops[i].c}</text>
						</g>
					))}
					<circle cx={px} cy={py} r={24 + Math.sin(f / 4) * 4} fill={C.mint} opacity={0.25} />
					<text x={px} y={py + 12} fontSize={34} textAnchor="middle">📦</text>
				</svg>
			</div>
			<div style={{display: 'flex', gap: 12, margin: '0 22px'}}>
				{[
					[t('Вес'), `${kg.toFixed(1).replace('.', ',')} кг`],
					[t('Объём'), t('0,08 м³')],
					[t('К оплате'), `${fmt(kg * 28)} с.`],
				].map(([k, v]) => (
					<div key={k} style={{flex: 1, background: C.white, borderRadius: 20, padding: '14px 16px'}}>
						<div style={{fontSize: 20, color: C.mute}}>{k}</div>
						<div style={{fontFamily: C.display, fontWeight: 700, fontSize: 30}}>{v}</div>
					</div>
				))}
			</div>
			<div style={{margin: '20px 22px', background: C.white, borderRadius: 26, padding: '20px 24px'}}>
				{stops.map((s, i) => {
					const on = f >= s.at;
					return (
						<div key={s.c} style={{display: 'flex', gap: 18, alignItems: 'flex-start', paddingBottom: i < 3 ? 18 : 0}}>
							<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
								<div style={{width: 30, height: 30, borderRadius: 15, background: on ? C.jade : C.paper2, color: C.white, fontSize: 18, display: 'flex', alignItems: 'center', justifyContent: 'center', transform: `scale(${on ? 1 + Math.max(0, 1 - (f - s.at) / 10) * 0.4 : 1})`}}>{on ? '✓' : ''}</div>
								{i < 3 ? <div style={{width: 3, height: 40, background: f >= stops[i + 1].at ? C.jade : C.paper2, marginTop: 4}} /> : null}
							</div>
							<div style={{opacity: on ? 1 : 0.4}}>
								<div style={{fontWeight: 700, fontSize: 25}}>{s.s}</div>
								<div style={{fontSize: 20, color: C.mute}}>{s.c}</div>
							</div>
						</div>
					);
				})}
			</div>
			<Toast at={182} icon="📦" title={t('Ваша посылка в Душанбе')} text={t('Можно забирать · склад на Рудаки')} />
		</div>
	);
};

/* 6. Приложения и отчёты */
export const DashScreen: React.FC = () => {
	const f = useCurrentFrame();
	const t = useT();
	const rev = interpolate(f, [20, 120], [0, 48650], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
	const bars = [42, 58, 51, 70, 64, 88, 96];
	const days = [t('Пн'), t('Вт'), t('Ср'), t('Чт'), t('Пт'), t('Сб'), t('Вс')];
	const line = [20, 34, 28, 46, 52, 49, 68, 74, 70, 88];
	const lp = prog(f, 120, 200);
	const lineD = line.map((v, i) => `${i === 0 ? 'M' : 'L'}${20 + i * 56} ${170 - v * 1.6}`).join(' ');
	return (
		<div style={{position: 'absolute', inset: 0, background: C.ink, color: C.white}}>
			<AppBar title={t('Добрый вечер, Сино')} sub={t('Сегодня · все филиалы')} dark />
			<div style={{margin: '20px 22px', borderRadius: 28, padding: '22px 26px', background: `linear-gradient(135deg, ${C.jade}, ${C.jade2})`}}>
				<div style={{fontSize: 23, color: '#ffffffcc'}}>{t('Выручка за день')}</div>
				<div style={{fontFamily: C.display, fontWeight: 800, fontSize: 68, letterSpacing: -2}}>{fmt(rev)} с.</div>
				<div style={{fontSize: 23, color: C.mint, fontWeight: 700, opacity: prog(f, 110, 125)}}>{t('▲ 18% к прошлой неделе')}</div>
			</div>
			<div style={{margin: '0 22px', borderRadius: 28, padding: '20px 22px', background: C.ink3}}>
				<div style={{fontSize: 23, color: '#ffffff99', marginBottom: 14}}>{t('Продажи за неделю')}</div>
				<div style={{display: 'flex', alignItems: 'flex-end', gap: 16, height: 200}}>
					{bars.map((b, i) => {
						const p = prog(f, 40 + i * 8, 70 + i * 8);
						return (
							<div key={i} style={{flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8}}>
								<div style={{width: '100%', height: b * 1.8 * p, borderRadius: 10, background: i === 6 ? C.mint : '#ffffff33'}} />
								<div style={{fontSize: 19, color: '#ffffff88'}}>{days[i]}</div>
							</div>
						);
					})}
				</div>
			</div>
			<div style={{display: 'flex', gap: 12, margin: '16px 22px'}}>
				{[
					[t('Чеков'), fmt(interpolate(f, [20, 120], [0, 312], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}))],
					[t('Средний чек'), `${fmt(interpolate(f, [20, 120], [0, 156], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'}))} с.`],
				].map(([k, v]) => (
					<div key={k} style={{flex: 1, background: C.ink3, borderRadius: 22, padding: '16px 20px'}}>
						<div style={{fontSize: 21, color: '#ffffff88'}}>{k}</div>
						<div style={{fontFamily: C.display, fontWeight: 700, fontSize: 38}}>{v}</div>
					</div>
				))}
			</div>
			<div style={{margin: '0 22px', borderRadius: 28, padding: '18px 22px', background: C.ink3}}>
				<div style={{fontSize: 23, color: '#ffffff99'}}>{t('Новые клиенты')}</div>
				<svg width={540} height={180}>
					<path d={lineD} stroke={C.mint} strokeWidth={6} fill="none" strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${lp} 1`} />
				</svg>
			</div>
			<Toast at={200} icon="📈" title={t('Рекорд продаж за неделю')} text={t('Филиал на Рудаки · +26%')} />
		</div>
	);
};

export const SCREENS = {shop: ShopScreen, bot: BotScreen, crm: CrmScreen, stock: StockScreen, cargo: CargoScreen, dash: DashScreen};
export type ScreenKey = keyof typeof SCREENS;
