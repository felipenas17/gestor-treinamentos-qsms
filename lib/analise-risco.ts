// SMS › Gestão de Riscos › Análise de Risco (PGR / PGRO).
// Tipos, regras e cálculos da tela. Tudo aqui é função pura: nada acessa o banco nem altera outras partes do sistema.
//
// Metodologia (a mesma das 15 planilhas): severidade 1–5 × probabilidade 1–4 = risco 1–20.
//   1 a 4  → aceitável  (a atividade pode ser executada com as medidas já existentes)
//   5 a 9  → moderado   (exige análise de alternativas e medidas de controle adicionais)
//   10 a 20 → inaceitável (a tarefa não pode ser realizada até que as medidas sejam implementadas)
// Cada perigo tem dois cenários: ATUAL (com os controles de hoje) e APÓS AÇÕES (com as medidas de redução de risco).

export const BUCKET_ANALISE_RISCO = 'analise-risco-docs';
export const LIMITE_ARQUIVO_ANALISE = 50 * 1024 * 1024;
export const TIPOS_ARQUIVO_ANALISE: Record<string, string> = {
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xls: 'application/vnd.ms-excel',
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

export const SIGLAS = ['PGR', 'PGRO'] as const;
export type Sigla = (typeof SIGLAS)[number];
export const CATEGORIAS = ['SST', 'Processos'] as const;
export type Categoria = (typeof CATEGORIAS)[number];
export const NOME_CATEGORIA: Record<Categoria, string> = { SST: 'Saúde, segurança e meio ambiente', Processos: 'Processos / negócio' };

// ─── tipos ──────────────────────────────────────────────────────────────────

export interface Analise {
  id: string; sigla: Sigla; titulo: string; categoria: Categoria;
  local_analise: string | null; site: string | null; contexto: string | null; responsaveis: string | null; aprovador: string | null;
  arquivo_url: string | null; arquivo_nome: string | null; observacoes: string | null;
}
export interface Revisao { id: string; analise_id: string; revisao: number; data: string; descricao: string | null; participantes: string | null }
export interface Perigo {
  id: string; analise_id: string; numero: number; departamento: string | null; atividade: string | null; perigo: string; habitual: boolean;
  pessoal_exposto: string | null; efeito: string | null; severidade: number; probabilidade: number; risco: number;
  medidas: string | null; sev_pos: number | null; prob_pos: number | null; risco_pos: number | null; conferir: string | null;
}
export interface ItemInventario {
  id: string; analise_id: string; ordem: number; perigo: string; riscos_agravos: string | null; causas_fonte: string | null;
  controles_existentes: string | null; populacao_exposta: string | null; exposicao: string | null; monitoramento: string | null;
}
export type TipoAtribuicao = 'atribuicao' | 'atividade';
export interface Atribuicao {
  id: string; analise_id: string; ordem: number; tipo: TipoAtribuicao; setor: string | null; funcao: string | null; atividade: string | null; descricao: string | null;
}

// ─── escalas ────────────────────────────────────────────────────────────────

export const SEVERIDADES: Array<{ valor: number; curto: string; rotulo: string; descricao: string }> = [
  { valor: 5, curto: 'Gravíssimo', rotulo: '5 · Gravíssimo / Morte', descricao: 'Pode levar a óbito imediato ou que venha a ocorrer posteriormente.' },
  { valor: 4, curto: 'Severa', rotulo: '4 · Severa', descricao: 'Pode prejudicar a integridade física e/ou a saúde, provocando lesão ou sequela permanentes.' },
  { valor: 3, curto: 'Significativa', rotulo: '3 · Significativa', descricao: 'Pode provocar lesão com incapacidade temporária por prazo superior a 15 dias.' },
  { valor: 2, curto: 'Leve', rotulo: '2 · Leve', descricao: 'Pode provocar lesão com incapacidade temporária por prazo igual ou inferior a 15 dias.' },
  { valor: 1, curto: 'Nenhuma', rotulo: '1 · Nenhuma', descricao: 'Nenhuma lesão ou efeito à saúde.' },
];
export const PROBABILIDADES: Array<{ valor: number; curto: string; rotulo: string; descricao: string }> = [
  { valor: 4, curto: 'Provável', rotulo: '4 · Provável', descricao: 'Medidas de prevenção inexistentes ou reconhecidamente inadequadas. A consequência é esperada.' },
  { valor: 3, curto: 'Possível', rotulo: '3 · Possível', descricao: 'Medidas de prevenção com desvios ou problemas significativos; sem garantia de que sejam mantidas.' },
  { valor: 2, curto: 'Remota', rotulo: '2 · Remota', descricao: 'Medidas adequadas, mas com pequenos desvios; sem garantia de continuidade a longo prazo.' },
  { valor: 1, curto: 'Rara', rotulo: '1 · Rara', descricao: 'Medidas adequadas e com garantia de continuidade. A consequência não é esperada.' },
];
export const nomeSeveridade = (v: number | null) => SEVERIDADES.find(s => s.valor === v)?.curto ?? '—';
export const nomeProbabilidade = (v: number | null) => PROBABILIDADES.find(p => p.valor === v)?.curto ?? '—';

export type Faixa = 'aceitavel' | 'moderado' | 'inaceitavel';
export const FAIXAS: Record<Faixa, { rotulo: string; intervalo: string; guia: string; chip: string; celula: string; barra: string }> = {
  aceitavel: {
    rotulo: 'Aceitável', intervalo: '1 a 4', guia: 'A atividade pode ser executada com as medidas de segurança já existentes.',
    chip: 'bg-emerald-100 text-emerald-800 border-emerald-200', celula: 'bg-emerald-100 text-emerald-900 border-emerald-200', barra: 'bg-emerald-500',
  },
  moderado: {
    rotulo: 'Moderado', intervalo: '5 a 9', guia: 'Ferimentos moderados são prováveis. Exige análise de alternativas possíveis e medidas de controle adicionais.',
    chip: 'bg-amber-100 text-amber-800 border-amber-200', celula: 'bg-amber-100 text-amber-900 border-amber-200', barra: 'bg-amber-400',
  },
  inaceitavel: {
    rotulo: 'Inaceitável', intervalo: '10 a 20', guia: 'A tarefa não pode ser realizada até que as medidas de segurança sejam implementadas.',
    chip: 'bg-red-100 text-red-800 border-red-200', celula: 'bg-red-100 text-red-900 border-red-200', barra: 'bg-red-500',
  },
};
export const ORDEM_FAIXAS: Faixa[] = ['inaceitavel', 'moderado', 'aceitavel'];

export const riscoDe = (s: number | null | undefined, p: number | null | undefined): number | null =>
  s && p ? s * p : null;
export function faixaDoRisco(r: number | null | undefined): Faixa | null {
  if (r === null || r === undefined || !Number.isFinite(r) || r < 1) return null;
  return r >= 10 ? 'inaceitavel' : r >= 5 ? 'moderado' : 'aceitavel';
}

// ─── revisão (anual, contada da última revisão) ─────────────────────────────

export const MESES_ENTRE_REVISOES = 12;
export const DIAS_AVISO_REVISAO = 60;

/** "yyyy-mm-dd" + n anos (29/02 cai em 28/02 nos anos sem bissexto) */
export function somarAnos(iso: string, anos: number): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const alvo = y + anos;
  const ultimo = new Date(Date.UTC(alvo, m, 0)).getUTCDate();
  return `${String(alvo).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(Math.min(d, ultimo)).padStart(2, '0')}`;
}
/** dias de `de` até `ate` (negativo = já passou) */
export function diasEntre(de: string, ate: string): number {
  const f = (s: string) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return Date.UTC(y, (m || 1) - 1, d || 1); };
  return Math.round((f(ate) - f(de)) / 86400000);
}
export function dataBR(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : iso;
}

