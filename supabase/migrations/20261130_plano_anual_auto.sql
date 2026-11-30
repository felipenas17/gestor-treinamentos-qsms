-- Plano Geral Anual — eventos automáticos
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
--
-- View SOMENTE LEITURA que reúne as datas já lançadas nas outras telas do SGI.
-- Não altera nenhuma tabela das telas de origem: o que for lançado/editado/excluído
-- lá aparece (ou some) aqui sozinho.
--
-- Para ligar uma nova fonte: acrescentar um SELECT (UNION ALL) abaixo e registrar a
-- origem em components/screens/plano-anual-screen.tsx (constante ORIGENS).
--
-- Ordem de execução: 20261130_auditoria_interna.sql (cria as tabelas de auditoria) vem antes deste.
--
-- Colunas: origem, origem_id, titulo, categoria, data_inicio, data_fim (sempre preenchida),
--          unidade, responsavel, status (Planejado | Realizado | Cancelado), detalhe

-- Converte texto ISO (YYYY-MM-DD) em date sem derrubar a view se houver valor inválido.
CREATE OR REPLACE FUNCTION plano_anual_safe_date(v text)
RETURNS date
LANGUAGE plpgsql
IMMUTABLE
SET search_path = public, pg_temp
AS $$
BEGIN
  IF v ~ '^\d{4}-\d{2}-\d{2}$' THEN
    RETURN v::date;
  END IF;
  RETURN NULL;
EXCEPTION WHEN others THEN
  RETURN NULL;
END;
$$;

CREATE OR REPLACE VIEW plano_anual_auto
WITH (security_invoker = true) AS
WITH hoje AS (
  SELECT (now() AT TIME ZONE 'America/Sao_Paulo')::date AS d
)

-- CIPA · reuniões lançadas
SELECT 'cipa'::text AS origem,
       ('reuniao:' || r.id::text)::text AS origem_id,
       btrim(regexp_replace(
         'CIPA — Reunião ' || CASE r.tipo WHEN 'ordinaria' THEN 'ordinária' WHEN 'extraordinaria' THEN 'extraordinária' ELSE coalesce(r.tipo, '') END
         || CASE WHEN r.numero_reuniao IS NOT NULL THEN ' nº ' || r.numero_reuniao::text ELSE '' END,
         '\s+', ' ', 'g'))::text AS titulo,
       'Reunião'::text AS categoria,
       r.data_reuniao AS data_inicio,
       r.data_reuniao AS data_fim,
       NULL::text AS unidade,
       NULL::text AS responsavel,
       (CASE WHEN r.status ILIKE 'realiz%' THEN 'Realizado'
             WHEN r.status ILIKE 'cancel%' THEN 'Cancelado'
             ELSE 'Planejado' END)::text AS status,
       nullif(concat_ws(' · ', r.horario, r.local), '')::text AS detalhe
FROM cipa_reunioes r
WHERE r.data_reuniao IS NOT NULL

UNION ALL
-- CIPA · próxima reunião prevista (só a indicada na reunião mais recente e ainda sem reunião lançada nessa data)
SELECT 'cipa'::text,
       ('proxima:' || r.id::text)::text,
       'CIPA — Próxima reunião prevista'::text,
       'Reunião'::text,
       r.proxima_reuniao,
       r.proxima_reuniao,
       NULL::text,
       NULL::text,
       'Planejado'::text,
       ('Prevista na reunião nº ' || coalesce(r.numero_reuniao::text, '?'))::text
FROM cipa_reunioes r
WHERE r.proxima_reuniao IS NOT NULL
  AND r.data_reuniao = (SELECT max(m.data_reuniao) FROM cipa_reunioes m)
  AND NOT EXISTS (SELECT 1 FROM cipa_reunioes x WHERE x.data_reuniao = r.proxima_reuniao)

UNION ALL
-- CIPA · eleição
SELECT 'cipa'::text,
       ('eleicao:' || e.id::text)::text,
       ('CIPA — Eleição' || coalesce(' ' || e.ano::text, ''))::text,
       'Reunião'::text,
       e.data_eleicao,
       e.data_eleicao,
       NULL::text,
       NULL::text,
       (CASE WHEN e.status ILIKE 'conclu%' THEN 'Realizado'
             WHEN e.status ILIKE 'cancel%' THEN 'Cancelado'
             ELSE 'Planejado' END)::text,
       NULL::text
