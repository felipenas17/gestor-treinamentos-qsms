-- ============================================================================
-- ACESSO #1 — Base de login, perfis e permissões por módulo (Tiger Rentank)
-- Idempotente. NÃO altera nenhuma tabela existente do portal e NÃO mexe nas
-- políticas atuais (allow_all). O corte do banco é uma migração posterior.
--
-- Perfis:     admin (tudo + gerencia usuários) | editor (vê e edita tudo) |
--             visualizador (só vê)
-- Módulos:    por pessoa o admin pode travar/liberar (nenhum | ver | editar)
-- Cadastro:   somente com convite (e-mail + código de uso único + validade),
--             garantido por trigger em auth.users (não dá para criar conta
--             sem convite nem pelo endpoint público de signup).
--
-- ROLLBACK (se necessário):
--   drop trigger if exists acesso_auth_bloqueia on auth.users;
--   drop trigger if exists acesso_auth_cria on auth.users;
--   drop table if exists public.acesso_registro, public.acesso_convites,
--       public.acesso_usuario_modulos, public.acesso_usuarios,
--       public.acesso_modulos cascade;
--   drop function if exists public.acesso_meu(), public.acesso_registrar_login(),
--       public.acesso_criar_convite(text,text,text,jsonb,int),
--       public.acesso_revogar_convite(uuid), public.acesso_validar_convite(text,text);
--   drop schema if exists acesso cascade;
-- ============================================================================

create schema if not exists acesso;
revoke all on schema acesso from public;
grant usage on schema acesso to authenticated, anon, supabase_auth_admin;

-- ── Catálogo de módulos (um por grupo do menu) ─────────────────────────────
create table if not exists public.acesso_modulos (
  id        text primary key,
  nome      text not null,
  descricao text,
  ordem     int  not null default 0
);

insert into public.acesso_modulos (id, nome, descricao, ordem) values
  ('visao_geral',      'Visão Geral',            'Painel Geral e Plano Geral Anual', 10),
  ('nao_conformidade', 'Não Conformidade',       'RNC, ROI e dashboard', 20),
  ('auditoria',        'Auditoria',              'Plano anual, relatórios e diagnóstico', 30),
  ('processos',        'Gestão de Processos',    'Mapeamento, procedimentos e POPs', 40),
  ('documentos',       'Gestão de Documentos',   'Matriz de documentos, condicionantes, licenças', 50),
  ('requisitos_legais','Requisitos Legais (GRL)','Relatórios anuais de revisão', 60),
  ('mudancas',         'Gestão de Mudanças',     'FAM / GIM', 70),
  ('sgi_gestao',       'Gestão do SGI',          'Riscos e oportunidades, objetivos, indicadores, monitoramento, partes interessadas', 80),
  ('treinamentos',     'Treinamentos',           'Dashboard, provas, certificados, matriz, integração, DSS', 90),
  ('programas_sst',    'Programas SST',          'Programas, PT/PET, EPI/EPC', 100),
  ('incidentes',       'Incidentes / Desvios',   'Incidentes, CAT, alertas, TFCA/TFSA, REM', 110),
  ('gestao_riscos',    'Gestão de Riscos',       'LAAIPR e Análise de Risco (PGR/PGRO)', 120),
  ('emergencia',       'Gestão de Emergência',   'Cronograma, simulados, equipamentos, brigada', 130),
  ('cipa',             'CIPA',                   'Comissão Interna de Prevenção de Acidentes', 140),
  ('sesmt',            'SESMT',                  'Dimensionamento NR-4', 150),
  ('ambiental',        'Gestão Ambiental',       'Indicadores ambientais, resíduos e ETE', 160)
on conflict (id) do update
  set nome = excluded.nome, descricao = excluded.descricao, ordem = excluded.ordem;

