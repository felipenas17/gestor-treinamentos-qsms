-- ============================================================================
-- ACESSO #3 — CORTE DO BANCO (RLS por módulo)  — gerado de regras.py
--
-- Troca a política "permite tudo" de cada tabela por política por módulo:
--   * quem VÊ     = pessoa logada, ativa, com "ver" ou "editar" em algum módulo da lista de leitura
--   * quem EDITA  = pessoa logada, ativa, com "editar" em algum módulo da lista de escrita
--   * visitante (sem login) = nada. Os links públicos (prova, votação) usam funções próprias.
-- Aplicar SOMENTE depois que o site novo (com login) estiver no ar.
-- Reverter: supabase/reverter/20261207_acesso_rls_reverter.sql (fora da pasta migrations de propósito)
-- ============================================================================

select acesso.proteger_tabela('accident_rem', array['incidentes'], array['incidentes']);
select acesso.proteger_tabela('alertas_sms', array['incidentes'], array['incidentes']);
select acesso.proteger_tabela('assessment_links', array['treinamentos'], array['treinamentos']);
select acesso.proteger_tabela('assessment_questions', array['treinamentos', 'processos'], array['treinamentos', 'processos']);
select acesso.proteger_tabela('assessments', array['treinamentos', 'processos'], array['treinamentos', 'processos']);
select acesso.proteger_tabela('auditoria_plano', array['auditoria'], array['auditoria']);
select acesso.proteger_tabela('auditoria_relatorios', array['auditoria'], array['auditoria']);
select acesso.proteger_tabela('cipa_chapas', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_eleicoes', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_eleitores', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_informativos', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_mandatos', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_mapa_risco', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_membros', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_plano_trabalho', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_reuniao_acoes', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_reuniao_presenca', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_reunioes', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_sipat', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_sipat_atividades', array['cipa'], array['cipa']);
select acesso.proteger_tabela('cipa_votos', array['cipa'], array['cipa']);
select acesso.proteger_tabela('compliance_snapshots', array['visao_geral'], array[]::text[]);
select acesso.proteger_tabela('doc_control', array['documentos', 'visao_geral', 'auditoria'], array['documentos']);
select acesso.proteger_tabela('doc_control_renewals', array['documentos', 'visao_geral', 'auditoria'], array['documentos']);
select acesso.proteger_tabela('dss_config', array['treinamentos'], array['treinamentos']);
select acesso.proteger_tabela('dss_listas', array['treinamentos'], array['treinamentos']);
select acesso.proteger_tabela('dss_membros', array['treinamentos'], array['treinamentos']);
select acesso.proteger_tabela('dss_presencas', array['treinamentos'], array['treinamentos']);
select acesso.proteger_tabela('dss_sessoes', array['treinamentos'], array['treinamentos']);
select acesso.proteger_tabela('emerg_acoes', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_anexos', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_brigadistas', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_cenarios', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_comite_membros', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_contatos', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_equipamentos', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_inspecao_itens', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_inspecoes', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_mapas', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_presencas', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_reunioes', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('emerg_simulados', array['emergencia'], array['emergencia']);
select acesso.proteger_tabela('employees', array['treinamentos', 'emergencia', 'cipa', 'sesmt'], array['treinamentos']);
select acesso.proteger_tabela('epis', array['programas_sst'], array['programas_sst']);
select acesso.proteger_tabela('equipment', array['nao_conformidade'], array[]::text[]);
select acesso.proteger_tabela('ete_monitoramento', array['ambiental'], array['ambiental']);
select acesso.proteger_tabela('gestao_mudancas', array['mudancas'], array['mudancas']);
select acesso.proteger_tabela('gestao_mudancas_fam_items', array['mudancas'], array['mudancas']);
select acesso.proteger_tabela('gestao_mudancas_participantes', array['mudancas'], array['mudancas']);
select acesso.proteger_tabela('gestao_mudancas_plano_acao', array['mudancas'], array['mudancas']);
select acesso.proteger_tabela('gestao_mudancas_responsaveis', array['mudancas'], array['mudancas']);
select acesso.proteger_tabela('grl_relatorios', array['requisitos_legais'], array['requisitos_legais']);
select acesso.proteger_tabela('incidentes', array['incidentes'], array['incidentes']);
select acesso.proteger_tabela('indicadores', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('indicadores_acoes', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('indicadores_ambientais', array['ambiental'], array['ambiental']);
select acesso.proteger_tabela('indicadores_analises', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('indicadores_resultados', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('integracao_config', array['treinamentos'], array['treinamentos']);
select acesso.proteger_tabela('integracao_materiais', array['treinamentos'], array['treinamentos']);
select acesso.proteger_tabela('integracao_participantes', array['treinamentos'], array['treinamentos']);
select acesso.proteger_tabela('integracao_turmas', array['treinamentos'], array['treinamentos']);
select acesso.proteger_tabela('laaipr_records', array['gestao_riscos'], array['gestao_riscos']);
select acesso.proteger_tabela('legal_obligations', array['documentos', 'visao_geral', 'auditoria'], array['documentos']);
select acesso.proteger_tabela('mapeamento_etapas', array['processos'], array['processos']);
select acesso.proteger_tabela('mapeamento_processos', array['processos'], array['processos']);
select acesso.proteger_tabela('mapeamento_swimlanes', array['processos'], array['processos']);
select acesso.proteger_tabela('matriz_documentos', array['documentos', 'visao_geral'], array['documentos']);
select acesso.proteger_tabela('matriz_metodologia', array['documentos', 'visao_geral'], array['documentos']);
select acesso.proteger_tabela('matriz_registros_externos', array['documentos', 'visao_geral'], array['documentos']);
select acesso.proteger_tabela('matriz_revisoes', array['documentos', 'visao_geral'], array['documentos']);
select acesso.proteger_tabela('monitoramento_medicao', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('monitoramento_medicao_revisoes', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('nc_attachments', array['nao_conformidade'], array['nao_conformidade']);
select acesso.proteger_tabela('non_conformities', array['nao_conformidade', 'auditoria', 'visao_geral'], array['nao_conformidade']);
select acesso.proteger_tabela('normative_certs', array['treinamentos', 'auditoria'], array['treinamentos']);
select acesso.proteger_tabela('objetivos_metas', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('objetivos_revisoes', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('obligation_realizations', array['documentos', 'visao_geral'], array['documentos']);
select acesso.proteger_tabela('partes_interessadas', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('partes_interessadas_revisoes', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('plano_anual_eventos', array['visao_geral'], array['visao_geral']);
select acesso.proteger_tabela('procedure_revision_history', array['processos'], array['processos']);
select acesso.proteger_tabela('procedures', array['processos', 'treinamentos', 'documentos', 'auditoria', 'visao_geral'], array['processos']);
select acesso.proteger_tabela('residuos_registros', array['ambiental'], array['ambiental']);
select acesso.proteger_tabela('responses', array['treinamentos'], array['treinamentos']);
select acesso.proteger_tabela('risco_analise_atribuicoes', array['gestao_riscos'], array['gestao_riscos']);
select acesso.proteger_tabela('risco_analise_inventario', array['gestao_riscos'], array['gestao_riscos']);
select acesso.proteger_tabela('risco_analise_perigos', array['gestao_riscos'], array['gestao_riscos']);
select acesso.proteger_tabela('risco_analise_revisoes', array['gestao_riscos'], array['gestao_riscos']);
select acesso.proteger_tabela('risco_analises', array['gestao_riscos'], array['gestao_riscos']);
select acesso.proteger_tabela('riscos_analise', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('riscos_eficacia', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('riscos_planos', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('riscos_revisoes', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('riscos_swot', array['sgi_gestao'], array['sgi_gestao']);
select acesso.proteger_tabela('roi_records', array['nao_conformidade'], array['nao_conformidade']);
select acesso.proteger_tabela('sector_procedure_matrix', array['treinamentos', 'processos'], array['treinamentos', 'processos']);
select acesso.proteger_tabela('sesmt_dimensionamento', array['sesmt'], array['sesmt']);
select acesso.proteger_tabela('sesmt_evidencias', array['sesmt'], array['sesmt']);
select acesso.proteger_tabela('sms_anexos', array['incidentes'], array['incidentes']);
select acesso.proteger_tabela('sst_program_history', array['programas_sst'], array['programas_sst']);
select acesso.proteger_tabela('sst_programs', array['programas_sst', 'documentos', 'visao_geral'], array['programas_sst']);
select acesso.proteger_tabela('trainings', array['treinamentos', 'auditoria', 'visao_geral'], array['treinamentos']);
select acesso.proteger_tabela('work_permits', array['programas_sst'], array['programas_sst']);

-- Tabelas legadas com política "só o dono do registro": mantêm a política; só perdem o acesso público

revoke all on public.documentos from anon;
revoke all on public.obrigacoes from anon;
revoke all on public.rncs from anon;

-- Segredos do agendamento: ninguém pela API (a função agendada usa chave de servidor)
revoke all on public.app_segredos from anon, authenticated;
do $$ begin
  create policy app_segredos_negar on public.app_segredos for all to anon, authenticated using (false) with check (false);
exception when duplicate_object then null; end $$;

-- Plano Geral Anual (view que junta ~25 tabelas): só logado, e cada pessoa vê só o que o seu acesso alcança
revoke all on public.plano_anual_auto from anon;
grant select on public.plano_anual_auto to authenticated;
revoke all on function public.plano_anual_safe_date(text) from public, anon;
grant execute on function public.plano_anual_safe_date(text) to authenticated;

-- Funções internas da prova: agora só são chamadas por dentro de prova_enviar
revoke all on function public.increment_assessment_uses(uuid), public.release_assessment_use(uuid) from public, anon, authenticated;

-- Snapshot / Score Global: só logado (o agendamento diário roda como dono do banco e não é afetado)
revoke all on function public.registrar_snapshot_conformidade() from public, anon;
grant execute on function public.registrar_snapshot_conformidade() to authenticated;
revoke all on function public.registrar_score_global(numeric) from public, anon;
grant execute on function public.registrar_score_global(numeric) to authenticated;

-- Score Global: só quem enxerga o portal inteiro grava (o número depende de todos os módulos)
create or replace function public.registrar_score_global(p_score numeric)
returns void language plpgsql security definer set search_path to 'public' as $fn$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  -- só quem vê TODOS os módulos e pode editar o Painel Geral grava o Score Global (histórico da empresa)
  if auth.uid() is not null and not (acesso.acesso_total() and acesso.pode_editar_algum(array['visao_geral'])) then
    raise exception 'Sem permissão para registrar o Score Global' using errcode = '42501';
  end if;
  if p_score is null or p_score < 0 or p_score > 100 then
    raise exception 'Score global fora de 0–100: %', p_score;
  end if;
  perform public.registrar_snapshot_conformidade();
  update compliance_snapshots set overall_score = round(p_score, 2) where snapshot_date = v_hoje;
end;
$fn$;
