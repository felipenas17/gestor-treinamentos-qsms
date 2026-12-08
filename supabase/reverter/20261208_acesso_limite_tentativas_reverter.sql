-- Desfaz 20261208_acesso_limite_tentativas.sql: volta as 4 funções ao que eram, tira o contador e a coluna de validação.
-- (Depois disto o cadastro volta a aceitar o código direto, sem passar por acesso_validar_convite.)

create or replace function public.acesso_validar_convite(p_email text, p_codigo text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_nome text;
begin
  select c.nome into v_nome from public.acesso_convites c
   where lower(c.email) = lower(trim(p_email))
     and c.codigo_hash = acesso.hash_codigo(p_email, p_codigo)
     and c.usado_em is null and c.revogado_em is null and c.expira_em > now();
  if not found then return jsonb_build_object('ok', false); end if;
  return jsonb_build_object('ok', true, 'nome', v_nome);
end $$;

create or replace function acesso.trg_auth_bloqueia_cadastro()
returns trigger language plpgsql security definer set search_path = '' as $$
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
  new.raw_user_meta_data := coalesce(new.raw_user_meta_data, '{}'::jsonb) - 'codigo_convite';
  new.raw_app_meta_data  := coalesce(new.raw_app_meta_data,  '{}'::jsonb)
                            || jsonb_build_object('convite_id', v_conv.id);
  return new;
end $$;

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
  delete from auth.refresh_tokens where user_id = r.user_id::text;
  delete from auth.sessions where user_id = r.user_id;

  update public.acesso_redefinicoes set usado_em = now() where id = r.id;
  insert into public.acesso_registro (user_id, email, acao)
  values (r.user_id, v_email, 'senha_redefinida');
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.votacao_identificar(p_eleicao_id uuid, p_cpf text, p_nome text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_cpf text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
  v_ei record; v_emp record; v_qtd int; v_el record; v_ch jsonb;
  v_inf text := acesso.norm_nome(p_nome); v_cad text;
begin
  if p_eleicao_id is null or coalesce(btrim(p_cpf), '') = '' or coalesce(btrim(p_nome), '') = '' then
    return acesso.erro('Campos obrigatórios: eleicao_id, cpf, nome', 400);
  end if;
  if length(p_nome) > 200 then return acesso.erro('Dados inválidos', 400); end if;
  if length(v_cpf) <> 11 then return acesso.erro('CPF inválido. Informe os 11 dígitos.', 400); end if;

  select id, ano, data_eleicao, status, observacoes into v_ei from public.cipa_eleicoes where id = p_eleicao_id;
  if not found then return acesso.erro('Eleição não encontrada.', 404); end if;
  if v_ei.status is distinct from 'em_andamento' then
    return jsonb_build_object('erro', 'closed', 'eleicao', to_jsonb(v_ei), 'http', 403);
  end if;

  select count(*) into v_qtd from public.employees e where e.cpf_masked = v_cpf and e.status = 'Ativo';
  if v_qtd <> 1 then
    return acesso.erro('CPF não encontrado na lista de colaboradores ativos.', 404);
  end if;
  select e.id, e.name into v_emp from public.employees e where e.cpf_masked = v_cpf and e.status = 'Ativo';

  v_cad := acesso.norm_nome(v_emp.name);
  if v_inf <> v_cad then
    if exists (select 1 from unnest(string_to_array(v_inf, ' ')) w
                where w <> '' and w <> all (string_to_array(v_cad, ' '))) then
      return acesso.erro('Nome não confere com o cadastro. Verifique e tente novamente.', 401);
    end if;
  end if;

  select id, nome, votou, token_voto into v_el from public.cipa_eleitores
   where eleicao_id = p_eleicao_id and employee_id = v_emp.id limit 1;
  if not found then
    select id, nome, votou, token_voto into v_el from public.cipa_eleitores
     where eleicao_id = p_eleicao_id and nome = v_emp.name limit 1;
  end if;
  if not found then return acesso.erro('Você não está na lista de eleitores desta eleição.', 403); end if;

  if v_el.votou then
    return jsonb_build_object('votou', true, 'eleitorNome', v_el.nome, 'eleicao', to_jsonb(v_ei));
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'numero_chapa', c.numero_chapa, 'nome', c.nome,
           'candidato_titular', c.candidato_titular, 'candidato_suplente', c.candidato_suplente)
           order by c.numero_chapa), '[]'::jsonb)
    into v_ch from public.cipa_chapas c where c.eleicao_id = p_eleicao_id;

  return jsonb_build_object('token', v_el.token_voto, 'eleitorNome', v_el.nome,
                            'eleicao', to_jsonb(v_ei), 'chapas', v_ch);
end $$;

alter table public.acesso_convites drop column if exists validado_em;
drop function if exists acesso.limite_zerar(text);
drop function if exists acesso.limite_falha(text, int, interval, interval);
drop function if exists acesso.limite_espera(text);
drop function if exists acesso.limite_chave(text, text);
drop table if exists acesso.tentativas;
