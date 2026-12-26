-- Fontes de personalização por pontos (bloqueadas para contas VTX).
alter table public.personalizacoes_slark
  add column if not exists fonte text not null default 'padrao';

alter table public.personalizacoes_slark
  drop constraint if exists personalizacoes_slark_fonte_check;

alter table public.personalizacoes_slark
  add constraint personalizacoes_slark_fonte_check
  check (fonte in ('padrao', 'jakarta', 'clash', 'syne', 'mono'));

create or replace function public.validar_personalizacao_slark() returns trigger
language plpgsql security invoker set search_path = '' as $$
declare
  completo boolean;
  eh_vtx boolean;
  pontos integer;
  necessario integer;
begin
  if auth.uid() is null or auth.uid() <> new.usuario_id then
    raise exception 'Esta personalização pertence a outra conta.' using errcode='42501';
  end if;

  select
    (u.perfil::text in ('admin_slark','professor','diretor') or u.nome ilike '%vtx%' or u.email ilike '%vtx%'),
    (u.nome ilike '%vtx%' or u.email ilike '%vtx%')
    into completo, eh_vtx
  from public.usuarios u where u.id = auth.uid();

  if coalesce(eh_vtx, false) and coalesce(new.fonte, 'padrao') <> 'padrao' then
    raise exception 'Personalização de fontes não está disponível para contas VTX.' using errcode='42501';
  end if;

  select coalesce(max(a.pontos), 0) into pontos from public.alunos a where a.usuario_id = auth.uid();

  necessario := greatest(
    case new.skin when 'noir' then 0 when 'slark' then 0 when 'aurora' then 100 when 'oceano' then 300 when 'ametista' then 750 when 'ouro' then 1500 when 'rosa' then 450 when 'solar' then 600 when 'floresta' then 900 when 'cosmos' then 1200 when 'grafite' then 1800 when 'rubi' then 2100 else 2147483647 end,
    case new.texto when 'padrao' then 0 when 'gelo' then 100 when 'azul' then 300 when 'dourado' then 1000 else 2147483647 end,
    case new.moldura when 'padrao' then 0 when 'orbita' then 200 when 'constelacao' then 500 when 'ouro' then 1500 else 2147483647 end,
    case coalesce(new.fonte, 'padrao') when 'padrao' then 0 when 'jakarta' then 150 when 'clash' then 400 when 'syne' then 800 when 'mono' then 1200 else 2147483647 end
  );

  if not coalesce(completo, false) and greatest(pontos, 0) < necessario then
    raise exception 'Você ainda não desbloqueou este estilo.' using errcode='42501';
  end if;

  new.fonte := coalesce(new.fonte, 'padrao');
  new.atualizado_em := now();
  return new;
end;
$$;

create or replace function slark_private.demo_estilos(
  p_usuario uuid,
  p_skin text default null,
  p_texto text default null,
  p_moldura text default null,
  p_fonte text default null
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $$
declare
  saved jsonb;
  score integer;
begin
  if not slark_private.pode_personalizar_demo(p_usuario) then
    raise exception 'Acesso permitido apenas ao administrador nos perfis demo da Slark.' using errcode='42501';
  end if;
  if p_skin is not null or p_texto is not null or p_moldura is not null or p_fonte is not null then
    if p_skin is null or p_texto is null or p_moldura is null then
      raise exception 'Informe todos os estilos.';
    end if;
    insert into public.personalizacoes_slark(usuario_id, skin, texto, moldura, fonte)
    values(p_usuario, p_skin, p_texto, p_moldura, coalesce(p_fonte, 'padrao'))
    on conflict(usuario_id)
    do update set
      skin = excluded.skin,
      texto = excluded.texto,
      moldura = excluded.moldura,
      fonte = excluded.fonte;
  end if;
  select jsonb_build_object('skin', skin, 'texto', texto, 'moldura', moldura, 'fonte', coalesce(fonte, 'padrao'))
    into saved
  from public.personalizacoes_slark where usuario_id = p_usuario;
  select coalesce(max(pontos), 0) into score from public.alunos where usuario_id = p_usuario;
  return jsonb_build_object(
    'preferencias',
    coalesce(saved, '{"skin":"slark","texto":"padrao","moldura":"padrao","fonte":"padrao"}'::jsonb),
    'pontos',
    score
  );
end $$;

create or replace function public.slark_demo_estilos(
  p_usuario uuid,
  p_skin text default null,
  p_texto text default null,
  p_moldura text default null,
  p_fonte text default null
)
returns jsonb
language sql
set search_path to ''
as $$
  select slark_private.demo_estilos(p_usuario, p_skin, p_texto, p_moldura, p_fonte)
$$;
