import React from 'react';
import {AbsoluteFill, Audio, continueRender, delayRender, Easing, interpolate, Sequence, spring, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {FONT_FACES} from './fonts';
import {SCREENS, ScreenKey} from './screens';
import {Lang, LangContext, useT} from './i18n';

// Fonts are bundled in public/fonts so rendering needs no network.
const fontHandle = delayRender('fonts');
Promise.all(
	FONT_FACES.map(([family, weight, file, range]) => {
		const face = new FontFace(family, `url(${staticFile('fonts/' + file)}) format('woff2')`, {weight, unicodeRange: range});
		document.fonts.add(face);
		return face.load();
	}),
).then(() => continueRender(fontHandle));

const display = '"Geologica", "Helvetica Neue", Arial, sans-serif';
const body = '"Onest", system-ui, sans-serif';

export const C = {
	paper: '#F3F5F2',
	paper2: '#E8ECE7',
	ink: '#0B100F',
	ink2: '#131A18',
	ink3: '#1B2421',
	mute: '#5B6560',
	line: '#D8DDD7',
	jade: '#0B7553',
	jade2: '#0E8D63',
	mint: '#86DDB9',
	gold: '#D2A85C',
	red: '#D2553F',
	white: '#FFFFFF',
	display,
	body,
};

export const FPS = 30;
export const DURATION = 450;

/** Section lengths in frames. Defaults give 15 s; voiced videos stretch to fit the speech. */
export type Timing = {hook: number; main: number; cta: number};
export const DEFAULT_TIMING: Timing = {hook: 90, main: 270, cta: 90};
export const totalFrames = (t: Timing) => t.hook + t.main + t.cta;

const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const ease = Easing.bezier(0.2, 0.75, 0.15, 1);

/** 0→1 between frames a and b, eased. */
export const prog = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], {...clamp, easing: ease});

export const useSpring = (delay: number, damping = 14) => {
	const frame = useCurrentFrame();
	const {fps} = useVideoConfig();
	return spring({frame: frame - delay, fps, config: {damping, mass: 0.8}});
};

/** Soft jade aurora on porcelain paper, slowly drifting. */
const Aurora: React.FC<{dark?: boolean}> = ({dark}) => {
	const f = useCurrentFrame();
	const x1 = 30 + Math.sin(f / 70) * 12;
	const y1 = 20 + Math.cos(f / 90) * 8;
	const x2 = 75 + Math.cos(f / 80) * 10;
	const y2 = 80 + Math.sin(f / 60) * 8;
	return (
		<AbsoluteFill
			style={{
				background: dark
					? `radial-gradient(60% 40% at ${x1}% ${y1}%, ${C.jade}55, transparent 70%), radial-gradient(50% 35% at ${x2}% ${y2}%, ${C.mint}22, transparent 70%), ${C.ink}`
					: `radial-gradient(60% 40% at ${x1}% ${y1}%, ${C.mint}66, transparent 70%), radial-gradient(55% 38% at ${x2}% ${y2}%, ${C.jade}33, transparent 70%), ${C.paper}`,
			}}
		/>
	);
};

const Brand: React.FC<{dark?: boolean; tag: string}> = ({dark, tag}) => (
	<div style={{position: 'absolute', top: 92, left: 80, right: 80, display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontFamily: C.body, fontSize: 30, fontWeight: 600, color: dark ? C.paper : C.ink}}>
		<div style={{fontFamily: C.display, fontWeight: 800, fontSize: 40, letterSpacing: -1}}>
			Four<span style={{color: dark ? C.mint : C.jade}}>EM</span>
		</div>
		<div style={{padding: '10px 22px', borderRadius: 999, border: `2px solid ${dark ? '#ffffff33' : C.line}`, color: dark ? C.mint : C.jade}}>{tag}</div>
	</div>
);

