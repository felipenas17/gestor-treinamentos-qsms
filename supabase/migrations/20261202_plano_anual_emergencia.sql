-- Plano Geral Anual — origens "Emergência · Reuniões" e "Emergência · Simulados" (SMS / Gestão de Emergência)
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
--
-- Acrescenta dois SELECTs (UNION ALL) à view plano_anual_auto:
--   · cada reunião da Brigada (emerg_reunioes) vira um evento "Reunião" no dia em que foi realizada (ou na data prevista);
--   · cada simulado (emerg_simulados) vira um evento "Simulado" no dia em que foi realizado (ou na data prevista).
-- Requer 20261202_emergencia.sql (tabelas emerg_reunioes e emerg_simulados).
--
-- As demais origens permanecem idênticas (conferido por fingerprint md5 dentro do bloco).
-- Idempotente: se as origens já estiverem na view, não faz nada.
DO $$
DECLARE
  d text;
  antes text;
  depois text;
  novo text;
BEGIN
  d := pg_get_viewdef('public.plano_anual_auto'::regclass, true);
  IF position('emerg_reunioes' IN d) > 0 AND position('emerg_simulados' IN d) > 0 THEN
    RAISE NOTICE 'view ja inclui as origens de emergencia — nada a fazer';
    RETURN;
  END IF;
  IF position('emerg_reunioes' IN d) > 0 OR position('emerg_simulados' IN d) > 0 THEN
    RAISE EXCEPTION 'view com apenas uma das origens de emergencia — conferir manualmente';
  END IF;

  SELECT string_agg(origem || '=' || fp, ',' ORDER BY origem) INTO antes FROM (
    SELECT origem, md5(string_agg(t::text, '|' ORDER BY t::text)) AS fp
    FROM public.plano_anual_auto t GROUP BY origem) x;

  novo := $add$

UNION ALL
-- Emergência · reunião da Brigada (data realizada; se ainda não houve, a data prevista)
SELECT 'emergencia-reunioes'::text,
       ('reuniao:' || r.id::text)::text,
       ('Reunião da Brigada de Emergência — ' || r.unidade)::text,
       'Reunião'::text,
       coalesce(r.data_realizada, r.data_prevista),
       coalesce(r.data_realizada, r.data_prevista),
       r.unidade::text,
       NULL::text,
       (CASE r.status WHEN 'Realizada' THEN 'Realizado' WHEN 'Cancelada' THEN 'Cancelado' ELSE 'Planejado' END)::text,
       nullif(concat_ws(' · ',
         CASE WHEN r.ordem_plano IS NOT NULL THEN r.ordem_plano::text || 'ª reunião do ano' END,
         CASE WHEN r.hora_inicio IS NOT NULL THEN to_char(r.hora_inicio, 'HH24:MI') END,
         nullif(trim(r.local), '')
       ), '')::text
FROM emerg_reunioes r
WHERE coalesce(r.data_realizada, r.data_prevista) IS NOT NULL

UNION ALL
-- Emergência · simulado (data realizada; se ainda não houve, a data prevista)
SELECT 'emergencia-simulados'::text,
       ('simulado:' || s.id::text)::text,
       ('Simulado — ' || s.tema || ' — ' || s.unidade)::text,
       'Simulado'::text,
       coalesce(s.data_realizada, s.data_prevista),
       coalesce(s.data_realizada, s.data_prevista),
       s.unidade::text,
       nullif(trim(s.responsavel), '')::text,
       (CASE s.status WHEN 'Realizado' THEN 'Realizado' WHEN 'Cancelado' THEN 'Cancelado' ELSE 'Planejado' END)::text,
       nullif(concat_ws(' · ',
         nullif(trim(s.titulo), ''),
         nullif(trim(s.local_evento), '')
       ), '')::text
FROM emerg_simulados s
WHERE coalesce(s.data_realizada, s.data_prevista) IS NOT NULL
$add$;

  -- pg_get_viewdef termina com ';'
  d := regexp_replace(d, '[;\s]+$', '');
  EXECUTE 'CREATE OR REPLACE VIEW public.plano_anual_auto WITH (security_invoker = true) AS ' || d || novo;

  SELECT string_agg(origem || '=' || fp, ',' ORDER BY origem) INTO depois FROM (
    SELECT origem, md5(string_agg(t::text, '|' ORDER BY t::text)) AS fp
    FROM public.plano_anual_auto t WHERE origem NOT IN ('emergencia-reunioes', 'emergencia-simulados') GROUP BY origem) x;

  IF antes IS DISTINCT FROM depois THEN
    RAISE EXCEPTION 'fingerprints das outras origens mudaram: % -> %', antes, depois;
  END IF;
END $$;

COMMENT ON VIEW plano_anual_auto IS
  'Plano Geral Anual: eventos automáticos (somente leitura) vindos das demais telas do SGI.';
GRANT SELECT ON plano_anual_auto TO anon, authenticated;
