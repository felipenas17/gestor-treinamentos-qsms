// Matriz de Distribuição de Documentos (FOR-TR-SMS-005-01) — tipos e regras de cálculo.
// Tabelas: matriz_documentos, matriz_registros_externos, matriz_metodologia, matriz_revisoes
// (supabase/migrations/20261201_matriz_documentos.sql).
// A "próxima revisão" e o status NÃO ficam gravados: são calculados aqui na hora, como a planilha fazia com TODAY().

export type Categoria = 'CONTROLE' | 'PROGRAMA' | 'ANALISE_RISCO' | 'LAIPR' | 'MAPEAMENTO' | 'FORMULARIO';

export interface MatrizDoc {
  id: string;
  categoria: Categoria;
  ordem: number;
  origem: string | null;
  modelo: string | null;
  codigo: string;
  titulo: string;
  situacao: 'Ativo' | 'Obsoleto' | null;
  tipo: 'INT' | 'EXT' | null;
  revisao: number | null;
  local_distribuicao: string | null;
  rev_anterior: string | null;
  rev_atual: string | null;
  validade_dias: number | null;
  validade_data: string | null;
  num_copia: number | null;
}

export interface MatrizRegistro {
  id: string;
  ordem: number;
  origem: string | null;
  codigo: string | null;
  titulo: string;
  orgao_emissor: string | null;
  indexacao: string | null;
  distribuicao: string | null;
  validade_data: string | null;
  validade_texto: string | null;
  retencao_texto: string | null;
  retencao_anos: number | null;
  local_rede: string | null;
  disposicao: string | null;
}

export interface MatrizRegra {
  id: string;
  ordem: number;
  chave: string;
  origem: string;
  titulo: string;
  prazo_texto: string;
  prazo_dias: number | null;
}

/** o que o Score Global precisa da Matriz */
export interface MatrizDados { docs: MatrizDoc[]; registros: MatrizRegistro[]; regras: MatrizRegra[] }

export interface MatrizRevisao {
  id: string;
  numero: number;
  data: string;
  descricao: string;
  participantes: string | null;
}

export interface CategoriaInfo {
  id: Categoria;
  label: string;
  curto: string;
  descricao: string;
  /** a categoria tem situação Ativo/Obsoleto e modelo (só o Controle de Documentos) */
  temSituacao: boolean;
  /** rótulos das duas datas da categoria */
  rotuloRevAtual: string;
  /** tela do sistema onde esse tipo de documento é trabalhado (para o atalho) */
  telaOrigem?: { id: string; label: string };
}

export const CATEGORIAS: CategoriaInfo[] = [
  {
    id: 'CONTROLE', label: 'Controle de Documentos', curto: 'Controle',
    descricao: 'Manual, políticas, procedimentos e instruções do SGI, com todos os locais onde cada cópia está distribuída.',
    temSituacao: true, rotuloRevAtual: 'Rev. atual',
    telaOrigem: { id: 'procedimentos', label: 'Procedimentos & POPs' },
  },
  {
    id: 'PROGRAMA', label: 'Programas SST', curto: 'Programas',
    descricao: 'PGR, PCMSO, AEP e laudos (documentos externos) com data de emissão e validade informada.',
    temSituacao: false, rotuloRevAtual: 'Emissão',
    telaOrigem: { id: 'programas-sst', label: 'Programas SST' },
  },
  {
    id: 'ANALISE_RISCO', label: 'Análise de Risco (PGRO)', curto: 'Análise de Risco',
    descricao: 'Programas de Gerenciamento de Risco Ocupacional por área e onde cada cópia está.',
    temSituacao: false, rotuloRevAtual: 'Rev. atual',
  },
  {
    id: 'LAIPR', label: 'LAIPR', curto: 'LAIPR',
    descricao: 'Levantamento de Aspectos e Impactos / Perigos e Riscos por área e os murais onde está distribuído.',
    temSituacao: false, rotuloRevAtual: 'Rev. atual',
    telaOrigem: { id: 'laaipr', label: 'LAAIPR' },
  },
  {
    id: 'MAPEAMENTO', label: 'Mapeamento de Processos', curto: 'Mapeamento',
    descricao: 'Mapeamentos de processo por área, com a pasta de rede onde ficam.',
    temSituacao: false, rotuloRevAtual: 'Rev. atual',
    telaOrigem: { id: 'mapeamento-processos', label: 'Mapeamento' },
  },
  {
    id: 'FORMULARIO', label: 'Formulários', curto: 'Formulários',
    descricao: 'Formulários e relatórios do SGI, Administração e Operações, com o local de distribuição.',
    temSituacao: false, rotuloRevAtual: 'Rev. atual',
  },
];

