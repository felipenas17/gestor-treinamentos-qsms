-- ============================================================================
-- ACESSO #2 — Funções de apoio das permissões + fluxos públicos por token
--   (prova do colaborador por link e votação da CIPA)
--
-- ADITIVO: não altera tabela nem política existente. Pode ser aplicado antes
-- do corte do banco (20261207_acesso_rls_corte.sql).
--
-- Por que existe: hoje as rotas públicas (/avaliar/[token], /votar/...) leem e
-- gravam direto nas tabelas com a chave pública. Depois do corte, só quem está
-- logado e liberado enxerga as tabelas — então a pessoa que abre o link passa a
-- falar com estas funções, que só respondem com o token certo e devolvem o
-- mínimo (a prova nunca devolve o gabarito).
--
-- ROLLBACK:
--   drop function if exists public.prova_carregar(text), public.prova_enviar(text,jsonb,text,text,text),
--       public.votacao_carregar(text), public.votacao_identificar(uuid,text,text),
--       public.votacao_votar(text,text,text);
--   drop function if exists acesso.proteger_tabela(text,text[],text[]), acesso.liberar_tabela(text),
--       acesso.pode_ver_algum(text[]), acesso.pode_editar_algum(text[]), acesso.acesso_total(),
--       acesso.ativo(), acesso.norm_nome(text), acesso.uuid_ou_nulo(text), acesso.erro(text,int);
-- ============================================================================

-- ── Utilitários internos ───────────────────────────────────────────────────
create or replace function acesso.uuid_ou_nulo(p text) returns uuid
language plpgsql immutable set search_path = '' as $$
begin
  return p::uuid;
exception when others then
  return null;
end $$;

-- minúsculas, sem acento, espaços únicos (mesma ideia do normalizarNome do portal)
create or replace function acesso.norm_nome(p text) returns text
language sql immutable set search_path = '' as $$
  select btrim(regexp_replace(
    translate(lower(coalesce(p, '')),
      'áàâãäéèêëíìîïóòôõöúùûüçñ',
      'aaaaaeeeeiiiiooooouuuucn'),
    '\s+', ' ', 'g'))
$$;

create or replace function acesso.erro(p_msg text, p_http int) returns jsonb
language sql immutable set search_path = '' as $$
  select jsonb_build_object('erro', p_msg, 'http', p_http)
$$;

-- ── Helpers de permissão para as políticas (RLS) ───────────────────────────
-- pessoa ativa no portal (qualquer perfil)
create or replace function acesso.ativo() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.acesso_usuarios u where u.user_id = auth.uid() and u.ativo)
$$;

-- vê pelo menos um dos módulos da lista
create or replace function acesso.pode_ver_algum(p_modulos text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from unnest(p_modulos) m where acesso.nivel(m) in ('ver', 'editar'))
$$;

-- edita pelo menos um dos módulos da lista
create or replace function acesso.pode_editar_algum(p_modulos text[]) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from unnest(p_modulos) m where acesso.nivel(m) = 'editar')
$$;

-- pessoa ativa sem nenhum módulo travado (vê o portal inteiro)
create or replace function acesso.acesso_total() returns boolean
language sql stable security definer set search_path = '' as $$
  select acesso.ativo()
     and not exists (select 1 from public.acesso_modulos mo where acesso.nivel(mo.id) = 'nenhum')
$$;

revoke all on function acesso.uuid_ou_nulo(text), acesso.norm_nome(text), acesso.erro(text,int),
  acesso.ativo(), acesso.pode_ver_algum(text[]), acesso.pode_editar_algum(text[]),
  acesso.acesso_total() from public;
grant execute on function acesso.uuid_ou_nulo(text), acesso.norm_nome(text), acesso.erro(text,int),
  acesso.ativo(), acesso.pode_ver_algum(text[]), acesso.pode_editar_algum(text[]),
  acesso.acesso_total() to anon, authenticated, supabase_auth_admin;

