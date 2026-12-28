import { get, put } from '@vercel/blob';

const IDS = ['vitalux', 'htb1', 'htb2', 'htb3', 'bbl', 'usis'];
const autorizado = (req) =>
  process.env.SENHA && req.headers.get('x-senha') === encodeURIComponent(process.env.SENHA);
const json = (corpo, status = 200) =>
  Response.json(corpo, { status, headers: { 'cache-control': 'no-store' } });

export async function GET(req) {
  if (!autorizado(req)) return json({ erro: 'senha' }, 401);
  const base = {};
  await Promise.all(IDS.map(async (id) => {
    const r = await get(`planilhas/${id}.json`, { access: 'private', useCache: false });
    if (r && r.statusCode === 200) base[id] = await new Response(r.stream).json();
  }));
  return json(base);
}

export async function POST(req) {
  if (!autorizado(req)) return json({ erro: 'senha' }, 401);
  const { id, dado } = await req.json();
  if (!IDS.includes(id) || !Array.isArray(dado?.c) || dado.c.length !== 12) return json({ erro: 'dados' }, 400);
  await put(`planilhas/${id}.json`, JSON.stringify(dado), {
    access: 'private', allowOverwrite: true, contentType: 'application/json',
  });
  return json({ ok: true });
}
