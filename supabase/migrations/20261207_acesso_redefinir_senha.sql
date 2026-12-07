-- ACESSO #3 — Redefinição de senha por código (o Administrador gera, a pessoa cria a senha nova).
-- A senha digitada vai direto da tela ao banco (nunca passa pelo Administrador); o código vale uma vez.
-- ROLLBACK: drop function if exists public.acesso_gerar_redefinicao(uuid,int), public.acesso_redefinir_senha(text,text,text);
--           drop table if exists public.acesso_redefinicoes;

create table if not exists public.acesso_redefinicoes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.acesso_usuarios(user_id) on delete cascade,
  codigo_hash text not null,
  expira_em   timestamptz not null,
  usado_em    timestamptz,
  revogado_em timestamptz,
  criado_por  uuid,
  criado_em   timestamptz not null default now()
);
create index if not exists acesso_redefinicoes_user_idx on public.acesso_redefinicoes (user_id);

alter table public.acesso_redefinicoes enable row level security;
revoke all on public.acesso_redefinicoes from anon;
do $$ begin
  if not exists (select 1 from pg_policies where schemaname='public' and tablename='acesso_redefinicoes' and policyname='redefinicoes_admin') then
    create policy redefinicoes_admin on public.acesso_redefinicoes for all to authenticated
      using ((select acesso.eh_admin())) with check ((select acesso.eh_admin()));
  end if;
end $$;

-- admin: gera o código de redefinição (devolvido UMA vez; no banco fica só o hash)
create or replace function public.acesso_gerar_redefinicao(p_user_id uuid, p_horas int default 24)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare v_email text; v_codigo text; v_exp timestamptz;
begin
  if auth.uid() is not null and not acesso.eh_admin() then
    raise exception 'Apenas o Administrador pode redefinir senhas.' using errcode = '42501';
  end if;
  if p_horas < 1 or p_horas > 72 then
    raise exception 'A validade deve ser de 1 a 72 horas.';
  end if;
  select email into v_email from public.acesso_usuarios where user_id = p_user_id and ativo;
  if v_email is null then
    raise exception 'Pessoa não encontrada ou com acesso desativado.';
  end if;

  update public.acesso_redefinicoes set revogado_em = now()
   where user_id = p_user_id and usado_em is null and revogado_em is null;

  v_codigo := acesso.gerar_codigo();
  v_exp := now() + make_interval(hours => p_horas);
  insert into public.acesso_redefinicoes (user_id, codigo_hash, expira_em, criado_por)
  values (p_user_id, acesso.hash_codigo(v_email, v_codigo), v_exp, auth.uid());

  perform acesso.log('redefinicao_gerada', p_user_id, v_email, jsonb_build_object('horas', p_horas));
  return jsonb_build_object('email', v_email, 'expira_em', v_exp,
                            'codigo', substr(v_codigo, 1, 5) || '-' || substr(v_codigo, 6));
end $$;

-- qualquer pessoa (sem login): e-mail + código + senha nova. Resposta sempre genérica em caso de falha.
create or replace function public.acesso_redefinir_senha(p_email text, p_codigo text, p_senha text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.acesso_redefinicoes%rowtype; v_email text := lower(trim(p_email));
begin
  if coalesce(length(p_senha), 0) < 10 or p_senha !~ '[A-Za-z]' or p_senha !~ '[0-9]' then
    return jsonb_build_object('ok', false, 'motivo', 'senha_fraca');
  end if;

  select d.* into r
    from public.acesso_redefinicoes d
    join public.acesso_usuarios u on u.user_id = d.user_id
   where lower(u.email) = v_email and u.ativo
     and d.codigo_hash = acesso.hash_codigo(v_email, p_codigo)
     and d.usado_em is null and d.revogado_em is null and d.expira_em > now()
   for update of d;
  if not found then
    return jsonb_build_object('ok', false, 'motivo', 'codigo_invalido');
  end if;

  update auth.users
     set encrypted_password = extensions.crypt(p_senha, extensions.gen_salt('bf', 10)),
         updated_at = now()
   where id = r.user_id;
  -- encerra as sessões abertas (quem estava logado com a senha antiga sai)
  delete from auth.refresh_tokens where user_id = r.user_id::text;
  delete from auth.sessions where user_id = r.user_id;

  update public.acesso_redefinicoes set usado_em = now() where id = r.id;
  insert into public.acesso_registro (user_id, email, acao)
  values (r.user_id, v_email, 'senha_redefinida');
  return jsonb_build_object('ok', true);
end $$;

revoke execute on function public.acesso_gerar_redefinicao(uuid,int),
                           public.acesso_redefinir_senha(text,text,text) from public, anon;
grant execute on function public.acesso_gerar_redefinicao(uuid,int) to authenticated;
grant execute on function public.acesso_redefinir_senha(text,text,text) to anon, authenticated;
