-- Reverter: volta o Controle Documental ao estado anterior a 20261210_doc_control_ciclo_avisos.sql
-- (status só pela regra de 90 dias, sem prazo de entrada nem avisos por documento).
-- Atenção: apaga os valores de entry_lead_days / alert_days / doc_fase que tiverem sido preenchidos.

-- 1. view do Plano Geral Anual: tira os 2 blocos acrescentados (mantém todo o resto como está)
do $$
declare d text;
begin
  d := pg_get_viewdef('public.plano_anual_auto'::regclass, true);
  d := regexp_replace(d, ';\s*$', '');
  d := regexp_replace(d, '\s+UNION ALL\s+SELECT ''doc-controle''::text AS origem,\s+''doc-aviso:''.*$', '');
  execute 'create or replace view public.plano_anual_auto with (security_invoker = true) as ' || d;
end $$;

-- 2. agendamento diário e funções novas
do $$
begin
  if exists (select 1 from cron.job where jobname = 'doc-control-fases-diario') then
    perform cron.unschedule('doc-control-fases-diario');
  end if;
end $$;

-- 3. trigger volta à regra antiga (90 dias, data do servidor)
create or replace function public.calculate_doc_control_status()
returns trigger
language plpgsql
set search_path to 'public', 'pg_temp'
as $$
begin
  if new.expiry_date is null then
    new.doc_status := 'Indefinido';
    return new;
  end if;
  if new.expiry_date < current_date then
    new.doc_status := 'Vencido';
  elsif new.expiry_date <= (current_date + interval '90 days') then
    new.doc_status := 'Para Renovar';
  else
    new.doc_status := 'Vigente';
  end if;
  return new;
end $$;

drop function if exists public.doc_control_atualizar_fases();
drop function if exists public.doc_control_calcular(date, integer, integer[], text, date);

-- 4. colunas novas
alter table public.doc_control drop constraint if exists doc_control_alert_days_chk;
alter table public.doc_control drop constraint if exists doc_control_entry_lead_chk;
alter table public.doc_control
  drop column if exists doc_fase,
  drop column if exists alert_days,
  drop column if exists entry_lead_days;
