-- Gestão de Incidentes e Alertas de SMS (SMS / Incidentes · Desvios)
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
--
-- incidentes  → registro de acidentes/incidentes (padrão da planilha "Gestão de Acidentes",
--               aba REGISTRO) + dados da CAT, da investigação (CIIA) e da ação corretiva
-- alertas_sms → Alertas de SMS (FOR-TR-SMS-004), com ou sem incidente de origem
-- sms_anexos  → arquivos de cada incidente/alerta (CAT, atestado, fotos, ata da CIIA, alerta em PDF…)
--
-- O ano e o mês de cada incidente são sempre os da data_ocorrencia (não há colunas "ano"/"mês").
-- Por segurança, CPF e CID (dados de saúde) NÃO são gravados em colunas: ficam só nos
-- documentos anexados, no bucket privado "incidentes-anexos".
--
-- Os incidentes em aberto (prazo da ação, verificação de eficácia) e as reuniões da CIIA
-- alimentam o Plano Geral Anual pela view plano_anual_auto (ver 20261130_plano_anual_incidentes.sql).

-- ── Incidentes ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS incidentes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  numero text NOT NULL,                              -- NNN/AAAA (numeração reinicia a cada ano)
  data_ocorrencia date NOT NULL,
  hora_ocorrencia time,
  descricao text NOT NULL,
  origem text NOT NULL DEFAULT 'Próprio',            -- Próprio | Terceiro | Cliente
  tipo text NOT NULL,                                -- Pessoal | Material | Ambiental | Trajeto
  agente_lesao text,
  parte_afetada text,
  lateralidade text,                                 -- Direita | Esquerda
  dias_afastamento integer NOT NULL DEFAULT 0,
  colaborador_nome text,                             -- "Terceiro" quando não há pessoa identificada
  empregador text,                                   -- razão social do empregador (da CAT)
  site text NOT NULL,                                -- Macaé | RDO | CS | DCX (mesmas bases do REM)
  setor text,
  local_acidente text,
  sexo text,                                         -- M | F
  turno text,                                        -- Manhã | Tarde | Noite
  cat_emitida boolean NOT NULL DEFAULT false,
  cat_data_registro date,                            -- data em que a CAT foi recebida no eSocial
  cat_numero text,                                   -- nº da CAT / recibo do evento no eSocial
  acao_corretiva text,
  responsavel_acao text,
  prazo_acao date,
  data_eficacia date,                                -- data da verificação de eficácia
  status_eficacia text NOT NULL DEFAULT 'Pendente',  -- Pendente | Eficaz | Não eficaz
  status text NOT NULL DEFAULT 'Em tratamento',      -- Em tratamento | Concluído
  ciia_data date,                                    -- reunião da CIIA (investigação)
  ciia_horario text,
  ciia_participantes text,
  ciia_resumo text,
  observacoes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT incidentes_numero_key UNIQUE (numero),
  CONSTRAINT incidentes_numero_chk CHECK (numero ~ '^\d{3}/\d{4}$'),
  CONSTRAINT incidentes_origem_chk CHECK (origem IN ('Próprio', 'Terceiro', 'Cliente')),
  CONSTRAINT incidentes_tipo_chk CHECK (tipo IN ('Pessoal', 'Material', 'Ambiental', 'Trajeto')),
  CONSTRAINT incidentes_site_chk CHECK (site IN ('Macaé', 'RDO', 'CS', 'DCX')),
  CONSTRAINT incidentes_sexo_chk CHECK (sexo IS NULL OR sexo IN ('M', 'F')),
  CONSTRAINT incidentes_turno_chk CHECK (turno IS NULL OR turno IN ('Manhã', 'Tarde', 'Noite')),
  CONSTRAINT incidentes_lateralidade_chk CHECK (lateralidade IS NULL OR lateralidade IN ('Direita', 'Esquerda')),
  CONSTRAINT incidentes_dias_chk CHECK (dias_afastamento >= 0),
  CONSTRAINT incidentes_status_chk CHECK (status IN ('Em tratamento', 'Concluído')),
  CONSTRAINT incidentes_eficacia_chk CHECK (status_eficacia IN ('Pendente', 'Eficaz', 'Não eficaz'))
);

CREATE INDEX IF NOT EXISTS idx_incidentes_data ON incidentes (data_ocorrencia DESC);
CREATE INDEX IF NOT EXISTS idx_incidentes_site ON incidentes (site);