-- ── Ferramenta do corte: aplica as políticas de UMA tabela ─────────────────
-- p_ler    = módulos que podem VER  (qualquer um deles basta)
-- p_editar = módulos que podem EDITAR (inserir/alterar/apagar); vazio = ninguém pela API
-- Só o dono do banco executa (não é exposta na API). Tabela nova do portal:
--   select acesso.proteger_tabela('minha_tabela', array['modulo'], array['modulo']);
create or replace function acesso.proteger_tabela(p_tabela text, p_ler text[], p_editar text[])
returns void language plpgsql set search_path = '' as $$
declare p record; v_ler text; v_ed text;
begin
  if to_regclass('public.' || quote_ident(p_tabela)) is null then
    raise exception 'tabela public.% não existe', p_tabela;
  end if;
  if coalesce(array_length(p_ler, 1), 0) = 0 then
    raise exception 'tabela %: informe ao menos um módulo de leitura', p_tabela;
  end if;
  v_ler := format('(select acesso.pode_ver_algum(%L::text[]))', p_ler::text);
  execute format('alter table public.%I enable row level security', p_tabela);
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = p_tabela loop
    execute format('drop policy %I on public.%I', p.policyname, p_tabela);
  end loop;
  execute format('create policy acesso_ler on public.%I for select to authenticated using (%s)', p_tabela, v_ler);
  if coalesce(array_length(p_editar, 1), 0) > 0 then
    v_ed := format('(select acesso.pode_editar_algum(%L::text[]))', p_editar::text);
    execute format('create policy acesso_inserir on public.%I for insert to authenticated with check (%s)', p_tabela, v_ed);
    execute format('create policy acesso_alterar on public.%I for update to authenticated using (%s) with check (%s)', p_tabela, v_ed, v_ed);
    execute format('create policy acesso_apagar  on public.%I for delete to authenticated using (%s)', p_tabela, v_ed);
  end if;
  execute format('revoke all on public.%I from anon', p_tabela);
end $$;

-- Volta a tabela ao estado anterior (política "permite tudo" + acesso público)
create or replace function acesso.liberar_tabela(p_tabela text) returns void
language plpgsql set search_path = '' as $$
declare p record;
begin
  for p in select policyname from pg_policies where schemaname = 'public' and tablename = p_tabela loop
    execute format('drop policy %I on public.%I', p.policyname, p_tabela);
  end loop;
  execute format('create policy %I on public.%I for all to public using (true) with check (true)',
                 'Allow all ' || p_tabela, p_tabela);
  execute format('grant all on public.%I to anon', p_tabela);
end $$;

revoke all on function acesso.proteger_tabela(text,text[],text[]), acesso.liberar_tabela(text) from public, anon, authenticated;

-- ============================================================================
-- PROVA POR LINK  (/avaliar/[token])
-- ============================================================================