FROM cipa_eleicoes e
WHERE e.data_eleicao IS NOT NULL

UNION ALL
-- CIPA · término do mandato
SELECT 'cipa'::text,
       ('mandato:' || m.id::text)::text,
       ('CIPA — Término do mandato' || coalesce(' (' || m.titulo || ')', ''))::text,
       'Vencimento'::text,
       m.data_fim,
       m.data_fim,
       NULL::text,
       NULL::text,
       (CASE WHEN m.status ILIKE 'cancel%' THEN 'Cancelado'
             WHEN m.data_fim < (SELECT d FROM hoje) THEN 'Realizado'
             ELSE 'Planejado' END)::text,
       NULL::text
FROM cipa_mandatos m
WHERE m.data_fim IS NOT NULL

UNION ALL
-- CIPA · SIPAT
SELECT 'cipa'::text,
       ('sipat:' || s.id::text)::text,
       ('SIPAT' || coalesce(' ' || s.ano::text, '') || coalesce(' — ' || s.tema, ''))::text,
       'Treinamento'::text,
       s.data_inicio,
       coalesce(s.data_fim, s.data_inicio),
       NULL::text,
       NULL::text,
       (CASE WHEN s.status ILIKE 'conclu%' THEN 'Realizado'
             WHEN s.status ILIKE 'cancel%' THEN 'Cancelado'
             ELSE 'Planejado' END)::text,
       nullif(left(regexp_replace(coalesce(s.observacoes, ''), '\s+', ' ', 'g'), 200), '')::text
FROM cipa_sipat s
WHERE s.data_inicio IS NOT NULL

UNION ALL
-- Procedimentos & POPs · próxima revisão (mesma regra da tela: next_revision_date, senão doc_next_revision_date)
SELECT 'procedimentos'::text,
       ('proc:' || p.id::text)::text,
       ('Revisão: ' || CASE WHEN p.code IS NULL OR position(upper(p.code) IN upper(p.name)) > 0
                            THEN p.name ELSE p.code || ' — ' || p.name END)::text,
       'Revisão'::text,
       coalesce(p.next_revision_date, p.doc_next_revision_date),
       coalesce(p.next_revision_date, p.doc_next_revision_date),
       NULL::text,
       p.doc_responsible::text,
       'Planejado'::text,
       nullif(concat_ws(' · ', p.doc_type, CASE WHEN p.revision IS NOT NULL THEN 'Rev. ' || p.revision END), '')::text
FROM procedures p
WHERE coalesce(p.next_revision_date, p.doc_next_revision_date) IS NOT NULL

UNION ALL
-- Controle Documental · vencimento de licenças e autorizações
SELECT 'doc-controle'::text,
       ('doc:' || d.id::text)::text,
       ('Vencimento: ' || d.name)::text,
       'Vencimento'::text,
       d.expiry_date,
       d.expiry_date,
       d.base::text,
       d.responsible::text,
       'Planejado'::text,
       nullif(concat_ws(' · ', d.code, d.doc_type, d.issuing_body), '')::text
FROM doc_control d
WHERE d.expiry_date IS NOT NULL

UNION ALL
-- Condicionantes (antigas Obrigações Legais) · próximo vencimento
SELECT 'obrigacoes'::text,
       ('obr:' || o.id::text)::text,
       ('Condicionante: ' || o.title)::text,
       'Prazo'::text,
       o.next_due_date,
       o.next_due_date,
       o.base::text,
       o.responsible::text,
       (CASE WHEN o.execution_status ILIKE 'conclu%' THEN 'Realizado' ELSE 'Planejado' END)::text,
       nullif(concat_ws(' · ', o.frequency, o.execution_status), '')::text
FROM legal_obligations o
WHERE o.next_due_date IS NOT NULL

