// SESMT — dimensionamento conforme a NR-4 (Anexo II, redação da Portaria MTP nº 2.318/2022).
// Fonte conferida no texto oficial (gov.br/trabalho-e-emprego) e em tabela de apoio com os mesmos valores.
// A coluna "aplicavel" do banco usa a mesma regra de OBRIGATORIEDADE_SESMT (veja a migração 20261201_sesmt_dimensionamento.sql).

export interface Sesmt {
  id: string;
  estabelecimento: string;
  cnpj: string | null;
  cnae: string;
  cnae_descricao: string | null;
  grau_risco: number;
  num_funcionarios: number;
  aplicavel: boolean;
  data_referencia: string;
  observacoes: string | null;
  created_at: string;
  updated_at: string;
}

export interface SesmtEvidencia {
  id: string;
  dimensionamento_id: string;
  nome: string;
  storage_path: string;
  mime: string | null;
  tamanho_bytes: number | null;
  created_at: string;
}

export const BUCKET_SESMT = 'sesmt-evidencias';

export const GRAUS_RISCO = [1, 2, 3, 4] as const;

/** Menor nº de trabalhadores a partir do qual o SESMT passa a ser exigido, por grau de risco. */
export const OBRIGATORIEDADE_SESMT: Record<number, number> = { 1: 501, 2: 501, 3: 101, 4: 50 };

export function sesmtAplicavel(gr: number, n: number): boolean {
  const minimo = OBRIGATORIEDADE_SESMT[gr];
  return minimo !== undefined && n >= minimo;
}

/** Quantos trabalhadores faltam para o SESMT passar a ser exigido (0 se já é). */
export function faltamParaSesmt(gr: number, n: number): number {
  const minimo = OBRIGATORIEDADE_SESMT[gr];
  return minimo === undefined ? 0 : Math.max(0, minimo - n);
}

export interface Profissionais {
  tecnico: string;      // Técnico de Segurança do Trabalho
  engenheiro: string;   // Engenheiro de Segurança do Trabalho
  enfermagem: string;   // Auxiliar/Técnico de Enfermagem do Trabalho
  enfermeiro: string;   // Enfermeiro do Trabalho
  medico: string;       // Médico do Trabalho
}

export const PROFISSIONAIS_ROTULO: Record<keyof Profissionais, string> = {
  tecnico: 'Técnico de Segurança do Trabalho',
  engenheiro: 'Engenheiro de Segurança do Trabalho',
  enfermagem: 'Auxiliar/Técnico de Enfermagem do Trabalho',
  enfermeiro: 'Enfermeiro do Trabalho',
  medico: 'Médico do Trabalho',
};

export interface Faixa {
  de: number;
  ate: number | null;   // null = sem teto
  rotulo: string;
  prof: Profissionais;
}

const N = '';              // não exigido
const P = (q: string) => `${q} (tempo parcial, mín. 3 h)`;
const E = (q: string) => `${q} (ou enfermeiro do trabalho em tempo parcial)`;
const f = (tecnico: string, engenheiro: string, enfermagem: string, enfermeiro: string, medico: string): Profissionais =>
  ({ tecnico, engenheiro, enfermagem, enfermeiro, medico });

