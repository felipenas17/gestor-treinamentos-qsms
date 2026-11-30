-- Renomeia o título da origem 'obrigacoes' no Plano Geral Anual: "Prazo legal:" -> "Condicionante:"
-- (Obrigações Legais passou a se chamar Condicionantes). Só muda o texto do título;
-- as demais origens permanecem idênticas (verificado por fingerprint md5 dentro do bloco).
DO $$
DECLARE
  d text;
  antes text;
  depois text;
BEGIN
  SELECT string_agg(origem || '=' || fp, ',' ORDER BY origem) INTO antes FROM (
    SELECT origem, md5(string_agg(t::text, '|' ORDER BY t::text)) AS fp
    FROM public.plano_anual_auto t WHERE origem <> 'obrigacoes' GROUP BY origem) x;

  d := pg_get_viewdef('public.plano_anual_auto'::regclass, true);
  IF position('Prazo legal: ' IN d) = 0 THEN
    RAISE NOTICE 'view ja usa "Condicionante: " — nada a fazer';
    RETURN;
  END IF;
  d := replace(d, 'Prazo legal: ', 'Condicionante: ');
  EXECUTE 'CREATE OR REPLACE VIEW public.plano_anual_auto WITH (security_invoker = true) AS ' || d;

  SELECT string_agg(origem || '=' || fp, ',' ORDER BY origem) INTO depois FROM (
    SELECT origem, md5(string_agg(t::text, '|' ORDER BY t::text)) AS fp
    FROM public.plano_anual_auto t WHERE origem <> 'obrigacoes' GROUP BY origem) x;

  IF antes IS DISTINCT FROM depois THEN
    RAISE EXCEPTION 'fingerprints mudaram: % -> %', antes, depois;
  END IF;
END $$;
