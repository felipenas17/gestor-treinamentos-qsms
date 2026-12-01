-- Monitoramento e Medição — Plano de Monitoramento, Medição, Análise e Avaliação (ISO 9.1)
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)

CREATE TABLE IF NOT EXISTS monitoramento_medicao (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  ordem integer NOT NULL DEFAULT 0,
  area text NOT NULL DEFAULT 'Qualidade e gestão',
  o_que_medir text NOT NULL,
  frequencia text,
  metodo_medicao text,
  metodo_analise text,
  quando_analisar text,
  resultados text,
  quando_avaliar text,
  observacao text,
  -- false = a planilha marca "não aplicável" (a justificativa fica em observacao)
  aplicavel boolean NOT NULL DEFAULT true,
  -- tela do portal onde esse monitoramento acontece (id da aba) e indicadores ligados (indicadores.codigo)
  tela_id text,
  indicador_codigos text[] NOT NULL DEFAULT '{}',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE TABLE IF NOT EXISTS monitoramento_medicao_revisoes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  numero integer NOT NULL UNIQUE,
  descricao text NOT NULL,
  participantes text,
  data date,
  created_at timestamptz DEFAULT now()
);

CREATE OR REPLACE FUNCTION monitoramento_medicao_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_monitoramento_medicao_upd ON monitoramento_medicao;
CREATE TRIGGER trg_monitoramento_medicao_upd
  BEFORE UPDATE ON monitoramento_medicao
  FOR EACH ROW EXECUTE FUNCTION monitoramento_medicao_set_updated_at();

ALTER TABLE monitoramento_medicao ENABLE ROW LEVEL SECURITY;
ALTER TABLE monitoramento_medicao_revisoes ENABLE ROW LEVEL SECURITY;

CREATE POLICY allow_all_monitoramento_medicao ON monitoramento_medicao
  FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_monitoramento_medicao_revisoes ON monitoramento_medicao_revisoes
  FOR ALL USING (true) WITH CHECK (true);
