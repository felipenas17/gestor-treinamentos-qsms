// Indicadores do QSMS (FOR-TR-SMS-005-02) — tipos e regras de cálculo.
// Tabelas: indicadores, indicadores_resultados, indicadores_analises, indicadores_acoes
// (supabase/migrations/20261201_indicadores_qsms.sql).
// O trimestre, a tendência e o status (dentro/fora da meta) NÃO ficam gravados: são calculados aqui na hora,
// a partir dos números de cada mês.

export type Sentido = 'maior' | 'menor';

export interface Campo { chave: string; rotulo: string; unidade?: string }

export type Calculo =
  | { tipo: 'razao_pct'; num: string[]; den: string[] }
  | { tipo: 'soma'; campos: string[] }
  | { tipo: 'media'; campos: string[] };

export interface Indicador {
  id: string;
  ordem: number;
  codigo: string;
  nome: string;
  area: string;
  responsavel: string | null;
  objetivo: string | null;
  sobre: string | null;
  metodologia: string | null;
  data_monitoramento: string | null;
  principais_acoes: string | null;
  periodicidade: 'mensal' | 'anual';
  unidade: string | null;
  casas_decimais: number;
  valor_rotulo: string | null;
  sentido: Sentido;
  meta: number | null;
  meta_texto: string | null;
  meta_variavel: boolean;
  meta_reducao_pct: number | null;
  campos: Campo[];
  calculo: Calculo | null;
  link_tela: string | null;
  observacao: string | null;
  ativo: boolean;
}

export interface Resultado {
  id: string;
  indicador_id: string;
  ano: number;
  mes: number; // 1-12; 0 = resultado do ano
  valor: number | null;
  meta_periodo: number | null;
  detalhe: Record<string, number | null>;
  observacao: string | null;
  enviado_por: string | null;
  updated_at?: string | null;
}

export interface Analise {
  id: string;
  indicador_id: string;
  ano: number;
  trimestre: number;
  analise: string | null;
  causas: string | null;
  tendencia: string | null;
  sem_medicao: boolean;
  enviado_por: string | null;
  updated_at?: string | null;
}

export const STATUS_ACAO = ['Pendente', 'Em andamento', 'Concluída', 'Cancelada'] as const;
export type StatusAcao = (typeof STATUS_ACAO)[number];

export interface Acao {
  id: string;
  indicador_id: string;
  ano: number;
  trimestre: number;
  acao: string;
  prazo: string | null;
  responsavel: string | null;
  status: StatusAcao;
}

/** Em quantos dias após o fim do trimestre os gestores precisam ter enviado os indicadores. */
export const PRAZO_ENVIO_DIAS = 15;

export const AREAS_ORDEM = ['Comercial', 'Operação', 'Compras', 'Almoxarifado', 'Recursos Humanos', 'QSMS', 'Cleaning'];

export const MESES = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
export const MESES_CURTOS = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];

// ── Datas ────────────────────────────────────────────────────────────────────
const p2 = (n: number) => String(n).padStart(2, '0');

export function hojeSP(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export function addDias(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function fmtData(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [a, m, d] = iso.slice(0, 10).split('-');
  return `${d}/${m}/${a}`;
}

export const trimestreDoMes = (mes: number) => Math.ceil(mes / 3);
export const mesesDoTrimestre = (t: number) => [3 * t - 2, 3 * t - 1, 3 * t];
export const inicioTrimestre = (ano: number, t: number) => `${ano}-${p2(3 * t - 2)}-01`;
export function fimTrimestre(ano: number, t: number): string {
  return new Date(Date.UTC(ano, 3 * t, 0)).toISOString().slice(0, 10);
}
export const prazoEnvio = (ano: number, t: number) => addDias(fimTrimestre(ano, t), PRAZO_ENVIO_DIAS);
export const rotuloTri = (ano: number, t: number) => `${t}º tri/${ano}`;
export const rotuloTriCurto = (ano: number, t: number) => `${t}T/${String(ano).slice(2)}`;

/** Trimestre mais recente que já terminou (é o que os gestores precisam ter enviado). */
export function trimestreFechado(hoje: string): { ano: number; tri: number } {
  const ano = Number(hoje.slice(0, 4));
  for (let t = 4; t >= 1; t--) if (fimTrimestre(ano, t) < hoje) return { ano, tri: t };
  return { ano: ano - 1, tri: 4 };
}

// ── Números ──────────────────────────────────────────────────────────────────
const SEM_UNIDADE = new Set(['nota', 'índice', 'ICS', 'TFCA', 'TFSA']);

export function fmtNum(v: number | null | undefined, casas: number): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  return v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas });
}