-- Carrega a prova SEM o gabarito. p_token = token do link (ou, por compatibilidade
-- com links antigos, o id da própria avaliação).
create or replace function public.prova_carregar(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_tok  uuid := acesso.uuid_ou_nulo(p_token);
  v_link public.assessment_links%rowtype;
  v_tem  boolean := false;
  v_aid  uuid;
  v_av   public.assessments%rowtype;
  v_nome text; v_arquivo text; v_qs jsonb;
begin
  if v_tok is null then return acesso.erro('Not found', 404); end if;

  select * into v_link from public.assessment_links where token_uuid = v_tok limit 1;
  if found then
    v_tem := true;
    v_aid := v_link.assessment_id;
    if v_link.is_active is not true then return acesso.erro('Link desativado', 404); end if;
    if v_link.expires_at < now() then return acesso.erro('Link expirado', 404); end if;
    if coalesce(v_link.uses_count, 0) >= coalesce(v_link.max_uses, 2) then
      return acesso.erro('Limite de usos atingido', 404);
    end if;
  else
    v_aid := v_tok;
  end if;

  select * into v_av from public.assessments where id = v_aid and status = 'Ativa';
  if not found then return acesso.erro('Not found', 404); end if;

  if v_tem and v_link.employee_id is not null then
    select e.name into v_nome from public.employees e where e.id = v_link.employee_id;
  end if;
  if v_av.procedure_code is not null then
    select p.file_url into v_arquivo from public.procedures p where p.code = v_av.procedure_code limit 1;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'question', q.question, 'options', to_jsonb(q.options))
                            order by q.created_at, q.id), '[]'::jsonb)
    into v_qs from public.assessment_questions q where q.assessment_id = v_av.id;

  return jsonb_build_object(
    'id', v_av.id,
    'linkId', case when v_tem then v_link.id else null end,
    'title', v_av.title,
    'procedureCode', v_av.procedure_code,
    'procedureTitle', v_av.title,
    'procedureFileUrl', v_arquivo,
    'employeePrefilledName', v_nome,
    'questionsCount', jsonb_array_length(v_qs),
    'minScorePercent', coalesce(v_av.min_score_percent, 80),
    'durationMinutes', coalesce(v_av.duration_minutes, 20),
    'maxAttempts', coalesce(v_av.max_attempts, 2),
    'questions', v_qs
  );
end $$;

