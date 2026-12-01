-- Incidente 005/2026: ação corretiva e observações a partir do Relatório de Investigação (FOR-TR-SMS-004-01 RV04).
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv). O PDF do relatório foi enviado ao bucket privado incidentes-anexos
-- (categoria "Relatório de investigação"). Só preenche os campos vazios; não altera datas nem status da planilha.

UPDATE incidentes
SET acao_corretiva = COALESCE(NULLIF(acao_corretiva, ''),
      $q$Revisar e implementar procedimento específico para movimentação de tanques (critérios de posicionamento da carga, métodos de fixação e validação operacional antes do transporte); aplicar checklist obrigatório de inspeção pré-movimentação (estabilidade da carga, posicionamento nos garfos e condições seguras de deslocamento); capacitar e reciclar todos os operadores de empilhadeira nos requisitos do procedimento interno, com avaliações de eficácia e inspeções comportamentais periódicas em campo.$q$),
    observacoes = COALESCE(NULLIF(observacoes, ''),
      $q$Relatório de investigação (FOR-TR-SMS-004-01 RV04) anexado. O relatório traz prazo de 15/05/2026 (anterior ao incidente, de 28/05/2026) e encerramento "1508/2026" (provável erro de digitação); foram mantidas as datas da planilha (prazo 28/06/2026 e eficácia 28/08/2026). No relatório o follow-up consta "Em andamento" e a eficácia sem marcação; no sistema segue Concluído / Eficaz, como na planilha.$q$)
WHERE numero = '005/2026';