/** Valor com a unidade do indicador (R$ 214.667 · 99,43% · 159.845 L · 817). */
export function fmtValor(ind: Pick<Indicador, 'unidade' | 'casas_decimais'>, v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const n = fmtNum(v, ind.casas_decimais);
  const u = ind.unidade;
  if (!u || SEM_UNIDADE.has(u)) return n;
  if (u === '%') return `${n}%`;
  if (u === 'R$') return `R$ ${n}`;
  return `${n} ${u}`;
}

/** Média de trimestre: indicador de contagem (0 casas) com média fracionada ganha 1 casa, para não esconder 3,7 atrás de "4". */
export function fmtMedia(ind: Pick<Indicador, 'unidade' | 'casas_decimais'>, v: number | null | undefined): string {
  if (v === null || v === undefined || !Number.isFinite(v)) return '—';
  const casas = ind.casas_decimais === 0 && Math.abs(v) < 100 && !Number.isInteger(v) ? 1 : ind.casas_decimais;
  return fmtValor({ unidade: ind.unidade, casas_decimais: casas }, v);
}

/** Valor para eixos/gráficos: abrevia números grandes (R$ 270 mil, 216 mil). */
export function fmtCompacto(v: number): string {
  const a = Math.abs(v);
  if (a >= 1_000_000) return `${(v / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 })} mi`;
  if (a >= 10_000) return `${(v / 1000).toLocaleString('pt-BR', { maximumFractionDigits: 0 })} mil`;
  return v.toLocaleString('pt-BR', { maximumFractionDigits: a < 1 ? 3 : a < 100 ? 1 : 0 });
}

/** Texto digitado → número. vazio = null · inválido = undefined. Aceita 1.234,5 · 1234,5 · 3.52 · 159.845 */
export function parseNumero(txt: string, casas = 0): number | null | undefined {
  const s = txt.trim().replace(/\s/g, '');
  if (s === '') return null;
  let t: string;
  if (s.includes(',')) t = s.replace(/\./g, '').replace(',', '.');
  else if (casas < 3 && /^[1-9]\d{0,2}(\.\d{3})+$/.test(s)) t = s.replace(/\./g, '');
  else t = s;
  if (!/^-?\d+(\.\d+)?$/.test(t)) return undefined;
  const n = Number(t);
  return Number.isFinite(n) ? n : undefined;
}

/** número → texto para campo de digitação (vírgula decimal, sem separador de milhar) */
export const paraInput = (v: number | null | undefined): string =>
  v === null || v === undefined ? '' : String(v).replace('.', ',');

const arred = (v: number, casas: number) => Math.round(v * 10 ** casas) / 10 ** casas;

/** Número principal calculado a partir dos campos de apoio (ex.: faturamento realizado ÷ budget). */
export function calcularValor(ind: Pick<Indicador, 'calculo'>, d: Record<string, number | null | undefined>): number | null {
  const c = ind.calculo;
  if (!c) return null;
  const num = (k: string) => (typeof d[k] === 'number' && Number.isFinite(d[k] as number) ? (d[k] as number) : null);
  const todos = (ks: string[]) => ks.every(k => num(k) !== null);
  const soma = (ks: string[]) => ks.reduce((s, k) => s + (num(k) ?? 0), 0);
  if (c.tipo === 'razao_pct') {
    if (!todos(c.num) || !todos(c.den)) return null;
    const den = soma(c.den);
    return den === 0 ? null : arred((soma(c.num) / den) * 100, 2);
  }
  const presentes = c.campos.filter(k => num(k) !== null);
  if (presentes.length === 0) return null;
  if (c.tipo === 'soma') return arred(soma(presentes), 2);
  return arred(soma(presentes) / presentes.length, 2);
}

