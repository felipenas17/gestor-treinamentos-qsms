-- Avisos de segurança DENTRO do portal, para o Administrador (sem e-mail, sem depender da TI).
-- Usa o registro de acessos que já existe (acesso_registro) e acrescenta o que faltava: quando um código é BLOQUEADO
-- por tentativas erradas (convite, redefinição de senha, votação da CIPA) o banco passa a registrar "codigo_travado".
-- O que vira aviso (acesso.eh_aviso):
--   • novo Administrador (convite de admin, primeiro acesso de admin, perfil mudado para admin)
--   • senha redefinida com código · verificação em 2 etapas desativada
--   • código bloqueado por tentativas erradas
--   • ações de OUTRO administrador (convite, perfil, redefinição, remoção de 2 etapas, desativar/remover pessoa)
-- As suas próprias ações de rotina (convidar um visualizador, mudar módulo) não geram aviso para você.
-- Cada Administrador tem o seu "visto até" (acesso_usuarios.avisos_vistos_ate). Quem já existe começa zerado.
-- Falhas de senha no login NÃO entram: o Supabase não grava isso no banco (só no log dele) — ver explicação na tela.
-- Reverter: supabase/reverter/20261208_acesso_avisos_seguranca_reverter.sql

-- 1) "visto até" de cada Administrador
alter table public.acesso_usuarios add column if not exists avisos_vistos_ate timestamptz;
update public.acesso_usuarios set avisos_vistos_ate = now() where avisos_vistos_ate is null;

-- 2) o contador de tentativas passa a dizer se ESTA falha acabou de travar (true) — para registrar uma vez só
drop function if exists acesso.limite_falha(text, int, interval, interval);
create function acesso.limite_falha(p_chave text, p_max int, p_janela interval, p_bloqueio interval)
returns boolean language plpgsql security definer set search_path = '' as $$
declare r acesso.tentativas%rowtype; v_travou boolean := false;
begin
  select * into r from acesso.tentativas where chave = p_chave for update;
  if not found then
    insert into acesso.tentativas (chave, falhas, desde, bloqueado_ate)
    values (p_chave, 1, now(), case when 1 >= p_max then now() + p_bloqueio end)
    on conflict (chave) do update set falhas = acesso.tentativas.falhas + 1;
    v_travou := (1 >= p_max);
  else
    if r.bloqueado_ate is not null and r.bloqueado_ate > now() then
      return false; -- já travado: não prolonga nem registra de novo
    end if;
    if r.desde < now() - p_janela or r.bloqueado_ate is not null then
      r.falhas := 0; r.desde := now(); r.bloqueado_ate := null; -- janela nova (ou trava que já passou)
    end if;
    r.falhas := r.falhas + 1;
    if r.falhas >= p_max then r.bloqueado_ate := now() + p_bloqueio; v_travou := true; end if;
    update acesso.tentativas
       set falhas = r.falhas, desde = r.desde, bloqueado_ate = r.bloqueado_ate
     where chave = p_chave;
  end if;
  if random() < 0.05 then
    delete from acesso.tentativas
     where greatest(desde, coalesce(bloqueado_ate, desde)) < now() - interval '1 day';
  end if;
  return v_travou;
end $$;
revoke all on function acesso.limite_falha(text, int, interval, interval) from public, anon, authenticated;

-- 3) registro do bloqueio (evento do sistema: sem usuário; nunca guarda CPF)
-- (o mesmo bloqueio não é registrado de novo dentro de 1 hora, para não lotar o registro se alguém ficar insistindo)
create or replace function acesso.registrar_travado(p_tipo text, p_alvo_email text, p_detalhe jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare v_det jsonb := jsonb_build_object('tipo', p_tipo) || coalesce(p_detalhe, '{}'::jsonb);
begin
  if exists (select 1 from public.acesso_registro r
              where r.acao = 'codigo_travado' and r.detalhe = v_det
                and r.alvo_email is not distinct from p_alvo_email
                and r.quando > now() - interval '1 hour') then
    return;
  end if;
  insert into public.acesso_registro (user_id, email, acao, alvo_id, alvo_email, detalhe)
  values (null, null, 'codigo_travado', null, p_alvo_email, v_det);
end $$;
revoke all on function acesso.registrar_travado(text, text, jsonb) from public, anon, authenticated;

-- 4) falha na identificação da votação (conta nos dois contadores e registra se travou)
create or replace function acesso.falha_votacao(p_ano int, p_k_ele text, p_k_cpf text, p_colaborador text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if acesso.limite_falha(p_k_ele, 150, interval '10 minutes', interval '5 minutes') then
    perform acesso.registrar_travado('votacao_eleicao', null, jsonb_build_object('eleicao_ano', p_ano));
  end if;
  if p_k_cpf is not null and acesso.limite_falha(p_k_cpf, 5, interval '15 minutes', interval '15 minutes') then
    perform acesso.registrar_travado('votacao_cpf', null,
      jsonb_build_object('eleicao_ano', p_ano, 'colaborador', p_colaborador));
  end if;
end $$;
revoke all on function acesso.falha_votacao(int, text, text, text) from public, anon, authenticated;

-- 5) o que é aviso de segurança (uma regra só, usada pela lista e pelo contador)
create or replace function acesso.eh_aviso(p_acao text, p_detalhe jsonb, p_user_id uuid, p_viewer uuid)
returns boolean language sql immutable set search_path = '' as $$
  select case
    when p_acao in ('codigo_travado', 'senha_redefinida', 'mfa_desativado') then true
    when p_acao in ('convite_criado', 'primeiro_acesso') and p_detalhe ->> 'perfil' = 'admin' then true
    when p_acao = 'perfil_alterado' and p_detalhe ->> 'para' = 'admin' then true
    when p_acao in ('convite_criado', 'perfil_alterado', 'redefinicao_gerada', 'mfa_removido',
                    'usuario_desativado', 'usuario_removido') then p_user_id is distinct from p_viewer
    else false
  end