-- ── Usuários do portal ─────────────────────────────────────────────────────
create table if not exists public.acesso_usuarios (
  user_id       uuid primary key references auth.users(id) on delete cascade,
  email         text not null,
  nome          text,
  perfil        text not null default 'visualizador'
                  check (perfil in ('admin','editor','visualizador')),
  ativo         boolean not null default true,
  criado_em     timestamptz not null default now(),
  criado_por    uuid,
  ultimo_acesso timestamptz
);
create unique index if not exists acesso_usuarios_email_uq
  on public.acesso_usuarios (lower(email));

-- ── Ajuste por módulo (exceções ao perfil) ─────────────────────────────────
create table if not exists public.acesso_usuario_modulos (
  user_id uuid not null references public.acesso_usuarios(user_id) on delete cascade,
  modulo  text not null references public.acesso_modulos(id) on delete cascade,
  nivel   text not null check (nivel in ('nenhum','ver','editar')),
  primary key (user_id, modulo)
);

-- ── Convites (código guardado só como hash) ────────────────────────────────
create table if not exists public.acesso_convites (
  id          uuid primary key default gen_random_uuid(),
  email       text not null,
  nome        text,
  perfil      text not null check (perfil in ('admin','editor','visualizador')),
  modulos     jsonb not null default '{}'::jsonb,
  codigo_hash text not null,
  expira_em   timestamptz not null,
  usado_em    timestamptz,
  usado_por   uuid,
  revogado_em timestamptz,
  criado_por  uuid,
  criado_em   timestamptz not null default now()
);
create index if not exists acesso_convites_email_idx on public.acesso_convites (lower(email));

-- ── Registro: quem entrou e quem mudou acesso ──────────────────────────────
create table if not exists public.acesso_registro (
  id          bigint generated always as identity primary key,
  quando      timestamptz not null default now(),
  user_id     uuid,
  email       text,
  acao        text not null,
  alvo_id     uuid,
  alvo_email  text,
  detalhe     jsonb not null default '{}'::jsonb
);
create index if not exists acesso_registro_quando_idx on public.acesso_registro (quando desc);

-- ── RLS das tabelas de acesso ──────────────────────────────────────────────
alter table public.acesso_modulos          enable row level security;
alter table public.acesso_usuarios         enable row level security;
alter table public.acesso_usuario_modulos  enable row level security;
alter table public.acesso_convites         enable row level security;
alter table public.acesso_registro         enable row level security;

revoke all on public.acesso_modulos, public.acesso_usuarios, public.acesso_usuario_modulos,
              public.acesso_convites, public.acesso_registro from anon;
revoke insert, update, delete, truncate on public.acesso_registro from authenticated;
revoke insert, update, delete, truncate on public.acesso_modulos  from authenticated;

-- ── Funções internas (schema acesso, não exposto na API) ───────────────────
create or replace function acesso.eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.acesso_usuarios u
                  where u.user_id = auth.uid() and u.ativo and u.perfil = 'admin')
$$;

