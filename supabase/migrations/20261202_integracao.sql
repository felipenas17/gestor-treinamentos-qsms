-- Integração de novos colaboradores (Treinamentos) — turmas, lista de presença (FOR 620 01) e material dos decks
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
-- Cria só o que é novo; não toca em employees, trainings, procedures nem na Matriz (nenhum número existente muda).
--   integracao_turmas         uma linha por turma de integração (data, base, instrutores, local, duração, status)
--   integracao_participantes  quem consta na lista de presença da turma (colaborador do cadastro ou nome livre)
--   integracao_materiais      os decks de cada base (Macaé e RDO): PPTX original + PDF para abrir no navegador
--   integracao_config         dados editáveis na tela: dados do formulário, seções e carga horária, conteúdo programático
-- Arquivos ficam na pasta (bucket) integracao-docs, no mesmo padrão dos demais módulos.

CREATE TABLE IF NOT EXISTS integracao_turmas (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  data date NOT NULL,
  base text NOT NULL CHECK (base IN ('Macaé', 'RDO')),
  descricao text NOT NULL DEFAULT 'INTEGRAÇÃO',
  instrutores text NOT NULL DEFAULT 'RH / QSMS / Liderança e Equipe de Emergência',
  local text NOT NULL DEFAULT 'Tigre Participações e Coligadas',
  duracao_minutos integer NOT NULL DEFAULT 360 CHECK (duracao_minutos > 0 AND duracao_minutos <= 1440),
  status text NOT NULL DEFAULT 'Agendada' CHECK (status IN ('Agendada', 'Realizada', 'Cancelada')),
  lista_url text,                           -- lista de presença assinada (digitalizada) no Storage
  lista_nome text,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS integracao_participantes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  turma_id uuid NOT NULL REFERENCES integracao_turmas(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,   -- vazio = nome digitado, fora do cadastro
  nome text NOT NULL,
  setor_funcao text,
  presente boolean NOT NULL DEFAULT false,                         -- marcado depois da turma (assinou a lista)
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_integracao_turmas_data ON integracao_turmas (data DESC);
CREATE INDEX IF NOT EXISTS idx_integracao_part_turma ON integracao_participantes (turma_id, ordem);
CREATE INDEX IF NOT EXISTS idx_integracao_part_employee ON integracao_participantes (employee_id);
-- o mesmo colaborador não entra duas vezes na mesma turma
CREATE UNIQUE INDEX IF NOT EXISTS uq_integracao_part_turma_employee
  ON integracao_participantes (turma_id, employee_id) WHERE employee_id IS NOT NULL;

CREATE TABLE IF NOT EXISTS integracao_materiais (
  base text PRIMARY KEY CHECK (base IN ('Macaé', 'RDO')),
  titulo text NOT NULL,
  pptx_url text,
  pptx_nome text,
  pptx_atualizado_em timestamptz,
  pdf_url text,
  pdf_nome text,
  pdf_atualizado_em timestamptz,
  slides_total integer,
  slides_ocultos integer,                   -- slides que o deck esconde na apresentação (não saem no PDF)
  observacao text,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS integracao_config (
  chave text PRIMARY KEY,
  valor jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE OR REPLACE FUNCTION integracao_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_integracao_turmas_upd ON integracao_turmas;
CREATE TRIGGER trg_integracao_turmas_upd
  BEFORE UPDATE ON integracao_turmas
  FOR EACH ROW EXECUTE FUNCTION integracao_set_updated_at();
DROP TRIGGER IF EXISTS trg_integracao_materiais_upd ON integracao_materiais;
CREATE TRIGGER trg_integracao_materiais_upd
  BEFORE UPDATE ON integracao_materiais
  FOR EACH ROW EXECUTE FUNCTION integracao_set_updated_at();
DROP TRIGGER IF EXISTS trg_integracao_config_upd ON integracao_config;
CREATE TRIGGER trg_integracao_config_upd
  BEFORE UPDATE ON integracao_config
  FOR EACH ROW EXECUTE FUNCTION integracao_set_updated_at();

ALTER TABLE integracao_turmas ENABLE ROW LEVEL SECURITY;
ALTER TABLE integracao_participantes ENABLE ROW LEVEL SECURITY;
ALTER TABLE integracao_materiais ENABLE ROW LEVEL SECURITY;
ALTER TABLE integracao_config ENABLE ROW LEVEL SECURITY;

-- mesmo padrão das demais telas (acesso aberto; as regras de quem acessa o quê entram na fase de login)
CREATE POLICY allow_all_integracao_turmas ON integracao_turmas
  FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_integracao_participantes ON integracao_participantes
  FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_integracao_materiais ON integracao_materiais
  FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_integracao_config ON integracao_config
  FOR ALL USING (true) WITH CHECK (true);

-- ── Carga inicial: dados do formulário, seções (slide 2 dos decks) e conteúdo programático (lista de presença) ──
INSERT INTO integracao_config (chave, valor) VALUES
  ('formulario', jsonb_build_object(
    'codigo', 'FOR 620 01',
    'revisao', 'R01',
    'data', '26/02/2015',
    'titulo', 'Lista de Presença de Integração dos Novos Funcionários'
  )),
  ('secoes', jsonb_build_array(
    jsonb_build_object('titulo', 'Recursos Humanos',      'minutos', 90),
    jsonb_build_object('titulo', 'QSMS',                  'minutos', 180),
    jsonb_build_object('titulo', 'Equipe de Emergência',  'minutos', 60),
    jsonb_build_object('titulo', 'Liderança',             'minutos', 90),
    jsonb_build_object('titulo', 'Visita às Instalações', 'minutos', 60)
  )),
  ('conteudo', jsonb_build_object(
    'A', jsonb_build_array(
      'Visão, Missão e Valores',
      'Horários de trabalho',
      'Horários do café da manhã e almoço',
      'Dúvidas com pagamentos / VR / VT (Delcosta)',
      'Código de Ética e Conduta',
      'Compliance',
      'LGPD'
    ),
    'B', jsonb_build_array(
      'Apresentação da Política e Manual de QSMS Tigre Participações e Coligadas',
      'Objetivos e Metas de QSMS',
      'Conceitos da Qualidade',
      'Conceitos de Gestão da Qualidade',
      'Procedimentos de Operação',
      'Procedimento QSMS',
      'Ferramentas da Qualidade',
      'Check list',
      'Requisitos da Qualidade',
      'Gestão de Risco'
    ),
    'C', jsonb_build_array(
      'Segurança do Trabalho',
      'Ordem de Serviço – NR 01',
      'Política para Direito de Recusa',
      'Análise de Risco',
      'Percepção de Risco',
      'Acidente do Trabalho',
      'Incidente',
      'Ato Inseguro',
      'Condição de Insegurança',
      'CIPA',
      'Brigada de Emergência',
      'Fluxo de Produção',
      'Condições e Meio Ambiente de Trabalho',
      'Aspectos e Impactos / Perigo e Risco',
      'Equipamento de Proteção Individual – EPI',
      'Equipamento de Proteção Coletiva – EPC',
      'Movimentação de Cargas',
      'Armazenamento e Manuseio de Produtos Químicos',
      'Política Álcool e Drogas – Tiger Rentank e Clientes',
      'Política de EPI',
      'Regras de Ouro que Salvam Vidas',
      'Ambientação'
    )
  ))
ON CONFLICT (chave) DO NOTHING;

-- Os dois decks (arquivos entram depois, pelo upload na tela ou pela carga inicial)
INSERT INTO integracao_materiais (base, titulo, slides_total, slides_ocultos) VALUES
  ('Macaé', 'Integração para novos colaboradores — Macaé', 33, 10),
  ('RDO',   'Integração para novos colaboradores — Rio das Ostras (RDO)', 33, 0)
ON CONFLICT (base) DO NOTHING;

-- ── Pasta de arquivos (mesmo padrão dos demais buckets): decks, PDFs e listas assinadas ──
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'integracao-docs', 'integracao-docs', true, 52428800,
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-powerpoint',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg', 'image/png', 'image/webp'
  ]
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read integracao-docs" ON storage.objects
  FOR SELECT USING (bucket_id = 'integracao-docs');
CREATE POLICY "Anon insert integracao-docs" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'integracao-docs');
-- a tela envia o material com upsert: true
CREATE POLICY "Anon update integracao-docs" ON storage.objects
  FOR UPDATE USING (bucket_id = 'integracao-docs');
