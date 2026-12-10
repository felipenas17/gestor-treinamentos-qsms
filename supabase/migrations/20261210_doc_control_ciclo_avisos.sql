-- Controle Documental: prazo para dar entrada na renovação + avisos por documento.
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv).
--
-- Cada documento passa a ter:
--   entry_lead_days → "dar entrada com X dias antes do vencimento" (opcional)
--   alert_days      → "avisar com X dias antes do vencimento" (até 6 valores, ex.: {180, 90})
--   doc_fase        → fase calculada: Vigente · Avisar · Dar entrada · Em renovação · Vencido · Indefinido
--
-- doc_status continua com os 4 valores de sempre (Vigente / Para Renovar / Vencido / Indefinido) e "Para Renovar"
-- passa a significar "já entrou na janela de avisos do documento". Documento sem avisos configurados mantém a regra
-- antiga (90 dias), então nada muda nos documentos atuais até alguém preencher os campos novos.
-- A fase é recalculada ao gravar e todo dia às 00:05 (horário de Brasília), para não ficar velha com o passar do tempo.
-- A view plano_anual_auto ganha 2 marcos por documento (aviso e prazo de entrada).

-- ─── 1. Colunas novas ────────────────────────────────────────────────────────
alter table public.doc_control
  add column if not exists entry_lead_days integer,
  add column if not exists alert_days      integer[] not null default '{}',
  add column if not exists doc_fase        text;

alter table public.doc_control drop constraint if exists doc_control_entry_lead_chk;
alter table public.doc_control add constraint doc_control_entry_lead_chk
  check (entry_lead_days is null or entry_lead_days between 0 and 3650);

alter table public.doc_control drop constraint if exists doc_control_alert_days_chk;
alter table public.doc_control add constraint doc_control_alert_days_chk
  check (
    cardinality(alert_days) <= 6
    and array_position(alert_days, null) is null
    and 1 <= all (alert_days)
    and 3650 >= all (alert_days)
  );

-- ─── 2. Regra única de status e fase ─────────────────────────────────────────
create or replace function public.doc_control_calcular(
  p_expiry  date,
  p_entrada integer,
  p_avisos  integer[],
  p_renov   text,
  p_hoje    date default (now() at time zone 'America/Sao_Paulo')::date,
  out status text,
  out fase   text
)
language plpgsql stable
set search_path to 'public', 'pg_temp'
as $$
declare
  v_janela      integer;
  v_configurado boolean := p_entrada is not null or coalesce(cardinality(p_avisos), 0) > 0;
  v_andamento   boolean := coalesce(p_renov, '') in ('Em processo', 'Aguardando aprovação');
begin
  if p_expiry is null then
    status := 'Indefinido'; fase := 'Indefinido'; return;
  end if;
  if p_expiry < p_hoje then
    status := 'Vencido'; fase := 'Vencido'; return;
  end if;

  if v_configurado then
    v_janela := greatest(coalesce(p_entrada, 0), coalesce((select max(x) from unnest(p_avisos) x), 0));
  else
    v_janela := 90;   -- regra antiga, para documentos sem avisos configurados
  end if;

  if p_hoje < p_expiry - v_janela then
    status := 'Vigente'; fase := 'Vigente'; return;
  end if;

  status := 'Para Renovar';
  if v_andamento then
    fase := 'Em renovação';
  elsif p_entrada is not null and p_hoje >= p_expiry - p_entrada then
    fase := 'Dar entrada';
  else
    fase := 'Avisar';
  end if;
end $$;

revoke all on function public.doc_control_calcular(date, integer, integer[], text, date) from public, anon;
grant execute on function public.doc_control_calcular(date, integer, integer[], text, date) to authenticated, service_role;

-- ─── 3. Trigger: grava status e fase ao inserir/alterar ──────────────────────
create or replace function public.calculate_doc_control_status()
returns trigger
language plpgsql
set search_path to 'public', 'pg_temp'
as $$
begin
  select c.status, c.fase
    into new.doc_status, new.doc_fase
    from public.doc_control_calcular(new.expiry_date, new.entry_lead_days, new.alert_days, new.renewal_status) c;
  return new;
