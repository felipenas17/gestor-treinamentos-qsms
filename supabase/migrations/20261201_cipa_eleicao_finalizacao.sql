-- CIPA · Eleição: finalizar com o arquivo do processo eleitoral.
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv).
-- A eleição continua com status planejada / em_andamento / concluida (a view plano_anual_auto não muda).
-- "Finalizada" = votação encerrada (concluida) + arquivo do processo anexado (processo_url preenchido).
-- O arquivo vai para o bucket cipa-docs (pasta eleicoes/).

ALTER TABLE public.cipa_eleicoes
  ADD COLUMN IF NOT EXISTS processo_url   text,
  ADD COLUMN IF NOT EXISTS processo_nome  text,
  ADD COLUMN IF NOT EXISTS finalizada_em  timestamptz;
