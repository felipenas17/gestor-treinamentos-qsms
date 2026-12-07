# Fonte única das regras: tabela -> (quem VÊ, quem EDITA). Gera SQL, rollback e o mapa do front.
VG,NC,AU,PR,DO,RL,MU,SG,TR,SS,IN,GR,EM,CI,SE,AM = (
 'visao_geral','nao_conformidade','auditoria','processos','documentos','requisitos_legais','mudancas',
 'sgi_gestao','treinamentos','programas_sst','incidentes','gestao_riscos','emergencia','cipa','sesmt','ambiental')

def mesmo(m, tabelas):
    return {t: ([m], [m]) for t in tabelas}

REGRAS = {}
REGRAS.update(mesmo(IN, ['accident_rem','alertas_sms','incidentes','sms_anexos']))
REGRAS.update(mesmo(AU, ['auditoria_plano','auditoria_relatorios']))
REGRAS.update(mesmo(CI, ['cipa_chapas','cipa_eleicoes','cipa_eleitores','cipa_informativos','cipa_mandatos',
  'cipa_mapa_risco','cipa_membros','cipa_plano_trabalho','cipa_reuniao_acoes','cipa_reuniao_presenca',
  'cipa_reunioes','cipa_sipat','cipa_sipat_atividades','cipa_votos']))
REGRAS.update(mesmo(TR, ['assessment_links','dss_config','dss_listas','dss_membros','dss_presencas','dss_sessoes',
  'integracao_config','integracao_materiais','integracao_participantes','integracao_turmas','responses']))
REGRAS.update(mesmo(EM, ['emerg_acoes','emerg_anexos','emerg_brigadistas','emerg_cenarios','emerg_comite_membros',
  'emerg_contatos','emerg_equipamentos','emerg_inspecao_itens','emerg_inspecoes','emerg_mapas','emerg_presencas',
  'emerg_reunioes','emerg_simulados']))
REGRAS.update(mesmo(SS, ['epis','sst_program_history','work_permits']))
REGRAS.update(mesmo(AM, ['ete_monitoramento','indicadores_ambientais','residuos_registros']))
REGRAS.update(mesmo(MU, ['gestao_mudancas','gestao_mudancas_fam_items','gestao_mudancas_participantes',
  'gestao_mudancas_plano_acao','gestao_mudancas_responsaveis']))
REGRAS.update(mesmo(RL, ['grl_relatorios']))
REGRAS.update(mesmo(SG, ['indicadores','indicadores_acoes','indicadores_analises','indicadores_resultados',
  'monitoramento_medicao','monitoramento_medicao_revisoes','objetivos_metas','objetivos_revisoes',
  'partes_interessadas','partes_interessadas_revisoes','riscos_analise','riscos_eficacia','riscos_planos',
  'riscos_revisoes','riscos_swot']))
REGRAS.update(mesmo(GR, ['laaipr_records','risco_analise_atribuicoes','risco_analise_inventario',
  'risco_analise_perigos','risco_analise_revisoes','risco_analises']))
REGRAS.update(mesmo(PR, ['mapeamento_etapas','mapeamento_processos','mapeamento_swimlanes','procedure_revision_history']))
REGRAS.update(mesmo(NC, ['nc_attachments','roi_records']))
REGRAS.update(mesmo(SE, ['sesmt_dimensionamento','sesmt_evidencias']))
REGRAS.update(mesmo(VG, ['plano_anual_eventos']))

REGRAS.update({
  # leitura compartilhada entre módulos (telas que realmente consomem), escrita só no dono
  'compliance_snapshots':      ([VG], []),                       # gravado só pela função do banco
  'equipment':                 ([NC], []),                       # só consulta (nc-roi); sem tela que grave
  'employees':                 ([TR,EM,CI,SE], [TR]),
  'procedures':                ([PR,TR,DO,AU,VG], [PR]),
  'trainings':                 ([TR,AU,VG], [TR]),
  'sector_procedure_matrix':   ([TR,PR], [TR,PR]),          # PR: salvar procedimento já grava os setores
  'assessments':               ([TR,PR], [TR,PR]),               # PR: "gerar prova" na tela de procedimentos
  'assessment_questions':      ([TR,PR], [TR,PR]),
  'normative_certs':           ([TR,AU], [TR]),                  # tem CPF: Visão Geral NÃO lê
  'non_conformities':          ([NC,AU,VG], [NC]),
  'doc_control':               ([DO,VG,AU], [DO]),
  'doc_control_renewals':      ([DO,VG,AU], [DO]),
  'legal_obligations':         ([DO,VG,AU], [DO]),
  'obligation_realizations':   ([DO,VG], [DO]),
  'matriz_documentos':         ([DO,VG], [DO]),
  'matriz_metodologia':        ([DO,VG], [DO]),
  'matriz_registros_externos': ([DO,VG], [DO]),
  'matriz_revisoes':           ([DO,VG], [DO]),
  'sst_programs':              ([SS,DO,VG], [SS]),
})

# tabelas legadas com política "só o dono do registro" (coluna userId): ficam como estão; só tira o acesso público
LEGADAS_DONO = ['documentos', 'obrigacoes', 'rncs']
# nunca acessível pela API (só o servidor/cron lê)
SOMENTE_SERVIDOR = ['app_segredos']
