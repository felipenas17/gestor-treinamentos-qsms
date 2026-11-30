-- REM — Resumo Estatístico Mensal (base dos indicadores TFCA / TFSA / TG)
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
-- A tela de TFCA/TFSA já lia/gravava nesta tabela, mas ela nunca foi criada neste projeto.
-- Um registro por base (site) por mês.

CREATE TABLE IF NOT EXISTS accident_rem (
  id                  uuid        DEFAULT gen_random_uuid() PRIMARY KEY,
  site                text        NOT NULL CHECK (site IN ('Macaé', 'RDO', 'CS', 'DCX')),
  year                integer     NOT NULL CHECK (year BETWEEN 2000 AND 2100),
  month               integer     NOT NULL CHECK (month BETWEEN 1 AND 12),
  num_func_tr         integer     NOT NULL DEFAULT 0 CHECK (num_func_tr >= 0),
  num_func_terceiros  integer     NOT NULL DEFAULT 0 CHECK (num_func_terceiros >= 0),
  hher_tr             numeric     NOT NULL DEFAULT 0 CHECK (hher_tr >= 0),   -- horas-homem de exposição ao risco
  acidentes_tr        integer     NOT NULL DEFAULT 0 CHECK (acidentes_tr >= 0),        -- com afastamento (próprios)
  acidentes_terceiros integer     NOT NULL DEFAULT 0 CHECK (acidentes_terceiros >= 0), -- com afastamento (terceiros)
  sem_afastamento     integer     NOT NULL DEFAULT 0 CHECK (sem_afastamento >= 0),
  impacto_ambiental   integer     NOT NULL DEFAULT 0 CHECK (impacto_ambiental >= 0),
  perda_material      integer     NOT NULL DEFAULT 0 CHECK (perda_material >= 0),
  incidente           integer     NOT NULL DEFAULT 0 CHECK (incidente >= 0),           -- quase-acidente
  dias_perdidos       integer     NOT NULL DEFAULT 0 CHECK (dias_perdidos >= 0),
  dias_debitados      integer     NOT NULL DEFAULT 0 CHECK (dias_debitados >= 0),
  changed_by          text        NOT NULL DEFAULT 'Portal',
  created_at          timestamptz DEFAULT now(),
  updated_at          timestamptz DEFAULT now(),
  CONSTRAINT accident_rem_site_ano_mes_key UNIQUE (site, year, month)
);

CREATE OR REPLACE FUNCTION accident_rem_set_updated_at()
RETURNS trigger AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trg_accident_rem_upd ON accident_rem;
CREATE TRIGGER trg_accident_rem_upd
  BEFORE UPDATE ON accident_rem
  FOR EACH ROW EXECUTE FUNCTION accident_rem_set_updated_at();

ALTER TABLE accident_rem ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS allow_all_accident_rem ON accident_rem;
CREATE POLICY allow_all_accident_rem ON accident_rem
  FOR ALL USING (true) WITH CHECK (true);
