// Análise de Risco (PGR / PGRO): documento para imprimir ou salvar em PDF.
// Janela própria + window.print (mesmo padrão dos demais documentos do portal), em A4 paisagem, no papel timbrado da Tiger.
// Só lê os dados já carregados na tela; não grava nada.

import {
  SEVERIDADES, PROBABILIDADES, FAIXAS, NOME_CATEGORIA, ORDEM_FAIXAS,
  celulasDaMatriz, resumoPerigos, situacaoRevisao, ultimaRevisao, faixaDoRisco, listaDe, dataBR, nomeSeveridade, nomeProbabilidade,
  type Analise, type Revisao, type Perigo, type ItemInventario, type Atribuicao, type Faixa, type Cenario,
} from '@/lib/analise-risco';

const RAZAO_SOCIAL = ['Tiger Rentank do Brasil Equipamentos', 'Industriais Ltda.'];
const TELEFONE_EMPRESA = 'Tel.: +55 (22) 2771 2271';
const SITE_EMPRESA = 'www.tiger-rentank.com.br';

const esc = (s: string | number | null | undefined) =>
  String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
const par = (t: string | null | undefined) => esc(t).replace(/\n/g, '<br>');

const COR_FAIXA: Record<Faixa, { fundo: string; texto: string }> = {
  aceitavel: { fundo: '#c8efd6', texto: '#14532d' },
  moderado: { fundo: '#fde7a0', texto: '#713f12' },
  inaceitavel: { fundo: '#f8bcbc', texto: '#7f1d1d' },
};

const CSS = `
  @page { size: A4 landscape; margin: 10mm 12mm 16mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; background: #fff; margin: 0; font-size: 11px; line-height: 1.4; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  table.pg { width: 100%; border-collapse: collapse; }
  table.pg > tbody > tr > td, table.pg > tfoot > tr > td { padding: 0; vertical-align: top; }
  .reserva-rodape { height: 8mm; }
  .topo { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding-bottom: 8px; border-bottom: 2px solid #d9a400; }
  .topo img.logo { height: 52px; }
  .topo .empresa { font-size: 9px; line-height: 1.35; min-width: 190px; }
  .topo .empresa b { font-size: 9.5px; }
  .topo .empresa p { margin: 0 0 4px; }
  .rodape { position: fixed; left: 0; right: 0; bottom: 0; padding-top: 4px; border-top: 2px solid #e8d9a0; font-size: 9.5px; display: flex; justify-content: space-between; }
  .rodape b { font-style: italic; }
  h1.rel { font-size: 18px; margin: 12px 0 2px; }
  .sub { color: #444; font-size: 11px; margin: 0 0 8px; }
  h2.sec { font-size: 12.5px; margin: 16px 0 6px; padding-left: 8px; border-left: 4px solid #d9a400; page-break-after: avoid; }
  table.info { width: 100%; border-collapse: collapse; margin: 4px 0; }
  table.info td { border: 1px solid #bbb; padding: 3px 7px; font-size: 10.5px; vertical-align: top; }
  table.info td.k { width: 14%; background: #f3f0e4; font-weight: bold; font-size: 9px; text-transform: uppercase; letter-spacing: .03em; }
  .duas { display: flex; gap: 18px; page-break-inside: avoid; }
  .duas > div { flex: 1; }
  .duas .tit { font-weight: bold; font-size: 11px; margin: 0 0 4px; }
  table.mx { border-collapse: separate; border-spacing: 2px; width: 100%; text-align: center; table-layout: fixed; }
  table.mx th { font-size: 8px; font-weight: bold; color: #444; padding: 1px; }
  table.mx th.l { text-align: right; width: 17%; padding-right: 4px; }
  table.mx td { height: 24px; font-size: 12px; font-weight: bold; border-radius: 3px; border: 1px solid rgba(0,0,0,.15); line-height: 1; }
  table.mx td small { display: block; font-size: 7px; font-weight: normal; opacity: .7; margin-top: 2px; }
  table.mx td.vz { opacity: .45; font-weight: normal; }
  .barra { display: flex; height: 7px; border-radius: 4px; overflow: hidden; margin: 6px 0 2px; }
  .cont { font-size: 10.5px; margin: 0; }
  .leg { font-size: 9px; color: #444; margin: 6px 0 0; }
  .leg span.q { display: inline-block; width: 9px; height: 9px; border-radius: 2px; margin: 0 3px -1px 8px; border: 1px solid rgba(0,0,0,.2); }
  table.lista { width: 100%; border-collapse: collapse; }
  table.lista thead { display: table-header-group; }
  table.lista th { background: #f3f0e4; border: 1px solid #bbb; padding: 3px 5px; font-size: 8.5px; text-align: left; text-transform: uppercase; letter-spacing: .03em; }
  table.lista td { border: 1px solid #ccc; padding: 3px 5px; font-size: 10px; vertical-align: top; }
  table.lista tr { page-break-inside: avoid; }
  table.lista tbody.junto { break-inside: avoid; }
  table.lista tr.grupo { break-after: avoid; }
  table.lista tr.grupo td { background: #111; color: #fff; font-weight: bold; font-size: 9.5px; letter-spacing: .04em; text-transform: uppercase; }
  table.lista td.n { width: 3.5%; text-align: center; font-weight: bold; color: #555; }
  table.lista td.r { width: 8.5%; text-align: center; white-space: nowrap; }
  table.lista ul { margin: 0; padding-left: 13px; }
  table.lista li { margin: 0 0 1px; }
  .chip { display: inline-block; min-width: 24px; padding: 1px 5px; border-radius: 9px; font-weight: bold; font-size: 11px; border: 1px solid rgba(0,0,0,.2); }
  .sp { font-size: 8.5px; color: #555; }
  .fx { font-size: 8.5px; font-weight: bold; }
  .peq { color: #555; font-size: 9px; }
  .assina { margin-top: 30px; text-align: center; font-size: 10.5px; page-break-inside: avoid; }
  .assina .traco { width: 80mm; border-top: 1px solid #111; margin: 0 auto 3px; }
  .nota { font-size: 9.5px; color: #555; margin: 6px 0 0; }
`;

