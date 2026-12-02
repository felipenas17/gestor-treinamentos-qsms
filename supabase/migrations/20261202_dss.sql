-- DSS (Diálogo Semanal de Segurança) — Treinamentos › DSS
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)
-- Plano anual de DSS (uma sessão por segunda-feira), listas de presença por equipe (FOR-TR-RCH-030-01) e controle de assiduidade.
-- Cria só o que é novo; não toca em employees, trainings, Matriz nem no Plano Geral Anual (o DSS tem plano próprio).
--   dss_sessoes    uma linha por DSS (data, tema, assunto, duração, instrutor, status)
--   dss_listas     as listas/equipes que assinam (Administrativo, Operacional, Fracionamento, ...), com o local impresso
--   dss_membros    quem consta em cada lista (colaborador do cadastro ou nome livre) e o setor impresso
--   dss_presencas  presença de cada membro em cada sessão (Presente / Ausente / Férias / Justificado)
--   dss_config     dados do formulário impresso (código, revisão, título)
-- Carga inicial: plano de 2027 (52 segundas; 16/11 no lugar de 15/11, feriado) e as listas dos formulários enviados.

CREATE TABLE IF NOT EXISTS dss_sessoes (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  data date NOT NULL,
  tema text NOT NULL CHECK (tema IN ('QSMS', 'SST', 'SO', 'MA')),
  assunto text NOT NULL,
  responsavel text NOT NULL DEFAULT 'QSMS',
  duracao_minutos integer NOT NULL DEFAULT 30 CHECK (duracao_minutos > 0 AND duracao_minutos <= 1440),
  instrutor text NOT NULL DEFAULT 'José Hugo Corrêa',
  conteudo text,                              -- conteúdo programático impresso (um item por linha); vazio = imprime o assunto
  status text NOT NULL DEFAULT 'Planejado' CHECK (status IN ('Planejado', 'Realizado', 'Cancelado')),
  observacoes text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dss_listas (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  nome text NOT NULL UNIQUE,
  local text NOT NULL DEFAULT 'MC',
  ordem integer NOT NULL DEFAULT 0,
  ativa boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dss_membros (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  lista_id uuid NOT NULL REFERENCES dss_listas(id) ON DELETE CASCADE,
  employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,   -- vazio = nome digitado, fora do cadastro
  nome text NOT NULL,
  setor text,
  ordem integer NOT NULL DEFAULT 0,
  ativo boolean NOT NULL DEFAULT true,                              -- quem saiu fica inativo (o histórico de presença não se perde)
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS dss_presencas (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  sessao_id uuid NOT NULL REFERENCES dss_sessoes(id) ON DELETE CASCADE,
  membro_id uuid NOT NULL REFERENCES dss_membros(id) ON DELETE CASCADE,
  situacao text NOT NULL CHECK (situacao IN ('Presente', 'Ausente', 'Férias', 'Justificado')),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (sessao_id, membro_id)
);

CREATE TABLE IF NOT EXISTS dss_config (
  chave text PRIMARY KEY,
  valor jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_dss_sessoes_data ON dss_sessoes (data);
CREATE INDEX IF NOT EXISTS idx_dss_membros_lista ON dss_membros (lista_id, ordem);
CREATE INDEX IF NOT EXISTS idx_dss_membros_employee ON dss_membros (employee_id);
CREATE INDEX IF NOT EXISTS idx_dss_presencas_membro ON dss_presencas (membro_id);

CREATE OR REPLACE FUNCTION dss_set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = pg_catalog, public
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

CREATE OR REPLACE TRIGGER trg_dss_sessoes_upd BEFORE UPDATE ON dss_sessoes FOR EACH ROW EXECUTE FUNCTION dss_set_updated_at();
CREATE OR REPLACE TRIGGER trg_dss_listas_upd BEFORE UPDATE ON dss_listas FOR EACH ROW EXECUTE FUNCTION dss_set_updated_at();
CREATE OR REPLACE TRIGGER trg_dss_presencas_upd BEFORE UPDATE ON dss_presencas FOR EACH ROW EXECUTE FUNCTION dss_set_updated_at();
CREATE OR REPLACE TRIGGER trg_dss_config_upd BEFORE UPDATE ON dss_config FOR EACH ROW EXECUTE FUNCTION dss_set_updated_at();

ALTER TABLE dss_sessoes ENABLE ROW LEVEL SECURITY;
ALTER TABLE dss_listas ENABLE ROW LEVEL SECURITY;
ALTER TABLE dss_membros ENABLE ROW LEVEL SECURITY;
ALTER TABLE dss_presencas ENABLE ROW LEVEL SECURITY;
ALTER TABLE dss_config ENABLE ROW LEVEL SECURITY;

-- mesmo padrão das demais telas (acesso aberto; as regras de quem acessa o quê entram na fase de login)
CREATE POLICY allow_all_dss_sessoes ON dss_sessoes FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_dss_listas ON dss_listas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_dss_membros ON dss_membros FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_dss_presencas ON dss_presencas FOR ALL USING (true) WITH CHECK (true);
CREATE POLICY allow_all_dss_config ON dss_config FOR ALL USING (true) WITH CHECK (true);

-- ── Carga inicial ──
INSERT INTO dss_config (chave, valor) VALUES
  ('formulario', jsonb_build_object(
    'codigo', 'FOR-TR-RCH-030-01',
    'titulo', 'Lista de Presença de Treinamento',
    'data', '10/06/16',
    'revisao', 'R01',
    'titulo_treinamento', 'DSS – Diálogo Semanal de Segurança'
  ))
ON CONFLICT (chave) DO NOTHING;

INSERT INTO dss_listas (nome, local, ordem) VALUES
  ('Administrativo', 'MC', 1),
  ('Adm. Operacional', 'MC', 2),
  ('Operacional', 'MC', 3),
  ('Fracionamento', 'MC', 4),
  ('FAM', 'MC', 5),
  ('Logística', 'MC', 6),
  ('Assistência Técnica', 'MC', 7),
  ('Brascabo', 'MC', 8),
  ('Duque de Caxias', 'DCX', 9)
ON CONFLICT (nome) DO NOTHING;

-- Quem consta em cada lista, como nos formulários enviados (grafia dos setores padronizada). O vínculo com o cadastro
-- de colaboradores só é feito quando o nome bate exatamente (sem acento / maiúscula) com um único colaborador.
WITH v(lista, ordem, nome, setor) AS (VALUES
  ('Administrativo', 1, 'Elenilson Goncalves Ribeiro', 'Suprimentos'),
  ('Administrativo', 2, 'Felippe Brandao Gomes da Silva', 'Suprimentos'),
  ('Administrativo', 3, 'Matheus Pereira Silva', 'Suprimentos'),
  ('Administrativo', 4, 'Sharyele Rejane Goncalves das Chagas', 'Suprimentos'),
  ('Administrativo', 5, 'Ana Luiza Dias Rufino', 'Jovem Aprendiz'),
  ('Administrativo', 6, 'Eliane Vitoria Martins Domingues', 'Jovem Aprendiz'),
  ('Administrativo', 7, 'Isabelly Cristina Mota da Costa', 'Jovem Aprendiz'),
  ('Administrativo', 8, 'Haiane Dias dos Santos Cesário', 'Jovem Aprendiz'),
  ('Administrativo', 9, 'Sabrina Galdina da Silva', 'Jovem Aprendiz'),
  ('Administrativo', 10, 'Diogo Mendes Sermoud', 'QSMS'),
  ('Administrativo', 11, 'Italo Faturine Infante', 'QSMS'),
  ('Administrativo', 12, 'Jose Hugo Duarte Correa', 'QSMS'),
  ('Administrativo', 13, 'Kleber Nogueira Borges', 'QSMS'),
  ('Administrativo', 14, 'Luiz Felipe Nascimento da Silva', 'QSMS'),
  ('Administrativo', 15, 'Caroline de Sousa Meireles', 'Controladoria'),
  ('Administrativo', 16, 'Joseli Flausino Rodrigues Abreu', 'Controladoria'),
  ('Administrativo', 17, 'Juliana de Jesus dos Santos', 'Controladoria'),
  ('Administrativo', 18, 'Michele Santana Pierrout', 'Controladoria'),
  ('Administrativo', 19, 'Ricardo Ramos Barros', 'Controladoria'),
  ('Administrativo', 20, 'Filipe Carvalho de Oliveira', 'Comercial'),
  ('Administrativo', 21, 'Izabel Cascardi Crispim', 'Comercial'),
  ('Administrativo', 22, 'Luana da Silva Oliveira', 'Comercial'),
  ('Administrativo', 23, 'Lucas Santos Brasil da Silva', 'Comercial'),
  ('Administrativo', 24, 'Marcio de Matos Souza', 'Comercial'),
  ('Administrativo', 25, 'Selita da Costa Alves', 'Comercial'),
  ('Administrativo', 26, 'Bruno Isis Cirilo de Medeiros', 'CS'),
  ('Administrativo', 27, 'Izaltino Honório Oliveria Neto', 'Manutenção'),
  ('Administrativo', 28, 'Luana da Silva Fidelis', 'G&G'),
  ('Administrativo', 29, 'Wallace Gregorio', 'Manutenção'),
  ('Administrativo', 30, 'Ulisses Barreto Ivanov', 'Manutenção'),
  ('Administrativo', 31, 'Dayana Maia', 'ADM'),
  ('Administrativo', 32, 'Nyvea Sigmaringa', 'ADM'),
  ('Administrativo', 33, 'Romário Alves', 'ADM'),
  ('Adm. Operacional', 1, 'Sarah Chagas dos Santos', 'Administração Produção'),
  ('Adm. Operacional', 2, 'Sarah Ferreira Henrique', 'Administração Produção'),
  ('Adm. Operacional', 3, 'Rodrigo Cardoso', 'Administração Produção'),
  ('Adm. Operacional', 4, 'Abner França', 'Administração Produção'),
  ('Adm. Operacional', 5, 'Wanderson Daudt', 'Assis. Técnica'),
  ('Adm. Operacional', 6, 'Rafael Brito', 'Logística'),
  ('Adm. Operacional', 7, 'Yago Mascarenhas', 'Op.'),
  ('Operacional', 1, 'Luis Otavio Bernardo Moura', 'Op.'),
  ('Operacional', 2, 'Nicollas Malavazi de Lima', 'Op.'),
  ('Operacional', 3, 'Francislei Pires de Mendonça', 'Op.'),
  ('Operacional', 4, 'Lucas dos Santos', 'Op.'),
  ('Operacional', 5, 'Ronald Tadeu da Cruz Almeida Filho', 'Op.'),
  ('Operacional', 6, 'Jocimar Ribeiro', 'Op.'),
  ('Operacional', 7, 'Raoni Valente', 'Op.'),
  ('Operacional', 8, 'Yago Mascarenhas', 'Op.'),
  ('Operacional', 9, 'Carlos Alberto', 'Op.'),
  ('Operacional', 10, 'Ítalo Rezende', 'Master'),
  ('Operacional', 11, 'Marcello Junger', 'Master'),
  ('Operacional', 12, 'João Victor Clem', 'Master'),
  ('Operacional', 13, 'Egnaldo Machado', 'Master'),
  ('Operacional', 14, 'Jorge Monteiro', 'Master'),
  ('Operacional', 15, 'Daniel Noronha', 'Master'),
  ('Operacional', 16, 'João Pedro Marinho', 'Master'),
  ('Operacional', 17, 'Michel Otávio', 'Master'),
  ('Operacional', 18, 'Jonathas Mota', 'FAM'),
  ('Operacional', 19, 'Michael S. Silva', 'Master'),
  ('Operacional', 20, 'Wellington Xavier', 'Master'),
  ('Operacional', 21, 'Ney Marcio Braga', 'Master'),
  ('Operacional', 22, 'Theo Corrêa Amaro', 'Master'),
  ('Operacional', 23, 'Victor Hugo Pinheiro', 'Op.'),
  ('Operacional', 24, 'Jhonatas dos Santos', 'Master'),
  ('Fracionamento', 1, 'Israel Lima Ferreira', 'Fracionamento'),
  ('Fracionamento', 2, 'Luis Fabiano Carvalho Cunha', 'Fracionamento'),
  ('Fracionamento', 3, 'Robson Valerio Hercules', 'Fracionamento'),
  ('Fracionamento', 4, 'Felix de Souza Goncalves', 'Fracionamento'),
  ('Fracionamento', 5, 'Clayton Santos do Nascimento', 'Fracionamento'),
  ('Fracionamento', 6, 'Fabiano Martins de Souza', 'Fracionamento'),
  ('Fracionamento', 7, 'Abner França', 'Fracionamento'),
  ('Fracionamento', 8, 'Douglas Ferreira', 'Fracionamento / FAM'),
  ('Fracionamento', 9, 'Aldemir Garbino Corrêa', 'Fracionamento / FAM'),
  ('Logística', 1, 'Alex Rodrigues Ibarra', 'Logística'),
  ('Logística', 2, 'Carlos Alberto Lourenco', 'Logística'),
  ('Logística', 3, 'Dayana dos Santos Maia', 'Logística'),
  ('Logística', 4, 'Joao Lucas Barbosa Martins', 'Logística'),
  ('Logística', 5, 'Jocimar Goncalves Ribeiro', 'Logística'),
  ('Logística', 6, 'Jonathan Santos Ferreira Dias', 'Logística'),
  ('Logística', 7, 'Jose Carlos Neves Firmino', 'Logística'),
  ('Logística', 8, 'Lucas Silveira de Oliveira Souza', 'Logística'),
  ('Logística', 9, 'Nivea Paula Alzemand Sigmaringa', 'Logística'),
  ('Logística', 10, 'Samuel Furtado de Paulo', 'Logística'),
  ('Logística', 11, 'Luan Elizeu Couto da Silva', 'Logística'),
  ('Assistência Técnica', 1, 'Altair da Conceição Filho', 'Assistência Técnica'),
  ('Assistência Técnica', 2, 'Geilson Chiaretti Guimaraes', 'Assistência Técnica'),
  ('Assistência Técnica', 3, 'Igor Santos Sebastião', 'Assistência Técnica'),
  ('Assistência Técnica', 4, 'Jerlem Max Chiaretti Guimaraes', 'Assistência Técnica'),
  ('Assistência Técnica', 5, 'Jhony Roger Ferreira Aguiar', 'Assistência Técnica'),
  ('Assistência Técnica', 6, 'José Elias Lopes Rodrigues', 'Assistência Técnica'),
  ('Assistência Técnica', 7, 'Leandro Chagas Batista Junior', 'Assistência Técnica'),
  ('Assistência Técnica', 8, 'Luciano Moura Ramos', 'Assistência Técnica'),
  ('Assistência Técnica', 9, 'Moises Pinto Machado', 'Assistência Técnica'),
  ('Assistência Técnica', 10, 'Rhuan Carlos Venancio Soares', 'Assistência Técnica'),
  ('Assistência Técnica', 11, 'Rodrigo da Silva Abreu', 'Assistência Técnica'),
  ('Brascabo', 1, 'Mayan de Souza Arantes', 'Brascabo'),
  ('Brascabo', 2, 'Rafael Lima de Andrade', 'Brascabo'),
  ('Brascabo', 3, 'Ramon Fiúza', 'Brascabo'),
  ('Brascabo', 4, 'Valdair Cordeiro da Silva', 'Brascabo'),
  ('Brascabo', 5, 'Yasmim Marinho de Mendonça Soares', 'Brascabo'),
  ('Duque de Caxias', 1, 'Cláudio Viana', 'Op. DCX'),
  ('Duque de Caxias', 2, 'Dejair Souza', 'Op. DCX'),
  ('Duque de Caxias', 3, 'Edney Caetano', 'Op. DCX'),
  ('Duque de Caxias', 4, 'Gil Lourenço', 'Op. DCX'),
  ('Duque de Caxias', 5, 'Jonathan Santos', 'Op. DCX')
),
emp AS (
  SELECT id, lower(translate(name, 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç', 'AAAAAEEEEIIIIOOOOOUUUUCaaaaaeeeeiiiiooooouuuuc')) AS n FROM employees
),
unico AS (
  SELECT n, (array_agg(id))[1] AS id FROM emp GROUP BY n HAVING count(*) = 1
)
INSERT INTO dss_membros (lista_id, employee_id, nome, setor, ordem)
SELECT l.id, u.id, v.nome, v.setor, v.ordem
FROM v
JOIN dss_listas l ON l.nome = v.lista
LEFT JOIN unico u ON u.n = lower(translate(v.nome, 'ÁÀÂÃÄÉÈÊËÍÌÎÏÓÒÔÕÖÚÙÛÜÇáàâãäéèêëíìîïóòôõöúùûüç', 'AAAAAEEEEIIIIOOOOOUUUUCaaaaaeeeeiiiiooooouuuuc'))
WHERE NOT EXISTS (SELECT 1 FROM dss_membros m WHERE m.lista_id = l.id);

-- Plano anual de 2027: uma sessão por segunda-feira, no mesmo ritmo do cronograma atual (mês a mês).
INSERT INTO dss_sessoes (data, tema, assunto, duracao_minutos)
SELECT v.data, v.tema, v.assunto, v.duracao
FROM (VALUES
  ('2027-01-04'::date, 'QSMS', 'Saúde - Cuidados com o Verão', 30),
  ('2027-01-11'::date, 'SO', 'Janeiro Branco - Depressão', 30),
  ('2027-01-18'::date, 'SST', 'Regras de Ouro', 30),
  ('2027-01-25'::date, 'QSMS', 'Política de QSMS e Objetivos e Metas', 30),
  ('2027-02-01'::date, 'SST', 'NR 06 - Equipamento de Proteção Individual e Coletivo', 120),
  ('2027-02-08'::date, 'SO', 'Saúde e Segurança na Manipulação de Produtos Químicos', 120),
  ('2027-02-15'::date, 'SST', 'NR 33 - Segurança em Espaço Confinado', 60),
  ('2027-02-22'::date, 'SST', 'NR 35 - Segurança no Trabalho em Altura', 60),
  ('2027-03-01'::date, 'SST', 'NR 11 - Segurança na Movimentação de Cargas', 30),
  ('2027-03-08'::date, 'SST', 'Plano de Emergência', 30),
  ('2027-03-15'::date, 'SST', 'Incidentes: resultados e metodologia de investigação', 30),
  ('2027-03-22'::date, 'SST', 'NR 17 - Ergonomia', 30),
  ('2027-03-29'::date, 'SST', 'Gestão de Riscos (LAAIPR, Análise de Risco, PT e PET)', 30),
  ('2027-04-05'::date, 'SST', 'NR 12 - Saúde e Segurança em Máquinas e Equipamentos', 30),
  ('2027-04-12'::date, 'MA', 'PGRS, Coleta seletiva e EPI''s', 30),
  ('2027-04-19'::date, 'SST', 'NR 34 - Trabalho a quente / Pare, pense e Prossiga', 30),
  ('2027-04-26'::date, 'MA', 'Programa 5S', 30),
  ('2027-05-03'::date, 'SST', 'Regras de Ouro', 30),
  ('2027-05-10'::date, 'SST', 'NR 20 - Segurança na Manipulação de Inflamáveis e Combustíveis', 30),
  ('2027-05-17'::date, 'SST', 'Segurança na utilização de ferramentas manuais', 60),
  ('2027-05-24'::date, 'SST', 'Proteção respiratória X Riscos Ocupacionais', 30),
  ('2027-05-31'::date, 'MA', 'Movimentos repetitivos (LER / DORT)', 30),
  ('2027-06-07'::date, 'MA', 'Gestão de Resíduos - Coleta Seletiva', 30),
  ('2027-06-14'::date, 'SO', 'Campanha de Álcool, Drogas e Tabagismo', 30),
  ('2027-06-21'::date, 'SST', 'Os 3 P''s da Segurança (PARE, PENSE e Prossiga)', 30),
  ('2027-06-28'::date, 'SST', 'Riscos e Impactos com produtos químicos', 30),
  ('2027-07-05'::date, 'SST', 'Ato e Comportamento Seguro - Cultura de Segurança', 30),
  ('2027-07-12'::date, 'SST', 'Regras de Ouro', 30),
  ('2027-07-19'::date, 'SST', 'Animais Peçonhentos', 30),
  ('2027-07-26'::date, 'SST', 'Indicadores de SSMA', 30),
  ('2027-08-02'::date, 'SO', 'Primeiros Socorros', 30),
  ('2027-08-09'::date, 'SO', 'Saúde do Trabalhador - Hipertensão, Diabetes e outros', 30),
  ('2027-08-16'::date, 'SO', 'Saúde Bucal', 30),
  ('2027-08-23'::date, 'SO', 'Alimentação Saudável', 30),
  ('2027-08-30'::date, 'SO', 'Práticas de Saúde e Atividades para o Bem Estar', 30),
  ('2027-09-06'::date, 'SST', 'NR 11 - Segurança na Movimentação de Cargas', 30),
  ('2027-09-13'::date, 'SST', 'NR 35 - Segurança no Trabalho em Altura', 30),
  ('2027-09-20'::date, 'SST', 'Segurança no Transito', 30),
  ('2027-09-27'::date, 'SST', 'Setembro Amarelo: Mês de Prevenção ao Suicídio', 30),
  ('2027-10-04'::date, 'SST', 'Gestão de Riscos (LAAIPR, Análise de Risco, PT e PET)', 30),
  ('2027-10-11'::date, 'SST', 'NR 33 - Segurança em Espaço Confinado', 30),
  ('2027-10-18'::date, 'SST', 'NR 06 - Equipamento de Proteção Individual e Coletivo', 30),
  ('2027-10-25'::date, 'SST', 'Plano de Emergência', 30),
  ('2027-11-01'::date, 'SST', 'Segurança das Mãos', 30),
  ('2027-11-08'::date, 'QSMS', 'Pilares da Cultura X Cultura de Segurança', 30),
  ('2027-11-16'::date, 'SO', 'Saúde Mental', 30),
  ('2027-11-22'::date, 'SST', 'Top 5 Regras de Ouro', 30),
  ('2027-11-29'::date, 'QSMS', 'Uso de celulares', 30),
  ('2027-12-06'::date, 'SST', 'Uso de adornos', 30),
  ('2027-12-13'::date, 'SST', 'Ato e condição de segurança', 30),
  ('2027-12-20'::date, 'SST', 'Resultados de SSMA 2027', 30),
  ('2027-12-27'::date, 'SST', 'Resultados de SSMA 2027', 30)
) AS v(data, tema, assunto, duracao)
WHERE NOT EXISTS (SELECT 1 FROM dss_sessoes WHERE data >= '2027-01-01' AND data < '2028-01-01');
