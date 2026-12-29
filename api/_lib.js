import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';

const ADMINS = ['hudson.salmistraro@deepessoas.com.br'];
const USERS = ['meire.meninel', 'douglas.moreira', 'monique.jesus', 'caio.viapiana'].map((n) => n + '@deepessoas.com.br');
export const conhecido = (e) => ADMINS.includes(e) || USERS.includes(e);
export const admin = (e) => ADMINS.includes(e);
export const json = (c, status = 200) => Response.json(c, { status, headers: { 'cache-control': 'no-store' } });

export async function supa(caminho, opts = {}) {
  const chave = process.env.SUPABASE_SECRET_KEY;
  const headers = { apikey: chave, 'content-type': 'application/json', ...opts.headers };
  if (chave.startsWith('eyJ')) headers.authorization = `Bearer ${chave}`;
  const r = await fetch(`${process.env.SUPABASE_URL}/rest/v1/${caminho}`, { ...opts, headers });
  if (!r.ok) throw new Error(await r.text());
  return r;
}
export const buscar = async (email) =>
  (await (await supa('usuarios?email=eq.' + encodeURIComponent(email))).json())[0];
export const gravar = (dados) => supa('usuarios?on_conflict=email', {
  method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=minimal' }, body: JSON.stringify(dados),
});

const igual = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export const gerarHash = (s, sal = randomBytes(16).toString('hex')) => `${sal}:${scryptSync(s, sal, 32).toString('hex')}`;
export const confere = (s, u) => u?.senha
  ? igual(Buffer.from(gerarHash(s, u.senha.split(':')[0])), Buffer.from(u.senha))
  : Boolean(process.env.SENHA) && igual(Buffer.from(s), Buffer.from(process.env.SENHA));

// A assinatura inclui a senha atual: trocar a senha encerra as sessões antigas.
const assinar = (texto, u) =>
  createHmac('sha256', process.env.SUPABASE_SECRET_KEY).update(texto + (u?.senha || process.env.SENHA)).digest('hex');
export const criarToken = (u) => {
  const t = `${u.email}|${Date.now() + 8 * 3600e3}`;
  return Buffer.from(`${t}|${assinar(t, u)}`).toString('base64url');
};
export async function sessao(req) {
  const [email, fim, ass] = Buffer.from((req.headers.get('authorization') || '').slice(7), 'base64url').toString().split('|');
  if (!conhecido(email) || !(Number(fim) > Date.now()) || !ass) return null;
  const u = (await buscar(email)) || { email };
  return igual(Buffer.from(ass), Buffer.from(assinar(`${email}|${fim}`, u))) ? u : null;
}
export async function tratar(fazer) {
  try { return await fazer(); }
  catch (e) { console.error(e); return json({ erro: 'Falha no servidor. Confira os logs na Vercel.' }, 500); }
}
