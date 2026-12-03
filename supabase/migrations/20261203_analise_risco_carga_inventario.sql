-- Análise de Risco — carga inicial (3/3): inventário de perigos / fatores de risco
-- Fonte: aba Inventário das planilhas PGR / PGRO (a Assistência Técnica e a Tigre Participações não têm essa aba).
-- Idempotente. Requer 20261203_analise_risco_carga_inicial.sql.

INSERT INTO risco_analise_inventario (analise_id, ordem, perigo, riscos_agravos, causas_fonte, controles_existentes, populacao_exposta, exposicao, monitoramento)
SELECT a.id, v.ordem, v.perigo, v.riscos_agravos, v.causas_fonte, v.controles_existentes, v.populacao_exposta, v.exposicao, v.monitoramento
FROM (VALUES
($q$PGRO$q$, $q$Cleaning Services$q$, 1, $q$Ruído$q$, $q$Perda auditiva, cansasso, extresse e fadiga$q$, $q$Ventiladores, equipamentos de lavagem e planta$q$, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 2, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Curto circuito em equipamentos elétricos, utilização de equipamentos elétricos em áreas classificadas$q$, $q$Sistema padronizado;
Equipamentros adequados e APEX;
Conscientização.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 3, $q$Energia Elétrica$q$, $q$Choque elétrico, parada cardiorespiratória, queimaduras$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme norma;
Treinamento e conscientização.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 4, $q$Queda de Mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores e acesso a escadas$q$, $q$Sinalização;
Escadas com guarda corpo;
Ambiente adequado e sem irregularidades.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 5, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Movimentação de cargas com guindaste ou outro equipamento$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Área designada para circulação de pessoas;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 6, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Movimentação de cargas com guindaste ou outro equipamento$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Área designada para circulação de pessoas;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 7, $q$Transporte de colaboradores$q$, $q$Homem ao mar e queda da aeronave$q$, $q$Tranporte de colaboradores com aeronave$q$, $q$Treinamento de Huet e CBSP.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 8, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água$q$, $q$Treinamento e conscientização;
Sinalização.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 9, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 10, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 11, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 12, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduos diversos$q$, $q$Coletores dedicados aos resíduos;
PGRS;
Treinamento e conscientização.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 13, $q$Ambiente Confinado$q$, $q$Mau subto, exposição a gases e vapores químicos e nocivos, incêndio e explosão$q$, $q$Limpeza de tanques$q$, $q$Treinamento em NR 33;
Abertura da PET;
Monitoramento do ambiente com equipamento de detecção de gases;
Procedimento para autorização de atividade e de atendimento a emergência e resgate.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 14, $q$Transporte de colaboradores$q$, $q$Lesões diversas, danos patrimoniais e morte$q$, $q$Veículo / trânsito$q$, $q$Veículos com equioamentos de segurança;
Condutores habilitados e autorizados;
Empresa de transporte qualificada e licenciada;
Procedimento.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 15, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 16, $q$Postural$q$, $q$Lesões diversas na coluna e outros membros$q$, $q$Utilização de mobiliário e movimentação manual de cargas$q$, $q$Mobiliário adequado as normas;
Realizar movimentação conforme procedimento e NR 11;
Layout definido.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 17, $q$Utilização de computadores$q$, $q$Lesões na vista$q$, $q$Luz - permanência na utilização de computadores$q$, $q$Treinamento e conscientização;
Laudo ergonômico.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 18, $q$Agua pressurizada$q$, $q$Cortes e lesões diversas no corpo$q$, $q$Equipamento de água pressurizado$q$, $q$Treinamento e consietização;
Equipamento com dispositivo de travamento automático;
Equipamento com baixa pressão e grande vazão;
Utilização correta dos EPI's;
Procedimento da atividade.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 19, $q$Oriundos do petróleo$q$, $q$Contaminação e outros agravps a saúde$q$, $q$NORM$q$, $q$Programas;
Treinamentos;
EPI;
Sinalização;
Monitoramento via dosimetro.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 1, $q$Produtos Químicos$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, $q$Produtos utilizados no tratamento do efluente$q$, $q$Área ampla e arejada / ventilada;
Implementação do PPR;
EPI's - Mascara / Luvas / Avental / Óculos;
Lava Olhos com Chuveiro de Emergência;
FISPQ's disponíveis.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 2, $q$Incompatibilidade Química$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, $q$Armazenamento dos produtos$q$, $q$Local dedicado ao armazenamento;
Disponibilidade das FISPQ's;
Equipe qualificada e informada;
Local com contenção e adequado ao armazenamento.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 3, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Equipamentos elétricos$q$, $q$Equipamentos e sistemas conforme NR 10;
Inspeção periódica;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 4, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Manipulação de produtos e resíduos durante o processo$q$, $q$Local hipermeável com canaletas de contenção;
Caixa de separação de resíduos;
Circuito fechado;
ETE.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 5, $q$Queda em Diferença de Nível$q$, $q$Lesões diversas, fraturas, contusões, luxações e morte$q$, $q$Trabalho em altura durante acesso as caixas de tratamento$q$, $q$Escadas;
Procedimentos;
Treinamento;
Cinto de segurança.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 6, $q$Atropelamento / Abalrroamento$q$, $q$Lesões diversas, esmagamentos, perdas materiais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 7, $q$Choque elétrico$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 8, $q$Curto Circuito$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 9, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água$q$, $q$Treinamento e conscientização;
Sistema eletrovoltaico;
Sinalização;
Sistema de reuso de água (circuito fechado).$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 10, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 11, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 12, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 13, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduo do processo de tratamento$q$, $q$Sistema de tratamento de efluente;
Coletores dedicados aos resíduos;
Ilha ecológica;
PGRS;
Treinamento e conscientização.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 14, $q$Animais Peçonhentos$q$, $q$Lesões diversas, picadas e outros$q$, $q$Presença de animais peçonhentos$q$, $q$Informativos e sinalização;
Treinamento e conscientização;
EPI.$q$, $q$ETE$q$, $q$Ocasional$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 15, $q$Transporte de colaboradores$q$, $q$Lesões diversas, danos patrimoniais e morte$q$, $q$Veículo / trânsito$q$, $q$Veículos com equioamentos de segurança;
Condutores habilitados e autorizados;
Empresa de transporte qualificada e licenciada;
Procedimento.$q$, $q$ETE$q$, $q$Ocasional$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 16, $q$Queda de mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores$q$, $q$Sinalização e avisos de segurança;
Programa 5S;
EPI.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 17, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$ETE$q$, 18, $q$Vidraria - Análise de Efluente$q$, $q$Cortes e lesões diversas$q$, $q$Utilização / manipulação de vidraria$q$, $q$EPI$q$, $q$ETE$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 1, $q$Ruído$q$, $q$Perda auditiva, cansasso, extresse e fadiga$q$, $q$Empilhadeira, ferramentas rotativas e outros$q$, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 2, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Curto circuito em equipamentos elétricos$q$, $q$Sistema padronizado;
Equipamentros adequados;
Conscientização.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 3, $q$Energia Elétrica$q$, $q$Choque elétrico, parada cardiorespiratória, queimaduras$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme norma;
Treinamento e conscientização.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 4, $q$Queda de Mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores acesso a escadas$q$, $q$Sinalização;
Escadas com guarda corpo;
Ambiente adequado e sem irregularidades.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 5, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Área designada para circulação de pessoas;
Equipamentos com dispositivos de segurança.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 6, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Área designada para circulação de pessoas;
Equipamentos com dispositivos de segurança.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 7, $q$Abalrroamento$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Área designada para circulação de pessoas;
Equipamentos com dispositivos de segurança.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 8, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água$q$, $q$Treinamento e conscientização;
Sistema eletrovoltaico;
Sinalização.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 9, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 10, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 11, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 12, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduos diversos$q$, $q$Coletores dedicados aos resíduos;
Ilha ecológica;
PGRS;
Treinamento e conscientização.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 13, $q$Animais Peçonhentos$q$, $q$Lesões diversas, picadas e outros$q$, $q$Presença de animais peçonhentos$q$, $q$Informativos e sinalização;
Treinamento e conscientização;
EPI.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Ocasional$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 14, $q$Transporte de colaboradores$q$, $q$Lesões diversas, danos patrimoniais e morte$q$, $q$Veículo / trânsito$q$, $q$Veículos com equioamentos de segurança;
Condutores habilitados e autorizados;
Empresa de transporte qualificada e licenciada;
Procedimento.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 15, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 16, $q$Pilhas, Baterias e Tonners$q$, $q$Contaminação do solo e água$q$, $q$Descarte de Pilhas, Baterias e Tonners$q$, $q$Coletores dedicados aos resíduos;
Ilha ecológica;
PGRS;
Treinamento e conscientização.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 17, $q$Arcondicionado$q$, $q$Danos respiratórios, alergias e outros$q$, $q$Utilização de arcondicionado$q$, $q$Controle e monitoramento do Ar;
Limpeza periódica dos equipamentos de Ar;
PMOC.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 18, $q$Digitação e outras atividades Administrativas$q$, $q$Problemas posturais, LER e DORT$q$, $q$Trabalho repetitivo$q$, $q$Laudo Ergonômico;
Mobiliário conforme;
Pausas periódicas durante a jornada.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 19, $q$Postural$q$, $q$Lesões diversas na coluna e outros membros$q$, $q$Utilização de mobiliário$q$, $q$Mobiliário adequado as normas;
Layout definido.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Administrativo$q$, 20, $q$Utilização de computadores$q$, $q$Lesões na vista$q$, $q$Luz - permanência na utilização de computadores$q$, $q$Treinamento e conscientização;
Laudo ergonômico.$q$, $q$Administrativo e Administrativo Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 1, $q$Ruído$q$, $q$Perda auditiva, cansasso, extresse e fadiga$q$, $q$Empilhadeira; bombas de transbordo e mistura$q$, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 2, $q$Produtos Químicos$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, $q$Manipulação de Produtos Químicos durante os processos de Transbordo, abastecimento, etc$q$, $q$Área ampla e arejada / ventilada;
Implementação do PPR;
EPI's - Mascara / Luvas / Avental / Óculos
FISPQ's disponíveis.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 3, $q$Incompatibilidade Química$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, $q$Armazenamento dos produtos$q$, $q$Local dedicado ao armazenamento;
Disponibilidade das FISPQ's;
Equipe qualificada e informada;
Local com contenção e adequado ao armazenamento.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 4, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Produto químico inflamável$q$, $q$Aterramento;
Sinalização;
Procedimento operacional;
Plano de emergência;
Equipamentos de combate.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 5, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Equipamentos elétricos$q$, $q$Equipamentos APEX; Aterramento ; SPDA;
Plano de emergência;
Equipamentos de combate.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 6, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Manipulação de produtos e resíduos durante o processo de transbordo$q$, $q$Local hipermeável com canaletas de contenção;
Cisterna e dispositivos de contenção.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 7, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Utilização de mangotes$q$, $q$Mangotes com dispositivos de segurança;
Local hipermeável com canaletas de contenção;
Caixa de contenção;$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 8, $q$Queda em Diferença de Nível$q$, $q$Lesões diversas, fraturas, contusões, luxações e morte$q$, $q$Trabalho em altura durante subida e descida de tanques, siotanques e outros$q$, $q$Escadas e passarelas com corrimão e quarda corpo;
Linha de vida;
Pórtico móvel;
Procedimentos;
Treinamento;
Cinto de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 9, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 10, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 11, $q$Abalrroamento$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 12, $q$Choque elétrico$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Equipamentos conforme NR;
Equipamentos APEX (galpão de transbordo);
Treinamento.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 13, $q$Curto Circuito$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e encapado;
Aterramento;
EPI;
Equipamentos APEX (galpão de transbordo);
Treinamento.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 14, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água durante os processos$q$, $q$Treinamento e conscientização;
Sistema eletrovoltaico gerando crédto para RDO;
Sinalização.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 15, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 16, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 17, $q$Pressão$q$, $q$Lesões diversas, cortes e morte$q$, $q$Tanques de mistura durante processo$q$, $q$Treinamento e conscientização;
Equipamentos com itens de segurança;
Equipamentos aferidos e calibrados;
Dispositivos de segurança de retensão e bloqueio.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 18, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 19, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduo dos processos administrativos, limpeza e transbordo$q$, $q$Coletores dedicados aos resíduos;
PGRS;
Treinamento e conscientização.$q$, $q$Meio ambiente$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 20, $q$Queda de mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores$q$, $q$Sinalização e avisos de segurança;
Programa 6S;
EPI.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 21, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 1, $q$Ruído$q$, $q$Perda auditiva, cansasso, extresse e fadiga$q$, $q$Empilhadeira; bombas de transbordo e mistura$q$, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 2, $q$Produtos Químicos$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, $q$Manipulação de Produtos Químicos durante os processos de limpeza, Industrialização, Transbordo, abastecimento, etc$q$, $q$Área ampla e arejada / ventilada;
Implementação do PPR;
EPI's - Mascara / Luvas / Avental / Óculos
FISPQ's disponíveis.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 3, $q$Incompatibilidade Química$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, $q$Armazenamento dos produtos$q$, $q$Local dedicado ao armazenamento;
Disponibilidade das FISPQ's;
Equipe qualificada e informada;
Local com contenção e adequado ao armazenamento.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 4, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Produto químico inflamável$q$, $q$Aterramento;
Sinalização;
Procedimento operacional;
Plano de emergência;
Equipamentos de combate.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 5, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Equipamentos elétricos$q$, $q$Equipamentos APEX; Aterramento ; SPDA;
Plano de emergência;
Equipamentos de combate.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 6, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Manipulação de produtos e resíduos durante o processo de transbordo e mistura$q$, $q$Local hipermeável com canaletas de contenção;
Cisterna e dispositivos de contenção.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 7, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Utilização de mangotes$q$, $q$Mangotes com dispositivos de segurança;
Local hipermeável com canaletas de contenção;
Caixa de contenção;$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 8, $q$Queda em Diferença de Nível$q$, $q$Lesões diversas, fraturas, contusões, luxações e morte$q$, $q$Trabalho em altura durante subida e descida de tanques, siotanques e outros$q$, $q$Escadas e passarelas com corrimão e quarda corpo;
Linha de vida;
Pórtico móvel;
Procedimentos;
Treinamento;
Cinto de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 9, $q$Ambiente Confinado$q$, $q$Mau súbito / Deficiencia ou Enriquecimento de Oxigênio / Presença de Gases Inflamáveis e outros nocivos$q$, $q$Entrada nos tanques para higienização dos reservatórios$q$, $q$Treinamento;
Equipamentos para trabalho em espaço confinado;
PET;
Procedimento;
Plano de resgate.$q$, $q$Empresa Terceirizada$q$, $q$Não Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 10, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 11, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 12, $q$Abalrroamento$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 13, $q$Choque elétrico$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Equipamentos conforme NR;
Equipamentos APEX (galpão de transbordo);
Treinamento.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 14, $q$Curto Circuito$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e encapado;
Aterramento;
EPI;
Equipamentos APEX (galpão de transbordo);
Treinamento.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 15, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água durante os processos$q$, $q$Treinamento e conscientização;
Sistema eletrovoltaico gerando crédto para RDO;
Sinalização.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 16, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 17, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 18, $q$Pressão$q$, $q$Lesões diversas, cortes e morte$q$, $q$Tanques de mistura durante processo$q$, $q$Treinamento e conscientização;
Equipamentos com itens de segurança;
Equipamentos aferidos e calibrados;
Dispositivos de segurança de retensão e bloqueio.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 19, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 20, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduo dos processos administrativos, limpeza, transbordo e mistura$q$, $q$Coletores dedicados aos resíduos;
PGRS;
Treinamento e conscientização.$q$, $q$Meio ambiente$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 21, $q$Pragas e Vetores$q$, $q$Lesões diversas, picadas e outros$q$, $q$Presença de animais peçonhentos$q$, $q$Programa 6S;
Detetização periódica.$q$, $q$Equipe Operacional$q$, $q$Ocasional$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 22, $q$Queda de mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores$q$, $q$Sinalização e avisos de segurança;
Programa 6S;
EPI.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 23, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 1, $q$Ruído$q$, $q$Perda auditiva, cansasso, extresse e fadiga$q$, $q$Empilhadeira e maquina de cortar grama e outros$q$, $q$Implementação do PCA;
Protetor auditivo.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 2, $q$Produtos Químicos$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, $q$Produtos utilizados na limpeza das instalações, tintas e solventes (pintura)$q$, $q$Implementação do PPR;
EPI's - Mascara / Luvas / Avental / Óculos
FISPQ's disponíveis.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 3, $q$Incompatibilidade Química$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, $q$Armazenamento dos produtos de limpeza e pintura$q$, $q$Local dedicado ao armazenamento;
Disponibilidade das FISPQ's;
Equipe qualificada e informada;
Local com contenção e adequado ao armazenamento.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 4, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Produto químico inflamável e curto circuito$q$, $q$Sinalização e treinamento;
EPI's e EPC's;
Plano de emergência;
Equipamentos de combate.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 5, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Equipamentos elétricos$q$, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
EPI's e EPC's
Sinalização dos sistemas elétricos;
Processo de bloqueio e desarme das instalações elétricas durante intervenção;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 6, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Manipulação de produtos e resíduos durante os processos$q$, $q$Local hipermeável com canaletas de contenção;
Disponibilização e utilização de equipamentos de contenção;
Disponibilização das FISPQ's;
Sinalização e treinamento.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 7, $q$Queda em Diferença de Nível$q$, $q$Lesões diversas, fraturas, contusões, luxações e morte$q$, $q$Trabalho em altura durante processo de limpeza das instalações e manutenção elétrica e predial$q$, $q$Escadas e passarelas com corrimão e quarda corpo;
Procedimentos;
Treinamento em NR 35;
Cinto de segurança e outros dispositivos de retenção de queda.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 8, $q$Ambinete Confinado$q$, $q$Mau súbito / Deficiencia ou Enriquecimento de Oxigênio / Presença de Gases Inflamáveis e outros nocivos$q$, $q$Entrada em caixas de passagens e galeria para limpeza e manutenção elétrica e estrutural$q$, $q$Treinamento em NR 33;
Equipamentos para trabalho em espaço confinado (EPI's e EPC's);
Processo de autorização de atividades (PT e PET);
Procedimento para trabalho em espaço confinado;
Plano de resgate.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 9, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Empilhadeira e outros veículos durante circulação nos sites$q$, $q$Procedimento de movimentação;
Sinalização e treinamento;
Local definido para circulação de pessoas.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 10, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira e outros veículos durante circulação nos sites$q$, $q$Procedimento de movimentação;
Sinalização e treinamento;
Local definido para circulação de pessoas.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 11, $q$Abalrroamento$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira e outros veículos durante circulação nos sites$q$, $q$Procedimento de movimentação;
Sinalização e treinamento;
Local definido para circulação de pessoas.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 12, $q$Choque elétrico$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, $q$Utilização de equipamentos elétricos energizados e intervenção$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 13, $q$Curto Circuito$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, $q$Utilização de equipamentos elétricos energizados e intervenção$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 14, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Limpeza das instalações, jardinagem e outros processos de infraestrutura$q$, $q$Treinamento e conscientização;
Sistema eletrovoltaico;
Sinalização.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 15, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos, dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI e EPC;
Treinamento e conscientização;
Laudo ergonômico;
Equipamentos auxiliares para movimentação.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 16, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI e EPC;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 17, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 18, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduo do processo de limpeza e infraestrutura$q$, $q$Coletores dedicados aos resíduos;
Ilha ecológica;
PGRS;
Treinamento e conscientização.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 19, $q$Animais Peçonhentos$q$, $q$Lesões diversas, picadas e outros$q$, $q$Contato com animais peçonhentos durante limpeza e jardinagem$q$, $q$Informativos e sinalização;
Treinamento e conscientização;
EPI.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 20, $q$Transporte de colaboradores$q$, $q$Lesões diversas, danos patrimoniais e morte$q$, $q$Veículo / trânsito$q$, $q$Veículos com equipamentos de segurança;
Condutores habilitados e autorizados;
Empresa de transporte qualificada e licenciada;
Procedimento.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 21, $q$Queda de mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores$q$, $q$Sinalização e avisos de segurança;
Programa 5S;
Local dedicado para circulação de pessoas;
EPI.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 22, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 23, $q$Contato com fontes aquecidas$q$, $q$Queimaduras$q$, $q$Produção de café$q$, $q$Treinamento e conscientização;
EPI;
Utensílios em bom estado de conservação e segurança.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 24, $q$Contatos com utensílios cortantes e perfurantes$q$, $q$Cortes e lesões diversas nas mãos e partes do corpo$q$, $q$Manuseio de talheres e similares, lâmina da máuina de cortar grama$q$, $q$Treinamento e conscientização;
EPI e EPC;
Equipamentos em bom estado de conservação e segurança.$q$, $q$Infraestrutura$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 1, $q$Processos Administrativos$q$, $q$Lesões por esforço repetitivo$q$, $q$Digitação$q$, $q$Laudo ergonômico.
Equipamentos ergonomicamente corretos.
Pausas programadas.
Ginastica Laboral.$q$, $q$Administrativo$q$, $q$Rotineira$q$, $q$Ações Eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 2, $q$Processos Administrativos$q$, $q$Contaminação / Poluição do Meio Ambiente$q$, $q$Impressão de Documentos e Descarte de Materiais$q$, $q$Digitalização de Documentos.
PGRS.
Coletores de Resíduo.
Treinamento.
Descarte com Empresa Adequada.$q$, $q$Meio Ambiente$q$, $q$Rotineira$q$, $q$Ações Eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 3, $q$Processos Administrativos$q$, $q$Esgotamento de Recursos Naturais$q$, $q$Utilização de Energia Elétrica e Água$q$, $q$Treinamento.
Dispositivo automático para acionamento e travamento.
Utilização de Fontes Renováveis de Energia.
Sistema de captação de água.$q$, $q$Meio Ambiente$q$, $q$Rotineira$q$, $q$Ações Eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 4, $q$Processos Administrativos e Manutenção$q$, $q$Choque Elétrico e Incêndio$q$, $q$Utilização de Computadores e Outros Equipamentos Elétricos$q$, $q$Treinamento.
SPDA.
Equipamentos conforme NR 10.
Procedimentos Operacionais.$q$, $q$Administrativo e Manutenção$q$, $q$Rotineira$q$, $q$Ações Eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 5, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Administrativo, Transporte e Manutenção$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 6, $q$Ruído$q$, $q$Perda auditiva, cansasso, extresse e fadiga$q$, $q$Empilhadeira, veículos,
esmerilhadeira, parafusadeira e outros$q$, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, $q$Equipe de Manutenção e Transporte$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 7, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Equipamentos elétricos$q$, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, $q$Equipe de Manutenção$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 8, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Manipulação de produtos durante processo de manutenção e lubrificação$q$, $q$Local hipermeável;
Dispositivos de contenção.$q$, $q$Equipe de Manutenção$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 9, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Empilhadeira e outros veículos$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe de Manutenção e Transporte$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 10, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira, guindaste e outros$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe de Manutenção e Transporte$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 11, $q$Abalrroamento$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira e outros veículos$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe de Manutenção e Transporte$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 12, $q$Choque elétrico$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e encapado;
Aterramento;
EPI;
Treinamento.$q$, $q$Equipe de Manutenção$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 13, $q$Curto Circuito$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, $q$Equipe de Manutenção$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 14, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água$q$, $q$Treinamento e conscientização;
Sistema eletrovoltaico;
Sinalização.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 15, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe de Manutenção$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 16, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe de Manutenção e Transporte$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 17, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 18, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduo do processo de tratamento de equipamentos e eslingas$q$, $q$PGRS;
Coletores dedicados;
Ilha Ecológica;
Descarte com empresa especializada.$q$, $q$Equipe de Manutenção e Transporte$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 19, $q$Queda de mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores$q$, $q$Sinalização e avisos de segurança;
Programa 5S;
EPI.$q$, $q$Administrativo, Transporte e Manutenção$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 20, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Equipe de Manutenção e Transporte$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Onshore$q$, 21, $q$Ferramentas rotativas$q$, $q$Cortes e lesões diversas$q$, $q$Esmerilhadeiras, furadeiras e outras$q$, $q$Equipamentos adequados;
Equipamentos com dispositivos de segurança;
Treinamento e conscientização;
EPI.$q$, $q$Equipe de Manutenção$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 1, $q$Ruído$q$, $q$Perda auditiva, cansasso, extresse e fadiga$q$, $q$Empilhadeira, esmerilhadeira, agulheiro, parafusadeira pneumática e outros$q$, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 2, $q$Produtos Químicos$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, $q$Produtos utilizados na pintura e lubrificação dos equipamentos$q$, $q$Área ampla e arejada / ventilada;
Implementação do PPR;
EPI's - Mascara / Luvas / Avental / Óculos;
Chuveiro de emergência e Lava Olhos;
FISPQ's disponíveis.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 3, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Produto químico inflamável$q$, $q$Aterramento;
Sinalização;
Procedimento operacional;
Plano de emergência;
Equipamentos de combate.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 4, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Maçarico e solda$q$, $q$Aterramento;
Sinalização;
Equipamento de retenção de chama;
Antepara de proteção;
Procedimento operacional;
Plano de emergência;
Equipamentos de combate.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 5, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Gases do processo de solda e maçarico$q$, $q$Sinalização;
Cilindros com dispositivos de segurança;
Equipoamentos adequados para transporte de cilindros;
Local adequado para armazenamento dos cilindros.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 6, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Equipamentos elétricos$q$, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 7, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Manipulação de produtos durante processo de pintura e lubrificação$q$, $q$Local hipermeável;
Dispositivos de contenção.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 8, $q$Queda em Diferença de Nível$q$, $q$Lesões diversas, fraturas, contusões, luxações e morte$q$, $q$Trabalho em altura durante manutenção de equipamentos, montagemn e desmontagem de eslingas$q$, $q$Escadas e passarelas com corrimão e quarda corpo;
Procedimentos;
Treinamento;
EPI (Cinto de Segurança);
Cinto de segurança.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 9, $q$Ambinete Confinado$q$, $q$Mau súbito / Deficiencia ou Enriquecimento de Oxigênio / Presença de Gases Inflamáveis e outros nocivos$q$, $q$Entrada nos tanques manutenção$q$, $q$Treinamento;
Equipamentos para trabalho em espaço confinado;
PET;
Procedimento;
Plano de resgate.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 10, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 11, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 12, $q$Abalrroamento$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 13, $q$Choque elétrico$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e encapado;
Aterramento;
EPI;
Treinamento.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 14, $q$Curto Circuito$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 15, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água$q$, $q$Treinamento e conscientização;
Sistema eletrovoltaico;
Sinalização.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 16, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 17, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 18, $q$Pressão$q$, $q$Lesões diversas, cortes e morte$q$, $q$Utilização de equipamentos pneumático$q$, $q$Treinamento e conscientização;
Equipamentos com itens de segurança;
Equipamentos aferidos e calibrados;
Dispositivos de segurança de retensão.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 19, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 20, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduo do processo de tratamento de equipamentos e eslingas$q$, $q$PGRS;
Coletores dedicados;
Ilha Ecológica;
Descarte com empresa especializada.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 21, $q$Animais Peçonhentos$q$, $q$Lesões diversas, picadas e outros$q$, $q$Presença de animais peçonhentos$q$, $q$Informativos e sinalização;
Treinamento e conscientização;
EPI.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Ocasional$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 22, $q$Transporte de colaboradores$q$, $q$Lesões diversas, danos patrimoniais e morte$q$, $q$Veículo / trânsito$q$, $q$Veículos com equioamentos de segurança;
Condutores habilitados e autorizados;
Procedimento.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Ocasional$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 23, $q$Queda de mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores$q$, $q$Sinalização e avisos de segurança;
Programa 5S;
EPI.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 24, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 25, $q$Ferramentas rotativas$q$, $q$Cortes e lesões diversas$q$, $q$Esmerilhadeiras, furadeiras e outras$q$, $q$Equipamentos adequados;
Equipamentos com dispositivos de segurança;
Treinamento e conscientização;
EPI.$q$, $q$Equipe de Manutenção e Eslingas$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 26, $q$Gases e vapores tóxicos$q$, $q$Intoxicação / Alergias / Problemas respiratórios e pulmonares$q$, $q$Gases do processo de soldagem e trabalho com maçarico$q$, $q$EPI;
Proteção respiratória;
Local amplo e ventilado.$q$, $q$Equipe de Manutenção$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 27, $q$Radiação$q$, $q$Queimaduras e outras anomalias proveniente da radiação$q$, $q$Solda$q$, $q$EPI dedicado;
Treinamento e conscientização.$q$, $q$Equipe de Manutenção$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 1, $q$Ruído$q$, $q$Perda auditiva, cansaço, estresse e fadiga$q$, $q$Funcionamento do gerador de vapor;Empilhadeira; bombas de transbordo e mistura$q$, $q$Avaliação de exposição ocupacional; Manutenção preventiva; Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 2, $q$Temperatura Elevada$q$, $q$Queimaduras térmicas, lesões na pele e tecidos.$q$, $q$Contato com água aquecida, vapor, mangueiras, conexões e superfícies aquecidas do gerador.$q$, $q$Isolamento de superfícies quentes; sinalização de risco térmico; luvas de proteção térmica compatíveis; vestimenta de proteção; treinamento operacional.$q$, $q$Equipe Operacional e Manutenção$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 3, $q$Pressão / Sistema pressurizado$q$, $q$Queimaduras térmicas, lesões na pele e tecidos.$q$, NULL, NULL, NULL, NULL, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 4, $q$Produtos Químicos$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, $q$Manipulação de Produtos Químicos durante os processos de Transbordo, abastecimento, etc$q$, $q$Área ampla e arejada / ventilada;
Implementação do PPR;
EPI's - Mascara / Luvas / Avental / Óculos
FISPQ's disponíveis.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 5, $q$Incompatibilidade Química$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, $q$Armazenamento dos produtos$q$, $q$Local dedicado ao armazenamento;
Disponibilidade das FISPQ's;
Equipe qualificada e informada;
Local com contenção e adequado ao armazenamento.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 6, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Produto químico inflamável$q$, $q$Aterramento;
Sinalização;
Procedimento operacional;
Plano de emergência;
Equipamentos de combate.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 7, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Equipamentos elétricos$q$, $q$Equipamentos APEX; Aterramento ; SPDA;
Plano de emergência;
Equipamentos de combate.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 8, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Manipulação de produtos e resíduos durante o processo de transbordo$q$, $q$Local hipermeável com canaletas de contenção;
Cisterna e dispositivos de contenção.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 9, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Utilização de mangotes$q$, $q$Mangotes com dispositivos de segurança;
Local hipermeável com canaletas de contenção;
Caixa de contenção;$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 10, $q$Queda em Diferença de Nível$q$, $q$Lesões diversas, fraturas, contusões, luxações e morte$q$, $q$Trabalho em altura durante subida e descida de tanques, siotanques e outros$q$, $q$Escadas e passarelas com corrimão e quarda corpo;
Linha de vida;
Pórtico móvel;
Procedimentos;
Treinamento;
Cinto de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 11, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 12, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 13, $q$Abalrroamento$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 14, $q$Choque elétrico$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Equipamentos conforme NR;
Equipamentos APEX (galpão de transbordo);
Treinamento.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 15, $q$Curto Circuito$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e encapado;
Aterramento;
EPI;
Equipamentos APEX (galpão de transbordo);
Treinamento.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 16, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água durante os processos$q$, $q$Treinamento e conscientização;
Sistema eletrovoltaico gerando crédto para RDO;
Sinalização.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 17, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 18, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 19, $q$Pressão$q$, $q$Lesões diversas, cortes e morte$q$, $q$Tanques de mistura durante processo$q$, $q$Treinamento e conscientização;
Equipamentos com itens de segurança;
Equipamentos aferidos e calibrados;
Dispositivos de segurança de retensão e bloqueio.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 20, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 21, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduo dos processos administrativos, limpeza e transbordo$q$, $q$Coletores dedicados aos resíduos;
PGRS;
Treinamento e conscientização.$q$, $q$Meio ambiente$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 22, $q$Queda de mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores$q$, $q$Sinalização e avisos de segurança;
Programa 6S;
EPI.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 23, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Equipe Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 1, $q$Ruído$q$, $q$Perda auditiva, cansasso, extresse e fadiga$q$, $q$Empilhadeira e processos$q$, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, $q$Equipe de Almoxarifado e Operadores$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 2, $q$Produtos Químicos$q$, $q$Derramamento / Intoxicação / Alergias$q$, $q$Produtos Químicos em Estoque$q$, $q$Área ampla e arejada / ventilada;
Implementação do PPR;
Local adequado e hipermeável para armazenamento;
EPI's - Mascara;
FISPQ's disponíveis.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 3, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Produtos Inflamáveis$q$, $q$Sinalização e Treinamento;
Controle de Atividades Simultâneas;
Plano de Emergência;
Local adequado para o armazenamento dos produtos.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 4, $q$Queda em Diferença de Nível$q$, $q$Lesões diversas, fraturas, contusões, luxações e morte$q$, $q$Trabalho em altura durante a organização dos materiais$q$, $q$Procedimentos;
Escadas com guarda corpo;
Treinamento (NR 35);
Trabalho a partir de 2,00m somente por profissional treinado e com APTIDÃO no ASO;
Cinto de segurança.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 5, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 6, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 7, $q$Abalrroamento$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 8, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água$q$, $q$Treinamento e conscientização;
Sistema eletrovoltaico;
Sinalização.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 9, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 10, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 11, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 12, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduo do Almoxarifado$q$, $q$Coletores dedicados aos resíduos;
Ilha ecológica;
PGRS;
Treinamento e conscientização.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 13, $q$Animais Peçonhentos$q$, $q$Lesões diversas, picadas e outros$q$, $q$Presença de animais peçonhentos$q$, $q$Informativos e sinalização;
Treinamento e conscientização;
EPI.$q$, $q$Almoxarifado$q$, $q$Ocasional$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 14, $q$Transporte de colaboradores$q$, $q$Lesões diversas, danos patrimoniais e morte$q$, $q$Veículo / trânsito$q$, $q$Veículos com equioamentos de segurança;
Condutores habilitados e autorizados;
Empresa de transporte qualificada e licenciada;
Procedimento.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 15, $q$Queda de mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores$q$, $q$Sinalização e avisos de segurança;
Programa 5S;
EPI.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 16, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 17, $q$Pilhas, Baterias e Tonners$q$, $q$Contaminação do solo e água$q$, $q$Descarte de Pilhas, Baterias e Tonners$q$, $q$Coletores dedicados aos resíduos;
Ilha ecológica;
PGRS;
Treinamento e conscientização.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 18, $q$Arcondicionado$q$, $q$Danos respiratórios, alergias e outros$q$, $q$Utilização de arcondicionado$q$, $q$Controle e monitoramento do Ar;
Limpeza periódica dos equipamentos de Ar;
PMOC.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 19, $q$Digitação e outras atividades Administrativas$q$, $q$Problemas posturais, LER e DORT$q$, $q$Trabalho repetitivo$q$, $q$Laudo Ergonômico;
Mobiliário conforme;
Pausas periódicas durante a jornada.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 20, $q$Postural$q$, $q$Lesões diversas na coluna e outros membros$q$, $q$Utilização de mobiliário$q$, $q$Mobiliário adequado as normas;
Layout definido.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 21, $q$Utilização de computadores$q$, $q$Lesões na vista$q$, $q$Luz - permanência na utilização de computadores$q$, $q$Treinamento e conscientização;
Laudo ergonômico.$q$, $q$Almoxarifado$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 1, $q$Ruído$q$, $q$Perda auditiva, cansasso, extresse e fadiga$q$, $q$Empilhadeira, Maquinas de Limpeza, teste de estanqueidade e outras ferramentas$q$, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 2, $q$Produtos Químicos$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, $q$Produtos utilizados na limpeza dos tanques, testes e sinalização$q$, $q$Área ampla e arejada / ventilada;
Implementação do PPR;
EPI's - Mascara / Luvas / Avental / Óculos
FISPQ's disponíveis.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 3, $q$Incompatibilidade Química$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, $q$Armazenamento dos produtos$q$, $q$Local dedicado ao armazenamento;
Disponibilidade das FISPQ's;
Equipe qualificada e informada;
Local com contenção e adequado ao armazenamento.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 4, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Produto químico inflamável$q$, $q$Aterramento;
Sinalização;
Procedimento operacional;
Plano de emergência;
Equipamentos de combate.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 5, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Equipamentos elétricos$q$, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 6, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Manipulação de produtos e resíduos durante os processos$q$, $q$Local hipermeável com canaletas de contenção;
Caixa de separação de resíduos;
Circuito fechado;
ETE.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 7, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Utilização de mangotes$q$, $q$Mangotes com dispositivos de segurança;
Local hipermeável com canaletas de contenção;
Caixa de separação de resíduos;
Circuito fechado;
ETE.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 8, $q$Queda em Diferença de Nível$q$, $q$Lesões diversas, fraturas, contusões, luxações e morte$q$, $q$Trabalho em altura durante processo de limpeza e teste dos equipamentos$q$, $q$Escadas e passarelas com corrimão e quarda corpo;
Linha de vida;
Procedimentos;
Treinamento;
Cinto de segurança.$q$, $q$Descontaminação e Teste de Estanqueidade$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 9, $q$Ambiente Confinado$q$, $q$Mau súbito / Deficiencia ou Enriquecimento de Oxigênio / Presença de Gases Inflamáveis e outros nocivos$q$, $q$Entrada nos tanques para limpeza e Testes$q$, $q$Treinamento;
Equipamentos para trabalho em espaço confinado;
PET;
Procedimento;
Plano de resgate.$q$, $q$Descontaminação e Teste de Estanqueidade$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 10, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 11, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 12, $q$Abalrroamento$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 13, $q$Choque elétrico$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 14, $q$Curto Circuito$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 15, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água$q$, $q$Treinamento e conscientização;
Sistema eletrovoltaico;
Sinalização;
Sistema de reuso de água (circuito fechado).$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 16, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 17, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 18, $q$Pressão$q$, $q$Lesões diversas, cortes e morte$q$, $q$Utilização de equipamentos de limpeza pressurizados e testes de pressão$q$, $q$Treinamento e conscientização;
Equipamentos com itens de segurança;
Equipamentos aferidos e calibrados;
Dispositivos de segurança de retensão.$q$, $q$Descontaminação e Teste de Estanqueidade$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 19, $q$Jato de Água Pressurizado$q$, $q$Lesões diversas$q$, $q$Utilização deHidrolavadoras e bicos de lavagem$q$, $q$Procedimento;
Treinamento e conscientização;
Equipamentos com dispositivos de desarme automático;
EPI.$q$, $q$Equipe de descontaminação$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 20, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 21, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduo dos processos$q$, $q$Sistema de tratamento de efluente;
Coletores dedicados aos resíduos;
Ilha ecológica;
PGRS;
Treinamento e conscientização.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 22, $q$Animais Peçonhentos$q$, $q$Lesões diversas, picadas e outros$q$, $q$Presença de animais peçonhentos$q$, $q$Informativos e sinalização;
Treinamento e conscientização;
EPI.$q$, $q$Operacional$q$, $q$Ocasional$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 23, $q$Transporte de colaboradores$q$, $q$Lesões diversas, danos patrimoniais e morte$q$, $q$Veículo / trânsito$q$, $q$Veículos com equioamentos de segurança;
Condutores habilitados e autorizados;
Empresa de transporte qualificada e licenciada;
Procedimento.$q$, $q$Operacional$q$, $q$Ocasional$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 24, $q$Queda de mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores$q$, $q$Sinalização e avisos de segurança;
Programa 5S;
EPI.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Operacional$q$, 25, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Operacional$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 1, $q$Ruído$q$, $q$Perda auditiva, cansasso, extresse e fadiga$q$, $q$Ventiladores, equipamentos de lavagem e planta$q$, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 2, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Curto circuito em equipamentos elétricos, utilização de equipamentos elétricos em áreas classificadas$q$, $q$Sistema padronizado;
Equipamentros adequados e APEX;
Conscientização.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 3, $q$Energia Elétrica$q$, $q$Choque elétrico, parada cardiorespiratória, queimaduras$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme norma;
Treinamento e conscientização.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 4, $q$Queda de Mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores e acesso a escadas$q$, $q$Sinalização;
Escadas com guarda corpo;
Ambiente adequado e sem irregularidades.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 5, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Movimentação de cargas com guindaste ou outro equipamento$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Área designada para circulação de pessoas;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 6, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Movimentação de cargas com guindaste ou outro equipamento$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Área designada para circulação de pessoas;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 7, $q$Transporte de colaboradores$q$, $q$Homem ao mar e queda da aeronave$q$, $q$Tranporte de colaboradores com aeronave$q$, $q$Treinamento de Huet e CBSP.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 8, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água$q$, $q$Treinamento e conscientização;
Sinalização.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 9, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 10, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 11, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 12, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduos diversos$q$, $q$Coletores dedicados aos resíduos;
PGRS;
Treinamento e conscientização.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 13, $q$Ambiente Confinado$q$, $q$Mau subto, exposição a gases e vapores químicos e nocivos, incêndio e explosão$q$, $q$Limpeza de tanques$q$, $q$Treinamento em NR 33;
Abertura da PET;
Monitoramento do ambiente com equipamento de detecção de gases;
Procedimento para autorização de atividade e de atendimento a emergência e resgate.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 14, $q$Transporte de colaboradores$q$, $q$Lesões diversas, danos patrimoniais e morte$q$, $q$Veículo / trânsito$q$, $q$Veículos com equioamentos de segurança;
Condutores habilitados e autorizados;
Empresa de transporte qualificada e licenciada;
Procedimento.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 15, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 16, $q$Postural$q$, $q$Lesões diversas na coluna e outros membros$q$, $q$Utilização de mobiliário e movimentação manual de cargas$q$, $q$Mobiliário adequado as normas;
Realizar movimentação conforme procedimento e NR 11;
Layout definido.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 17, $q$Utilização de computadores$q$, $q$Lesões na vista$q$, $q$Luz - permanência na utilização de computadores$q$, $q$Treinamento e conscientização;
Laudo ergonômico.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 18, $q$Agua pressurizada$q$, $q$Cortes e lesões diversas no corpo$q$, $q$Equipamento de água pressurizado$q$, $q$Treinamento e consietização;
Equipamento com dispositivo de travamento automático;
Equipamento com baixa pressão e grande vazão;
Utilização correta dos EPI's;
Procedimento da atividade.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 19, $q$Oriundos do petróleo$q$, $q$Contaminação e outros agravps a saúde$q$, $q$NORM$q$, $q$Programas;
Treinamentos;
EPI;
Sinalização;
Monitoramento via dosimetro.$q$, $q$Equipe Cleaning Services$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 1, $q$Ruído$q$, $q$Perda auditiva, cansasso, extresse e fadiga$q$, $q$Empilhadeira e Lixadeiras$q$, $q$Implementação do PCA;
Protetor auditivo;
Plano de manutenção dos equipamentos.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 2, $q$Produtos Químicos$q$, $q$Intoxicação / Alergias / Dermatites/ Queimaduras Químicas$q$, $q$Tintas e soloventes utilizados no processo de sinalização$q$, $q$Área ampla e arejada / ventilada;
Implementação do PPR;
EPI's - Mascara / Luvas / Avental / Óculos
FISPQ's disponíveis.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 3, $q$Incompatibilidade Química$q$, $q$Reações diversas oriundas da incompatibilidade, como incêndios e eliminação de gases tóxicos$q$, $q$Armazenamento dos produtos$q$, $q$Local dedicado ao armazenamento;
Disponibilidade das FISPQ's;
Equipe qualificada e informada;
Local com contenção e adequado ao armazenamento.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 4, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Produto químico inflamável$q$, $q$Sinalização;
Procedimento operacional;
Plano de emergência;
Equipamentos de combate.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 5, $q$Incêndio$q$, $q$Lesões diversas, queimaduras, perdas patrimoniais e morte$q$, $q$Equipamentos elétricos$q$, $q$Equipamentos e sistemas conforme NR 10;
Profissional habilitado para inspeções e intervenções periódicas;
SPDA;
Sinalização dos sistemas elétricos;
Dispositivos de desarme para prevenção de acidentes como: superaquecimento.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 6, $q$Vazamento / Derramamento$q$, $q$Contaminação do solo e água$q$, $q$Manipulação de produtos e resíduos durante o processo$q$, $q$Local hipermeável;
Kit de emergência;
Ilha Ecológica.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 7, $q$Queda em Diferença de Nível$q$, $q$Lesões diversas, fraturas, contusões, luxações e morte$q$, $q$Trabalho em altura durante processo de limpeza$q$, $q$Escadas e passarelas com corrimão e quarda corpo;
Procedimentos;
Treinamento;
Cinto de segurança.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 8, $q$Atropelamento$q$, $q$Lesões diversas, esmagamentos e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 9, $q$Tombamento de Cargas$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 10, $q$Abalrroamento$q$, $q$Lesões diversas, esmagamentos, danos patrimoniais e morte$q$, $q$Empilhadeira$q$, $q$Procedimento de movimentação;
Profissionais habilitados e treinados;
Equipamentos com dispositivos de segurança.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 11, $q$Choque elétrico$q$, $q$Parada cardiorespiratória, queimaduras e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 12, $q$Curto Circuito$q$, $q$Incêndio - lesões diversas, perdas patrimoniais e morte$q$, $q$Utilização de equipamentos elétricos energizados$q$, $q$Equipamentos conforme NR 10;
Equipamentos com dispositivos de segurança;
Cabeamento isolado e emcapado;
Aterramento;
EPI;
Treinamento.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 13, $q$Consumo de Recursos Naturais$q$, $q$Esgotamento de recursos naturais$q$, $q$Utilização de equipamentos elétricos e água$q$, $q$Treinamento e conscientização;
Sistema eletrovoltaico;
Sinalização;
Sistema de reuso de água (circuito fechado).$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 14, $q$Movimentação Manual de Cargas$q$, $q$Lesões diversas nas mãos dedos e coluna$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Ponte Rolante;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 15, $q$Queda de Materiais e Ferramentas$q$, $q$Lesões diversas nas mãos e dedos$q$, $q$Transporte de materiais e equipamentos$q$, $q$Procedimento de movimentação;
EPI;
Treinamento e conscientização;
Equipamentos auxiliares para movimentação.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 16, $q$Ingestão de Água Contaminada$q$, $q$Contaminação, diarreia, nauses e vômitos$q$, $q$Utilização de bebedouro$q$, $q$Limpeza periódica dos reservatórios;
Inspeção periódica;
Monitoramento da qualidade da água;
Armazenamento da água em local adequado.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 17, $q$Resíduo$q$, $q$Contaminação do solo e água$q$, $q$Descarte de resíduo do processo de limpeza$q$, $q$Sistema de tratamento de efluente;
Coletores dedicados aos resíduos;
Ilha ecológica;
PGRS;
Treinamento e conscientização.$q$, $q$Meio ambinete$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 18, $q$Animais Peçonhentos$q$, $q$Lesões diversas, picadas e outros$q$, $q$Presença de animais peçonhentos$q$, $q$Informativos e sinalização;
Treinamento e conscientização;
EPI.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 19, $q$Transporte de colaboradores$q$, $q$Lesões diversas, danos patrimoniais e morte$q$, $q$Veículo / trânsito$q$, $q$Veículos com equioamentos de segurança;
Condutores habilitados e autorizados;
Empresa de transporte qualificada e licenciada;
Procedimento.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 20, $q$Queda de mesmo Nível$q$, $q$Lesões diversas, fraturas, contusões e luxações$q$, $q$Circulação de colaboradores$q$, $q$Sinalização e avisos de segurança;
Programa 5S;
EPI.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$),
($q$PGRO$q$, $q$Logística$q$, 21, $q$Golpes, choques e Batida Contra$q$, $q$Lesões diversas nas mãos, dedos, escoriações e fraturas$q$, $q$Utilização de ferramentas manuais$q$, $q$Treinamento e conscientização;
EPI;
Ferramentas em condições segura de uso.$q$, $q$Equipe de Logística$q$, $q$Rotineira$q$, $q$Ações eficazes$q$)
) AS v(sigla, titulo, ordem, perigo, riscos_agravos, causas_fonte, controles_existentes, populacao_exposta, exposicao, monitoramento)
JOIN risco_analises a ON a.sigla = v.sigla AND a.titulo = v.titulo
ON CONFLICT (analise_id, ordem) DO NOTHING;
