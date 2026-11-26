// Site worker: serves public/ and forwards form leads to Telegram.
// Secrets (Cloudflare → Workers → imkon-site → Settings → Variables and Secrets):
//   BOT_TOKEN — token from @BotFather
//   CHAT_ID   — who receives leads (comma-separated for several people)

const MAX = { name: 100, contact: 100, need: 300, msg: 2000 };

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json; charset=utf-8' } });

const clean = (v, n) => (typeof v === 'string' ? v.trim().slice(0, n) : '');
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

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

  const ids = String(env.CHAT_ID).split(',').map((s) => s.trim()).filter(Boolean);
  const results = await Promise.all(ids.map((chat_id) =>
    fetch(`https://api.telegram.org/bot${env.BOT_TOKEN}/sendMessage`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ chat_id, text, parse_mode: 'HTML', disable_web_page_preview: true }),
    }).then((r) => r.ok).catch(() => false)
  ));

  return results.some(Boolean) ? json({ ok: true }) : json({ ok: false, error: 'telegram' }, 502);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (url.pathname === '/api/lead') return lead(request, env);
    return env.ASSETS.fetch(request);
  },
};
