-- Reverter: avisos de segurança dentro do portal (migration 20261208_acesso_avisos_seguranca.sql)
-- Volta ao estado da migration 20261208_acesso_limite_tentativas.sql (limite de tentativas continua valendo; só some o registro/aviso).
-- Os registros 'codigo_travado' que já existirem em acesso_registro ficam (histórico) e a tela antiga os mostra com o nome técnico.

drop function if exists public.acesso_avisos(int);
drop function if exists public.acesso_avisos_vistos(timestamptz);

create or replace function public.acesso_validar_convite(p_email text, p_codigo text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid; v_nome text; v_chave text; v_espera int;
begin
  if p_email is null or p_codigo is null or length(p_email) > 254 or length(p_codigo) > 64 then
    return jsonb_build_object('ok', false);
  end if;
  v_chave := acesso.limite_chave('convite', p_email);
  v_espera := acesso.limite_espera(v_chave);
  if v_espera > 0 then
    return jsonb_build_object('ok', false, 'bloqueado', true, 'espera_s', v_espera);
  end if;

  select c.id, c.nome into v_id, v_nome from public.acesso_convites c
   where lower(c.email) = lower(trim(p_email))
     and c.codigo_hash = acesso.hash_codigo(p_email, p_codigo)
     and c.usado_em is null and c.revogado_em is null and c.expira_em > now();
  if not found then
    perform acesso.limite_falha(v_chave, 8, interval '15 minutes', interval '15 minutes');
    return jsonb_build_object('ok', false);
  end if;

  update public.acesso_convites set validado_em = now() where id = v_id;
  perform acesso.limite_zerar(v_chave);
  return jsonb_build_object('ok', true, 'nome', v_nome);
end $$;

create or replace function public.acesso_redefinir_senha(p_email text, p_codigo text, p_senha text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r public.acesso_redefinicoes%rowtype; v_email text := lower(trim(p_email)); v_chave text; v_espera int;
begin
  if p_email is null or p_codigo is null or length(p_email) > 254 or length(p_codigo) > 64 then
    return jsonb_build_object('ok', false, 'motivo', 'codigo_invalido');
  end if;
  v_chave := acesso.limite_chave('redef', v_email);
  v_espera := acesso.limite_espera(v_chave);
  if v_espera > 0 then
    return jsonb_build_object('ok', false, 'motivo', 'muitas_tentativas', 'espera_s', v_espera);
  end if;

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
    perform acesso.limite_falha(v_chave, 8, interval '15 minutes', interval '15 minutes');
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
  perform acesso.limite_zerar(v_chave);
  return jsonb_build_object('ok', true);
end $$;

create or replace function public.votacao_identificar(p_eleicao_id uuid, p_cpf text, p_nome text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_cpf text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
  v_ei record; v_emp record; v_qtd int; v_el record; v_ch jsonb;
  v_inf text := acesso.norm_nome(p_nome); v_cad text;
  k_ele text; k_cpf text; v_espera int;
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

  -- trava por tentativas erradas (por eleição e por CPF; o CPF não é guardado, só o hash)
  k_ele := acesso.limite_chave('cipa', p_eleicao_id::text);
  k_cpf := acesso.limite_chave('cipa-cpf', p_eleicao_id::text || ':' || v_cpf);
  v_espera := greatest(acesso.limite_espera(k_ele), acesso.limite_espera(k_cpf));
  if v_espera > 0 then
    return jsonb_build_object(
      'erro', 'Muitas tentativas incorretas. Aguarde ' || ceil(v_espera / 60.0)::int
              || ' minuto(s) e tente de novo, ou procure a CIPA.',
      'http', 429, 'espera_s', v_espera);
  end if;

  select count(*) into v_qtd from public.employees e where e.cpf_masked = v_cpf and e.status = 'Ativo';
  if v_qtd <> 1 then
    perform acesso.limite_falha(k_ele, 150, interval '10 minutes', interval '5 minutes');
    return acesso.erro('CPF não encontrado na lista de colaboradores ativos.', 404);
  end if;
  select e.id, e.name into v_emp from public.employees e where e.cpf_masked = v_cpf and e.status = 'Ativo';

  v_cad := acesso.norm_nome(v_emp.name);
  if v_inf <> v_cad then
    if exists (select 1 from unnest(string_to_array(v_inf, ' ')) w
                where w <> '' and w <> all (string_to_array(v_cad, ' '))) then
      perform acesso.limite_falha(k_ele, 150, interval '10 minutes', interval '5 minutes');
      perform acesso.limite_falha(k_cpf, 5, interval '15 minutes', interval '15 minutes');
      return acesso.erro('Nome não confere com o cadastro. Verifique e tente novamente.', 401);
    end if;
  end if;

  select id, nome, votou, token_voto into v_el from public.cipa_eleitores
   where eleicao_id = p_eleicao_id and employee_id = v_emp.id limit 1;
  if not found then
    select id, nome, votou, token_voto into v_el from public.cipa_eleitores
     where eleicao_id = p_eleicao_id and nome = v_emp.name limit 1;
  end if;
  if not found then
    perform acesso.limite_falha(k_ele, 150, interval '10 minutes', interval '5 minutes');
    perform acesso.limite_falha(k_cpf, 5, interval '15 minutes', interval '15 minutes');
    return acesso.erro('Você não está na lista de eleitores desta eleição.', 403);
  end if;

  perform acesso.limite_zerar(k_cpf);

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

drop function if exists acesso.falha_votacao(int, text, text, text);
drop function if exists acesso.registrar_travado(text, text, jsonb);
drop function if exists acesso.eh_aviso(text, jsonb, uuid, uuid);

drop function if exists acesso.limite_falha(text, int, interval, interval);
create or replace function acesso.limite_falha(p_chave text, p_max int, p_janela interval, p_bloqueio interval)
returns void language plpgsql security definer set search_path = '' as $$
declare r acesso.tentativas%rowtype;
begin
  select * into r from acesso.tentativas where chave = p_chave for update;
  if not found then
    insert into acesso.tentativas (chave, falhas, desde, bloqueado_ate)
    values (p_chave, 1, now(), case when 1 >= p_max then now() + p_bloqueio end)
    on conflict (chave) do update set falhas = acesso.tentativas.falhas + 1;
  else
    if r.bloqueado_ate is not null and r.bloqueado_ate > now() then
      return; -- já travado: não prolonga
    end if;
    if r.desde < now() - p_janela or r.bloqueado_ate is not null then
      r.falhas := 0; r.desde := now(); r.bloqueado_ate := null; -- janela nova (ou trava que já passou)
    end if;
    r.falhas := r.falhas + 1;
    if r.falhas >= p_max then r.bloqueado_ate := now() + p_bloqueio; end if;
    update acesso.tentativas
       set falhas = r.falhas, desde = r.desde, bloqueado_ate = r.bloqueado_ate
     where chave = p_chave;
  end if;
  if random() < 0.05 then
    delete from acesso.tentativas
     where greatest(desde, coalesce(bloqueado_ate, desde)) < now() - interval '1 day';
  end if;
end $$;
revoke all on function acesso.limite_falha(text, int, interval, interval) from public, anon, authenticated;

alter table public.acesso_usuarios drop column if exists avisos_vistos_ate;
