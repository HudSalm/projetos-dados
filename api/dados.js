const IDS = ['vitalux', 'htb1', 'htb2', 'htb3', 'bbl', 'usis'];
const json = (corpo, status = 200) =>
  Response.json(corpo, { status, headers: { 'cache-control': 'no-store' } });
const autorizado = (req) =>
  process.env.SENHA && req.headers.get('x-senha') === encodeURIComponent(process.env.SENHA);

async function supa(caminho, opts = {}) {
  const chave = process.env.SUPABASE_SECRET_KEY;
  const headers = { apikey: chave, 'content-type': 'application/json', ...opts.headers };
  if (chave.startsWith('eyJ')) headers.authorization = `Bearer ${chave}`;
  const r = await fetch(`${process.env.SUPABASE_URL}/rest/v1/${caminho}`, { ...opts, headers });
  if (!r.ok) throw new Error(await r.text());
  return r;
}

async function tratar(req, fazer) {
  if (!autorizado(req)) return json({ erro: 'Senha incorreta.' }, 401);
  try { return await fazer(); }
  catch (e) { console.error(e); return json({ erro: 'Falha no Supabase: ' + e.message }, 500); }
}

export const GET = (req) => tratar(req, async () =>
  json(await (await supa('resumo?select=*&order=base,situacao,analise')).json()));

export const POST = (req) => tratar(req, async () => {
  const { base, linhas } = await req.json();
  if (!IDS.includes(base) || !Array.isArray(linhas)) return json({ erro: 'Dados inválidos.' }, 400);
  const agora = new Date().toISOString();
  await supa('registros?on_conflict=base,chave', {
    method: 'POST',
    headers: { prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify(linhas.map((l) => ({
      base, chave: String(l.chave), situacao: String(l.situacao), analise: String(l.analise), atualizado_em: agora,
    }))),
  });
  return json({ ok: true });
});

export const DELETE = (req) => tratar(req, async () => {
  const base = new URL(req.url).searchParams.get('base');
  if (!IDS.includes(base)) return json({ erro: 'Base inválida.' }, 400);
  await supa(`registros?base=eq.${base}`, { method: 'DELETE' });
  return json({ ok: true });
});
