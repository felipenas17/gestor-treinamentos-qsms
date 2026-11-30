-- Auditoria Interna — Plano Anual da Auditoria e Relatórios da Auditoria
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
--
-- auditoria_plano      → programa de auditorias (o que será auditado, quando, por quem)
-- auditoria_relatorios → resultado de cada auditoria (constatações + arquivo do relatório)
--
-- O ano de cada registro é sempre o da data (data_inicio / data_auditoria): não há coluna "ano".
-- As duas tabelas alimentam o Plano Geral Anual pela view plano_anual_auto
-- (ver 20261130_plano_anual_auto.sql). Este arquivo precisa rodar ANTES daquele.

-- ── Plano anual ───────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS auditoria_plano (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo text NOT NULL,                              -- processo / área / sistema auditado
  escopo text,                                       -- detalhamento do escopo
  normas text[] NOT NULL DEFAULT '{}',               -- ISO 9001 | ISO 14001 | ISO 45001 | Requisitos Legais | Outra
  tipo text NOT NULL DEFAULT 'Programada',           -- Programada | Extraordinária | Acompanhamento
  unidade text,                                      -- Macaé | Rio das Ostras | Macaé e Rio das Ostras | NULL
  auditor_lider text,
  equipe text,
  data_inicio date NOT NULL,
  data_fim date,
  status text NOT NULL DEFAULT 'Planejada',          -- Planejada | Em andamento | Concluída | Cancelada
  observacoes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT auditoria_plano_status_chk CHECK (status IN ('Planejada', 'Em andamento', 'Concluída', 'Cancelada')),
  CONSTRAINT auditoria_plano_periodo_chk CHECK (data_fim IS NULL OR data_fim >= data_inicio)
);

-- ── Relatórios ────────────────────────────────────────────────────────────────
CREATE TABLE IF NOT EXISTS auditoria_relatorios (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  plano_id uuid REFERENCES auditoria_plano(id) ON DELETE SET NULL,  -- opcional: item do plano que originou
  titulo text NOT NULL,
  data_auditoria date NOT NULL,
  data_fim date,
  unidade text,
  normas text[] NOT NULL DEFAULT '{}',
  escopo text,
  auditor_lider text,
  equipe text,
  conclusao text,                                    -- parecer geral da auditoria
  qtd_nc_maior integer NOT NULL DEFAULT 0,
  qtd_nc_menor integer NOT NULL DEFAULT 0,
  qtd_observacao integer NOT NULL DEFAULT 0,
  qtd_oportunidade integer NOT NULL DEFAULT 0,       -- oportunidades de melhoria
  qtd_ponto_forte integer NOT NULL DEFAULT 0,
  arquivo_url text,
  arquivo_nome text,
  tamanho_bytes bigint,
  observacoes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT auditoria_relatorios_periodo_chk CHECK (data_fim IS NULL OR data_fim >= data_auditoria),
  CONSTRAINT auditoria_relatorios_qtd_chk CHECK (
    qtd_nc_maior >= 0 AND qtd_nc_menor >= 0 AND qtd_observacao >= 0
    AND qtd_oportunidade >= 0 AND qtd_ponto_forte >= 0
  )
);

CREATE INDEX IF NOT EXISTS idx_auditoria_relatorios_plano ON auditoria_relatorios (plano_id);

-- ── updated_at ────────────────────────────────────────────────────────────────
CREATE OR REPLACE FUNCTION auditoria_interna_set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_auditoria_plano_upd ON auditoria_plano;
CREATE TRIGGER trg_auditoria_plano_upd
  BEFORE UPDATE ON auditoria_plano
  FOR EACH ROW EXECUTE FUNCTION auditoria_interna_set_updated_at();

DROP TRIGGER IF EXISTS trg_auditoria_relatorios_upd ON auditoria_relatorios;
CREATE TRIGGER trg_auditoria_relatorios_upd
  BEFORE UPDATE ON auditoria_relatorios
  FOR EACH ROW EXECUTE FUNCTION auditoria_interna_set_updated_at();

-- ── RLS (mesmo padrão das demais telas) ───────────────────────────────────────
ALTER TABLE auditoria_plano ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_all_auditoria_plano ON auditoria_plano;
CREATE POLICY allow_all_auditoria_plano ON auditoria_plano
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE auditoria_relatorios ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_all_auditoria_relatorios ON auditoria_relatorios;
CREATE POLICY allow_all_auditoria_relatorios ON auditoria_relatorios
  FOR ALL USING (true) WITH CHECK (true);

-- ── Bucket dos arquivos dos relatórios (PDF ou Word) ──────────────────────────
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'auditoria-relatorios', 'auditoria-relatorios', true, 52428800,
  ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ]
)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Public read auditoria-relatorios" ON storage.objects;
CREATE POLICY "Public read auditoria-relatorios" ON storage.objects
  FOR SELECT USING (bucket_id = 'auditoria-relatorios');
DROP POLICY IF EXISTS "Anon insert auditoria-relatorios" ON storage.objects;
CREATE POLICY "Anon insert auditoria-relatorios" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'auditoria-relatorios');
