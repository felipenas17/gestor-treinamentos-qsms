-- SESMT — dimensionamento (NR-4, Anexo II, Portaria MTP 2.318/2022).
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv).
-- Uma linha por estabelecimento/base: CNAE, grau de risco (GR), nº de funcionários, se o SESMT é aplicável e a evidência (arquivos).
-- "aplicavel" é calculado pelo banco (coluna gerada), então nunca fica diferente da regra:
--   GR 1 e 2 → a partir de 501 trabalhadores · GR 3 → a partir de 101 · GR 4 → a partir de 50.
-- Idempotente.

CREATE TABLE IF NOT EXISTS public.sesmt_dimensionamento (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  estabelecimento text NOT NULL,
  cnpj text,
  cnae text NOT NULL,                       -- 0000-0/00
  cnae_descricao text,
  grau_risco smallint NOT NULL CHECK (grau_risco BETWEEN 1 AND 4),
  num_funcionarios integer NOT NULL CHECK (num_funcionarios >= 0),
  aplicavel boolean GENERATED ALWAYS AS (
    num_funcionarios >= CASE WHEN grau_risco IN (1, 2) THEN 501 WHEN grau_risco = 3 THEN 101 ELSE 50 END
  ) STORED,
  data_referencia date NOT NULL DEFAULT CURRENT_DATE,   -- data da contagem de funcionários
  observacoes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT sesmt_cnae_chk CHECK (cnae ~ '^\d{4}-\d/\d{2}$')
);

CREATE TABLE IF NOT EXISTS public.sesmt_evidencias (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  dimensionamento_id uuid NOT NULL REFERENCES public.sesmt_dimensionamento(id) ON DELETE CASCADE,
  nome text NOT NULL,                       -- nome mostrado na tela
  storage_path text NOT NULL,               -- caminho no bucket sesmt-evidencias
  mime text,
  tamanho_bytes bigint,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT sesmt_evidencias_path_key UNIQUE (storage_path)
);

CREATE INDEX IF NOT EXISTS idx_sesmt_evidencias_dim ON public.sesmt_evidencias (dimensionamento_id);

CREATE OR REPLACE FUNCTION public.sesmt_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_sesmt_dimensionamento_upd ON public.sesmt_dimensionamento;
CREATE TRIGGER trg_sesmt_dimensionamento_upd
  BEFORE UPDATE ON public.sesmt_dimensionamento
  FOR EACH ROW EXECUTE FUNCTION public.sesmt_set_updated_at();

-- ── RLS (mesmo padrão das demais telas) ───────────────────────────────────────
ALTER TABLE public.sesmt_dimensionamento ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_all_sesmt_dimensionamento ON public.sesmt_dimensionamento;
CREATE POLICY allow_all_sesmt_dimensionamento ON public.sesmt_dimensionamento
  FOR ALL USING (true) WITH CHECK (true);

ALTER TABLE public.sesmt_evidencias ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS allow_all_sesmt_evidencias ON public.sesmt_evidencias;
CREATE POLICY allow_all_sesmt_evidencias ON public.sesmt_evidencias
  FOR ALL USING (true) WITH CHECK (true);

-- ── Bucket PRIVADO das evidências (a tela abre os arquivos com link assinado) ──
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'sesmt-evidencias', 'sesmt-evidencias', false, 52428800,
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

DROP POLICY IF EXISTS "Anon read sesmt-evidencias" ON storage.objects;
CREATE POLICY "Anon read sesmt-evidencias" ON storage.objects
  FOR SELECT USING (bucket_id = 'sesmt-evidencias');
DROP POLICY IF EXISTS "Anon insert sesmt-evidencias" ON storage.objects;
CREATE POLICY "Anon insert sesmt-evidencias" ON storage.objects
  FOR INSERT WITH CHECK (bucket_id = 'sesmt-evidencias');
DROP POLICY IF EXISTS "Anon delete sesmt-evidencias" ON storage.objects;
CREATE POLICY "Anon delete sesmt-evidencias" ON storage.objects
  FOR DELETE USING (bucket_id = 'sesmt-evidencias');