export const CATEGORIA_POR_ID: Record<Categoria, CategoriaInfo> = Object.fromEntries(
  CATEGORIAS.map(c => [c.id, c]),
) as Record<Categoria, CategoriaInfo>;

// ── Datas (sempre em UTC para não escorregar um dia no horário de verão) ─────

export function hojeSP(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export function addDias(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

/** a − b em dias inteiros */
export function diasEntre(a: string, b: string): number {
  return Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000);
}

export function fmtData(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [y, m, d] = iso.split('-');
  return `${d}/${m}/${y}`;
}

export const fmtRev = (n: number | null | undefined) => (n == null ? '—' : `R${String(n).padStart(2, '0')}`);

// ── Metodologia e status ────────────────────────────────────────────────────

export type Faixa = 'obsoleto' | 'vencido' | 'critico' | 'atencao' | 'vigente' | 'sem_prazo';

/** mesma régua do painel da planilha: <0 vencido · 0–90 crítico · 91–180 atenção · >180 vigente */
export function faixaPorDias(dias: number): Exclude<Faixa, 'obsoleto' | 'sem_prazo'> {
  if (dias < 0) return 'vencido';
  if (dias <= 90) return 'critico';
  if (dias <= 180) return 'atencao';
  return 'vigente';
}

export const FAIXAS: Record<Faixa, { label: string; classes: string; barra: string; ordem: number }> = {
  vencido:   { label: 'Vencido',        classes: 'bg-red-50 text-red-700 border-red-200',             barra: 'bg-red-500',     ordem: 0 },
  critico:   { label: 'Crítico ≤90d',   classes: 'bg-orange-50 text-orange-700 border-orange-200',    barra: 'bg-orange-500',  ordem: 1 },
  atencao:   { label: 'Atenção 91–180d', classes: 'bg-amber-50 text-amber-700 border-amber-200',      barra: 'bg-amber-400',   ordem: 2 },
  vigente:   { label: 'Vigente >180d',  classes: 'bg-emerald-50 text-emerald-700 border-emerald-200', barra: 'bg-emerald-500', ordem: 3 },
  sem_prazo: { label: 'Sem prazo',      classes: 'bg-slate-100 text-slate-600 border-slate-200',      barra: 'bg-slate-400',   ordem: 4 },
  obsoleto:  { label: 'Obsoleto',       classes: 'bg-slate-200 text-slate-700 border-slate-300',      barra: 'bg-slate-500',   ordem: 5 },
};

/** qual regra da metodologia vale para o documento (null = a categoria não tem regra na metodologia) */
export function chaveMetodologia(d: Pick<MatrizDoc, 'categoria' | 'modelo' | 'tipo'>): string | null {
  switch (d.categoria) {
    case 'MAPEAMENTO': return 'MAPEAMENTO';
    case 'ANALISE_RISCO': return 'GESTAO_RISCO';
    case 'LAIPR': return 'LAIPR';
    case 'CONTROLE':
      if (d.modelo === 'Política') return 'POLITICA';
      if (d.modelo === 'Manual') return 'MANUAL';
      if (d.tipo === 'EXT') return 'CLIENTE_PROCEDIMENTOS';
      return 'PROCEDIMENTOS';
    default: return null; // Programas têm a validade informada; Formulários não têm prazo na metodologia
  }
}

export function prazoDias(d: MatrizDoc, regras: MatrizRegra[]): number | null {
  if (d.validade_dias != null) return d.validade_dias;
  const ch = chaveMetodologia(d);
  if (!ch) return null;
  return regras.find(r => r.chave === ch)?.prazo_dias ?? null;
}

export function proximaRevisao(d: MatrizDoc, regras: MatrizRegra[]): string | null {
  if (d.validade_data) return d.validade_data;
  const prazo = prazoDias(d, regras);
  if (!d.rev_atual || prazo == null) return null;
  return addDias(d.rev_atual, prazo);
}

export interface StatusDoc {
  faixa: Faixa;
  proxima: string | null;
  /** dias até a próxima revisão (negativo = atrasado); null quando não há prazo */
  dias: number | null;
  /** por que está "sem prazo" (para a dica na tela) */
  motivoSemPrazo?: string;
}

export function statusDoc(d: MatrizDoc, regras: MatrizRegra[], hoje: string): StatusDoc {
  const proxima = proximaRevisao(d, regras);
  const dias = proxima ? diasEntre(proxima, hoje) : null;
  if (d.situacao === 'Obsoleto') return { faixa: 'obsoleto', proxima, dias };
  if (dias == null) {
    let motivo = 'A metodologia não define prazo para este tipo de documento.';
    if (chaveMetodologia(d) && !d.rev_atual) motivo = 'Sem data da revisão atual na matriz.';
    else if (chaveMetodologia(d) === 'CLIENTE_PROCEDIMENTOS') motivo = 'Documento do cliente: revisar conforme atualização do cliente.';
    return { faixa: 'sem_prazo', proxima: null, dias: null, motivoSemPrazo: motivo };
  }
  return { faixa: faixaPorDias(dias), proxima, dias };
}

// ── Agrupamento: um documento = código + título; cada linha da planilha é uma cópia ─────

export interface Grupo {
  chave: string;
  categoria: Categoria;
  codigo: string;
  titulo: string;
  modelo: string | null;
  origem: string | null;
  tipo: 'INT' | 'EXT' | null;
  situacao: 'Ativo' | 'Obsoleto' | null;
  /** revisão do documento (a maior entre as cópias) */
  revisao: number | null;
  /** as cópias não estão todas na mesma revisão */
  revisoesDiferentes: boolean;
  linhas: MatrizDoc[];
  faixa: Faixa;
  /** próxima revisão mais urgente entre as cópias */
  proxima: string | null;
  dias: number | null;
  menorOrdem: number;
}

export const chaveGrupo = (d: Pick<MatrizDoc, 'categoria' | 'codigo' | 'titulo'>) => `${d.categoria}|${d.codigo}|${d.titulo}`;

export function agrupar(docs: MatrizDoc[], regras: MatrizRegra[], hoje: string): Grupo[] {
  const mapa = new Map<string, MatrizDoc[]>();
  for (const d of docs) {
    const k = chaveGrupo(d);
    const arr = mapa.get(k);
    if (arr) arr.push(d); else mapa.set(k, [d]);
  }
  const grupos: Grupo[] = [];
  for (const [chave, linhas] of mapa) {
    linhas.sort((a, b) => a.ordem - b.ordem);
    const p = linhas[0];
    const sts = linhas.map(l => statusDoc(l, regras, hoje));
    // faixa do documento = a pior das cópias (obsoleto só quando o documento todo é obsoleto)
    let faixa: Faixa = 'sem_prazo';
    if (p.situacao === 'Obsoleto') faixa = 'obsoleto';
    else {
      const orde = sts.map(s => s.faixa).sort((a, b) => FAIXAS[a].ordem - FAIXAS[b].ordem);
      const comPrazo = orde.filter(f => f !== 'sem_prazo');
      faixa = comPrazo.length ? comPrazo[0] : 'sem_prazo';
    }
    const datas = sts.map(s => s.proxima).filter((x): x is string => !!x).sort();
    const proxima = datas[0] ?? null;
    const revs = linhas.map(l => l.revisao).filter((x): x is number => x != null);
    grupos.push({
      chave, categoria: p.categoria, codigo: p.codigo, titulo: p.titulo, modelo: p.modelo, origem: p.origem, tipo: p.tipo,
      situacao: p.situacao,
      revisao: revs.length ? Math.max(...revs) : null,
      revisoesDiferentes: new Set(revs).size > 1,
      linhas, faixa, proxima,
      dias: proxima ? diasEntre(proxima, hoje) : null,
      menorOrdem: p.ordem,
    });
  }
  return grupos.sort((a, b) => a.menorOrdem - b.menorOrdem);
}

// ── Indicadores (mesmas definições do painel KPI da planilha) ─────────────────

export interface ContagemFaixas { vencido: number; critico: number; atencao: number; vigente: number; sem_prazo: number; obsoleto: number }

export const contagemVazia = (): ContagemFaixas => ({ vencido: 0, critico: 0, atencao: 0, vigente: 0, sem_prazo: 0, obsoleto: 0 });

export interface Kpis {
  /** linhas = cópias distribuídas (é o "Total de documentos" do painel da planilha) */
  linhas: number;
  documentos: number;
  ativos: number;
  obsoletos: number;
  faixas: ContagemFaixas;
  porOrigem: [string, number][];
  porModelo: [string, number][];
}

export function contar<T>(itens: T[], f: (x: T) => string | null | undefined): [string, number][] {
  const m = new Map<string, number>();
  for (const i of itens) {
    const k = f(i);
    if (!k) continue;
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return [...m.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0], 'pt-BR'));
}

