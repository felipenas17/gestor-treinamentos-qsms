-- Gestão de Emergência — carga inicial
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv). Requer 20261202_emergencia.sql e os arquivos já enviados à pasta emergencia-docs.
-- Fontes: Cronograma de Emergência 2026 (xlsx), 3 atas de reunião da Brigada (PDF), modelo de ata (Word), 4 relatórios de
-- simulado (NR 33, NR 35 x2, Manipulação de Químicos), Mapa de Incêndio (10 plantas de Macaé) e planos IT-PECIP-001/002 (24/04/2024).
-- 2026: só entra o que tem evidência (atas e relatórios) + os itens de dezembro ainda por fazer. 2027: plano gerado pelo mesmo padrão
-- do cronograma de 2026 (reunião na 2ª quarta-feira em Macaé e na quinta seguinte em Rio das Ostras; simulados nas mesmas semanas).

INSERT INTO emerg_cenarios (unidade, nome, ordem) VALUES
  ('Macaé', 'Atropelamento por empilhadeira', 1),
  ('Macaé', 'Queda em diferença de nível – trabalho em altura', 2),
  ('Macaé', 'Incêndio em geral', 3),
  ('Macaé', 'Incêndio / explosão no galpão de transbordo', 4),
  ('Macaé', 'Vazamento de produto químico – galpão de transbordo', 5),
  ('Macaé', 'Vazamento de produto químico em geral', 6),
  ('Macaé', 'Colisões / abalroamento', 7),
  ('Macaé', 'Acidentes com manipulação de químicos', 8),
  ('Macaé', 'Acidente com eletricidade', 9),
  ('Macaé', 'Acidentes pessoais em geral', 10),
  ('Macaé', 'Acidente de trânsito', 11),
  ('Macaé', 'Acidente no site de clientes', 12),
  ('Macaé', 'Acidente em espaço confinado', 13),
  ('Rio das Ostras', 'Atropelamento por empilhadeira', 1),
  ('Rio das Ostras', 'Queda em diferença de nível – trabalho em altura', 2),
  ('Rio das Ostras', 'Incêndio no prédio administrativo', 3),
  ('Rio das Ostras', 'Incêndio / explosão em processos de transbordo e mix', 4),
  ('Rio das Ostras', 'Vazamento de produto químico – galpão de transbordo', 5),
  ('Rio das Ostras', 'Vazamento de produto químico em geral – plug in play e pátio', 6),
  ('Rio das Ostras', 'Colisões / abalroamento', 7),
  ('Rio das Ostras', 'Acidentes com manipulação de químicos', 8),
  ('Rio das Ostras', 'Acidente com eletricidade', 9),
  ('Rio das Ostras', 'Acidentes pessoais em geral', 10),
  ('Rio das Ostras', 'Acidente de trânsito', 11),
  ('Rio das Ostras', 'Acidente em espaço confinado', 12),
  ('Rio das Ostras', 'Vazamento de produto químico – galpão de não inflamáveis', 13)
ON CONFLICT (unidade, nome) DO NOTHING;