/** Opening hook: big lines revealed word by word. */
const Hook: React.FC<{lines: string[]; tag: string; len: number}> = ({lines, tag, len}) => {
	const f = useCurrentFrame();
	const out = prog(f, len - 14, len + 4);
	let i = 0;
	return (
		<AbsoluteFill style={{opacity: 1 - out, transform: `translateY(${-out * 80}px)`}}>
			<Aurora />
			<Brand tag={tag} />
			<div style={{position: 'absolute', left: 80, right: 80, top: 0, bottom: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center'}}>
				{lines.map((line, li) => (
					<div key={li} style={{display: 'flex', flexWrap: 'wrap', columnGap: 26}}>
						{line.split(' ').map((w, wi) => {
							const d = 6 + i++ * 4;
							const p = prog(f, d, d + 16);
							const accent = li === lines.length - 1;
							return (
								<span key={wi} style={{overflow: 'hidden', display: 'inline-block', paddingBottom: 8}}>
									<span style={{display: 'inline-block', transform: `translateY(${(1 - p) * 110}%)`, fontFamily: C.display, fontWeight: 800, fontSize: 124, lineHeight: 1.02, letterSpacing: -4, color: accent ? C.jade : C.ink}}>
										{w}
									</span>
								</span>
							);
						})}
					</div>
				))}
				<div style={{marginTop: 50, height: 8, width: 220 * prog(f, 30, 60), background: C.jade, borderRadius: 4}} />
			</div>
		</AbsoluteFill>
	);
};

/** Phone frame. */
export const Phone: React.FC<{children: React.ReactNode; w?: number; h?: number}> = ({children, w = 660, h = 1180}) => (
	<div style={{width: w, height: h, borderRadius: 78, background: C.ink, padding: 18, boxShadow: '0 60px 120px -30px rgba(11,16,15,.45), 0 0 0 2px #ffffff10 inset'}}>
		<div style={{position: 'relative', width: '100%', height: '100%', borderRadius: 62, overflow: 'hidden', background: C.white, fontFamily: C.body, color: C.ink}}>
			<div style={{position: 'absolute', top: 16, left: '50%', marginLeft: -70, width: 140, height: 38, borderRadius: 20, background: C.ink, zIndex: 20}} />
			{children}
		</div>
	</div>
);

const Benefits: React.FC<{items: string[]}> = ({items}) => {
	const f = useCurrentFrame();
	return (
		<div style={{position: 'absolute', left: 70, right: 70, bottom: 76, display: 'flex', flexDirection: 'column', gap: 18}}>
			{items.map((t, i) => {
				const d = 70 + i * 50;
				const p = prog(f, d, d + 18);
				return (
					<div key={i} style={{opacity: p, transform: `translateX(${(1 - p) * -60}px)`, display: 'flex', alignItems: 'center', gap: 22, background: C.white, borderRadius: 28, padding: '22px 30px', boxShadow: '0 20px 40px -24px rgba(11,16,15,.35)', fontFamily: C.body, fontWeight: 600, fontSize: 38, color: C.ink}}>
						<div style={{width: 50, height: 50, borderRadius: 25, background: C.jade, color: C.white, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 30, flexShrink: 0}}>✓</div>
						{t}
					</div>
				);
			})}
		</div>
	);
};

/** Main part: headline, phone with the live screen, benefits. */
const Main: React.FC<{title: string; tag: string; benefits: string[]; Screen: React.FC; len: number}> = ({title, tag, benefits, Screen, len}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const enter = spring({frame: f, fps, config: {damping: 16, mass: 0.9}});
	const out = prog(f, len - 4, len + 12);
	const t = prog(f, 4, 22);
	return (
		<AbsoluteFill style={{opacity: 1 - out}}>
			<Aurora />
			<Brand tag={tag} />
			<div style={{position: 'absolute', top: 190, left: 80, right: 80, opacity: t, transform: `translateY(${(1 - t) * 30}px)`, fontFamily: C.display, fontWeight: 700, fontSize: 60, lineHeight: 1.08, letterSpacing: -1.5, color: C.ink}}>{title}</div>
			<div style={{position: 'absolute', top: 360, left: 0, right: 0, display: 'flex', justifyContent: 'center', transform: `translateY(${(1 - enter) * 900}px) scale(${0.9 + enter * 0.1})`}}>
				<Phone w={620} h={1040}>
					<Screen />
				</Phone>
			</div>
			<Benefits items={benefits} />
		</AbsoluteFill>
	);
};

const Cta: React.FC<{line: string}> = ({line}) => {
	const f = useCurrentFrame();
	const t = useT();
	const a = prog(f, 0, 18);
	const b = prog(f, 14, 32);
	const c = prog(f, 26, 44);
	const pulse = 1 + Math.sin(Math.max(0, f - 44) / 6) * 0.025;
	return (
		<AbsoluteFill style={{opacity: a}}>
			<Aurora dark />
			<div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', alignItems: 'center', textAlign: 'center', padding: '0 80px'}}>
				<div style={{fontFamily: C.display, fontWeight: 800, fontSize: 170, letterSpacing: -6, color: C.paper, transform: `scale(${0.85 + a * 0.15})`}}>
					Four<span style={{color: C.mint}}>EM</span>
				</div>
				<div style={{marginTop: 30, opacity: b, transform: `translateY(${(1 - b) * 30}px)`, fontFamily: C.display, fontWeight: 600, fontSize: 64, lineHeight: 1.15, color: C.paper}}>{line}</div>
				<div style={{marginTop: 80, opacity: c, transform: `scale(${pulse})`, padding: '34px 60px', borderRadius: 999, background: C.mint, color: C.ink, fontFamily: C.body, fontWeight: 700, fontSize: 52, display: 'flex', alignItems: 'center', gap: 22}}>
					<svg width="54" height="54" viewBox="0 0 24 24"><path fill={C.ink} d="M21.9 4.3 18.7 19.4c-.2 1-.9 1.3-1.7.8l-4.8-3.6-2.3 2.2c-.3.3-.5.5-1 .5l.3-4.9 9-8.1c.4-.3-.1-.5-.6-.2L6.5 13.1 1.8 11.6c-1-.3-1-1 .2-1.5L20.5 3c.9-.3 1.6.2 1.4 1.3Z" /></svg>
					@FourEM_bot
				</div>
				<div style={{marginTop: 40, opacity: c, fontFamily: C.body, fontSize: 36, color: '#ffffffaa'}}>{t('Напишите — оценим задачу за сутки')}</div>
			</div>
		</AbsoluteFill>
	);
};

export type ServiceProps = {
	tag: string;
	hook: string[];
	title: string;
	benefits: string[];
	cta: string;
	screen: ScreenKey;
	lang: Lang;
	timing: Timing;
	/** Folder in public/voice with hook.wav, main.wav, cta.wav, or null for no voice. */
	voice: string | null;
	music: boolean;
};

const VOICE_DELAY = 8;

export const ServiceVideo: React.FC<ServiceProps> = ({tag, hook, title, benefits, cta, screen, lang, timing, voice, music}) => {
	const {durationInFrames} = useVideoConfig();
	const mainFrom = timing.hook - 6;
	const ctaFrom = timing.hook + timing.main;
	// Music sits under the voice and fades out at the end.
	const musicVolume = (f: number) => {
		const base = voice ? 0.22 : 0.55;
		const fadeIn = interpolate(f, [0, 12], [0, 1], clamp);
		const fadeOut = interpolate(f, [durationInFrames - 40, durationInFrames - 2], [1, 0], clamp);
		return base * fadeIn * fadeOut;
	};
	return (
		<LangContext.Provider value={lang}>
			<AbsoluteFill style={{background: C.paper}}>
				<Sequence durationInFrames={timing.hook + 6}>
					<Hook lines={hook} tag={tag} len={timing.hook} />
				</Sequence>
				<Sequence from={mainFrom} durationInFrames={ctaFrom - mainFrom + 14}>
					<Main title={title} tag={tag} benefits={benefits} Screen={SCREENS[screen]} len={ctaFrom - mainFrom} />
				</Sequence>
				<Sequence from={ctaFrom}>
					<Cta line={cta} />
				</Sequence>
				{music ? <Audio src={staticFile('music.wav')} volume={musicVolume} /> : null}
				{voice ? (
					<>
						<Sequence from={VOICE_DELAY}>
							<Audio src={staticFile(`voice/${voice}/hook.wav`)} />
						</Sequence>
						<Sequence from={mainFrom + 16}>
							<Audio src={staticFile(`voice/${voice}/main.wav`)} />
						</Sequence>
						<Sequence from={ctaFrom + 10}>
							<Audio src={staticFile(`voice/${voice}/cta.wav`)} />
						</Sequence>
					</>
				) : null}
			</AbsoluteFill>
		</LangContext.Provider>
	);
};

/* ---------- small UI helpers used inside screens ---------- */

export const AppBar: React.FC<{title: string; sub?: string; dark?: boolean}> = ({title, sub, dark}) => (
	<div style={{padding: '78px 34px 22px', background: dark ? C.ink2 : C.white, color: dark ? C.paper : C.ink, borderBottom: `1px solid ${dark ? '#ffffff14' : C.line}`}}>
		<div style={{fontFamily: C.display, fontWeight: 700, fontSize: 38}}>{title}</div>
		{sub ? <div style={{fontSize: 24, color: dark ? '#ffffff88' : C.mute, marginTop: 4}}>{sub}</div> : null}
	</div>
);

/** Toast that drops in from the top of the screen at frame `at`. */
export const Toast: React.FC<{at: number; icon: string; title: string; text: string}> = ({at, icon, title, text}) => {
	const f = useCurrentFrame();
	const {fps} = useVideoConfig();
	const s = spring({frame: f - at, fps, config: {damping: 13}});
	return (
		<div style={{position: 'absolute', left: 20, right: 20, top: 66, zIndex: 30, transform: `translateY(${(s - 1) * 220}px)`, opacity: s, background: 'rgba(19,26,24,.94)', color: C.white, borderRadius: 30, padding: '20px 24px', display: 'flex', gap: 18, alignItems: 'center', boxShadow: '0 20px 40px -10px rgba(0,0,0,.4)'}}>
			<div style={{width: 64, height: 64, borderRadius: 18, background: C.jade, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 34, flexShrink: 0}}>{icon}</div>
			<div>
				<div style={{fontWeight: 700, fontSize: 26}}>{title}</div>
				<div style={{fontSize: 23, color: '#ffffffbb'}}>{text}</div>
			</div>
		</div>
	);
};

export const fmt = (n: number) => Math.round(n).toLocaleString('ru-RU').replace(/ /g, ' ');