-- Corrige a prova no banco, conta a tentativa (com trava), grava a resposta e
-- atualiza o treinamento — tudo numa transação (se algo falhar, nada fica pela metade).
create or replace function public.prova_enviar(
  p_token text, p_respostas jsonb, p_nome text, p_cpf text, p_assinatura text
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_tok   uuid := acesso.uuid_ou_nulo(p_token);
  v_link  public.assessment_links%rowtype;
  v_tem   boolean := false;
  v_aid   uuid;
  v_av    public.assessments%rowtype;
  v_total int := 0; v_certas int := 0; v_min int; v_score int; v_passou boolean;
  v_uses  int; v_max int; v_tent int;
  v_emp   uuid; v_link_id uuid; v_alvo text; v_qtd int;
  v_hoje  date := (now() at time zone 'America/Sao_Paulo')::date;
  v_proc  public.procedures%rowtype; v_n int; v_trein boolean := false; v_ok boolean;
  q       record;
begin
  if coalesce(btrim(p_token), '') = '' or p_respostas is null or jsonb_typeof(p_respostas) <> 'object'
     or coalesce(btrim(p_nome), '') = '' then
    return acesso.erro('Missing required fields', 400);
  end if;
  if length(p_nome) > 200 or length(coalesce(p_cpf, '')) > 30 or length(coalesce(p_assinatura, '')) > 600000 then
    return acesso.erro('Dados inválidos', 400);
  end if;
  if v_tok is null then return acesso.erro('Avaliação não encontrada', 404); end if;

  select * into v_link from public.assessment_links where token_uuid = v_tok limit 1;
  if found then
    v_tem := true;
    if v_link.is_active is not true then return acesso.erro('Link desativado', 403); end if;
    if v_link.expires_at < now() then return acesso.erro('Link expirado', 403); end if;
    v_aid := v_link.assessment_id;
  else
    v_aid := v_tok; -- compatibilidade: token = id da avaliação
  end if;

  select * into v_av from public.assessments where id = v_aid and status = 'Ativa';
  if not found then return acesso.erro('Avaliação não encontrada', 404); end if;

  -- correção (gabarito nunca sai do banco)
  for q in select id, correct_index from public.assessment_questions where assessment_id = v_av.id loop
    v_total := v_total + 1;
    v_ok := case when jsonb_typeof(p_respostas -> q.id::text) = 'number'
                 then (p_respostas ->> q.id::text)::numeric = q.correct_index
                 else false end;
    if v_ok then v_certas := v_certas + 1; end if;
  end loop;
  v_min   := coalesce(v_av.min_score_percent, 80);
  v_score := case when v_total > 0 then round(v_certas::numeric / v_total * 100)::int else 0 end;
  v_passou := v_score >= v_min;

  -- conta a tentativa com trava de linha (impede passar do limite em envios simultâneos)
  if v_tem then
    select * into v_link from public.assessment_links where id = v_link.id for update;
    if not found or v_link.is_active is not true then return acesso.erro('Link desativado', 403); end if;
    v_uses := coalesce(v_link.uses_count, 0);
    v_max  := coalesce(v_link.max_uses, 2);
    if v_uses >= v_max then return acesso.erro('Limite de usos atingido', 403); end if;
    update public.assessment_links set uses_count = v_uses + 1 where id = v_link.id;
    v_tent := v_uses + 1;
    v_link_id := v_link.id;
  end if;

  -- colaborador: o do link individual; senão, pelo nome — só se houver UM com esse nome
  v_emp := case when v_tem then v_link.employee_id else null end;
  if v_emp is null then
    v_alvo := acesso.norm_nome(p_nome);
    select count(*) into v_qtd from public.employees e where acesso.norm_nome(e.name) = v_alvo;
    if v_qtd = 1 then
      select e.id into v_emp from public.employees e where acesso.norm_nome(e.name) = v_alvo;
    end if;
  end if;

  -- link para registrar a resposta quando a prova foi aberta pelo código da avaliação
  if v_link_id is null then
    select l.id into v_link_id from public.assessment_links l
     where l.assessment_id = v_av.id and l.is_active is true and l.employee_id is null
     order by l.created_at desc limit 1;
    if v_link_id is null then
      insert into public.assessment_links (assessment_id, expires_at, max_uses)
      values (v_av.id, now() + interval '7 days', 999) returning id into v_link_id;
    end if;
  end if;

  insert into public.responses (link_id, employee_id, attempt_number, score_percent, status, answers,
                                completed_at, employee_cpf, employee_signature)
  values (v_link_id, v_emp, coalesce(v_tent, 1), v_score,
          case when v_passou then 'Entregue' else 'Reprovado' end,
          p_respostas, now(), nullif(p_cpf, ''), nullif(p_assinatura, ''));

  -- treinamento (falha aqui não derruba a prova já registrada, igual ao comportamento anterior)
  if v_av.procedure_code is not null and v_emp is not null then
    begin
      select * into v_proc from public.procedures p where p.code = v_av.procedure_code limit 1;
      if found then
        if v_passou then
          update public.trainings t
             set status = 'Certificado', completion_date = v_hoje,
                 validity_date = (v_hoje + make_interval(months => case when coalesce(v_proc.validity_months, 0) = 0
                                                                        then 12 else v_proc.validity_months end))::date,
                 compliance_rate = v_score
           where t.procedure_id = v_proc.id and t.employee_id = v_emp;
        else
          -- reprovado: validade = hoje → o gatilho do banco marca 'Reciclar'
          update public.trainings t
             set compliance_rate = v_score, completion_date = v_hoje, validity_date = v_hoje
           where t.procedure_id = v_proc.id and t.employee_id = v_emp;
        end if;
        get diagnostics v_n = row_count;
        v_trein := v_n > 0;
      end if;
    exception when others then
      v_trein := false;
    end;
  end if;

  return jsonb_build_object('passed', v_passou, 'score', v_score, 'minScore', v_min,
                            'correctCount', v_certas, 'totalQuestions', v_total,
                            'attempt', v_tent, 'trainingUpdated', v_trein);
end $$;

-- ============================================================================
-- VOTAÇÃO DA CIPA  (/votar/[token] e /votar/eleicao/[id])
-- ============================================================================

create or replace function public.votacao_carregar(p_token text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_tok uuid := acesso.uuid_ou_nulo(p_token);
  v_el  record; v_ei record; v_ch jsonb;
begin
  if v_tok is null then return acesso.erro('Token inválido', 404); end if;
  select id, nome, votou, eleicao_id into v_el from public.cipa_eleitores where token_voto = v_tok;
  if not found then return acesso.erro('Token inválido', 404); end if;
  select id, ano, data_eleicao, status, observacoes into v_ei from public.cipa_eleicoes where id = v_el.eleicao_id;
  if not found then return acesso.erro('Eleição não encontrada', 404); end if;
  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'numero_chapa', c.numero_chapa,
           'candidato_titular', c.candidato_titular, 'candidato_suplente', c.candidato_suplente)
           order by c.numero_chapa), '[]'::jsonb)
    into v_ch from public.cipa_chapas c where c.eleicao_id = v_el.eleicao_id;
  return jsonb_build_object(
    'eleitor', jsonb_build_object('id', v_el.id, 'nome', v_el.nome, 'votou', v_el.votou),
    'eleicao', to_jsonb(v_ei),
    'chapas', v_ch);
