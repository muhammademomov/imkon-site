import React from 'react';
import {AbsoluteFill, Audio, interpolate, staticFile, useCurrentFrame, useVideoConfig} from 'remotion';
import {C} from './kit';

/*
 * Pendulum reveal: the string splits the screen. Left of it shows the question,
 * right of it shows the brand. One swing period is PERIOD frames, so the clip loops.
 */
export const PERIOD = 72;
export const PENDULUM_FRAMES = PERIOD * 5;

const W = 1080;
const H = 1920;
const PIVOT = {x: W / 2, y: -700};
const LEN = 1720;
const AMP = (21 * Math.PI) / 180;
const BOB = 210;

export type PendulumProps = {
	question: string[];
	questionSub: string[];
	brandSub: string[];
	/** Optional: a new question on every swing. It changes while the brand fills the screen. */
	slides?: {q: string[]; sub: string[]}[];
};

const angleAt = (f: number) => AMP * Math.cos((2 * Math.PI * f) / PERIOD);

const Rings: React.FC = () => {
	const f = useCurrentFrame();
	const breathe = 1 + Math.sin((2 * Math.PI * f) / (PERIOD * 2.5)) * 0.015;
	const rings = [1500, 1150, 820, 560];
	return (
		<AbsoluteFill style={{background: '#F4F6F3'}}>
			{rings.map((d, i) => (
				<div
					key={d}
					style={{
						position: 'absolute',
						left: W / 2 - (d * breathe) / 2,
						top: 960 - (d * breathe) / 2,
						width: d * breathe,
						height: d * breathe,
						borderRadius: '50%',
						background: i % 2 === 0 ? '#E9EEE9' : '#F4F6F3',
					}}
				/>
			))}
		</AbsoluteFill>
	);
};

const Mark: React.FC<{size: number; radius: number}> = ({size, radius}) => (
	<div
		style={{
			width: size,
			height: size,
			borderRadius: radius,
			background: `linear-gradient(145deg, ${C.jade2}, ${C.jade})`,
			display: 'flex',
			alignItems: 'baseline',
			justifyContent: 'center',
			paddingTop: size * 0.18,
			fontFamily: C.display,
			fontWeight: 800,
			color: C.white,
			fontSize: size * 0.56,
			letterSpacing: -size * 0.02,
			lineHeight: 1,
		}}
	>
		4<span style={{fontSize: size * 0.3, color: C.mint, marginLeft: size * 0.02}}>em</span>
	</div>
);

const Header: React.FC = () => (
	<div style={{position: 'absolute', top: 200, left: 0, right: 0, display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 24}}>
		<div style={{padding: 8, borderRadius: 24, background: '#ffffff99'}}>
			<Mark size={84} radius={20} />
		</div>
		<div style={{fontFamily: C.display, fontWeight: 700, fontSize: 64, letterSpacing: -1.5, color: C.ink}}>
			Four<span style={{color: C.jade}}>EM</span>
		</div>
	</div>
);

const sub: React.CSSProperties = {
	position: 'absolute',
	left: 0,
	right: 0,
	top: 1590,
	textAlign: 'center',
	fontFamily: C.body,
	fontWeight: 600,
	fontSize: 44,
	lineHeight: 1.45,
	letterSpacing: 5,
	textTransform: 'uppercase',
};

const bigShadow = '0 18px 30px rgba(11,16,15,.18)';

const QuestionLayer: React.FC<{lines: string[]; subLines: string[]}> = ({lines, subLines}) => (
	<AbsoluteFill>
		<div style={{position: 'absolute', left: 0, right: 0, top: 960, transform: 'translateY(-50%)', textAlign: 'center', fontFamily: C.display, fontWeight: 800, fontSize: 150, lineHeight: 1.02, letterSpacing: -3, color: C.ink, textShadow: bigShadow}}>
			{lines.map((l) => (
				<div key={l}>{l}</div>
			))}
		</div>
		<div style={{...sub, color: C.ink}}>
			{subLines.map((l) => (
				<div key={l}>{l}</div>
			))}
		</div>
	</AbsoluteFill>
);