/** Quadro II — faixas de 50 a 5.000 trabalhadores (acima de 5.000 a norma pede cálculo por grupo; a tela remete ao texto da NR-4). */
export const QUADRO_II: Record<number, Faixa[]> = {
  1: [
    { de: 50,   ate: 100,  rotulo: '50 a 100',      prof: f(N, N, N, N, N) },
    { de: 101,  ate: 250,  rotulo: '101 a 250',     prof: f(N, N, N, N, N) },
    { de: 251,  ate: 500,  rotulo: '251 a 500',     prof: f(N, N, N, N, N) },
    { de: 501,  ate: 1000, rotulo: '501 a 1.000',   prof: f('1', N, N, N, N) },
    { de: 1001, ate: 2000, rotulo: '1.001 a 2.000', prof: f('1', N, N, N, P('1')) },
    { de: 2001, ate: 3500, rotulo: '2.001 a 3.500', prof: f('1', P('1'), E('1'), N, P('1')) },
    { de: 3501, ate: 5000, rotulo: '3.501 a 5.000', prof: f('2', '1', '1', P('1'), '1') },
  ],
  2: [
    { de: 50,   ate: 100,  rotulo: '50 a 100',      prof: f(N, N, N, N, N) },
    { de: 101,  ate: 250,  rotulo: '101 a 250',     prof: f(N, N, N, N, N) },
    { de: 251,  ate: 500,  rotulo: '251 a 500',     prof: f(N, N, N, N, N) },
    { de: 501,  ate: 1000, rotulo: '501 a 1.000',   prof: f('1', N, N, N, N) },
    { de: 1001, ate: 2000, rotulo: '1.001 a 2.000', prof: f('1', P('1'), E('1'), N, P('1')) },
    { de: 2001, ate: 3500, rotulo: '2.001 a 3.500', prof: f('2', '1', E('1'), N, '1') },
    { de: 3501, ate: 5000, rotulo: '3.501 a 5.000', prof: f('5', '1', '1', '1', '1') },
  ],
  3: [
    { de: 50,   ate: 100,  rotulo: '50 a 100',      prof: f(N, N, N, N, N) },
    { de: 101,  ate: 250,  rotulo: '101 a 250',     prof: f('1', N, N, N, N) },
    { de: 251,  ate: 500,  rotulo: '251 a 500',     prof: f('2', N, N, N, N) },
    { de: 501,  ate: 1000, rotulo: '501 a 1.000',   prof: f('3', P('1'), N, N, P('1')) },
    { de: 1001, ate: 2000, rotulo: '1.001 a 2.000', prof: f('4', '1', E('1'), N, '1') },
    { de: 2001, ate: 3500, rotulo: '2.001 a 3.500', prof: f('6', '1', '1', '1', '1') },
    { de: 3501, ate: 5000, rotulo: '3.501 a 5.000', prof: f('8', '2', '1', '1', '2') },
  ],
  4: [
    { de: 50,   ate: 100,  rotulo: '50 a 100',      prof: f('1', N, N, N, N) },
    { de: 101,  ate: 250,  rotulo: '101 a 250',     prof: f('2', P('1'), N, N, P('1')) },
    { de: 251,  ate: 500,  rotulo: '251 a 500',     prof: f('3', P('1'), N, N, P('1')) },
    { de: 501,  ate: 1000, rotulo: '501 a 1.000',   prof: f('4', '1', E('1'), N, '1') },
    { de: 1001, ate: 2000, rotulo: '1.001 a 2.000', prof: f('5', '1', E('1'), N, '1') },
    { de: 2001, ate: 3500, rotulo: '2.001 a 3.500', prof: f('8', '2', '1', '1', '2') },
    { de: 3501, ate: 5000, rotulo: '3.501 a 5.000', prof: f('10', '3', '1', '1', '3') },
  ],
};

/** Faixa do Quadro II para o grau de risco e o nº de trabalhadores; null se estiver abaixo de 50 ou acima de 5.000. */
export function faixaSesmt(gr: number, n: number): Faixa | null {
  const faixas = QUADRO_II[gr];
  if (!faixas) return null;
  return faixas.find(x => n >= x.de && (x.ate === null || n <= x.ate)) ?? null;
}

export function acimaDoQuadro(n: number) {
  return n > 5000;
}

/** Profissionais exigidos (só os que a faixa pede), prontos para exibir. */
export function profissionaisExigidos(gr: number, n: number): { chave: keyof Profissionais; rotulo: string; qtd: string }[] {
  const faixa = faixaSesmt(gr, n);
  if (!faixa) return [];
  return (Object.keys(PROFISSIONAIS_ROTULO) as (keyof Profissionais)[])
    .filter(k => faixa.prof[k] !== '')
    .map(k => ({ chave: k, rotulo: PROFISSIONAIS_ROTULO[k], qtd: faixa.prof[k] }));
}

export const GR_DESCRICAO: Record<number, string> = {
  1: 'GR 1 · risco leve',
  2: 'GR 2 · risco médio-leve',
  3: 'GR 3 · risco médio-grave',
  4: 'GR 4 · risco grave',
};

export const GR_STYLE: Record<number, string> = {
  1: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  2: 'bg-lime-500/15 text-lime-300 border border-lime-500/30',
  3: 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
  4: 'bg-red-500/15 text-red-300 border border-red-500/30',
};

// ── CNAE / CNPJ ──────────────────────────────────────────────────────────────

/** Formata dígitos como CNAE 0000-0/00 (aceita colar com ou sem pontuação). */
export function mascaraCnae(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 7);
  if (d.length <= 4) return d;
  if (d.length === 5) return `${d.slice(0, 4)}-${d[4]}`;
  return `${d.slice(0, 4)}-${d[4]}/${d.slice(5)}`;
}

export const CNAE_RE = /^\d{4}-\d\/\d{2}$/;

/** Formata dígitos como CNPJ 00.000.000/0000-00. */
export function mascaraCnpj(v: string): string {
  const d = v.replace(/\D/g, '').slice(0, 14);
  let out = d.slice(0, 2);
  if (d.length > 2) out += `.${d.slice(2, 5)}`;
  if (d.length > 5) out += `.${d.slice(5, 8)}`;
  if (d.length > 8) out += `/${d.slice(8, 12)}`;
  if (d.length > 12) out += `-${d.slice(12)}`;
  return out;
}

export function cnpjValido(v: string): boolean {
  const d = v.replace(/\D/g, '');
  if (d.length !== 14 || /^(\d)\1+$/.test(d)) return false;
  const dv = (base: string) => {
    let soma = 0;
    let peso = base.length - 7;
    for (const c of base) {
      soma += Number(c) * peso--;
      if (peso < 2) peso = 9;
    }
    const r = soma % 11;
    return r < 2 ? 0 : 11 - r;
  };
  return dv(d.slice(0, 12)) === Number(d[12]) && dv(d.slice(0, 13)) === Number(d[13]);
}
