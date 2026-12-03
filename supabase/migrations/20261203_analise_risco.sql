-- Análise de Risco (PGR / PGRO) — SMS › Gestão de Riscos › Análise de Risco (abaixo da LAAIPR)
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
-- Cria só o que é novo; não toca na LAAIPR, nos Programas SST, em Riscos e Oportunidades, no Score nem no Diagnóstico
-- (o Plano Geral Anual recebe a revisão de cada análise por 20261203_plano_anual_analise_risco.sql).
--
--   risco_analises            uma linha por documento (PGR / PGRO): local, equipe, aprovador, contexto e planilha original
--   risco_analise_revisoes    histórico de revisões (Rev 0, 1, 2…) — a mais recente define a vigência
--   risco_analise_perigos     análise preliminar + medidas: severidade × probabilidade ANTES e DEPOIS das ações
--                             (o risco é calculado pelo banco: S × P — nunca digitado)
--   risco_analise_inventario  inventário de perigos / fatores de risco (causas, controles existentes, exposição)
--   risco_analise_atribuicoes setor / função / atividade e a lista de atividades de cada documento
-- Metodologia (igual em todas as planilhas): severidade 1–5, probabilidade 1–4, risco = S × P;
--   1–4 aceitável · 5–9 moderado (exige análise de alternativas e medidas adicionais) · 10–20 inaceitável.
-- A planilha original de cada análise fica na pasta (bucket) analise-risco-docs.

CREATE TABLE IF NOT EXISTS risco_analises (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  sigla text NOT NULL CHECK (sigla IN ('PGR', 'PGRO')),
  titulo text NOT NULL,
  categoria text NOT NULL DEFAULT 'SST' CHECK (categoria IN ('SST', 'Processos')),   -- SST = saúde, segurança e meio ambiente; Processos = riscos de negócio
  local_analise text,                 -- "Local da Análise" do cabeçalho da planilha
  site text,                          -- "Site" da aba Descrição
  contexto text,                      -- descrição do contexto e do objeto de estudo
  responsaveis text,                  -- equipe que fez a análise (como está no cabeçalho)
  aprovador text,
  arquivo_url text,                   -- planilha original (bucket analise-risco-docs)
  arquivo_nome text,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sigla, titulo)
);

CREATE TABLE IF NOT EXISTS risco_analise_revisoes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  analise_id uuid NOT NULL REFERENCES risco_analises(id) ON DELETE CASCADE,
  revisao integer NOT NULL CHECK (revisao BETWEEN 0 AND 99),
  data date NOT NULL,
  descricao text,
  participantes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (analise_id, revisao)
);

CREATE TABLE IF NOT EXISTS risco_analise_perigos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  analise_id uuid NOT NULL REFERENCES risco_analises(id) ON DELETE CASCADE,
  numero integer NOT NULL CHECK (numero > 0),
  departamento text,                  -- só na análise de processos / negócio (Direção, Comercial, RH…)
  atividade text,
  perigo text NOT NULL,
  habitual boolean NOT NULL DEFAULT true,
  pessoal_exposto text,
  efeito text,                        -- efeito do perigo / risco (ou risco / oportunidade, nos processos)
  severidade smallint NOT NULL CHECK (severidade BETWEEN 1 AND 5),
  probabilidade smallint NOT NULL CHECK (probabilidade BETWEEN 1 AND 4),
  risco smallint GENERATED ALWAYS AS (severidade * probabilidade) STORED,
  medidas text,                       -- medidas de redução de risco (uma por linha ou separadas por ";")
  sev_pos smallint CHECK (sev_pos IS NULL OR sev_pos BETWEEN 1 AND 5),       -- cenário após as ações
  prob_pos smallint CHECK (prob_pos IS NULL OR prob_pos BETWEEN 1 AND 4),
  risco_pos smallint GENERATED ALWAYS AS (sev_pos * prob_pos) STORED,
  conferir text,                      -- divergência achada na planilha de origem, à espera de conferência
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (analise_id, numero)
);

CREATE TABLE IF NOT EXISTS risco_analise_inventario (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  analise_id uuid NOT NULL REFERENCES risco_analises(id) ON DELETE CASCADE,
  ordem integer NOT NULL CHECK (ordem > 0),
  perigo text NOT NULL,
  riscos_agravos text,
  causas_fonte text,
  controles_existentes text,
  populacao_exposta text,
  exposicao text,
  monitoramento text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (analise_id, ordem)
);

CREATE TABLE IF NOT EXISTS risco_analise_atribuicoes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  analise_id uuid NOT NULL REFERENCES risco_analises(id) ON DELETE CASCADE,
  ordem integer NOT NULL CHECK (ordem > 0),
  tipo text NOT NULL CHECK (tipo IN ('atribuicao', 'atividade')),   -- aba Atribuições (setor/função) ou aba Atividades (operação)
  setor text,                         -- setor (atribuição) ou operação (atividade)
  funcao text,
  atividade text,
  descricao text,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (analise_id, ordem)
);

CREATE INDEX IF NOT EXISTS idx_risco_revisoes_analise ON risco_analise_revisoes (analise_id, revisao);
CREATE INDEX IF NOT EXISTS idx_risco_perigos_analise ON risco_analise_perigos (analise_id, numero);
CREATE INDEX IF NOT EXISTS idx_risco_inventario_analise ON risco_analise_inventario (analise_id, ordem);
CREATE INDEX IF NOT EXISTS idx_risco_atribuicoes_analise ON risco_analise_atribuicoes (analise_id, ordem);

CREATE OR REPLACE FUNCTION risco_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_risco_analises_upd BEFORE UPDATE ON risco_analises FOR EACH ROW EXECUTE FUNCTION risco_set_updated_at();
CREATE OR REPLACE TRIGGER trg_risco_perigos_upd BEFORE UPDATE ON risco_analise_perigos FOR EACH ROW EXECUTE FUNCTION risco_set_updated_at();
CREATE OR REPLACE TRIGGER trg_risco_inventario_upd BEFORE UPDATE ON risco_analise_inventario FOR EACH ROW EXECUTE FUNCTION risco_set_updated_at();

ALTER TABLE risco_analises ENABLE ROW LEVEL SECURITY;
ALTER TABLE risco_analise_revisoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE risco_analise_perigos ENABLE ROW LEVEL SECURITY;
ALTER TABLE risco_analise_inventario ENABLE ROW LEVEL SECURITY;
ALTER TABLE risco_analise_atribuicoes ENABLE ROW LEVEL SECURITY;

-- mesmo padrão das demais telas (acesso aberto; as regras de quem acessa o quê entram na fase de login)
CREATE POLICY allow_all_risco_analises ON risco_analises FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_risco_analise_revisoes ON risco_analise_revisoes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_risco_analise_perigos ON risco_analise_perigos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_risco_analise_inventario ON risco_analise_inventario FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_risco_analise_atribuicoes ON risco_analise_atribuicoes FOR ALL USING (true) WITH CHECK (true);

-- ── Pasta de arquivos (mesmo padrão dos demais buckets): planilha original de cada análise e versões novas ──
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'analise-risco-docs', 'analise-risco-docs', true, 52428800,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel'
  ]
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read analise-risco-docs" ON storage.objects
  FOR SELECT USING (bucket_id = 'analise-risco-docs');
CREATE POLICY "Anon insert analise-risco-docs" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'analise-risco-docs');
CREATE POLICY "Anon update analise-risco-docs" ON storage.objects
  FOR UPDATE USING (bucket_id = 'analise-risco-docs');