const SCRIPT_IMPRIMIR = `<script>window.addEventListener('load', function () { setTimeout(function () { window.print(); }, 500); });<\/script>`;

export interface EntradaImpressaoAnalise {
  analise: Analise; revisoes: Revisao[]; perigos: Perigo[]; inventario: ItemInventario[]; atribuicoes: Atribuicao[];
  hoje: string; origem: string;
}

function chip(risco: number | null, sev: number | null, prob: number | null): string {
  const fx = faixaDoRisco(risco);
  if (!fx || risco === null) return '<span class="peq">sem cenário</span>';
  const c = COR_FAIXA[fx];
  return `<span class="chip" style="background:${c.fundo};color:${c.texto}">${risco}</span><div class="sp">S${sev} × P${prob}</div><div class="fx" style="color:${c.texto}">${esc(FAIXAS[fx].rotulo)}</div>`;
}

function matriz(perigos: Perigo[], cenario: Cenario, titulo: string): string {
  const cel = celulasDaMatriz(perigos, cenario);
  const sevs = [...SEVERIDADES].reverse();
  const cab = `<tr><th class="l"></th>${sevs.map(s => `<th>${s.valor}<br>${esc(s.curto)}</th>`).join('')}</tr>`;
  const linhas = PROBABILIDADES.map(p => `<tr><th class="l">${p.valor} ${esc(p.curto)}</th>${sevs.map(s => {
    const n = (cel.get(`${p.valor}-${s.valor}`) ?? []).length;
    const fx = faixaDoRisco(p.valor * s.valor) as Faixa;
    const c = COR_FAIXA[fx];
    return `<td class="${n ? '' : 'vz'}" style="background:${c.fundo};color:${c.texto}">${n || '·'}<small>${p.valor * s.valor}</small></td>`;
  }).join('')}</tr>`).join('');
  return `<div><p class="tit">${esc(titulo)}</p><table class="mx">${cab}${linhas}</table></div>`;
}

function barra(cont: Record<Faixa, number>, total: number): string {
  if (!total) return '';
  return `<div class="barra">${ORDEM_FAIXAS.map(f => cont[f] ? `<div style="width:${(cont[f] / total) * 100}%;background:${COR_FAIXA[f].fundo};border-right:1px solid #fff"></div>` : '').join('')}</div>`;
}

