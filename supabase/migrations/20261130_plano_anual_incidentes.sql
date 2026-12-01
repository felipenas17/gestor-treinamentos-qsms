-- Plano Geral Anual — origem "Incidentes" (SMS / Incidentes · Desvios)
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
--
-- Acrescenta três SELECTs (UNION ALL) à view plano_anual_auto:
--   · prazo da ação corretiva dos incidentes ainda em tratamento
--   · verificação de eficácia pendente
--   · reunião da CIIA (Realizado quando a data já passou)
-- Incidentes concluídos e com eficácia verificada não geram evento: só o que está pendente aparece no calendário.
-- Requer 20261130_incidentes_alertas.sql e 20261130_plano_anual_auto.sql (esta, já com "Condicionante: ").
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
  IF position('public.incidentes' IN d) > 0 OR position('FROM incidentes' IN d) > 0 THEN
    RAISE NOTICE 'view ja inclui a origem incidentes — nada a fazer';
    RETURN;
  END IF;

  SELECT string_agg(origem || '=' || fp, ',' ORDER BY origem) INTO antes FROM (
    SELECT origem, md5(string_agg(t::text, '|' ORDER BY t::text)) AS fp
    FROM public.plano_anual_auto t GROUP BY origem) x;

  novo := $add$
UNION ALL
-- Incidentes · prazo da ação corretiva (somente incidentes ainda em tratamento)
SELECT 'incidentes'::text,
       ('acao:' || i.id::text)::text,
       ('Incidente ' || i.numero || ': prazo da ação corretiva')::text,
       'Prazo'::text,
       i.prazo_acao,
       i.prazo_acao,
       (CASE i.site WHEN 'RDO' THEN 'Rio das Ostras' WHEN 'CS' THEN 'Cleaning Services'
                    WHEN 'DCX' THEN 'Duque de Caxias' ELSE i.site END)::text,
       i.responsavel_acao::text,
       'Planejado'::text,
       left(btrim(regexp_replace(coalesce(i.acao_corretiva, i.descricao), '\s+', ' ', 'g')), 300)::text
FROM incidentes i
WHERE i.prazo_acao IS NOT NULL
  AND i.status <> 'Concluído'

UNION ALL
-- Incidentes · verificação de eficácia pendente
SELECT 'incidentes'::text,
       ('eficacia:' || i.id::text)::text,
       ('Incidente ' || i.numero || ': verificação de eficácia')::text,
       'Prazo'::text,
       i.data_eficacia,
       i.data_eficacia,
       (CASE i.site WHEN 'RDO' THEN 'Rio das Ostras' WHEN 'CS' THEN 'Cleaning Services'
                    WHEN 'DCX' THEN 'Duque de Caxias' ELSE i.site END)::text,
       i.responsavel_acao::text,
       'Planejado'::text,
       left(btrim(regexp_replace(coalesce(i.acao_corretiva, i.descricao), '\s+', ' ', 'g')), 300)::text
FROM incidentes i
WHERE i.data_eficacia IS NOT NULL
  AND i.status_eficacia = 'Pendente'

UNION ALL
-- Incidentes · reunião da CIIA
SELECT 'incidentes'::text,
       ('ciia:' || i.id::text)::text,
       ('Incidente ' || i.numero || ': reunião da CIIA')::text,
       'Reunião'::text,
       i.ciia_data,
       i.ciia_data,
       (CASE i.site WHEN 'RDO' THEN 'Rio das Ostras' WHEN 'CS' THEN 'Cleaning Services'
                    WHEN 'DCX' THEN 'Duque de Caxias' ELSE i.site END)::text,
       NULL::text,
       (CASE WHEN i.ciia_data <= (SELECT h.d FROM hoje h) THEN 'Realizado' ELSE 'Planejado' END)::text,
       nullif(i.ciia_horario, '')::text
FROM incidentes i
WHERE i.ciia_data IS NOT NULL
$add$;

  -- pg_get_viewdef termina com ';'
  d := regexp_replace(d, '[;\s]+$', '');
  EXECUTE 'CREATE OR REPLACE VIEW public.plano_anual_auto WITH (security_invoker = true) AS ' || d || novo;

  SELECT string_agg(origem || '=' || fp, ',' ORDER BY origem) INTO depois FROM (
    SELECT origem, md5(string_agg(t::text, '|' ORDER BY t::text)) AS fp
    FROM public.plano_anual_auto t WHERE origem <> 'incidentes' GROUP BY origem) x;

  IF antes IS DISTINCT FROM depois THEN
    RAISE EXCEPTION 'fingerprints das outras origens mudaram: % -> %', antes, depois;
  END IF;
END $$;

COMMENT ON VIEW plano_anual_auto IS
  'Plano Geral Anual: eventos automáticos (somente leitura) vindos das demais telas do SGI.';
GRANT SELECT ON plano_anual_auto TO anon, authenticated;