end $$;

create or replace function public.votacao_identificar(p_eleicao_id uuid, p_cpf text, p_nome text) returns jsonb
language plpgsql security definer set search_path = '' as $$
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
    -- aceita se todas as palavras informadas existem no nome cadastrado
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

create or replace function public.votacao_votar(p_token text, p_chapa_id text, p_vice text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_tok uuid := acesso.uuid_ou_nulo(p_token);
  v_chapa uuid := acesso.uuid_ou_nulo(p_chapa_id);
  v_el record; v_ei record; v_n int;
begin
  if v_tok is null or v_chapa is null then
    return acesso.erro('Campos obrigatórios: token, chapa_id', 400);
  end if;
  if p_vice is null or p_vice not in ('titular', 'suplente') then
    return acesso.erro('Informe o voto para vice-presidente (titular ou suplente)', 400);
  end if;

  -- trava a linha do eleitor: dois envios ao mesmo tempo não votam duas vezes
  select id, eleicao_id, votou into v_el from public.cipa_eleitores where token_voto = v_tok for update;
  if not found then return acesso.erro('Token inválido', 404); end if;
  if v_el.votou then return acesso.erro('Você já votou nesta eleição', 409); end if;

  select id, status into v_ei from public.cipa_eleicoes where id = v_el.eleicao_id;
  if not found or v_ei.status is distinct from 'em_andamento' then
    return acesso.erro('A votação não está aberta no momento', 403);
  end if;

  if not exists (select 1 from public.cipa_chapas c where c.id = v_chapa and c.eleicao_id = v_el.eleicao_id) then
    return acesso.erro('Chapa inválida para esta eleição', 400);
  end if;

  begin
    insert into public.cipa_votos (eleicao_id, chapa_id, eleitor_id, vice_presidente_voto)
    values (v_el.eleicao_id, v_chapa, v_el.id, p_vice);
  exception when unique_violation then
    return acesso.erro('Você já votou nesta eleição', 409);
  end;

  update public.cipa_eleitores set votou = true, data_voto = now() where id = v_el.id;
  select count(*) into v_n from public.cipa_votos where eleicao_id = v_el.eleicao_id;
  update public.cipa_eleicoes set total_votos = v_n where id = v_el.eleicao_id;

  return jsonb_build_object('success', true, 'message', 'Voto registrado com sucesso!');
end $$;

-- Quem pode chamar: o público (links por token). O resto continua fechado.
revoke all on function public.prova_carregar(text), public.prova_enviar(text,jsonb,text,text,text),
  public.votacao_carregar(text), public.votacao_identificar(uuid,text,text),
  public.votacao_votar(text,text,text) from public;
grant execute on function public.prova_carregar(text), public.prova_enviar(text,jsonb,text,text,text),
  public.votacao_carregar(text), public.votacao_identificar(uuid,text,text),
  public.votacao_votar(text,text,text) to anon, authenticated;