// ── Meta e status ────────────────────────────────────────────────────────────
export type StatusMeta = 'ok' | 'atencao' | 'fora' | 'sem-meta' | 'sem-dados' | 'sem-base';

export const STATUS_META_INFO: Record<StatusMeta, { rotulo: string; classes: string; ponto: string }> = {
  ok:          { rotulo: 'Dentro da meta', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', ponto: 'bg-emerald-500' },
  atencao:     { rotulo: 'Atenção',        classes: 'bg-amber-50 text-amber-700 border-amber-200',       ponto: 'bg-amber-500' },
  fora:        { rotulo: 'Fora da meta',   classes: 'bg-red-50 text-red-700 border-red-200',             ponto: 'bg-red-500' },
  'sem-meta':  { rotulo: 'Sem meta',       classes: 'bg-slate-50 text-slate-500 border-slate-200',       ponto: 'bg-slate-300' },
  'sem-dados': { rotulo: 'Sem dados',      classes: 'bg-slate-50 text-slate-500 border-slate-200',       ponto: 'bg-slate-300' },
  'sem-base':  { rotulo: 'Sem base',       classes: 'bg-slate-50 text-slate-500 border-slate-200',       ponto: 'bg-slate-300' },
};

/** "Atenção" = ficou fora da meta por até 1% dela. */
export function statusMeta(ind: Pick<Indicador, 'sentido'>, valor: number | null, meta: number | null): StatusMeta {
  if (valor === null) return 'sem-dados';
  if (meta === null) return 'sem-meta';
  const ok = ind.sentido === 'maior' ? valor >= meta : valor <= meta;
  if (ok) return 'ok';
  if (meta === 0) return 'fora';
  return Math.abs(valor - meta) / Math.abs(meta) <= 0.01 ? 'atencao' : 'fora';
}

/** Meta de redução (ex.: 5% menos RNCs que no trimestre anterior). */
export function statusReducao(valor: number | null, anterior: number | null, pct: number): StatusMeta {
  if (valor === null) return 'sem-dados';
  if (anterior === null) return 'sem-base';
  return valor <= anterior * (1 - pct / 100) ? 'ok' : 'fora';
}

/** Meta em texto curto: ≥ 100% · ≤ 0,042 kg/kg · −5% vs tri anterior · Orçado mês a mês */
export function fmtMeta(ind: Indicador): string {
  if (ind.meta_reducao_pct !== null) return `−${fmtNum(ind.meta_reducao_pct, 0)}% vs tri anterior`;
  if (ind.meta_variavel && ind.meta === null) return 'Orçado mês a mês';
  if (ind.meta === null) return 'Sem meta';
  return `${ind.sentido === 'maior' ? '≥' : '≤'} ${fmtValor(ind, ind.meta)}`;
}

// ── Séries e trimestres ──────────────────────────────────────────────────────
export interface Ponto { ano: number; mes: number; valor: number; meta: number | null }

const resultadoMes = (res: Resultado[], ano: number, mes: number) => res.find(r => r.ano === ano && r.mes === mes);

/** Pontos com número, em ordem do tempo. Mensal: meses 1-12. Anual: resultado do ano (mes 0). */
export function pontosDoIndicador(ind: Indicador, res: Resultado[], ateAno?: number): Ponto[] {
  const anual = ind.periodicidade === 'anual';
  return res
    .filter(r => (anual ? r.mes === 0 : r.mes >= 1) && r.valor !== null && (ateAno === undefined || r.ano <= ateAno))
    .map(r => ({ ano: r.ano, mes: r.mes, valor: Number(r.valor), meta: ind.meta_variavel ? (r.meta_periodo === null ? null : Number(r.meta_periodo)) : ind.meta }))
    .sort((a, b) => a.ano - b.ano || a.mes - b.mes);
}

export interface Trim {
  tri: number;
  valor: number | null;       // média dos meses com número
  meta: number | null;
  n: number;                  // meses com número (de 3)
  anterior: number | null;    // média do trimestre anterior (pode ser do ano passado)
  status: StatusMeta;
}

function mediaTri(ind: Indicador, res: Resultado[], ano: number, t: number): { valor: number | null; meta: number | null; n: number } {
  const linhas = mesesDoTrimestre(t).map(m => resultadoMes(res, ano, m)).filter((r): r is Resultado => !!r && r.valor !== null);
  if (linhas.length === 0) return { valor: null, meta: null, n: 0 };
  const valor = linhas.reduce((s, r) => s + Number(r.valor), 0) / linhas.length;
  let meta = ind.meta;
  if (ind.meta_variavel) {
    const ms = linhas.filter(r => r.meta_periodo !== null).map(r => Number(r.meta_periodo));
    meta = ms.length ? ms.reduce((s, x) => s + x, 0) / ms.length : null;
  }
  return { valor, meta, n: linhas.length };
}

/** Os 4 trimestres do ano (indicadores mensais): média dos meses, meta e status. */
export function trimestresDoAno(ind: Indicador, res: Resultado[], ano: number): Trim[] {
  const out: Trim[] = [];
  for (let t = 1; t <= 4; t++) {
    const cur = mediaTri(ind, res, ano, t);
    const ant = t === 1 ? mediaTri(ind, res, ano - 1, 4) : mediaTri(ind, res, ano, t - 1);
    const status = ind.meta_reducao_pct !== null
      ? statusReducao(cur.valor, ant.valor, ind.meta_reducao_pct)
      : statusMeta(ind, cur.valor, cur.meta);
    out.push({ tri: t, valor: cur.valor, meta: cur.meta, n: cur.n, anterior: ant.valor, status });
  }
  return out;
}

// ── Tendência ────────────────────────────────────────────────────────────────
export type Direcao = 'melhorando' | 'estavel' | 'piorando' | 'sem-dados';

export interface Tendencia {
  direcao: Direcao;
  variacaoPct: number | null; // variação ao longo da janela, em % da média
  n: number;
  reta: { a: number; b: number } | null; // y = a + b·x (x = 0…n-1)
}

export const TENDENCIA_INFO: Record<Direcao, { rotulo: string; classes: string }> = {
  melhorando: { rotulo: 'Melhorando', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  estavel:    { rotulo: 'Estável',    classes: 'bg-slate-100 text-slate-600 border-slate-200' },
  piorando:   { rotulo: 'Piorando',   classes: 'bg-red-50 text-red-700 border-red-200' },
  'sem-dados': { rotulo: 'Poucos dados', classes: 'bg-slate-50 text-slate-400 border-slate-200' },
};

export const JANELA_TENDENCIA_MENSAL = 6;
export const JANELA_TENDENCIA_ANUAL = 5;

/** Reta de tendência (mínimos quadrados) sobre os últimos pontos. Só classifica com 3 pontos ou mais. */
export function calcularTendencia(sentido: Sentido, valores: number[]): Tendencia {
  const n = valores.length;
  if (n < 3) return { direcao: 'sem-dados', variacaoPct: null, n, reta: null };
  const mx = (n - 1) / 2;
  const my = valores.reduce((s, v) => s + v, 0) / n;
  let cov = 0, vx = 0;
  valores.forEach((y, x) => { cov += (x - mx) * (y - my); vx += (x - mx) ** 2; });
  const b = cov / vx;
  const a = my - b * mx;
  const reta = { a, b };
  if (valores.every(v => v === valores[0])) return { direcao: 'estavel', variacaoPct: 0, n, reta };
  const base = Math.abs(my) > 1e-9 ? Math.abs(my) : Math.max(...valores.map(Math.abs));
  const rel = (b * (n - 1)) / base;
  const variacaoPct = rel * 100;
  if (Math.abs(rel) < 0.05) return { direcao: 'estavel', variacaoPct, n, reta };
  const melhora = sentido === 'maior' ? rel > 0 : rel < 0;
  return { direcao: melhora ? 'melhorando' : 'piorando', variacaoPct, n, reta };
}

export function tendenciaDoIndicador(ind: Indicador, res: Resultado[], ateAno: number): { tendencia: Tendencia; valores: number[] } {
  const janela = ind.periodicidade === 'anual' ? JANELA_TENDENCIA_ANUAL : JANELA_TENDENCIA_MENSAL;
  const valores = pontosDoIndicador(ind, res, ateAno).slice(-janela).map(p => p.valor);
  return { tendencia: calcularTendencia(ind.sentido, valores), valores };
}

export function textoTendencia(ind: Indicador, t: Tendencia): string {
  const janela = ind.periodicidade === 'anual' ? `últimos ${t.n} anos` : `últimos ${t.n} meses`;
  if (t.direcao === 'sem-dados') return 'Ainda não há 3 resultados para calcular a tendência.';
  const v = t.variacaoPct ?? 0;
  const mov = v > 0 ? 'subiu' : 'caiu';
  const regra = ind.sentido === 'maior' ? 'quanto maior, melhor' : 'quanto menor, melhor';
  if (t.direcao === 'estavel') return `Estável nos ${janela} (variação de ${fmtNum(Math.abs(v), 1)}%).`;
  const mag = Math.abs(v) > 100 ? 'mais de 100%' : `cerca de ${fmtNum(Math.abs(v), 0)}%`;
  return `${t.direcao === 'melhorando' ? 'Melhorando' : 'Piorando'}: nos ${janela} o resultado ${mov} ${mag} (${regra}).`;
}

// ── Resumo de um indicador (card) ────────────────────────────────────────────
export interface Resumo {
  rotulo: string;               // 3T/26 · 2025 · Acum. 2026
  valor: number | null;
  meta: number | null;
  status: StatusMeta;
  parcial: boolean;             // trimestre com menos de 3 meses
  n: number;
  anterior: number | null;
  variacaoPct: number | null;   // valor × anterior
  tendencia: Tendencia;
  serie: { rotulo: string; valor: number | null; meta: number | null }[];
}

export function resumir(ind: Indicador, res: Resultado[], ano: number): Resumo {
  const { tendencia } = tendenciaDoIndicador(ind, res, ano);
  const vazio = { valor: null, meta: ind.meta, status: 'sem-dados' as StatusMeta, parcial: false, n: 0, anterior: null, variacaoPct: null, tendencia };

  if (ind.periodicidade === 'anual') {
    const pts = pontosDoIndicador(ind, res, ano);
    const ult = pts[pts.length - 1];
    const ant = pts.length > 1 ? pts[pts.length - 2] : null;
    const serie = pts.slice(-JANELA_TENDENCIA_ANUAL).map(p => ({ rotulo: String(p.ano), valor: p.valor, meta: p.meta }));
    if (!ult) return { ...vazio, rotulo: String(ano), serie };
    const variacao = ant && ant.valor !== 0 ? ((ult.valor - ant.valor) / Math.abs(ant.valor)) * 100 : null;
    return {
      rotulo: String(ult.ano), valor: ult.valor, meta: ult.meta, status: statusMeta(ind, ult.valor, ult.meta),
      parcial: false, n: 1, anterior: ant ? ant.valor : null, variacaoPct: variacao, tendencia, serie,
    };
  }

  const serie = MESES_CURTOS.map((rotulo, i) => {
    const r = resultadoMes(res, ano, i + 1);
    return { rotulo, valor: r && r.valor !== null ? Number(r.valor) : null, meta: ind.meta_variavel ? (r && r.meta_periodo !== null ? Number(r.meta_periodo) : null) : ind.meta };
  });
  const tris = trimestresDoAno(ind, res, ano);
  const ult = [...tris].reverse().find(t => t.valor !== null);
  if (!ult) {
    // sem número mensal: mostra o acumulado do ano, se a planilha só trouxe esse (ex.: Compras)
    const acum = resultadoMes(res, ano, 0);
    if (acum && acum.valor !== null) {
      const v = Number(acum.valor);
      return { ...vazio, rotulo: `Acum. ${ano}`, valor: v, status: statusMeta(ind, v, ind.meta), n: 1, serie };
    }
    return { ...vazio, rotulo: String(ano), serie };
  }
  const variacao = ult.anterior !== null && ult.valor !== null && ult.anterior !== 0
    ? ((ult.valor - ult.anterior) / Math.abs(ult.anterior)) * 100 : null;
  return {
    rotulo: rotuloTriCurto(ano, ult.tri), valor: ult.valor, meta: ult.meta, status: ult.status,
    parcial: ult.n < 3, n: ult.n, anterior: ult.anterior, variacaoPct: variacao, tendencia, serie,
  };
}

/** A variação foi para o lado bom? (depende de maior ou menor ser melhor) */
export function variacaoBoa(sentido: Sentido, variacaoPct: number | null): boolean | null {
  if (variacaoPct === null || Math.abs(variacaoPct) < 0.05) return null;
  return sentido === 'maior' ? variacaoPct > 0 : variacaoPct < 0;
}

// ── Envio por trimestre ──────────────────────────────────────────────────────
export type StatusEnvio = 'enviado' | 'parcial' | 'pendente' | 'atrasado' | 'andamento' | 'futuro' | 'na';

export const ENVIO_INFO: Record<StatusEnvio, { rotulo: string; classes: string }> = {
  enviado:   { rotulo: 'Enviado',      classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  parcial:   { rotulo: 'Incompleto',   classes: 'bg-amber-50 text-amber-700 border-amber-200' },
  pendente:  { rotulo: 'A enviar',     classes: 'bg-sky-50 text-sky-700 border-sky-200' },
  atrasado:  { rotulo: 'Atrasado',     classes: 'bg-red-50 text-red-700 border-red-200' },
  andamento: { rotulo: 'Em andamento', classes: 'bg-slate-50 text-slate-500 border-slate-200' },
  futuro:    { rotulo: 'Futuro',       classes: 'bg-slate-50 text-slate-300 border-slate-100' },
  na:        { rotulo: '—',            classes: 'bg-transparent text-slate-300 border-transparent' },
};

export interface Envio {
  status: StatusEnvio;
  meses: number;       // meses com número (de 3)
  faltam: string[];    // o que ainda falta enviar
  prazo: string;
}

export const temTexto = (a: Analise | undefined) => !!a && !!((a.analise ?? '').trim() || (a.causas ?? '').trim() || (a.tendencia ?? '').trim());

export function statusEnvio(ind: Indicador, res: Resultado[], an: Analise | undefined, ano: number, tri: number, hoje: string): Envio {
  const prazo = prazoEnvio(ano, tri);
  const inicio = inicioTrimestre(ano, tri);
  const fim = fimTrimestre(ano, tri);

  // indicador anual: só conta no fim do ano
  if (ind.periodicidade === 'anual') {
    if (tri !== 4) return { status: 'na', meses: 0, faltam: [], prazo };
    const tem = res.some(r => r.ano === ano && r.mes === 0 && r.valor !== null);
    if (tem && hoje > fim) return { status: 'enviado', meses: 0, faltam: [], prazo };
    if (hoje < inicio) return { status: 'futuro', meses: 0, faltam: [], prazo };
    if (hoje <= fim) return { status: 'andamento', meses: 0, faltam: tem ? [] : ['resultado do ano'], prazo };
    return { status: hoje > prazo ? 'atrasado' : 'pendente', meses: 0, faltam: ['resultado do ano'], prazo };
  }

  const meses = mesesDoTrimestre(tri).filter(m => { const r = resultadoMes(res, ano, m); return !!r && r.valor !== null; }).length;
  const completo = meses === 3 || (!!an && an.sem_medicao);
  const texto = temTexto(an);
  const faltam: string[] = [];
  if (!completo) faltam.push(meses === 0 ? 'números dos 3 meses' : `números (${meses} de 3 meses)`);
  if (!texto) faltam.push('análise do trimestre');
  if (completo && texto) return { status: 'enviado', meses, faltam, prazo };
  if (hoje < inicio) return { status: 'futuro', meses, faltam, prazo };
  if (hoje <= fim) return { status: 'andamento', meses, faltam, prazo };
  if (hoje > prazo) return { status: 'atrasado', meses, faltam, prazo };
  return { status: meses > 0 || texto ? 'parcial' : 'pendente', meses, faltam, prazo };
}

// ── Ações ────────────────────────────────────────────────────────────────────
export const acaoAtrasada = (a: Pick<Acao, 'prazo' | 'status'>, hoje: string) =>
  !!a.prazo && a.prazo < hoje && (a.status === 'Pendente' || a.status === 'Em andamento');

// ── Painel (usado na tela e no Painel Geral) ─────────────────────────────────
export interface ResumoPainel {
  total: number;
  avaliados: number;
  dentro: number;
  atencao: number;
  fora: number;
  semDados: number;
  melhorando: number;
  estavel: number;
  piorando: number;
  envio: { enviados: number; total: number; atrasados: number };
  acoesAbertas: number;
  acoesAtrasadas: number;
}

export function resumoPainel(
  inds: Indicador[], res: Resultado[], ans: Analise[], acoes: Acao[], ano: number, foco: { ano: number; tri: number }, hoje: string,
): ResumoPainel {
  const out: ResumoPainel = {
    total: 0, avaliados: 0, dentro: 0, atencao: 0, fora: 0, semDados: 0, melhorando: 0, estavel: 0, piorando: 0,
    envio: { enviados: 0, total: 0, atrasados: 0 }, acoesAbertas: 0, acoesAtrasadas: 0,
  };
  for (const ind of inds.filter(i => i.ativo)) {
    const r = res.filter(x => x.indicador_id === ind.id);
    const s = resumir(ind, r, ano);
    out.total++;
    if (s.status === 'ok') { out.dentro++; out.avaliados++; }
    else if (s.status === 'atencao') { out.atencao++; out.avaliados++; }
    else if (s.status === 'fora') { out.fora++; out.avaliados++; }
    else out.semDados++;
    if (s.tendencia.direcao === 'melhorando') out.melhorando++;
    else if (s.tendencia.direcao === 'estavel') out.estavel++;
    else if (s.tendencia.direcao === 'piorando') out.piorando++;
    const an = ans.find(a => a.indicador_id === ind.id && a.ano === foco.ano && a.trimestre === foco.tri);
    const e = statusEnvio(ind, r, an, foco.ano, foco.tri, hoje);
    if (e.status !== 'na' && e.status !== 'futuro') {
      out.envio.total++;
      if (e.status === 'enviado') out.envio.enviados++;
      if (e.status === 'atrasado') out.envio.atrasados++;
    }
  }
  for (const a of acoes) {
    if (a.status === 'Pendente' || a.status === 'Em andamento') {
      out.acoesAbertas++;
      if (acaoAtrasada(a, hoje)) out.acoesAtrasadas++;
    }
  }
  return out;
}

// ── Normalização do que vem do banco (numeric pode chegar como texto) ────────
const num = (v: unknown): number | null => (v === null || v === undefined || v === '' ? null : Number(v));

export function normalizarIndicador(r: Record<string, unknown>): Indicador {
  return {
    ...(r as unknown as Indicador),
    meta: num(r.meta),
    meta_reducao_pct: num(r.meta_reducao_pct),
    casas_decimais: Number(r.casas_decimais ?? 0),
    campos: Array.isArray(r.campos) ? (r.campos as Campo[]) : [],
    calculo: (r.calculo as Calculo | null) ?? null,
  };
}

export function normalizarResultado(r: Record<string, unknown>): Resultado {
  const det = (r.detalhe && typeof r.detalhe === 'object' ? r.detalhe : {}) as Record<string, unknown>;
  const detalhe: Record<string, number | null> = {};
  for (const [k, v] of Object.entries(det)) detalhe[k] = num(v);
  return { ...(r as unknown as Resultado), valor: num(r.valor), meta_periodo: num(r.meta_periodo), detalhe };
}
