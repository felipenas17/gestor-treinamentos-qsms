// Integração de novos colaboradores (Treinamentos) — tipos, regras e a lista de presença para impressão.
// Tabelas: integracao_turmas, integracao_participantes, integracao_materiais, integracao_config
// (supabase/migrations/20261202_integracao.sql). Nada aqui mexe na Matriz de Treinamentos nem no Score.

export type BaseIntegracao = 'Macaé' | 'RDO';
export const BASES_INTEGRACAO: BaseIntegracao[] = ['Macaé', 'RDO'];
export const NOME_BASE: Record<BaseIntegracao, string> = { 'Macaé': 'Macaé', RDO: 'Rio das Ostras (RDO)' };
/** nome curto no slug dos arquivos do Storage */
export const SLUG_BASE: Record<BaseIntegracao, string> = { 'Macaé': 'macae', RDO: 'rdo' };

export type StatusTurma = 'Agendada' | 'Realizada' | 'Cancelada';
export const STATUS_TURMA: StatusTurma[] = ['Agendada', 'Realizada', 'Cancelada'];

export interface TurmaIntegracao {
  id: string;
  data: string;                 // yyyy-mm-dd
  base: BaseIntegracao;
  descricao: string;
  instrutores: string;
  local: string;
  duracao_minutos: number;
  status: StatusTurma;
  lista_url: string | null;     // lista assinada, digitalizada
  lista_nome: string | null;
  observacoes: string | null;
}

export interface ParticipanteIntegracao {
  id: string;
  turma_id: string;
  employee_id: string | null;   // vazio = nome digitado, fora do cadastro
  nome: string;
  setor_funcao: string | null;
  presente: boolean;
  ordem: number;
}

export interface MaterialIntegracao {
  base: BaseIntegracao;
  titulo: string;
  pptx_url: string | null;
  pptx_nome: string | null;
  pptx_atualizado_em: string | null;
  pdf_url: string | null;
  pdf_nome: string | null;
  pdf_atualizado_em: string | null;
  slides_total: number | null;
  slides_ocultos: number | null;
  observacao: string | null;
}

export interface FormularioIntegracao { codigo: string; revisao: string; data: string; titulo: string }
export interface SecaoIntegracao { titulo: string; minutos: number }
export interface ConteudoIntegracao { A: string[]; B: string[]; C: string[] }
export const PARTES_CONTEUDO = ['A', 'B', 'C'] as const;

/** Valores que a "Nova turma" já vem preenchida (os mesmos do formulário FOR 620 01 em uso). */
export const PADRAO_TURMA = {
  descricao: 'INTEGRAÇÃO',
  instrutores: 'RH / QSMS / Liderança e Equipe de Emergência',
  local: 'Tigre Participações e Coligadas',
  duracao_minutos: 360,
} as const;

/** Usados só se a tabela de configuração ainda não tiver o registro. */
export const FORMULARIO_PADRAO: FormularioIntegracao = {
  codigo: 'FOR 620 01', revisao: 'R01', data: '26/02/2015',
  titulo: 'Lista de Presença de Integração dos Novos Funcionários',
};

// ─── formatação ──────────────────────────────────────────────────────────────

/** 360 → "06h00min" (mesmo formato do formulário) */
export function formatarDuracao(minutos: number): string {
  const m = Math.max(0, Math.round(minutos));
  return `${String(Math.floor(m / 60)).padStart(2, '0')}h${String(m % 60).padStart(2, '0')}min`;
}

export const somarMinutos = (secoes: SecaoIntegracao[]) => secoes.reduce((a, s) => a + (Number.isFinite(s.minutos) ? s.minutos : 0), 0);

export function dataBR(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : '—';
}

/** "Fulano de Tal" → "fulano-de-tal" (para nome de arquivo no Storage) */
export function slugArquivo(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'arquivo';
}

// ─── situação do colaborador ────────────────────────────────────────────────

export type SituacaoColaborador = 'Integrado' | 'Agendado' | 'Faltou' | 'Sem registro';

