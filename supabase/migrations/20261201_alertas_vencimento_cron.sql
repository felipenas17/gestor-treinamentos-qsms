-- Envio diário dos alertas de vencimento (Edge Function alertas-vencimento) — 08:00 BRT = 11:00 UTC.
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv).
-- A função só responde a quem mandar a senha certa (cabeçalho x-cron-secret). A senha é gerada aqui,
-- fica na tabela app_segredos (RLS ligada e sem policy: só a função e o pg_cron enxergam) e não aparece em nenhum arquivo.
-- Sem a chave RESEND_API_KEY a função roda em modo simulado (não envia e-mail).

CREATE EXTENSION IF NOT EXISTS pg_net;
CREATE EXTENSION IF NOT EXISTS pg_cron;

CREATE TABLE IF NOT EXISTS public.app_segredos (
  chave      text PRIMARY KEY,
  valor      text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.app_segredos ENABLE ROW LEVEL SECURITY;   -- sem policy de propósito
REVOKE ALL ON public.app_segredos FROM anon, authenticated;

INSERT INTO public.app_segredos (chave, valor)
VALUES ('cron_secret', replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''))
ON CONFLICT (chave) DO NOTHING;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM cron.job WHERE jobname = 'alertas-vencimento-diario') THEN
    PERFORM cron.unschedule('alertas-vencimento-diario');
  END IF;
END $$;

SELECT cron.schedule(
  'alertas-vencimento-diario',
  '0 11 * * *',
  $job$
  SELECT net.http_post(
    url     := 'https://dayvjhlaigacrtjnpguv.supabase.co/functions/v1/alertas-vencimento',
    headers := jsonb_build_object(
                 'Content-Type', 'application/json',
                 'x-cron-secret', (SELECT valor FROM public.app_segredos WHERE chave = 'cron_secret')),
    body    := '{}'::jsonb
  );
  $job$
);
