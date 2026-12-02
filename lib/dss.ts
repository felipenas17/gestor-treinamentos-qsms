// DSS — Diálogo Semanal de Segurança (Treinamentos): tipos, datas, assiduidade e a lista de presença para impressão.
// Tabelas: dss_sessoes, dss_listas, dss_membros, dss_presencas, dss_config (supabase/migrations/20261202_dss.sql).
// O DSS tem plano próprio: não entra no Plano Geral Anual, na Matriz de Treinamentos nem no Score.

export type TemaDss = 'QSMS' | 'SST' | 'SO' | 'MA';
export const TEMAS_DSS: TemaDss[] = ['QSMS', 'SST', 'SO', 'MA'];
export const NOME_TEMA: Record<TemaDss, string> = {
  QSMS: 'QSMS', SST: 'Segurança do Trabalho', SO: 'Saúde Ocupacional', MA: 'Meio Ambiente',
};

export type StatusDss = 'Planejado' | 'Realizado' | 'Cancelado';
export const STATUS_DSS: StatusDss[] = ['Planejado', 'Realizado', 'Cancelado'];

export type SituacaoPresenca = 'Presente' | 'Ausente' | 'Férias' | 'Justificado';
export const SITUACOES_PRESENCA: SituacaoPresenca[] = ['Presente', 'Ausente', 'Férias', 'Justificado'];

export interface SessaoDss {
  id: string;
  data: string;                  // yyyy-mm-dd
  tema: TemaDss;
  assunto: string;
  responsavel: string;
  duracao_minutos: number;
  instrutor: string;
  conteudo: string | null;       // um item por linha; vazio = a lista impressa traz o assunto
  status: StatusDss;
  observacoes: string | null;
}

export interface ListaDss { id: string; nome: string; local: string; ordem: number; ativa: boolean }

export interface MembroDss {
  id: string;
  lista_id: string;
  employee_id: string | null;    // vazio = nome digitado, fora do cadastro
  nome: string;
  setor: string | null;
  ordem: number;
  ativo: boolean;
}

export interface PresencaDss { id: string; sessao_id: string; membro_id: string; situacao: SituacaoPresenca }

export interface FormularioDss { codigo: string; titulo: string; data: string; revisao: string; titulo_treinamento: string }

/** Usados só se a tabela de configuração ainda não tiver o registro. */
export const FORMULARIO_DSS_PADRAO: FormularioDss = {
  codigo: 'FOR-TR-RCH-030-01', titulo: 'Lista de Presença de Treinamento', data: '10/06/16', revisao: 'R01',
  titulo_treinamento: 'DSS – Diálogo Semanal de Segurança',
};

/** Valores que a "Nova sessão" já vem preenchida. */
export const PADRAO_SESSAO = { tema: 'SST' as TemaDss, duracao_minutos: 30, instrutor: 'José Hugo Corrêa', responsavel: 'QSMS' } as const;

/** linhas de nomes por página impressa (as do formulário em uso) */
export const LINHAS_POR_PAGINA_DSS = 12;

// ─── datas e formatação ─────────────────────────────────────────────────────

export const MESES_PT = ['Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho', 'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro'];
const DIAS_PT = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];
const DIAS_CURTOS = ['dom', 'seg', 'ter', 'qua', 'qui', 'sex', 'sáb'];

export function dataBR(iso: string | null | undefined): string {
  if (!iso) return '—';
  const [y, m, d] = iso.slice(0, 10).split('-');
  return y && m && d ? `${d}/${m}/${y}` : '—';
}

