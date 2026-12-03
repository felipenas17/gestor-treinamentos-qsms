-- Gestão de Emergência — SMS › Gestão de Emergência
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
-- Cronograma (calendário), reuniões da Brigada, simulados, equipamentos de combate a incêndio, inspeções,
-- mapa de incêndio, comitê de crises e brigadistas. Cria só o que é novo; não toca em employees, trainings,
-- Matriz de Treinamentos nem no Score (o Plano Geral Anual recebe os eventos por 20261202_plano_anual_emergencia.sql).
--
--   emerg_brigadistas      equipe de emergência por unidade (colaborador do cadastro ou nome livre)
--   emerg_cenarios         cenários/hipóteses acidentais do PECIP por unidade (cobertura: treinar em no máximo 3 anos)
--   emerg_reunioes         reuniões da Brigada: data prevista (plano) x realizada, pauta, texto da ata
--   emerg_simulados        simulados: cenário, cronologia, observações, conclusão
--   emerg_presencas        presença de brigadistas em reuniões e simulados
--   emerg_acoes            ações/melhorias que saem de cada simulado
--   emerg_equipamentos     extintores, hidrantes, pontos de mangueira, canhões, kits, CMI, alarmes, contenção
--   emerg_inspecoes        inspeção periódica (checklist da Brigada) e suas linhas (emerg_inspecao_itens)
--   emerg_mapas            plantas do Mapa de Incêndio e Rota de Fuga
--   emerg_comite_membros   Comitê de Crises
--   emerg_contatos         canais e contatos de emergência (equipe interna, órgãos, hospitais, apoio)
--   emerg_anexos           atas assinadas, relatórios, fotos e documentos de referência
-- Arquivos ficam na pasta (bucket) emergencia-docs, no mesmo padrão dos demais módulos.