/**
 * Situação de um colaborador a partir das turmas registradas:
 *  Integrado = presente em turma Realizada · Agendado = está numa turma Agendada ·
 *  Faltou = consta em turma Realizada sem presença · Sem registro = não consta em nenhuma turma.
 * "Sem registro" não quer dizer que não fez a integração, só que ela não está registrada aqui.
 */
export function situacaoColaborador(
  employeeId: string, turmas: TurmaIntegracao[], participantes: ParticipanteIntegracao[],
): { situacao: SituacaoColaborador; turma: TurmaIntegracao | null } {
  const porId = new Map(turmas.map(t => [t.id, t] as const));
  const dele = participantes.filter(p => p.employee_id === employeeId)
    .map(p => ({ p, t: porId.get(p.turma_id) }))
    .filter((x): x is { p: ParticipanteIntegracao; t: TurmaIntegracao } => !!x.t && x.t.status !== 'Cancelada')
    .sort((a, b) => b.t.data.localeCompare(a.t.data));
  const integrado = dele.find(x => x.t.status === 'Realizada' && x.p.presente);
  if (integrado) return { situacao: 'Integrado', turma: integrado.t };
  const agendado = dele.find(x => x.t.status === 'Agendada');
  if (agendado) return { situacao: 'Agendado', turma: agendado.t };
  const faltou = dele.find(x => x.t.status === 'Realizada' && !x.p.presente);
  if (faltou) return { situacao: 'Faltou', turma: faltou.t };
  return { situacao: 'Sem registro', turma: null };
}

// ─── lista de presença para imprimir (FOR 620 01) ───────────────────────────

export const esc = (s: string | number | null | undefined) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** linhas de participantes por página impressa e mínimo de linhas (as do formulário em branco) */
export const LINHAS_POR_PAGINA = 14;
export const LINHAS_MINIMAS = 11;

/** Divide os participantes em páginas; a última completa com linhas em branco numeradas (para quem chegar na hora). */
export function paginarParticipantes(nomes: Array<{ nome: string; setor: string }>): Array<Array<{ n: number; nome: string; setor: string }>> {
  const linhas = nomes.map((p, i) => ({ n: i + 1, nome: p.nome, setor: p.setor }));
  const paginas: Array<typeof linhas> = [];
  for (let i = 0; i < linhas.length; i += LINHAS_POR_PAGINA) paginas.push(linhas.slice(i, i + LINHAS_POR_PAGINA));
  if (paginas.length === 0) paginas.push([]);
  const ultima = paginas[paginas.length - 1];
  let n = linhas.length;
  while (ultima.length < LINHAS_MINIMAS) { n += 1; ultima.push({ n, nome: '', setor: '' }); }
  return paginas;
}

export interface EntradaListaPresenca {
  turma: Pick<TurmaIntegracao, 'data' | 'descricao' | 'instrutores' | 'local' | 'duracao_minutos'>;
  participantes: Array<{ nome: string; setor_funcao: string | null }>;
  formulario: FormularioIntegracao;
  conteudo: ConteudoIntegracao;
  /** endereço do site (ex.: https://…); usado para carregar o logotipo na janela de impressão */
  origem: string;
}

/**
 * Página HTML completa (A4) da lista de presença: uma ou mais páginas com a lista (cabeçalho do formulário,
 * dados da turma e tabela nome / setor-função / assinatura) e, na última, o conteúdo programático (Partes A, B e C).
 * Todo texto vindo do cadastro passa por esc(). Abre em janela própria e já chama a impressão.
 */
