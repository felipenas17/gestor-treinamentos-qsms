-- Plano Geral Anual — origem "Integração" (SMS / Treinamentos / Integração)
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
--
-- Acrescenta um SELECT (UNION ALL) à view plano_anual_auto: cada turma de integração de novos colaboradores
-- (agendada, realizada ou cancelada) vira um evento no calendário, na data da turma.
-- Requer 20261202_integracao.sql (tabelas integracao_turmas e integracao_participantes).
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
  IF position('integracao_turmas' IN d) > 0 THEN
    RAISE NOTICE 'view ja inclui a origem integracao — nada a fazer';
    RETURN;
  END IF;

  SELECT string_agg(origem || '=' || fp, ',' ORDER BY origem) INTO antes FROM (
    SELECT origem, md5(string_agg(t::text, '|' ORDER BY t::text)) AS fp
    FROM public.plano_anual_auto t GROUP BY origem) x;

  novo := $add$

UNION ALL
-- Integração · turma de integração de novos colaboradores (data da turma)
SELECT 'integracao'::text,
       ('turma:' || t.id::text)::text,
       ('Integração de novos colaboradores — ' || (CASE t.base WHEN 'RDO' THEN 'Rio das Ostras' ELSE t.base END))::text,
       'Treinamento'::text,
       t.data,
       t.data,
       (CASE t.base WHEN 'RDO' THEN 'Rio das Ostras' ELSE t.base END)::text,
       NULL::text,
       (CASE t.status WHEN 'Realizada' THEN 'Realizado' WHEN 'Cancelada' THEN 'Cancelado' ELSE 'Planejado' END)::text,
       nullif(concat_ws(' · ',
         CASE WHEN c.n > 0 THEN c.n::text || (CASE WHEN c.n = 1 THEN ' participante' ELSE ' participantes' END) END,
         lpad((t.duracao_minutos / 60)::text, 2, '0') || 'h' || lpad((t.duracao_minutos % 60)::text, 2, '0') || 'min'
       ), '')::text
FROM integracao_turmas t
LEFT JOIN LATERAL (SELECT count(*)::int AS n FROM integracao_participantes p WHERE p.turma_id = t.id) c ON true
WHERE t.data IS NOT NULL
$add$;

  -- pg_get_viewdef termina com ';'
  d := regexp_replace(d, '[;\s]+$', '');
  EXECUTE 'CREATE OR REPLACE VIEW public.plano_anual_auto WITH (security_invoker = true) AS ' || d || novo;

  SELECT string_agg(origem || '=' || fp, ',' ORDER BY origem) INTO depois FROM (
    SELECT origem, md5(string_agg(t::text, '|' ORDER BY t::text)) AS fp
    FROM public.plano_anual_auto t WHERE origem <> 'integracao' GROUP BY origem) x;

  IF antes IS DISTINCT FROM depois THEN
    RAISE EXCEPTION 'fingerprints das outras origens mudaram: % -> %', antes, depois;
  END IF;
END $$;

COMMENT ON VIEW plano_anual_auto IS
  'Plano Geral Anual: eventos automáticos (somente leitura) vindos das demais telas do SGI.';
GRANT SELECT ON plano_anual_auto TO anon, authenticated;