UNION ALL
-- Objetivos e Metas · prazo
SELECT 'objetivos'::text,
       ('obj:' || o.id::text)::text,
       ('Meta' || coalesce(' ' || o.ano::text, '') || ': ' || left(regexp_replace(o.objetivo, '\s+', ' ', 'g'), 160))::text,
       'Prazo'::text,
       o.prazo,
       o.prazo,
       NULL::text,
       o.responsavel::text,
       (CASE WHEN o.status ILIKE 'conclu%' THEN 'Realizado'
             WHEN o.status ILIKE 'cancel%' THEN 'Cancelado'
             ELSE 'Planejado' END)::text,
       nullif(left(regexp_replace(coalesce(o.indicador, ''), '\s+', ' ', 'g'), 200), '')::text
FROM objetivos_metas o
WHERE o.prazo IS NOT NULL

UNION ALL
-- Riscos e Oportunidades · prazo dos planos de ação
SELECT 'riscos'::text,
       ('plano:' || p.id::text)::text,
       ('Plano de ação' || coalesce(' (' || p.origem || ')', '') || ': '
         || left(regexp_replace(coalesce(nullif(p.acao, ''), p.descricao, ''), '\s+', ' ', 'g'), 160))::text,
       'Prazo'::text,
       p.prazo,
       p.prazo,
       NULL::text,
       p.responsavel::text,
       (CASE WHEN p.status ILIKE 'conclu%' THEN 'Realizado'
             WHEN p.status ILIKE 'cancel%' THEN 'Cancelado'
             ELSE 'Planejado' END)::text,
       NULL::text
FROM riscos_planos p
WHERE p.prazo IS NOT NULL

UNION ALL
-- Requisitos Legais (GRL) · relatórios anuais (auditoria de requisitos conta como Auditoria)
SELECT 'grl'::text,
       ('grl:' || g.id::text)::text,
       ('GRL — ' || g.titulo)::text,
       (CASE WHEN g.tipo = 'Auditoria de Requisitos' THEN 'Auditoria' ELSE 'Revisão' END)::text,
       g.data_relatorio,
       g.data_relatorio,
       g.unidade::text,
       NULL::text,
       'Realizado'::text,
       g.tipo::text
FROM grl_relatorios g
WHERE g.data_relatorio IS NOT NULL

UNION ALL
-- Gestão de Mudanças · prazo limite
SELECT 'mudancas'::text,
       ('mud:' || m.id::text)::text,
       ('Mudança ' || coalesce(m.numero, 's/nº') || ' — prazo limite')::text,
       'Prazo'::text,
       m.data_limite,
       m.data_limite,
       m.instalacao::text,
       NULL::text,
       (CASE WHEN m.status ILIKE 'conclu%' THEN 'Realizado'
             WHEN m.status ILIKE 'cancel%' THEN 'Cancelado'
             ELSE 'Planejado' END)::text,
       nullif(left(regexp_replace(coalesce(m.razao, ''), '\s+', ' ', 'g'), 200), '')::text
FROM gestao_mudancas m
WHERE m.data_limite IS NOT NULL

UNION ALL
-- Certificados normativos · recertificação (agrupado por dia e treinamento; ignora certificados já renovados)
SELECT 'certificados'::text,
       ('cert:' || c.vdate::text || ':' || md5(coalesce(c.training_code, c.training_name, '')))::text,
       ('Recertificação: ' || coalesce(max(c.training_name), max(c.training_code), 'Treinamento normativo')
         || ' · ' || count(*)::text || CASE WHEN count(*) = 1 THEN ' colaborador' ELSE ' colaboradores' END)::text,
       'Recertificação'::text,
       c.vdate,
       c.vdate,
       NULL::text,
       NULL::text,
       'Planejado'::text,
       left(string_agg(c.employee_name, ', ' ORDER BY c.employee_name), 300)::text
FROM (SELECT n.*, plano_anual_safe_date(n.validity_date) AS vdate FROM normative_certs n) c
WHERE c.vdate IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM normative_certs n2
    WHERE coalesce(n2.employee_cpf, n2.employee_name) = coalesce(c.employee_cpf, c.employee_name)
      AND coalesce(n2.training_code, n2.training_name) = coalesce(c.training_code, c.training_name)
      AND plano_anual_safe_date(n2.validity_date) > c.vdate
  )
GROUP BY c.vdate, coalesce(c.training_code, c.training_name, '')

