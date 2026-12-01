-- Alertas de SMS gerados pelo sistema (modelo FOR-TR-SMS-004, Rev. 02)
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv). Requer 20261130_incidentes_alertas.sql e a carga inicial.
-- Cada alerta fica ligado ao incidente de mesmo número. Os PDFs foram enviados ao bucket privado incidentes-anexos.
-- Idempotente: números já existentes não são alterados.

INSERT INTO alertas_sms (numero, data_emissao, titulo, tipo, incidente_id, descricao, causas_imediatas, recomendacoes, recomendacoes_adicionais, impactos_riscos, observacoes)
SELECT v.numero, v.data_emissao, v.titulo, v.tipo, i.id, v.descricao, v.causas, v.rec, v.rec2, v.imp, v.obs
FROM (VALUES
  ($q$001/2025$q$, DATE '2026-12-01', $q$DERRAMAMENTO DE PRODUTO QUÍMICO NA MOVIMENTAÇÃO DE IBC$q$, $q$Incidente interno$q$, $q$001/2025$q$, $q$Durante a atividade de movimentação de carga rotineira na base de Rio das Ostras, a lança da empilhadeira perfurou um IBC e provocou o derramamento de 850 litros do produto monoetilenoglicol.$q$, $q$Perfuração do IBC pela lança da empilhadeira durante a movimentação da carga.
Posicionamento inadequado da lança em relação às embalagens durante a manobra.$q$, $q$Verificar o posicionamento da lança e dos garfos antes de avançar sobre cargas e embalagens.
Solicitar apoio de um colaborador para orientar as manobras em áreas de armazenamento.
Manter as FDS dos produtos disponíveis e material de contenção de derramamento próximo à operação.$q$, $q$Em caso de derramamento: interromper a atividade, isolar a área e acionar o QSMS.
Seguir os procedimentos de movimentação de cargas (NR 11).$q$, $q$Contaminação do solo e de recursos hídricos.
Exposição de colaboradores ao produto químico.
Perda de produto e danos às embalagens.
Paralisação da operação para contenção e limpeza.$q$, $q$Alerta gerado pelo sistema em 01/12/2026 a partir dos dados do incidente; revisar causas e recomendações antes de divulgar.$q$),
  ($q$001/2026$q$, DATE '2026-12-01', $q$LESÃO NO PÉ DURANTE A MONTAGEM DE CILINDRO NO PÓRTICO$q$, $q$Incidente interno$q$, $q$001/2026$q$, $q$Durante a manutenção do pórtico, na montagem de quatro cilindros, o segundo cilindro foi apoiado sobre a estrutura e sustentado por corda, devido ao peso. Ao ser movimentado para ajuste de posição, deslocou-se diretamente para o ponto de encaixe e prensou o pé de um colaborador na extremidade oposta, causando lesão no dedo do pé direito.$q$, $q$Movimentação de equipamento pesado sustentado por corda.
Deslocamento repentino do cilindro durante o ajuste de posição.
Colaborador posicionado na extremidade do cilindro, na área de prensagem.$q$, $q$Cumprir os procedimentos de QSMS em todas as etapas da atividade.
Usar dispositivos adequados ao peso do equipamento; não improvisar a sustentação.
Manter pés e mãos fora da área de prensagem durante a movimentação.$q$, $q$Participar do treinamento da equipe do Cleaning Services.
O descumprimento dos procedimentos de segurança pode resultar em advertência.$q$, $q$Esmagamento de mãos, pés e dedos.
Atendimento médico e afastamento do trabalho.
Danos ao equipamento.
Atraso na manutenção do pórtico.$q$, $q$Alerta gerado pelo sistema em 01/12/2026 a partir dos dados do incidente; revisar causas e recomendações antes de divulgar.$q$),
  ($q$003/2026$q$, DATE '2026-12-01', $q$PERFURAÇÃO NA MÃO COM FERRAMENTA MANUAL$q$, $q$Incidente interno$q$, $q$003/2026$q$, $q$Durante atividade rotineira de tratamento de efluentes, ao manusear uma ferramenta manual para coleta de material, o instrumento deslocou-se em direção à mão direita do colaborador e a perfurou.$q$, $q$Manuseio de ferramenta manual de forma inadequada, com improviso.
Deslocamento da ferramenta em direção à mão durante o uso.$q$, $q$Não improvisar máquinas e ferramentas; usar sempre o equipamento adequado à tarefa.
Priorizar a segurança e buscar a melhor forma de realizar a atividade.
Realizar a análise de risco da tarefa antes de iniciar.$q$, $q$Exercer o direito de recusa quando a atividade não estiver segura.
Participar das reciclagens de treinamento: percepção de risco e comportamento seguro.
O SMS fará visitas rotineiras para verificar a eficácia dos treinamentos.$q$, $q$Perfurações e cortes nas mãos.
Contato com material contaminado durante a coleta.
Atendimento médico e afastamento do trabalho.$q$, $q$Alerta gerado pelo sistema em 01/12/2026 a partir dos dados do incidente; revisar causas e recomendações antes de divulgar.$q$),
  ($q$004/2026$q$, DATE '2026-12-01', $q$ACIONAMENTO ACIDENTAL DA PISTOLA DE LIMPEZA NA DESCONTAMINAÇÃO DE TANQUE$q$, $q$Incidente interno$q$, $q$004/2026$q$, $q$Durante a descontaminação de um tanque, na passagem da pistola de limpeza de um colaborador para outro, o gatilho do equipamento agarrou na estrutura do tanque e acionou a pistola, causando lesão na mão direita de um colaborador que atuava como vigia.$q$, $q$Gatilho da pistola preso na estrutura do tanque durante a passagem do equipamento.
Acionamento involuntário da pistola de limpeza.
Pouca familiaridade da equipe com a atividade onshore.$q$, $q$Seguir os procedimentos de descontaminação de tanques.
Participar dos treinamentos e capacitações da atividade.
Ter atenção ao gatilho e aos pontos de enrosco ao passar ou posicionar a pistola.$q$, $q$Conhecer os Aspectos e Impactos / Perigos e Riscos da atividade.
Manter a percepção de risco durante toda a operação.$q$, $q$Lesões nas mãos por jato de alta pressão.
Atendimento médico e afastamento do trabalho.
Danos ao equipamento.$q$, $q$Alerta gerado pelo sistema em 01/12/2026 a partir dos dados do incidente; revisar causas e recomendações antes de divulgar.$q$),
  ($q$005/2026$q$, DATE '2026-12-01', $q$QUEDA DE TANQUE DOS GARFOS DA EMPILHADEIRA COM DERRAMAMENTO DE PRODUTO$q$, $q$Incidente interno$q$, $q$005/2026$q$, $q$Durante a atividade de transbordo, ao retirar um tanque já envasado, o tanque deslizou nos garfos da empilhadeira e se movimentou de forma repentina. O deslocamento cisalhou as guias da empilhadeira e o produto foi derramado no piso do galpão operacional.$q$, $q$Posicionamento inadequado ou insuficiente do tanque sobre os garfos, permitindo o deslocamento da carga.
Falha na verificação da estabilidade e do posicionamento da carga antes de iniciar a movimentação.
Não atendimento aos requisitos do procedimento interno para movimentação segura de cargas com empilhadeira.$q$, $q$Verificar a estabilidade e o posicionamento do tanque nos garfos antes de movimentá-lo.
Seguir o procedimento interno Tiger Rentank de movimentação de cargas com empilhadeira (NR 11).
Aplicar o checklist de inspeção pré-movimentação, em implantação.$q$, $q$Em caso de derramamento: interromper a atividade, isolar a área e acionar o QSMS.
Operadores de empilhadeira participarão de capacitação e reciclagem, com avaliação de eficácia e inspeções comportamentais.$q$, $q$Derramamento de produto químico no solo.
Danos ao tanque e às guias da empilhadeira.
Risco de exposição de colaboradores ao produto.
Paralisação da operação para contenção e limpeza.$q$, $q$Alerta gerado pelo sistema em 01/12/2026 a partir dos dados do incidente; revisar causas e recomendações antes de divulgar.$q$),
  ($q$006/2026$q$, DATE '2026-12-01', $q$QUEDA NO INTERIOR DE TANQUE POR ACESSO SEM ESCADA$q$, $q$Incidente interno$q$, $q$006/2026$q$, $q$Durante a limpeza interna de um tanque, um colaborador terceirizado acessou o interior do equipamento descendo diretamente pela estrutura, sem utilizar a escada disponível. Perdeu o equilíbrio, escorregou e caiu no fundo do tanque, sofrendo impacto no cotovelo direito. A atividade foi interrompida e o colaborador recebeu o primeiro atendimento e foi encaminhado ao hospital.$q$, $q$Acesso ao interior do tanque pela estrutura, sem usar a escada apropriada.
Busca por produtividade em detrimento da segurança.
Perda de equilíbrio e escorregão durante a descida.$q$, $q$Usar sempre escada apropriada, posicionada com segurança, para entrar e sair do tanque.
Avaliar os riscos antes de iniciar a atividade e não improvisar.
Interromper a atividade sempre que não houver condições seguras.$q$, $q$Comunicar à liderança e ao QSMS condições e comportamentos inseguros.
A segurança é responsabilidade individual e coletiva, de colaboradores próprios e terceiros.$q$, $q$Quedas com fraturas e contusões.
Atendimento médico e afastamento do trabalho.
Paralisação da atividade.$q$, $q$Alerta gerado pelo sistema em 01/12/2026 a partir dos dados do incidente; revisar causas e recomendações antes de divulgar.$q$)
) AS v(numero, data_emissao, titulo, tipo, inc_numero, descricao, causas, rec, rec2, imp, obs)
LEFT JOIN incidentes i ON i.numero = v.inc_numero
ON CONFLICT (numero) DO NOTHING;
