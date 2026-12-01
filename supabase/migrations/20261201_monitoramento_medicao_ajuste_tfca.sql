-- Monitoramento e Medição — ajuste pedido em 01/12/2026: a meta do TFCA vale 15 (igual à do Indicadores do QSMS).
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)

UPDATE monitoramento_medicao
SET metodo_medicao = 'Indicador de TFCA < 15'
WHERE o_que_medir = 'Taxa de frequência de acidente com afastamento'
  AND metodo_medicao = 'Indicador de TFCA < 10';

INSERT INTO monitoramento_medicao_revisoes (numero, descricao, data)
SELECT t.n,
       'Atualização de item — Taxa de frequência de acidente com afastamento (meta de TFCA de < 10 para < 15, igual à do Indicadores do QSMS)',
       DATE '2026-12-01'
FROM (SELECT COALESCE(MAX(numero), -1) + 1 AS n FROM monitoramento_medicao_revisoes) t
WHERE NOT EXISTS (
  SELECT 1 FROM monitoramento_medicao_revisoes
  WHERE descricao LIKE 'Atualização de item — Taxa de frequência de acidente com afastamento (meta de TFCA%'
);
