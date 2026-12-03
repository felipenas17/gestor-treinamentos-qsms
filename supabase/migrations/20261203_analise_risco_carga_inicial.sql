-- Análise de Risco — carga inicial (1/3): documentos, revisões, atribuições e atividades
-- Fonte: 15 planilhas PGR / PGRO enviadas pelo QSMS (3/12/2026). Projeto portal-qsms (dayvjhlaigacrtjnpguv).
-- Idempotente (ON CONFLICT DO NOTHING). Requer 20261203_analise_risco.sql.

INSERT INTO risco_analises (sigla, titulo, categoria, local_analise, site, contexto, responsaveis, aprovador, arquivo_nome) VALUES
($q$PGRO$q$, $q$Cleaning Services$q$, $q$SST$q$, $q$Processo Cleaning Services$q$, $q$Cleaning Services$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes ao processo de Cleaning Services realizado pela Tiger Rentank, nas bases dos clientes / em unidades on e offshore, sejam eles de natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, continuidade e segurança das atividades realizadas no site.

As operações de Cleaning, limpeza de tanques de embarcações / unidades marítimas, serão desenvolvidas por colaboradores Tiger Rentank em embarcações atracadas, no fundeio e ou em offshore.$q$, $q$Diogo Sermoud, Jessica Carmo,
Ralph Rocha, Luiz Fernando, Rafael Firmo, Filipe Rocha, Bruno Isis e José Maicon$q$, $q$QSMS Tiger Rentank$q$, $q$PGRO - Cleaning Services - Rv 02.xlsx$q$),
($q$PGRO$q$, $q$ETE$q$, $q$SST$q$, $q$Tiger Rentank Base de Macaé$q$, $q$Macaé$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes ao processo de Tratamento de Efluentes realizados na Tiger Rentank, base de Macaé, sejam eles de natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade da atividade, assim como o atendimento a satisfação do Cliente.
As atividade desempenhadas consistem em:
- Recebimento de efluente industrial;
- Tratamento de efluentes;
- Disponibilização de água tratada para o processo de descontaminação.$q$, $q$Diogo Sermoud;
Jessica Carmo;
Ítalo Infante;
Kleber Borges.$q$, $q$Diogo Sermoud — Supervisor de QSMS$q$, $q$PGRO - ETE - Rv 02.xlsx$q$),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, $q$Processos$q$, $q$Tigre Participações e Coligadas$q$, $q$Tigre Participações e Coligadas$q$, $q$Este documento tem o objetivo de realizar o levantamento e avaliação de todos os processos realizados nas unidades da Tigre Participações e Coligadas, a fim de identificar os riscos para o negócio e que possa causar impacto a organização e sua imagem.

