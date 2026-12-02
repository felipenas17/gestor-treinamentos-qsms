-- Programas SST — Documentos e Laudos (PGR, PCMSO, LTCAT, laudos, planos...)
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
-- A tela já existia no portal, mas as tabelas e a pasta de arquivos nunca tinham sido criadas neste banco.
-- Cria tudo vazio; os programas entram depois, a partir da lista enviada pela Tiger.
-- O histórico (sst_program_history) é gravado pela própria tela.

CREATE TABLE IF NOT EXISTS sst_programs (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  name text NOT NULL,                       -- sigla / código (ex.: PGR)
  full_name text NOT NULL,                  -- nome completo
  category text NOT NULL DEFAULT 'Programa'
    CHECK (category IN ('Programa', 'Laudo', 'Plano', 'Controle')),
  client text,                              -- cliente / unidade (ex.: Petrobras, Clariant)
  responsible text,
  validity_start date,
  validity_end date,
  notes text,
  folder_ref text,
  file_url text,                            -- documento no Storage (sst-documents) ou link externo
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sst_program_history (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  program_id uuid NOT NULL REFERENCES sst_programs(id) ON DELETE CASCADE,
  event text NOT NULL CHECK (event IN ('create', 'update')),
  changes jsonb,                            -- { campo: { from, to } }
  note text,
  changed_by text,
  changed_at timestamptz NOT NULL DEFAULT now(),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_sst_program_history_programa
  ON sst_program_history (program_id, changed_at DESC);

CREATE OR REPLACE FUNCTION sst_programs_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sst_programs_upd ON sst_programs;
CREATE TRIGGER trg_sst_programs_upd
  BEFORE UPDATE ON sst_programs
  FOR EACH ROW EXECUTE FUNCTION sst_programs_set_updated_at();

ALTER TABLE sst_programs ENABLE ROW LEVEL SECURITY;
ALTER TABLE sst_program_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY allow_all_sst_programs ON sst_programs
  FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_sst_program_history ON sst_program_history
  FOR ALL USING (true) WITH CHECK (true);

-- Pasta de arquivos (mesmo padrão dos demais buckets do app); a tela aceita PDF, Word e imagem
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'sst-documents', 'sst-documents', true, 52428800,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg', 'image/png', 'image/webp'
  ]
)
ON CONFLICT (id) DO NOTHING;

CREATE POLICY "Public read sst-documents" ON storage.objects
  FOR SELECT USING (bucket_id = 'sst-documents');
CREATE POLICY "Anon insert sst-documents" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'sst-documents');
-- a tela envia com upsert: true
CREATE POLICY "Anon update sst-documents" ON storage.objects
  FOR UPDATE USING (bucket_id = 'sst-documents');