function tabelaPerigos(analise: Analise, perigos: Perigo[]): string {
  const processos = analise.categoria === 'Processos';
  const grupoDe = (p: Perigo) => (processos ? p.departamento ?? p.atividade : p.atividade) ?? 'Sem atividade';
  const grupos = new Map<string, Perigo[]>();
  for (const p of [...perigos].sort((a, b) => a.numero - b.numero)) { const k = grupoDe(p); const l = grupos.get(k); if (l) l.push(p); else grupos.set(k, [p]); }
  const linhas = [...grupos.entries()].map(([nome, lista]) => `<tbody class="g${lista.length <= 4 ? ' junto' : ''}"><tr class="grupo"><td colspan="5">${esc(nome)} · ${lista.length}</td></tr>${lista.map(p => {
    const medidas = listaDe(p.medidas);
    const detalhes = [processos && p.atividade ? esc(p.atividade) : '', p.efeito ? `${processos ? 'Risco / oportunidade' : 'Efeito'}: ${esc(p.efeito)}` : '',
      p.pessoal_exposto ? `${processos ? 'Afetados' : 'Expostos'}: ${esc(p.pessoal_exposto)}` : '', p.habitual ? '' : 'Exposição não habitual'].filter(Boolean);
    return `<tr>
  <td class="n">${p.numero}</td>
  <td style="width:30%"><b>${esc(p.perigo)}</b>${detalhes.map(d => `<div class="peq">${d}</div>`).join('')}</td>
  <td class="r">${chip(p.risco, p.severidade, p.probabilidade)}</td>
  <td>${medidas.length ? `<ul>${medidas.map(m => `<li>${esc(m)}</li>`).join('')}</ul>` : '<span class="peq">—</span>'}</td>
  <td class="r">${chip(p.risco_pos, p.sev_pos, p.prob_pos)}</td>
</tr>`;
  }).join('')}</tbody>`).join('');
  return `<table class="lista"><thead><tr><th>Nº</th><th>Perigo</th><th style="text-align:center">Risco hoje</th><th>Medidas de redução de risco</th><th style="text-align:center">Risco após as ações</th></tr></thead>${linhas}</table>`;
}

function tabelaInventario(itens: ItemInventario[]): string {
  const linhas = [...itens].sort((a, b) => a.ordem - b.ordem).map(i => {
    const controles = listaDe(i.controles_existentes);
    return `<tr>
  <td><b>${esc(i.perigo)}</b></td><td>${par(i.riscos_agravos)}</td><td>${par(i.causas_fonte)}</td>
  <td>${controles.length ? `<ul>${controles.map(c => `<li>${esc(c)}</li>`).join('')}</ul>` : ''}</td>
  <td>${par(i.populacao_exposta)}</td><td>${par(i.exposicao)}</td><td>${par(i.monitoramento)}</td>
</tr>`;
  }).join('');
  return `<table class="lista"><thead><tr><th>Perigo / fator de risco</th><th>Riscos / agravos</th><th>Causas / fonte</th><th>Controles existentes</th><th>População exposta</th><th>Exposição</th><th>Monitoramento</th></tr></thead><tbody>${linhas}</tbody></table>`;
}

function tabelasAtividades(itens: Atribuicao[]): string {
  const ordenado = [...itens].sort((a, b) => a.ordem - b.ordem);
  const atrib = ordenado.filter(i => i.tipo === 'atribuicao');
  const ativ = ordenado.filter(i => i.tipo === 'atividade');
  const blocoAtrib = atrib.length ? `<h2 class="sec">Atribuições (setor · função)</h2>
<table class="lista"><thead><tr><th style="width:22%">Setor</th><th style="width:22%">Função</th><th>Atividade</th></tr></thead><tbody>${atrib.map(i => `<tr><td>${esc(i.setor)}</td><td>${esc(i.funcao)}</td><td>${par(i.atividade)}</td></tr>`).join('')}</tbody></table>` : '';
  const blocoAtiv = ativ.length ? `<h2 class="sec">Atividades (operação)</h2>
<table class="lista"><thead><tr><th style="width:22%">Operação</th><th style="width:30%">Atividade</th><th>Descrição</th></tr></thead><tbody>${ativ.map(i => `<tr><td>${esc(i.setor)}</td><td>${par(i.atividade)}</td><td>${par(i.descricao)}</td></tr>`).join('')}</tbody></table>` : '';
  return blocoAtrib + blocoAtiv;
}

