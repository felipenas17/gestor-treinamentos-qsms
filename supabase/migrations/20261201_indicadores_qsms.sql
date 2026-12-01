-- Indicadores do QSMS (FOR-TR-SMS-005-02) — SGI.
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv).
--
-- A planilha tem uma aba por indicador (ficha + gráfico + análise por trimestre). Aqui cada parte vira uma tabela:
--   indicadores            → catálogo: ficha do indicador (sobre, metodologia, responsável, data de monitoramento),
--                            meta, sentido (maior ou menor é melhor), unidade e os campos que o gestor preenche.
--   indicadores_resultados → o número de cada mês (ou do ano, mes = 0). "detalhe" guarda os campos de apoio
--                            (ex.: faturamento realizado × budget) e "meta_periodo" a meta própria do mês (ex.: combustível).
--   indicadores_analises   → o que o gestor envia por trimestre: análise, causas e avaliação de tendência.
--   indicadores_acoes      → ações definidas no trimestre (o que, prazo, responsável, status).
-- O trimestre, a tendência e o status (dentro/fora da meta) NÃO são gravados: a tela calcula na hora a partir dos meses.
-- Idempotente.

CREATE TABLE IF NOT EXISTS public.indicadores (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  ordem integer NOT NULL UNIQUE,            -- ordem das abas da planilha
  codigo text NOT NULL UNIQUE,              -- identificador curto (ex.: faturamento, tfca)
  nome text NOT NULL,
  area text NOT NULL,                       -- Comercial, Operação, Compras, Almoxarifado, Recursos Humanos, QSMS, Cleaning
  responsavel text,                         -- "Responsável pelo monitoramento" como está na ficha
  objetivo text,                            -- objetivo do SGI ao qual o indicador responde (aba Tendência), quando informado
  sobre text,                               -- SOBRE O INDICADOR
  metodologia text,
  data_monitoramento text,                  -- "Dia 5 do mês corrente", "Final de cada mês"…
  principais_acoes text,                    -- PRINCIPAIS AÇÕES PARA EVOLUÇÃO
  periodicidade text NOT NULL DEFAULT 'mensal',
  unidade text,                             -- %, L, kWh, dias, R$, un., kg/kg…
  casas_decimais integer NOT NULL DEFAULT 0,
  valor_rotulo text,                        -- nome do número principal no formulário (ex.: "Prazo médio (dias)")
  sentido text NOT NULL DEFAULT 'maior',    -- maior = quanto maior, melhor · menor = quanto menor, melhor
  meta numeric,                             -- meta numérica fixa (quando existe)
  meta_texto text,                          -- meta como escrita na ficha
  meta_variavel boolean NOT NULL DEFAULT false,   -- true: a meta muda mês a mês (indicadores_resultados.meta_periodo)
  meta_reducao_pct numeric,                 -- meta de redução em relação ao trimestre anterior (ex.: 5 = reduzir 5%)
  campos jsonb NOT NULL DEFAULT '[]'::jsonb,      -- campos de apoio: [{chave, rotulo, unidade}]
  calculo jsonb,                            -- como o número principal sai dos campos: razao_pct | soma | media
  link_tela text,                           -- tela do portal onde o dado de origem também aparece
  observacao text,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT indicadores_periodicidade_chk CHECK (periodicidade IN ('mensal','anual')),
  CONSTRAINT indicadores_sentido_chk CHECK (sentido IN ('maior','menor')),
  CONSTRAINT indicadores_casas_chk CHECK (casas_decimais BETWEEN 0 AND 6),
  CONSTRAINT indicadores_reducao_chk CHECK (meta_reducao_pct IS NULL OR meta_reducao_pct > 0)
);

CREATE TABLE IF NOT EXISTS public.indicadores_resultados (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  indicador_id uuid NOT NULL REFERENCES public.indicadores(id) ON DELETE CASCADE,
  ano integer NOT NULL,
  mes integer NOT NULL,                     -- 1 a 12; 0 = resultado do ano (indicadores anuais ou acumulado do ano)
  valor numeric,                            -- número principal (nulo quando só há contagens, ex.: turnover sem índice)
  meta_periodo numeric,                     -- meta própria deste mês (indicadores com meta variável)
  detalhe jsonb NOT NULL DEFAULT '{}'::jsonb,
  observacao text,
  enviado_por text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT indicadores_resultados_ano_chk CHECK (ano BETWEEN 2000 AND 2100),
  CONSTRAINT indicadores_resultados_mes_chk CHECK (mes BETWEEN 0 AND 12),
  CONSTRAINT indicadores_resultados_key UNIQUE (indicador_id, ano, mes)
);

