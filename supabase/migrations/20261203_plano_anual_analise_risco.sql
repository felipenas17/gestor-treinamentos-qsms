-- Plano Geral Anual — origem "Análise de Risco" (SMS / Gestão de Riscos / Análise de Risco, PGR e PGRO)
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
--
-- Acrescenta dois SELECTs (UNION ALL) à view plano_anual_auto:
--   · cada revisão registrada de uma análise (risco_analise_revisoes) vira um evento "Revisão" já realizado, no dia da revisão;
--   · cada análise ganha um evento "Revisão" planejado: última revisão + 1 ano (regra anual do sistema).
--     Quando a data planejada já passou, a tela do Plano Geral Anual mostra o evento como atrasado.
-- Requer 20261203_analise_risco.sql (tabelas risco_analises e risco_analise_revisoes).
--
-- As demais origens permanecem idênticas (conferido por fingerprint md5 dentro do bloco).
-- Idempotente: se a origem já estiver na view, não faz nada.
DO $$
DECLARE
  d text;
  antes text;
  depois text;
  novo text;
BEGIN
  d := pg_get_viewdef('public.plano_anual_auto'::regclass, true);
  IF position('risco_analise_revisoes' IN d) > 0 THEN
    RAISE NOTICE 'view ja inclui a origem analise-risco — nada a fazer';
    RETURN;
  END IF;

  SELECT string_agg(origem || '=' || fp, ',' ORDER BY origem) INTO antes FROM (
    SELECT origem, md5(string_agg(t::text, '|' ORDER BY t::text)) AS fp
    FROM public.plano_anual_auto t GROUP BY origem) x;

  novo := $add$

UNION ALL
-- Análise de Risco · revisão já registrada (data da revisão)
SELECT 'analise-risco'::text,
       ('revisao:' || v.id::text)::text,
       ('Revisão ' || a.sigla || ' ' || a.titulo || ' — Rev ' || lpad(v.revisao::text, 2, '0'))::text,
       'Revisão'::text,
       v.data,
       v.data,
       NULL::text,
       NULL::text,
       'Realizado'::text,
       nullif(concat_ws(' · ',
         nullif(trim(v.descricao), ''),
         nullif(trim(a.local_analise), '')
       ), '')::text
FROM risco_analise_revisoes v
JOIN risco_analises a ON a.id = v.analise_id
WHERE v.data IS NOT NULL

UNION ALL
-- Análise de Risco · próxima revisão (última revisão + 1 ano)
SELECT 'analise-risco'::text,
       ('proxima:' || a.id::text)::text,
       ('Revisão anual ' || a.sigla || ' ' || a.titulo)::text,
       'Revisão'::text,
       (u.data + interval '1 year')::date,
       (u.data + interval '1 year')::date,
       NULL::text,
       NULL::text,
       'Planejado'::text,
       nullif(concat_ws(' · ',
         'Última revisão: Rev ' || lpad(u.revisao::text, 2, '0') || ' em ' || to_char(u.data, 'DD/MM/YYYY'),
         nullif(trim(a.local_analise), '')
       ), '')::text
FROM risco_analises a
JOIN LATERAL (
  SELECT v.revisao, v.data
  FROM risco_analise_revisoes v
  WHERE v.analise_id = a.id AND v.data IS NOT NULL
  ORDER BY v.data DESC, v.revisao DESC
  LIMIT 1
) u ON true
$add$;

  -- pg_get_viewdef termina com ';'
  d := regexp_replace(d, '[;\s]+$', '');
  EXECUTE 'CREATE OR REPLACE VIEW public.plano_anual_auto WITH (security_invoker = true) AS ' || d || novo;

  SELECT string_agg(origem || '=' || fp, ',' ORDER BY origem) INTO depois FROM (
    SELECT origem, md5(string_agg(t::text, '|' ORDER BY t::text)) AS fp
    FROM public.plano_anual_auto t WHERE origem <> 'analise-risco' GROUP BY origem) x;

  IF antes IS DISTINCT FROM depois THEN
    RAISE EXCEPTION 'fingerprints das outras origens mudaram: % -> %', antes, depois;
  END IF;
END $$;

COMMENT ON VIEW plano_anual_auto IS
  'Plano Geral Anual: eventos automáticos (somente leitura) vindos das demais telas do SGI.';
GRANT SELECT ON plano_anual_auto TO anon, authenticated;