/** 0 = domingo … 6 = sábado (a data é tratada como dia de calendário, sem fuso) */
export function diaDaSemana(iso: string): number {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  return new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12)).getUTCDay();
}
export const nomeDiaSemana = (iso: string) => DIAS_PT[diaDaSemana(iso)];
export const diaSemanaCurto = (iso: string) => DIAS_CURTOS[diaDaSemana(iso)];
export const ehSegunda = (iso: string) => diaDaSemana(iso) === 1;
export const anoDe = (iso: string) => Number(iso.slice(0, 4));
export const mesDe = (iso: string) => Number(iso.slice(5, 7));
/** "dd/mm" */
export const diaMes = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`;

/** 30 → "30min." · 60 → "1h" · 90 → "1h30min." · 120 → "2h" */
export function formatarDuracaoDss(minutos: number): string {
  const m = Math.max(0, Math.round(minutos));
  if (m < 60) return `${m}min.`;
  const h = Math.floor(m / 60), r = m % 60;
  return r === 0 ? `${h}h` : `${h}h${String(r).padStart(2, '0')}min.`;
}

export const esc = (s: string | number | null | undefined) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');

/** "Fulano de Tal" → "fulano-de-tal" */
export function slugArquivo(texto: string): string {
  return texto.normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '').toLowerCase() || 'arquivo';
}

/** Conteúdo programático impresso: os itens digitados (um por linha) ou, se não houver, o assunto da sessão. */
export function itensConteudo(s: Pick<SessaoDss, 'assunto' | 'conteudo'>): string[] {
  const itens = (s.conteudo ?? '').split('\n').map(l => l.trim()).filter(Boolean);
  return itens.length ? itens : [s.assunto];
}

// ─── plano ──────────────────────────────────────────────────────────────────

/** Próxima sessão ainda por fazer (planejada, a partir de hoje); sem ela, a última sessão do plano. */
export function proximaSessao(sessoes: SessaoDss[], hoje: string): SessaoDss | null {
  const ordenadas = [...sessoes].sort((a, b) => a.data.localeCompare(b.data));
  return ordenadas.find(s => s.status === 'Planejado' && s.data >= hoje) ?? null;
}

/** Ano que a tela abre: o ano de hoje se houver plano nele; senão o próximo ano com plano; senão o último. */
export function anoPadrao(sessoes: SessaoDss[], hoje: string): number {
  const anos = [...new Set(sessoes.map(s => anoDe(s.data)))].sort((a, b) => a - b);
  const atual = Number(hoje.slice(0, 4));
  if (anos.length === 0) return atual;
  return anos.includes(atual) ? atual : (anos.find(a => a > atual) ?? anos[anos.length - 1]);
}

/**
 * Sessão sugerida na aba Presença: a última planejada que já passou (a que falta registrar);
 * sem ela, a próxima; sem ela, a última do plano.
 */
export function sessaoParaPresenca(sessoes: SessaoDss[], hoje: string): SessaoDss | null {
  const ord = [...sessoes].sort((a, b) => a.data.localeCompare(b.data));
  if (ord.length === 0) return null;
  const faltando = ord.filter(s => s.status === 'Planejado' && s.data <= hoje);
  if (faltando.length) return faltando[faltando.length - 1];
  return ord.find(s => s.status === 'Planejado' && s.data > hoje) ?? ord[ord.length - 1];
}

// ─── assiduidade ────────────────────────────────────────────────────────────

export interface Assiduidade {
  presentes: number; ausentes: number; ferias: number; justificados: number;
  /** sessões que entram na conta (presente + ausente); férias e justificado ficam de fora */
  base: number;
  /** 0–100, ou null quando ainda não há sessão contada */
  percentual: number | null;
}

/**
 * Assiduidade de um membro nas sessões já realizadas.
 * Conta só quem tem registro de presença em sessão Realizada; Férias e Justificado não entram na porcentagem
 * (não é falta), e uma sessão sem registro para o membro (ele entrou na lista depois) também não conta.
 */
export function calcularAssiduidade(
  membroId: string, sessoesRealizadas: Array<Pick<SessaoDss, 'id'>>, situacaoPor: Map<string, SituacaoPresenca>,
): Assiduidade {
  let presentes = 0, ausentes = 0, ferias = 0, justificados = 0;
  for (const s of sessoesRealizadas) {
    const sit = situacaoPor.get(`${s.id}|${membroId}`);
    if (sit === 'Presente') presentes++;
    else if (sit === 'Ausente') ausentes++;
    else if (sit === 'Férias') ferias++;
    else if (sit === 'Justificado') justificados++;
  }
  const base = presentes + ausentes;
  return { presentes, ausentes, ferias, justificados, base, percentual: base === 0 ? null : Math.round((presentes / base) * 100) };
}

export function mapaSituacoes(presencas: PresencaDss[]): Map<string, SituacaoPresenca> {
  return new Map(presencas.map(p => [`${p.sessao_id}|${p.membro_id}`, p.situacao] as const));
}

// ─── lista de presença para imprimir (FOR-TR-RCH-030-01) ────────────────────

/** Divide os nomes em páginas de 12 linhas; a última é completada com linhas em branco (para quem chegar na hora). */
export function paginarMembros(nomes: Array<{ nome: string; setor: string }>): Array<Array<{ nome: string; setor: string }>> {
  const paginas: Array<Array<{ nome: string; setor: string }>> = [];
  for (let i = 0; i < nomes.length; i += LINHAS_POR_PAGINA_DSS) paginas.push(nomes.slice(i, i + LINHAS_POR_PAGINA_DSS));
  if (paginas.length === 0) paginas.push([]);
  const ultima = paginas[paginas.length - 1];
  while (ultima.length < LINHAS_POR_PAGINA_DSS) ultima.push({ nome: '', setor: '' });
  return paginas;
}

export interface ListaParaImprimir { lista: Pick<ListaDss, 'nome' | 'local'>; membros: Array<{ nome: string; setor: string | null }> }

export interface EntradaImpressaoDss {
  sessoes: Array<Pick<SessaoDss, 'data' | 'assunto' | 'conteudo' | 'duracao_minutos' | 'instrutor'>>;
  listas: ListaParaImprimir[];
  formulario: FormularioDss;
  /** endereço do site (ex.: https://…), para carregar o logotipo na janela de impressão */
  origem: string;
}

/** Quantas páginas a impressão terá (cada sessão × cada lista, 12 nomes por página). */
export function contarPaginas(listas: Array<{ membros: unknown[] }>, qtdSessoes: number): number {
  return qtdSessoes * listas.reduce((a, l) => a + Math.max(1, Math.ceil(l.membros.length / LINHAS_POR_PAGINA_DSS)), 0);
}

/**
 * Página HTML completa (A4) com uma lista de presença por sessão e por equipe, no modelo FOR-TR-RCH-030-01:
 * cabeçalho com logotipo e código, DATA / TÍTULO, CONTEÚDO / LOCAL / DURAÇÃO, INSTRUTOR, NOME / SETOR / ASSINATURA
 * (12 linhas por página) e o rodapé PREVISTO / PARTICIPANTES. Todo texto vindo do cadastro passa por esc().
 * Abre em janela própria e já chama a impressão: várias equipes e sessões saem juntas, em um só trabalho de impressão.
 */
export function montarListasDssHtml(e: EntradaImpressaoDss): string {
  const sessoes = [...e.sessoes].sort((a, b) => a.data.localeCompare(b.data));
  const paginasHtml: string[] = [];
  for (const s of sessoes) {
    for (const { lista, membros } of e.listas) {
      const paginas = paginarMembros(membros.map(m => ({ nome: m.nome, setor: m.setor ?? '' })));
      paginas.forEach((linhas, i) => {
        const ultima = i === paginas.length - 1;
        paginasHtml.push(`