const BrandLayer: React.FC<{subLines: string[]}> = ({subLines}) => (
	<AbsoluteFill>
		<div style={{position: 'absolute', left: 0, right: 0, top: 960, transform: 'translateY(-50%)', textAlign: 'center', fontFamily: C.display, fontWeight: 800, fontSize: 200, letterSpacing: -6, color: C.jade, textShadow: bigShadow}}>
			Four<span style={{color: C.gold}}>EM</span>
		</div>
		<div style={{...sub, color: C.jade}}>
			{subLines.map((l) => (
				<div key={l}>{l}</div>
			))}
		</div>
	</AbsoluteFill>
);

export const Pendulum: React.FC<PendulumProps> = ({question, questionSub, brandSub, slides}) => {
	const f = useCurrentFrame();
	// Swap at the left end of each swing (f = 36, 108, ...), when the question is hidden.
	const slide = slides?.length ? slides[Math.floor((f + PERIOD / 2) / PERIOD) % slides.length] : {q: question, sub: questionSub};
	const {durationInFrames} = useVideoConfig();
	const a = angleAt(f);
	const sin = Math.sin(a);
	const cos = Math.cos(a);
	const bob = {x: PIVOT.x + LEN * sin, y: PIVOT.y + LEN * cos};
	// Where the (extended) string crosses the top and bottom edges.
	const xAt = (y: number) => PIVOT.x + (y - PIVOT.y) * Math.tan(a);
	const x0 = xAt(0);
	const x1 = xAt(H);
	const leftClip = `polygon(0 0, ${x0}px 0, ${x1}px ${H}px, 0 ${H}px)`;
	const rightClip = `polygon(${x0}px 0, ${W}px 0, ${W}px ${H}px, ${x1}px ${H}px)`;
	const deg = (-a * 180) / Math.PI;
	const ringR = LEN - BOB / 2 - 30;
	const ringX = PIVOT.x + ringR * sin;
	const ringY = PIVOT.y + ringR * cos;
	const music = (fr: number) => 0.3 * interpolate(fr, [0, 10, durationInFrames - 30, durationInFrames], [0, 1, 1, 0], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});

	return (
		<AbsoluteFill>
			<Rings />
			<Header />
			<AbsoluteFill style={{clipPath: leftClip}}>
				<QuestionLayer lines={slide.q} subLines={slide.sub} />
			</AbsoluteFill>
			<AbsoluteFill style={{clipPath: rightClip}}>
				<BrandLayer subLines={brandSub} />
			</AbsoluteFill>
			<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
				<line x1={PIVOT.x + 22} y1={PIVOT.y} x2={ringX + 22} y2={ringY} stroke="#0B100F" strokeOpacity={0.12} strokeWidth={6} />
				<line x1={PIVOT.x} y1={PIVOT.y} x2={ringX} y2={ringY} stroke={C.ink} strokeWidth={4} />
				<circle cx={ringX + 13 * sin} cy={ringY + 13 * cos} r={13} fill="none" stroke={C.ink} strokeWidth={4} />
			</svg>
			<div
				style={{
					position: 'absolute',
					left: bob.x - BOB / 2,
					top: bob.y - BOB / 2,
					width: BOB,
					height: BOB,
					transform: `rotate(${deg}deg)`,
					transformOrigin: '50% 50%',
					filter: 'drop-shadow(18px 30px 26px rgba(11,16,15,.28))',
				}}
			>
				<Mark size={BOB} radius={48} />
			</div>
			<Audio src={staticFile('pendulum-sfx.wav')} volume={0.9} />
			<Audio src={staticFile('music.wav')} volume={music} />
		</AbsoluteFill>
	);
};
