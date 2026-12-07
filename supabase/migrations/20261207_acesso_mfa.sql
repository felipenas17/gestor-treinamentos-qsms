-- ============================================================================
-- VERIFICAÇÃO EM 2 ETAPAS (TOTP) — exigida pelo próprio banco
--
-- Quem ativou a 2ª etapa só enxerga/edita dados com a sessão "aal2" (senha + código do app).
-- Com a senha vazada e sem o celular, a pessoa entra na tela mas o banco responde "sem acesso".
-- Quem NÃO ativou continua como antes.
-- Reverter: supabase/reverter/20261207_acesso_mfa_reverter.sql
-- ============================================================================

create or replace function acesso.mfa_ok() returns boolean
language sql stable security definer set search_path = '' as $$
  select not exists (select 1 from auth.mfa_factors f where f.user_id = auth.uid() and f.status = 'verified')
      or coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
$$;
revoke all on function acesso.mfa_ok() from public, anon;
grant execute on function acesso.mfa_ok() to authenticated;

-- todas as checagens de permissão passam por estas 3 funções
create or replace function acesso.ativo() returns boolean
language sql stable security definer set search_path = '' as $$
  select acesso.mfa_ok()
     and exists (select 1 from public.acesso_usuarios u where u.user_id = auth.uid() and u.ativo)
$$;

create or replace function acesso.eh_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select acesso.mfa_ok()
     and exists (select 1 from public.acesso_usuarios u where u.user_id = auth.uid() and u.ativo and u.perfil = 'admin')
$$;

create or replace function acesso.nivel(p_modulo text) returns text
language plpgsql stable security definer set search_path = '' as $$
declare v_perfil text; v_ativo boolean; v_nivel text;
begin
  if not acesso.mfa_ok() then return 'nenhum'; end if;
  select u.perfil, u.ativo into v_perfil, v_ativo
    from public.acesso_usuarios u where u.user_id = auth.uid();
  if not found or not v_ativo then return 'nenhum'; end if;
  if v_perfil = 'admin' then return 'editar'; end if;
  select m.nivel into v_nivel from public.acesso_usuario_modulos m
   where m.user_id = auth.uid() and m.modulo = p_modulo;
  if v_nivel is not null then return v_nivel; end if;
  return case v_perfil when 'editor' then 'editar' else 'ver' end;
end $$;

-- a tela precisa saber se falta digitar o código (mfa_ok = false)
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
    'email', u.email, 'nome', u.nome, 'perfil', u.perfil, 'ativo', u.ativo, 'modulos', v_mods,
    'mfa_ok', acesso.mfa_ok());
end $$;

-- o "login" só entra no registro depois do código (quando a pessoa usa 2 etapas)
create or replace function public.acesso_registrar_login() returns void
language plpgsql security definer set search_path = '' as $$
declare v_uid uuid := auth.uid(); v_mail text;
begin
  if v_uid is null then return; end if;
  if not acesso.mfa_ok() then return; end if;
  select email into v_mail from public.acesso_usuarios where user_id = v_uid;
  if v_mail is null then return; end if;
  update public.acesso_usuarios set ultimo_acesso = now() where user_id = v_uid;
  if not exists (select 1 from public.acesso_registro
                  where user_id = v_uid and acao = 'login' and quando > now() - interval '60 seconds') then
    insert into public.acesso_registro (user_id, email, acao) values (v_uid, v_mail, 'login');
  end if;
end $$;

-- Administrador: quem tem 2 etapas ativa
create or replace function public.acesso_mfa_pessoas() returns jsonb
language plpgsql stable security definer set search_path = '' as $$
begin
  if not acesso.eh_admin() then raise exception 'Apenas o Administrador.' using errcode = '42501'; end if;
  return coalesce((select jsonb_agg(distinct f.user_id) from auth.mfa_factors f where f.status = 'verified'), '[]'::jsonb);
end $$;

-- Administrador: remove a 2ª etapa de outra pessoa (perdeu o celular). Ela configura de novo se quiser.
create or replace function public.acesso_resetar_mfa(p_user_id uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare v_mail text;
begin
  if not acesso.eh_admin() then raise exception 'Apenas o Administrador.' using errcode = '42501'; end if;
  if p_user_id = auth.uid() then
    raise exception 'Para desativar a sua própria verificação, use o menu do seu usuário.';
  end if;
  select email into v_mail from public.acesso_usuarios where user_id = p_user_id;
  if v_mail is null then raise exception 'Pessoa não encontrada.'; end if;
  delete from auth.mfa_factors where user_id = p_user_id;
  perform acesso.log('mfa_removido', p_user_id, v_mail, '{}'::jsonb);
end $$;

-- a própria pessoa avisa o registro quando ativa/desativa (só grava o evento)
create or replace function public.acesso_registrar_mfa(p_acao text) returns void
language plpgsql security definer set search_path = '' as $$
declare v_mail text;
begin
  if auth.uid() is null or p_acao not in ('mfa_ativado', 'mfa_desativado') then return; end if;
  select email into v_mail from public.acesso_usuarios where user_id = auth.uid();
  if v_mail is null then return; end if;
  perform acesso.log(p_acao, auth.uid(), v_mail, '{}'::jsonb);
end $$;

revoke all on function public.acesso_mfa_pessoas(), public.acesso_resetar_mfa(uuid), public.acesso_registrar_mfa(text) from public, anon;
grant execute on function public.acesso_mfa_pessoas(), public.acesso_resetar_mfa(uuid), public.acesso_registrar_mfa(text) to authenticated;