<section class="pagina">
  <table class="cab">
    <tr>
      <td class="logo" rowspan="2"><img src="${esc(e.origem)}/images/tiger-rentank-logo.png" alt="Tiger Rentank" /></td>
      <td class="cod">${esc(e.formulario.codigo)}</td>
    </tr>
    <tr>
      <td class="tit"><span class="titulo">${esc(e.formulario.titulo)}</span><span class="rev">${esc(e.formulario.data)} &nbsp; ${esc(e.formulario.revisao)}${paginas.length > 1 ? ` &nbsp; · &nbsp; Pág. ${i + 1}/${paginas.length}` : ''}</span></td>
    </tr>
  </table>
  <table class="dados">
    <tr><th style="width:18%">DATA</th><th>TÍTULO DO TREINAMENTO</th></tr>
    <tr><td class="c b">${esc(dataBR(s.data))}</td><td>${esc(e.formulario.titulo_treinamento)} · ${esc(lista.nome)}</td></tr>
  </table>
  <table class="dados">
    <tr><th>CONTEÚDO PROGRAMÁTICO</th><th style="width:14%">LOCAL DO TREINAMENTO</th><th style="width:14%">DURAÇÃO DO TREINAMENTO</th></tr>
    <tr><td><ul>${itensConteudo(s).map(t => `<li>${esc(t)}</li>`).join('')}</ul></td><td class="c">${esc(lista.local)}</td><td class="c">${esc(formatarDuracaoDss(s.duracao_minutos))}</td></tr>
  </table>
  <table class="dados">
    <tr><th>INSTRUTOR</th><th style="width:34%">ASSINATURA</th></tr>
    <tr><td class="inst">${esc(s.instrutor)}</td><td></td></tr>
  </table>
  <table class="lista">
    <tr><th style="width:50%">NOME FUNCIONÁRIO</th><th style="width:16%">SETOR</th><th>ASSINATURA</th></tr>
    ${linhas.map(l => `<tr><td>${esc(l.nome)}</td><td class="c">${esc(l.setor)}</td><td></td></tr>`).join('')}
  </table>
  ${ultima ? `<table class="rodape"><tr><td>PREVISTO: <b>${membros.length}</b></td><td>PARTICIPANTES: <span class="traco"></span></td></tr></table>` : ''}
