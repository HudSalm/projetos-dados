import { admin, json, sessao, supa, tratar as proteger } from './_lib.js';

const IDS = ['vitalux', 'htb1', 'htb2', 'htb3', 'bbl', 'usis'];
const tratar = (req, fazer) => proteger(async () => {
  const u = await sessao(req);
  if (!u) return json({ erro: 'Sessão expirada. Entre novamente.' }, 401);
  if (req.method !== 'GET' && !admin(u.email)) return json({ erro: 'Só o admin pode alterar a base.' }, 403);
  return fazer();
});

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