-- ── Alertas de SMS ────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS alertas_sms (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  numero text NOT NULL,                              -- NNN/AAAA
  data_emissao date NOT NULL,
  titulo text NOT NULL,
  tipo text NOT NULL DEFAULT 'Incidente interno',    -- Incidente interno | Incidente externo | Preventivo
  incidente_id uuid REFERENCES incidentes(id) ON DELETE SET NULL,  -- incidente de origem (se houver)
  descricao text,
  causas_imediatas text,
  recomendacoes text,
  recomendacoes_adicionais text,
  impactos_riscos text,
  emissor text NOT NULL DEFAULT 'QSMS / CIPA',
  formulario text NOT NULL DEFAULT 'FOR-TR-SMS-004',
  observacoes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT alertas_sms_numero_key UNIQUE (numero),
  CONSTRAINT alertas_sms_numero_chk CHECK (numero ~ '^\d{3}/\d{4}$'),
  CONSTRAINT alertas_sms_tipo_chk CHECK (tipo IN ('Incidente interno', 'Incidente externo', 'Preventivo'))
);

CREATE INDEX IF NOT EXISTS idx_alertas_sms_data ON alertas_sms (data_emissao DESC);
CREATE INDEX IF NOT EXISTS idx_alertas_sms_incidente ON alertas_sms (incidente_id);

-- ── Anexos (incidentes e alertas) ─────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS sms_anexos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  incidente_id uuid REFERENCES incidentes(id) ON DELETE CASCADE,
  alerta_id uuid REFERENCES alertas_sms(id) ON DELETE CASCADE,
  categoria text NOT NULL DEFAULT 'Outro',
  nome text NOT NULL,                                -- nome mostrado na tela
  storage_path text NOT NULL,                        -- caminho no bucket incidentes-anexos
  mime text,
  tamanho_bytes bigint,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT sms_anexos_dono_chk CHECK ((incidente_id IS NOT NULL)::int + (alerta_id IS NOT NULL)::int = 1),
  CONSTRAINT sms_anexos_categoria_chk CHECK (categoria IN (
    'CAT', 'Formulário CAT', 'Atestado', 'Liberação médica', 'CIIA', 'Lista de presença',
    'Relatório de investigação', 'Foto', 'Alerta', 'Outro'
  )),
  CONSTRAINT sms_anexos_path_key UNIQUE (storage_path)
);

CREATE INDEX IF NOT EXISTS idx_sms_anexos_incidente ON sms_anexos (incidente_id);
CREATE INDEX IF NOT EXISTS idx_sms_anexos_alerta ON sms_anexos (alerta_id);

-- ── updated_at ────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION incidentes_set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_incidentes_upd ON incidentes;
CREATE TRIGGER trg_incidentes_upd
  BEFORE UPDATE ON incidentes
  FOR EACH ROW EXECUTE FUNCTION incidentes_set_updated_at();

DROP TRIGGER IF EXISTS trg_alertas_sms_upd ON alertas_sms;
CREATE TRIGGER trg_alertas_sms_upd
  BEFORE UPDATE ON alertas_sms
  FOR EACH ROW EXECUTE FUNCTION incidentes_set_updated_at();

-- ── RLS (mesmo padrão das demais telas) ───────────────────────────────────────
ALTER TABLE incidentes ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_all_incidentes ON incidentes;
CREATE POLICY allow_all_incidentes ON incidentes
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE alertas_sms ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_all_alertas_sms ON alertas_sms;
CREATE POLICY allow_all_alertas_sms ON alertas_sms
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE sms_anexos ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_all_sms_anexos ON sms_anexos;
CREATE POLICY allow_all_sms_anexos ON sms_anexos
  FOR ALL USING (true) WITH CHECK (true);

-- ── Bucket PRIVADO dos anexos (CAT e atestado têm CPF e dados de saúde) ───────
-- Sem URL pública: a tela abre os arquivos com link assinado de curta duração.
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'incidentes-anexos', 'incidentes-anexos', false, 52428800,
  ARRAY[
    'application/pdf',
    'image/jpeg',
    'image/png',
    'image/webp',
    'image/heic',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Anon read incidentes-anexos" ON storage.objects;
CREATE POLICY "Anon read incidentes-anexos" ON storage.objects
  FOR SELECT USING (bucket_id = 'incidentes-anexos');
DROP POLICY IF EXISTS "Anon insert incidentes-anexos" ON storage.objects;
CREATE POLICY "Anon insert incidentes-anexos" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'incidentes-anexos');
DROP POLICY IF EXISTS "Anon delete incidentes-anexos" ON storage.objects;
CREATE POLICY "Anon delete incidentes-anexos" ON storage.objects
  FOR DELETE USING (bucket_id = 'incidentes-anexos');