export function calcularKpis(docs: MatrizDoc[], regras: MatrizRegra[], hoje: string): Kpis {
  const faixas = contagemVazia();
  for (const d of docs) faixas[statusDoc(d, regras, hoje).faixa]++;
  const ativos = docs.filter(d => d.situacao !== 'Obsoleto').length;
  return {
    linhas: docs.length,
    documentos: new Set(docs.map(d => d.codigo)).size,
    ativos,
    obsoletos: docs.length - ativos,
    faixas,
    porOrigem: contar(docs, d => d.origem),
    porModelo: contar(docs, d => d.modelo),
  };
}

// ── Registros externos ──────────────────────────────────────────────────────

export interface StatusRegistro { faixa: Faixa; dias: number | null; rotulo: string }

export function statusRegistro(r: MatrizRegistro, hoje: string): StatusRegistro {
  if (r.validade_data) {
    const dias = diasEntre(r.validade_data, hoje);
    return { faixa: faixaPorDias(dias), dias, rotulo: FAIXAS[faixaPorDias(dias)].label };
  }
  return { faixa: 'sem_prazo', dias: null, rotulo: r.validade_texto && r.validade_texto !== '-' ? r.validade_texto : 'Sem validade' };
}

// ── Conferência com a tela Procedimentos & POPs ─────────────────────────────