end $$;

-- ─── 4. Atualização diária (00:05 BRT = 03:05 UTC) ───────────────────────────
create or replace function public.doc_control_atualizar_fases()
returns integer
language plpgsql
set search_path to 'public', 'pg_temp'
as $$
declare n integer;
begin
  with alvo as (
    select d.id
      from public.doc_control d
      cross join lateral public.doc_control_calcular(d.expiry_date, d.entry_lead_days, d.alert_days, d.renewal_status) c
     where d.doc_status is distinct from c.status
        or d.doc_fase   is distinct from c.fase
  )
  update public.doc_control d
     set doc_status = d.doc_status          -- o trigger BEFORE UPDATE recalcula status e fase
    from alvo
   where d.id = alvo.id;
  get diagnostics n = row_count;
  return n;
end $$;

revoke all on function public.doc_control_atualizar_fases() from public, anon, authenticated;

do $$
begin
  if exists (select 1 from cron.job where jobname = 'doc-control-fases-diario') then
    perform cron.unschedule('doc-control-fases-diario');
  end if;
end $$;

select cron.schedule('doc-control-fases-diario', '5 3 * * *', $job$select public.doc_control_atualizar_fases();$job$);

-- preenche a fase dos documentos que já existem (e corrige qualquer status velho)
select public.doc_control_atualizar_fases();

-- ─── 5. Plano Geral Anual: marcos de aviso e de prazo de entrada ─────────────
-- Reaproveita a definição atual da view e só acrescenta 2 blocos ao final (origem = doc-controle, como o vencimento).
do $$
declare d text;
begin
  d := pg_get_viewdef('public.plano_anual_auto'::regclass, true);
  d := regexp_replace(d, ';\s*$', '');
  execute 'create or replace view public.plano_anual_auto with (security_invoker = true) as ' || d || $v$

 UNION ALL
 SELECT 'doc-controle'::text AS origem,
    'doc-aviso:'::text || c.id::text AS origem_id,
    'Aviso de renovação: '::text || c.name AS titulo,
    'Prazo'::text AS categoria,
    (c.expiry_date - (SELECT max(x) FROM unnest(c.alert_days) x))::date AS data_inicio,
    (c.expiry_date - (SELECT max(x) FROM unnest(c.alert_days) x))::date AS data_fim,
    c.base AS unidade,
    c.responsible AS responsavel,
        CASE
            WHEN c.renewal_status IN ('Em processo', 'Aguardando aprovação', 'Concluído') THEN 'Realizado'::text
            ELSE 'Planejado'::text
        END AS status,
    NULLIF(concat_ws(' · '::text, c.code, 'vence em '::text || to_char(c.expiry_date::timestamp with time zone, 'DD/MM/YYYY'::text)), ''::text) AS detalhe
   FROM doc_control c
  WHERE c.expiry_date IS NOT NULL AND cardinality(c.alert_days) > 0
 UNION ALL
 SELECT 'doc-controle'::text AS origem,
    'doc-entrada:'::text || c.id::text AS origem_id,
    'Prazo para dar entrada: '::text || c.name AS titulo,
    'Prazo'::text AS categoria,
    (c.expiry_date - c.entry_lead_days)::date AS data_inicio,
    (c.expiry_date - c.entry_lead_days)::date AS data_fim,
    c.base AS unidade,
    c.responsible AS responsavel,
        CASE
            WHEN c.renewal_status IN ('Em processo', 'Aguardando aprovação', 'Concluído') THEN 'Realizado'::text
            ELSE 'Planejado'::text
        END AS status,
    NULLIF(concat_ws(' · '::text, c.code, 'vence em '::text || to_char(c.expiry_date::timestamp with time zone, 'DD/MM/YYYY'::text)), ''::text) AS detalhe
   FROM doc_control c
  WHERE c.expiry_date IS NOT NULL AND c.entry_lead_days IS NOT NULL
$v$;
end $$;
