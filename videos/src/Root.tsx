import React from 'react';
import {Composition} from 'remotion';
import {DEFAULT_TIMING, FPS, ServiceProps, ServiceVideo, Timing, totalFrames} from './kit';
import durations from '../voice/durations.json';
import {Pendulum, PENDULUM_FRAMES} from './Pendulum';

type Text = Pick<ServiceProps, 'tag' | 'hook' | 'title' | 'benefits' | 'cta' | 'screen'>;
type VoiceLen = {hook: number; main: number; cta: number};

export const videos: (Text & {id: string})[] = [
	{
		id: 'Sites',
		tag: 'Сайты',
		hook: ['Магазин,', 'который', 'не закрывается', 'на ночь'],
		title: 'Каталог, корзина и оплата — у клиента в телефоне',
		benefits: ['Каталог и корзина за пару дней', 'Оплата онлайн и заказы в админке', 'Быстро открывается на телефоне'],
		cta: 'Сделаем сайт, который продаёт',
		screen: 'shop',
	},
	{
		id: 'Bots',
		tag: 'Telegram-боты',
		hook: ['Ответ', 'клиенту', 'за секунду,', 'даже в 3 ночи'],
		title: 'Бот принимает заказы и записывает клиентов сам',
		benefits: ['Запись и заказы круглосуточно', 'Напоминания и рассылки', 'Каждая заявка — вам в Telegram'],
		cta: 'Запустим бота для вашего бизнеса',
		screen: 'bot',
	},
	{
		id: 'CRM',
		tag: 'CRM',
		hook: ['Ни одна', 'заявка', 'больше', 'не потеряется'],
		title: 'Instagram, сайт, звонки — все клиенты на одной доске',
		benefits: ['Заявки из всех каналов вместе', 'Счета и документы уходят сами', 'Видно, кто и что делает'],
		cta: 'Наведём порядок в продажах',
		screen: 'crm',
	},
	{
		id: 'Warehouse',
		tag: 'Склад и учёт',
		hook: ['Склад,', 'который', 'считает', 'сам'],
		title: 'Остатки, партии и сроки годности без таблиц',
		benefits: ['Приход и расход в реальном времени', 'Предупреждает о сроках годности', 'Долги и сверка с партнёрами'],
		cta: 'Посчитаем каждую коробку',
		screen: 'stock',
	},
	{
		id: 'Cargo',
		tag: 'Карго',
		hook: ['Клиент', 'сам видит,', 'где его', 'посылка'],
		title: 'От склада в Китае до выдачи в Душанбе',
		benefits: ['Трекинг и статусы для клиентов', 'Вес и стоимость считаются сами', 'Меньше звонков «где мой груз?»'],
		cta: 'Автоматизируем ваше карго',
		screen: 'cargo',
	},
	{
		id: 'Apps',
		tag: 'Приложения',
		hook: ['Весь', 'бизнес', 'в одном', 'телефоне'],
		title: 'Выручка, продажи и клиенты — в кармане владельца',
		benefits: ['Мобильное приложение под ваш бизнес', 'Отчёты собираются сами', 'Все филиалы на одном экране'],
		cta: 'Сделаем приложение для вашего бизнеса',
		screen: 'dash',
	},
];

