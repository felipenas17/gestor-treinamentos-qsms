-- RLS nas 8 tabelas que estavam sem proteção (alerta "RLS Disabled in Public" do Supabase).
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv).
-- Mantém o mesmo padrão das demais tabelas do app (policy allow_all_<tabela>, até o login/autenticação entrar):
-- o app continua lendo e gravando como antes, mas as tabelas deixam de ficar abertas sem RLS.
-- Idempotente.

DO $$
DECLARE
  t text;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'indicadores_ambientais',
    'residuos_registros',
    'ete_monitoramento',
    'gestao_mudancas',
    'gestao_mudancas_responsaveis',
    'gestao_mudancas_fam_items',
    'gestao_mudancas_participantes',
    'gestao_mudancas_plano_acao'
  ] LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', t);
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE schemaname = 'public' AND tablename = t AND policyname = 'allow_all_' || t) THEN
      EXECUTE format('CREATE POLICY %I ON public.%I FOR ALL USING (true) WITH CHECK (true)', 'allow_all_' || t, t);
    END IF;
  END LOOP;
END $$;