</section>`);
      });
    }
  }
  const titulo = sessoes.length === 1 ? `${e.formulario.codigo} — ${dataBR(sessoes[0].data)}` : `${e.formulario.codigo} — ${sessoes.length} sessões`;
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<style>
  @page { size: A4; margin: 9mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #000; background: #fff; margin: 0; font-size: 11px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .pagina { page-break-after: always; }
  .pagina:last-child { page-break-after: auto; }
  table { border-collapse: collapse; width: 100%; margin-bottom: 6px; }
  td, th { border: 1px solid #000; padding: 4px 7px; vertical-align: middle; }
  th { background: #d9d9d9; font-size: 8.5px; font-weight: normal; letter-spacing: .03em; text-align: left; padding: 2px 6px; }
  .c { text-align: center; }
  .b { font-weight: bold; }
  .cab td.logo { width: 33%; text-align: center; padding: 4px; }
  .cab img { max-width: 100%; max-height: 64px; }
  .cab td.cod { background: #000; color: #fff; font-size: 19px; font-weight: bold; text-align: right; padding: 3px 8px; height: 9mm; }
  .cab td.tit { height: 14mm; }
  .cab .titulo { font-size: 15px; font-weight: bold; }
  .cab .rev { float: right; font-size: 9px; margin-top: 5px; }
  .dados td { height: 9mm; }
  .dados td.inst { height: 11mm; }
  .dados ul { margin: 0; padding-left: 16px; }
  .dados li { margin: 1px 0; }
  .lista td { height: 12.2mm; }
  .lista td:nth-child(1) { font-size: 12px; }
  .rodape td { border: none; padding: 3px 2px; font-size: 10px; }
  .rodape td:last-child { text-align: right; }
  .traco { display: inline-block; width: 38mm; border-bottom: 1px solid #000; }
</style></head><body>
${paginasHtml.join('')}
<script>window.addEventListener('load', function () { setTimeout(function () { window.print(); }, 500); });<\/script>
</body></html>`;
}
