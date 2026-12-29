import { admin, buscar, confere, conhecido, criarToken, gerarHash, gravar, json, sessao, tratar } from './_lib.js';

export const POST = (req) => tratar(async () => {
  const { acao, email = '', senha = '' } = await req.json();
  if (acao === 'trocar') {
    const u = await sessao(req);
    if (!u) return json({ erro: 'Entre novamente.' }, 401);
    if (senha.length < 8) return json({ erro: 'Use pelo menos 8 caracteres.' }, 400);
    const novo = { email: u.email, senha: gerarHash(senha) };
    await gravar(novo);
    return json({ token: criarToken(novo) });
  }
  const e = email.trim().toLowerCase();
  const negado = () => json({ erro: 'E-mail ou senha incorretos.' }, 401);
  if (!conhecido(e)) return negado();
  const u = (await buscar(e)) || { email: e };
  if (new Date(u.bloqueado_ate) > new Date()) return json({ erro: 'Muitas tentativas. Aguarde 15 minutos.' }, 429);
  if (!confere(senha, u)) {
    const falhas = (u.falhas || 0) + 1;
    await gravar({ email: e, falhas: falhas % 5, bloqueado_ate: falhas >= 5 ? new Date(Date.now() + 9e5).toISOString() : null });
    return negado();
  }
  await gravar({ email: e, falhas: 0, bloqueado_ate: null, ultimo_acesso: new Date().toISOString() });
  return json({ token: criarToken(u), admin: admin(e), primeiro: !u.ultimo_acesso });
});