export function ultimaRevisao(revs: Revisao[]): Revisao | null {
  let melhor: Revisao | null = null;
  for (const r of revs) if (!melhor || r.data > melhor.data || (r.data === melhor.data && r.revisao > melhor.revisao)) melhor = r;
  return melhor;
}
export const proximaRevisao = (revs: Revisao[]): string | null => {
  const u = ultimaRevisao(revs);
  return u ? somarAnos(u.data, MESES_ENTRE_REVISOES / 12) : null;
};

export type SituacaoRevisao = 'em-dia' | 'vence-logo' | 'vencida' | 'sem-revisao';
export function situacaoRevisao(revs: Revisao[], hoje: string): { situacao: SituacaoRevisao; proxima: string | null; dias: number | null } {
  const proxima = proximaRevisao(revs);
  if (!proxima) return { situacao: 'sem-revisao', proxima: null, dias: null };
  const dias = diasEntre(hoje, proxima);
  return { situacao: dias < 0 ? 'vencida' : dias <= DIAS_AVISO_REVISAO ? 'vence-logo' : 'em-dia', proxima, dias };
}
export const SELO_REVISAO: Record<SituacaoRevisao, { rotulo: string; classes: string }> = {
  'em-dia': { rotulo: 'Revisão em dia', classes: 'bg-emerald-100 text-emerald-700' },
  'vence-logo': { rotulo: 'Revisão vence logo', classes: 'bg-amber-100 text-amber-700' },
  vencida: { rotulo: 'Revisão vencida', classes: 'bg-red-100 text-red-700' },
  'sem-revisao': { rotulo: 'Sem revisão', classes: 'bg-slate-100 text-slate-500' },
};

// ─── resumo e matriz ────────────────────────────────────────────────────────

export type Cenario = 'atual' | 'apos';
export const riscoNoCenario = (p: Perigo, c: Cenario) => (c === 'atual' ? p.risco : p.risco_pos);

