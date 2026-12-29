create table public.registros (
  base text not null,
  chave text not null,
  situacao text not null default '',
  analise text not null default '',
  atualizado_em timestamptz not null default now(),
  primary key (base, chave)
);
alter table public.registros enable row level security;

create view public.resumo with (security_invoker = true) as
  select base, situacao, analise, count(*)::int as n, max(atualizado_em) as atualizado
  from public.registros group by base, situacao, analise;

revoke all on public.registros, public.resumo from anon, authenticated;
grant select, insert, update, delete on public.registros to service_role;
grant select on public.resumo to service_role;