CREATE TABLE IF NOT EXISTS emerg_brigadistas (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  unidade text NOT NULL CHECK (unidade IN ('Macaé', 'Rio das Ostras')),
  employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,   -- vazio = nome digitado, fora do cadastro
  nome text NOT NULL,
  funcao text NOT NULL DEFAULT 'Brigadista',
  setor text,
  ativo boolean NOT NULL DEFAULT true,                            -- quem saiu fica inativo (o histórico de presença não se perde)
  ordem integer NOT NULL DEFAULT 0,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS emerg_cenarios (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  unidade text NOT NULL CHECK (unidade IN ('Macaé', 'Rio das Ostras')),
  nome text NOT NULL,
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (unidade, nome)
);

CREATE TABLE IF NOT EXISTS emerg_reunioes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  unidade text NOT NULL CHECK (unidade IN ('Macaé', 'Rio das Ostras')),
  ordem_plano integer CHECK (ordem_plano IS NULL OR ordem_plano BETWEEN 1 AND 60),   -- nº da reunião no cronograma do ano (1ª..12ª)
  numero_ata integer CHECK (numero_ata IS NULL OR numero_ata BETWEEN 1 AND 999),     -- nº que sai impresso na ata (editável)
  data_prevista date,
  data_realizada date,
  hora_inicio time,
  hora_fim time,
  local text,
  pauta text,                                  -- um assunto por linha
  relato text,                                 -- texto da ata (vazio = a tela monta o texto no modelo da ata)
  status text NOT NULL DEFAULT 'Planejada' CHECK (status IN ('Planejada', 'Realizada', 'Cancelada')),
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (data_prevista IS NOT NULL OR data_realizada IS NOT NULL),
  CHECK (status <> 'Realizada' OR data_realizada IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS emerg_simulados (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  unidade text NOT NULL CHECK (unidade IN ('Macaé', 'Rio das Ostras', 'Macaé e Rio das Ostras')),
  tema text NOT NULL,                          -- NR 33, NR 35, Manipulação de Químicos, Incêndio / Explosão...
  titulo text,                                 -- descrição do evento simulado (a primeira frase do relatório)
  cenario_ids uuid[] NOT NULL DEFAULT '{}',    -- cenários do PECIP que o simulado exercita (cobertura de 3 anos)
  data_prevista date,
  data_realizada date,
  local_evento text,
  responsavel text NOT NULL DEFAULT 'José Hugo Corrêa',
  cargo_responsavel text NOT NULL DEFAULT 'Técnico de Segurança do Trabalho',
  equipes_avaliadas text,
  objetivos text,                              -- um por linha
  cronologia jsonb NOT NULL DEFAULT '[]'::jsonb,   -- [{ "hora": "14:00", "texto": "..." }]
  tempo_total_min integer CHECK (tempo_total_min IS NULL OR tempo_total_min BETWEEN 0 AND 1440),   -- vazio = última hora - primeira hora
  nota_tempo text,                             -- nota impressa abaixo do tempo total (ambulância, contrato...)
  observacoes text,                            -- "## Título" abre um bloco; "- item" é um ponto
  conclusao text,
  status text NOT NULL DEFAULT 'Planejado' CHECK (status IN ('Planejado', 'Realizado', 'Cancelado')),
  notas text,                                  -- anotações internas (não saem no relatório)
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK (data_prevista IS NOT NULL OR data_realizada IS NOT NULL),
  CHECK (status <> 'Realizado' OR data_realizada IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS emerg_presencas (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  reuniao_id uuid REFERENCES emerg_reunioes(id) ON DELETE CASCADE,
  simulado_id uuid REFERENCES emerg_simulados(id) ON DELETE CASCADE,
  brigadista_id uuid NOT NULL REFERENCES emerg_brigadistas(id) ON DELETE CASCADE,
  situacao text NOT NULL CHECK (situacao IN ('Presente', 'Ausente', 'Férias', 'Justificado')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  CHECK ((reuniao_id IS NOT NULL AND simulado_id IS NULL) OR (reuniao_id IS NULL AND simulado_id IS NOT NULL)),
  UNIQUE (reuniao_id, brigadista_id),
  UNIQUE (simulado_id, brigadista_id)
);

CREATE TABLE IF NOT EXISTS emerg_acoes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  simulado_id uuid NOT NULL REFERENCES emerg_simulados(id) ON DELETE CASCADE,
  descricao text NOT NULL,                     -- itens em linhas seguintes viram lista no relatório
  responsavel text,
  prazo date,
  status text NOT NULL DEFAULT 'Aberta' CHECK (status IN ('Aberta', 'Concluída')),
  concluida_em date,
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS emerg_equipamentos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  unidade text NOT NULL CHECK (unidade IN ('Macaé', 'Rio das Ostras')),
  categoria text NOT NULL CHECK (categoria IN (
    'Extintor', 'Hidrante', 'Ponto de mangueira', 'Canhão monitor (LGE)', 'Kit ambiental',
    'Casa de bombas (CMI)', 'Alarme / sirene', 'Contenção'
  )),
  local text NOT NULL,
  tipo text,                                   -- agente do extintor (CO₂, PQS, Água pressurizada, Pó ABC)
  capacidade text,                             -- 6 kg, 10 L, 60 L...
  quantidade integer NOT NULL DEFAULT 1 CHECK (quantidade BETWEEN 1 AND 9999),
  detalhe text,                                -- mangueiras, bombas, conteúdo do kit...
  identificacao text,                          -- nº do cilindro / selo / patrimônio (quando a linha é uma unidade só)
  situacao text NOT NULL DEFAULT 'A conferir' CHECK (situacao IN ('A conferir', 'Conforme', 'Não conforme', 'Em manutenção')),
  ultima_inspecao date,
  validade_recarga date,                       -- validade da recarga (extintor) / do teste das mangueiras
  validade_teste date,                         -- teste hidrostático
  fonte text,
  observacoes text,
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS emerg_inspecoes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  unidade text NOT NULL CHECK (unidade IN ('Macaé', 'Rio das Ostras')),
  data date NOT NULL,
  responsavel text,
  status text NOT NULL DEFAULT 'Em andamento' CHECK (status IN ('Em andamento', 'Concluída')),
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS emerg_inspecao_itens (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  inspecao_id uuid NOT NULL REFERENCES emerg_inspecoes(id) ON DELETE CASCADE,
  equipamento_id uuid REFERENCES emerg_equipamentos(id) ON DELETE SET NULL,
  descricao text NOT NULL,                     -- retrato do equipamento no dia da inspeção
  resultado text CHECK (resultado IS NULL OR resultado IN ('Conforme', 'Não conforme', 'Não se aplica')),
  observacao text,
  ordem integer NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS emerg_mapas (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  unidade text NOT NULL CHECK (unidade IN ('Macaé', 'Rio das Ostras')),
  nome text NOT NULL,
  ordem integer NOT NULL DEFAULT 0,
  imagem_url text NOT NULL,
  arquivo_nome text,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS emerg_comite_membros (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  nome text NOT NULL,
  cargo text,
  papel text,                                  -- coordenador, comunicação externa, jurídico...
  contato text,
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS emerg_contatos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  categoria text NOT NULL CHECK (categoria IN ('Equipe interna', 'Órgão externo', 'Hospital', 'Apoio e resgate')),
  unidade text NOT NULL CHECK (unidade IN ('Macaé', 'Rio das Ostras', 'Todas')),
  nome text NOT NULL,
  funcao text,
  telefone text,
  observacoes text,
  ordem integer NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS emerg_anexos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  reuniao_id uuid REFERENCES emerg_reunioes(id) ON DELETE CASCADE,
  simulado_id uuid REFERENCES emerg_simulados(id) ON DELETE CASCADE,
  tipo text NOT NULL CHECK (tipo IN ('Ata assinada', 'Relatório', 'Foto', 'Documento')),
  nome text NOT NULL,
  url text NOT NULL,
  tamanho_bytes bigint,
  created_at timestamptz NOT NULL DEFAULT now(),
  CHECK (reuniao_id IS NULL OR simulado_id IS NULL)       -- os dois vazios = documento de referência da pasta
);

CREATE INDEX IF NOT EXISTS idx_emerg_brigadistas_unidade ON emerg_brigadistas (unidade, ordem);
CREATE INDEX IF NOT EXISTS idx_emerg_brigadistas_employee ON emerg_brigadistas (employee_id);
CREATE INDEX IF NOT EXISTS idx_emerg_reunioes_datas ON emerg_reunioes (data_prevista, data_realizada);
CREATE INDEX IF NOT EXISTS idx_emerg_simulados_datas ON emerg_simulados (data_prevista, data_realizada);
CREATE INDEX IF NOT EXISTS idx_emerg_presencas_reuniao ON emerg_presencas (reuniao_id);
CREATE INDEX IF NOT EXISTS idx_emerg_presencas_simulado ON emerg_presencas (simulado_id);
CREATE INDEX IF NOT EXISTS idx_emerg_presencas_brigadista ON emerg_presencas (brigadista_id);
CREATE INDEX IF NOT EXISTS idx_emerg_acoes_simulado ON emerg_acoes (simulado_id);
CREATE INDEX IF NOT EXISTS idx_emerg_equip_unidade ON emerg_equipamentos (unidade, categoria, ordem);
CREATE INDEX IF NOT EXISTS idx_emerg_inspecoes_unidade ON emerg_inspecoes (unidade, data);
CREATE INDEX IF NOT EXISTS idx_emerg_inspecao_itens_inspecao ON emerg_inspecao_itens (inspecao_id, ordem);
CREATE INDEX IF NOT EXISTS idx_emerg_inspecao_itens_equip ON emerg_inspecao_itens (equipamento_id);
CREATE INDEX IF NOT EXISTS idx_emerg_anexos_reuniao ON emerg_anexos (reuniao_id);
CREATE INDEX IF NOT EXISTS idx_emerg_anexos_simulado ON emerg_anexos (simulado_id);

CREATE OR REPLACE FUNCTION emerg_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_emerg_brigadistas_upd BEFORE UPDATE ON emerg_brigadistas FOR EACH ROW EXECUTE FUNCTION emerg_set_updated_at();
CREATE OR REPLACE TRIGGER trg_emerg_reunioes_upd BEFORE UPDATE ON emerg_reunioes FOR EACH ROW EXECUTE FUNCTION emerg_set_updated_at();
CREATE OR REPLACE TRIGGER trg_emerg_simulados_upd BEFORE UPDATE ON emerg_simulados FOR EACH ROW EXECUTE FUNCTION emerg_set_updated_at();
CREATE OR REPLACE TRIGGER trg_emerg_presencas_upd BEFORE UPDATE ON emerg_presencas FOR EACH ROW EXECUTE FUNCTION emerg_set_updated_at();
CREATE OR REPLACE TRIGGER trg_emerg_acoes_upd BEFORE UPDATE ON emerg_acoes FOR EACH ROW EXECUTE FUNCTION emerg_set_updated_at();
CREATE OR REPLACE TRIGGER trg_emerg_equipamentos_upd BEFORE UPDATE ON emerg_equipamentos FOR EACH ROW EXECUTE FUNCTION emerg_set_updated_at();
CREATE OR REPLACE TRIGGER trg_emerg_inspecoes_upd BEFORE UPDATE ON emerg_inspecoes FOR EACH ROW EXECUTE FUNCTION emerg_set_updated_at();
CREATE OR REPLACE TRIGGER trg_emerg_mapas_upd BEFORE UPDATE ON emerg_mapas FOR EACH ROW EXECUTE FUNCTION emerg_set_updated_at();
CREATE OR REPLACE TRIGGER trg_emerg_comite_upd BEFORE UPDATE ON emerg_comite_membros FOR EACH ROW EXECUTE FUNCTION emerg_set_updated_at();
CREATE OR REPLACE TRIGGER trg_emerg_contatos_upd BEFORE UPDATE ON emerg_contatos FOR EACH ROW EXECUTE FUNCTION emerg_set_updated_at();

ALTER TABLE emerg_brigadistas ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_cenarios ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_reunioes ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_simulados ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_presencas ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_acoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_equipamentos ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_inspecoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_inspecao_itens ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_mapas ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_comite_membros ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_contatos ENABLE ROW LEVEL SECURITY;
ALTER TABLE emerg_anexos ENABLE ROW LEVEL SECURITY;

-- mesmo padrão das demais telas (acesso aberto; as regras de quem acessa o quê entram na fase de login)
CREATE POLICY allow_all_emerg_brigadistas ON emerg_brigadistas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_cenarios ON emerg_cenarios FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_reunioes ON emerg_reunioes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_simulados ON emerg_simulados FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_presencas ON emerg_presencas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_acoes ON emerg_acoes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_equipamentos ON emerg_equipamentos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_inspecoes ON emerg_inspecoes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_inspecao_itens ON emerg_inspecao_itens FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_mapas ON emerg_mapas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_comite_membros ON emerg_comite_membros FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_contatos ON emerg_contatos FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_emerg_anexos ON emerg_anexos FOR ALL USING (true) WITH CHECK (true);

-- ── Pasta de arquivos (mesmo padrão dos demais buckets): atas assinadas, relatórios, fotos, plantas ──
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'emergencia-docs', 'emergencia-docs', true, 52428800,
  ARRAY[
    'application/pdf',
    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
    'application/vnd.ms-powerpoint',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'application/vnd.ms-excel',
    'image/jpeg', 'image/png', 'image/webp'
  ]
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read emergencia-docs" ON storage.objects
  FOR SELECT USING (bucket_id = 'emergencia-docs');
CREATE POLICY "Anon insert emergencia-docs" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'emergencia-docs');
-- a tela envia as plantas com upsert: true
CREATE POLICY "Anon update emergencia-docs" ON storage.objects
  FOR UPDATE USING (bucket_id = 'emergencia-docs');