UNION ALL
-- Treinamentos · reciclagem (agrupado por dia e procedimento; ignora treinamentos já renovados)
SELECT 'treinamentos'::text,
       ('trein:' || t.validity_date::text || ':' || coalesce(t.procedure_id::text, '-'))::text,
       ('Reciclagem: ' || coalesce(p.name, 'Treinamento')
         || ' · ' || count(*)::text || CASE WHEN count(*) = 1 THEN ' colaborador' ELSE ' colaboradores' END)::text,
       'Recertificação'::text,
       t.validity_date,
       t.validity_date,
       NULL::text,
       NULL::text,
       'Planejado'::text,
       left(string_agg(e.name, ', ' ORDER BY e.name), 300)::text
FROM trainings t
LEFT JOIN procedures p ON p.id = t.procedure_id
LEFT JOIN employees e ON e.id = t.employee_id
WHERE t.validity_date IS NOT NULL
  AND NOT EXISTS (
    SELECT 1 FROM trainings t2
    WHERE t2.employee_id = t.employee_id
      AND t2.procedure_id IS NOT DISTINCT FROM t.procedure_id
      AND t2.validity_date > t.validity_date
  )
GROUP BY t.validity_date, t.procedure_id, p.name

UNION ALL
-- EPI / EPC · validade do CA
SELECT 'epis'::text,
       ('epi:' || e.id::text)::text,
       ('Validade do CA: ' || e.nome || coalesce(' (CA ' || e.ca_numero || ')', ''))::text,
       'Vencimento'::text,
       e.ca_validade,
       e.ca_validade,
       NULL::text,
       NULL::text,
       'Planejado'::text,
       nullif(concat_ws(' · ', e.tipo, e.categoria, e.fabricante), '')::text
FROM epis e
WHERE e.ca_validade IS NOT NULL
  AND coalesce(e.status, 'ativo') ILIKE 'ativ%'

UNION ALL
-- Auditoria Interna · Plano Anual da Auditoria (requer 20261130_auditoria_interna.sql)
SELECT 'auditorias'::text,
       ('plano:' || a.id::text)::text,
       ('Auditoria interna: ' || a.titulo)::text,
       'Auditoria'::text,
       a.data_inicio,
       coalesce(a.data_fim, a.data_inicio),
       a.unidade::text,
       a.auditor_lider::text,
       (CASE a.status WHEN 'Concluída' THEN 'Realizado'
                      WHEN 'Cancelada' THEN 'Cancelado'
                      ELSE 'Planejado' END)::text,
       nullif(concat_ws(' · ',
         nullif(array_to_string(a.normas, ', '), ''),
         nullif(btrim(regexp_replace(coalesce(a.escopo, ''), '\s+', ' ', 'g')), ''),
         CASE WHEN nullif(btrim(coalesce(a.equipe, '')), '') IS NOT NULL THEN 'Equipe: ' || btrim(a.equipe) END
       ), '')::text
FROM auditoria_plano a

UNION ALL
-- Auditoria Interna · Relatórios sem item no plano (os vinculados já aparecem pelo plano)
SELECT 'auditorias-relatorios'::text,
       ('rel:' || r.id::text)::text,
       ('Auditoria interna: ' || r.titulo)::text,
       'Auditoria'::text,
       r.data_auditoria,
       coalesce(r.data_fim, r.data_auditoria),
       r.unidade::text,
       r.auditor_lider::text,
       'Realizado'::text,
       nullif(concat_ws(' · ',
         nullif(array_to_string(r.normas, ', '), ''),
         nullif(btrim(regexp_replace(coalesce(r.escopo, ''), '\s+', ' ', 'g')), ''),
         CASE WHEN nullif(btrim(coalesce(r.equipe, '')), '') IS NOT NULL THEN 'Equipe: ' || btrim(r.equipe) END
       ), '')::text
FROM auditoria_relatorios r
WHERE r.plano_id IS NULL;

COMMENT ON VIEW plano_anual_auto IS
  'Plano Geral Anual: eventos automáticos (somente leitura) vindos das demais telas do SGI.';

GRANT SELECT ON plano_anual_auto TO anon, authenticated;