export interface ResumoPerigos {
  total: number; atual: Record<Faixa, number>; apos: Record<Faixa, number>; semCenarioApos: number; paraConferir: number;
}
export function resumoPerigos(perigos: Perigo[]): ResumoPerigos {
  const zero = (): Record<Faixa, number> => ({ aceitavel: 0, moderado: 0, inaceitavel: 0 });
  const r: ResumoPerigos = { total: perigos.length, atual: zero(), apos: zero(), semCenarioApos: 0, paraConferir: 0 };
  for (const p of perigos) {
    const a = faixaDoRisco(p.risco); if (a) r.atual[a]++;
    const d = faixaDoRisco(p.risco_pos); if (d) r.apos[d]++; else r.semCenarioApos++;
    if (p.conferir) r.paraConferir++;
  }
  return r;
}

/** Cruzamento probabilidade × severidade: chave "P-S" → perigos naquela célula. */
export function celulasDaMatriz(perigos: Perigo[], cenario: Cenario): Map<string, Perigo[]> {
  const m = new Map<string, Perigo[]>();
  for (const p of perigos) {
    const s = cenario === 'atual' ? p.severidade : p.sev_pos;
    const pr = cenario === 'atual' ? p.probabilidade : p.prob_pos;
    if (!s || !pr) continue;
    const k = `${pr}-${s}`;
    const l = m.get(k); if (l) l.push(p); else m.set(k, [p]);
  }
  return m;
}

export const tituloCompleto = (a: Pick<Analise, 'sigla' | 'titulo'>) => `${a.sigla} — ${a.titulo}`;

/** "A; B\nC" → ["A","B","C"] (medidas e controles vêm separados por ponto e vírgula ou linha). */
export function listaDe(texto: string | null | undefined): string[] {
  return (texto ?? '').split(/\n|;/).map(s => s.trim().replace(/^[-–•]\s*/, '')).filter(Boolean);
}

export const normalizarBusca = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

// ─── validações dos formulários ─────────────────────────────────────────────

export interface FormPerigo {
  atividade: string; departamento: string; perigo: string; habitual: boolean; pessoal_exposto: string; efeito: string;
  severidade: string; probabilidade: string; medidas: string; sev_pos: string; prob_pos: string;
}
export function validarPerigo(f: FormPerigo): string | null {
  if (!f.perigo.trim()) return 'Informe o perigo.';
  const s = Number(f.severidade), p = Number(f.probabilidade);
  if (!Number.isInteger(s) || s < 1 || s > 5) return 'Escolha a severidade (1 a 5).';
  if (!Number.isInteger(p) || p < 1 || p > 4) return 'Escolha a probabilidade (1 a 4).';
  if (!f.sev_pos !== !f.prob_pos) return 'No cenário após as ações, preencha severidade e probabilidade (ou deixe as duas em branco).';
  if (f.sev_pos && !(Number.isInteger(Number(f.sev_pos)) && Number(f.sev_pos) >= 1 && Number(f.sev_pos) <= 5)) return 'Severidade após as ações: de 1 a 5.';
  if (f.prob_pos && !(Number.isInteger(Number(f.prob_pos)) && Number(f.prob_pos) >= 1 && Number(f.prob_pos) <= 4)) return 'Probabilidade após as ações: de 1 a 4.';
  return null;
}

export interface FormRevisao { revisao: string; data: string; descricao: string; participantes: string }
export function validarRevisao(f: FormRevisao, existentes: Revisao[], editando: Revisao | null): string | null {
  const n = Number(f.revisao);
  if (f.revisao.trim() === '' || !Number.isInteger(n) || n < 0 || n > 99) return 'O número da revisão vai de 0 a 99.';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.data)) return 'Informe a data da revisão.';
  if (existentes.some(r => r.revisao === n && r.id !== editando?.id)) return `A revisão ${n} já existe nesta análise.`;
  return null;
}

export interface FormAnalise {
  sigla: Sigla; titulo: string; categoria: Categoria; local_analise: string; site: string; contexto: string; responsaveis: string; aprovador: string; observacoes: string;
}
export function validarAnalise(f: FormAnalise, existentes: Analise[], editando: Analise | null): string | null {
  if (!f.titulo.trim()) return 'Informe o nome da análise (ex.: Administrativo).';
  const igual = existentes.find(a => a.sigla === f.sigla && normalizarBusca(a.titulo.trim()) === normalizarBusca(f.titulo.trim()) && a.id !== editando?.id);
  if (igual) return `Já existe ${tituloCompleto(igual)}.`;
  return null;
}

export function extensaoArquivo(nome: string): string {
  const i = nome.lastIndexOf('.');
  return i < 0 ? '' : nome.slice(i + 1).toLowerCase();
}
export function validarArquivoAnalise(arquivo: { name: string; size: number }): string | null {
  const ext = extensaoArquivo(arquivo.name);
  if (!TIPOS_ARQUIVO_ANALISE[ext]) return `Tipo de arquivo não aceito (.${ext || '?'}). Use Excel, PDF ou Word.`;
  if (arquivo.size > LIMITE_ARQUIVO_ANALISE) return `O arquivo passa de 50 MB (${(arquivo.size / 1048576).toFixed(1).replace('.', ',')} MB).`;
  if (arquivo.size === 0) return 'O arquivo está vazio.';
  return null;
}
export function slugArquivo(texto: string): string {
  const s = texto.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  return s.slice(0, 60) || 'arquivo';
}