As atividade base de estudo desta ferramenta estão exemplificadas abaixo:
- Processos administrativos.
- Comercial
- Contábil / fiscal.
- RH.
- QSMS.
- Operacional.
- Processos Químicos.
- Cleaning Services.
- Onshore.$q$, $q$Mauro Cassaniga
Filipe Oliveira
Diogo sermoud
Ricardo Barros
Claudio Dias
Ralph Rocha
Marcos Prado
Larisse Nascimento$q$, $q$Laurissio Bassi — Gestor de Negócios$q$, $q$PGRO - Tigre Participações e Coligadas.xlsx$q$),
($q$PGR$q$, $q$Administrativo$q$, $q$SST$q$, $q$Tiger Rentank Base de Macaé$q$, $q$Holding e Coligadas$q$, $q$Este documento tem o objetivo de realizar o levantamento e avaliação de todos os riscos inerentes ao processo administrativos e administrativo operacional sob ambito da natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade da atividade, assim como o atendimento às necessidades e suprimento da Organização.
As atividade desempenhadas pelas equipes administrativas:
- Processos administrativos.
- Contábil / fiscal.
- RH.
- Comercial.
- QSMS.
- Logística.
- Assistência Técnica.
- Compras / Suprimentos.
- ADM Operacional.$q$, $q$Diogo Sermoud, Nicolas Alfaiate, Ricardo Barros, Filipe Oliveira, Mauro Cassaniga, Larisse Nascimento, Luana Fidelis, Leticia Teixeira, Daniella Silva, Amauri Correa, Michele Santana, Luciene Moraes, Juliana de Jesus, Bruno Isis, Rodrigo Cardoso, Ralph Rocha, Claudio Dias, Wellington Carvalho, Abner França, José Ernande, Elenilson Gonçalves, Eliton Lemos, Larissa Ferreira, Yago Mascarenhas, Sarah Henrique, Valquiria Dutra, Fernanda Reis, Uoshington Alexandre, Wanderson Daudt e Italo Infante$q$, $q$Diogo Sermoud — Supervisor de QSMS$q$, $q$PGR - Administrativo - Rv 03.xlsx$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, $q$SST$q$, $q$Tiger Rentank Base de Macaé$q$, $q$Macaé$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes as atividades de transbordo de produtos químicos diversos, na unidade da Tiger Rentank de Macaé, sob a perspectiva da natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade dos processos, assim como o atendimento às necessidades e satisfação do Cliente.
As atividade desempenhadas pela equipe consistem em:
- Controles administrativos e operacionais;
- Recebimento de materiais;
- Recebimento de produtos químicos diversos;
- Recebimento de produtos inflamáveis;
- Transbordo de produtos químicos;
- Expedição de equipamentos;
- Etiquetagem de embalagens;
- Controle de estoque de matéria prima.$q$, $q$Diogo Sermoud;
Jessica Carmo;
Claudio Dias;
Abner França;
Ítalo Infante
Fabiano Martins.$q$, $q$Diogo Sermoud — Supervisor de QSMS$q$, $q$PGRO - Transbordo Macaé - Rv 2023.xlsx$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, $q$SST$q$, $q$Tiger Rentank Base de Rio das Ostras$q$, $q$Rio das Ostras$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes as atividades realizadas na unidade da Tiger Rentank de Rio das Ostras, sob a perspectiva d natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade dos processos, assim como o atendimento às necessidades e satisfação do Cliente.
As atividade desempenhadas pela equipe consistem em:
- Controles administrativos e operacionais;
- Recebimento de materiais;
- Recebimento de produtos químicos diversos;
- Recebimento de produtos inflamáveis;
- Transbordo de produtos químicos;
- Mistura, simples, de produtos químicos;
- Expedição de equipamentos;
- Controle de estoque de matéria prima.$q$, $q$Diogo Sermoud, Valquiria Dutra, Renam Cruz, Uoshington Alexandre, Léo Jaime, Anderson Soares, Felipe Silva, Rodrigo Guerreiro e Jessica Carmo.$q$, $q$Diogo Sermoud — Supervisor de QSMS$q$, $q$PGRO - Rio das Ostras - Rv 02.xlsx$q$),
($q$PGR$q$, $q$Infraestrutura$q$, $q$SST$q$, $q$Tiger Rentank Base de Macaé$q$, $q$Unidades Tiger Rentank$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes ao processo de infraestrutura da unidades da Tiger Rentank, sejam eles de natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade da atividade, assim como o atendimento a satisfação do Cliente.
As atividade desempenhadas pela equipe consistem em:
- Serviços gerais;
- Construção;
- Jardinagem;
- Manutenção / reparo elétrico;
- Manutenção predial geral.$q$, $q$Diogo Sermoud;
Jessica Carmo;
Ítalo Infante;
Luiz Felipe;
Luiz Henrique Figueiredo.$q$, $q$Diogo Sermoud — Supervisor de QSMS$q$, $q$PGR - Infraestrutura - Rv 02.xlsx$q$),
($q$PGRO$q$, $q$Onshore$q$, $q$SST$q$, $q$Tiger Rentank Onshore$q$, $q$ONSHORE$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes ao processo de locação, mobilização, desmobilização e manutenção de equipamentos realizados pela Tiger Rentank ONSHORE, sejam eles de natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade da atividade, assim como o atendimento a satisfação do Cliente.
As atividade desempenhadas pela equipe consistem em:
- Locação - Atividade Administrativa.
- Mobilização e Desmobilização de Equipamentos.
- Manutenção de Equipámentos.$q$, $q$Diogo Sermoud.
Marcos Prado;
Jessica Carmo;
Luiz Gabriel.$q$, $q$Diogo Sermoud — Supervisor de QSMS$q$, $q$PGRO - Onshore - Rv 02.xlsx$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, $q$SST$q$, $q$Tiger Rentank Base de Macaé$q$, $q$Macaé$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes ao processo de Manutenção de Equipamentos e Eslingas realizados pela equipe do fornecedor Brascabo na base Tiger Rentank de Macaé, sejam eles de natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade da atividade, assim como o atendimento a satisfação do Cliente.
As atividade desempenhadas pela equipe consistem em:
- Manutenção de tanques, ccu's e eslingas.$q$, $q$Diogo Sermoud;
Jessica Carmo;
Claudio Dias;
Maiara Borba;
Luciano Martins;
Hamilton José;
Yasmin Mendonça;
Jhony Firmino$q$, $q$Diogo Sermoud — Supervisor de QSMS$q$, $q$PGRO - Manutenção - Eslingas - Brascabo - Rv 03.xlsx$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, $q$SST$q$, $q$Tiger Rentank Base de Macaé$q$, $q$Macaé$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes a ambientação e implantação do gerador de vapor que complementará atividades de transbordo de produtos químicos diversos, na unidade da Tiger Rentank de Macaé, sob a perspectiva da natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade dos processos, assim como o atendimento às necessidades e satisfação do Cliente.
As atividade desempenhadas pela equipe consistem em:
- Inspeção visual do gerador de vapor, acessórios, mangueiras, cabos elétricos, conexões e dispositivos de segurança;
- Posicionamento do equipamento em local apropriado, garantindo condições seguras de utilização;
- Conexão do equipamento à alimentação elétrica, observando tensão, aterramento e condições de instalações elétricas;
- Acionamento do gerador de vapor e aguardo do tempo necessário para aquecimento e estabilização das condições operacionais;
- Acompanhamento contínuo da operação, verificando possíveis vazamentos, obstruções, superaquecimento e condições anormais do equipamento;
- Desligamento do equipamento, despressurização conforme orientação do fabricante e desconexão dos acessórios após a conclusão da atividade;
- Limpeza, inspeção final e acondicionamento do equipamento e seus acessórios.$q$, $q$Diogo Sermoud;
José Hugo Corrêa;
Abner França;
Ítalo Infante;
Aldemir Corrêa.$q$, $q$Diogo Sermoud — Coordenador de QSMS$q$, $q$PGRO - Ambientação para Gerador e Vapor.xlsx$q$),
($q$PGR$q$, $q$Assistência Técnica$q$, $q$SST$q$, $q$Tiger Rentank e Clientes$q$, $q$Tiger Rentank e Clientes$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes ao processo de Inspeção, Manutenção e certificação de Equipamentos e Eslingas nas unidades da Tiger Rentank e em atendimento / site de clientes, sejam eles de natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade da atividade, assim como o atendimento a satisfação do Cliente.
As atividade desempenhadas pela equipe consistem em:
- Inspeção, testes, Manutenção e certificação de tanques, ccu's e eslingas.$q$, $q$Diogo Sermoud;
Claudio Dias;
Jessica Carmo;
Wanderson Daudt;
Jeilson Chiarete;
Rafael Guimarães;
Jhony Aguiar.$q$, $q$Diogo Sermoud — Supervisor de QSMS$q$, $q$PGR - Assistência Técnica - Rv 03.xlsx$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, $q$SST$q$, $q$Tiger Rentank Base de Macaé$q$, $q$Macaé e Rio das Ostras$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes ao processo relacionados a Suprimentos / Almoxarifado e Movimentação de Cargas sob ambito da natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade da atividade, assim como o atendimento às necessidades e suprimento da Organização.
As atividade desempenhadas pela equipe consistem em:
- Solicitação de Materiais;
- Recebimento de materiais;
- Controle de Estoque de Materiais;
- Entrega de Materiais;
- Movimentação de Cargas com Empilhadeira e Outros.$q$, $q$Diogo Sermoud, Jessica Carmo, Cassia - Faleiro, Rômulo - Faleiro, Edson Moraes, Aldemir Garbino, Roselaine Moraes, Dionas Maia, Vinicius da Silva, Álvaro Silva e Jonathan Mota.$q$, $q$Diogo Sermoud — Supervisor de QSMS$q$, $q$PGRO - Faleiro - Almoxarifado e Logística - Rv 02.xlsx$q$),
($q$PGRO$q$, $q$Operacional$q$, $q$SST$q$, $q$Tiger Rentank Base de Macaé$q$, $q$Macaé - Galpão Operacional$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes ao processo de Descontaminação, Teste de Estanqueidade e Pintura de Equipamentos realizados pela equipe de Operações na Tiger Rentank, base de Macaé, sejam eles de natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade da atividade, assim como o atendimento a satisfação do Cliente.
As atividade desempenhadas pela equipe consistem em:
- Inspeção inicial;
- Retirada de resíduos;
- Descontamionação interna e externa;
- Teste de Estanqueidade;
- Sinalização / Pintura de Equipamentos.$q$, $q$Diogo Sermoud, Jessica Carmo, José Ernande, Felix Gonçalves, Ronald Tadeu, Francislei Mendonça, e José Arimatéia.$q$, $q$Diogo Sermoud — Supervisor de QSMS$q$, $q$PGRO - Operacional - Rv 02.xlsx$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, $q$SST$q$, $q$Processo Cleaning Services$q$, $q$Cleaning Services$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes ao processo de Cleaning Services realizado pela Tiger Rentank, na DOME em unidades on e offshore, sejam eles de natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, continuidade e segurança das atividades realizadas no site.

As operações de Cleaning, limpeza de tanques de embarcações / unidades marítimas, serão desenvolvidas por colaboradores Tiger Rentank em embarcações atracadas, no fundeio e ou em offshore.$q$, $q$Diogo Sermoud, José Hugo,
Bruno Medeiros$q$, $q$QSMS Tiger Rentank$q$, $q$PGRO - Cleaning Services - DOME.xlsx$q$),
($q$PGRO$q$, $q$Logística$q$, $q$SST$q$, $q$Tiger Rentank Base de Macaé$q$, $q$Macaé$q$, $q$Este documento tem o objetivo de realizar e avaliar todos os riscos inerentes aos processos de Recebimento e Expedição de Equipamentos, sejam eles de natureza de Qualidade, Meio Ambiente e/ou Saúde e Segurança, a fim de garantir a confiabilidade, segurança e continuidade da atividade, assim como o atendimento a satisfação do Cliente.$q$, $q$Diogo Sermoud, Jessica Carmo, Alex Ibarra, Jonathan, Ítalo Infante Claudio Dias e
Wellington Carvalho.$q$, $q$Diogo Sermoud — Supervisor de QSMS$q$, $q$PGRO - Logística - Rv 02.xlsx$q$)
ON CONFLICT (sigla, titulo) DO NOTHING;

