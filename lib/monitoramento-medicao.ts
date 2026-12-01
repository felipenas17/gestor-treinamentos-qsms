// Monitoramento e Medição — Plano de Monitoramento, Medição, Análise e Avaliação (ISO 9.1)
// Tipos, constantes e funções puras da tela. O banco guarda o plano; aqui só se organiza para mostrar.

export const AREAS_PLANO = ['Meio ambiente', 'Saúde e segurança', 'Legal e licenças', 'Qualidade e gestão'] as const;

export const GRUPOS_FREQUENCIA = ['Semanal', 'Mensal', 'Trimestral', 'Semestral', 'Anual', 'Quinquenal', 'Conforme definido'] as const;
export type GrupoFrequencia = (typeof GRUPOS_FREQUENCIA)[number];

/** Frequências que a planilha usa. Qualquer outro texto cai em "Conforme definido" e continua aparecendo por extenso. */
export const SUGESTOES_FREQUENCIA = GRUPOS_FREQUENCIA.filter(g => g !== 'Conforme definido');

/** Telas do portal onde o monitoramento pode acontecer (id da aba → nome no menu). */
export const TELAS_PORTAL: Record<string, string> = {
  'residuos-ete': 'Resíduos / ETE',
  'indicadores-ambientais': 'Indicadores Ambientais',
  'indicadores-qsms': 'Indicadores do QSMS',
  'acidentes-indicadores': 'TFCA / TFSA',
  'incidentes-registro': 'Incidentes',
  'doc-controle': 'Controle Documental',
  'obrigacoes-legais': 'Condicionantes',
  'requisitos-legais-grl': 'Requisitos Legais (GRL)',
  'programas-sst': 'Programas SST',
  'epi-epc': 'EPI / EPC',
  'nc-capa': 'RNC',
  'dashboard': 'Treinamentos',
  'certificados': 'Certificados',
  'matriz': 'Matriz de Treinamentos',
  'matriz-documentos': 'Matriz de Documentos',
  'procedimentos': 'Procedimentos & POPs',
  'sesmt': 'SESMT',
  'cipa': 'CIPA',
  'laaipr': 'LAAIPR',
  'plano-anual': 'Plano Geral Anual',
};

export interface ItemPlano {
  id: string;
  ordem: number;
  area: string;
  o_que_medir: string;
  frequencia: string | null;
  metodo_medicao: string | null;
  metodo_analise: string | null;
  quando_analisar: string | null;
  resultados: string | null;
  quando_avaliar: string | null;
  observacao: string | null;
  aplicavel: boolean;
  tela_id: string | null;
  indicador_codigos: string[];
}

export interface RevisaoPlano {
  id: string;
  numero: number;
  descricao: string;
  participantes: string | null;
  data: string | null;
}

export const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** "Mensal", "mensal " e "MENSAL" são o mesmo grupo; texto diferente de todos os grupos vira "Conforme definido". */
export function grupoFrequencia(freq: string | null | undefined): GrupoFrequencia {
  const t = semAcento((freq ?? '').trim());
  for (const g of SUGESTOES_FREQUENCIA) if (semAcento(g) === t) return g;
  return 'Conforme definido';
}

/** O texto da frequência só é repetido no cartão quando diz mais do que o nome do grupo. */
export const frequenciaPorExtenso = (freq: string | null | undefined): string | null => {
  const t = (freq ?? '').trim();
  return t && grupoFrequencia(t) === 'Conforme definido' ? t : null;
};

export const rotuloRevisao = (n: number) => String(n).padStart(2, '0');

const txt = (v: unknown): string | null => {
  if (v === null || v === undefined) return null;
  const s = String(v).trim();
  return s ? s : null;
};

export function normalizarItem(r: Record<string, unknown>): ItemPlano {
  return {
    id: String(r.id),
    ordem: Number(r.ordem ?? 0),
    area: String(r.area ?? 'Qualidade e gestão'),
    o_que_medir: String(r.o_que_medir ?? ''),
    frequencia: txt(r.frequencia),
    metodo_medicao: txt(r.metodo_medicao),
    metodo_analise: txt(r.metodo_analise),
    quando_analisar: txt(r.quando_analisar),
    resultados: txt(r.resultados),
    quando_avaliar: txt(r.quando_avaliar),
    observacao: txt(r.observacao),
    aplicavel: r.aplicavel !== false,
    tela_id: txt(r.tela_id),
    indicador_codigos: Array.isArray(r.indicador_codigos) ? (r.indicador_codigos as unknown[]).map(String) : [],
  };
}

export function normalizarRevisao(r: Record<string, unknown>): RevisaoPlano {
  return {
    id: String(r.id),
    numero: Number(r.numero ?? 0),
    descricao: String(r.descricao ?? ''),
    participantes: txt(r.participantes),
    data: txt(r.data),
  };
}

/** Texto curto para o histórico de revisões: uma linha, sem quebras. */
export const umaLinha = (s: string, max = 70) => {
  const t = s.replace(/\s+/g, ' ').trim();
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
};

export interface ResumoPlano {
  total: number;
  aplicaveis: number;
  naoAplicam: number;
  semTela: number;
  porFrequencia: Record<GrupoFrequencia, { total: number; naoAplicam: number }>;
}

export function resumirPlano(itens: ItemPlano[]): ResumoPlano {
  const porFrequencia = Object.fromEntries(GRUPOS_FREQUENCIA.map(g => [g, { total: 0, naoAplicam: 0 }])) as ResumoPlano['porFrequencia'];
  let naoAplicam = 0, semTela = 0;
  for (const i of itens) {
    const g = porFrequencia[grupoFrequencia(i.frequencia)];
    g.total += 1;
    if (!i.aplicavel) { g.naoAplicam += 1; naoAplicam += 1; }
    if (!i.tela_id) semTela += 1;
  }
  return { total: itens.length, aplicaveis: itens.length - naoAplicam, naoAplicam, semTela, porFrequencia };
}