export interface ProcRef { code: string; name: string | null; revision: string | null; status: string | null }

export const normCodigo = (c: string) => c.toUpperCase().replace(/[^A-Z0-9]/g, '');
/** chave "solta": a matriz usa POR e o sistema OPR em vários códigos (PO-TR-POR-043 × PO-TR-OPR-043) */
const chaveSolta = (c: string) => normCodigo(c).replace(/POR/g, 'OPR');
export function numRevisao(r: string | null | undefined): number | null {
  const m = /(\d+)/.exec(r ?? '');
  return m ? parseInt(m[1], 10) : null;
}

export interface Conferencia {
  matrizTotal: number;
  sistemaTotal: number;
  casados: number;
  revisaoDiferente: { codigo: string; titulo: string; revMatriz: number | null; revSistema: number | null }[];
  obsoletoNaMatrizAtivoNoSistema: { codigo: string; titulo: string }[];
  soMatriz: { codigo: string; titulo: string; situacao: string | null; provavel: string | null }[];
  soSistema: { codigo: string; nome: string | null; revisao: string | null; provavel: string | null }[];
}

export function conferirProcedimentos(controle: MatrizDoc[], procs: ProcRef[]): Conferencia {
  // um item por código da matriz (maior revisão; obsoleto só se todas as cópias forem obsoletas)
  const porCodigo = new Map<string, { codigo: string; titulo: string; revisao: number | null; obsoleto: boolean }>();
  for (const d of controle) {
    const k = normCodigo(d.codigo);
    const atual = porCodigo.get(k);
    const obs = d.situacao === 'Obsoleto';
    if (!atual) porCodigo.set(k, { codigo: d.codigo, titulo: d.titulo, revisao: d.revisao, obsoleto: obs });
    else {
      atual.obsoleto = atual.obsoleto && obs;
      if (d.revisao != null && (atual.revisao == null || d.revisao > atual.revisao)) atual.revisao = d.revisao;
    }
  }
  const sistema = new Map<string, ProcRef[]>();
  for (const p of procs) {
    const k = normCodigo(p.code);
    sistema.set(k, [...(sistema.get(k) ?? []), p]);
  }
  const soltaSistema = new Map<string, ProcRef>();
  for (const p of procs) soltaSistema.set(chaveSolta(p.code), p);

  const res: Conferencia = {
    matrizTotal: porCodigo.size, sistemaTotal: sistema.size, casados: 0,
    revisaoDiferente: [], obsoletoNaMatrizAtivoNoSistema: [], soMatriz: [], soSistema: [],
  };
  for (const [k, m] of porCodigo) {
    const ps = sistema.get(k);
    if (!ps) {
      const prov = soltaSistema.get(chaveSolta(m.codigo));
      res.soMatriz.push({ codigo: m.codigo, titulo: m.titulo, situacao: m.obsoleto ? 'Obsoleto' : 'Ativo', provavel: prov && !porCodigo.has(normCodigo(prov.code)) ? prov.code : null });
      continue;
    }
    res.casados++;
    const revSist = numRevisao(ps[0].revision);
    if (m.revisao != null && revSist != null && m.revisao !== revSist) {
      res.revisaoDiferente.push({ codigo: m.codigo, titulo: m.titulo, revMatriz: m.revisao, revSistema: revSist });
    }
    if (m.obsoleto && ps.some(p => (p.status ?? 'Ativo') === 'Ativo')) {
      res.obsoletoNaMatrizAtivoNoSistema.push({ codigo: m.codigo, titulo: m.titulo });
    }
  }
  // código só da matriz que corresponde (com POR × OPR trocado) a um código só do sistema, e vice-versa
  const matrizPorSolta = new Map(res.soMatriz.map(s => [chaveSolta(s.codigo), s.codigo]));
  for (const [k, ps] of sistema) {
    if (!porCodigo.has(k)) {
      const p = ps[0];
      res.soSistema.push({ codigo: p.code, nome: p.name, revisao: p.revision, provavel: matrizPorSolta.get(chaveSolta(p.code)) ?? null });
    }
  }
  res.soSistema.sort((a, b) => a.codigo.localeCompare(b.codigo, 'pt-BR'));
  res.soMatriz.sort((a, b) => a.codigo.localeCompare(b.codigo, 'pt-BR'));
  return res;
}