INSERT INTO risco_analise_revisoes (analise_id, revisao, data, descricao, participantes)
SELECT a.id, v.revisao, v.data, v.descricao, v.participantes
FROM (VALUES
($q$PGRO$q$, $q$Cleaning Services$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 1, $q$2022-03-14$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 2, $q$2024-01-17$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGRO$q$, $q$ETE$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGRO$q$, $q$ETE$q$, 1, $q$2022-03-14$q$::date, $q$Revisão geral da gestão de risco$q$, NULL),
($q$PGRO$q$, $q$ETE$q$, 2, $q$2024-01-11$q$::date, $q$Revisão geral da gestão de risco$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 0, $q$2022-05-26$q$::date, $q$Elaboração do PGRO$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 1, $q$2023-03-14$q$::date, $q$Revisão Geral do PGRO$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 2, $q$2023-11-17$q$::date, $q$Revisão geral para adequação a Cisão$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 3, $q$2024-11-20$q$::date, $q$Revisão geral para adequação a Cisão$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 1, $q$2022-03-14$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 2, $q$2023-03-15$q$::date, $q$Revisão anual$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 3, $q$2024-01-08$q$::date, $q$Revisão geral para ajustes em atendimento e verificação do processo de Cisão$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 4, $q$2025-01-10$q$::date, $q$Revisão geral para ajustes em atendimento e verificação do processo de Cisão$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 5, $q$2026-01-19$q$::date, $q$Revisão geral$q$, $q$Diogo Sermoud, Luiz Felipe, Italo Faturine, Felix Gonçalves, Abner Fraça.$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 1, $q$2022-03-18$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 2, $q$2023-02-24$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 3, $q$2024-02-02$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 1, $q$2022-03-18$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 2, $q$2024-02-02$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 1, $q$2022-03-15$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 2, $q$2024-01-04$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGRO$q$, $q$Onshore$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGRO$q$, $q$Onshore$q$, 1, $q$2022-03-18$q$::date, $q$Revisão geral da gestão dos riscos$q$, NULL),
($q$PGRO$q$, $q$Onshore$q$, 2, $q$2024-01-08$q$::date, $q$Revisão geral da gestão dos riscos$q$, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 1, $q$2022-03-16$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 2, $q$2023-02-14$q$::date, $q$Revisão anual$q$, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 3, $q$2024-01-08$q$::date, $q$Revisão anual para verificação de atendimento ao processo de Cisão$q$, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 4, $q$2025-01-10$q$::date, $q$Revisão geral para ajustes em atendimento e verificação do processo de Cisão$q$, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 5, $q$2026-01-19$q$::date, $q$Revisão geral$q$, $q$Diogo Sermoud, Luiz Felipe, Italo Faturine, Felix Gonçalves, Abner Fraça.$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 0, $q$2026-11-24$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 1, $q$2022-03-14$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 2, $q$2023-03-15$q$::date, $q$Revisão anual$q$, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 3, $q$2024-01-08$q$::date, $q$Revisão geral para ajustes em atendimento e verificação do processo de Cisão$q$, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 4, $q$2025-01-10$q$::date, $q$Revisão geral para ajustes em atendimento e verificação do processo de Cisão$q$, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 5, $q$2026-01-19$q$::date, $q$Revisão geral$q$, $q$Diogo Sermoud, Luiz Felipe, Italo Faturine, Felix Gonçalves, Abner Fraça.$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 1, $q$2022-04-29$q$::date, $q$Revisão geral do documento$q$, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 2, $q$2024-01-17$q$::date, $q$Revisão geral do documento$q$, NULL),
($q$PGRO$q$, $q$Operacional$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGRO$q$, $q$Operacional$q$, 1, $q$2022-03-15$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGRO$q$, $q$Operacional$q$, 2, $q$2024-01-22$q$::date, $q$Revisão geral da gestão de riscos$q$, NULL),
($q$PGRO$q$, $q$Operacional$q$, 4, $q$2025-01-10$q$::date, $q$Revisão geral para ajustes em atendimento e verificação do processo de Cisão$q$, NULL),
($q$PGRO$q$, $q$Operacional$q$, 5, $q$2026-01-19$q$::date, $q$Revisão geral$q$, $q$Diogo Sermoud, Luiz Felipe, Italo Faturine, Felix Gonçalves, Abner Fraça.$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 0, $q$2026-11-13$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGRO$q$, $q$Logística$q$, 0, $q$2021-01-05$q$::date, $q$Emissão Inicial Documento no Padrão QSMS$q$, NULL),
($q$PGRO$q$, $q$Logística$q$, 1, $q$2023-03-22$q$::date, $q$Revisão geral da gestão dos riscos$q$, NULL),
($q$PGRO$q$, $q$Logística$q$, 2, $q$2024-01-05$q$::date, $q$Revisão geral da gestão dos riscos$q$, NULL)
) AS v(sigla, titulo, revisao, data, descricao, participantes)
JOIN risco_analises a ON a.sigla = v.sigla AND a.titulo = v.titulo
ON CONFLICT (analise_id, revisao) DO NOTHING;

