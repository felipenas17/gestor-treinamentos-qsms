-- Plano Geral Anual — agenda do QSMS (auditorias, recertificações, calibrações etc.)
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)

CREATE TABLE IF NOT EXISTS plano_anual_eventos (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo text NOT NULL,
  categoria text NOT NULL DEFAULT 'Auditoria',
  data_inicio date NOT NULL,
  data_fim date,
  unidade text,
  responsavel text,
  status text NOT NULL DEFAULT 'Planejado',   -- Planejado | Realizado | Cancelado
  observacoes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT plano_anual_eventos_datas_ok CHECK (data_fim IS NULL OR data_fim >= data_inicio)
);

CREATE INDEX IF NOT EXISTS idx_plano_anual_eventos_data ON plano_anual_eventos (data_inicio);

CREATE OR REPLACE FUNCTION plano_anual_eventos_set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_plano_anual_eventos_upd ON plano_anual_eventos;
CREATE TRIGGER trg_plano_anual_eventos_upd
  BEFORE UPDATE ON plano_anual_eventos
  FOR EACH ROW EXECUTE FUNCTION plano_anual_eventos_set_updated_at();

ALTER TABLE plano_anual_eventos ENABLE ROW LEVEL SECURITY;
CREATE POLICY allow_all_plano_anual_eventos ON plano_anual_eventos
  FOR ALL USING (true) WITH CHECK (true);