-- nível efetivo da pessoa logada num módulo: 'nenhum' | 'ver' | 'editar'
create or replace function acesso.nivel(p_modulo text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v_perfil text; v_ativo boolean; v_nivel text;
begin
  select u.perfil, u.ativo into v_perfil, v_ativo
    from public.acesso_usuarios u where u.user_id = auth.uid();
  if not found or not v_ativo then return 'nenhum'; end if;
  if v_perfil = 'admin' then return 'editar'; end if;
  select m.nivel into v_nivel from public.acesso_usuario_modulos m
   where m.user_id = auth.uid() and m.modulo = p_modulo;
  if v_nivel is not null then return v_nivel; end if;
  return case v_perfil when 'editor' then 'editar' else 'ver' end;
end $$;

create or replace function acesso.pode_ver(p_modulo text) returns boolean
language sql stable security definer set search_path = '' as $$
  select acesso.nivel(p_modulo) in ('ver','editar')
$$;

create or replace function acesso.pode_editar(p_modulo text) returns boolean
language sql stable security definer set search_path = '' as $$
  select acesso.nivel(p_modulo) = 'editar'
$$;

create or replace function acesso.log(p_acao text, p_alvo uuid, p_alvo_email text,
                                      p_detalhe jsonb default '{}'::jsonb) returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_mail text;
begin
  select email into v_mail from public.acesso_usuarios where user_id = v_uid;
  insert into public.acesso_registro (user_id, email, acao, alvo_id, alvo_email, detalhe)
  values (v_uid, v_mail, p_acao, p_alvo, p_alvo_email, coalesce(p_detalhe, '{}'::jsonb));
end $$;

create or replace function acesso.gerar_codigo() returns text
language plpgsql volatile security definer set search_path = '' as $$
declare
  alfabeto constant text := '23456789ABCDEFGHJKMNPQRSTUVWXYZ';  -- sem 0/O/1/I/L
  b bytea := extensions.gen_random_bytes(10);
  r text := ''; i int;
begin
  for i in 0..9 loop
    r := r || substr(alfabeto, (get_byte(b, i) % 31) + 1, 1);
  end loop;
  return r;
end $$;

create or replace function acesso.hash_codigo(p_email text, p_codigo text) returns text
language sql immutable set search_path = '' as $$
  select encode(extensions.digest(
    lower(trim(p_email)) || ':' || upper(regexp_replace(coalesce(p_codigo,''), '[^A-Za-z0-9]', '', 'g')),
    'sha256'), 'hex')
$$;

-- ── Políticas das tabelas de acesso ────────────────────────────────────────
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='acesso_modulos' and policyname='modulos_ler') then
    create policy modulos_ler on public.acesso_modulos for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='acesso_usuarios' and policyname='usuarios_ler') then
    create policy usuarios_ler on public.acesso_usuarios for select to authenticated
      using (user_id = (select auth.uid()) or (select acesso.eh_admin()));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='acesso_usuarios' and policyname='usuarios_admin_alterar') then
    create policy usuarios_admin_alterar on public.acesso_usuarios for update to authenticated
      using ((select acesso.eh_admin())) with check ((select acesso.eh_admin()));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='acesso_usuarios' and policyname='usuarios_admin_apagar') then
    create policy usuarios_admin_apagar on public.acesso_usuarios for delete to authenticated
      using ((select acesso.eh_admin()));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='acesso_usuario_modulos' and policyname='usuario_modulos_ler') then
    create policy usuario_modulos_ler on public.acesso_usuario_modulos for select to authenticated
      using (user_id = (select auth.uid()) or (select acesso.eh_admin()));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='acesso_usuario_modulos' and policyname='usuario_modulos_admin') then
    create policy usuario_modulos_admin on public.acesso_usuario_modulos for all to authenticated
      using ((select acesso.eh_admin())) with check ((select acesso.eh_admin()));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='acesso_convites' and policyname='convites_admin') then
    create policy convites_admin on public.acesso_convites for all to authenticated
      using ((select acesso.eh_admin())) with check ((select acesso.eh_admin()));
  end if;
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='acesso_registro' and policyname='registro_admin_ler') then
    create policy registro_admin_ler on public.acesso_registro for select to authenticated
      using ((select acesso.eh_admin()));
  end if;
end $$;

-- ── Proteções e registro de mudanças de acesso ─────────────────────────────
create or replace function acesso.trg_protege_admin() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if old.perfil = 'admin' and old.ativo
     and (tg_op = 'DELETE' or new.perfil <> 'admin' or not new.ativo) then
    if not exists (select 1 from public.acesso_usuarios u
                    where u.user_id <> old.user_id and u.perfil = 'admin' and u.ativo) then
      raise exception 'Precisa existir pelo menos um Administrador ativo.';
    end if;
  end if;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

