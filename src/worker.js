// FourEM site worker:
//   - serves public/
//   - /api/lead      — contact form → Telegram message to the owner(s)
//   - /api/tg        — Telegram webhook: client messages to the bot are passed to the owner,
//                      the owner's replies go back to the client
//   - /api/tg/setup  — points the bot's webhook at this site (open once after adding secrets)
//
// Secrets (Cloudflare → Workers & Pages → this worker → Settings → Variables and Secrets):
//   BOT_TOKEN — token from @BotFather
//   CHAT_ID   — owner chat id(s), comma-separated

const MAX = { name: 100, contact: 100, need: 300, msg: 2000 };

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const clean = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const owners = (env) => String(env.CHAT_ID || '').split(',').map((s) => s.trim()).filter(Boolean);

async function tg(env, method, payload) {
  try {
    const r = await fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/${method}`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    });
    return await r.json();
  } catch {
    return { ok: false };
  }
}

// Webhook secret derived from the bot token, so no extra secret is needed.
async function hookSecret(env) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('fourem-hook:' + env.BOT_TOKEN));
  return [...new Uint8Array(buf)].slice(0, 24).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/* ---------- contact form ---------- */

async function lead(request, env) {
  if (request.method !== 'POST') return json({ ok: false, error: 'method' }, 405);
  if (!env.BOT_TOKEN || !env.CHAT_ID) return json({ ok: false, error: 'not_configured' }, 503);

  let data;
  try { data = await request.json(); } catch { return json({ ok: false, error: 'bad_json' }, 400); }

  // Honeypot: real visitors never fill this hidden field.
  if (clean(data.website, 10)) return json({ ok: true });

  const name = clean(data.name, MAX.name);
  const contact = clean(data.contact, MAX.contact);
  const need = clean(data.need, MAX.need);
  const msg = clean(data.msg, MAX.msg);
  const lang = clean(data.lang, 5);
  if (!contact) return json({ ok: false, error: 'contact' }, 400);

  const text = [
    '<b>Новая заявка с сайта FourEM</b>',
    name && `👤 <b>Имя:</b> ${esc(name)}`,
    `📞 <b>Контакт:</b> ${esc(contact)}`,
    need && `🧩 <b>Нужно:</b> ${esc(need)}`,
    msg && `💬 <b>О задаче:</b>\n${esc(msg)}`,
    lang && `🌐 Язык: ${esc(lang)}`,
  ].filter(Boolean).join('\n');

  const results = await Promise.all(owners(env).map((chat_id) =>
    tg(env, 'sendMessage', { chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true })));

  return results.some((r) => r.ok) ? json({ ok: true }) : json({ ok: false, error: 'telegram' }, 502);
}

/* ---------- bot: client ⇄ owner relay ---------- */

const HELLO = {
  ru: 'Здравствуйте! Это FourEM: сайты, Telegram-боты, автоматизация и приложения.\nНапишите, что вам нужно, и мы ответим здесь.',
  tg: 'Ассалому алайкум! Ин FourEM: сомонаҳо, ботҳои Telegram, автоматикунонӣ ва барномаҳо.\nНависед, ки ба шумо чӣ лозим аст, мо дар ҳамин ҷо ҷавоб медиҳем.',
  en: 'Hello! This is FourEM: websites, Telegram bots, automation and apps.\nTell us what you need and we will reply here.',
};
const hello = (code) => HELLO[code === 'tg' ? 'tg' : code === 'en' ? 'en' : 'ru'];

const OWNER_HELP =
  'Это бот FourEM. Сюда приходят заявки с сайта и сообщения клиентов.\n' +
  'Чтобы ответить клиенту, ответьте (Reply) на его сообщение: ответ уйдёт ему от имени бота.';

// Tag that links an owner-side message back to the client.
const tagFor = (id) => `#id${id}`;
const idFrom = (m) => {
  const s = (m && (m.text || m.caption)) || '';
  const x = s.match(/#id(\d+)/);
  return x ? x[1] : null;
};

function who(from) {
  const name = [from.first_name, from.last_name].filter(Boolean).join(' ') || 'Клиент';
  return `👤 ${esc(name)}${from.username ? ' (@' + esc(from.username) + ')' : ''} · ${tagFor(from.id)}`;
}

async function fromClient(env, m) {
  if (m.text && m.text.startsWith('/start')) {
    await tg(env, 'sendMessage', { chat_id: m.chat.id, text: hello(m.from.language_code) });
    const ids = owners(env);
    await Promise.all(ids.map((chat_id) =>
      tg(env, 'sendMessage', { chat_id, text: `🆕 Новый клиент открыл бота\n${who(m.from)}`, parse_mode: 'HTML' })));
    return;
  }

  const head = who(m.from);
  await Promise.all(owners(env).map(async (chat_id) => {
    if (m.text) {
      return tg(env, 'sendMessage', { chat_id, text: `${head}\n\n${esc(m.text)}`, parse_mode: 'HTML', disable_web_page_preview: true });
    }
    // Media with a caption keeps the tag in the caption, so replying to it works.
    const captionable = m.photo || m.video || m.document || m.audio || m.voice || m.animation;
    if (captionable) {
      const cap = `${head}${m.caption ? '\n\n' + esc(m.caption) : ''}`;
      const r = await tg(env, 'copyMessage', { chat_id, from_chat_id: m.chat.id, message_id: m.message_id, caption: cap, parse_mode: 'HTML' });
      if (r.ok) return r;
    }
    // Stickers, contacts, locations…: header first (reply to it), then the item.
    await tg(env, 'sendMessage', { chat_id, text: `${head}\n<i>(ответьте на это сообщение)</i>`, parse_mode: 'HTML' });
    return tg(env, 'copyMessage', { chat_id, from_chat_id: m.chat.id, message_id: m.message_id });
  }));
}

async function fromOwner(env, m) {
  const target = idFrom(m.reply_to_message);
  if (!target) {
    await tg(env, 'sendMessage', { chat_id: m.chat.id, text: OWNER_HELP });
    return;
  }
  const r = await tg(env, 'copyMessage', { chat_id: target, from_chat_id: m.chat.id, message_id: m.message_id });
  await tg(env, 'setMessageReaction', {
    chat_id: m.chat.id,
    message_id: m.message_id,
    reaction: [{ type: 'emoji', emoji: r.ok ? '👍' : '👎' }],
  });
  if (!r.ok) {
    await tg(env, 'sendMessage', { chat_id: m.chat.id, text: 'Не удалось отправить: клиент, возможно, заблокировал бота.' });
  }
}

async function webhook(request, env) {
  if (request.method !== 'POST') return json({ ok: false }, 405);
  if (!env.BOT_TOKEN || !env.CHAT_ID) return json({ ok: false, error: 'not_configured' }, 503);
  if (request.headers.get('x-telegram-bot-api-secret-token') !== (await hookSecret(env))) return json({ ok: false }, 403);

  let u;
  try { u = await request.json(); } catch { return json({ ok: true }); }
  const m = u.message;
  if (!m || !m.from || m.chat.type !== 'private') return json({ ok: true });

  if (owners(env).includes(String(m.chat.id))) await fromOwner(env, m);
  else await fromClient(env, m);
  return json({ ok: true });
}

async function setup(request, env) {
  if (!env.BOT_TOKEN || !env.CHAT_ID) {
    return json({ ok: false, error: 'Добавьте секреты BOT_TOKEN и CHAT_ID в Cloudflare и откройте эту страницу снова.' }, 503);
  }
  const url = new URL('/api/tg', request.url).toString();
  const r = await tg(env, 'setWebhook', {
    url,
    secret_token: await hookSecret(env),
    allowed_updates: ['message'],
    drop_pending_updates: false,
  });
  return json({ ok: !!r.ok, webhook: url, telegram: r.description || null });
}

export default {
  async fetch(request, env) {
    const { pathname } = new URL(request.url);
    if (pathname === '/api/lead') return lead(request, env);
    if (pathname === '/api/tg') return webhook(request, env);
    if (pathname === '/api/tg/setup') return setup(request, env);
    return env.ASSETS.fetch(request);
  },
};