/** cabeçalho da matriz: revisão mais recente do controle de revisões */
export function ultimaRevisaoMatriz(revs: MatrizRevisao[]): MatrizRevisao | null {
  return revs.length ? [...revs].sort((a, b) => b.numero - a.numero)[0] : null;
}

// ── Score Global de Conformidade e alertas ──────────────────────────────────
// A Matriz entra no Score como mais um módulo. Regras (todas visíveis no Painel Geral, em "Detalhamento do Score por Módulo"):
//  • conta o DOCUMENTO (código + título), não cada cópia: o documento vale a pior cópia — um mural velho = documento vencido;
//  • conforme = não está vencido (Crítico e Atenção continuam conformes, mas geram alerta);
//  • ficam de fora: obsoletos, itens sem prazo calculável (ex.: formulários), registros externos que já estão no
//    Controle Documental (mesmo código) e programas da aba "Programas SST" que já estão cadastrados na tela
//    Programas SST (a tela vale no lugar da planilha), para o mesmo documento não pesar duas vezes.

/** Chave para comparar um programa da Matriz ("PGR-DUQUE DE CAXIAS") com o cadastro da tela Programas SST
 *  (sigla "PGR" + unidade "Duque de Caxias"): sem acento, sem espaço, sem pontuação. */
export const chavePrograma = (c: string) => normCodigo(c.normalize('NFD').replace(/[̀-ͯ]/g, ''));

