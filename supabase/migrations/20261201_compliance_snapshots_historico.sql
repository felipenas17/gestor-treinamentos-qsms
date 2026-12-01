-- Histórico real de conformidade (compliance_snapshots).
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv).
-- Antes: o app gravava o snapshot pelo navegador (data em UTC, pending_count sempre 0) e só quem abrisse o painel gerava histórico.
-- Agora:
--   1) registrar_snapshot_conformidade(): o banco calcula o índice de treinamentos (mesma fórmula do painel:
--      Certificado / (Certificado + Reciclar + Vencido); Pendente fica fora) e grava UM snapshot por dia, no fuso de Brasília;
--   2) overall_score: Score Global de Conformidade (média dos módulos, calculada no app) — coluna própria,
--      para a tendência do Score Global não misturar com o índice de treinamentos;
--   3) registrar_score_global(): grava o Score Global do dia (o app chama depois de carregar todos os módulos);
--   4) pg_cron: snapshot diário às 23:55 (Brasília), mesmo que ninguém abra o sistema.
-- Idempotente.

ALTER TABLE public.compliance_snapshots
  ADD COLUMN IF NOT EXISTS overall_score numeric(5,2);

CREATE OR REPLACE FUNCTION public.registrar_snapshot_conformidade()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hoje  date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
  v_cert  integer;
  v_rec   integer;
  v_venc  integer;
  v_pend  integer;
  v_total integer;
  v_pct   numeric;
BEGIN
  SELECT count(*) FILTER (WHERE status = 'Certificado'),
         count(*) FILTER (WHERE status = 'Reciclar'),
         count(*) FILTER (WHERE status = 'Vencido'),
         count(*) FILTER (WHERE status = 'Pendente')
    INTO v_cert, v_rec, v_venc, v_pend
    FROM trainings;

  v_total := v_cert + v_rec + v_venc;
  v_pct := CASE WHEN v_total > 0 THEN round(v_cert::numeric * 100 / v_total, 1) ELSE 100 END;

  INSERT INTO compliance_snapshots
    (snapshot_date, general_compliance, active_certifications, expiring_in_60_days, expired_documents, pending_count)
  VALUES
    (v_hoje, v_pct, v_cert, v_rec, v_venc, v_pend)
  ON CONFLICT (snapshot_date) DO UPDATE SET
    general_compliance    = EXCLUDED.general_compliance,
    active_certifications = EXCLUDED.active_certifications,
    expiring_in_60_days   = EXCLUDED.expiring_in_60_days,
    expired_documents     = EXCLUDED.expired_documents,
    pending_count         = EXCLUDED.pending_count;
END;
$$;

CREATE OR REPLACE FUNCTION public.registrar_score_global(p_score numeric)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_hoje date := (now() AT TIME ZONE 'America/Sao_Paulo')::date;
BEGIN
  IF p_score IS NULL OR p_score < 0 OR p_score > 100 THEN
    RAISE EXCEPTION 'Score global fora de 0–100: %', p_score;
  END IF;

  -- garante a linha do dia (com os números de treinamentos) e só então grava o score
  PERFORM public.registrar_snapshot_conformidade();

  UPDATE compliance_snapshots
     SET overall_score = round(p_score, 2)
   WHERE snapshot_date = v_hoje;
END;
$$;

-- Snapshot diário às 23:55 de Brasília (02:55 UTC): o histórico não depende de alguém abrir o sistema
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'snapshot-conformidade-diario') THEN
    PERFORM cron.unschedule('snapshot-conformidade-diario');
  END IF;
  PERFORM cron.schedule('snapshot-conformidade-diario', '55 2 * * *', 'SELECT public.registrar_snapshot_conformidade();');
END;
$$;