create or replace function acesso.trg_log_usuarios() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then
    if tg_op = 'DELETE' then return old; end if; return new;
  end if;
  if tg_op = 'UPDATE' then
    if new.perfil is distinct from old.perfil then
      perform acesso.log('perfil_alterado', new.user_id, new.email,
        jsonb_build_object('de', old.perfil, 'para', new.perfil));
    end if;
    if new.ativo is distinct from old.ativo then
      perform acesso.log(case when new.ativo then 'usuario_reativado' else 'usuario_desativado' end,
        new.user_id, new.email, '{}'::jsonb);
    end if;
    return new;
  elsif tg_op = 'DELETE' then
    perform acesso.log('usuario_removido', old.user_id, old.email, '{}'::jsonb);
    return old;
  end if;
  return new;
end $$;

create or replace function acesso.trg_log_modulos() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid; v_mod text; v_de text; v_para text; v_mail text;
begin
  if auth.uid() is null then
    if tg_op = 'DELETE' then return old; end if; return new;
  end if;
  v_uid  := coalesce(new.user_id, old.user_id);
  v_mod  := coalesce(new.modulo, old.modulo);
  v_de   := case when tg_op = 'INSERT' then null else old.nivel end;
  v_para := case when tg_op = 'DELETE' then null else new.nivel end;
  select email into v_mail from public.acesso_usuarios where user_id = v_uid;
  perform acesso.log('modulo_alterado', v_uid, v_mail,
    jsonb_build_object('modulo', v_mod, 'de', v_de, 'para', v_para));
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname='acesso_protege_admin' and tgrelid='public.acesso_usuarios'::regclass) then
    create trigger acesso_protege_admin before update or delete on public.acesso_usuarios
      for each row execute function acesso.trg_protege_admin();
  end if;
  if not exists (select 1 from pg_trigger where tgname='acesso_log_usuarios' and tgrelid='public.acesso_usuarios'::regclass) then
    create trigger acesso_log_usuarios after update or delete on public.acesso_usuarios
      for each row execute function acesso.trg_log_usuarios();
  end if;
  if not exists (select 1 from pg_trigger where tgname='acesso_log_modulos' and tgrelid='public.acesso_usuario_modulos'::regclass) then
    create trigger acesso_log_modulos after insert or update or delete on public.acesso_usuario_modulos
      for each row execute function acesso.trg_log_modulos();
  end if;
end $$;

-- ── Cadastro só com convite (bloqueia signup aberto no banco) ──────────────
create or replace function acesso.trg_auth_bloqueia_cadastro() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_conv public.acesso_convites%rowtype; v_codigo text;
begin
  v_codigo := new.raw_user_meta_data->>'codigo_convite';
  if new.email is null or coalesce(v_codigo, '') = '' then
    raise exception 'Cadastro permitido somente com convite.';
  end if;
  select * into v_conv from public.acesso_convites c
   where lower(c.email) = lower(new.email)
     and c.codigo_hash = acesso.hash_codigo(new.email, v_codigo)
     and c.usado_em is null and c.revogado_em is null and c.expira_em > now()
   for update;
  if not found then
    raise exception 'Convite inválido, expirado ou já usado.';
  end if;
  -- o código não fica gravado no cadastro; o id do convite vai para o AFTER INSERT
  new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb) - 'codigo_convite';
  new.raw_app_meta_data  := coalesce(new.raw_app_meta_data,  '{}'::jsonb)
                            || jsonb_build_object('convite_id', v_conv.id);
  return new;
end $$;