INSERT INTO risco_analise_atribuicoes (analise_id, ordem, tipo, setor, funcao, atividade, descricao)
SELECT a.id, v.ordem, v.tipo, v.setor, v.funcao, v.atividade, v.descricao
FROM (VALUES
($q$PGRO$q$, $q$Cleaning Services$q$, 1, $q$atribuicao$q$, $q$Operacional - Descontaminação de Tanques$q$, $q$Gerente Operacional e Lider de Operação$q$, $q$Supervisionar e coordenar as atividades relacionadas ao processo de limpeza dos tanques das embarcações.

Prover os recursos necessários para a continuidade do processo de limpeza.

Manter comunicação direta com os clientes para promover alimentação de todas as informações do processo, tanto para a equipe como cliente.$q$, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 2, $q$atribuicao$q$, NULL, $q$Operador de processo$q$, $q$Realizar as atividades de limpeza de tanques conforme planejamento.

Manter as ferramentas de trabalho em bom estado de conservação, higiene e limpeza.$q$, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 3, $q$atribuicao$q$, $q$QSMS$q$, $q$QSMS$q$, $q$Apoio aos processo relacionados ao QSMS, assim como coordenação de respostas à emergências.

Implementação da Gestão de Riscos.

Acompanhamento dos processos de autorização de atividades.$q$, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 4, $q$atribuicao$q$, $q$Operacional$q$, $q$Eletricista$q$, $q$Instalação e operação dos equipamentos elétricos da equipe.

Manutenção dos equipamentos elétricos.$q$, NULL),
($q$PGRO$q$, $q$Cleaning Services$q$, 5, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Movimentação de Materiais e Equipamentos$q$, $q$Movimentação de equipamentos com guindaste / empilhadeira$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 6, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, NULL, $q$Movimentação Manual de Cargas$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 7, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Montagem, Desmontagem e Utilização de mangotes e tubulações$q$, $q$Montagem e Desmontagem de mangotes e tubulações manualmente$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 8, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Limpeza dos Tanques$q$, $q$Higienização dos Tanques$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 9, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Trabalho em Altura$q$, $q$Subida em equipamentos a partir de 2m.$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 10, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Trabalho em Espaço Confinado$q$, $q$Entrada nos tanques para realização e acompanhamento do processo de limpeza.$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 11, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Processos relacionados a manipulaçãoi de produtos químicos durante a descontaminação de tanques.$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 12, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Retirada, Armazenamento e Desacarte de Resíduos$q$, $q$Processo relacionado a retirada e gestão de todos os resíduos de origem das atividades de Cleaning$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 13, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Resgate de Colaboradores$q$, $q$Operações de coordenação, planejamento e realização de resgate de colaboradores em espaço confinado.$q$),
($q$PGRO$q$, $q$Cleaning Services$q$, 14, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Manutenção e instalação de equipoamentos elétricos e outros$q$, $q$Processos relacionados a montagem e funcionamento do layout de operações de limpeza e reparos em equipamentos$q$),
($q$PGRO$q$, $q$ETE$q$, 1, $q$atribuicao$q$, $q$QSMS$q$, $q$Supervisor de QSMS$q$, $q$Coordena as atividades de tratamento do efluente.$q$, NULL),
($q$PGRO$q$, $q$ETE$q$, 2, $q$atribuicao$q$, $q$ETE$q$, $q$Ajudante de produção e variações$q$, $q$Realizam as atividades de tratamento de efluentes.$q$, NULL),
($q$PGRO$q$, $q$ETE$q$, 3, $q$atividade$q$, $q$Tratamento de Efluente$q$, NULL, $q$Manipulação de Químicos$q$, $q$Atividades de tratamento químico do efluente$q$),
($q$PGRO$q$, $q$ETE$q$, 4, $q$atividade$q$, $q$Tratamento de Efluente$q$, NULL, $q$Trabalho em Altura$q$, $q$Acesso aos tanques de tratamento para acopmpanhamento dos processos$q$),
($q$PGRO$q$, $q$ETE$q$, 5, $q$atividade$q$, $q$Tratamento de Efluente$q$, NULL, $q$Descarte de Borra$q$, $q$Atividade de separação, segregação e descarte da borra oriunda do processo de tratamento.$q$),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 1, $q$atribuicao$q$, $q$Direção$q$, $q$Gestor de Negócios$q$, $q$Gestão da Organização$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 2, $q$atribuicao$q$, $q$Administrativo$q$, $q$Eletricista$q$, $q$Intervenções nas instalações e equipamentos elétricos das unidades$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 3, $q$atribuicao$q$, $q$Administrativo$q$, $q$Comprador$q$, $q$Processos relacionados a compras e suprimento da organização$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 4, $q$atribuicao$q$, $q$Comercial$q$, $q$Executivo de Contas$q$, $q$Processos comerciais e de atendimento a clientes$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 5, $q$atribuicao$q$, $q$Comercial$q$, $q$Auxiliar Comercial$q$, $q$Processos comerciais e de atendimento a clientes$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 6, $q$atribuicao$q$, $q$Comercial$q$, $q$Assistente Comercial$q$, $q$Processos comerciais e de atendimento a clientes$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 7, $q$atribuicao$q$, $q$Comercial$q$, $q$Analista Comercial$q$, $q$Processos comerciais e de atendimento a clientes$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 8, $q$atribuicao$q$, $q$Controladoria$q$, $q$Suoervisor Contabil$q$, $q$Gestão e controle dos processos fiscais e contabeis$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 9, $q$atribuicao$q$, $q$Controladoria$q$, $q$Assistente Administrativo$q$, $q$Gestão e controle dos processos fiscais e contabeis$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 10, $q$atribuicao$q$, $q$Controladoria$q$, $q$Analista Contabil$q$, $q$Gestão e controle dos processos fiscais e contabeis$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 11, $q$atribuicao$q$, $q$Controladoria$q$, $q$Analista Fiscal$q$, $q$Gestão e controle dos processos fiscais e contabeis$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 12, $q$atribuicao$q$, $q$Controladoria$q$, $q$Auxiliar Fiscal$q$, $q$Gestão e controle dos processos fiscais e contabeis$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 13, $q$atribuicao$q$, $q$Recursos Humanos$q$, $q$Analista de RH$q$, $q$Responsável pelos processos de Recursos Humanos$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 14, $q$atribuicao$q$, $q$Recursos Humanos$q$, $q$Assistente de RH$q$, $q$Responsável pelos processos de Recursos Humanos$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 15, $q$atribuicao$q$, $q$QSMS$q$, $q$Supervisor de QSMS$q$, $q$Gestor do Sistema de Gestão Integrado$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 16, $q$atribuicao$q$, $q$QSMS$q$, $q$Assistente e Variáveis$q$, $q$Apoio aos SGI e inspeção final de qualidade$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 17, $q$atribuicao$q$, $q$QSMS$q$, $q$1/2 Oficil de Produção$q$, $q$Estação de Tratamento de Efluentes$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 18, $q$atribuicao$q$, $q$Operacional$q$, $q$Gerente de Operações$q$, $q$Gestão das operações$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 19, $q$atribuicao$q$, $q$Operacional$q$, $q$Líder de Produção$q$, $q$Gestão dos departamentos operacionais$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 20, $q$atribuicao$q$, $q$Operacional$q$, $q$Lider de Logística$q$, $q$Gestão dos processos logísticos$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 21, $q$atribuicao$q$, $q$Operacional$q$, $q$Lider de Assistência Técnica$q$, $q$Gestão dos processos de assistencia técnica$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 22, $q$atribuicao$q$, $q$Operacional$q$, $q$Líder de PCP$q$, $q$Gestão e controle de produção$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 23, $q$atribuicao$q$, $q$Operacional$q$, $q$Auxiliar ADM$q$, $q$Controles administrativos de auxílio aos processos$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 24, $q$atribuicao$q$, $q$Operacional$q$, $q$Assistente de PCP$q$, $q$Controles administrativos de auxílio ao PCP$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 25, $q$atribuicao$q$, $q$Operacional$q$, $q$Ajudante de Produção; 1/2 Oficial de Produção; Oficial de Produção; Oficial de Logística; Ajudante de Manutenção; Assistente Técnico$q$, $q$Processos operacionais (descontaminação, teste de estanqueidade e hidrostático, pintura, logística e transbordo)$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 26, $q$atribuicao$q$, $q$Processos Químicos$q$, $q$Engenheira Química$q$, $q$Gestão dos processos químicos das unidades$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 27, $q$atribuicao$q$, $q$Cleaning Services$q$, $q$Gerente Cleaning Services$q$, $q$Gestão dos processos cleaning services$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 28, $q$atribuicao$q$, $q$Cleaning Services$q$, $q$Coordenador e Variações$q$, $q$Apoio na gestão dos processos de cleaning services$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 29, $q$atribuicao$q$, $q$Cleaning Services$q$, $q$Eletricista$q$, $q$Intervenções nas instalações e equipamentos elétricos do cleaning services$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 30, $q$atribuicao$q$, $q$Cleaning Services$q$, $q$Líder de Produção$q$, $q$Controle dos processos operacionais$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 31, $q$atribuicao$q$, $q$Cleaning Services$q$, $q$Ajudante de Produção$q$, $q$Descontaminação / limpeza dos tanques$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 32, $q$atribuicao$q$, $q$Onshore$q$, $q$Executivo de Contas$q$, $q$Propecção e locação de equipamentos onshore$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 33, $q$atribuicao$q$, $q$Brascabo$q$, $q$Brascabo$q$, $q$Gestão da manutenção dos equipamentos da frota Tiger Rentank$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 34, $q$atribuicao$q$, $q$Faleiro$q$, $q$Faleiro$q$, $q$Gestão da cadeia de suprimento e logístico$q$, NULL),
($q$PGRO$q$, $q$Tigre Participações e Coligadas$q$, 35, $q$atribuicao$q$, $q$Master$q$, $q$Master$q$, $q$Serviços Gerais, Portaria e Operacional$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 1, $q$atribuicao$q$, $q$Administrativo$q$, $q$Equipe administrativa$q$, $q$Realizam controle dos processos administrativos, como: RH, Comercial, Contábil, QSMS, Infra e outros.$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 2, $q$atribuicao$q$, $q$QSMS$q$, $q$Equipe de QSMS$q$, $q$SGI$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 3, $q$atribuicao$q$, $q$Contábil / Fiscal$q$, $q$Equipe Contábil / Fiscal$q$, $q$Contabilidade da organização$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 4, $q$atribuicao$q$, $q$ADM Operacional$q$, $q$Equipe ADM Operacional$q$, $q$Controle dos processos operacionais, como: Compras / Suprimentos, Logística, Assistência Técnica e outros.$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 5, $q$atribuicao$q$, $q$Assistência Técnica$q$, $q$Equipe de Assistência Técnica$q$, $q$Controle dos processos de Assistência Técnica e atendimento ao cliente.$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 6, $q$atribuicao$q$, $q$RH$q$, $q$Equipe de RH$q$, $q$Processos relacionados aos colaboradores. Recursos Humanos.$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 7, $q$atribuicao$q$, $q$Logística$q$, $q$Equipe de Logística$q$, $q$Atendimento a demanda de operações e ao cliente. Preparação e expedição de equipamentos.$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 8, $q$atribuicao$q$, $q$Comercial$q$, $q$Equipe comercial$q$, $q$Processos relacionados ao atendimento ao cliente.$q$, NULL),
($q$PGR$q$, $q$Administrativo$q$, 9, $q$atividade$q$, $q$Administrativo$q$, NULL, $q$Realizam controle dos processos administrativos.$q$, $q$Realizam controle dos processos administrativos, como: RH, Comercial, Contábil, QSMS, Infra e outros.$q$),
($q$PGR$q$, $q$Administrativo$q$, 10, $q$atividade$q$, $q$QSMS$q$, NULL, $q$SGI$q$, $q$SGI$q$),
($q$PGR$q$, $q$Administrativo$q$, 11, $q$atividade$q$, $q$Contábil / Fiscal$q$, NULL, $q$Contabilidade da organização$q$, $q$Contabilidade da organização$q$),
($q$PGR$q$, $q$Administrativo$q$, 12, $q$atividade$q$, $q$ADM Operacional$q$, NULL, $q$Controle dos processos operacionais$q$, $q$Controle dos processos operacionais, como: Compras / Suprimentos, Logística, Assistência Técnica e outros.$q$),
($q$PGR$q$, $q$Administrativo$q$, 13, $q$atividade$q$, $q$Qualidade$q$, NULL, $q$Controle dos processos de qualidade e atendimento ao cliente.$q$, $q$Controle dos processos de Assistência Técnica e atendimento ao cliente.$q$),
($q$PGR$q$, $q$Administrativo$q$, 14, $q$atividade$q$, $q$RH$q$, NULL, $q$Processos relacionados aos colaboradores. Recursos Humanos.$q$, $q$Processos relacionados aos colaboradores. Recursos Humanos.$q$),
($q$PGR$q$, $q$Administrativo$q$, 15, $q$atividade$q$, $q$Logística$q$, NULL, $q$Atendimento a demanda de operações e ao cliente. Preparação de equipamentos.$q$, $q$Atendimento a demanda de operações e ao cliente. Preparação e expedição de equipamentos.$q$),
($q$PGR$q$, $q$Administrativo$q$, 16, $q$atividade$q$, $q$Comercial$q$, NULL, $q$Processos relacionados ao atendimento ao cliente.$q$, $q$Processos relacionados ao atendimento ao cliente.$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 1, $q$atribuicao$q$, $q$Operacional$q$, $q$Líder de Produção$q$, $q$Controle e gerenciamento dos processos relacionadas ao recebimento de equipamentos e produtos, mistura e transbordo de produtos químicos e expedição de equipamentos.$q$, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 2, $q$atribuicao$q$, NULL, $q$Gerente de Operações$q$, $q$Gestão do site. Controla e organiza todas as operações, mantendo os líderes informados sobre o cronograma de trabalho e metas.$q$, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 3, $q$atribuicao$q$, NULL, $q$Líder de Produção$q$, $q$Controle e gerenciamento das atividades relacionadas ao recebimento de equipamentos, mistura e transbordo de produtos químicos e expedição de equipamentos.$q$, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 4, $q$atribuicao$q$, NULL, $q$Ajudante de Produção$q$, $q$Realizam as atividades de transbordo e mistura de produtos químicos.$q$, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 5, $q$atribuicao$q$, NULL, $q$1/2 Oficial de Produção$q$, NULL, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 6, $q$atribuicao$q$, NULL, $q$Operador de Empilhadeira$q$, $q$Movimentação de cargas: Movimentação dos tanques para alimentação do processo, assim como organização da área e expedição dos equipamentos.$q$, NULL),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 7, $q$atividade$q$, $q$Transbordo e Mistura de Produtos Químicos$q$, NULL, $q$Movimentação de Cargas$q$, $q$Movimentação de todos os tanques para o atendimento as necessidades das operações, com auxílio de empilhadeira, para organização da área de armazenamento e para o processo de expedição dos equipamentos (pós transbordo) para o cliente final da Clariant.$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 8, $q$atividade$q$, NULL, NULL, $q$Trabalho em Altura$q$, $q$Subida nos tanques e caminhões para auxílio nas atividades de transbordo e mistura de produtos químicos. Realizam a abertura das tampas dos tanques para preparação para o recebimento do produto químico, realiza a fixação dos mangotes nas bocas de visita dos equipamentos e realização da coleta das amostras após processo. Nos caminhões ou carros tanques a subina se faz para a abertura das tampas e válvulas de alívio para a prevenção de acidentes, além de verificar, inicialmente, as condições e características do produto (de forma visual) para informação do cliente.$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 9, $q$atividade$q$, NULL, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Industrialização, Transbordo e Suporte na garantia da qualidade do produto final de Produtos Químicos$q$),
($q$PGRO$q$, $q$Transbordo Macaé$q$, 10, $q$atividade$q$, NULL, NULL, $q$Lacre e Adesivação$q$, $q$Processo de lacramento das tampas e válvulas dos tanques após o processo de transbordo para segurança e controle. Todos os lacres inseridos nos equipamentos são identificados no ticket de transbordo para rastreabilidade do cliente. Alem de lacrar, os colaboradores devem colocar nos equipamentos todos os adesivos de identificação dos produtos envazados, como, o GHE, a classe do produto, a identificação dos riscos e outros. Após o processo de lacrar e identificação dos tanques, os mesmos são liberados para a Clariant e são levados, com auxílio da empilhadeira, para a área de armazenamento para aguardar envio ao cliente final.$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 1, $q$atribuicao$q$, $q$Administrativo Operacional$q$, $q$Assistente Administrativo$q$, $q$Realiza as atividades de controle dos resultados das operações gerando os indicadores de desempenho. Auxilia no processo de emissão de notas fiscais e controle de processos administrativos. Auxilia na expedição dos equipamentos para o cliente final da Clariant.$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 2, $q$atribuicao$q$, NULL, $q$Líder de Produção$q$, $q$Controle e gerenciamento das atividades relacionadas ao recebimento de equipamentos, mistura e transbordo de produtos químicos e expedição de equipamentos.$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 3, $q$atribuicao$q$, NULL, $q$Gerente de Operações$q$, $q$Gestão do site. Controla e organiza todas as operações, mantendo os líderes informados sobre o cronograma de trabalho e metas.$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 4, $q$atribuicao$q$, $q$Operacional$q$, $q$Líder de Produção$q$, $q$Controle e gerenciamento das atividades relacionadas ao recebimento de equipamentos, mistura e transbordo de produtos químicos e expedição de equipamentos.$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 5, $q$atribuicao$q$, NULL, $q$Ajudante de Produção$q$, $q$Realizam as atividades de transbordo e mistura de produtos químicos.$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 6, $q$atribuicao$q$, NULL, $q$1/2 Oficial de Produção$q$, NULL, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 7, $q$atribuicao$q$, NULL, $q$Operador de Empilhadeira (Empresa Terceirizada)$q$, $q$Movimentação de cargas: Movimentação dos tanques para alimentação do processo, assim como organização da área e expedição dos equipamentos.$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 8, $q$atribuicao$q$, $q$Portaria$q$, $q$Vigilante (Empresa Terceirizada)$q$, $q$Controle dos processos relacionados ao acesso de pessoas e/ou veículos na empresa. Atividade realizada por empresa terceirizada. Mantem comunicação direta com a equipe de transbordo para o controle de entrada e saída das carretas dedicadas aos processos operacionais.$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 9, $q$atribuicao$q$, $q$Administrativo / Infra Estrutura$q$, $q$Auxiliar de Serviços Gerais$q$, $q$Realiza todo o processo de organização e limpeza do prédio administrativo a áreas afins. Realiza e mantem a produção de café para as pausas dos colaboradores.$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 10, $q$atribuicao$q$, $q$Processos Químicos$q$, $q$Eng. Química e variações$q$, $q$Controle, avaliação e gestão dos processos químicos$q$, NULL),
($q$PGRO$q$, $q$Rio das Ostras$q$, 11, $q$atividade$q$, $q$Administrativo / Operacional$q$, NULL, $q$Controle Operacional$q$, $q$Controle dos resultados das operações, gestão de processos químicos. inserindo na planilha as operações realizadas no processo de transbordo e mistura de produtos químicos diariamente, como produto realizado, volume, quantidade dos equipamentos utilizados, características / tipo dos equipamentos utilizados no processo. Realiza o controle de estoque dos produtos de uso geral dos setores assim como dos tanques fazios obrigatórios para suprimento das operações. Realiza e auxilia na emissão das notas fiscais dos processos para posterior envio ao cliente.Auxilia o processo de conferÊncia e expedição dos tanques para o cliente final da Clariant.$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 12, $q$atividade$q$, NULL, NULL, $q$Serviços Gerais$q$, $q$Realiza a limpeza das salas do prédio administrativo, dos banheiros e vestiários e portaria. Realiza e mantem a produção de café diário para as pausas dos colaboradores e recepção de visitantes.$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 13, $q$atividade$q$, NULL, NULL, $q$Infra Estrutura$q$, $q$Realiza a manutenção das áreas verdes do site, através do corte periódico da grama. Realiza a manutenção dos sistemas elétricos e troca de lâmpadas alem de outras atividades de auxílio ao encanamento, etc.$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 14, $q$atividade$q$, $q$Transbordo e Mistura de Produtos Químicos$q$, NULL, $q$Movimentação de Cargas$q$, $q$Movimentação de todos os tanques para o atendimento as necessidades das operações, com auxílio de empilhadeira, para organização da área de armazenamento e para o processo de expedição dos equipamentos (pós transbordo) para o cliente final da Clariant.$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 15, $q$atividade$q$, NULL, NULL, $q$Trabalho em Altura$q$, $q$Subida nos tanques e caminhões para auxílio nas atividades de transbordo e mistura de produtos químicos. Realizam a abertura das tampas dos tanques para preparação para o recebimento do produto químico, realiza a fixação dos mangotes nas bocas de visita dos equipamentos e realização da coleta das amostras após processo. Nos caminhões ou carros tanques a subina se faz para a abertura das tampas e válvulas de alívio para a prevenção de acidentes, além de verificar, inicialmente, as condições e características do produto (de forma visual) para informação do cliente.$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 16, $q$atividade$q$, NULL, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Industrialização, Transbordo e Suporte na garantia da qualidade do produto final de Produtos Químicos$q$),
($q$PGRO$q$, $q$Rio das Ostras$q$, 17, $q$atividade$q$, NULL, NULL, $q$Lacre e Adesivação$q$, $q$Processo de lacramento das tampas e válvulas dos tanques após o processo de transbordo para segurança e controle. Todos os lacres inseridos nos equipamentos são identificados no ticket de transbordo para rastreabilidade do cliente. Alem de lacrar, os colaboradores devem colocar nos equipamentos todos os adesivos de identificação dos produtos envazados, como, o GHE, a classe do produto, a identificação dos riscos e outros. Após o processo de lacrar e identificação dos tanques, os mesmos são liberados para a Clariant e são levados, com auxílio da empilhadeira, para a área de armazenamento para aguardar envio ao cliente final.$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 1, $q$atribuicao$q$, $q$Infraestrutura$q$, $q$Eletricista$q$, $q$Realiza as atividades de manutenção preventiva e corretiva das instalações e equipamentos elétricos.$q$, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 2, $q$atribuicao$q$, $q$Infraestrutura$q$, $q$ASG$q$, $q$Responsável pela limpeza das instalações e produção de café.$q$, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 3, $q$atribuicao$q$, $q$Infraestrutura$q$, $q$Ajudante Geral$q$, $q$Realiza o monitoramento e manutenção preventiva e corretiva da estrutura geral da organização, como jardinagem, pequenos retoques de pintura, hidráulica e outros.$q$, NULL),
($q$PGR$q$, $q$Infraestrutura$q$, 4, $q$atividade$q$, $q$Infraestrutura$q$, NULL, $q$Jardinagem$q$, $q$Manutenção das área verdes da organização, como: corte de grama e outros.$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 5, $q$atividade$q$, $q$Infraestrutura$q$, NULL, $q$Manutenção predial$q$, $q$Atividades de manutenção das instalações através de trabalho de construção, pintura, hidráulica e outros.$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 6, $q$atividade$q$, $q$Infraestrutura$q$, NULL, $q$Manutenção elétrica$q$, $q$Intervenção nas instalações e equipamentos elétricos.$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 7, $q$atividade$q$, $q$Infraestrutura$q$, NULL, $q$Serviços gerais$q$, $q$Limpeza de banheiros e áreas comuns da organização e produção de café.$q$),
($q$PGR$q$, $q$Infraestrutura$q$, 8, $q$atividade$q$, $q$Infraestrutura$q$, NULL, $q$Trabalho em altura$q$, $q$Atividades de infra em geral que requeira colaboradores acima de 2m do nível inferior.$q$),
($q$PGRO$q$, $q$Onshore$q$, 1, $q$atribuicao$q$, $q$Administrativo$q$, $q$Gestor de Negócios e Executivo de Contas$q$, $q$Planejamento e controle dos processos e contratos.$q$, NULL),
($q$PGRO$q$, $q$Onshore$q$, 2, $q$atribuicao$q$, $q$QSMS$q$, $q$Supervisor de QSMS, Assistente QSMS e variações$q$, $q$Planejamento e gestão do Sistema de Gestão Integrado.$q$, NULL),
($q$PGRO$q$, $q$Onshore$q$, 3, $q$atribuicao$q$, $q$Manutenção$q$, $q$Assistencia Técnica$q$, $q$Manutenção elétrica, eletrônica e mecânica dos equipamentos.$q$, NULL),
($q$PGRO$q$, $q$Onshore$q$, 4, $q$atribuicao$q$, $q$Transporte$q$, $q$Equipe Terceirizada$q$, $q$Mobilização e Desmobilização de equipamentos.$q$, NULL),
($q$PGRO$q$, $q$Onshore$q$, 5, $q$atividade$q$, $q$Administrativo$q$, NULL, $q$Processos Administrativos e Comerciais$q$, $q$Planejamento e controle dos processos e contratos. Processos Comerciais para gestão de contratos e atendimento a clientes.$q$),
($q$PGRO$q$, $q$Onshore$q$, 6, $q$atividade$q$, $q$Transporte$q$, NULL, $q$Mobilização e Desmobilização de Equipamentos$q$, $q$Separação de cargas.
Amarração de cargas.
Carregamento e descarregamento de cargas.$q$),
($q$PGRO$q$, $q$Onshore$q$, 7, $q$atividade$q$, $q$Manutenção$q$, NULL, $q$Manutenção dos equipamentos$q$, $q$Manutenção elétrica, eletrônica e mecânica dos equipamentos.
Trabalho manual.
Utilização de ferramentas manuais.
Trabalho com eletricidade.$q$),
($q$PGRO$q$, $q$Onshore$q$, 8, $q$atividade$q$, $q$QSMS$q$, NULL, $q$Gestão do QSMS$q$, $q$Controle e gestão dos requisitos de qualidade, meio ambiente e saúde e segurança das atividades ONSHORE$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 1, $q$atribuicao$q$, $q$Manutenção e Eslingas$q$, $q$Líder de Manutenção$q$, $q$Coordena as atividades de manutenção de equipamentos$q$, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 2, $q$atribuicao$q$, $q$Manutenção e Eslingas$q$, $q$Ajudante de Manutenção e variações$q$, $q$Realizam pequenos reparos em equipamentos e preparam materiais para processos de soldagem.$q$, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 3, $q$atribuicao$q$, $q$Manutenção e Eslingas$q$, $q$Pintor Industrial$q$, $q$Realizam a pintura de equipamentos$q$, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 4, $q$atribuicao$q$, $q$Manutenção e Eslingas$q$, $q$Soldador e variações$q$, $q$Soldagem e outros trabalhos a quente para manutenção dos equyipamentos$q$, NULL),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 5, $q$atividade$q$, $q$Manutenção de Equipamentos e Eslingas$q$, NULL, $q$Soldagem$q$, $q$Proccesso de reparação de equipamentos através de soldagem$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 6, $q$atividade$q$, $q$Manutenção de Equipamentos e Eslingas$q$, NULL, $q$Pintura e lubrificação$q$, $q$Pintura de reparação e sinalização e lubrificação de equipamentos e eslingas$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 7, $q$atividade$q$, $q$Manutenção de Equipamentos e Eslingas$q$, NULL, $q$Trabalho em altura$q$, $q$Acesso a parte superior dos equipamentos para manutenção e montagem de eslingas$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 8, $q$atividade$q$, $q$Manutenção de Equipamentos e Eslingas$q$, NULL, $q$Movimentação de cargas$q$, $q$Processo de movimentação dos tanques, CCU's e eslingas com equipamentos prórios, com empilhadeira e ponte rolante$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 9, $q$atividade$q$, $q$Manutenção de Equipamentos e Eslingas$q$, NULL, $q$Trabalho a quente e ferramentas rotativas$q$, $q$Reparação de equipamentos e eslingas com auxílio de ferramentas rotativas ou maçaricos e solda$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 10, $q$atividade$q$, $q$Manutenção de Equipamentos e Eslingas$q$, NULL, $q$Trabalho manual$q$, $q$Manutenção manual de equipamentos$q$),
($q$PGRO$q$, $q$Manutenção — Eslingas (Brascabo)$q$, 11, $q$atividade$q$, $q$Manutenção de Equipamentos e Eslingas$q$, NULL, $q$Espaço Confinado$q$, $q$Acesso a interiores de tanques para reparo mecânico$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 1, $q$atribuicao$q$, $q$Operacional$q$, $q$Coordenador de Operações$q$, $q$Responsável por coordenar, supervisionar e controlar as atividades operacionais do galpão de transbordo de produtos químicos, garantindo a execução segura e eficiente dos processos de recebimento, movimentação, transferência, armazenamento temporário e expedição de produtos químicos, em conformidade com os procedimentos internos, requisitos contratuais, normas regulamentadoras e requisitos ambientais e de qualidade.$q$, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 2, $q$atribuicao$q$, NULL, $q$Gerente de Operações$q$, $q$Gestão do site. Controla e organiza todas as operações, mantendo os líderes informados sobre o cronograma de trabalho e metas.$q$, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 3, $q$atribuicao$q$, NULL, $q$Supervisor de Operações$q$, $q$Responsável por supervisionar e acompanhar diretamente as atividades operacionais do galpão de transbordo de produtos químicos, assegurando que os processos de recebimento, movimentação, transferência, acondicionamento e expedição sejam executados conforme os procedimentos operacionais, padrões de qualidade e requisitos de Saúde, Segurança e Meio Ambiente (QSMS).$q$, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 4, $q$atribuicao$q$, NULL, $q$Operador de Processos$q$, $q$Realizam as atividades de transbordo e mistura de produtos químicos.$q$, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 5, $q$atribuicao$q$, NULL, $q$Operador de Empilhadeira$q$, $q$Movimentação de cargas: Movimentação dos tanques para alimentação do processo, assim como organização da área e expedição dos equipamentos.$q$, NULL),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 6, $q$atividade$q$, $q$Transbordo e Mistura de Produtos Químicos$q$, NULL, $q$Preparação da área operacional$q$, $q$Organização e preparação do local destinado à instalação e utilização do gerador de vapor, verificando as condições de segurança, limpeza, sinalização, circulação de pessoas e equipamentos e disponibilidade de infraestrutura elétrica.$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 7, $q$atividade$q$, NULL, NULL, $q$Posicionamento do gerador de vapor$q$, $q$Transporte manual e posicionamento do equipamento próximo à área de transbordo, garantindo estabilidade, acessibilidade e distância segura dos recipientes e demais equipamentos operacionais.$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 8, $q$atividade$q$, NULL, NULL, $q$Inspeção do equipamento$q$, $q$Inspeção visual do gerador de vapor, verificando condições gerais de conservação, cabos elétricos, mangueiras, conexões, reservatório, acessórios e dispositivos de segurança antes do início da operação.$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 9, $q$atividade$q$, NULL, NULL, $q$Abastecimento de água$q$, $q$Abastecimento do reservatório do gerador com água limpa, respeitando a capacidade máxima estabelecida pelo fabricante e os procedimentos de utilização do equipamento.$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 10, $q$atividade$q$, NULL, NULL, $q$Conexão elétrica e preparação$q$, $q$Conexão do equipamento à rede elétrica, verificando as condições da alimentação, aterramento, integridade dos cabos e compatibilidade da instalação elétrica com a potência do gerador.$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 11, $q$atividade$q$, NULL, NULL, $q$Acionamento e geração de vapor$q$, $q$Acionamento do gerador de vapor para aquecimento da água e geração de vapor, aguardando as condições operacionais necessárias para utilização no processo de condicionamento térmico do silicone.$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 12, $q$atividade$q$, NULL, NULL, $q$Conexão dos acessórios de aplicação$q$, $q$Preparação, conexão e posicionamento das mangueiras e acessórios destinados à condução e aplicação do vapor no processo, verificando a integridade e a fixação das conexões$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 13, $q$atividade$q$, NULL, NULL, $q$Aplicação de vapor no processo$q$, $q$Aplicação controlada do vapor de água no processo de transbordo do silicone, com a finalidade de promover alterações em suas propriedades físico-químicas, conforme os parâmetros operacionais estabelecidos.$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 14, $q$atividade$q$, NULL, NULL, $q$Monitoramento da operação$q$, $q$Acompanhamento das condições de funcionamento do gerador, temperatura, pressão, vazão e aplicação do vapor, verificando possíveis vazamentos, obstruções, superaquecimento ou outras anormalidades.$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 15, $q$atividade$q$, NULL, NULL, $q$Finalização da operação$q$, $q$Interrupção da geração de vapor após a conclusão do processo, desligamento do equipamento e aguardo das condições seguras para desconexão dos acessórios.$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 16, $q$atividade$q$, NULL, NULL, $q$Desconexão e Despressurização$q$, $q$Desconexão das mangueiras e acessórios somente após o procedimento de despressurização e resfriamento previsto pelo fabricante, evitando contato com vapor residual e superfícies aquecidas.$q$),
($q$PGRO$q$, $q$Ambientação para Gerador e Vapor$q$, 17, $q$atividade$q$, NULL, NULL, $q$Limpeza e acondicionamento$q$, $q$Limpeza externa, inspeção final e organização dos acessórios, cabos e mangueiras, seguida do acondicionamento do equipamento em local apropriado.$q$),
($q$PGR$q$, $q$Assistência Técnica$q$, 1, $q$atribuicao$q$, $q$Assistência Técnica$q$, $q$Líder de Assistência Técnica$q$, $q$Coordena as atividades de inspeção, manutenção e certificação de equipamentos$q$, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 2, $q$atribuicao$q$, $q$Assistência Técnica$q$, $q$Assistente Técnico$q$, $q$Realiza as atividades de inspeção, testes, manutençãoe certificação dos equipamentos$q$, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 3, $q$atribuicao$q$, $q$Fornecedor - Certificação$q$, $q$Inspetores$q$, $q$Inspeção, testes e certificação de equipamentos$q$, NULL),
($q$PGR$q$, $q$Assistência Técnica$q$, 4, $q$atividade$q$, $q$Assistência Técnica$q$, NULL, $q$Soldagem$q$, $q$Proccesso de reparação de equipamentos através de soldagem$q$),
($q$PGR$q$, $q$Assistência Técnica$q$, 5, $q$atividade$q$, $q$Assistência Técnica$q$, NULL, $q$Trabalho em altura$q$, $q$Acesso a parte superior dos equipamentos para manutenção e montagem de eslingas$q$),
($q$PGR$q$, $q$Assistência Técnica$q$, 6, $q$atividade$q$, $q$Assistência Técnica$q$, NULL, $q$Movimentação de cargas$q$, $q$Processo de movimentação dos tanques, CCU's$q$),
($q$PGR$q$, $q$Assistência Técnica$q$, 7, $q$atividade$q$, $q$Assistência Técnica$q$, NULL, $q$Trabalho a quente$q$, $q$Reparação de equipamentos e eslingas com auxílio de ferramentas rotativas ou maçaricos e solda$q$),
($q$PGR$q$, $q$Assistência Técnica$q$, 8, $q$atividade$q$, $q$Assistência Técnica$q$, NULL, $q$Utilização de equipamentos rotativos$q$, $q$Reparação e limpeza de equipamentos e eslingas com auxílio de ferramentas rotativas ou maçaricos e solda$q$),
($q$PGR$q$, $q$Assistência Técnica$q$, 9, $q$atividade$q$, $q$Assistência Técnica$q$, NULL, $q$Trabalho manual$q$, $q$Manutenção manual de equipamentos$q$),
($q$PGR$q$, $q$Assistência Técnica$q$, 10, $q$atividade$q$, $q$Assistência Técnica$q$, NULL, $q$Teste de partícula magnética$q$, $q$Inspeção dos olhais de içamento dos equipamentos através de partícula magnética e Yoke$q$),
($q$PGR$q$, $q$Assistência Técnica$q$, 11, $q$atividade$q$, $q$Assistência Técnica$q$, NULL, $q$Lubrificação e pintura$q$, $q$Reparos de lubrificação e pequenos retoques de pintura nos equipamentos$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 1, $q$atribuicao$q$, $q$Almoxarifado$q$, $q$Analista de Suprimentos$q$, $q$Controla e coordena as atividades de controle de estoque e gestão do Almoxarifado.$q$, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 2, $q$atribuicao$q$, $q$Almoxarifado$q$, $q$Assistente de Almoxarifado$q$, $q$Realiza as operações de movimentação, controle de estoque de materiais e entrega de materiais.$q$, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 3, $q$atribuicao$q$, $q$Almoxarifado$q$, $q$Operador de Empilhadeira$q$, $q$Realizam a movimentação dos equipamentos no setor.$q$, NULL),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 4, $q$atividade$q$, $q$Faleiro - Almoxarifado / Suprimentos e Movimentação de Cargas$q$, NULL, $q$Recebimento de materiais$q$, $q$Recebimento dos materiais enregues pelos fornecedores em atendimento as solicitações dos setores da Tiger Rentank ou de alimentação de estoque.$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 5, $q$atividade$q$, $q$Faleiro - Almoxarifado / Suprimentos e Movimentação de Cargas$q$, NULL, $q$Controle de estoque$q$, $q$Movimentação, armazenamento, organização, sinalização e controle dos materiais de estoque.$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 6, $q$atividade$q$, $q$Faleiro - Almoxarifado / Suprimentos e Movimentação de Cargas$q$, NULL, $q$Movimentação de materiais$q$, $q$Movimentação de materiais para organização do setor e controle e entrega de materiais nos setores operacionais.$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 7, $q$atividade$q$, $q$Faleiro - Almoxarifado / Suprimentos e Movimentação de Cargas$q$, NULL, $q$Expedição de materiais$q$, $q$Entrega de materiais, por solicitação, no almoxarifado ou nos setores demandantes.$q$),
($q$PGRO$q$, $q$Faleiro — Almoxarifado e Logística$q$, 8, $q$atividade$q$, $q$Faleiro - Almoxarifado / Suprimentos e Movimentação de Cargas$q$, NULL, $q$Movimentação de Cargas$q$, $q$Movimentação de equipamentos$q$),
($q$PGRO$q$, $q$Operacional$q$, 1, $q$atribuicao$q$, $q$Operacional$q$, $q$Líder de Operações$q$, $q$Liderança e coordenação das atividades operacionais.$q$, NULL),
($q$PGRO$q$, $q$Operacional$q$, 2, $q$atribuicao$q$, $q$Operacional$q$, $q$Ajudante de Produção, 1/2 Oficial de Produção, Oficial de Produção e variações$q$, $q$Realizam a descontaminação, teste de estanqueidade e sinalização / pintura de equipamentos.$q$, NULL),
($q$PGRO$q$, $q$Operacional$q$, 3, $q$atribuicao$q$, $q$Descontaminação$q$, $q$Operador de Empilhadeira (Empresa Terceirizada)$q$, $q$Realizam a movimentação dos equipamentos no setor.$q$, NULL),
($q$PGRO$q$, $q$Operacional$q$, 4, $q$atividade$q$, $q$Operacional$q$, NULL, $q$Inpeção$q$, $q$Consiste no ato de verificar as condições iniciais dos equipamentos que passarão pelos processos operacionais$q$),
($q$PGRO$q$, $q$Operacional$q$, 5, $q$atividade$q$, $q$Descontaminação$q$, NULL, $q$Retirada de Resíduo$q$, $q$Ato de retirar os resíduos do interior dos tanques para outro recipiente dedicado$q$),
($q$PGRO$q$, $q$Operacional$q$, 6, $q$atividade$q$, $q$Descontaminação$q$, NULL, $q$Descontaminação Interna$q$, $q$Limpeza interna dos equipamentos$q$),
($q$PGRO$q$, $q$Operacional$q$, 7, $q$atividade$q$, $q$Descontaminação$q$, NULL, $q$Descontaminação Externa$q$, $q$Limpeza externa dos equipamentos$q$),
($q$PGRO$q$, $q$Operacional$q$, 8, $q$atividade$q$, $q$Movimentação de Cargas (Empresa Terceirizada)$q$, NULL, $q$Movimentação de Cargas$q$, $q$Atividade de movimentação dos equipamentos na linha de limpeza$q$),
($q$PGRO$q$, $q$Operacional$q$, 9, $q$atividade$q$, $q$Operacional$q$, NULL, $q$Trabalho em Altura$q$, $q$Acesso a parte superior dos equipamentos para a descontaminação e inspeção.$q$),
($q$PGRO$q$, $q$Operacional$q$, 10, $q$atividade$q$, $q$Teste de Estanqueidade$q$, NULL, $q$Teste de Estanqueidade$q$, $q$Teste de pressão dos equipamentos$q$),
($q$PGRO$q$, $q$Operacional$q$, 11, $q$atividade$q$, $q$Teste de Estanqueidade$q$, NULL, $q$Manutenção de válvula$q$, $q$Desmontagem, manutenção e instalação de válvulas$q$),
($q$PGRO$q$, $q$Operacional$q$, 12, $q$atividade$q$, $q$Sinalização / Pintura$q$, NULL, $q$Sinalização / Pintura$q$, $q$Sinalização / Pintura de equipamentos$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 1, $q$atribuicao$q$, $q$Operacional - Descontaminação de Tanques$q$, $q$Gerente Operacional e Lider de Operação$q$, $q$Supervisionar e coordenar as atividades relacionadas ao processo de limpeza dos tanques das embarcações.

Prover os recursos necessários para a continuidade do processo de limpeza.

Manter comunicação direta com os clientes para promover alimentação de todas as informações do processo, tanto para a equipe como cliente.$q$, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 2, $q$atribuicao$q$, NULL, $q$Operador de processos$q$, $q$Realizar as atividades de limpeza de tanques conforme planejamento.

Manter as ferramentas de trabalho em bom estado de conservação, higiene e limpeza.$q$, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 3, $q$atribuicao$q$, $q$QSMS$q$, $q$QSMS$q$, $q$Apoio aos processo relacionados ao QSMS, assim como coordenação de respostas à emergências.

Implementação da Gestão de Riscos.

Acompanhamento dos processos de autorização de atividades.$q$, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 4, $q$atribuicao$q$, $q$Operacional$q$, $q$Eletricista$q$, $q$Instalação e operação dos equipamentos elétricos da equipe.

Manutenção dos equipamentos elétricos.$q$, NULL),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 5, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Movimentação de Materiais e Equipamentos$q$, $q$Movimentação de equipamentos com guindaste / empilhadeira$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 6, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, NULL, $q$Movimentação Manual de Cargas$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 7, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Montagem, Desmontagem e Utilização de mangotes e tubulações$q$, $q$Montagem e Desmontagem de mangotes e tubulações manualmente$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 8, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Limpeza dos Tanques$q$, $q$Higienização dos Tanques$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 9, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Trabalho em Altura$q$, $q$Subida em equipamentos a partir de 2m.$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 10, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Trabalho em Espaço Confinado$q$, $q$Entrada nos tanques para realização e acompanhamento do processo de limpeza.$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 11, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Manipulação de Produtos Químicos$q$, $q$Processos relacionados a manipulaçãoi de produtos químicos durante a descontaminação de tanques.$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 12, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Retirada, Armazenamento e Desacarte de Resíduos$q$, $q$Processo relacionado a retirada e gestão de todos os resíduos de origem das atividades de Cleaning$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 13, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Resgate de Colaboradores$q$, $q$Operações de coordenação, planejamento e realização de resgate de colaboradores em espaço confinado.$q$),
($q$PGRO$q$, $q$Cleaning Services — DOME$q$, 14, $q$atividade$q$, $q$Limpeza dos Tanques (Cleaning)$q$, NULL, $q$Manutenção e instalação de equipoamentos elétricos e outros$q$, $q$Processos relacionados a montagem e funcionamento do layout de operações de limpeza e reparos em equipamentos$q$),
($q$PGRO$q$, $q$Logística$q$, 1, $q$atribuicao$q$, $q$Logística$q$, $q$Líder de Operações$q$, $q$Liderança e coordenação das atividades de Logística$q$, NULL),
($q$PGRO$q$, $q$Logística$q$, 2, $q$atribuicao$q$, $q$Logística$q$, $q$Operador de Empilhadeira (Empresa Terceirizada)$q$, $q$Suprem as necessidades de equipamentos na cadeia de operações e recebimento e expedição$q$, NULL),
($q$PGRO$q$, $q$Logística$q$, 3, $q$atribuicao$q$, $q$Logística$q$, $q$Ajudantes e variações$q$, $q$Realizam pequenas intervenções, como, montagem de eslingas, pintura refletiva, lubrificação e outros.$q$, NULL),
($q$PGRO$q$, $q$Logística$q$, 4, $q$atribuicao$q$, $q$Logística$q$, $q$Ajudante, 1/2 Oficial de Logística e variações$q$, $q$Recebimento e expedição de equipamentos$q$, NULL),
($q$PGRO$q$, $q$Logística$q$, 5, $q$atividade$q$, $q$Logística$q$, NULL, $q$Inpeção$q$, $q$Consiste no ato de inspecionar os equipamentos em processo de recebimento ou expedição$q$),
($q$PGRO$q$, $q$Logística$q$, 6, $q$atividade$q$, $q$Logística$q$, NULL, $q$Sinalização$q$, $q$Identificação dos equipamentos com a numeração, código do cliente e color code$q$),
($q$PGRO$q$, $q$Logística$q$, 7, $q$atividade$q$, $q$Logística$q$, NULL, $q$Movimentação de Cargas$q$, $q$Atividade de movimentação dos equipamentos$q$)
) AS v(sigla, titulo, ordem, tipo, setor, funcao, atividade, descricao)
JOIN risco_analises a ON a.sigla = v.sigla AND a.titulo = v.titulo
ON CONFLICT (analise_id, ordem) DO NOTHING;
