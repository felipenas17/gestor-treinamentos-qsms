-- Matriz de Distribuição de Documentos (FOR-TR-SMS-005-01) — SGI › Gestão de Documentos.
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv).
-- Exigência de norma: localização, controle de documentos, IDs, procedimentos, se está ativo ou não, programas,
-- análise de risco (PGRO), LAIPR, mapeamento de processos, formulários, registros externos e a metodologia de revisão.
--
-- Estrutura (espelha a planilha, uma linha por cópia distribuída):
--   matriz_documentos          → Controle de Documentos, Programas SST, Análise de Risco, LAIPR, Mapeamento e Formulários
--                                (coluna "categoria"); cada linha é uma cópia/local de distribuição, com as suas próprias datas.
--   matriz_registros_externos  → Controle de Registros Gerados Externamente
--   matriz_metodologia         → prazo de revisão por tipo de documento (Trienal / conforme cliente)
--   matriz_revisoes            → controle de revisões da própria matriz
-- A "próxima revisão" e o status (Vigente / Atenção / Crítico / Vencido) NÃO são gravados: a tela calcula na hora
-- (Rev. Atual + prazo), igual à planilha que usava TODAY().
-- Idempotente.

CREATE TABLE IF NOT EXISTS public.matriz_documentos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  categoria text NOT NULL,
  ordem integer NOT NULL,                  -- posição da linha dentro da categoria (como na planilha)
  origem text,                             -- departamento (SGI, Operações, Comercial…) / origem do programa (TR)
  modelo text,                             -- Manual, Procedimento, Instrução, Política (só no Controle de Documentos)
  codigo text NOT NULL,
  titulo text NOT NULL,
  situacao text,                           -- Ativo | Obsoleto (só no Controle de Documentos)
  tipo text,                               -- INT | EXT
  revisao integer,
  local_distribuicao text,
  rev_anterior date,
  rev_atual date,                          -- data da revisão atual (nos Programas: data de emissão)
  validade_dias integer,                   -- prazo de revisão em dias (1095 = trienal); nulo = usa a metodologia da categoria
  validade_data date,                      -- vencimento informado (Programas SST)
  num_copia integer,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT matriz_documentos_categoria_chk CHECK (categoria IN ('CONTROLE','PROGRAMA','ANALISE_RISCO','LAIPR','MAPEAMENTO','FORMULARIO')),
  CONSTRAINT matriz_documentos_situacao_chk CHECK (situacao IS NULL OR situacao IN ('Ativo','Obsoleto')),
  CONSTRAINT matriz_documentos_tipo_chk CHECK (tipo IS NULL OR tipo IN ('INT','EXT')),
  CONSTRAINT matriz_documentos_revisao_chk CHECK (revisao IS NULL OR revisao >= 0),
  CONSTRAINT matriz_documentos_validade_chk CHECK (validade_dias IS NULL OR validade_dias > 0),
  CONSTRAINT matriz_documentos_ordem_key UNIQUE (categoria, ordem)
);

CREATE INDEX IF NOT EXISTS idx_matriz_documentos_codigo ON public.matriz_documentos (codigo);
CREATE INDEX IF NOT EXISTS idx_matriz_documentos_categoria ON public.matriz_documentos (categoria, ordem);

CREATE TABLE IF NOT EXISTS public.matriz_registros_externos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  ordem integer NOT NULL UNIQUE,
  origem text,
  codigo text,
  titulo text NOT NULL,
  orgao_emissor text,
  indexacao text,                          -- Por Data, Por Funcionário, Por Produto, Por Solicitação…
  distribuicao text,
  validade_data date,
  validade_texto text,                     -- "Por atualização", "-" (quando não há data)
  retencao_texto text,                     -- como está na planilha ("05 Anos", "Tempo de permanencia do produto em estoque")
  retencao_anos integer,                   -- preenchido só quando a retenção é um número de anos
  local_rede text,
  disposicao text,                         -- Deletar | Disposição para Reciclagem | Deletar
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT matriz_registros_retencao_chk CHECK (retencao_anos IS NULL OR retencao_anos > 0)
);

CREATE TABLE IF NOT EXISTS public.matriz_metodologia (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  ordem integer NOT NULL UNIQUE,
  chave text NOT NULL UNIQUE,              -- liga a regra ao tipo de documento (ver lib/matriz-documentos.ts)
  origem text NOT NULL,                    -- Interna | Externo
  titulo text NOT NULL,
  prazo_texto text NOT NULL,               -- "Trienal" | "Conforme Atualização do Cliente"
  prazo_dias integer,                      -- 1095 quando Trienal; nulo quando depende do cliente
  created_at timestamptz DEFAULT now(),
  CONSTRAINT matriz_metodologia_prazo_chk CHECK (prazo_dias IS NULL OR prazo_dias > 0)
);

CREATE TABLE IF NOT EXISTS public.matriz_revisoes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  numero integer NOT NULL UNIQUE,          -- número da revisão da matriz
  data date NOT NULL,
  descricao text NOT NULL,                 -- o que foi revisado
  participantes text,
  created_at timestamptz DEFAULT now()
);

CREATE OR REPLACE FUNCTION public.matriz_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_matriz_documentos_upd ON public.matriz_documentos;
CREATE TRIGGER trg_matriz_documentos_upd
  BEFORE UPDATE ON public.matriz_documentos
  FOR EACH ROW EXECUTE FUNCTION public.matriz_set_updated_at();

DROP TRIGGER IF EXISTS trg_matriz_registros_externos_upd ON public.matriz_registros_externos;
CREATE TRIGGER trg_matriz_registros_externos_upd
  BEFORE UPDATE ON public.matriz_registros_externos
  FOR EACH ROW EXECUTE FUNCTION public.matriz_set_updated_at();

-- ── RLS (mesmo padrão das demais telas) ───────────────────────────────────────
ALTER TABLE public.matriz_documentos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_all_matriz_documentos ON public.matriz_documentos;
CREATE POLICY allow_all_matriz_documentos ON public.matriz_documentos FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.matriz_registros_externos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_all_matriz_registros_externos ON public.matriz_registros_externos;
CREATE POLICY allow_all_matriz_registros_externos ON public.matriz_registros_externos FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.matriz_metodologia ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_all_matriz_metodologia ON public.matriz_metodologia;
CREATE POLICY allow_all_matriz_metodologia ON public.matriz_metodologia FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.matriz_revisoes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_all_matriz_revisoes ON public.matriz_revisoes;
CREATE POLICY allow_all_matriz_revisoes ON public.matriz_revisoes FOR ALL USING (true) WITH CHECK (true);
