-- Mural / Comunicados oficiais da diretoria com confirmação de leitura.
create table if not exists public.comunicados_escola (
  id uuid primary key default gen_random_uuid(),
  escola_id uuid not null references public.escolas(id) on delete cascade,
  autor_id uuid references public.usuarios(id) on delete set null,
  titulo text not null,
  mensagem text not null,
  publico text not null default 'escola' check (publico in ('escola', 'professores', 'sala')),
  sala_id uuid references public.salas(id) on delete set null,
  fixado boolean not null default false,
  criado_em timestamptz not null default now()
);

create table if not exists public.comunicado_leituras (
  comunicado_id uuid not null references public.comunicados_escola(id) on delete cascade,
  usuario_id uuid not null references public.usuarios(id) on delete cascade,
  lido_em timestamptz not null default now(),
  primary key (comunicado_id, usuario_id)
);

alter table public.comunicados_escola enable row level security;
alter table public.comunicado_leituras enable row level security;

create policy comunicados_escola_ler on public.comunicados_escola
  for select using (escola_id = minha_escola() or sou_admin());

create policy comunicados_escola_gerencia on public.comunicados_escola
  for all using ((escola_id = minha_escola() and meu_perfil() = 'diretor') or sou_admin())
  with check ((escola_id = minha_escola() and meu_perfil() = 'diretor') or sou_admin());

create policy comunicado_leituras_ler on public.comunicado_leituras
  for select using (
    usuario_id = auth.uid()
    or exists (
      select 1 from public.comunicados_escola c
      where c.id = comunicado_leituras.comunicado_id
        and c.escola_id = minha_escola()
        and meu_perfil() = 'diretor'
    )
    or sou_admin()
  );

create policy comunicado_leituras_marcar on public.comunicado_leituras
  for insert with check (usuario_id = auth.uid());