export type FaixaScore = 'vencido' | 'critico' | 'atencao' | 'vigente';

export const AREA_REGISTROS = 'Registros Externos';

export interface ItemScoreMatriz {
  area: string;
  rotulo: string;
  faixa: FaixaScore;
  /** dias até a próxima revisão/validade (negativo = vencido) */
  dias: number;
}

export interface ScoreMatriz {
  itens: ItemScoreMatriz[];
  total: number;
  conformes: number;
  porFaixa: Record<FaixaScore, number>;
  fora: { semPrazo: number; obsoletos: number; jaNoControleDocumental: number; jaEmProgramasSst: number };
}

export function calcularScoreMatriz(
  docs: MatrizDoc[], registros: MatrizRegistro[], regras: MatrizRegra[], hoje: string,
  codigosJaControlados: string[] = [],
  /** chaves (chavePrograma) dos programas já cadastrados na tela Programas SST */
  programasJaCadastrados: string[] = [],
): ScoreMatriz {
  const controlados = new Set(codigosJaControlados.map(normCodigo).filter(Boolean));
  const emProgramasSst = new Set(programasJaCadastrados.filter(Boolean));
  const itens: ItemScoreMatriz[] = [];
  const fora = { semPrazo: 0, obsoletos: 0, jaNoControleDocumental: 0, jaEmProgramasSst: 0 };

  for (const g of agrupar(docs, regras, hoje)) {
    if (g.faixa === 'obsoleto') { fora.obsoletos++; continue; }
    if (g.categoria === 'PROGRAMA' && emProgramasSst.has(chavePrograma(g.codigo))) { fora.jaEmProgramasSst++; continue; }
    if (g.faixa === 'sem_prazo' || g.dias == null) { fora.semPrazo++; continue; }
    itens.push({ area: CATEGORIA_POR_ID[g.categoria].label, rotulo: `${g.codigo} — ${g.titulo}`, faixa: g.faixa, dias: g.dias });
  }
  for (const r of registros) {
    if (r.codigo && controlados.has(normCodigo(r.codigo))) { fora.jaNoControleDocumental++; continue; }
    const s = statusRegistro(r, hoje);
    if (s.faixa === 'sem_prazo' || s.faixa === 'obsoleto' || s.dias == null) { fora.semPrazo++; continue; }
    itens.push({ area: AREA_REGISTROS, rotulo: r.codigo ? `${r.codigo} — ${r.titulo}` : r.titulo, faixa: s.faixa, dias: s.dias });
  }

  const porFaixa: Record<FaixaScore, number> = { vencido: 0, critico: 0, atencao: 0, vigente: 0 };
  for (const i of itens) porFaixa[i.faixa]++;
  return { itens, total: itens.length, conformes: itens.length - porFaixa.vencido, porFaixa, fora };
}

export interface AlertaMatriz {
  id: string;
  tipo: 'vencido' | 'a_vencer';
  area: string;
  quantidade: number;
  /** dias do item mais urgente do grupo (negativo = o mais atrasado) */
  dias: number;
  exemplo: string;
}

/** Um alerta por aba e tipo (vencidos / vencem em até `limiteDias`), para a Matriz não encher a lista dos outros módulos. */
export function alertasMatriz(score: ScoreMatriz, limiteDias = 60): AlertaMatriz[] {
  const ordemAreas = [...CATEGORIAS.map(c => c.label), AREA_REGISTROS];
  const out: AlertaMatriz[] = [];
  for (const area of ordemAreas) {
    const daArea = score.itens.filter(i => i.area === area);
    const grupos: [AlertaMatriz['tipo'], ItemScoreMatriz[]][] = [
      ['vencido', daArea.filter(i => i.dias < 0)],
      ['a_vencer', daArea.filter(i => i.dias >= 0 && i.dias <= limiteDias)],
    ];
    for (const [tipo, itens] of grupos) {
      if (!itens.length) continue;
      const urgente = [...itens].sort((a, b) => a.dias - b.dias)[0];
      out.push({ id: `matriz-${area}-${tipo}`, tipo, area, quantidade: itens.length, dias: urgente.dias, exemplo: urgente.rotulo });
    }
  }
  return out;
}
