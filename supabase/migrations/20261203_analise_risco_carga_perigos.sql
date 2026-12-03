-- Análise de Risco — carga inicial (2/3): perigos (severidade × probabilidade antes e depois das ações)
-- Fonte: abas Análise Preliminar + Medidas de Redução de Risco das 15 planilhas. O risco (S × P) é calculado pelo banco.
-- A coluna "conferir" guarda divergências encontradas dentro das próprias planilhas (nada foi corrigido em silêncio).
-- Idempotente. Requer 20261203_analise_risco_carga_inicial.sql.

INSERT INTO risco_analise_perigos (analise_id, numero, departamento, atividade, perigo, habitual, pessoal_exposto, efeito, severidade, probabilidade, medidas, sev_pos, prob_pos, conferir)
SELECT a.id, v.numero, v.departamento, v.atividade, v.perigo, v.habitual, v.pessoal_exposto, v.efeito, v.severidade::smallint, v.probabilidade::smallint, v.medidas, v.sev_pos::smallint, v.prob_pos::smallint, v.conferir
FROM (VALUES
($q$PGRO$q$, $q$Cleaning Services$q$, 1, NULL, $q$Movimentação de Materiais e Equipamentos com Empilhadeira, Guincho, Munck ou Guindaste$q$, $q$Ruído$q$, true, $q$Equipe Cleaning Services$q$, $q$Perda auditiva induzida por ruído - PAIR$q$, 3, 3, $q$Utilização do equipamento de proteção auditiva.

Programa de Proteção Auditiva$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 2, NULL, $q$Movimentação de Materiais e Equipamentos com Empilhadeira, Guincho, Munck ou Guindaste$q$, $q$Tombamento de Cargas$q$, true, $q$Equipe Cleaning Services$q$, $q$Esmagamento, Lesões Diversas e Morte$q$, 4, 3, $q$Seguir o procedimento de movimentação de cargas.

Manter-se afastado da movimentação.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 3, NULL, $q$Movimentação de Materiais e Equipamentos com Empilhadeira, Guincho, Munck ou Guindaste$q$, $q$Prensamento / Esmagamento$q$, true, $q$Equipe Cleaning Services$q$, $q$Esmagamento, Lesões Diversas e Morte$q$, 4, 3, $q$Seguir o procedimento de movimentação de cargas;
Manter distância segura do raio de ação da movimentação;
Não colocar as mãos em cargas suspensas - Utilizar cabo guia;
Se comunicar preferencialmete por sinais.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 4, NULL, $q$Movimentação de Materiais e Equipamentos com Empilhadeira, Guincho, Munck ou Guindaste$q$, $q$Atropelamento$q$, true, $q$Equipe Cleaning Services$q$, $q$Esmagamento, Lesões Diversas e Morte$q$, 4, 3, NULL, 4, 2, $q$Medidas de redução de risco em branco$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 5, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Deposição e Movimentação Manual de Cargas$q$, true, $q$Equipe Cleaning Services$q$, $q$Prensamento de mãos e dedos$q$, 4, 3, $q$Utilizar luvas adequadas durante a movimentação;
Inspecionar previamento o material que será transportado para verificar se o mesmo não possui irregularidades que possam comprometer a segurança dos operadores.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 8, NULL, $q$Montagem, Desmontagem e Utilização de mangotes e tubulações$q$, $q$Ruptura / Soltura de mangotes$q$, true, $q$Equipe Cleaning Services$q$, $q$Projeção de Partes e Peças, Lesões Diversas e Cortes$q$, 3, 3, $q$Uso de cabo de segurança e grampo.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 9, NULL, $q$Montagem, Desmontagem e Utilização de mangotes e tubulações$q$, $q$Derramamento / Vazamento de de Produtos e/ou Resíduos$q$, true, $q$Equipe Cleaning Services$q$, $q$Contaminação do Solo e Água$q$, 4, 3, $q$Utilizar bandejas de contenção nas conexões;
Utilizar manta de absorção nas conexões;
Manter manta de absorção disponível e de fácil acesso.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 10, NULL, $q$Montagem, Desmontagem e Utilização de mangotes e tubulações$q$, $q$Estruturas$q$, true, $q$Equipe Cleaning Services$q$, $q$Cortes e lesões nas mãos e dedos$q$, 3, 3, $q$Utilização de luvas durante o manuseios dos materiais.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 11, NULL, $q$Trabalho em espaço confinado$q$, $q$Ambiente Confinado$q$, true, $q$Equipe Cleaning Services$q$, $q$Mau súbito, sufocamento, pânico, Deficiência ou Enriquecimento de Oxigênio e intoxicação.$q$, 5, 4, $q$Somente Permitida a entrada em Espaço Confinado o colaborador treinado e autorizado;
Avaliação atmosférica;
EPI;
Ventilação do ambiente;
ASO Apto.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 12, NULL, $q$Trabalho em espaço confinado$q$, $q$Incêndio / Explosão$q$, true, $q$Equipe Cleaning Services$q$, $q$Lesões Diversas , Perdas Patrimoniais e Morte$q$, 4, 3, $q$Equipamentos Intrinsicamente Seguros, Avaliação Atmosférica, Plano de Emergência / Resgate, Ferramentas Anti Faísca.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 13, NULL, $q$Utilização de Equipamentos / Ferramentas Pneumáticas$q$, $q$Pressão - Ruptura e projeção de partes e peças.$q$, true, $q$Equipe Cleaning Services$q$, $q$Projeção, Batida Contra, Cortes, Lesões Diversas e Morte$q$, 3, 3, $q$Equipamentos Adequados com itens de segurança obrigatórios, Manutenção de Equipamentos, Equipamentos Aferidos / Calibrados, Dispositivos de Segurança e Alívio, Dispositivos de Retenção (Mão Amiga) e EPI$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 14, NULL, $q$Utilização de Equipamentos Elétricos$q$, $q$Choque elétrico$q$, true, $q$Equipe Cleaning Services$q$, $q$Parada Cardiorespiratória, Queimaduras e Morte$q$, 4, 3, $q$Utilizar cabos e conexões conforme NR 10;
Realizar inspeção nos cabos, conexões e equipamentos;
Não utilizar cabos danificados / com fiações expostas.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 15, NULL, $q$Utilização de Equipamentos Elétricos$q$, $q$Incêndio$q$, true, $q$Equipe Cleaning Services$q$, $q$Lesões Diversas , Perdas Patrimoniais e Morte$q$, 4, 3, NULL, 3, 2, $q$Medidas de redução de risco em branco$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 16, NULL, $q$Utilização de equipamentos hidráulicos$q$, $q$Contato com Jato de Água Pressurizada$q$, true, $q$Equipe Cleaning Services$q$, $q$Cortes / Lesões diversas no Corpo, Lesões no Olhos e Face$q$, 3, 3, $q$EPI;
Não projetor o jato d'água em direção a outros colaboradores ou partes do corpo.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 17, NULL, $q$Manuseio de Válvulas e Mangotes$q$, $q$Ruptura e projeção de válvula e mangotes (batida contra)$q$, true, $q$Equipe Cleaning Services$q$, $q$Projeção, Batida Contra, Cortes, Lesões Diversas e Morte$q$, 3, 3, $q$Uso de cabo de segurança e grampo.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 18, NULL, $q$Emissão / Descarte de Resíduos$q$, $q$Geração de Resíduo (Efluente, Comum, Contaminado, etc)$q$, true, $q$Equipe Cleaning Services$q$, $q$Contaminação de Solo e Água$q$, 4, 3, $q$Utilizar bandejas de contenção nas conexões;
Utilizar manta de absorção nas conexões;
Manter manta de absorção disponível e de fácil acesso.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 19, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Produto Químico$q$, true, $q$Equipe Cleaning Services$q$, $q$Intoxicação / Alergias / Dermatites / Queimaduras Químicas$q$, 4, 4, $q$Utilização correta dos EPI's;
Disponibilização das FISPQ's.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 20, NULL, $q$Trabalho em Altura$q$, $q$Queda em Diferença de Nível$q$, true, $q$Equipe Cleaning Services$q$, $q$Fraturas, Torções, Luxações e Morte$q$, 5, 4, $q$Utilização correta dos EPI's;
Utilização dos equipamentos de retenção de quedas;
Permitido o trabalho apenas por colaboradores treinados com Aptidão no ASO.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 21, NULL, $q$Circulação de Pessoas$q$, $q$Queda de Mesmo Nível$q$, true, $q$Equipe Cleaning Services$q$, $q$Cotes, Lesões e Fraturas$q$, 3, 3, $q$Manter o Layout de operações seguro e organizado;
Manter atenção durante deslocamento.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 22, NULL, $q$Contato com oriundos de petróleo$q$, $q$NORM$q$, true, $q$Equipe Cleaning Services$q$, $q$Contaminação$q$, 4, 3, $q$Treinamento em NR 37;
Utilização dos EPI's definidos pelo programa de radioproteção;
Monitoramento através dos dosímetros;
Descontaminação dos materiais e equipamentos;
Sinalização.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 23, NULL, $q$Logística de pessoal$q$, $q$Transporte de colaboradores e Aeronave$q$, true, $q$Equipe Cleaning Services$q$, $q$Colisões, lesões diversas, queda da aeronave e morte$q$, 5, 4, $q$Qualificação de fornecedor de transporte, treinamento de CBSP e THUET$q$, 3, 3, NULL),
($q$PGRO$q$, $q$ETE$q$, 1, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Ruído$q$, true, $q$ETE$q$, $q$Perda auditiva, fadiga e estresse$q$, 2, 3, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 2, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Atropelamento$q$, true, $q$ETE$q$, $q$Lesões diversas, esmagamento e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 3, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Abalrroamento$q$, true, $q$ETE$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 4, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Tombamento$q$, true, $q$ETE$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 5, NULL, $q$Movimentação Manual de Cargas$q$, $q$Prensamento$q$, true, $q$ETE$q$, $q$Lesões nas mãos e dedos$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 6, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Movimentação e Disposição de Cargas$q$, true, $q$ETE$q$, $q$Lesões osteomusculares, lesões diversas nas articulações e coluna$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 7, NULL, $q$Movimentação Manual de Cargas$q$, $q$Queda de Materias$q$, true, $q$ETE$q$, $q$Lesões diversas e esmagamento$q$, 2, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 8, NULL, $q$Trabalho em Altura$q$, $q$Queda de Mesmo Nível$q$, true, $q$ETE$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 4, $q$Escadas adequadas;
Procedimentos;
Treinamento;
Cinto de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 9, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Choque Elétrico$q$, true, $q$ETE$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 10, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Curto$q$, true, $q$ETE$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 11, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Incêndio$q$, true, $q$ETE$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 12, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Produto Químico$q$, true, $q$ETE$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 4, 3, $q$Disponibilidade das FISPQ's;
EPI (Luvas / Máscara / Óculos / Avental / Bota);
Lava Olhos com Chuveiro de Emergência;
PCR.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 13, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Vazamento / Derramamento$q$, true, $q$ETE$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Disponibilidade das FISPQ's;
EPI (Luvas / Máscara / Óculos / Avental / Bota);
Local com Contenção;
PCR.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 14, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Incompatibilidade$q$, true, $q$ETE$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, 3, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
Materiais de Contenção.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 15, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Incêndio$q$, true, $q$ETE$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Local adequado para o armazenamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 16, NULL, $q$Tratamento de Efluente$q$, $q$Utilização de Recursos Naturais (Água e Energia)$q$, true, $q$Meio Ambiente$q$, $q$Esgotamento de recursos naturais$q$, 5, 3, $q$Sinalização e treinamento;
Dispositivos automáticos de travamento / desligamento;
Circuito fechado - Reutilização da água;
ETE;
Placas solares.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 17, NULL, $q$Circulação de Colaboradores$q$, $q$Queda de Mesmo Nível ou de Nível Diferente$q$, true, $q$ETE$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$Sinalização e treinamento;
Local dedicado para a circulação;
Programa 6S;
Inspeção periódica.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 18, NULL, $q$Emissão de Resíduos Recicláveis$q$, $q$Resíduo$q$, true, $q$ETE$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 19, NULL, $q$Emissão de Resíduo Sólido Contaminável$q$, $q$Resíduo$q$, true, $q$ETE$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 20, NULL, $q$Emissão de Resíduo Comum$q$, $q$Resíduo$q$, true, $q$ETE$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 21, NULL, $q$Emissão de Efluente Industrial$q$, $q$Resíduo$q$, true, $q$ETE$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$ETE$q$, 22, NULL, $q$ETE$q$, $q$Animais Peçonhentos$q$, true, $q$ETE$q$, $q$Lesões, intoxicação e morte$q$, 5, 3, $q$EPI's, sinalizaçãoo e equipamentos de emergência$q$, 3, 3, NULL),
($q$PGRO$q$, $q$ETE$q$, 23, NULL, $q$Análise e manipulação de efluente$q$, $q$Manipulação de vidraria$q$, true, $q$ETE$q$, $q$Cortes e lesões diversas$q$, 2, 3, $q$EPI e treinamento$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 1, $q$Direção$q$, $q$Desenvolvimento de Novos Negócios$q$, $q$Não desenvolvimento de negócios$q$, true, $q$Tiger Rentank$q$, $q$Falta de crescimento$q$, 3, 3, $q$Acompanhemtno periódico das demandas e necessidades de negócio por equipe dedicada (Comercial e Marketing).$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 2, $q$Direção$q$, $q$Monitoramento de partes interessadas$q$, $q$Faltra de visibilidade das necessidades e expectativas das partes interessadas$q$, true, $q$Partes interessadas internas e externas$q$, $q$Não atendimento as necessidades e expectativas das partes interessadas;
Multas / embargos / interdições;
Processos;
Insatisfação de clientes e outras partes interessadas no negócio.$q$, 4, 3, $q$Planilha implementada para monitoramento e controle daas necessidade e expectativas das partes interessadas;
Reuniões periódicas para o monitoramento ao atendimento às necessidades e expectativas das partes interessadas.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 3, $q$Direção$q$, $q$Planejamento Estratégico$q$, $q$Falta ou falha do planejamento estratégico$q$, true, $q$Tiger Rentank$q$, $q$Falta de recursos para a manutenção do planejamento da organização;
Falta de bdget / forcast para surimento das necessidades da organização;
Falta de recursos para pesquisa e inovação do mercado;
Falta de renovação da frota para adequação a necessidade dos clientes;
Prejuízos financeiros.$q$, 4, 3, $q$Elaboração do planejamento estratégico para cinco anos;
Monitoramento e atualização anual do planejamento;
Reuniões mensais com a gestão (operacional) para alinhamento e monitoramento do planejamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 4, $q$Direção$q$, $q$Desenvolvimento e manutenção de carteiras de clientes$q$, $q$Falta de monitoramento$q$, true, $q$Tiger Rentank$q$, $q$Perda de contratos;
Clientes insatisfeitos;
Clientes não atendidos;
Falta de crescimento / desenvolvimento da empresa;
Contratos não rentaveis;
Multas contratuais.$q$, 4, 3, $q$Reuniões periódicas de avaliação de contrato;
Monitoramento dos clientes pela equipe de executivos;
Utilização do CRM para monitoramento do relacionamento com clientes (sistema);
Equipe de executivos dedicados ao processo;
Planilha com indicativo dos clientes para acompanhamento;
Definição e acompanhamento do budget por cliente.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 5, $q$Direção$q$, $q$Planejamento e Controle de Custos e Despesas$q$, $q$Falta de planejamento e controle$q$, true, $q$Tiger Rentank$q$, $q$Custos acima do planejamento;
Inviabilidade do projeto.$q$, 4, 3, $q$Reuniões mensais com gestores (nível operacional) para acompanhemtno dos custos;
Aprovação de aquisições finais pelo gestor de negócios;
Monitoramento dos custos via sistema.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 6, $q$Direção$q$, $q$Planejamento e Controle de BUDGET e FORCAST$q$, $q$Falta de planejamento e controle$q$, true, $q$Tiger Rentank$q$, $q$Falta de subsíddios para a manutenção da organização;
Falta de recursos para processos;
Não atendimento aos clientes.$q$, 4, 3, $q$Realização de planejamento anual com particiação dos gestores das grandes áreas;
Apresentação periódica aos sócios e acinistas;
Acompanhamento periódico da evolução.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 7, $q$Direção$q$, $q$Acompanhamento e manutenção de carteiras de clientes$q$, $q$Falta de monitoramento$q$, true, $q$Tiger Rentank$q$, $q$Perda de contratos;
Clientes insatisfeitos;
Clientes não atendidos;
Falta de crescimento / desenvolvimento da empresa;
Contratos não rentaveis;
Multas contratuais.$q$, 4, 3, $q$Reuniões periódicas de avaliação de contrato;
Monitoramento dos clientes pela equipe de executivos;
Utilização do CRM para monitoramento do relacionamento com clientes (sistema);
Equipe de executivos dedicados ao processo;
Planilha com indicativo dos clientes para acompanhamento;
Definição e acompanhamento do budget por cliente.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 8, $q$Direção$q$, $q$Desenvolvimento de novos Clientes$q$, $q$Não prospectar$q$, true, $q$Tiger Rentank$q$, $q$Falta de desenvolvimento de novos negócios para a organização;
Estabilização do crescimento financeiro;
Não atendimento ao planejamento do negócio.$q$, 4, 3, $q$Monitoramento do mercado;
Visitas a novos clientes;
Estudo de comportamento de mercado / marketing;
Estudo de segmentação de mercado.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 9, $q$Comercial$q$, $q$Gestão de Contratos$q$, $q$Mau gerenciamento e controle dos contratos$q$, true, $q$Comercial$q$, $q$Vencimento de contratos;
Falta de controle dos processos de emissão das medições para o faturamento;
Não faturamento dos contratos ativos;
Inadimplencias de clientes.$q$, 4, 3, $q$Realizar o monitoramento e controle, atravéz de planilhas do setor e sistema BI, dos clientes e processos.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 10, $q$Comercial$q$, $q$Faturamento$q$, $q$Falha na apuração das medições$q$, true, $q$Comercial$q$, $q$Falta de envio das medições;
Falha nos dados de apuração das medições;
Não faturamento;
Bloqueio do pagamento pelo cliente.$q$, 4, 3, $q$Realizar o faturamento, dos itens dos contratos, através de sistema automatizado, para confiabilidade das informações.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 11, $q$Comercial$q$, $q$Processos relacionados a clientes$q$, $q$Emissão de propostas ou cobranças com informações equivocadas$q$, true, $q$Comercial$q$, $q$Falta de avaliação do cliente e possível riscos a saúde do negócio;
Não geração do ativo;
Não aplicação dos ajustes;
Falta de faturamento.$q$, 4, 3, $q$Realizada avaliação do cliente através de consulta e avaliação do jurídico do grupo mediante apresentação de documentos mínimos necessários;
Implementação de sistema para monitoramento dos itens do contrato;
Realizar o monitoramento através do CRM.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 12, $q$Comercial$q$, $q$Pesquisa de Satisfação$q$, $q$Não monitoramento / controle dos clientes críticos$q$, true, $q$Tiger Rentank$q$, $q$Falta de faturamento dos clientes ativos;
Insatisfação dos clientes;
Perda de contratos;
Exposição da imagem da organização.$q$, 4, 3, $q$Implementação de procedimentos e instruções para processo de pesquisa e monitoramento dos clientes críticos;
Manter pessoal dedicado para o processo de pesquisa e controle das informações (selecionada equipe Comercial para o monitoramento).$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 13, $q$Controladoria$q$, $q$Apuração de impostos$q$, $q$Apuração incorreta dos impostos$q$, true, $q$Tiger Rentank$q$, $q$Multas fiscais;
Embargo ou interdição.$q$, 4, 3, $q$Realiza conferência diária de enradas e saídas de documentos fiscais com foco nofechamento mensal.
Doble check das apurações diárias e fechamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 14, $q$Controladoria$q$, $q$Declaração para Receita Federal - Sped Fiscal$q$, $q$Não realizar a declaração na data prevista ou apresentação de informações incorretas$q$, true, $q$Tiger Rentank$q$, $q$Multa.$q$, 4, 3, $q$Utilização de sistema para gerar arquivo com todas as informações de entrada e saída dos documentos fiscais. Controle através de sistema;
Cronograma de apresentação das informações com a data de até o dia 20 do mês subsequênte ao fechamento;
Realizar o upload no sistema da receita federal com o arquivo gerado e aprovado pelo sistema Tiger Rentank.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 15, $q$Controladoria$q$, $q$Emissão dos relatórios - Demonstrações Financeiras$q$, $q$Falha na elaboração dos relatórios de DRE's$q$, true, $q$Tiger Rentank$q$, $q$Falta de atendimento a legislação contábil;
Falta de visibilidade da saúde financeira da organização;
Falta de atendimento do mercado interno e externo, como investidores, acionistas;
Impossibilidade de tomada de decisão acertiva durante o planejamento.$q$, 4, 3, $q$As demonstrações são auditadas por organismos independentes;
Monitoramento contínuo das alterações na legislações fiscais;
As demonstração são revisadas mensalmente pela equipe fiscal do grupo;
Análise mensal das contas contábeis;
Apoio jurídico especializado.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 16, $q$RH$q$, $q$Benefícios e Pagamento$q$, $q$Controle e gestão dos beneficios e pagamentos$q$, true, $q$Colaboradores$q$, $q$Falta de colaboradores por falta dos beneficios;
Parada de operações;
Falta ou demora no atendimento aos clientes;
Processos trabalhistas.$q$, 4, 3, $q$Implementação de controles dos processos de RH através de sistemas, como o ALELO, ADP e outros;
Adoção / implementação de planilha de controle e planejamento de benefícios.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 17, $q$RH$q$, $q$Gestão Pessoas$q$, $q$Gestão inapropriada / inadequada de pessoas$q$, true, $q$Tiger Rentank$q$, $q$Falta de colabordores aptos para as atividades;
Parada de operações;
Falta de atendimento aos clientes e necessidades da organização.$q$, 4, 3, $q$Impementação de procedimento para contratação, com descrição de todos os cargos definindo a competência mínima desejada para as funções;
Matriz de competências de funções críticas;
Monitoramento de qualificação dos colaboradores através das políticas de RH e matriz de treinamento;
Parceria com empresa de recrutamento e seleção.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 18, $q$RH$q$, $q$Controle de documentos$q$, $q$Controle e gestão dos documentos dos colaboradores$q$, true, $q$Colaboradores$q$, $q$Processos trabalhistas.$q$, 4, 3, $q$Toda documentação deve ser solicitada para aprovação do RH antes da contratação. Esta documentação permanece arquivada no setor para monitoramento;
Digitalização dos documentos na nuvem.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 19, $q$QSMS$q$, $q$Controle de Licenças$q$, $q$Falha de controle dos processos de licenciamento$q$, true, $q$Processos Tiger Rentank$q$, $q$Embargo / Interdição;
Multas.$q$, 4, 3, $q$Implementação de planilha de acompanhamento das condicionantes e Licenças;
Reuniões periódicas para avaliação do atendimento as licenças.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 20, $q$QSMS$q$, $q$Gestão do SGI$q$, $q$Gestão dos processos de certificação da organização$q$, true, $q$Processos Tiger Rentank$q$, $q$Perda da certificação;
Perda de contratos por falta da certificação;
Vulnerabilidade dos processos;
Esposição da imagem da organização.$q$, 4, 3, $q$Implementação e manutenção do SGI;
Auditorias internas e clientes;
Treinamento e desenvolvimento da liderança nas normas aplicáveis.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 21, $q$QSMS$q$, $q$Controle de Calibração dos Instrumentos$q$, $q$Falha no processo de calibração dos instrumentos$q$, true, $q$Operações$q$, $q$Liberação de equipamentos e processos sem confiabilidade;
Exposição da imagem da organização;
Desvios operacionais;
Reclamações de clientes e perda de contratos.$q$, 4, 3, $q$Implementação de matriz de controle dos instrumentos passíveis de calibração com alerta programado para demonstração dos vencimentos.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 22, $q$QSMS$q$, $q$Gestçao de Treinamentos$q$, $q$Falta de qualificação e habilitação dos colaboradores$q$, true, $q$Processos Tiger Rentank$q$, $q$Colaboradores trabalhando sem conhecimento e autorização legal;
Processos trabalhistas;
Multas;
Desvios e acidentes.$q$, 4, 3, $q$Implementação de matriz de treinamento por departamento para monitoramento e controle dos prazos.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 23, $q$QSMS$q$, $q$Gestão de Atestados de Saúde Ocupacional$q$, $q$Falhas no controle dos exames dos colaboradores$q$, true, $q$Processos Tiger Rentank$q$, $q$Colaboradores sem APTIDÃO e autorização para o trabalho;
Falta de colaboradores para suprimento dos processos;
Processos trabalhistas e multas.$q$, 4, 3, $q$Implementação de planilha de monitoramento e controle dos ASO's dos colaboradores, com visibilidade pelo departamento de QSMS e RH.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 24, $q$QSMS$q$, $q$Estação de Tratamento de Efluentes$q$, $q$Falha no tratamento dos efluentes operacionais$q$, true, $q$Operações$q$, $q$Parada de operações;
Falta de atendimento aos clientes.$q$, 4, 3, $q$Procedimento;
Colaborador dedicado ao tratamento;
Previsão de back para a função crítica;
Planta com planejamento de atendimento emergêmncial com capacidade total de 60m³.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 25, $q$Operações RDO$q$, $q$Fracionamento de produtos químicos$q$, $q$Contaminação de produto$q$, true, $q$clientes$q$, $q$Não conformidades;
Multas de contrato;
Perda de contrato;
Acidentes.$q$, 4, 3, $q$Segue a metodologia implementada pelo cliente de segregação dos equipamentos por família de produtos;
Higienização dos equipamentos após processos;
Check list de transbordo.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 26, $q$Operações RDO$q$, $q$Mistura$q$, $q$Utilização de produtos não adequados a receita$q$, true, $q$Tiger Rentank e Clientes$q$, $q$Perda da produção;
Perda do produto.$q$, 4, 3, $q$Separação dos insumos conforme orientação na receita de fabricação enviada pelo cliente;
Armazenamento dos insumos em local dedicado e sinalizado;
Implementação de PCP.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 27, $q$Operações RDO$q$, $q$Expedição de Equipamentos$q$, $q$Expedição de Equipamentos Não Conformes$q$, true, $q$Clientes$q$, $q$Não conformidades;
Multas de contrato;
Perda de contrato;
Acidentes.$q$, 4, 3, $q$Implementação de colaborador dedicado a inspeção final de QSMS;
Check list de inspeção para liberação dos equipamentos.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 28, $q$Operações RDO$q$, $q$Utilização de Mangotes$q$, $q$Mangotes Contaminados$q$, true, $q$Tiger Rentank e Clientes$q$, $q$Não conformidades;
Perda de produto;
Perda financeira;
Multas de contrato;
Perda de contrato;
Acidentes.$q$, 4, 3, $q$Mangotes dedicados por família de produtos.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 29, $q$Operações RDO$q$, $q$Utilização de Máquinas, Equipamentos e Instrumentos$q$, $q$Falta de controle das máquinas, equipamentos e instrumentos$q$, true, $q$Tiger Rentank$q$, $q$Parada de operações por falta de equipamentos;
Processos sem confiabilidade;
Erros de processo;
Não atendimento ao cliente.$q$, 4, 3, $q$Plano de manutenção implementado;
Instrumentos monitorados através de matriz de controle de calibração.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 30, $q$Operações RDO$q$, $q$Recebimento de Materiais e Equipamentos$q$, $q$Recebimento de materiais e equipamentos não conformes$q$, true, $q$Tiger Rentank$q$, $q$Recebimento de produtos não conformes;
Falta de produtos para o suprimento das operações;
Não atendimento ao cliente.$q$, 4, 3, $q$Procedimento para recebimento de materiais e equipamentos implementado;
Procedimento para tratamento de produtos não conformes implementado.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 31, $q$Operações RDO$q$, $q$Gestão da Produção$q$, $q$Falta de gestão dos processos$q$, true, $q$Tiger Rentank e Clientes$q$, $q$Não atendimento a demanda do cliente.$q$, 4, 3, $q$Implementação de PCP para monitoramento e controle dos processos.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 32, $q$Operações RDO$q$, $q$Controle de estoque de produtos químicos para transbordo e/ou mistura$q$, $q$Falha no controle de estoque$q$, true, $q$Tiger Rentank e Clientes$q$, $q$Falta de insumos para so processos;
Parada das operações;
Não Atendimento ao cliente.$q$, 4, 3, $q$Implementaçãod e PCP;
Implementação de metodologia de inventário.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 33, $q$Operações RDO$q$, $q$Mistura$q$, $q$Produto não compativel$q$, true, $q$clientes$q$, $q$Não conformidades;
Multas de contrato;
Perda de contrato;
Acidentes.$q$, 4, 3, $q$PCP;
Processo realizado em conformidade com a receita e metodo de fabricação disponibilizados pelo cliente.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 34, $q$TI$q$, $q$Gestão de Contratos$q$, $q$Falha na gestão e controle dos contratos e serviços crpiticos, como internet, telefonia, locação de equipamentos e outros.$q$, true, $q$Tiger Rentank$q$, $q$Falta de internet para as atividades;
Inacessibilidade aos sistemas e arquivos na nuvem, como TOTVS, GOEVO, GEOFORCE;
Falta de equipamentos para atendimento as necessidades;
Parada das operações.$q$, 4, 3, $q$Monitoramento e gestão dos contratos de TI e serviços pela equipe responsável (Tiger e Rentank).$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 35, $q$TI$q$, $q$Gestão de Manutenção$q$, $q$Falta de manutenção preventiva e corretiva dos equipamentos de TI$q$, true, $q$Tiger Rentank$q$, $q$Parada dos processos.$q$, 4, 3, $q$Manter contrato com profissional de TI para as manutenção periódicas.
Implementação de plataforma para abertura e controle de chamados para atendimento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 36, $q$TI$q$, $q$Monitoramento das Câmeras$q$, $q$Falha no monitoramento$q$, true, $q$Tiger Rentank$q$, $q$Falta de monitoramento e acompanhamento dos processos e não identificação de possíveis falhas e acidentes;
Falta de rastreabilidade das ocorrências da unidade;
Vulnerabilidade de segurança.$q$, 4, 3, $q$Vistorias para acompanhamento do status das atividades das câmeras (inspeção semanal).$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 37, $q$TI$q$, $q$Controle e arquivamento de documentos - BACKUP$q$, $q$Falta de estrutura para arquivamento seguro dos documentos da organização$q$, true, $q$Tiger Rentank$q$, $q$Perda de informações críticas e documentos importantes.$q$, 4, 3, $q$Manter ambiente na nuvem e backup's periódicos$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 38, $q$TI$q$, $q$Segurança da Informação$q$, $q$Falha na segurança das informações$q$, true, $q$Tiger Rentank e Clientes$q$, $q$Perda de documentos sigilosos e confidenciais;
Exposição da empresa e clientes.$q$, 4, 3, $q$Realização de criptografia dos equipamentos e controle de usuários com as devidas permissões.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 39, $q$Almoxarifado$q$, $q$Controle de estoque$q$, $q$Falta de materiais para suprimento da organização$q$, true, $q$Tiger Rentank$q$, $q$Parada das operações;
Perdas financeiras;
Não atendimento aos clientes.$q$, 4, 3, $q$Utilização de sistema para controle de materiais;
Realização de inventário e contagens cíclicas para monitoramento;
Utilização de sistema para a solicitação e retirada de materiais no Almoxarifado.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 40, $q$Almoxarifado$q$, $q$Controle de produtos e materiais$q$, $q$Produtos vencidos e não conformes$q$, true, $q$Tiger Rentank$q$, $q$Parada de produção por falta de produtos conformes;
Perdas financeiras;
Entrega de materiais não conforme aos clientes;
Degradação da imagem da organização;
Realização de processos sem confiabilidade.$q$, 4, 3, $q$Utilização do procedimento de equipamentos / produtos não conformes;
Contagens cíclicas para gestão dos materiais.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 41, $q$Compras$q$, $q$Seleção e Avaliação de Fornecedores$q$, $q$Falta de critérios para a qualificação de fornecedores$q$, true, $q$Processos Tiger Rentank$q$, $q$Falta de insumos para os processos da Tiger Rentank;
Parada das operações por falta de insumos;
Não atendimento aos clientes.$q$, 4, 3, $q$Processo implementado para seleção e avaliação dos fornecedores considerado como críticos;
Impementado matriz de seleção e controle de documentos dos fornecedores críticos;
Monitoramento de fornecedores críticos com previsão de backup por fornecimento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 42, $q$Compras$q$, $q$Seleção e Avaliação de Fornecedores$q$, $q$Falta de fornecedores qualificados$q$, true, $q$Processos Tiger Rentank$q$, $q$Falta de insumos para os processos da Tiger Rentank;
Parada das operações por falta de insumos;
Não atendimento aos clientes.$q$, 4, 3, $q$Monitoramento de fornecedores críticos com previsão de backup por fornecimento;
Desenvolvimento dos fornecedores através de acompanhamento e auditorias.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 43, $q$Compras$q$, $q$Seleção e Avaliação de Fornecedores$q$, $q$Não atendimento de fornecedor qualificado$q$, true, $q$Processos Tiger Rentank$q$, $q$Falta de insumos para os processos da Tiger Rentank;
Parada das operações por falta de insumos;
Não atendimento aos clientes.$q$, 4, 3, $q$Manutenção dos sistema com backup para os fornecimentos críticos.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 44, $q$Compras$q$, $q$Aquisição$q$, $q$Falha na definição das características dos produtos ou serviços demandados$q$, true, $q$Processos Tiger Rentank$q$, $q$Entrega de produtos ou serviços fora de especificação;
Falta de insumos para o suprimento dos processos;
Parada das operações e não atendimento ao cliente.$q$, 4, 3, $q$Realizar as requisições via sistema com definição, pela liderança, dos materiais e especificações.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 45, $q$Operacional MC (Descontaminação, Testes, Manutenção, Eslingas e Transbordo)$q$, $q$Operação de máquinas e equipamentos$q$, $q$Falta de máquinas e equipamentos para o processo$q$, true, $q$Processos Tiger Rentank$q$, $q$Não atendimento do cliente;
Parada de produção.$q$, 4, 3, $q$Utilização de plano de manutenção para controle das preventivas e corretivas;
Para os instrumentos, os mesmos são monitorados através da planilha de controle de calibrações.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 46, $q$Operacional MC (Descontaminação, Testes, Manutenção, Eslingas e Transbordo)$q$, $q$Utilização de insumos para o processo$q$, $q$Falta dos insumos para os processos$q$, true, $q$Processos Tiger Rentank$q$, $q$Não atendimento do cliente;
Parada de produção.$q$, 4, 3, $q$Monitoramento dos insumos pela liderança dos processos;
Monitoramento dos materiais via sistema com previsão de mpinimo e máximo.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 47, $q$Operacional MC (Descontaminação, Testes, Manutenção, Eslingas e Transbordo)$q$, $q$Atividades operacionais$q$, $q$Falta de colaboradores para as atividades$q$, true, $q$Processos Tiger Rentank$q$, $q$Não atendimento do cliente;
Parada de produção.$q$, 4, 3, $q$Processo de qualificação de fornecimento de colaboradores através de matriz de competências críticas.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 48, $q$Operacional MC (Descontaminação, Testes, Manutenção, Eslingas e Transbordo)$q$, $q$Utilização de instrumentos de medição$q$, $q$Falta de instrumentos aprovados e certificados$q$, true, $q$Processos Tiger Rentank$q$, $q$Processos sem confiabilidade;
Retrabalho;
Desvios;
Reclamações dos clientes.$q$, 4, 3, $q$Monitoramento dos instrumentos através de planilha de calibração pelo QSMS.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 49, $q$Logística$q$, $q$Preparação de Equipamentos$q$, $q$Falta ou falha no atendimento das necessidades e especificações de qualidade e cliente$q$, true, $q$Tiger Rentank e Clientes$q$, $q$Expedição de equipamentos não conforme;
Não Conformidades e reclamações de clientes;
Devolução de equipamentos;
Perdas financeiras;
Multas contratuais.$q$, 4, 3, $q$Equipamentos separados e caracterizados conforme demanda e especificações dos clientes.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 50, $q$Logística$q$, $q$Esxpedição de Equipamentos$q$, $q$Expedição de Equipamentos Não Conformes$q$, true, $q$Tiger Rentank e Clientes$q$, $q$Equipamentos entregues aos clientes com baixa qualidade;
Devolução de equipamentos;
Multas contratuais;
Perda de contrato;
Exposição da imagem da organização.$q$, 4, 3, $q$Realização de inspeção de equipamentos, pela equipe Logística com utilização de check list;
Realização de inspeção final de qualidade.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 51, $q$Assistência Técnica$q$, $q$Certificação de Equipamentos$q$, $q$Falta ou perda da certificação dos equipamentos$q$, true, $q$Tiger Rentank e Clientes$q$, $q$Não disponibilidade de equipamentos;
Entrega de equipamentos não certificados para os clientes;
Devolução de equipamentos;
Multas de contrato;
Perda de contrato;
Acidentes e não conformidades.$q$, 4, 3, $q$Monitoramento da certificação via sistema;
Utilização de monitoramento via GPS conforme solicitação;
Processo de monitoramento de frota via sistema;
Qualificação dos colaboradores;
Procedimentos.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 52, $q$Assistência Técnica$q$, $q$Atendimento ao Cliente$q$, $q$Falta de atendimento aos clientes$q$, true, $q$Tiger Rentank e Clientes$q$, $q$Reclamações de clientes;
Não entrega de equipamentos para o cliente final;
Perda das certificações;
Perda da janela de embarque do cliente;
Multas de contrato.$q$, 4, 3, $q$Utilização de planejamento e cronograma de visitas da equipe conforme solicitações dos clientes;
Disponibilização de equipe dedicada a visitas.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 53, $q$Mnutenção$q$, $q$Manutenção de equipamentos da frota$q$, $q$Falta de manutenção dos equipamentos$q$, true, $q$Tiger Rentank e Clientes$q$, $q$Falta de disponibilidade de equipamentos;
Não atendimento aos clientes;
Envio de equipamentos com falha de qualidade;
Exposição da imagem da empresa;
Perda de contratos.$q$, 4, 3, $q$Empresa terceirizada e especializada na manutenção dos equipamentos da frota.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 54, $q$Cleaning Services$q$, $q$Utilização de máquinas e equipamentos para processo de limpeza$q$, $q$Falta de controle e monitoramento das máquinas e equipamentos do processo$q$, true, $q$Cleaning Services$q$, $q$Falhas dos equipamentos;
Parada de operações;
Multas de contrato;
Não atendimento ao cliente;
Depreciação da imagem da empresa.$q$, 4, 3, $q$Utilização de plano de manutenção para controle das preventivas e corretivas;
Para os instrumentos, os mesmos são monitorados através da planilha de controle de calibrações.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 55, $q$Cleaning Services$q$, $q$Logística de pessoal$q$, $q$Falta de colaboradores para atendimento ao cliente$q$, true, $q$Cleaning Services$q$, $q$Parada da atividade;
Perda de tempo;
Multas de contrato.$q$, 4, 3, $q$Adoção de sistemática de controle de funções críticas com back's (sistemática de contingência).$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 56, $q$Cleaning Services$q$, $q$Medições / faturamento$q$, $q$Falta de informações para as medições$q$, true, $q$Cleaning Services$q$, $q$Bloqueio do pagamento.$q$, 4, 3, $q$Implementação de sistemática de Relatório Diário de Operações;
Revisão dos relatórios pela liderança e gestão.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 57, $q$Cleaning Services$q$, $q$Delineamento$q$, $q$Informações imprecisas durante a coleta de dados no delineamento$q$, true, $q$Cleaning Services$q$, $q$Planejamentro errado do processo de limpeza;
Falta de estrutura para o atendimento ao cliente;
Parada das operações;
Falta de equipe qualificada.$q$, 4, 3, $q$Implementação de processo de delineamento em formulário para padronização das verificações.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 58, $q$Cleaning Services$q$, $q$Utilização de equipamentos de medição$q$, $q$Falta de controle de calibração$q$, true, $q$Cleaning Services$q$, $q$Parada das operações.$q$, 4, 3, $q$Utilização de plano de manutenção para controle das preventivas e corretivas;
Para os instrumentos, os mesmos são monitorados através da planilha de controle de calibrações.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 59, $q$Cleaning Services$q$, $q$Emissão dos relatórios do free for man e free for fire$q$, $q$Falha na medição e liberação do tanque$q$, true, $q$Cleaning Services$q$, $q$Acidentes de trabalho;
Bloqueio do tanque;
Bloqueio do faturamento;
Parada de operações.$q$, 4, 3, $q$Descontaminação dos tanques conforme procedimento;
Avaliação dos resultados pela equipe TR e Cliente após limpeza.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 60, $q$Onshore$q$, $q$Gestão de fornecedores$q$, $q$Falta de fornecedores para o atendimento ao cliente$q$, true, $q$Tiger Rentank Onshore$q$, $q$Parada de operação;
Não atendimento ao cliente;
Quebra de contrato;
Multas.$q$, 4, 3, $q$Levantamento e monitoramento dos fornecedores críticos pela sistamática de qualificação no Compras.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 61, $q$Onshore$q$, $q$Gestão de contrato$q$, $q$Não atendimento ao contrato do cliente$q$, true, $q$Tiger Rentank Onshore$q$, $q$Perda do faturamento;
Bloquei do faturamento;
Quebra de contrato.$q$, 4, 3, $q$Reunião periódica de avaliação de contratos.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 62, $q$Onshore$q$, $q$Locação de equipamentos$q$, $q$Falta de disponibilidade de equipamentos$q$, true, $q$Tiger Rentank Onshore$q$, $q$Não atendimento ao cliente;
Multas e quebra de contrato.$q$, 4, 3, $q$Locação realizada conforme disponibilidade da frota.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 63, $q$Onshore$q$, $q$Processos relacionados a clientes$q$, $q$Emissão de propostas ou cobranças com informações equivocadas$q$, true, $q$Comercial$q$, $q$Não geração do ativo;
Não aplicação dos ajustes;
Falta de faturamento.$q$, 4, 3, $q$Monitoramento das atividades através de relatórios mensais;
Revisão dos processos pela gestão.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 1, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Ruído$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Perda auditiva, fadiga e estresse$q$, 2, 3, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 2, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Atropelamento$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões diversas, esmagamento e morte$q$, 5, 3, $q$Seguir o procedimento de movimentação de cargas;
Manter distância segura do raio de ação da movimentação;
Não colocar as mãos em cargas suspensas - Utilizar cabo guia;
Se comunicar preferencialmete por sinais.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 3, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Abalrroamento$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Seguir o procedimento de movimentação de cargas;
Manter distância segura do raio de ação da movimentação;
Não colocar as mãos em cargas suspensas - Utilizar cabo guia;
Se comunicar preferencialmete por sinais.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 4, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Tombamento$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Seguir o procedimento de movimentação de cargas;
Manter distância segura do raio de ação da movimentação;
Não colocar as mãos em cargas suspensas - Utilizar cabo guia;
Se comunicar preferencialmete por sinais.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 5, NULL, $q$Movimentação Manual de Cargas$q$, $q$Prensamento$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões nas mãos e dedos$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Não deixar as mãos entre cargas;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 6, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Movimentação e Disposição de Cargas$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões osteomusculares, lesões diversas nas articulações e coluna$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Não deixar as mãos entre cargas;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 7, NULL, $q$Movimentação Manual de Cargas$q$, $q$Queda de Materias$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões diversas e esmagamento$q$, 2, 3, $q$Procedimento de movimentação;
EPI;
Não deixar as mãos entre cargas;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 8, NULL, $q$Circulação de Colaboradores$q$, $q$Queda de Mesmo Nível ou de Nível Diferente$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$Escadas com guarda corpo;
Sinalização;
Programa 6S.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 9, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Choque Elétrico$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 10, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Curto$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 11, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Incêndio$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 12, NULL, $q$Trabalho Manual - Separação e Movimentação de Materiais$q$, $q$Utilização de Ferramentas Manuais$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões diversas nas mãos e dedos$q$, 2, 3, $q$Atençãoe cuidado com as mãos;
EPI;
Ferramentas em bom estado, sem improvisos.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 13, NULL, $q$Emissão de Resíduos Recicláveis$q$, $q$Resíduo$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 14, NULL, $q$Emissão de Resíduo Sólido Contaminável$q$, $q$Resíduo$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 15, NULL, $q$Emissão de Resíduo Comum$q$, $q$Resíduo$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 16, NULL, $q$Emissão de Pilhas e Baterias e Outros Materiais Eletrônicos$q$, $q$Resíduo$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 17, NULL, $q$Utilização de arcondicionado$q$, $q$Arcondicionado$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Alergias, problemas respiratórios e outros$q$, 2, 3, $q$Avaliação periódica do ar;
Limpeza dos equipamentos de Ar;
PMOC.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 18, NULL, $q$Atividades em Geral$q$, $q$Animais Peçonhentos$q$, false, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões diversas e infecções$q$, 3, 3, $q$Sinalização;
Proibido alimentar os animais;
Acesso a locais com possibilidade da presença dos animais somente com EPI.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 19, NULL, $q$Utilização de mobiliários$q$, $q$Mobiliários$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões diversas na coluna e membros$q$, 3, 3, $q$Mobiliário conforme norma;
Treinamento e conscientização;
Realizar pausa durante a jornada;
Manter o layout de acordo.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 20, NULL, $q$Consumo de água$q$, $q$Água Contaminada$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Intoxicação$q$, 3, 3, $q$Higienização périódica dos bebedouros;
Água com certificado de qualidade.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 21, NULL, $q$Digitação e ortras atividades administrativas$q$, $q$Trabalho repetitivo$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$LER / DORT$q$, 3, 3, $q$Realização de pausas durante a jornada;
Seguir orientação de SMS repassadas através do laudo ergonômico;
Manter postura correta durante atividade;
Mobiliários ergonomicamente seguros.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Administrativo$q$, 22, NULL, $q$Utilização de computadores$q$, $q$Luz$q$, true, $q$Administrativo / Administrativo Operacional$q$, $q$Lesões na vista$q$, 2, 2, $q$Realização de pausas durante a jornada;
Seguir orientação de SMS repassadas através do laudo ergonômico;
Manter postura correta durante atividade;
Mobiliários ergonomicamente seguros.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 1, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Ruído$q$, true, $q$Equipe Operacional$q$, $q$Perda auditiva, fadiga e estresse$q$, 2, 3, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 2, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Atropelamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 3, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Abalrroamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 4, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Tombamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 5, NULL, $q$Movimentação de Cargas com Guindaste ou Similares$q$, $q$Queda de Equipamentos$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas e esmagamento$q$, 4, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, $q$Risco do cenário atual na aba Medidas (6) difere de S×P (12)$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 6, NULL, $q$Movimentação de Cargas com Guindaste ou Similares$q$, $q$Tombamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 4, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, $q$Risco do cenário atual na aba Medidas (15) difere de S×P (12)$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 7, NULL, $q$Movimentação Manual de Cargas$q$, $q$Prensamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões nas mãos e dedos$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 8, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Movimentação e Disposição de Cargas$q$, true, $q$Equipe Operacional$q$, $q$Lesões osteomusculares, lesões diversas nas articulações e coluna$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 9, NULL, $q$Movimentação Manual de Cargas$q$, $q$Queda de Materias$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas e esmagamento$q$, 2, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 10, NULL, $q$Trabalho em Altura$q$, $q$Queda de Mesmo Nível$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 3, $q$Escadas e passarelas com corrimão e guarda corpo;
Linha de vida;
Procedimentos;
Treinamento;
Cinto de segurança.$q$, 4, 2, $q$Risco do cenário atual na aba Medidas (20) difere de S×P (15)$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 11, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Choque Elétrico$q$, true, $q$Equipe Operacional$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 12, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Curto Circuito$q$, true, $q$Equipe Operacional$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 13, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 14, NULL, $q$Manipulação de Produtos Químicos - Transbordo e mistura$q$, $q$Produto Químico$q$, true, $q$Equipe Operacional$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 4, 3, $q$Disponibilidade das FISPQ's;
EPI (Luvas / Máscara / Óculos / Avental / Bota);
PCR.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 15, NULL, $q$Manipulação de Produtos Químicos - Transbordo e mistura$q$, $q$Vazamento / Derramamento$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
Materiais de Contenção.$q$, 4, 2, $q$Risco do cenário atual na aba Medidas (12) difere de S×P (15)$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 16, NULL, $q$Manipulação de Produtos Químicos - Transbordo e mistura$q$, $q$Incompatibilidade$q$, true, $q$Equipe Operacional$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, 3, 3, $q$Disponibilidade das FISPQ's;
Local adequado para o armazenamento.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 17, NULL, $q$Manipulação de Produtos Químicos - Transbordo e mistura$q$, $q$Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Atteramento dos equipamentos;
Local amplo e arejado;
Procedimentos;
Plano de Emergência.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 18, NULL, $q$Utilização de Mangote$q$, $q$Mangotes contaminados$q$, true, $q$Equipe Operacional$q$, $q$Contaminação de produtos - contaminação cruzada$q$, 4, 3, $q$Realizar limpeza e inspeção dos mangotes e equipamentos a serem utilizados sempre no início e no final do processo de transbordo;$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 19, NULL, $q$Utilização de Mangote$q$, $q$Emissão de Resíduo Contaminado$q$, true, $q$Equipe Operacional$q$, $q$Emissão de resíduo (efluente) e contaminação do solo e lenços freático$q$, 5, 3, $q$Realizar a atividade na área de contenção destinada ao fim;
Segregar corretamente os resíduos conforme o PGRS;
Destinar os resíduos com empresa especializada.$q$, 4, 2, $q$Risco do cenário atual na aba Medidas (9) difere de S×P (15)$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 20, NULL, $q$Utilização de Mangote$q$, $q$Rompimento de mangote - Projeção de partes e peças$q$, true, $q$Equipe Operacional$q$, $q$Cortes e Lesões Diversas$q$, 3, 3, $q$Realizar inspeções períodicas nos equipamentos; Utilizar EPI's conforme necessidade da tarefa;
Checar todas as conexões e outras partes móveis antes de utilizá-los.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 21, NULL, $q$Utilização de Mangote$q$, $q$Rompimento de mangote - Projeção de produto químico$q$, true, $q$Equipe Operacional$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 3, 3, $q$Realizar inspeções períodicas nos equipamentos; Utilizar EPI's conforme necessidade da tarefa;
Checar todas as conexões e outras partes móveis antes de utilizá-los.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 22, NULL, $q$Utilização de Bombas de Transbordo$q$, $q$Curto Circuito / Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Realizar aterramento do sistema sempre que for realizar transferência de material inflamável;
O equipamento deve estar de acordo com os critérios de classificação de área (a prova de explosão).$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 23, NULL, $q$Utilização de Bombas de Transbordo$q$, $q$Choque Elétrico$q$, true, $q$Equipe Operacional$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Realizar manutenção e inspeção periódicas no equipamento; Sempre contar com apoio de um profissional especializado caso o equipamento apresente anomalias.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 24, NULL, $q$Utilização de Bombas de Transbordo$q$, $q$Vazamento$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Utilizar contenções em pontos que possam ocorrer possíveis vazamentos (conexões de mangotes e frascos de armazenamento de produtos químicos);$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 25, NULL, $q$Utilização de Equipamentos Pressurizados$q$, $q$Ruptura de Tubulação - Projeção de Partes e Peças ou produtos$q$, true, $q$Equipe Operacional$q$, $q$Contaminação, intoxicação, lesões diversas, queimaduras e contaminação do solo e água$q$, 5, 3, $q$Realizar inspeção e manutenção nos equipamentos periodicamente; Antes de iniciar as tarefas, realizar inspeção de todo o sistema;$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 26, NULL, $q$Abertura de Tampas, Válvulas e Ajustes em Conexões$q$, $q$Utilização de Ferramentas Manuais (Chaves e Marreta)$q$, true, $q$Equipe Operacional$q$, $q$Lesões nas Mãos e Dedos$q$, 3, 2, $q$Utilizar EPI conforme necessidade da tarefa;$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 28, NULL, $q$Coleta de Amostras para Análise$q$, $q$Projeção de Produto Químico$q$, true, $q$Equipe Operacional$q$, $q$Contato com produtos químicos - Intoxicação, queimaduras e outros$q$, 3, 3, $q$Utilizar os EPI's conforme necessidade; manter a FISPQ do produto atualizada e próxima ao local de trabalho.$q$, 3, 2, $q$Probabilidade: texto da planilha diz 'Remota' (2), valor lançado 3$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 29, NULL, $q$Coleta de Amostras para Análise$q$, $q$Vazamento$q$, true, $q$Equipe Operacional$q$, $q$Contaminação do solo e água$q$, 3, 3, $q$Utilizar contenções em pontos que possam ocorrer possíveis vazamentos (conexões de mangotes e frascos de armazenamento de produtos químicos);$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 30, NULL, $q$Recebimento de Inflamáveis$q$, $q$Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Utilizar os EPI's conforme necessidade; manter a FISPQ do produto atualizada e próxima ao local de trabalho.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 31, NULL, $q$Recebimento de Inflamáveis$q$, $q$Vazamento$q$, true, $q$Equipe Operacional$q$, $q$Contaminação do solo e água$q$, 3, 3, $q$Utilizar contenções em pontos que possam ocorrer possíveis vazamentos;$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 32, NULL, $q$Circulação de Colaboradores$q$, $q$Queda de Mesmo Nível ou de Nível Diferente$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$Procedimento de movimentação de cargas;
Locais dedicados a circulação de pessoas;
Inspeção periódica dos ambientes.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 33, NULL, $q$Emissão de Resíduos Recicláveis$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 34, NULL, $q$Emissão de Resíduo Sólido Contaminável$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 35, NULL, $q$Emissão de Resíduo Comum$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 36, NULL, $q$Emissão de Efluente Industrial$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Manipulação de efluente em local contido e dedicado;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 1, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Ruído$q$, true, $q$Equipe Operacional$q$, $q$Perda auditiva, fadiga e estresse$q$, 2, 3, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 2, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Atropelamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 3, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Abalrroamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 4, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Tombamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 5, NULL, $q$Movimentação de Cargas com Guindaste ou Similares$q$, $q$Queda de Equipamentos$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas e esmagamento$q$, 4, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 6, NULL, $q$Movimentação de Cargas com Guindaste ou Similares$q$, $q$Tombamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 4, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 7, NULL, $q$Movimentação Manual de Cargas$q$, $q$Prensamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões nas mãos e dedos$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 8, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Movimentação e Disposição de Cargas$q$, true, $q$Equipe Operacional$q$, $q$Lesões osteomusculares, lesões diversas nas articulações e coluna$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 9, NULL, $q$Movimentação Manual de Cargas$q$, $q$Queda de Materias$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas e esmagamento$q$, 2, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 10, NULL, $q$Trabalho em Altura$q$, $q$Queda de Mesmo Nível$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 3, $q$Escadas e passarelas com corrimão e guarda corpo;
Linha de vida;
Procedimentos;
Treinamento;
Cinto de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 11, NULL, $q$Trabalho em Espaço Confinado$q$, $q$Ambinete Confinado$q$, false, $q$Equipe Terceirizada$q$, $q$Mau subto, intoxicação, asfixia e outros$q$, 5, 3, $q$Treinamento;
Equipamentos para trabalho em espaço confinado;
PET;
Procedimento;
Plano de resgate.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 12, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Choque Elétrico$q$, true, $q$Equipe Operacional$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 13, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Curto Circuito$q$, true, $q$Equipe Operacional$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 14, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 15, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Produto Químico$q$, true, $q$Equipe Operacional$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 4, 3, $q$Disponibilidade das FISPQ's;
EPI (Luvas / Máscara / Óculos / Avental / Bota);
PCR.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 16, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Vazamento / Derramamento$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
Materiais de Contenção.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 17, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Incompatibilidade$q$, true, $q$Equipe Operacional$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, 3, 3, $q$Disponibilidade das FISPQ's;
Local adequado para o armazenamento.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 18, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Atteramento dos equipamentos;
Local amplo e arejado;
Procedimentos;
Plano de Emergência.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 19, NULL, $q$Utilização de Mangote$q$, $q$Mangotes contaminados$q$, true, $q$Equipe Operacional$q$, $q$Contaminação de produtos - contaminação cruzada$q$, 4, 3, $q$Realizar limpeza e inspeção dos mangotes e equipamentos a serem utilizados sempre no início e no final do processo de transbordo;$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 20, NULL, $q$Utilização de Mangote$q$, $q$Emissão de Resíduo Contaminado$q$, true, $q$Equipe Operacional$q$, $q$Emissão de resíduo (efluente) e contaminação do solo e lenços freático$q$, 5, 3, $q$Realizar a atividade na área de contenção destinada ao fim;
Segregar corretamente os resíduos conforme o PGRS;
Destinar os resíduos com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 21, NULL, $q$Utilização de Mangote$q$, $q$Rompimento de mangote - Projeção de partes e peças$q$, true, $q$Equipe Operacional$q$, $q$Cortes e Lesões Diversas$q$, 3, 3, $q$Realizar inspeções períodicas nos equipamentos; Utilizar EPI's conforme necessidade da tarefa;
Checar todas as conexões e outras partes móveis antes de utilizá-los.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 22, NULL, $q$Utilização de Mangote$q$, $q$Rompimento de mangote - Projeção de produto químico$q$, true, $q$Equipe Operacional$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 3, 3, $q$Realizar inspeções períodicas nos equipamentos; Utilizar EPI's conforme necessidade da tarefa;
Checar todas as conexões e outras partes móveis antes de utilizá-los.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 23, NULL, $q$Utilização de Bombas de Transbordo$q$, $q$Curto Circuito / Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Realizar aterramento do sistema sempre que for realizar transferência de material inflamável;
O equipamento deve estar de acordo com os critérios de classificação de área (a prova de explosão).$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 24, NULL, $q$Utilização de Bombas de Transbordo$q$, $q$Choque Elétrico$q$, true, $q$Equipe Operacional$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Realizar manutenção e inspeção periódicas no equipamento; Sempre contar com apoio de um profissional especializado caso o equipamento apresente anomalias.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 25, NULL, $q$Utilização de Bombas de Transbordo$q$, $q$Vazamento$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Utilizar contenções em pontos que possam ocorrer possíveis vazamentos (conexões de mangotes e frascos de armazenamento de produtos químicos);$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 26, NULL, $q$Alinhamento Manual de Válvulas$q$, $q$Alinhamento Incorreto - Mistura de produtos incompatíveis (reações diversas)$q$, true, $q$Equipe Operacional$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, 3, 3, $q$Manter as FISPQ's sempre atualizadas e sempre consulta-las antes de iniciar as atividades; Realizar alinhamento de válvulas sempre à quatro olhos; Seguir plano de alinhamento de válvulas de acordo com a matéria-prima.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 27, NULL, $q$Alinhamento Manual de Válvulas$q$, $q$Inserção de produto inadequado durante a produção. Perda da produção.$q$, true, $q$Equipe Operacional$q$, $q$Contaminação de produto e perda de produção$q$, 2, 3, NULL, NULL, NULL, $q$Sem linha correspondente na aba Medidas de Redução de Risco$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 28, NULL, $q$Utilização de Equipamentos / Tubulações Pressurizados$q$, $q$Ruptura de Tubulação - Projeção de Partes e Peças$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas$q$, 3, 3, $q$Realizar inspeção e manutenção nos equipamentos periodicamente; Antes de iniciar as tarefas, realizar inspeção de todo o sistema;$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 29, NULL, $q$Abertura de Tampas, Válvulas e Ajustes em Conexões$q$, $q$Utilização de Ferramentas Manuais (Chaves e Marreta)$q$, true, $q$Equipe Operacional$q$, $q$Lesões nas Mãos e Dedos$q$, 3, 3, $q$Utilizar EPI conforme necessidade da tarefa;$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 31, NULL, $q$Coleta de Amostras para Análise$q$, $q$Projeção de Produto Químico$q$, true, $q$Equipe Operacional$q$, $q$Contato com produtos químicos - Intoxicação, queimaduras e outros$q$, 3, 3, $q$Utilizar os EPI's conforme necessidade; manter a FISPQ do produto atualizada e próxima ao local de trabalho.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 32, NULL, $q$Coleta de Amostras para Análise$q$, $q$Vazamento$q$, true, $q$Equipe Operacional$q$, $q$Contaminação do solo e água$q$, 3, 3, $q$Utilizar contenções em pontos que possam ocorrer possíveis vazamentos (conexões de mangotes e frascos de armazenamento de produtos químicos);$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 33, NULL, $q$Recebimento de Inflamáveis$q$, $q$Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Utilizar os EPI's conforme necessidade; manter a FISPQ do produto atualizada e próxima ao local de trabalho.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 34, NULL, $q$Recebimento de Inflamáveis$q$, $q$Vazamento$q$, true, $q$Equipe Operacional$q$, $q$Contaminação do solo e água$q$, 3, 3, $q$Utilizar contenções em pontos que possam ocorrer possíveis vazamentos;$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 35, NULL, $q$Circulação de Colaboradores$q$, $q$Queda de Mesmo Nível ou de Nível Diferente$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$Procedimento de movimentação de cargas;
Locais dedicados a circulação de pessoas;
Inspeção periódica dos ambientes.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 36, NULL, $q$Emissão de Resíduos Recicláveis$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 37, NULL, $q$Emissão de Resíduo Sólido Contaminável$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 38, NULL, $q$Emissão de Resíduo Comum$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 39, NULL, $q$Emissão de Efluente Industrial$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Manipulação de efluente em local contido e dedicado;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 1, NULL, $q$Jardinagem - corte de grama$q$, $q$contato com equipamentos cortantes e perfurantes$q$, true, $q$Infraestrutura$q$, $q$Cortes e lesões diversas$q$, 3, 3, $q$Treinamento e conscientização;
Realizar inspeção dos equipamentos antes do uso;
Utilização dos EPI's adequados;
Somente substituir partes e peças com o equipamento desenergizaso.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 2, NULL, $q$Jardinagem - corte de grama$q$, $q$Projeção de partes, particulados e peças$q$, true, $q$Infra e demais pessoas do entorno$q$, $q$Cortes e lçesões diversas$q$, 3, 3, $q$Treinamento, EPI e barreira de proteção$q$, 3, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 3, NULL, $q$Jardinagem - corte de grama$q$, $q$Contato com animais peçonhentos$q$, true, $q$Infraestrutura$q$, $q$Lesões diversas na pele (tecido) e órgãos$q$, 4, 3, $q$Sinalização, Treinamento e conscientização;
Utilização dos EPI's adequados;
Não se aproximar de animais e não alimentá-los.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 4, NULL, $q$Jardinagem - corte de grama$q$, $q$Contato com produdos químicos (combustível)$q$, true, $q$Infraestrutura$q$, $q$Intoxicação, alergias, queimadura química e outros agravos a saúde$q$, 4, 3, $q$Disponibilização das FISPQ's;
Utilização de luvas e outros EPI's durante a manipulação;
Utilização de máscara - PPR;
Realizar a manipulação em local contido e arejado.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 5, NULL, $q$Jardinagem - corte de grama$q$, $q$Resíduo$q$, true, $q$Infraestrutura e Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Descartar os resíduos de maneira correta nos coletores;
Destinar os resíduos para a ilha ecológica;
Seguir orientações do PGRS.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 6, NULL, $q$Jardinagem - corte de grama$q$, $q$Levantamento, movimentação e disposição manual de cargas$q$, true, $q$Infraestrutura$q$, $q$Lesões diversas nas mãos e dedos, lesões osteomusculares, nas articulações e coluna$q$, 3, 3, $q$Seguir critérios descritos no procedimento;
Utilizar os EPI's e EPC's adequados;
Não transportar cargas em excesso;
Seguir orientações do laudo ergonômico.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 7, NULL, $q$Jardinagem - corte de grama$q$, $q$Ruído$q$, true, $q$Infraestrutura$q$, $q$Perda auditiva induzida pelo ruído, estresse, cansaço, fadiga$q$, 2, 3, $q$PCA - utilizar o protetor auditivo designado.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 8, NULL, $q$Manutenção predial$q$, $q$Contato com produtos químicos (tintas e solventes)$q$, true, $q$Infraestrutura$q$, $q$Intoxicação, alergias, queimadura química e outros agravos a saúde$q$, 4, 3, $q$Disponibilização das FISPQ's;
Utilização de luvas e outros EPI's durante a manipulação;
Utilização de máscara adequada - PPR;
Realizar a manipulação em local contido e arejado.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 9, NULL, $q$Manutenção predial$q$, $q$Resíduo$q$, true, $q$Infraestrutura e Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Descartar os resíduos de maneira correta nos coletores;
Destinar os resíduos para a ilha ecológica;
Seguir orientações do PGRS.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 10, NULL, $q$Manutenção predial$q$, $q$Trabalho em altura - queda em diferença de nível$q$, true, $q$Infraestrutura$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 4, $q$Treinamento em NR 35;
Somente realizar trabalho em altura colaborador treinado e autorizado, com aptidão no ASO;
Utilizar os dispositivos de retenção de quedas (cinto e trava quedas) para atividades a partir de 2m.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 11, NULL, $q$Manutenção predial$q$, $q$Espaço confinado - ambiente confinado$q$, false, $q$Infraestrutura$q$, $q$Mau subto, intoxicação, asfixia e outros$q$, 5, 4, $q$Treinamento em NR 33;
Somente trabalhar em espaço confinado colaborador treinado e autorizado, com aptidão no ASO;
Realizar o monitoramento do ar atmosférico e a abertura da PET;
Utilizar todos os EPI's e EPC's designados para a atividade.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 12, NULL, $q$Manutenção predial$q$, $q$Levantamento, movimentação e disposição manual de cargas$q$, true, $q$Infraestrutura$q$, $q$Lesões diversas nas mãos e dedos, lesões osteomusculares, nas articulações e coluna$q$, 3, 3, $q$Seguir critérios descritos no procedimento;
Utilizar os EPI's e EPC's adequados;
Não transportar cargas em excesso;
Seguir orientações do laudo ergonômico.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 13, NULL, $q$Manutenção predial$q$, $q$Utilização de ferramentas manuais - choque e/ou batida contra$q$, true, $q$Infraestrutura$q$, $q$Lesões diversas nas mãos e dedos$q$, 2, 3, $q$Seguir orientações de segurança;
Inspecionair as ferramentas antes do uso;
Somente utilizar ferramentas em bom estado;
Utilizar luvas e outros EPI's determinados.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 14, NULL, $q$Manutenção predial$q$, $q$Utilização de ferramentas rotativas - Ruptura e projeção de partes e peças$q$, true, $q$Infraestrutura$q$, $q$Cortes e lesões diversas$q$, 3, 3, $q$Utilização dos EPI's e EPC's determinados;
Realizar inspeção nos equipamentos antes do uso;
Não realizar intervenções com o equipamento energizado.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 15, NULL, $q$Instervenções e instalações e equipamentos elétricos$q$, $q$Choque elétrico$q$, true, $q$Infraestrutura$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Utilizar os EPI's compatíveis ao risco elétrico;
Somente realizar intervenções com o sistema / equipamento desernegizado e bloqueados.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 16, NULL, $q$Instervenções e instalações e equipamentos elétricos$q$, $q$Curto circuito$q$, true, $q$Infraestrutura$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Utilizar os EPI's compatíveis ao risco elétrico;
Somente realizar intervenções com o sistema / equipamento desernegizado e bloqueados.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 17, NULL, $q$Instervenções e instalações e equipamentos elétricos$q$, $q$Resíduo$q$, true, $q$Infraestrutura e Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Descartar os resíduos de maneira correta nos coletores;
Destinar os resíduos para a ilha ecológica;
Seguir orientações do PGRS.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 18, NULL, $q$Instervenções e instalações e equipamentos elétricos$q$, $q$Trabalho em altura - queda em diferença de nível$q$, true, $q$Infraestrutura$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 4, $q$Treinamento em NR 35;
Somente realizar trabalho em altura colaborador treinado e autorizado, com aptidão no ASO;
Utilizar os dispositivos de retenção de quedas (cinto e trava quedas) para atividades a partir de 2m.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 19, NULL, $q$Instervenções e instalações e equipamentos elétricos$q$, $q$Utilização de equipamentos de içamento de pessoas (PTA e outros) - Tombamento e queda em diferença de nível$q$, false, $q$Infraestrutura$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 4, $q$Somente operar equipamentos com a devida habilitação e autorização;
Inspecionar os equipamentos de movimentação antes do uso;
Parar e realizar a patola dos equipamentos em local correto;
Verificar as condições do piso para a movimentação dos equipamentos.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 20, NULL, $q$Obra$q$, $q$Utilização de ferramentas manuais - choque e/ou batida contra$q$, false, $q$Infraestrutura e/ou Terceirizado$q$, $q$Lesões diversas nas mãos e dedos$q$, 2, 3, $q$Utilizar os EPI's adequados;
Não utilizar ferramentas improvisadas;
Inspecionar as ferramentas antes do uso.$q$, 2, 2, $q$Risco na planilha (9) difere de S×P (6)$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 21, NULL, $q$Obra$q$, $q$Resíduo de obra$q$, false, $q$Infraestrutura e/ou Terceirizado e Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Descartar os resíduos de maneira correta nos coletores;
Destinar os resíduos para a ilha ecológica;
Seguir orientações do PGRS.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 22, NULL, $q$Obra$q$, $q$Trabalho em altura - queda em diferença de nível$q$, false, $q$Infraestrutura e/ou Terceirizado$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 4, $q$Treinamento em NR 35;
Somente realizar trabalho em altura colaborador treinado e autorizado, com aptidão no ASO;
Utilizar os dispositivos de retenção de quedas (cinto e trava quedas) para atividades a partir de 2m.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 23, NULL, $q$Obra$q$, $q$Manipulação de cimento$q$, false, $q$Infraestrutura e/ou Terceirizado$q$, $q$Intoxicação, alergias, queimadura química e outros agravos a saúde$q$, 3, 3, $q$Disponibilização das FISPQ's;
Utilização de luvas e outros EPI's durante a manipulação;
Utilização de máscara adequada - PPR;
Realizar a manipulação em local contido e arejado.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 24, NULL, $q$Obra$q$, $q$Ruído$q$, false, $q$Infraestrutura$q$, $q$Perda auditiva induzida pelo ruído, estresse, cansaço, fadiga$q$, 2, 3, $q$PCA - utilizar o protetor auditivo designado.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 25, NULL, $q$Obra$q$, $q$Utilização de ferramentas rotativas - Ruptura e projeção de partes e peças$q$, false, $q$Infraestrutura e/ou Terceirizado$q$, $q$Cortes e lesões diversas$q$, 3, 3, $q$Utilização dos EPI's e EPC's determinados;
Realizar inspeção nos equipamentos antes do uso;
Não realizar intervenções com o equipamento energizado.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 26, NULL, $q$Produção de café$q$, $q$Contato com superfície aquecida$q$, true, $q$Infraestrutura$q$, $q$Queimaduras$q$, 2, 3, $q$Inspecionair os materiais antes do uso;
Evitar contato direto com superfícies aquecidas.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 27, NULL, $q$Manipulação e limpeza de talheres$q$, $q$Contato com materiais cortantes e perfurantes$q$, true, $q$Infraestrutura$q$, $q$Cortes e lesões diversas nas mãos e dedos$q$, 2, 3, $q$Atenção durante a manipulação dos materiais.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 28, NULL, $q$Limpeza das instalações$q$, $q$Contato com produtos químicos$q$, true, $q$Infraestrutura$q$, $q$Intoxicação, alergias, queimadura química e outros agravos a saúde$q$, 4, 3, $q$Disponibilização das FISPQ's;
Utilização de luvas e outros EPI's durante a manipulação;
Utilização de máscara adequada - PPR;
Realizar a manipulação em local contido e arejado.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 29, NULL, $q$Limpeza das instalações$q$, $q$Circulação - queda de mesmo nível$q$, true, $q$Infraestrutura$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$Seguir orientação e sinalização de segurança;
Manter ambiente organizado e desimpedido;
Circular preferencialmente nas áreas demarcadas.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 30, NULL, $q$Utilização de Recursos Naturais (Água e Energia)$q$, $q$Utilização de Recursos Naturais (Água e Energia)$q$, true, $q$Meio Ambiente$q$, $q$Esgotamento de recursos naturais$q$, 5, 3, $q$Somente utilizar os recursos durante o tempo necessário;
Não deixar equipamentos ligados sem utilização;
Seguir as orientações de SMS para a manutenção dos recursos.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 31, NULL, $q$Emissão de Resíduos Recicláveis$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Descartar os resíduos de maneira correta nos coletores;
Destinar os resíduos para a ilha ecológica;
Seguir orientações do PGRS.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 32, NULL, $q$Emissão de Resíduo Sólido Contaminável$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Descartar os resíduos de maneira correta nos coletores;
Destinar os resíduos para a ilha ecológica;
Seguir orientações do PGRS.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 33, NULL, $q$Emissão de Resíduo Comum$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Descartar os resíduos de maneira correta nos coletores;
Destinar os resíduos para a ilha ecológica;
Seguir orientações do PGRS.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 34, NULL, $q$Consumo de água$q$, $q$Água Contaminada$q$, true, $q$Infraestrutura e outros colaboradores e visitantes$q$, $q$Intoxicação$q$, 3, 3, $q$Manter equipamentos higienizados;
Seguir cronograma de limpeza;
Realizar o controle da qualidade da água com os fornecedores.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 1, NULL, $q$Movimentação de Cargas$q$, $q$Ruído$q$, true, $q$Manutenção e Transporte$q$, $q$Perda auditiva, fadiga e estresse$q$, 2, 3, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 2, NULL, $q$Movimentação de Cargas$q$, $q$Atropelamento$q$, true, $q$Manutenção e Transporte$q$, $q$Lesões diversas, esmagamento e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 3, NULL, $q$Movimentação de Cargas$q$, $q$Abalrroamento$q$, true, $q$Manutenção e Transporte$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 4, NULL, $q$Movimentação de Cargas$q$, $q$Tombamento$q$, true, $q$Manutenção e Transporte$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 5, NULL, $q$Movimentação Manual de Cargas$q$, $q$Prensamento$q$, true, $q$Manutenção e Transporte$q$, $q$Lesões nas mãos e dedos$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 6, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Movimentação e Disposição de Cargas$q$, true, $q$Manutenção e Transporte$q$, $q$Lesões osteomusculares, lesões diversas nas articulações e coluna$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 7, NULL, $q$Movimentação Manual de Cargas$q$, $q$Queda de Materias$q$, true, $q$Manutenção e Transporte$q$, $q$Lesões diversas e esmagamento$q$, 2, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 8, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Choque Elétrico$q$, true, $q$Administrativo e Manutenção$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e encapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 9, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Curto$q$, true, $q$Administrativo e Manutenção$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 10, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Incêndio$q$, true, $q$Administrativo e Manutenção$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 11, NULL, $q$Lubrificação de Equipamentos$q$, $q$Produto Químico$q$, true, $q$Manutenção$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
EPI's determinados;
Materiais de Contenção.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 12, NULL, $q$Lubrificação de Equipamentos$q$, $q$Vazamento / Derramamento$q$, true, $q$Manutenção$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
EPI's determinados;
Materiais de Contenção.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 13, NULL, $q$Lubrificação de Equipamentos$q$, $q$Incêndio$q$, true, $q$Manutenção$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Atteramento dos equipamentos;
Local amplo e arejado;
Procedimentos;
Plano de Emergência.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 14, NULL, $q$Utilização de Recursos Naturais (Água e Energia)$q$, $q$Utilização de Recursos Naturais (Água e Energia)$q$, true, $q$Administrativo, Transporte e Manutenção$q$, $q$Esgotamento de recursos naturais$q$, 5, 3, $q$Sinalização e treinamento;
Dispositivos automáticos de travamento / desligamento;
Placas solares.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 15, NULL, $q$Circulação de Colaboradores$q$, $q$Queda de Mesmo Nível ou de Nível Diferente$q$, true, $q$Administrativo, Transporte e Manutenção$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$EPI's;
Treinamento e conscientização;
Local dedicado para a circulação de pessoas;
Inspeção périódica da estrutura;
Programa 6S.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 16, NULL, $q$Emissão de Resíduos Recicláveis$q$, $q$Resíduo$q$, true, $q$Administrativo, Transporte e Manutenção$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 17, NULL, $q$Emissão de Resíduo Sólido Contaminável$q$, $q$Resíduo$q$, true, $q$Manutenção$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 18, NULL, $q$Emissão de Resíduo Comum$q$, $q$Resíduo$q$, true, $q$Administrativo, Transporte e Manutenção$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 19, NULL, $q$Manutenção de Equipamentos com Ferramentas Rotativas$q$, $q$Ruptura e projeção de partes e peças$q$, true, $q$Manutenção$q$, $q$Cortes e lesões diversas nas mãos, dedos e partes do corpo.$q$, 3, 3, $q$EPI;
Barreiras de proteção;
Inspeção periódica dos equipamentos;
Treinamento e Conscientização.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Onshore$q$, 20, NULL, $q$Manutenção de Equipamentos com Ferramentas Manuais$q$, $q$Ferramentas Manuais - Golpes e Batida Contra$q$, true, $q$Manutenção$q$, $q$Cortes e lesões diversas nas mãos, dedos e partes do corpo.$q$, 3, 3, $q$EPI;
Treinamento e conscientização;
Ferramentas em bom estado de concervação;
Inspeção periódica das ferramentas.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 1, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Ruído$q$, true, $q$Manutenção e Eslingas$q$, $q$Perda auditiva, fadiga e estresse$q$, 2, 3, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 2, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Atropelamento$q$, true, $q$Manutenção e Eslingas$q$, $q$Lesões diversas, esmagamento e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 3, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Abalrroamento$q$, true, $q$Manutenção e Eslingas$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 4, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Tombamento$q$, true, $q$Manutenção e Eslingas$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 5, NULL, $q$Movimentação de Cargas com Ponte Rolante$q$, $q$Queda de carga$q$, true, $q$Eslingas$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
EPI;
Operadores qualificados;
Equipamento certificado e manutenido.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 6, NULL, $q$Movimentação Manual de Cargas$q$, $q$Prensamento$q$, true, $q$Manutenção e Eslingas$q$, $q$Lesões nas mãos e dedos$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 7, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Movimentação e Disposição de Cargas$q$, true, $q$Manutenção e Eslingas$q$, $q$Lesões osteomusculares, lesões diversas nas articulações e coluna$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 8, NULL, $q$Movimentação Manual de Cargas$q$, $q$Queda de Materias$q$, true, $q$Manutenção e Eslingas$q$, $q$Lesões diversas e esmagamento$q$, 2, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 9, NULL, $q$Trabalho em Altura$q$, $q$Queda de Mesmo Nível$q$, true, $q$Manutenção e Eslingas$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 4, $q$Treinamento em NR 35;
Procedimento;
Dispositivos de retenção de queda.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 10, NULL, $q$Trabalho em Espaço Confinado$q$, $q$Ambinete Confinado$q$, true, $q$Manutenção$q$, $q$Mau subto, intoxicação, asfixia e outros$q$, 5, 4, $q$Equipe treinada em NR 33;
Processo de autorização de atividades (PET);
Equipamentos de segurança para acesso ao EC;
Procedimento de emergencia e resgate;
Monitoramento com equipamento de medição calibrado.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 11, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Choque Elétrico$q$, true, $q$Manutenção e Eslingas$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e encapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 12, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Curto$q$, true, $q$Manutenção e Eslingas$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 13, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Incêndio$q$, true, $q$Manutenção e Eslingas$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 14, NULL, $q$Pintura e Lubrificação de Equipamentos e Eslingas - Manipulação de Produtos Químicos$q$, $q$Produto Químico$q$, true, $q$Manutenção e Eslingas$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
EPI's determinados;
Materiais de Contenção.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 15, NULL, $q$Pintura e Lubrificação de Equipamentos e Eslingas - Manipulação de Produtos Químicos$q$, $q$Vazamento / Derramamento$q$, true, $q$Manutenção e Eslingas$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
EPI's determinados;
Materiais de Contenção.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 16, NULL, $q$Pintura e Lubrificação de Equipamentos e Eslingas - Manipulação de Produtos Químicos$q$, $q$Incêndio$q$, true, $q$Manutenção e Eslingas$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Atteramento dos equipamentos;
Local amplo e arejado;
Procedimentos;
Plano de Emergência.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 17, NULL, $q$Utilização de Recursos Naturais (Água e Energia)$q$, $q$Utilização de Recursos Naturais (Água e Energia)$q$, true, $q$Manutenção e Eslingas$q$, $q$Esgotamento de recursos naturais$q$, 5, 3, $q$Sinalização e treinamento;
Dispositivos automáticos de travamento / desligamento;
Placas solares.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 18, NULL, $q$Utilização de Equipamentos Pneumáticos$q$, $q$Rompimento de partes e peças$q$, true, $q$Manutenção$q$, $q$Lesões diversas, cortes e morte$q$, 3, 3, $q$Treinamnto e conscientização;
EPI's (Capacete / óculos / luvas / avental / uniforme / bota);
Dispositivo de travamento automático;
Manutenção periódica dos equipamentos.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 19, NULL, $q$Circulação de Colaboradores$q$, $q$Queda de Mesmo Nível ou de Nível Diferente$q$, true, $q$Manutenção e Eslingas$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$EPI's;
Treinamento e conscientização;
Local dedicado para a circulação de pessoas;
Inspeção périódica da estrutura;
Programa 6S.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 20, NULL, $q$Emissão de Resíduos Recicláveis$q$, $q$Resíduo$q$, true, $q$Manutenção e Eslingas$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 21, NULL, $q$Emissão de Resíduo Sólido Contaminável$q$, $q$Resíduo$q$, true, $q$Manutenção e Eslingas$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 22, NULL, $q$Emissão de Resíduo Comum$q$, $q$Resíduo$q$, true, $q$Manutenção e Eslingas$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 23, NULL, $q$Soldagem de Equipamentos$q$, $q$Solda - Trabalho a quente$q$, true, $q$Manutenção$q$, $q$Queimaduras e outras lesões$q$, 3, 3, $q$EPI's dedicados a atividade;
Equipamento de retenção de chama;
Treinamento e conscientização.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 24, NULL, $q$Soldagem de Equipamentos$q$, $q$Solda - Trabalho a quente$q$, true, $q$Manutenção$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$EPI's dedicados a atividade;
Equipamento de retenção de chama;
Treinamento e conscientização.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 25, NULL, $q$Soldagem de Equipamentos$q$, $q$Gases e vapores nocivos$q$, true, $q$Manutenção$q$, $q$Intoxicação / Alergias / Problemas respiratórios$q$, 3, 3, $q$Proteção respiratória e outros EPI's dedicados;
Loical amplo e arejado;
Treinamento e conscientização.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 26, NULL, $q$Soldagem de Equipamentos$q$, $q$Radiação$q$, true, $q$Manutenção$q$, $q$Lesões nos olhos, queimaduras de pele e fotossensibilidade$q$, 3, 3, $q$EPI's dedicados a atividade;
Equipamento de retenção de chama;
Treinamento e conscientização.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 27, NULL, $q$Manutenção de Equipamentos com Ferramentas Rotativas$q$, $q$Ruptura e projeção de partes e peças$q$, true, $q$Manutenção e Eslingas$q$, $q$Cortes e lesões diversas nas mãos, dedos e partes do corpo.$q$, 3, 3, $q$EPI;
Barreiras de proteção;
Inspeção periódica dos equipamentos;
Treinamento e Conscientização.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 28, NULL, $q$Manutenção de Equipamentos com Ferramentas Manuais$q$, $q$Ferramentas Manuais - Golpes e Batida Contra$q$, true, $q$Manutenção e Eslingas$q$, $q$Cortes e lesões diversas nas mãos, dedos e partes do corpo.$q$, 3, 3, $q$EPI;
Treinamento e conscientização;
Ferramentas em bom estado de concervação;
Inspeção periódica das ferramentas.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 1, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Ruído$q$, true, $q$Equipe Operacional$q$, $q$Perda auditiva, fadiga e estresse$q$, 2, 3, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 2, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Atropelamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 3, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Abalrroamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 4, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Tombamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 5, NULL, $q$Movimentação de Cargas com Guindaste ou Similares$q$, $q$Queda de Equipamentos$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas e esmagamento$q$, 4, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, $q$Risco do cenário atual na aba Medidas (6) difere de S×P (12)$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 6, NULL, $q$Movimentação de Cargas com Guindaste ou Similares$q$, $q$Tombamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 4, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, $q$Risco do cenário atual na aba Medidas (15) difere de S×P (12)$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 7, NULL, $q$Movimentação Manual de Cargas$q$, $q$Prensamento$q$, true, $q$Equipe Operacional$q$, $q$Lesões nas mãos e dedos$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 8, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Movimentação e Disposição de Cargas$q$, true, $q$Equipe Operacional$q$, $q$Lesões osteomusculares, lesões diversas nas articulações e coluna$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 9, NULL, $q$Movimentação Manual de Cargas$q$, $q$Queda de Materias$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas e esmagamento$q$, 2, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 10, NULL, $q$Trabalho em Altura$q$, $q$Queda de Mesmo Nível$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 3, $q$Escadas e passarelas com corrimão e guarda corpo;
Linha de vida;
Procedimentos;
Treinamento;
Cinto de segurança.$q$, 4, 2, $q$Risco do cenário atual na aba Medidas (20) difere de S×P (15)$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 11, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Choque Elétrico$q$, true, $q$Equipe Operacional$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 12, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Curto Circuito$q$, true, $q$Equipe Operacional$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 13, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 14, NULL, $q$Manipulação de Produtos Químicos - Transbordo e mistura$q$, $q$Produto Químico$q$, true, $q$Equipe Operacional$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 4, 3, $q$Disponibilidade das FISPQ's;
EPI (Luvas / Máscara / Óculos / Avental / Bota);
PCR.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 15, NULL, $q$Manipulação de Produtos Químicos - Transbordo e mistura$q$, $q$Vazamento / Derramamento$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
Materiais de Contenção.$q$, 4, 2, $q$Risco do cenário atual na aba Medidas (12) difere de S×P (15)$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 16, NULL, $q$Manipulação de Produtos Químicos - Transbordo e mistura$q$, $q$Incompatibilidade$q$, true, $q$Equipe Operacional$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, 3, 3, $q$Disponibilidade das FISPQ's;
Local adequado para o armazenamento.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 17, NULL, $q$Manipulação de Produtos Químicos - Transbordo e mistura$q$, $q$Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Atteramento dos equipamentos;
Local amplo e arejado;
Procedimentos;
Plano de Emergência.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 18, NULL, $q$Utilização de Mangote$q$, $q$Mangotes contaminados$q$, true, $q$Equipe Operacional$q$, $q$Contaminação de produtos - contaminação cruzada$q$, 4, 3, $q$Realizar limpeza e inspeção dos mangotes e equipamentos a serem utilizados sempre no início e no final do processo de transbordo;$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 19, NULL, $q$Utilização de Mangote$q$, $q$Emissão de Resíduo Contaminado$q$, true, $q$Equipe Operacional$q$, $q$Emissão de resíduo (efluente) e contaminação do solo e lenços freático$q$, 5, 3, $q$Realizar a atividade na área de contenção destinada ao fim;
Segregar corretamente os resíduos conforme o PGRS;
Destinar os resíduos com empresa especializada.$q$, 4, 2, $q$Risco do cenário atual na aba Medidas (9) difere de S×P (15)$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 20, NULL, $q$Utilização de Mangote$q$, $q$Rompimento de mangote - Projeção de partes e peças$q$, true, $q$Equipe Operacional$q$, $q$Cortes e Lesões Diversas$q$, 3, 3, $q$Realizar inspeções períodicas nos equipamentos; Utilizar EPI's conforme necessidade da tarefa;
Checar todas as conexões e outras partes móveis antes de utilizá-los.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 21, NULL, $q$Utilização de Mangote$q$, $q$Rompimento de mangote - Projeção de produto químico$q$, true, $q$Equipe Operacional$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 3, 3, $q$Realizar inspeções períodicas nos equipamentos; Utilizar EPI's conforme necessidade da tarefa;
Checar todas as conexões e outras partes móveis antes de utilizá-los.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 22, NULL, $q$Utilização de Bombas de Transbordo$q$, $q$Curto Circuito / Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Realizar aterramento do sistema sempre que for realizar transferência de material inflamável;
O equipamento deve estar de acordo com os critérios de classificação de área (a prova de explosão).$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 23, NULL, $q$Utilização de Bombas de Transbordo$q$, $q$Choque Elétrico$q$, true, $q$Equipe Operacional$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Realizar manutenção e inspeção periódicas no equipamento; Sempre contar com apoio de um profissional especializado caso o equipamento apresente anomalias.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 24, NULL, $q$Utilização de Bombas de Transbordo$q$, $q$Vazamento$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Utilizar contenções em pontos que possam ocorrer possíveis vazamentos (conexões de mangotes e frascos de armazenamento de produtos químicos);$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 25, NULL, $q$Utilização de Equipamentos Pressurizados$q$, $q$Ruptura de Tubulação - Projeção de Partes e Peças ou produtos$q$, true, $q$Equipe Operacional$q$, $q$Contaminação, intoxicação, lesões diversas, queimaduras e contaminação do solo e água$q$, 5, 3, $q$Realizar inspeção e manutenção nos equipamentos periodicamente; Antes de iniciar as tarefas, realizar inspeção de todo o sistema;$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 26, NULL, $q$Abertura de Tampas, Válvulas e Ajustes em Conexões$q$, $q$Utilização de Ferramentas Manuais (Chaves e Marreta)$q$, true, $q$Equipe Operacional$q$, $q$Lesões nas Mãos e Dedos$q$, 3, 2, $q$Utilizar EPI conforme necessidade da tarefa;$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 28, NULL, $q$Coleta de Amostras para Análise$q$, $q$Projeção de Produto Químico$q$, true, $q$Equipe Operacional$q$, $q$Contato com produtos químicos - Intoxicação, queimaduras e outros$q$, 3, 3, $q$Utilizar os EPI's conforme necessidade; manter a FISPQ do produto atualizada e próxima ao local de trabalho.$q$, 3, 2, $q$Probabilidade: texto da planilha diz 'Remota' (2), valor lançado 3$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 29, NULL, $q$Coleta de Amostras para Análise$q$, $q$Vazamento$q$, true, $q$Equipe Operacional$q$, $q$Contaminação do solo e água$q$, 3, 3, $q$Utilizar contenções em pontos que possam ocorrer possíveis vazamentos (conexões de mangotes e frascos de armazenamento de produtos químicos);$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 30, NULL, $q$Recebimento de Inflamáveis$q$, $q$Incêndio$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Utilizar os EPI's conforme necessidade; manter a FISPQ do produto atualizada e próxima ao local de trabalho.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 31, NULL, $q$Recebimento de Inflamáveis$q$, $q$Vazamento$q$, true, $q$Equipe Operacional$q$, $q$Contaminação do solo e água$q$, 3, 3, $q$Utilizar contenções em pontos que possam ocorrer possíveis vazamentos;$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 32, NULL, $q$Circulação de Colaboradores$q$, $q$Queda de Mesmo Nível ou de Nível Diferente$q$, true, $q$Equipe Operacional$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$Procedimento de movimentação de cargas;
Locais dedicados a circulação de pessoas;
Inspeção periódica dos ambientes.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 33, NULL, $q$Emissão de Resíduos Recicláveis$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 34, NULL, $q$Emissão de Resíduo Sólido Contaminável$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 35, NULL, $q$Emissão de Resíduo Comum$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 36, NULL, $q$Emissão de Efluente Industrial$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Manipulação de efluente em local contido e dedicado;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 1, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Ruído$q$, true, $q$Assistência Técnica$q$, $q$Perda auditiva, fadiga e estresse$q$, 2, 3, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 2, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Atropelamento$q$, true, $q$Assistência Técnica$q$, $q$Lesões diversas, esmagamento e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 3, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Abalrroamento$q$, true, $q$Assistência Técnica$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 4, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Tombamento$q$, true, $q$Assistência Técnica$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 5, NULL, $q$Movimentação Manual de Cargas$q$, $q$Prensamento$q$, true, $q$Assistência Técnica$q$, $q$Lesões nas mãos e dedos$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 6, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Movimentação e Disposição de Cargas$q$, true, $q$Assistência Técnica$q$, $q$Lesões osteomusculares, lesões diversas nas articulações e coluna$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 7, NULL, $q$Movimentação Manual de Cargas$q$, $q$Queda de Materias$q$, true, $q$Assistência Técnica$q$, $q$Lesões diversas e esmagamento$q$, 2, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, NULL, 2, $q$Cenário após ações sem S/P$q$),
($q$PGR$q$, $q$Assistência Técnica$q$, 8, NULL, $q$Trabalho em Altura$q$, $q$Queda de Mesmo Nível$q$, true, $q$Assistência Técnica$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 4, $q$Treinamento em NR 35;
Procedimento;
Utilizar Escadas aprovadas pelo cliente e em caso necessário e solicitado pelo cliente solicitar a abertura da PT
Dispositivos de retenção de queda.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 9, NULL, $q$Trabalho em Altura$q$, $q$Condições Climáticas Adversas$q$, true, $q$Assistência Técnica$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 4, $q$Direito de recusa garantido e interromper a atividade em caso de condições adversasd de tempo$q$, 4, 2, $q$Risco sem valor na planilha (S×P = 20)$q$),
($q$PGR$q$, $q$Assistência Técnica$q$, 10, NULL, $q$Manipulação de Produtos Químicos (Pintura e Lubrificação)$q$, $q$Produto Químico$q$, true, $q$Qualidade e Assistência Técnica$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
EPI's determinados;
Materiais de Contenção.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 11, NULL, $q$Manipulação de Produtos Químicos (Pintura e Lubrificação)$q$, $q$Vazamento / Derramamento$q$, true, $q$Qualidade e Assistência Técnica$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
EPI's determinados;
Materiais de Contenção.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 12, NULL, $q$Manipulação de Produtos Químicos (Pintura e Lubrificação)$q$, $q$Incompatibilidade$q$, true, $q$Qualidade e Assistência Técnica$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, 3, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
EPI's determinados;
Materiais de Contenção.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 13, NULL, $q$Manipulação de Produtos Químicos (Pintura e Lubrificação)$q$, $q$Incêndio$q$, true, $q$Qualidade e Assistência Técnica$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
EPI's determinados;
Materiais de Contenção.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 14, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Choque Elétrico$q$, true, $q$Assistência Técnica$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e encapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 15, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Curto$q$, true, $q$Assistência Técnica$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 16, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Incêndio$q$, true, $q$Assistência Técnica$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 17, NULL, $q$Utilização de Recursos Naturais (Água e Energia)$q$, $q$Utilização de Recursos Naturais (Água e Energia)$q$, true, $q$Assistência Técnica$q$, $q$Esgotamento de recursos naturais$q$, 5, 3, $q$Sinalização e treinamento;
Dispositivos automáticos de travamento / desligamento;
Placas solares.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 18, NULL, $q$Circulação de Colaboradores$q$, $q$Queda de Mesmo Nível ou de Nível Diferente$q$, true, $q$Assistência Técnica$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$EPI's;
Treinamento e conscientização;
Local dedicado para a circulação de pessoas;
Inspeção périódica da estrutura;
Programa 6S.$q$, 2, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 19, NULL, $q$Emissão de Resíduos Recicláveis$q$, $q$Resíduo$q$, true, $q$Assistência Técnica$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 20, NULL, $q$Emissão de Resíduo Sólido Contaminável$q$, $q$Resíduo$q$, true, $q$Assistência Técnica$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 21, NULL, $q$Emissão de Resíduo Comum$q$, $q$Resíduo$q$, true, $q$Assistência Técnica$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 22, NULL, $q$Soldagem de Equipamentos$q$, $q$Solda - Trabalho a quente$q$, true, $q$Assistência Técnica$q$, $q$Queimaduras e outras lesões$q$, 3, 3, $q$EPI's dedicados a atividade;
Equipamento de retenção de chama;
Treinamento e conscientização.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 23, NULL, $q$Soldagem de Equipamentos$q$, $q$Solda - Trabalho a quente$q$, true, $q$Assistência Técnica$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$EPI's dedicados a atividade;
Equipamento de retenção de chama;
Treinamento e conscientização.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 24, NULL, $q$Soldagem de Equipamentos$q$, $q$Gases e vapores nocivos$q$, true, $q$Assistência Técnica$q$, $q$Intoxicação / Alergias / Problemas respiratórios$q$, 3, 3, $q$Proteção respiratória e outros EPI's dedicados;
Loical amplo e arejado;
Treinamento e conscientização.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 25, NULL, $q$Soldagem de Equipamentos$q$, $q$Radiação$q$, true, $q$Assistência Técnica$q$, $q$Lesões nos olhos, queimaduras de pele e fotossensibilidade$q$, 3, 3, $q$EPI's dedicados a atividade;
Equipamento de retenção de chama;
Treinamento e conscientização.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 26, NULL, $q$Manutenção de Equipamentos com Ferramentas Rotativas$q$, $q$Ruptura e projeção de partes e peças$q$, true, $q$Assistência Técnica$q$, $q$Cortes e lesões diversas nas mãos, dedos e partes do corpo.$q$, 3, 3, $q$EPI;
Barreiras de proteção;
Inspeção periódica dos equipamentos;
Treinamento e Conscientização.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 27, NULL, $q$Manutenção de Equipamentos com Ferramentas Manuais$q$, $q$Ferramentas Manuais - Golpes e Batida Contra$q$, true, $q$Assistência Técnica$q$, $q$Cortes e lesões diversas nas mãos, dedos e partes do corpo.$q$, 3, 3, $q$EPI;
Treinamento e conscientização;
Ferramentas em bom estado de concervação;
Inspeção periódica das ferramentas.$q$, 3, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 28, NULL, $q$Utilização de Ferramentas Rotativas$q$, $q$Trabalho a quente / Utilização de ferramentas rotativas$q$, true, $q$Assistência Técnica$q$, $q$Cortes e lesões diversas nas mãos, dedos e partes do corpo, incêndio, perdas patrimoniais e morte$q$, 5, 3, $q$EPI;
Barreiras de proteção;
Inspeção periódica dos equipamentos;
Treinamento e Conscientização.$q$, 4, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 29, NULL, $q$Organização e Limnpeza$q$, $q$Ambiente desorganizado, materiais e equipamentos espalhados e resíduo$q$, true, $q$Ambiente e Pessoal$q$, $q$Contaminação ambiental e outros acidentes pessoais$q$, 3, 3, $q$Organização do local de trabalho após processo e implementação de cultura de 6S$q$, 3, 2, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 30, NULL, $q$Assistêncxia Técnica$q$, $q$Animais Peçonhentos$q$, true, $q$Assistência Técnica$q$, $q$Lesões diversas, contaminações e infecções$q$, 3, 3, $q$Informativos / treinamentos e EPI$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 1, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Ruído$q$, true, $q$Almoxarifado e Operador de Empilhadeira$q$, $q$Perda auditiva, fadiga e estresse$q$, 2, 3, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 2, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Atropelamento$q$, true, $q$Almoxarifado$q$, $q$Lesões diversas, esmagamento e morte$q$, 5, 3, $q$Seguir o procedimento de movimentação de cargas;
Manter distância segura do raio de ação da movimentação;
Não colocar as mãos em cargas suspensas - Utilizar cabo guia;
Se comunicar preferencialmete por sinais.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 3, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Abalrroamento$q$, true, $q$Almoxarifado$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Seguir o procedimento de movimentação de cargas;
Manter distância segura do raio de ação da movimentação;
Não colocar as mãos em cargas suspensas - Utilizar cabo guia;
Se comunicar preferencialmete por sinais.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 4, NULL, $q$Movimentação de Cargas com Empilhadeira e outros$q$, $q$Tombamento$q$, true, $q$Almoxarifado e Operador de Empilhadeira$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Seguir o procedimento de movimentação de cargas;
Manter distância segura do raio de ação da movimentação;
Não colocar as mãos em cargas suspensas - Utilizar cabo guia;
Se comunicar preferencialmete por sinais.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 5, NULL, $q$Movimentação Manual de Cargas$q$, $q$Prensamento$q$, true, $q$Almoxarifado$q$, $q$Lesões nas mãos e dedos$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Não deixar as mãos entre cargas;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 6, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Movimentação e Disposição de Cargas$q$, true, $q$Almoxarifado$q$, $q$Lesões osteomusculares, lesões diversas nas articulações e coluna$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Manter equipamentos mais pesados e grandes ao nível do solo;
Dar preferencia a Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 7, NULL, $q$Movimentação Manual de Cargas$q$, $q$Queda de Materias$q$, true, $q$Almoxarifado$q$, $q$Lesões diversas e esmagamento$q$, 2, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Manter equipamentos mais pesados e grandes ao nível do solo;
Dar preferencia a Equipamentos auxiliares para movimentação.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 8, NULL, $q$Trabalho em Altura$q$, $q$Queda de Nível Diferente$q$, true, $q$Almoxarifado$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 4, $q$Escadas com guarda corpo;
Procedimentos;
Treinamento (NR35);
Somente colaboradores treinados e com APTIDÃO no ASO podem realizar o trabalho em altura;
Utilizar o Cinto de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 9, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Choque Elétrico$q$, true, $q$Almoxarifado$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 10, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Curto$q$, true, $q$Almoxarifado$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 11, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Incêndio$q$, true, $q$Almoxarifado$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 12, NULL, $q$Manipulação / Manuseio de Produtos Químicos$q$, $q$Produto Químico$q$, true, $q$Almoxarifado$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 4, 3, $q$Disponibilidade das FISPQ's;
EPI (Luvas / Máscara / Óculos / Avental / Bota);
Somente manipular recipientes fechados e lacrados;
PCR.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 13, NULL, $q$Manipulação / Manuseio de Produtos Químicos$q$, $q$Vazamento / Derramamento$q$, true, $q$Almoxarifado$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
Somente manipular produtos lacrados;
Materiais de Contenção.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 14, NULL, $q$Manipulação / Manuseio de Produtos Químicos$q$, $q$Incêndio$q$, true, $q$Almoxarifado$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local adequado;
Plano de emergência.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 15, NULL, $q$Circulação de Colaboradores$q$, $q$Queda de Mesmo Nível ou de Nível Diferente$q$, true, $q$Almoxarifado$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$Procedimento de movimentação de cargas;
Locais dedicados a circulação de pessoas;
Inspeção periódica dos ambientes.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 16, NULL, $q$Trabalho Manual - Separação e Movimentação de Materiais$q$, $q$Utilização de Ferramentas Manuais$q$, true, $q$Almoxarifado$q$, $q$Lesões diversas$q$, 2, 3, $q$Utilização de Luvas e outros EPI's determinados;
Inspeção periódica das ferramentas;
Ferramentas em boas condições;
Atenção durante a atividade.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 17, NULL, $q$Emissão de Resíduos Recicláveis$q$, $q$Resíduo$q$, true, $q$Almoxarifado$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 18, NULL, $q$Emissão de Resíduo Sólido Contaminável$q$, $q$Resíduo$q$, true, $q$Almoxarifado$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 19, NULL, $q$Emissão de Resíduo Comum$q$, $q$Resíduo$q$, true, $q$Almoxarifado$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 20, NULL, $q$Emissão de Pilhas e Baterias e Outros Materiais Eletrônicos$q$, $q$Resíduo$q$, true, $q$Almoxarifado$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 21, NULL, $q$Utilização de arcondicionado$q$, $q$Arcondicionado$q$, true, $q$Almoxarifado$q$, $q$Alergias, problemas respiratórios e outros$q$, 2, 3, $q$Avaliação periódica do ar;
Limpeza dos equipamentos de Ar;
PMOC.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 22, NULL, $q$Utilização de mobiliários$q$, $q$Mobiliários$q$, true, $q$Almoxarifado$q$, $q$Lesões diversas na coluna e membros$q$, 3, 3, $q$Mobiliário conforme norma;
Treinamento e conscientização;
Realizar pausa durante a jornada;
Manter o layout de acordo.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 23, NULL, $q$Consumo de água$q$, $q$Água Contaminada$q$, true, $q$Almoxarifado$q$, $q$Intoxicação$q$, 3, 3, $q$Higienização périódica dos bebedouros;
Água com certificado de qualidade.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 24, NULL, $q$Digitação e ortras atividades administrativas$q$, $q$Trabalho repetitivo$q$, true, $q$Almoxarifado$q$, $q$LER / DORT$q$, 3, 3, $q$Realização de pausas durante a jornada;
Seguir orientação de SMS repassadas através do laudo ergonômico;
Manter postura correta durante atividade;
Mobiliários ergonomicamente seguros.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 25, NULL, $q$Utilização de computadores$q$, $q$Luz$q$, true, $q$Almoxarifado$q$, $q$Lesões na vista$q$, 2, 2, $q$Realização de pausas durante a jornada;
Seguir orientação de SMS repassadas através do laudo ergonômico;
Manter postura correta durante atividade;
Mobiliários ergonomicamente seguros.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 1, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Ruído$q$, true, $q$Operacional$q$, $q$Perda auditiva, fadiga e estresse$q$, 2, 3, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 2, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Atropelamento$q$, true, $q$Operacional$q$, $q$Lesões diversas, esmagamento e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 3, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Abalrroamento$q$, true, $q$Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 4, NULL, $q$Movimentação de Cargas com Empilhadeira$q$, $q$Tombamento$q$, true, $q$Operacional$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 5, NULL, $q$Movimentação Manual de Cargas$q$, $q$Prensamento$q$, true, $q$Operacional$q$, $q$Lesões nas mãos e dedos$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 6, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Movimentação e Disposição de Cargas$q$, true, $q$Operacional$q$, $q$Lesões osteomusculares, lesões diversas nas articulações e coluna$q$, 3, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 7, NULL, $q$Movimentação Manual de Cargas$q$, $q$Queda de Materias$q$, true, $q$Operacional$q$, $q$Lesões diversas e esmagamento$q$, 2, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 8, NULL, $q$Trabalho em Altura$q$, $q$Queda de Mesmo Nível$q$, true, $q$Descontaminação e Teste de Estanqueidade$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 4, $q$Escadas e passarelas com corrimão e quarda corpo;
Linha de vida;
Procedimentos;
Treinamento;
Cinto de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 9, NULL, $q$Trabalho em Espaço Confinado$q$, $q$Ambinete Confinado$q$, true, $q$Descontaminação e Teste de Estanqueidade$q$, $q$Mau subto, intoxicação, asfixia e outros$q$, 5, 4, $q$Treinamento;
Equipamentos para trabalho em espaço confinado;
PET;
Procedimento;
Plano de resgate.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 10, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Choque Elétrico$q$, true, $q$Operacional$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 11, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Curto$q$, true, $q$Operacional$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 12, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Incêndio$q$, true, $q$Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 13, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Produto Químico$q$, true, $q$Operacional$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 4, 3, $q$Disponibilidade das FISPQ's;
EPI (Luvas / Máscara / Óculos / Avental / Bota);
PCR.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 14, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Vazamento / Derramamento$q$, true, $q$Operacional$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$Disponibilidade das FISPQ's;
Manipalação de Produtos em Local Contido;
Materiais de Contenção.$q$, 5, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 15, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Incompatibilidade$q$, true, $q$Operacional$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, 3, 3, $q$Disponibilidade das FISPQ's;
Local adequado para o armazenamento.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 16, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Incêndio$q$, true, $q$Operacional$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, 4, 3, $q$Disponibilidade das FISPQ's;
Atteramento dos equipamentos;
Local amplo e arejado;
Procedimentos;
Plano de Emergência.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 17, NULL, $q$Descontaminação$q$, $q$Utilização de Recursos Naturais (Água e Energia)$q$, true, $q$Meio Ambiente$q$, $q$Esgotamento de recursos naturais$q$, 5, 3, $q$Sinalização e treinamento;
Dispositivos automáticos de travamento / desligamento;
Circuito fechado - Reutilização da água;
ETE;
Placas solares.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 18, NULL, $q$Descontaminação$q$, $q$Utilização de Jato D'água Pressurizado$q$, true, $q$Descontaminação$q$, $q$Lesões diversas$q$, 2, 3, $q$Treinamnto e conscientização;
EPI's (Capacete / óculos / luvas / avental / uniforme / bota);
Dispositivo de travamento automático da água;
Manutenção periódica dos equipamentos.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 19, NULL, $q$Descontaminação$q$, $q$Utilização de Equipamentos Pressurizados$q$, true, $q$Descontaminação$q$, $q$Lesões diversas, cortes e morte$q$, 3, 3, $q$Equipamentos aferidos e monitorados;
Manutenção periódica dos equipamentos;
Procedimentos;
EPI's.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 20, NULL, $q$Descontaminação$q$, $q$Utilização de Equipamentos Suspensos - Queda$q$, true, $q$Descontaminação$q$, $q$Lesões diversas, fraturas e morte$q$, 3, 2, $q$Inspeção periódica dos equipamentos;
Equipamentos fixos com cabos de segurança;
Manutenção periódica.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 21, NULL, $q$Circulação de Colaboradores$q$, $q$Queda de Mesmo Nível ou de Nível Diferente$q$, true, $q$Operacional$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$Procedimento de movimentação de cargas;
Locais dedicados a circulação de pessoas;
Inspeção periódica dos ambientes.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 22, NULL, $q$Emissão de Resíduos Recicláveis$q$, $q$Resíduo$q$, true, $q$Operacional$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 23, NULL, $q$Emissão de Resíduo Sólido Contaminável$q$, $q$Resíduo$q$, true, $q$Operacional$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 24, NULL, $q$Emissão de Resíduo Comum$q$, $q$Resíduo$q$, true, $q$Operacional$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 25, NULL, $q$Emissão de Efluente Industrial$q$, $q$Resíduo$q$, true, $q$Meio Ambiente$q$, $q$Contaminação do solo e água$q$, 5, 3, $q$PGRS;
Coletores dedicados para a segregação dos resíduos;
Ilha ecológica;
Manipulação de efluente em local contido e dedicado;
Descarte com empresa especializada.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 26, NULL, $q$Descontaminação de Tampas e Válvulas$q$, $q$Água Quente$q$, true, $q$Descontaminação$q$, $q$Lesões nas mãos e dedos$q$, 2, 3, $q$Sinalização e treinamento;
Procedimento;
EPI's;
Equipamentos com travamento de segurança.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 27, NULL, $q$Teste de Estanqueidade / Hidrostático$q$, $q$Utilização de Recursos Naturais (Água e Energia)$q$, true, $q$Meio Ambiente$q$, $q$Esgotamento de recursos naturais$q$, 5, 3, $q$Sinalização e treinamento;
Dispositivos automáticos de travamento / desligamento;
Placas solares.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 28, NULL, $q$Teste de Estanqueidade / Hidrostático$q$, $q$Utilização de Ferramentas Manuais$q$, true, $q$Teste de Estanqueidade$q$, $q$Lesões diversas$q$, 2, 3, $q$Disponibilidade de EPI's;
Inspeção periódica das ferramentas.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 29, NULL, $q$Teste de Estanqueidade / Hidrostático$q$, $q$Utilização de Equipamentos Pressurizados - Teste de Pressão$q$, true, $q$Teste de Estanqueidade$q$, $q$Lesões diversas, cortes e morte$q$, 4, 3, $q$Equipamentos aferidos e monitorados;
Manutenção periódica dos equipamentos;
Procedimentos;
EPI's.$q$, 2, 2, $q$Severidade: texto da planilha diz 'Significativa' (3), valor lançado 4$q$),
($q$PGRO$q$, $q$Operacional$q$, 30, NULL, $q$Teste de Estanqueidade / Hidrostático$q$, $q$Utilização de Equipamentos Suspensos - Queda$q$, true, $q$Descontaminação$q$, $q$Lesões diversas, fraturas e morte$q$, 3, 2, $q$Inspeção periódica dos equipamentos;
Equipamentos fixos com cabos de segurança;
Manutenção periódica.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Operacional$q$, 31, NULL, $q$Manutenção de Válvulas$q$, $q$Trabalho Manual - Utilização de Ferramentas Manuais$q$, true, $q$Teste de Estanqueidade$q$, $q$Lesões nas mãos e dedos$q$, 2, 3, $q$Utilização de Luvas e outros EPI's determinados;
Inspeção periódica das ferramentas;
Ferramentas em boas condições;
Atenção durante a atividade.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 1, NULL, $q$Movimentação de Materiais e Equipamentos com Empilhadeira, Guincho, Munck ou Guindaste$q$, $q$Ruído$q$, true, $q$Equipe Cleaning Services$q$, $q$Perda auditiva induzida por ruído - PAIR$q$, 3, 3, $q$Utilização do equipamento de proteção auditiva.

Programa de Proteção Auditiva$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 2, NULL, $q$Movimentação de Materiais e Equipamentos com Empilhadeira, Guincho, Munck ou Guindaste$q$, $q$Tombamento de Cargas$q$, true, $q$Equipe Cleaning Services$q$, $q$Esmagamento, Lesões Diversas e Morte$q$, 4, 3, $q$Seguir o procedimento de movimentação de cargas.

Manter-se afastado da movimentação.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 3, NULL, $q$Movimentação de Materiais e Equipamentos com Empilhadeira, Guincho, Munck ou Guindaste$q$, $q$Prensamento / Esmagamento$q$, true, $q$Equipe Cleaning Services$q$, $q$Esmagamento, Lesões Diversas e Morte$q$, 4, 3, $q$Seguir o procedimento de movimentação de cargas;
Manter distância segura do raio de ação da movimentação;
Não colocar as mãos em cargas suspensas - Utilizar cabo guia;
Se comunicar preferencialmete por sinais.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 4, NULL, $q$Movimentação de Materiais e Equipamentos com Empilhadeira, Guincho, Munck ou Guindaste$q$, $q$Atropelamento$q$, true, $q$Equipe Cleaning Services$q$, $q$Esmagamento, Lesões Diversas e Morte$q$, 4, 3, NULL, 4, 2, $q$Medidas de redução de risco em branco$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 5, NULL, $q$Movimentação Manual de Cargas$q$, $q$Levantamento, Deposição e Movimentação Manual de Cargas$q$, true, $q$Equipe Cleaning Services$q$, $q$Prensamento de mãos e dedos$q$, 4, 3, $q$Utilizar luvas adequadas durante a movimentação;
Inspecionar previamento o material que será transportado para verificar se o mesmo não possui irregularidades que possam comprometer a segurança dos operadores.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 8, NULL, $q$Montagem, Desmontagem e Utilização de mangotes e tubulações$q$, $q$Ruptura / Soltura de mangotes$q$, true, $q$Equipe Cleaning Services$q$, $q$Projeção de Partes e Peças, Lesões Diversas e Cortes$q$, 3, 3, $q$Uso de cabo de segurança e grampo.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 9, NULL, $q$Montagem, Desmontagem e Utilização de mangotes e tubulações$q$, $q$Derramamento / Vazamento de de Produtos e/ou Resíduos$q$, true, $q$Equipe Cleaning Services$q$, $q$Contaminação do Solo e Água$q$, 4, 3, $q$Utilizar bandejas de contenção nas conexões;
Utilizar manta de absorção nas conexões;
Manter manta de absorção disponível e de fácil acesso.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 10, NULL, $q$Montagem, Desmontagem e Utilização de mangotes e tubulações$q$, $q$Estruturas$q$, true, $q$Equipe Cleaning Services$q$, $q$Cortes e lesões nas mãos e dedos$q$, 3, 3, $q$Utilização de luvas durante o manuseios dos materiais.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 11, NULL, $q$Trabalho em espaço confinado$q$, $q$Ambiente Confinado$q$, true, $q$Equipe Cleaning Services$q$, $q$Mau súbito, sufocamento, pânico, Deficiência ou Enriquecimento de Oxigênio e intoxicação.$q$, 5, 4, $q$Somente Permitida a entrada em Espaço Confinado o colaborador treinado e autorizado;
Avaliação atmosférica;
EPI;
Ventilação do ambiente;
ASO Apto.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 12, NULL, $q$Trabalho em espaço confinado$q$, $q$Incêndio / Explosão$q$, true, $q$Equipe Cleaning Services$q$, $q$Lesões Diversas , Perdas Patrimoniais e Morte$q$, 4, 3, $q$Equipamentos Intrinsicamente Seguros, Avaliação Atmosférica, Plano de Emergência / Resgate, Ferramentas Anti Faísca.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 13, NULL, $q$Utilização de Equipamentos / Ferramentas Pneumáticas$q$, $q$Pressão - Ruptura e projeção de partes e peças.$q$, true, $q$Equipe Cleaning Services$q$, $q$Projeção, Batida Contra, Cortes, Lesões Diversas e Morte$q$, 3, 3, $q$Equipamentos Adequados com itens de segurança obrigatórios, Manutenção de Equipamentos, Equipamentos Aferidos / Calibrados, Dispositivos de Segurança e Alívio, Dispositivos de Retenção (Mão Amiga) e EPI$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 14, NULL, $q$Utilização de Equipamentos Elétricos$q$, $q$Choque elétrico$q$, true, $q$Equipe Cleaning Services$q$, $q$Parada Cardiorespiratória, Queimaduras e Morte$q$, 4, 3, $q$Utilizar cabos e conexões conforme NR 10;
Realizar inspeção nos cabos, conexões e equipamentos;
Não utilizar cabos danificados / com fiações expostas.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 15, NULL, $q$Utilização de Equipamentos Elétricos$q$, $q$Incêndio$q$, true, $q$Equipe Cleaning Services$q$, $q$Lesões Diversas , Perdas Patrimoniais e Morte$q$, 4, 3, NULL, 3, 2, $q$Medidas de redução de risco em branco$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 16, NULL, $q$Utilização de equipamentos hidráulicos$q$, $q$Contato com Jato de Água Pressurizada$q$, true, $q$Equipe Cleaning Services$q$, $q$Cortes / Lesões diversas no Corpo, Lesões no Olhos e Face$q$, 3, 3, $q$EPI;
Não projetor o jato d'água em direção a outros colaboradores ou partes do corpo.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 17, NULL, $q$Manuseio de Válvulas e Mangotes$q$, $q$Ruptura e projeção de válvula e mangotes (batida contra)$q$, true, $q$Equipe Cleaning Services$q$, $q$Projeção, Batida Contra, Cortes, Lesões Diversas e Morte$q$, 3, 3, $q$Uso de cabo de segurança e grampo.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 18, NULL, $q$Emissão / Descarte de Resíduos$q$, $q$Geração de Resíduo (Efluente, Comum, Contaminado, etc)$q$, true, $q$Equipe Cleaning Services$q$, $q$Contaminação de Solo e Água$q$, 4, 3, $q$Utilizar bandejas de contenção nas conexões;
Utilizar manta de absorção nas conexões;
Manter manta de absorção disponível e de fácil acesso.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 19, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Produto Químico$q$, true, $q$Equipe Cleaning Services$q$, $q$Intoxicação / Alergias / Dermatites / Queimaduras Químicas$q$, 4, 4, $q$Utilização correta dos EPI's;
Disponibilização das FISPQ's.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 20, NULL, $q$Trabalho em Altura$q$, $q$Queda em Diferença de Nível$q$, true, $q$Equipe Cleaning Services$q$, $q$Fraturas, Torções, Luxações e Morte$q$, 5, 4, $q$Utilização correta dos EPI's;
Utilização dos equipamentos de retenção de quedas;
Permitido o trabalho apenas por colaboradores treinados com Aptidão no ASO.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 21, NULL, $q$Circulação de Pessoas$q$, $q$Queda de Mesmo Nível$q$, true, $q$Equipe Cleaning Services$q$, $q$Cotes, Lesões e Fraturas$q$, 3, 3, $q$Manter o Layout de operações seguro e organizado;
Manter atenção durante deslocamento.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 22, NULL, $q$Contato com oriundos de petróleo$q$, $q$NORM$q$, true, $q$Equipe Cleaning Services$q$, $q$Contaminação$q$, 4, 3, $q$Treinamento em NR 37;
Utilização dos EPI's definidos pelo programa de radioproteção;
Monitoramento através dos dosímetros;
Descontaminação dos materiais e equipamentos;
Sinalização.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 23, NULL, $q$Logística de pessoal$q$, $q$Transporte de colaboradores e Aeronave$q$, true, $q$Equipe Cleaning Services$q$, $q$Colisões, lesões diversas, queda da aeronave e morte$q$, 5, 4, $q$Qualificação de fornecedor de transporte, treinamento de CBSP e THUET$q$, 3, 3, NULL),
($q$PGRO$q$, $q$Logística$q$, 1, NULL, $q$Recebimento e Expedição de Equipamentos$q$, $q$Ruído$q$, true, $q$Operadores e Equipe de Logística$q$, $q$Perda auditiva, fadiga e estresse$q$, 2, 3, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 2, NULL, $q$Movimentação de Cargas$q$, $q$Atropelamento$q$, true, $q$Logística / Outros Pedestres$q$, $q$Lesões diversas, esmagamento e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 3, NULL, $q$Movimentação de Cargas$q$, $q$Abalrroamento$q$, true, $q$Logística / Outros Pedestres$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 4, NULL, $q$Movimentação de Cargas$q$, $q$Tombamento$q$, true, $q$Logística / Outros Pedestres$q$, $q$Lesões diversas, esmagamento, danos ao patrimônio e morte$q$, 5, 3, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 5, NULL, $q$Movimentação de Cargas$q$, $q$Esmagamento$q$, true, $q$Logística / Outros Pedestres$q$, $q$Lesões diversas e morte$q$, 5, 3, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 6, NULL, $q$Movimentação de Cargas$q$, $q$Poluíção - Emissão de Gases$q$, true, $q$Meio Ambiente$q$, $q$Poluição atmosférica$q$, 4, 3, $q$Manutenção preventiva e corretiva dos equipamentos;
Monitoramento da emissão de fumaça preta.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 7, NULL, $q$Exposições a Condições Climáticas$q$, $q$Sol, Chuva e outros$q$, true, $q$Logística$q$, $q$Desidratação, queimaduras, fadiga, resfriados e doenças relacionadas ao clima$q$, 3, 3, $q$Local destinado para repouso, com abrigo;
Hidratação periódica;
Paradas durante a jornada de trabalho;
EPI.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 8, NULL, $q$Sinalização de Equipamentos$q$, $q$Contato com Químicos$q$, true, $q$Logística$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, 3, 3, $q$FISPQ;
EPI;
Local Hipermeável;
Treinamento.$q$, 3, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 9, NULL, $q$Preparação de Equipamentos$q$, $q$Atividade manual - Corte e batida contra$q$, true, $q$Logística$q$, $q$Cortes e lesões diversas nas mãos, dedos e membros superiores$q$, 2, 3, $q$EPI;
Orientação.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 10, NULL, $q$Lixamento$q$, $q$Cortes e Lesões Diversas$q$, true, $q$Logística$q$, $q$Cortes e lesões diversas nas mãos, dedos e membros superiores$q$, 4, 3, $q$EPI;
Treinamento;
Equipamentos adequados e seguros.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 11, NULL, $q$Utilização de Recursos Naturais$q$, $q$Consumo de Água e Emnergia$q$, true, $q$Meio Ambiente$q$, $q$Esgotamento de recursos naturais$q$, 4, 3, $q$Sinalização e treinamento;
Sistema de energia renovável.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 12, NULL, $q$Consumo de Água$q$, $q$Agua Contaminada$q$, true, $q$Logística$q$, $q$Alergias, diarreias, vômitos e outros$q$, 2, 3, $q$Higienização periódica dos bebedourosa;
Qualidade da água.$q$, 2, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 13, NULL, $q$Trabalho em Altura$q$, $q$Queda em Diferença de Nível$q$, true, $q$Logística$q$, $q$Lesões diversas, fraturas, torções, luxações e morte$q$, 5, 3, $q$Treinamento NR 35 e procedimentos;
Escadas com guarda corpo;
Cinto de segurança.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 14, NULL, $q$Circulação$q$, $q$Queda de mesmo Nível$q$, true, $q$Logística$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, 2, 3, $q$Programa 6S;
Organização de área.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 15, NULL, $q$Meio Ambinete$q$, $q$Animais Peçonhentos - Picadas e outros$q$, true, $q$Logística$q$, $q$Problemas de saúde em decorrência a picadas e outros$q$, 4, 3, $q$EPI;
Treinamento, conscientização e sinalização.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 16, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Choque Elétrico$q$, true, $q$Logística$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, 4, 3, $q$Equipamentos com dispositivos de segurança e conforme as NR's;
EPI.$q$, 4, 2, NULL),
($q$PGRO$q$, $q$Logística$q$, 17, NULL, $q$Utilização de Equipamentos Elétricos Energizados$q$, $q$Curto$q$, true, $q$Logística$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, 4, 3, $q$Equipamentos com dispositivos de segurança e conforme as NR's;
Plano de emergência;
Equipe de brigada.
EPI.$q$, 4, 2, NULL)
) AS v(sigla, titulo, numero, departamento, atividade, perigo, habitual, pessoal_exposto, efeito, severidade, probabilidade, medidas, sev_pos, prob_pos, conferir)
JOIN risco_analises a ON a.sigla = v.sigla AND a.titulo = v.titulo
ON CONFLICT (analise_id, numero) DO NOTHING;