CREATE TABLE IF NOT EXISTS public.indicadores_analises (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  indicador_id uuid NOT NULL REFERENCES public.indicadores(id) ON DELETE CASCADE,
  ano integer NOT NULL,
  trimestre integer NOT NULL,
  analise text,
  causas text,
  tendencia text,                           -- AVALIAÇÃO DE TENDÊNCIA escrita pelo gestor
  sem_medicao boolean NOT NULL DEFAULT false, -- trimestre sem medição (ex.: Cleaning sem contrato): conta como enviado sem números
  enviado_por text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT indicadores_analises_ano_chk CHECK (ano BETWEEN 2000 AND 2100),
  CONSTRAINT indicadores_analises_tri_chk CHECK (trimestre BETWEEN 1 AND 4),
  CONSTRAINT indicadores_analises_key UNIQUE (indicador_id, ano, trimestre)
);

CREATE TABLE IF NOT EXISTS public.indicadores_acoes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  indicador_id uuid NOT NULL REFERENCES public.indicadores(id) ON DELETE CASCADE,
  ano integer NOT NULL,
  trimestre integer NOT NULL,
  acao text NOT NULL,
  prazo date,
  responsavel text,
  status text NOT NULL DEFAULT 'Pendente',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT indicadores_acoes_ano_chk CHECK (ano BETWEEN 2000 AND 2100),
  CONSTRAINT indicadores_acoes_tri_chk CHECK (trimestre BETWEEN 1 AND 4),
  CONSTRAINT indicadores_acoes_status_chk CHECK (status IN ('Pendente','Em andamento','Concluída','Cancelada'))
);

-- bancos criados antes da coluna sem_medicao
ALTER TABLE public.indicadores_analises ADD COLUMN IF NOT EXISTS sem_medicao boolean NOT NULL DEFAULT false;

CREATE INDEX IF NOT EXISTS idx_indicadores_resultados_ind ON public.indicadores_resultados (indicador_id, ano, mes);
CREATE INDEX IF NOT EXISTS idx_indicadores_analises_ind ON public.indicadores_analises (indicador_id, ano, trimestre);
CREATE INDEX IF NOT EXISTS idx_indicadores_acoes_ind ON public.indicadores_acoes (indicador_id, ano, trimestre);

-- updated_at automático (search_path fixo, como nas demais funções de trigger do portal)
CREATE OR REPLACE FUNCTION public.indicadores_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO 'public', 'pg_temp'
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_indicadores_updated_at ON public.indicadores;
CREATE TRIGGER trg_indicadores_updated_at BEFORE UPDATE ON public.indicadores
  FOR EACH ROW EXECUTE FUNCTION public.indicadores_set_updated_at();
DROP TRIGGER IF EXISTS trg_indicadores_resultados_updated_at ON public.indicadores_resultados;
CREATE TRIGGER trg_indicadores_resultados_updated_at BEFORE UPDATE ON public.indicadores_resultados
  FOR EACH ROW EXECUTE FUNCTION public.indicadores_set_updated_at();
DROP TRIGGER IF EXISTS trg_indicadores_analises_updated_at ON public.indicadores_analises;
CREATE TRIGGER trg_indicadores_analises_updated_at BEFORE UPDATE ON public.indicadores_analises
  FOR EACH ROW EXECUTE FUNCTION public.indicadores_set_updated_at();
DROP TRIGGER IF EXISTS trg_indicadores_acoes_updated_at ON public.indicadores_acoes;
CREATE TRIGGER trg_indicadores_acoes_updated_at BEFORE UPDATE ON public.indicadores_acoes
  FOR EACH ROW EXECUTE FUNCTION public.indicadores_set_updated_at();

-- RLS: mesmo padrão das outras tabelas do portal (acesso liberado até a fase de login/permissões)
ALTER TABLE public.indicadores ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indicadores_resultados ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indicadores_analises ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.indicadores_acoes ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS allow_all_indicadores ON public.indicadores;
CREATE POLICY allow_all_indicadores ON public.indicadores FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS allow_all_indicadores_resultados ON public.indicadores_resultados;
CREATE POLICY allow_all_indicadores_resultados ON public.indicadores_resultados FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS allow_all_indicadores_analises ON public.indicadores_analises;
CREATE POLICY allow_all_indicadores_analises ON public.indicadores_analises FOR ALL USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS allow_all_indicadores_acoes ON public.indicadores_acoes;
CREATE POLICY allow_all_indicadores_acoes ON public.indicadores_acoes FOR ALL USING (true) WITH CHECK (true);