create or replace function acesso.trg_auth_cria_acesso() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v_conv public.acesso_convites%rowtype; v_id uuid; r record;
begin
  v_id := nullif(new.raw_app_meta_data->>'convite_id', '')::uuid;
  if v_id is null then return new; end if;
  select * into v_conv from public.acesso_convites where id = v_id for update;
  if not found then return new; end if;

  insert into public.acesso_usuarios (user_id, email, nome, perfil, ativo, criado_por)
  values (new.id, lower(new.email), v_conv.nome, v_conv.perfil, true, v_conv.criado_por)
  on conflict (user_id) do nothing;

  for r in select key, value from jsonb_each_text(v_conv.modulos) loop
    if r.value in ('nenhum','ver','editar')
       and exists (select 1 from public.acesso_modulos where id = r.key) then
      insert into public.acesso_usuario_modulos (user_id, modulo, nivel)
      values (new.id, r.key, r.value) on conflict do nothing;
    end if;
  end loop;

  update public.acesso_convites set usado_em = now(), usado_por = new.id where id = v_id;
  insert into public.acesso_registro (user_id, email, acao, detalhe)
  values (new.id, lower(new.email), 'primeiro_acesso',
          jsonb_build_object('perfil', v_conv.perfil, 'convite', v_id));
  return new;
end $$;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname='acesso_auth_bloqueia' and tgrelid='auth.users'::regclass) then
    create trigger acesso_auth_bloqueia before insert on auth.users
      for each row execute function acesso.trg_auth_bloqueia_cadastro();
  end if;
  if not exists (select 1 from pg_trigger where tgname='acesso_auth_cria' and tgrelid='auth.users'::regclass) then
    create trigger acesso_auth_cria after insert on auth.users
      for each row execute function acesso.trg_auth_cria_acesso();
  end if;
end $$;

-- ── RPCs usadas pelo app (schema public) ───────────────────────────────────
-- quem sou eu / o que posso (o app usa para montar menu e telas)
create or replace function public.acesso_meu() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare u public.acesso_usuarios%rowtype; v_mods jsonb;
begin
  if auth.uid() is null then return jsonb_build_object('logado', false); end if;
  select * into u from public.acesso_usuarios where user_id = auth.uid();
  if not found then
    return jsonb_build_object('logado', true, 'cadastrado', false);
  end if;
  select coalesce(jsonb_object_agg(m.id, acesso.nivel(m.id)), '{}'::jsonb)
    into v_mods from public.acesso_modulos m;
  return jsonb_build_object('logado', true, 'cadastrado', true, 'user_id', u.user_id,
    'email', u.email, 'nome', u.nome, 'perfil', u.perfil, 'ativo', u.ativo, 'modulos', v_mods);
end $$;

-- confere e-mail + código antes de criar a conta (mensagem amigável na tela)
create or replace function public.acesso_validar_convite(p_email text, p_codigo text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare v_nome text;
begin
  select c.nome into v_nome from public.acesso_convites c
   where lower(c.email) = lower(trim(p_email))
     and c.codigo_hash = acesso.hash_codigo(p_email, p_codigo)
     and c.usado_em is null and c.revogado_em is null and c.expira_em > now();
  if not found then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'nome', v_nome);
end $$;

-- registra um login (chamado pelo app logo após entrar; evita duplicar em 60 s)
create or replace function public.acesso_registrar_login() returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_mail text;
begin
  if v_uid is null then return; end if;
  select email into v_mail from public.acesso_usuarios where user_id = v_uid;
  if v_mail is null then return; end if;
  update public.acesso_usuarios set ultimo_acesso = now() where user_id = v_uid;
  if not exists (select 1 from public.acesso_registro
                  where user_id = v_uid and acao = 'login' and quando > now() - interval '60 seconds') then
    insert into public.acesso_registro (user_id, email, acao) values (v_uid, v_mail, 'login');
  end if;
end $$;

-- admin: cria convite (devolve o código UMA vez; no banco fica só o hash)
create or replace function public.acesso_criar_convite(
  p_email text, p_nome text, p_perfil text,
  p_modulos jsonb default '{}'::jsonb, p_dias int default 7) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare v_email text := lower(trim(p_email)); v_codigo text; v_id uuid; v_exp timestamptz;
        k text; v text;
