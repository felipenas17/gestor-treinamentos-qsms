-- Indicadores do QSMS — ajustes confirmados em 02/12/2026
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
--
-- 1) TFCA: a ficha citava "inferior a 10" e "TFCA < 15" ao mesmo tempo. A meta vale 15
--    (igual ao Plano de Monitoramento e Medição); o texto passa a dizer 15 e a nota "Conferir" sai.
-- 2) Consumo de energia — Macaé: a meta mensal vale 11.220 kWh (igual ao Plano de Monitoramento e Medição),
--    em vez de 13.200 kWh.

UPDATE indicadores
SET meta_texto = 'Média anual inferior a 15 (TFCA < 15)',
    observacao = NULL,
    updated_at = now()
WHERE codigo = 'tfca'
  AND meta = '15'
  AND meta_texto = 'Média anual inferior a 10 (TFCA < 15)';

UPDATE indicadores
SET meta       = '11220',
    meta_texto = 'Total de consumo mensal de 11.220 kWh',
    updated_at = now()
WHERE codigo = 'energia-macae'
  AND meta = '13200';