/** Documento completo da análise (A4 paisagem): dados, matrizes, perigos com medidas, inventário, atividades e histórico de revisões. */
export function montarAnaliseHtml(e: EntradaImpressaoAnalise): string {
  const { analise: a, revisoes, perigos, inventario, atribuicoes } = e;
  const ultima = ultimaRevisao(revisoes);
  const sit = situacaoRevisao(revisoes, e.hoje);
  const resumo = resumoPerigos(perigos);
  const titulo = `${a.sigla} — ${a.titulo}`;
  const legenda = ORDEM_FAIXAS.slice().reverse().map(f => `<span class="q" style="background:${COR_FAIXA[f].fundo}"></span>${esc(FAIXAS[f].rotulo)} ${esc(FAIXAS[f].intervalo)}`).join('');
  const contagem = (cont: Record<Faixa, number>) => `<b>${cont.inaceitavel}</b> inaceitáveis · ${cont.moderado} moderados · ${cont.aceitavel} aceitáveis`;
  const vigencia = sit.proxima ? `${sit.situacao === 'vencida' ? 'revisão venceu em' : 'próxima revisão até'} ${dataBR(sit.proxima)}` : 'sem revisão registrada';

  const revisoesOrd = [...revisoes].sort((x, y) => y.data.localeCompare(x.data) || y.revisao - x.revisao);
  const corpo = `<section>
<div class="topo">
  <img class="logo" src="${esc(e.origem)}/images/tiger-rentank-logo.png" alt="Tiger Rentank" />
  <div class="empresa">
    <p><b>${RAZAO_SOCIAL.map(esc).join('<br>')}</b></p>
    <p>${esc(TELEFONE_EMPRESA)}<br>${esc(SITE_EMPRESA)}</p>
  </div>
</div>
<h1 class="rel">Análise de Risco — ${esc(titulo)}</h1>
<p class="sub">${ultima ? `Rev ${esc(ultima.revisao)} · ${esc(dataBR(ultima.data))} · ` : ''}${esc(vigencia)}</p>
<table class="info">
  <tr><td class="k">Tipo de risco</td><td>${esc(NOME_CATEGORIA[a.categoria])}</td><td class="k">Local</td><td>${esc(a.local_analise ?? '—')}</td></tr>
  <tr><td class="k">Abrangência</td><td>${esc(a.site ?? '—')}</td><td class="k">Aprovador</td><td>${esc(a.aprovador ?? '—')}</td></tr>
  <tr><td class="k">Equipe</td><td colspan="3">${par(a.responsaveis ?? '—')}</td></tr>
  ${a.contexto ? `<tr><td class="k">Contexto e objeto de estudo</td><td colspan="3">${par(a.contexto)}</td></tr>` : ''}
  ${a.observacoes ? `<tr><td class="k">Observações</td><td colspan="3">${par(a.observacoes)}</td></tr>` : ''}
</table>

<h2 class="sec">Matriz de risco · ${resumo.total} perigos</h2>
<div class="duas">
  <div>${matriz(perigos, 'atual', 'Hoje (com os controles atuais)')}${barra(resumo.atual, resumo.total)}<p class="cont">${contagem(resumo.atual)}</p></div>
  <div>${matriz(perigos, 'apos', 'Após as ações (medidas de redução de risco)')}${barra(resumo.apos, resumo.total - resumo.semCenarioApos)}<p class="cont">${contagem(resumo.apos)}${resumo.semCenarioApos ? ` · ${resumo.semCenarioApos} sem cenário` : ''}</p></div>
</div>
<p class="leg">Linhas: probabilidade · colunas: severidade · número pequeno na célula = risco (severidade × probabilidade) ${legenda}</p>

<h2 class="sec">Perigos e medidas de redução de risco</h2>
${perigos.length ? tabelaPerigos(a, perigos) : '<p class="peq">Nenhum perigo cadastrado.</p>'}

${inventario.length ? `<h2 class="sec">Inventário de perigos / fatores de risco</h2>${tabelaInventario(inventario)}` : ''}
${tabelasAtividades(atribuicoes)}

<h2 class="sec">Histórico de revisões</h2>
${revisoesOrd.length ? `<table class="lista"><thead><tr><th style="width:7%">Rev</th><th style="width:11%">Data</th><th style="width:30%">O que foi revisado</th><th>Participantes</th></tr></thead><tbody>${revisoesOrd.map(r => `<tr><td><b>${esc(r.revisao)}</b></td><td>${esc(dataBR(r.data))}</td><td>${esc(r.descricao ?? '')}</td><td>${par(r.participantes)}</td></tr>`).join('')}</tbody></table>` : '<p class="peq">Nenhuma revisão registrada.</p>'}

<div class="assina"><div class="traco"></div><b>${esc(a.aprovador ?? 'Aprovador')}</b></div>
<p class="nota">Escala: severidade 1 a 5 × probabilidade 1 a 4 = risco de 1 a 20 (aceitável 1–4, moderado 5–9, inaceitável 10–20). Severidade: ${SEVERIDADES.slice().reverse().map(s => `${s.valor} ${esc(nomeSeveridade(s.valor))}`).join(', ')}. Probabilidade: ${PROBABILIDADES.slice().reverse().map(p => `${p.valor} ${esc(nomeProbabilidade(p.valor))}`).join(', ')}.</p>
</section>`;

  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(`Análise de Risco — ${titulo}${ultima ? ` — Rev ${ultima.revisao}` : ''}`)}</title>
<style>${CSS}</style></head><body>
<table class="pg"><tbody><tr><td>${corpo}</td></tr></tbody><tfoot><tr><td><div class="reserva-rodape"></div></td></tr></tfoot></table>
<div class="rodape"><b>Make it happen.</b><span>${esc(titulo)} · emitido em ${esc(dataBR(e.hoje))} pelo Portal QSMS</span></div>
${SCRIPT_IMPRIMIR}
</body></html>`;
}