/** Tajik on-screen texts. */
const tj: Record<string, Omit<Text, 'screen'>> = {
	Sites: {
		tag: 'Сайтҳо',
		hook: ['Мағозае,', 'ки шабона', 'ҳам', 'кор мекунад'],
		title: 'Каталог, сабад ва пардохт — дар телефони мизоҷ',
		benefits: ['Каталог ва сабад дар чанд рӯз', 'Пардохти онлайн, фармоишҳо дар як ҷо', 'Дар телефон зуд кушода мешавад'],
		cta: 'Сайте месозем, ки мефурӯшад',
	},
	Bots: {
		tag: 'Телеграм-ботҳо',
		hook: ['Ҷавоб', 'ба мизоҷ', 'дар як сония,', 'ҳатто нисфи шаб'],
		title: 'Бот фармоиш мегирад ва мизоҷонро худаш сабт мекунад',
		benefits: ['Сабт ва фармоиш шабонарӯзӣ', 'Хотиррасонӣ ва паёмҳо', 'Ҳар дархост — ба Telegram-и шумо'],
		cta: 'Боти шуморо месозем',
	},
	CRM: {
		tag: 'CRM',
		hook: ['Ягон', 'дархост', 'дигар', 'гум намешавад'],
		title: 'Instagram, сайт, зангҳо — ҳамаи мизоҷон дар як ҷо',
		benefits: ['Дархостҳо аз ҳамаи каналҳо якҷо', 'Ҳисобнома ва ҳуҷҷатҳо худкор', 'Кӣ чӣ кор мекунад — намоён'],
		cta: 'Фурӯшро ба тартиб меорем',
	},
	Warehouse: {
		tag: 'Анбор ва ҳисоб',
		hook: ['Анборе,', 'ки худаш', 'ҳисоб', 'мекунад'],
		title: 'Бақия, партияҳо ва мӯҳлати истифода бе ҷадвал',
		benefits: ['Воридот ва хароҷот дар вақти воқеӣ', 'Аз мӯҳлат пешакӣ огоҳ мекунад', 'Қарзҳо ва муқоиса бо шарикон'],
		cta: 'Ҳар қуттиро ҳисоб мекунем',
	},
	Cargo: {
		tag: 'Карго',
		hook: ['Мизоҷ', 'худаш мебинад,', 'бори ӯ', 'дар куҷост'],
		title: 'Аз анбор дар Чин то супоридан дар Душанбе',
		benefits: ['Пайгирӣ ва ҳолат барои мизоҷон', 'Вазн ва нарх худкор ҳисоб мешавад', 'Зангҳои «борам куҷост?» камтар'],
		cta: 'Каргои шуморо автоматӣ мекунем',
	},
	Apps: {
		tag: 'Барномаҳо',
		hook: ['Тамоми', 'тиҷорат', 'дар як', 'телефон'],
		title: 'Даромад, фурӯш ва мизоҷон — дар кисаи соҳибкор',
		benefits: ['Барномаи мобилӣ барои тиҷорати шумо', 'Ҳисобот худаш ҷамъ мешавад', 'Ҳамаи филиалҳо дар як экран'],
		cta: 'Барномаи шуморо месозем',
	},
};

/** Stretch sections so each voice line fits (durations are seconds, from voice/durations.json). */
const timingFor = (v?: VoiceLen): Timing => {
	if (!v) return DEFAULT_TIMING;
	return {
		hook: Math.max(DEFAULT_TIMING.hook, Math.ceil(8 + v.hook * FPS + 14)),
		main: Math.max(DEFAULT_TIMING.main, Math.ceil(v.main * FPS + 28)),
		cta: Math.max(DEFAULT_TIMING.cta, Math.ceil(10 + v.cta * FPS + 30)),
	};
};

export const RemotionRoot: React.FC = () => (
	<>
		<Composition id="Pendulum" component={Pendulum} durationInFrames={PENDULUM_FRAMES} fps={FPS} width={1080} height={1920}
			defaultProps={{question: ['ТИҶОРАТ', 'ДОРЕД?'], questionSub: ['Дар ҷустуҷӯи', 'сайт · бот · CRM · карго?'], brandSub: ['Студияи рақамӣ', 'барои тиҷорати шумо']}} />
		<Composition id="PendulumLozim" component={Pendulum} durationInFrames={PENDULUM_FRAMES} fps={FPS} width={1080} height={1920}
			defaultProps={{
				question: [], questionSub: [], brandSub: ['Ҳамаашро', 'мо месозем'],
				slides: [
					{q: ['САЙТ', 'ЛОЗИМ?'], sub: ['Мағоза · каталог', 'пардохти онлайн']},
					{q: ['БОТ', 'ЛОЗИМ?'], sub: ['Фармоиш · сабт', 'хабар дар Telegram']},
					{q: ['CRM', 'ЛОЗИМ?'], sub: ['Ҳамаи мизоҷон', 'дар як ҷо']},
					{q: ['КАРГО', 'ЛОЗИМ?'], sub: ['Пайгирии бор', 'вазн · нарх']},
					{q: ['БАРНОМА', 'ЛОЗИМ?'], sub: ['Даромад ва ҳисобот', 'дар телефон']},
				],
			}} />
		{videos.map(({id, ...props}) => (
			<Composition key={id} id={id} component={ServiceVideo} durationInFrames={totalFrames(DEFAULT_TIMING)} fps={FPS} width={1080} height={1920}
				defaultProps={{...props, lang: 'ru' as const, timing: DEFAULT_TIMING, voice: null, music: true}} />
		))}
		{videos.map(({id, screen}) => {
			const v = (durations as Record<string, VoiceLen>)[id];
			const timing = timingFor(v);
			return (
				<Composition key={id + '-TJ'} id={id + '-TJ'} component={ServiceVideo} durationInFrames={totalFrames(timing)} fps={FPS} width={1080} height={1920}
					defaultProps={{...tj[id], screen, lang: 'tj' as const, timing, voice: v ? id : null, music: true}} />
			);
		})}
	</>
);
