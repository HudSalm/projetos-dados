create table public.usuarios (
  email text primary key,
  senha text,
  falhas int not null default 0,
  bloqueado_ate timestamptz,
  ultimo_acesso timestamptz
);
alter table public.usuarios enable row level security;
revoke all on public.usuarios from anon, authenticated;
grant select, insert, update, delete on public.usuarios to service_role;