begin
  if not acesso.eh_admin() then
    raise exception 'Apenas o Administrador pode convidar.' using errcode = '42501';
  end if;
  if v_email !~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'E-mail inválido.';
  end if;
  if p_perfil not in ('admin','editor','visualizador') then
    raise exception 'Perfil inválido.';
  end if;
  if p_dias < 1 or p_dias > 30 then
    raise exception 'A validade deve ser de 1 a 30 dias.';
  end if;
  if exists (select 1 from public.acesso_usuarios where lower(email) = v_email)
     or exists (select 1 from auth.users where lower(email) = v_email) then
    raise exception 'Este e-mail já tem acesso ao portal.';
  end if;
  for k, v in select key, value from jsonb_each_text(coalesce(p_modulos, '{}'::jsonb)) loop
    if v not in ('nenhum','ver','editar')
       or not exists (select 1 from public.acesso_modulos where id = k) then
      raise exception 'Ajuste de módulo inválido: %', k;
    end if;
  end loop;

  update public.acesso_convites set revogado_em = now()
   where lower(email) = v_email and usado_em is null and revogado_em is null;

  v_codigo := acesso.gerar_codigo();
  v_exp := now() + make_interval(days => p_dias);
  insert into public.acesso_convites (email, nome, perfil, modulos, codigo_hash, expira_em, criado_por)
  values (v_email, nullif(trim(p_nome), ''), p_perfil, coalesce(p_modulos, '{}'::jsonb),
          acesso.hash_codigo(v_email, v_codigo), v_exp, auth.uid())
  returning id into v_id;

  perform acesso.log('convite_criado', null, v_email,
    jsonb_build_object('perfil', p_perfil, 'dias', p_dias));
  return jsonb_build_object('id', v_id, 'email', v_email, 'expira_em', v_exp,
                            'codigo', substr(v_codigo, 1, 5) || '-' || substr(v_codigo, 6));
end $$;

create or replace function public.acesso_revogar_convite(p_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_email text;
begin
  if not acesso.eh_admin() then
    raise exception 'Apenas o Administrador pode revogar convites.' using errcode = '42501';
  end if;
  update public.acesso_convites set revogado_em = now()
   where id = p_id and usado_em is null and revogado_em is null
  returning email into v_email;
  if v_email is not null then
    perform acesso.log('convite_revogado', null, v_email, '{}'::jsonb);
  end if;
end $$;

-- ── Permissões de execução (nada para o público por padrão) ────────────────
revoke execute on all functions in schema acesso from public, anon, authenticated;
grant execute on function acesso.eh_admin(), acesso.nivel(text),
                          acesso.pode_ver(text), acesso.pode_editar(text) to authenticated;
grant execute on function acesso.trg_auth_bloqueia_cadastro(),
                          acesso.trg_auth_cria_acesso() to supabase_auth_admin;

revoke execute on function public.acesso_meu(), public.acesso_registrar_login(),
  public.acesso_criar_convite(text,text,text,jsonb,int), public.acesso_revogar_convite(uuid),
  public.acesso_validar_convite(text,text) from public, anon;
grant execute on function public.acesso_meu(), public.acesso_registrar_login(),
  public.acesso_criar_convite(text,text,text,jsonb,int), public.acesso_revogar_convite(uuid)
  to authenticated;
grant execute on function public.acesso_validar_convite(text,text) to anon, authenticated;

-- ── 1º Administrador: a conta que já existia ───────────────────────────────
insert into public.acesso_usuarios (user_id, email, nome, perfil, ativo)
select u.id, lower(u.email), 'Luiz Felipe', 'admin', true
  from auth.users u
 where u.id = 'e13355c2-4792-423b-af4f-5990ff8bbef0'
on conflict (user_id) do update set perfil = 'admin', ativo = true;

insert into public.acesso_registro (user_id, email, acao, detalhe)
select u.id, lower(u.email), 'admin_inicial', '{"origem":"migracao"}'::jsonb
  from auth.users u
 where u.id = 'e13355c2-4792-423b-af4f-5990ff8bbef0'
   and not exists (select 1 from public.acesso_registro where acao = 'admin_inicial');