INSERT INTO emerg_reunioes (unidade, ordem_plano, numero_ata, data_prevista, data_realizada, hora_inicio, hora_fim, local, pauta, status, observacoes) VALUES
  ('Macaé', NULL, 1, NULL, '2026-03-20', '15:00', '16:00', 'Site de Macaé', 'Necessidades de melhoria na sinalização e demarcação dos pontos onde estão os hidrantes e extintores do site
Projetos para a equipe de brigada em 2026
Planejamento e organograma de reuniões da Brigada para 2026', 'Realizada', 'Ata assinada anexada. O título da ata diz "1ª Reunião" e o texto diz "décima reunião" — conferir a numeração.'),
  ('Macaé', NULL, 2, NULL, '2026-03-27', '15:00', '16:00', 'Site de Macaé', 'Conhecimento e verificação dos extintores presentes no site, uso correto, manejo e materiais utilizados em caso de sinistro
Responsabilidade de cada membro da Brigada e sua área de atuação', 'Realizada', 'Ata assinada anexada.'),
  ('Rio das Ostras', NULL, 8, NULL, '2026-07-30', '11:00', '12:00', 'Site de Rio das Ostras', 'Pontos de melhoria da sinalização de hidrantes e extintores do site
Orientação aos brigadistas para a realização do check list mensal da Brigada', 'Realizada', 'Ata assinada anexada. O texto da ata diz "trigésimo dia do mês de junho", mas a ata está datada e assinada em 30/07/2026 — conferir o mês.'),
  ('Macaé', 12, NULL, '2026-12-09', NULL, NULL, NULL, 'Site de Macaé', NULL, 'Planejada', NULL),
  ('Rio das Ostras', 12, NULL, '2026-12-10', NULL, NULL, NULL, 'Site de Rio das Ostras', NULL, 'Planejada', NULL);

-- Plano 2027: reunião na 2ª quarta-feira do mês (Macaé) e na quinta seguinte (Rio das Ostras), como no cronograma de 2026
INSERT INTO emerg_reunioes (unidade, ordem_plano, data_prevista, local, status)
SELECT u.unidade, m.n,
       (make_date(2027, m.n, 1) + (((3 - extract(dow FROM make_date(2027, m.n, 1))::int) + 7) % 7) + 7 + u.deslocamento)::date,
       u.local, 'Planejada'
FROM generate_series(1, 12) AS m(n)
CROSS JOIN (VALUES ('Macaé', 0, 'Site de Macaé'), ('Rio das Ostras', 1, 'Site de Rio das Ostras')) AS u(unidade, deslocamento, local);

INSERT INTO emerg_simulados (unidade, tema, titulo, cenario_ids, data_prevista, data_realizada, local_evento, equipes_avaliadas, objetivos,
  cronologia, nota_tempo, observacoes, conclusao, status, notas) VALUES
  ('Macaé', 'NR 33', 'Queda do colaborador no interior do espaço confinado durante a limpeza de tanque.', ARRAY(SELECT id FROM emerg_cenarios WHERE unidade = 'Macaé' AND nome = 'Acidente em espaço confinado'), '2026-03-27', '2026-03-27', 'Área de manutenção', 'Macaé, Rio das Ostras e Cleaning Services', 'Treinamento prático de resgate para atendimento a espaço confinado
Avaliação do tempo de resposta durante o atendimento à vítima de trabalho em espaço confinado
Avaliação das Equipes de Emergência de Macaé, Rio das Ostras e Cleaning Services', '[{"hora": "14:00", "texto": "Identificação do evento pelo brigadista."}, {"hora": "14:00", "texto": "Acionamento dos demais brigadistas através do rádio com código de comunicação (Atento Brigada / Echo Charles)"}, {"hora": "14:04", "texto": "Chegada da equipe de emergência no local do evento (Área de manutenção)"}, {"hora": "14:04", "texto": "Avaliação do cenário e medição do espaço confinado (medição realizada através do equipamento Altair 4XR)"}, {"hora": "14:05", "texto": "Entrada do brigadista no interior do tanque para avaliação da vítima"}, {"hora": "14:06", "texto": "Montagem dos materiais de resgate (sistema de redução 4X1)"}, {"hora": "14:09", "texto": "Início da imobilização da vítima e colocação na maca envelope."}, {"hora": "14:11", "texto": "Término da imobilização e início da mobilidade da vítima."}, {"hora": "14:12", "texto": "Início da retirada da vítima"}, {"hora": "14:14", "texto": "Retirada da vítima do espaço confinado."}, {"hora": "14:14", "texto": "Transporte para o ponto de recepção da ambulância"}]'::jsonb, 'Utilizado o mesmo tempo estudado de chegada da ambulância na unidade da Tiger Rentank.', '## Acionamento da Equipe de Emergência
- O colaborador que observou o evento realizou o acionamento correto.
- O primeiro brigadista, que recebeu a comunicação, realizou o acionamento/comunicação com a equipe através de rádio utilizando o padrão universal de comunicação (código).
## Atendimento à Emergência
- Os brigadistas realizaram a análise do cenário para identificação dos possíveis riscos.
- Equipe de brigada atenta e respondeu adequadamente o comunicado dirigindo-se ao ponto do evento.
- A equipe selecionou adequadamente os materiais para o resgate.
- Os resgatistas realizaram os procedimentos de montagem de maca e sistema de imobilização corretamente.', 'O treinamento foi considerado eficiente e bem executado pela equipe de emergência, atendendo a todo o planejado, descrito no plano de emergência e tempo estimado.', 'Realizado', 'Relatório de origem: 2026.03.27 - NR 33.pptx. Textos copiados do relatório.'),
  ('Macaé', 'NR 35', 'Queda do colaborador de trabalho em altura durante a limpeza de tanque.', ARRAY(SELECT id FROM emerg_cenarios WHERE unidade = 'Macaé' AND nome = 'Queda em diferença de nível – trabalho em altura'), '2026-06-26', '2026-06-25', 'Área de Fracionamento', 'Macaé', 'Treinamento prático de resgate para atendimento a trabalho em altura
Avaliação do tempo de resposta durante o atendimento à vítima de trabalho em altura
Avaliação da Equipe de Emergência de Macaé', '[{"hora": "15:35", "texto": "Identificação do evento pelo brigadista."}, {"hora": "15:36", "texto": "Acionamento dos demais brigadistas através do rádio com código de comunicação (Atento Brigada / Echo Charles)"}, {"hora": "15:38", "texto": "Chegada da equipe de emergência no local do evento (Área de Fracionamento)"}, {"hora": "15:40", "texto": "Avaliação do cenário"}, {"hora": "15:41", "texto": "Avaliação do cenário, identificação dos riscos existentes e isolamento da área"}, {"hora": "15:43", "texto": "Preparação e montagem para resgate/atendimento da vítima."}, {"hora": "15:45", "texto": "Início da imobilização da vítima e colocação na maca envelope."}, {"hora": "15:47", "texto": "Início da avaliação, tratamento e imobilização da vítima"}, {"hora": "15:50", "texto": "Término da imobilização e início da mobilidade da vítima"}, {"hora": "15:51", "texto": "Finalização da imobilização da vítima e transporte para o ponto de recepção da ambulância"}]'::jsonb, 'Utilizado o mesmo tempo estudado de chegada da ambulância na unidade da Tiger Rentank, conforme simulação realizada em 2025. A Tiger Rentank mantém contrato com a empresa RedFlag para ambulância.', '## Acionamento da Equipe de Emergência
- O colaborador que observou o evento realizou o acionamento imediato ao brigadista do setor.
- O primeiro brigadista, que recebeu a comunicação, realizou o acionamento/comunicação com a equipe através de rádio utilizando o padrão universal de comunicação (código).
## Atendimento à Emergência
- Os brigadistas realizaram a análise do cenário para identificação dos possíveis riscos.
- Equipe de brigada atenta e respondeu adequadamente o comunicado dirigindo-se ao ponto do evento.
- A equipe selecionou adequadamente os materiais para o resgate.
- Os resgatistas realizaram os procedimentos de montagem de maca e sistema de imobilização corretamente.
- A vítima foi socorrida dentro dos padrões determinados para o evento.', 'O treinamento foi considerado eficiente e bem executado.
Todos os pontos de melhorias foram avaliados e discutidos com a equipe.
A vítima foi resgatada conforme planejamento.
Tempo gasto de resposta atende a necessidade e planejamento.
Houve participação positiva do efetivo da equipe de emergência e demais ocupantes do site.
Realizado feedback com equipe para conclusão e lições aprendidas durante o simulado.
Dúvidas respondidas e sanadas.', 'Realizado', 'Relatório de origem: 2026.06.25 - Simulado NR 35.ppt. O cronograma previa Macaé em 26/06 (e Rio das Ostras em 25/06); os relatórios estão com as datas trocadas (25/06 Macaé, 26/06 Rio das Ostras). O item das 15:47 está cortado no slide ("...imobilização da"); completado com "vítima".'),
  ('Rio das Ostras', 'NR 35', 'Queda do colaborador de trabalho em altura durante a operação de fracionamento.', ARRAY(SELECT id FROM emerg_cenarios WHERE unidade = 'Rio das Ostras' AND nome = 'Queda em diferença de nível – trabalho em altura'), '2026-06-25', '2026-06-26', 'Área de Fracionamento', 'Rio das Ostras', 'Treinamento prático de resgate para atendimento a trabalho em altura na planta de Rio das Ostras
Avaliação do tempo de resposta durante o atendimento à vítima de trabalho em altura
Avaliação da Equipe de Emergência de Rio das Ostras', '[{"hora": "11:04", "texto": "Identificação do evento pelo brigadista."}, {"hora": "11:06", "texto": "Acionamento dos demais brigadistas através do rádio com código de comunicação (Atento Brigada / Echo Charles)"}, {"hora": "11:08", "texto": "Chegada da equipe de emergência no local do evento (Área de Fracionamento)"}, {"hora": "11:10", "texto": "Avaliação do cenário"}, {"hora": "11:11", "texto": "Avaliação do cenário, identificação dos riscos existentes e isolamento da área"}, {"hora": "11:13", "texto": "Preparação e montagem para resgate em trabalho em altura."}, {"hora": "11:15", "texto": "Início da imobilização da vítima e colocação na maca envelope."}, {"hora": "11:18", "texto": "Término da imobilização e início da mobilidade da vítima."}, {"hora": "11:19", "texto": "Início da retirada da vítima"}, {"hora": "11:21", "texto": "Remoção da vítima até o ponto de recepção da ambulância"}]'::jsonb, 'Utilizado o mesmo tempo estudado de chegada da ambulância na unidade da Tiger Rentank Rio das Ostras, conforme simulação realizada em 2025. A Tiger Rentank mantém contrato com a empresa RedFlag para eventual acionamento de ambulância.', '## Acionamento da Equipe de Emergência
- O colaborador que observou o evento realizou o acionamento imediato ao brigadista do setor.
- O primeiro brigadista, que recebeu a comunicação, realizou o acionamento/comunicação com a equipe através de rádio utilizando o padrão universal de comunicação (código).
## Atendimento à Emergência
- Os brigadistas realizaram a análise do cenário para identificação dos possíveis riscos.
- Equipe de brigada atenta e respondeu adequadamente o comunicado dirigindo-se ao ponto do evento.
- A equipe selecionou adequadamente os materiais para o resgate.
- Os resgatistas realizaram os procedimentos de montagem de maca e sistema de imobilização corretamente.
- A vítima foi socorrida dentro dos padrões determinados para o evento.', 'O treinamento foi considerado eficiente e bem executado.
Todos os pontos de melhorias foram avaliados e discutidos com a equipe.
A vítima foi resgatada conforme planejamento.
Tempo gasto de resposta atende a necessidade e planejamento.
Houve participação positiva do efetivo da equipe de emergência e demais ocupantes do site.
Realizado feedback com equipe para conclusão e lições aprendidas durante o simulado.
Dúvidas respondidas e sanadas.', 'Realizado', 'Relatório de origem: 2026.06.26 - Simulado NR 35.ppt. O cronograma previa Rio das Ostras em 25/06; o relatório é de 26/06. O slide de ações do relatório cita "unidade de Macaé". O rodapé do relatório traz "Treinamentos quinzenais — início dia 28/07 (Macaé 08h e RDO 14h)".'),
  ('Macaé e Rio das Ostras', 'Manipulação de Químicos', 'Atendimento a colaborador em acidente ao manipular produto químico.', ARRAY(SELECT id FROM emerg_cenarios WHERE unidade = 'Macaé' AND nome = 'Acidentes com manipulação de químicos') || ARRAY(SELECT id FROM emerg_cenarios WHERE unidade = 'Rio das Ostras' AND nome = 'Acidentes com manipulação de químicos'), '2026-09-25', '2026-09-25', 'Área de Fracionamento', 'Macaé e Rio das Ostras', 'Treinamento prático de resgate e atendimento a trabalho de manipulação de produtos químicos
Avaliação do tempo de resposta durante o atendimento à vítima
Avaliação da Equipe de Emergência de Macaé e Rio das Ostras', '[{"hora": "09:07", "texto": "Identificação do evento pelo brigadista."}, {"hora": "09:09", "texto": "Acionamento dos demais brigadistas através do rádio com código de comunicação (Atento Brigada / Echo Charles)"}, {"hora": "09:11", "texto": "Chegada da equipe de emergência no local do evento (Área de Fracionamento)"}, {"hora": "09:12", "texto": "Avaliação do cenário"}, {"hora": "09:13", "texto": "Avaliação do cenário, identificação dos riscos existentes e isolamento da área"}, {"hora": "09:14", "texto": "Preparação e atendimento do colaborador acidentado com o produto químico."}, {"hora": "09:15", "texto": "Direcionamento do colaborador para o lava olhos conforme descrição da FDS."}, {"hora": "09:27", "texto": "Tratamento do colaborador no lava olhos."}, {"hora": "09:33", "texto": "Término do atendimento ao colaborador no lava olhos."}]'::jsonb, 'Devido ao tratamento ser realizado com precisão pela equipe não foi necessário conduzir o colaborador para hospital. A Tiger Rentank mantém contrato com a empresa RedFlag para eventual acionamento de ambulância.', NULL, 'As equipes de emergência de Macaé e Rio das Ostras demonstraram eficácia e prontidão no atendimento ao colaborador durante o evento de manipulação de produto químico, atuando de forma rápida, organizada e segura, obedecendo os procedimentos de segurança estabelecidos.', 'Realizado', 'Relatório de origem: 2026.09.25 - Simulado a Manipulação de Químicos.ppt (capa com 26/09/2026; arquivo com 25/09). O cronograma previa Rio das Ostras em 24/09 e Macaé em 25/09; o relatório é único e cita as duas equipes, por isso foi registrado como um simulado das duas unidades — confirmar.'),
  ('Rio das Ostras', 'Incêndio / Explosão', NULL, '{}'::uuid[], '2026-12-10', NULL, NULL, NULL, NULL, '[]'::jsonb, NULL, NULL, NULL, 'Planejado', NULL),
  ('Macaé', 'Incêndio / Explosão', NULL, '{}'::uuid[], '2026-12-11', NULL, NULL, NULL, NULL, '[]'::jsonb, NULL, NULL, NULL, 'Planejado', NULL);

-- Plano 2027 — simulados (mesmas semanas de 2026: NR 33 na 4ª sexta de março; NR 35 e Químicos na 4ª quinta de junho e setembro,
-- Rio das Ostras na quinta e Macaé na sexta; Incêndio / Explosão na 2ª quinta de dezembro)
INSERT INTO emerg_simulados (unidade, tema, data_prevista, status) VALUES
  ('Macaé', 'NR 33', '2027-03-26', 'Planejado'),
  ('Rio das Ostras', 'NR 35', '2027-06-24', 'Planejado'),
  ('Macaé', 'NR 35', '2027-06-25', 'Planejado'),
  ('Rio das Ostras', 'Manipulação de Químicos', '2027-09-23', 'Planejado'),
  ('Macaé', 'Manipulação de Químicos', '2027-09-24', 'Planejado'),
  ('Rio das Ostras', 'Incêndio / Explosão', '2027-12-09', 'Planejado'),
  ('Macaé', 'Incêndio / Explosão', '2027-12-10', 'Planejado');

INSERT INTO emerg_acoes (simulado_id, descricao, ordem) VALUES
  ((SELECT id FROM emerg_simulados WHERE tema = 'NR 33' AND data_realizada = '2026-03-27'), 'Verificar materiais de resgate para as unidades de Macaé.
Corda
Mosquetão
Polias duplas
Fita tubular
Tripé de resgate
Outros', 1),
  ((SELECT id FROM emerg_simulados WHERE tema = 'NR 33' AND data_realizada = '2026-03-27'), 'Promover treinamento periódico para o resgate em espaço confinado.', 2),
  ((SELECT id FROM emerg_simulados WHERE tema = 'NR 35' AND data_realizada = '2026-06-25'), 'Verificar materiais de resgate para a unidade de Macaé:
Maca
Corda
Mosquetão
Polias duplas
Fita tubular
Tripé de resgate
Outros', 1),
  ((SELECT id FROM emerg_simulados WHERE tema = 'NR 35' AND data_realizada = '2026-06-26'), 'Verificar materiais de resgate para a unidade de Macaé:
Maca
Corda
Colete cervical
Polias duplas
Fita tubular
Outros', 1);

INSERT INTO emerg_anexos (reuniao_id, simulado_id, tipo, nome, url, tamanho_bytes) VALUES
  ((SELECT id FROM emerg_reunioes WHERE unidade = 'Macaé' AND data_realizada = '2026-03-20'), NULL, 'Ata assinada', 'Reunião da Brigada MC 2026.03.20.pdf', 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/atas/2026-03-20-reuniao-brigada-macae.pdf', 401794),
  ((SELECT id FROM emerg_reunioes WHERE unidade = 'Macaé' AND data_realizada = '2026-03-27'), NULL, 'Ata assinada', 'Reunião da Brigada MC 2026.03.27.pdf', 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/atas/2026-03-27-reuniao-brigada-macae.pdf', 419513),
  ((SELECT id FROM emerg_reunioes WHERE unidade = 'Rio das Ostras' AND data_realizada = '2026-07-30'), NULL, 'Ata assinada', 'Reunião da Brigada RDO 2026.07.30.pdf', 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/atas/2026-07-30-reuniao-brigada-rio-das-ostras.pdf', 394447),
  (NULL, (SELECT id FROM emerg_simulados WHERE tema = 'NR 33' AND data_realizada = '2026-03-27'), 'Relatório', '2026.03.27 - NR 33.pptx', 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/simulados/2026-03-27-nr33-macae.pptx', 4179934),
  (NULL, (SELECT id FROM emerg_simulados WHERE tema = 'NR 35' AND data_realizada = '2026-06-25'), 'Relatório', '2026.06.25 - Simulado NR 35.ppt', 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/simulados/2026-06-25-nr35-macae.ppt', 10743808),
  (NULL, (SELECT id FROM emerg_simulados WHERE tema = 'NR 35' AND data_realizada = '2026-06-26'), 'Relatório', '2026.06.26 - Simulado NR 35.ppt', 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/simulados/2026-06-26-nr35-rio-das-ostras.ppt', 2797568),
  (NULL, (SELECT id FROM emerg_simulados WHERE tema = 'Manipulação de Químicos' AND data_realizada = '2026-09-25'), 'Relatório', '2026.09.25 - Simulado a Manipulação de Químicos.ppt', 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/simulados/2026-09-25-manipulacao-de-quimicos.ppt', 4968448),
  (NULL, NULL, 'Documento', 'Cronograma de Emergência - 2026.xlsx', 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/referencia/Cronograma-de-Emergencia-2026.xlsx', 35099),
  (NULL, NULL, 'Documento', 'Modelo de ata - Reunião de Brigada.doc', 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/referencia/Modelo-de-ata-Reuniao-de-Brigada.doc', 1569792);

INSERT INTO emerg_mapas (unidade, nome, ordem, imagem_url, arquivo_nome) VALUES
  ('Macaé', 'Galpão Operacional', 1, 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/mapas/macae/01-galpao-operacional.png', 'Mapa de Incêndio.pptm — slide 1'),
  ('Macaé', 'Galpão de Manutenção', 2, 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/mapas/macae/02-galpao-de-manutencao.png', 'Mapa de Incêndio.pptm — slide 2'),
  ('Macaé', 'Galpão de Eslinga', 3, 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/mapas/macae/03-galpao-de-eslinga.png', 'Mapa de Incêndio.pptm — slide 3'),
  ('Macaé', 'Galpão de Transbordo', 4, 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/mapas/macae/04-galpao-de-transbordo.png', 'Mapa de Incêndio.pptm — slide 4'),
  ('Macaé', 'ADM (1º e 2º piso) e Refeitório', 5, 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/mapas/macae/05-adm-e-refeitorio.png', 'Mapa de Incêndio.pptm — slide 5'),
  ('Macaé', 'Almoxarifado e Casa de Máquina', 6, 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/mapas/macae/06-almoxarifado-e-casa-de-maquina.png', 'Mapa de Incêndio.pptm — slide 6'),
  ('Macaé', 'Área de convivência', 7, 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/mapas/macae/07-area-de-convivencia.png', 'Mapa de Incêndio.pptm — slide 7'),
  ('Macaé', 'Ilha Ecológica', 8, 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/mapas/macae/08-ilha-ecologica.png', 'Mapa de Incêndio.pptm — slide 8'),
  ('Macaé', 'ETE', 9, 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/mapas/macae/09-ete.png', 'Mapa de Incêndio.pptm — slide 9'),
  ('Macaé', 'Portaria', 10, 'https://dayvjhlaigacrtjnpguv.supabase.co/storage/v1/object/public/emergencia-docs/mapas/macae/10-portaria.png', 'Mapa de Incêndio.pptm — slide 10');

INSERT INTO emerg_contatos (categoria, unidade, nome, funcao, telefone, observacoes, ordem) VALUES
  ('Equipe interna', 'Macaé', 'Lauricio Bassi', 'Gestor de negócios', '(11) 93096 4848', NULL, 1),
  ('Equipe interna', 'Macaé', 'Diogo Sermoud', 'Coordenador de QSMS', '(22) 99229-5992', 'O plano de Rio das Ostras traz outro número para o mesmo nome — conferir.', 2),
  ('Equipe interna', 'Macaé', 'Rodrigo Cardoso', 'Gerente operacional', '(22) 99844-3685', NULL, 3),
  ('Equipe interna', 'Macaé', 'Abner França', 'Líder de operações', '(22) 99701-6248', NULL, 4),
  ('Equipe interna', 'Macaé', 'José Hugo', 'Técnico de Segurança do Trabalho', '(22) 99218-5838', NULL, 5),
  ('Equipe interna', 'Rio das Ostras', 'Lauricio Bassi', 'Gestor de negócios (Macaé)', '(11) 93096 4848', NULL, 6),
  ('Equipe interna', 'Rio das Ostras', 'Diogo Sermoud', 'Coordenador de QSMS (Macaé)', '(22) 99945-8979', 'O plano de Macaé traz outro número para o mesmo nome — conferir.', 7),
  ('Equipe interna', 'Rio das Ostras', 'Rodrigo Cardoso', 'Gerente operacional (Macaé)', '(22) 99844-3685', NULL, 8),
  ('Equipe interna', 'Rio das Ostras', 'Valquíria Dutra', 'Engenheira química', '(22) 99820-3188', NULL, 9),
  ('Equipe interna', 'Rio das Ostras', 'Juliano Barreto', 'Supervisor de operações', '(22) 99940-5478', NULL, 10),
  ('Equipe interna', 'Rio das Ostras', 'José Hugo', 'Técnico de Segurança do Trabalho (Macaé)', '(22) 99218-5838', NULL, 11),
  ('Equipe interna', 'Rio das Ostras', 'Alex Reis', 'Clariant (cliente)', '(21) 96700-8076', NULL, 12),
  ('Equipe interna', 'Rio das Ostras', 'Edson Junior', 'Clariant (cliente)', '(21) 96700-7992', NULL, 13),
  ('Órgão externo', 'Todas', 'Corpo de Bombeiros', NULL, '193', NULL, 14),
  ('Órgão externo', 'Todas', 'Ambulância do município de Macaé', NULL, '192', NULL, 15),
  ('Órgão externo', 'Todas', 'Polícia Militar', NULL, '190 / (22) 2762-0190', NULL, 16),
  ('Órgão externo', 'Todas', 'IBAMA', NULL, '(22) 2762-2012', NULL, 17),
  ('Órgão externo', 'Todas', 'Polícia Civil', NULL, '(22) 2791-4019', NULL, 18),
  ('Órgão externo', 'Todas', 'Exército', NULL, 'faleconoscosfpc1@1rm.eb.mil.br', 'No plano consta apenas este e-mail.', 19),
  ('Órgão externo', 'Todas', 'Polícia Federal', NULL, '(21) 2203-4000 / 3138-8050', NULL, 20),
  ('Órgão externo', 'Todas', 'Polícia Florestal', NULL, '(21) 2601-2010', NULL, 21),
  ('Hospital', 'Todas', 'Hospital Unimed Costa do Sol', NULL, '(22) 3399-3990 / 0800 970 9039', NULL, 22),
  ('Hospital', 'Macaé', 'Hospital Público de Macaé — HPM', NULL, '(22) 2773-0061', NULL, 23),
  ('Hospital', 'Macaé', 'Hospital São João Batista de Macaé', NULL, '(22) 2796-1505', NULL, 24),
  ('Hospital', 'Rio das Ostras', 'Mater Dei', NULL, '(22) 2776-5450', NULL, 25),
  ('Hospital', 'Rio das Ostras', 'Pronto Socorro de Rio das Ostras', NULL, '(22) 2760-6283 / (22) 2771-6367', NULL, 26),
  ('Apoio e resgate', 'Todas', 'Gerenciadora de resíduos — Solução Ambiental', 'Resgate e emergência ambiental', '(22) 99825-2070', NULL, 27),
  ('Apoio e resgate', 'Todas', 'RedFlag', 'Ambulância (contrato para acionamento)', NULL, 'Citada nos relatórios de simulado; o telefone não consta nos documentos recebidos.', 28);
-- Gestão de Emergência — inventário inicial a partir dos planos IT-PECIP-001 (Macaé) e IT-PECIP-002 (Rio das Ostras), rev. R00 de 24/04/2024.
-- Quantidades como estão no plano; todas entram como 'A conferir' (sem validade de recarga/teste até a Brigada informar).
INSERT INTO emerg_equipamentos (unidade, categoria, local, tipo, capacidade, quantidade, detalhe, fonte, observacoes, ordem) VALUES
  ('Macaé', 'Hidrante', 'Rua entre o galpão operacional e o de eslingas', NULL, NULL, 1, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 1),
  ('Macaé', 'Hidrante', 'Portaria', NULL, NULL, 1, 'Hidrante com 4 mangueiras de 1½" com LGE (líquido gerador de espuma)', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 2),
  ('Macaé', 'Ponto de mangueira', 'Portaria', NULL, NULL, 1, '4 mangueiras de 1½" cada ponto', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 1),
  ('Macaé', 'Ponto de mangueira', 'Galpão Operacional', NULL, NULL, 4, '4 mangueiras de 1½" cada ponto', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 2),
  ('Macaé', 'Ponto de mangueira', 'Galpão de Eslingas', NULL, NULL, 2, '4 mangueiras de 1½" cada ponto', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 3),
  ('Macaé', 'Ponto de mangueira', 'Galpão de Manutenção', NULL, NULL, 2, '4 mangueiras de 1½" cada ponto', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 4),
  ('Macaé', 'Ponto de mangueira', 'Administrativo', NULL, NULL, 2, '4 mangueiras de 1½" cada ponto', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 5),
  ('Macaé', 'Ponto de mangueira', 'Lado externo ao Almoxarifado', NULL, NULL, 1, '4 mangueiras de 1½" cada ponto', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 6),
  ('Macaé', 'Ponto de mangueira', 'Galpão de Transbordo', NULL, NULL, 2, '4 mangueiras de 2½" cada ponto', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 7),
  ('Macaé', 'Extintor', 'Administração', 'CO₂', '6 kg', 3, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 1),
  ('Macaé', 'Extintor', 'Refeitório', 'Água pressurizada', '10 L', 1, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 2),
  ('Macaé', 'Extintor', 'Vestiários', 'Água pressurizada', '6 kg', 1, NULL, 'IT-PECIP-001 R00 (24/04/2024)', 'No plano a água pressurizada do vestiário consta em kg (as demais são de 10 L) — conferir.', 3),
  ('Macaé', 'Extintor', 'Área de convivência', 'PQS', '6 kg', 1, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 4),
  ('Macaé', 'Extintor', 'Casa de máquinas', 'PQS', '6 kg', 2, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 5),
  ('Macaé', 'Extintor', 'Galpão Operacional', 'PQS', '6 kg', 3, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 6),
  ('Macaé', 'Extintor', 'Galpão Operacional', 'Água pressurizada', '10 L', 3, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 7),
  ('Macaé', 'Extintor', 'Galpão Operacional', 'CO₂', '6 kg', 5, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 8),
  ('Macaé', 'Extintor', 'Galpão de Eslingas', 'PQS', '6 kg', 2, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 9),
  ('Macaé', 'Extintor', 'Galpão de Eslingas', 'Água pressurizada', '10 L', 3, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 10),
  ('Macaé', 'Extintor', 'Galpão de Eslingas', 'CO₂', '6 kg', 3, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 11),
  ('Macaé', 'Extintor', 'Galpão de Manutenção', 'PQS', '6 kg', 2, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 12),
  ('Macaé', 'Extintor', 'Galpão de Manutenção', 'Água pressurizada', '10 L', 3, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 13),
  ('Macaé', 'Extintor', 'Galpão de Manutenção', 'CO₂', '6 kg', 2, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 14),
  ('Macaé', 'Extintor', 'Estação de Tratamento de Efluentes', 'CO₂', '6 kg', 1, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 15),
  ('Macaé', 'Extintor', 'Estação de Tratamento de Efluentes', 'PQS', '6 kg', 1, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 16),
  ('Macaé', 'Extintor', 'Portaria', 'CO₂', '6 kg', 2, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 17),
  ('Macaé', 'Extintor', 'CMI 1', 'CO₂', '4 kg', 2, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 18),
  ('Macaé', 'Extintor', 'CMI 2 – Transbordo', 'CO₂', '6 kg', 2, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 19),
  ('Macaé', 'Extintor', 'CMI 2 – Transbordo', 'PQS', '6 kg', 1, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 20),
  ('Macaé', 'Extintor', 'Almoxarifado', 'Água pressurizada', '10 L', 1, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 21),
  ('Macaé', 'Extintor', 'Almoxarifado', 'CO₂', '6 kg', 1, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 22),
  ('Macaé', 'Extintor', 'Transbordo', 'PQS', '6 kg', 14, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 23),
  ('Macaé', 'Canhão monitor (LGE)', 'Transbordo', NULL, NULL, 3, 'Canhões com 1.000 L de LGE (líquido gerador de espuma) cada', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 1),
  ('Macaé', 'Casa de bombas (CMI)', 'CMI 1 — ao lado da casa de máquinas operacionais', NULL, NULL, 1, 'Bomba jockey e eletrobomba', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 1),
  ('Macaé', 'Casa de bombas (CMI)', 'CMI 2 — área externa ao galpão de transbordo', NULL, NULL, 1, 'Bomba jockey, eletrobomba e bomba a diesel', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 2),
  ('Macaé', 'Alarme / sirene', 'Parte externa ao administrativo operacional, em frente ao galpão de eslingas', NULL, NULL, 1, NULL, 'IT-PECIP-001 R00 (24/04/2024)', NULL, 1),
  ('Macaé', 'Kit ambiental', 'Portaria', 'Bombona', '60 L', 1, 'Pó de serra e EPI', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 1),
  ('Macaé', 'Kit ambiental', 'Galpão de Transbordo', 'Bombona', '60 L', 3, 'Pó de serra e EPI', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 2),
  ('Macaé', 'Kit ambiental', 'Rua 01 – Portaria', 'Bombona', '60 L', 3, 'Pó de serra e EPI', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 3),
  ('Macaé', 'Kit ambiental', 'Rua 2 – Rua do Meio', 'Bombona', '60 L', 3, 'Pó de serra e EPI', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 4),
  ('Macaé', 'Kit ambiental', 'Rua 03 – Rua Almoxarifado', 'Bombona', '60 L', 3, 'Pó de serra e EPI', 'IT-PECIP-001 R00 (24/04/2024)', NULL, 5),
  ('Rio das Ostras', 'Hidrante', 'Calçada — entrada do portão principal', NULL, NULL, 1, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 1),
  ('Rio das Ostras', 'Ponto de mangueira', 'Galpão de Não Inflamáveis', NULL, NULL, 2, '4 mangueiras de 2½" × 15 m cada ponto', 'IT-PECIP-002 R00 (24/04/2024)', NULL, 1),
  ('Rio das Ostras', 'Ponto de mangueira', 'Galpão de Não Inflamáveis — pátio, área externa ao lado do galpão', NULL, NULL, 1, '4 mangueiras de 2½" × 15 m', 'IT-PECIP-002 R00 (24/04/2024)', NULL, 2),
  ('Rio das Ostras', 'Ponto de mangueira', 'Galpão de Transbordo e Mistura — pátio, próximo ao portão lateral do transbordo', NULL, NULL, 1, '4 mangueiras de 2½" × 15 m', 'IT-PECIP-002 R00 (24/04/2024)', NULL, 3),
  ('Rio das Ostras', 'Ponto de mangueira', 'Galpão Oficina — pátio, área ao lado do galpão', NULL, NULL, 1, '4 mangueiras de 2½" × 15 m', 'IT-PECIP-002 R00 (24/04/2024)', NULL, 4),
  ('Rio das Ostras', 'Ponto de mangueira', 'Prédio Administrativo — 2º andar', NULL, NULL, 1, '4 mangueiras de 2½" × 15 m', 'IT-PECIP-002 R00 (24/04/2024)', NULL, 5),
  ('Rio das Ostras', 'Extintor', 'Sala Operacional', 'CO₂', '6 kg', 1, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 1),
  ('Rio das Ostras', 'Extintor', 'CMI', 'CO₂', '6 kg', 1, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 2),
  ('Rio das Ostras', 'Extintor', 'Portaria', 'CO₂', '6 kg', 1, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 3),
  ('Rio das Ostras', 'Extintor', 'Galpão 01 – Galpão de Não Inflamáveis', 'PQS', '6 kg', 3, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 4),
  ('Rio das Ostras', 'Extintor', 'Galpão 01 – Galpão de Não Inflamáveis', 'Água pressurizada', '10 L', 1, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 5),
  ('Rio das Ostras', 'Extintor', 'Galpão 01 – Galpão de Não Inflamáveis', 'CO₂', '6 kg', 6, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 6),
  ('Rio das Ostras', 'Extintor', 'Galpão 02 – Transbordo', 'Pó ABC', '20 kg', 2, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 7),
  ('Rio das Ostras', 'Extintor', 'Galpão 02 – Transbordo', 'PQS', '6 kg', 4, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 8),
  ('Rio das Ostras', 'Extintor', 'Galpão 03 – Oficina', 'Água pressurizada', '10 L', 1, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 9),
  ('Rio das Ostras', 'Extintor', 'Galpão 03 – Oficina', 'CO₂', '6 kg', 2, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 10),
  ('Rio das Ostras', 'Canhão monitor (LGE)', 'Transbordo', NULL, NULL, 1, 'Canhão com 1.000 L de LGE (líquido gerador de espuma)', 'IT-PECIP-002 R00 (24/04/2024)', NULL, 1),
  ('Rio das Ostras', 'Canhão monitor (LGE)', 'Ao lado do portão secundário', NULL, NULL, 1, 'Canhão com 1.000 L de LGE (líquido gerador de espuma)', 'IT-PECIP-002 R00 (24/04/2024)', NULL, 2),
  ('Rio das Ostras', 'Canhão monitor (LGE)', 'Na divisa do terreno', NULL, NULL, 1, 'Canhão com 1.000 L de LGE (líquido gerador de espuma)', 'IT-PECIP-002 R00 (24/04/2024)', NULL, 3),
  ('Rio das Ostras', 'Casa de bombas (CMI)', 'CMI na área verde', NULL, NULL, 1, 'Bomba jockey, eletrobomba e bomba a diesel', 'IT-PECIP-002 R00 (24/04/2024)', 'O texto do plano diz "duas CMI" mas descreve apenas uma — conferir.', 1),
  ('Rio das Ostras', 'Alarme / sirene', 'Parte externa ao administrativo operacional, ao lado da entrada do vestiário', NULL, NULL, 1, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 1),
  ('Rio das Ostras', 'Kit ambiental', 'Galpão de Transbordo e MIX', 'Bombona', '60 L', 1, 'Pó de serra', 'IT-PECIP-002 R00 (24/04/2024)', NULL, 1),
  ('Rio das Ostras', 'Kit ambiental', 'Portaria', 'Bombona', '60 L', 1, 'Pó de serra', 'IT-PECIP-002 R00 (24/04/2024)', NULL, 2),
  ('Rio das Ostras', 'Kit ambiental', 'Frente do refeitório', 'Bombona', '60 L', 1, 'Pó de serra', 'IT-PECIP-002 R00 (24/04/2024)', NULL, 3),
  ('Rio das Ostras', 'Contenção', 'Transbordo', 'Caixa de contenção', '1.000 L', 1, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 1),
  ('Rio das Ostras', 'Contenção', 'Área verde', 'Cisterna de contenção', '30.000 L', 1, NULL, 'IT-PECIP-002 R00 (24/04/2024)', NULL, 2);
