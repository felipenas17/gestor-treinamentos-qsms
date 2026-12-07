-- ============================================================================
-- HISTÓRICO DE ALTERAÇÕES — quem criou, editou ou apagou o quê (e quando)
--
--  * Registra só ações de PESSOAS LOGADAS no portal (cron, funções automáticas e links públicos ficam de fora).
--  * Nas edições guarda "campo: de → para" (texto curto). Campos pessoais/sensíveis (CPF, CID, e-mail,
--    telefone, assinatura, token...) e tabelas sensíveis guardam só o NOME do campo alterado, nunca o valor.
--  * Fora do histórico, de propósito: votos e eleitores da CIPA (voto secreto), respostas de prova,
--    links de prova e snapshots automáticos.
--  * O histórico só pode ser LIDO pelo Administrador e ninguém consegue editar ou apagar (só o gatilho grava).
--  * Toda tabela protegida por acesso.proteger_tabela() entra automaticamente no histórico.
-- Reverter: supabase/reverter/20261207_acesso_auditoria_reverter.sql
-- ============================================================================

create table if not exists public.auditoria_dados (
  id          bigint generated always as identity primary key,
  quando      timestamptz not null default now(),
  user_id     uuid,
  email       text,
  tabela      text not null,
  operacao    text not null check (operacao in ('INSERT', 'UPDATE', 'DELETE')),
  registro_id text,
  resumo      text,
  alteracoes  jsonb
);
create index if not exists auditoria_dados_quando_idx on public.auditoria_dados (quando desc);
create index if not exists auditoria_dados_tabela_idx on public.auditoria_dados (tabela, quando desc);
create index if not exists auditoria_dados_user_idx   on public.auditoria_dados (user_id, quando desc);

alter table public.auditoria_dados enable row level security;
drop policy if exists auditoria_ler on public.auditoria_dados;
create policy auditoria_ler on public.auditoria_dados for select to authenticated using ((select acesso.eh_admin()));
revoke all on public.auditoria_dados from anon, authenticated;
grant select on public.auditoria_dados to authenticated;

-- ── gatilho ─────────────────────────────────────────────────────────────────
create or replace function acesso.auditar() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  v_uid   uuid := auth.uid();
  v_old   jsonb; v_new jsonb; v_row jsonb;
  v_mail  text; v_dif jsonb := '{}'::jsonb;
  k       text; v_o text; v_n text; v_resumo text; v_chave text;
  v_so_nomes boolean := tg_table_name = any (array[
    'employees', 'normative_certs', 'incidentes', 'accident_rem', 'alertas_sms', 'sms_anexos', 'sesmt_evidencias']);
  v_sensivel constant text := '(cpf|cid|^rg$|senha|token|assinatura|signature|hash|saude|saúde|atestado|diagnos|e_?mail|telefone|phone|celular|endereco|endereço|nascimento|sangue)';
begin
  if v_uid is null then return null; end if;          -- só ações de pessoas logadas

  if tg_op <> 'INSERT' then v_old := to_jsonb(old); end if;
  if tg_op <> 'DELETE' then v_new := to_jsonb(new); end if;
  v_row := coalesce(v_new, v_old);

  if tg_op = 'UPDATE' then
    for k in select jsonb_object_keys(v_new) loop
      if k in ('updated_at', 'atualizado_em', 'modified_at') then continue; end if;
      if v_new -> k is not distinct from v_old -> k then continue; end if;
      v_o := v_old ->> k; v_n := v_new ->> k;
      if v_so_nomes or k ~* v_sensivel
         or jsonb_typeof(v_new -> k) in ('object', 'array') or jsonb_typeof(v_old -> k) in ('object', 'array')
         or length(coalesce(v_o, '')) > 200 or length(coalesce(v_n, '')) > 200 then
        v_dif := v_dif || jsonb_build_object(k, jsonb_build_object('omitido', true));
      else
        v_dif := v_dif || jsonb_build_object(k, jsonb_build_object('de', v_o, 'para', v_n));
      end if;
    end loop;
    if v_dif = '{}'::jsonb then return null; end if;  -- nada mudou de verdade
  end if;

  foreach v_chave in array array['nome', 'name', 'employee_name', 'titulo', 'title', 'codigo', 'code',
                                  'descricao', 'description', 'assunto', 'tema', 'numero', 'processo', 'documento'] loop
    if nullif(btrim(coalesce(v_row ->> v_chave, '')), '') is not null then
      v_resumo := left(v_row ->> v_chave, 100); exit;
    end if;
  end loop;

  select email into v_mail from public.acesso_usuarios where user_id = v_uid;
  insert into public.auditoria_dados (user_id, email, tabela, operacao, registro_id, resumo, alteracoes)
  values (v_uid, v_mail, tg_table_name, tg_op, v_row ->> 'id', v_resumo, nullif(v_dif, '{}'::jsonb));
  return null;
end $$;
revoke all on function acesso.auditar() from public, anon, authenticated;

-- liga o histórico numa tabela (idempotente), exceto nas que ficam de fora
create or replace function acesso.auditar_ligar(p_tabela text) returns void
language plpgsql set search_path = '' as $$
begin
  if p_tabela = any (array['compliance_snapshots', 'responses', 'assessment_links', 'cipa_votos', 'cipa_eleitores']) then
    execute format('drop trigger if exists acesso_auditar on public.%I', p_tabela);
    return;
  end if;
  execute format('drop trigger if exists acesso_auditar on public.%I', p_tabela);
  execute format('create trigger acesso_auditar after insert or update or delete on public.%I for each row execute function acesso.auditar()', p_tabela);
end $$;
revoke all on function acesso.auditar_ligar(text) from public, anon, authenticated;

-- proteger_tabela passa a ligar o histórico também (mesma função de antes + 1 linha no final)
create or replace function acesso.proteger_tabela(p_tabela text, p_ler text[], p_editar text[]) returns void
language plpgsql set search_path = '' as $$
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
  perform acesso.auditar_ligar(p_tabela);
end $$;

-- liga em todas as tabelas já protegidas
do $lig$
declare t text;
begin
  for t in select tablename from pg_policies where schemaname = 'public' and policyname = 'acesso_ler' order by 1 loop
    perform acesso.auditar_ligar(t);
  end loop;
end $lig$;