$$;
revoke all on function acesso.eh_aviso(text, jsonb, uuid, uuid) from public, anon, authenticated;

-- 6) convite: registra a trava (só quando o e-mail tem convite pendente ou é de uma pessoa ativa — evita lotar o registro)
create or replace function public.acesso_validar_convite(p_email text, p_codigo text)
returns jsonb language plpgsql volatile security definer set search_path = '' as $$
declare v_id uuid; v_nome text; v_chave text; v_espera int; v_mail text;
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
    if acesso.limite_falha(v_chave, 8, interval '15 minutes', interval '15 minutes') then
      v_mail := lower(trim(p_email));
      if exists (select 1 from public.acesso_convites c
                  where lower(c.email) = v_mail and c.usado_em is null and c.revogado_em is null and c.expira_em > now())
         or exists (select 1 from public.acesso_usuarios u where lower(u.email) = v_mail and u.ativo) then
        perform acesso.registrar_travado('convite', v_mail, jsonb_build_object('erros', 8));
      end if;
    end if;
    return jsonb_build_object('ok', false);
  end if;

  update public.acesso_convites set validado_em = now() where id = v_id;
  perform acesso.limite_zerar(v_chave);
  return jsonb_build_object('ok', true, 'nome', v_nome);
end $$;

-- 7) redefinição de senha: registra a trava (só para pessoa ativa)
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
    if acesso.limite_falha(v_chave, 8, interval '15 minutes', interval '15 minutes') then
      if exists (select 1 from public.acesso_usuarios u where lower(u.email) = v_email and u.ativo) then
        perform acesso.registrar_travado('redefinicao', v_email, jsonb_build_object('erros', 8));
      end if;
    end if;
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

-- 8) votação da CIPA: registra a trava (ano da eleição e nome do colaborador; nunca o CPF)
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
    perform acesso.falha_votacao(v_ei.ano, k_ele, null, null);
    return acesso.erro('CPF não encontrado na lista de colaboradores ativos.', 404);
  end if;
  select e.id, e.name into v_emp from public.employees e where e.cpf_masked = v_cpf and e.status = 'Ativo';

  v_cad := acesso.norm_nome(v_emp.name);
  if v_inf <> v_cad then
    if exists (select 1 from unnest(string_to_array(v_inf, ' ')) w
                where w <> '' and w <> all (string_to_array(v_cad, ' '))) then
      perform acesso.falha_votacao(v_ei.ano, k_ele, k_cpf, v_emp.name);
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
    perform acesso.falha_votacao(v_ei.ano, k_ele, k_cpf, v_emp.name);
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

-- 9) leitura dos avisos (só Administrador): contador + lista; "ultimo" = data do aviso mais recente
create or replace function public.acesso_avisos(p_limite int default 100)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare v_ate timestamptz; v_novos int; v_ultimo timestamptz; v_lista jsonb;
begin
  if not acesso.eh_admin() then raise exception 'Apenas o Administrador.' using errcode = '42501'; end if;
  select coalesce(u.avisos_vistos_ate, u.criado_em) into v_ate from public.acesso_usuarios u where u.user_id = auth.uid();

  select count(*) filter (where r.quando > v_ate), max(r.quando) into v_novos, v_ultimo
    from public.acesso_registro r where acesso.eh_aviso(r.acao, r.detalhe, r.user_id, auth.uid());

  select coalesce(jsonb_agg(jsonb_build_object(
           'id', x.id, 'quando', x.quando, 'email', x.email, 'acao', x.acao,
           'alvo_id', x.alvo_id, 'alvo_email', x.alvo_email, 'detalhe', x.detalhe,
           'novo', x.quando > v_ate) order by x.quando desc, x.id desc), '[]'::jsonb)
    into v_lista
    from (select r.id, r.quando, r.email, r.acao, r.alvo_id, r.alvo_email, r.detalhe
            from public.acesso_registro r
           where acesso.eh_aviso(r.acao, r.detalhe, r.user_id, auth.uid())
           order by r.quando desc, r.id desc
           limit least(greatest(coalesce(p_limite, 100), 0), 500)) x;

  return jsonb_build_object('novos', coalesce(v_novos, 0), 'ultimo', v_ultimo, 'itens', v_lista);
end $$;

-- 10) marcar como visto (até a data do aviso mais recente que a pessoa viu; sem data = agora)
create or replace function public.acesso_avisos_vistos(p_ate timestamptz default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not acesso.eh_admin() then raise exception 'Apenas o Administrador.' using errcode = '42501'; end if;
  update public.acesso_usuarios
     set avisos_vistos_ate = greatest(coalesce(avisos_vistos_ate, 'epoch'::timestamptz), least(coalesce(p_ate, now()), now()))
   where user_id = auth.uid();
end $$;

revoke all on function public.acesso_avisos(int) from public, anon, authenticated;
revoke all on function public.acesso_avisos_vistos(timestamptz) from public, anon, authenticated;
grant execute on function public.acesso_avisos(int) to authenticated;
grant execute on function public.acesso_avisos_vistos(timestamptz) to authenticated;