export function montarListaPresencaHtml(e: EntradaListaPresenca): string {
  const paginas = paginarParticipantes(e.participantes.map(p => ({ nome: p.nome, setor: p.setor_funcao ?? '' })));
  const total = paginas.length + 1;
  const cabecalho = (pagina: number) => `
  <table class="cab">
    <tr>
      <td class="logo" rowspan="3"><img src="${esc(e.origem)}/images/tiger-rentank-logo.png" alt="Tiger Rentank" /></td>
      <td class="cod" colspan="3">${esc(e.formulario.codigo)}</td>
    </tr>
    <tr><td class="tit" colspan="3">${esc(e.formulario.titulo)}</td></tr>
    <tr>
      <td class="meta">Data: ${esc(e.formulario.data)}</td>
      <td class="meta">Rev.: ${esc(e.formulario.revisao)}</td>
      <td class="meta">Página ${pagina} de ${total}</td>
    </tr>
  </table>`;
  const bloco = `
  <table class="dados">
    <tr><th style="width:24%">DATA</th><th>DESCRIÇÃO DO TREINAMENTO</th></tr>
    <tr><td>${esc(dataBR(e.turma.data))}</td><td>${esc(e.turma.descricao)}</td></tr>
  </table>
  <table class="dados">
    <tr><th style="width:38%">INSTRUTORES</th><th style="width:36%">LOCAL DO TREINAMENTO</th><th>DURAÇÃO DO TREINAMENTO</th></tr>
    <tr><td>${esc(e.turma.instrutores)}</td><td>${esc(e.turma.local)}</td><td>${esc(formatarDuracao(e.turma.duracao_minutos))}</td></tr>
  </table>`;
  const paginasLista = paginas.map((linhas, i) => `
<section class="pagina">
  ${cabecalho(i + 1)}
  ${bloco}
  <table class="lista">
    <tr><th style="width:44%">NOME FUNCIONÁRIO</th><th style="width:28%">SETOR / FUNÇÃO</th><th>ASSINATURA</th></tr>
    ${linhas.map(l => `<tr><td>${esc(l.n)} – ${esc(l.nome)}</td><td>${esc(l.setor)}</td><td></td></tr>`).join('')}
  </table>
</section>`).join('');
  const parte = (letra: 'A' | 'B' | 'C') => `
    <h3>Parte ${letra}</h3>
    <ul class="${letra === 'C' ? 'duas' : ''}">${(e.conteudo[letra] ?? []).map(i => `<li>${esc(i)}</li>`).join('')}</ul>`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(e.formulario.codigo)} — ${esc(dataBR(e.turma.data))}</title>
<style>
  @page { size: A4; margin: 10mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #000; background: #fff; margin: 0; font-size: 11px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pagina { page-break-after: always; }
  .pagina:last-child { page-break-after: auto; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 8px; }
  td, th { border: 1px solid #000; padding: 5px 7px; vertical-align: middle; }
  th { background: #f1f1f1; font-size: 10px; letter-spacing: .03em; text-align: center; }
  .cab td.logo { width: 24%; text-align: center; padding: 4px; }
  .cab img { max-width: 100%; max-height: 62px; }
  .cab .cod { font-size: 18px; font-weight: bold; text-align: center; }
  .cab .tit { font-size: 14px; font-weight: bold; text-align: center; }
  .cab .meta { font-size: 10px; text-align: center; }
  .dados td { text-align: center; }
  .lista td { height: 9.2mm; }
  .lista td:nth-child(1) { font-size: 11.5px; }
  h2 { font-size: 14px; margin: 14px 0 6px; }
  h3 { font-size: 12px; margin: 12px 0 4px; }
  ul { margin: 0; padding-left: 18px; list-style: none; }
  ul li::before { content: "- "; margin-left: -12px; }
  ul li { margin: 2px 0; font-size: 11px; }
  ul.duas { column-count: 2; column-gap: 20px; }
  ul.duas li { break-inside: avoid; }
</style></head><body>
${paginasLista}
<section class="pagina">
  ${cabecalho(total)}
  ${bloco}
  <h2>Conteúdo Programático</h2>
  ${parte('A')}${parte('B')}${parte('C')}
</section>
<script>window.addEventListener('load', function () { setTimeout(function () { window.print(); }, 500); });<\/script>
</body></html>`;
}
