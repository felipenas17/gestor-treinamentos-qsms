'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Search, ChevronRight, AlertTriangle, Trash2 } from 'lucide-react';
import { supabase, hojeSP } from '@/lib/supabase';
import {
  SIGLAS, CATEGORIAS, NOME_CATEGORIA, SELO_REVISAO,
  celulasDaMatriz, resumoPerigos, situacaoRevisao, ultimaRevisao, tituloCompleto, dataBR, normalizarBusca, validarAnalise,
  type Analise, type Cenario, type Categoria, type FormAnalise, type SituacaoRevisao,
} from '@/lib/analise-risco';
import { useCarga, lerTudo, DADOS_VAZIOS, msgErro } from './analise-risco-dados';
import {
  INPUT, BTN_PRIMARIO, Tile, TILE_NEUTRO, TILE_ALERTA, TILE_PERIGO, TILE_VERDE, Selo, Rotulo, Vazio, Carregando, FalhaCarga,
  BotaoAtualizar, Pills, Modal, BotaoExcluir, BarraFaixas, MatrizRisco, LegendaFaixas, type PropsTela,
} from './analise-risco-ui';
import AnaliseRiscoDetalhe from './analise-risco-detalhe';

// SMS › Gestão de Riscos › Análise de Risco: as análises de risco (PGR / PGRO) de cada local, processo e setor.
// A matriz e os totais são calculados a partir de severidade × probabilidade; a revisão é anual, contada da última revisão.
// Não altera a LAAIPR, os Programas SST, o Score nem o Diagnóstico.

type FiltroCategoria = Categoria | 'todas';
type FiltroSituacao = SituacaoRevisao | 'todas';

const formVazio = (): FormAnalise => ({ sigla: 'PGRO', titulo: '', categoria: 'SST', local_analise: '', site: '', contexto: '', responsaveis: '', aprovador: '', observacoes: '' });
const formDe = (a: Analise): FormAnalise => ({
  sigla: a.sigla, titulo: a.titulo, categoria: a.categoria, local_analise: a.local_analise ?? '', site: a.site ?? '', contexto: a.contexto ?? '',
  responsaveis: a.responsaveis ?? '', aprovador: a.aprovador ?? '', observacoes: a.observacoes ?? '',
});
const ouNulo = (s: string) => (s.trim() ? s.trim() : null);

export default function AnaliseRiscoScreen({ onToast, onNavigate }: PropsTela) {
  const [hoje] = useState(() => hojeSP());
  const { dados, carregando, erro, carregar } = useCarga(lerTudo, DADOS_VAZIOS);
  const { analises, revisoes, perigos, inventario, atribuicoes } = dados;

  const [selId, setSelId] = useState<string | null>(null);
  const [categoria, setCategoria] = useState<FiltroCategoria>('todas');
  const [local, setLocal] = useState('');
  const [situacao, setSituacao] = useState<FiltroSituacao>('todas');
  const [busca, setBusca] = useState('');
  const [cenario, setCenario] = useState<Cenario>('atual');

  const [modal, setModal] = useState<{ analise: Analise | null } | null>(null);
  const [f, setF] = useState<FormAnalise>(formVazio());
  const [dataRev0, setDataRev0] = useState(hoje);
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  // tudo o que cada análise precisa, calculado uma vez
  const linhas = useMemo(() => analises.map(a => {
    const revs = revisoes.filter(r => r.analise_id === a.id);
    const pgs = perigos.filter(p => p.analise_id === a.id);
    return { a, revs, pgs, resumo: resumoPerigos(pgs), rev: situacaoRevisao(revs, hoje), ultima: ultimaRevisao(revs) };
  }).sort((x, y) => tituloCompleto(x.a).localeCompare(tituloCompleto(y.a), 'pt-BR')), [analises, revisoes, perigos, hoje]);

  const locais = useMemo(() => Array.from(new Set(analises.map(a => a.local_analise).filter((x): x is string => !!x))).sort((a, b) => a.localeCompare(b, 'pt-BR')), [analises]);
  const aposBusca = useMemo(() => {
    const b = normalizarBusca(busca.trim());
    return linhas.filter(l => !b || normalizarBusca(`${tituloCompleto(l.a)} ${l.a.local_analise ?? ''} ${l.a.site ?? ''}`).includes(b));
  }, [linhas, busca]);
  const filtradas = useMemo(() => aposBusca.filter(l =>
    (categoria === 'todas' || l.a.categoria === categoria) && (!local || l.a.local_analise === local) && (situacao === 'todas' || l.rev.situacao === situacao)),
  [aposBusca, categoria, local, situacao]);

  const totais = useMemo(() => {
    const pgs = filtradas.flatMap(l => l.pgs);
    const r = resumoPerigos(pgs);
    const vencidas = filtradas.filter(l => l.rev.situacao === 'vencida').length;
    const proxima = filtradas.filter(l => l.rev.proxima && l.rev.situacao !== 'vencida').sort((x, y) => (x.rev.proxima ?? '').localeCompare(y.rev.proxima ?? ''))[0] ?? null;
    return { pgs, r, vencidas, proxima, sst: filtradas.filter(l => l.a.categoria === 'SST').length, proc: filtradas.filter(l => l.a.categoria === 'Processos').length };
  }, [filtradas]);
  const celulasGerais = useMemo(() => celulasDaMatriz(totais.pgs, cenario), [totais.pgs, cenario]);

  const contagemSituacao = (s: SituacaoRevisao) => aposBusca.filter(l => (categoria === 'todas' || l.a.categoria === categoria) && (!local || l.a.local_analise === local) && l.rev.situacao === s).length;

  const selecionada = selId ? linhas.find(l => l.a.id === selId) ?? null : null;

  // ─── cadastro / edição dos dados da análise ───────────────────────────────
  const abrirModal = (a: Analise | null) => { setErroModal(null); setF(a ? formDe(a) : formVazio()); setDataRev0(hoje); setModal({ analise: a }); };
  const fecharModal = () => { setModal(null); setErroModal(null); };
  const set = <K extends keyof FormAnalise>(k: K, v: FormAnalise[K]) => setF(p => ({ ...p, [k]: v }));
  const problema = modal ? (validarAnalise(f, analises, modal.analise) ?? (!modal.analise && !/^\d{4}-\d{2}-\d{2}$/.test(dataRev0) ? 'Informe a data da emissão (Rev 0).' : null)) : null;

  const salvar = async () => {
    if (!supabase || !modal || problema) return;
    setSalvando(true); setErroModal(null);
    const payload = {
      sigla: f.sigla, titulo: f.titulo.trim(), categoria: f.categoria, local_analise: ouNulo(f.local_analise), site: ouNulo(f.site),
      contexto: ouNulo(f.contexto), responsaveis: ouNulo(f.responsaveis), aprovador: ouNulo(f.aprovador), observacoes: ouNulo(f.observacoes),
    };
    try {
      if (modal.analise) {
        const { error } = await supabase.from('risco_analises').update(payload).eq('id', modal.analise.id);
        if (error) throw error;
        onToast?.('Dados da análise salvos.', 'success');
      } else {
        const { data, error } = await supabase.from('risco_analises').insert(payload).select('id').single();
        if (error) throw error;
        const novoId = String((data as { id: unknown }).id);
        const rev = await supabase.from('risco_analise_revisoes').insert({ analise_id: novoId, revisao: 0, data: dataRev0, descricao: 'Emissão inicial' });
        if (rev.error) {
          await supabase.from('risco_analises').delete().eq('id', novoId);   // não deixa análise sem revisão para trás
          throw rev.error;
        }
        setSelId(novoId);
        onToast?.('Análise criada com a Rev 0.', 'success');
      }
      await carregar();
      fecharModal();
    } catch (e) {
      setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    if (!supabase || !modal?.analise) return;
    const a = modal.analise;
    const n = perigos.filter(p => p.analise_id === a.id).length;
    if (!window.confirm(`Excluir ${tituloCompleto(a)}?\n\nIsso apaga também os ${n} perigos, o inventário, as revisões e as atividades desta análise. Não dá para desfazer.`)) return;
    setSalvando(true); setErroModal(null);
    try {
      const { error } = await supabase.from('risco_analises').delete().eq('id', a.id);
      if (error) throw error;
      setSelId(null);
      await carregar();
      fecharModal();
      onToast?.('Análise excluída.', 'success');
    } catch (e) {
      setErroModal(`Não foi possível excluir: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const modalAnalise = modal && (
    <Modal titulo={modal.analise ? 'Dados da análise' : 'Nova análise de risco'} subtitulo={modal.analise ? tituloCompleto(modal.analise) : 'Depois de criar, cadastre os perigos dentro da análise.'}
      onClose={fecharModal} onSubmit={() => void salvar()} podeSalvar={!problema} salvando={salvando} erro={erroModal} testid="modal-analise"
      rodapeEsquerda={modal.analise ? <BotaoExcluir onClick={() => void excluir()} disabled={salvando} rotulo="Excluir análise" testid="btn-excluir-analise" icone={<Trash2 className="w-3.5 h-3.5" />} /> : undefined}>
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
        <Rotulo texto="Documento"><select value={f.sigla} onChange={e => set('sigla', e.target.value as FormAnalise['sigla'])} className={`${INPUT} w-full`} data-testid="f-sigla">{SIGLAS.map(s => <option key={s} value={s}>{s}</option>)}</select></Rotulo>
        <Rotulo texto="Nome da análise" className="sm:col-span-2"><input value={f.titulo} onChange={e => set('titulo', e.target.value)} className={`${INPUT} w-full`} placeholder="Ex.: Administrativo" data-testid="f-titulo" /></Rotulo>
      </div>
      <Rotulo texto="Tipo de risco">
        <select value={f.categoria} onChange={e => set('categoria', e.target.value as Categoria)} className={`${INPUT} w-full`} data-testid="f-categoria">
          {CATEGORIAS.map(c => <option key={c} value={c}>{NOME_CATEGORIA[c]}</option>)}
        </select>
      </Rotulo>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Rotulo texto="Local da análise"><input value={f.local_analise} onChange={e => set('local_analise', e.target.value)} className={`${INPUT} w-full`} placeholder="Ex.: Tiger Rentank Base de Macaé" data-testid="f-local" /></Rotulo>
        <Rotulo texto="Site / abrangência"><input value={f.site} onChange={e => set('site', e.target.value)} className={`${INPUT} w-full`} placeholder="Ex.: Macaé" data-testid="f-site" /></Rotulo>
      </div>
      <Rotulo texto="Contexto e objeto de estudo"><textarea value={f.contexto} onChange={e => set('contexto', e.target.value)} rows={3} className={`${INPUT} w-full`} data-testid="f-contexto" /></Rotulo>
      <Rotulo texto="Responsáveis pela análise (equipe)"><textarea value={f.responsaveis} onChange={e => set('responsaveis', e.target.value)} rows={2} className={`${INPUT} w-full`} data-testid="f-responsaveis" /></Rotulo>
      <Rotulo texto="Aprovador"><input value={f.aprovador} onChange={e => set('aprovador', e.target.value)} className={`${INPUT} w-full`} placeholder="Nome — cargo" data-testid="f-aprovador" /></Rotulo>
      <Rotulo texto="Observações"><textarea value={f.observacoes} onChange={e => set('observacoes', e.target.value)} rows={2} className={`${INPUT} w-full`} data-testid="f-observacoes" /></Rotulo>
      {!modal.analise && (
        <Rotulo texto="Data da emissão (Rev 0)"><input type="date" value={dataRev0} onChange={e => setDataRev0(e.target.value)} className={`${INPUT} w-full sm:w-48`} data-testid="f-data-rev0" /></Rotulo>
      )}
      {problema && <p className="text-[11px] text-amber-700" data-testid="problema-analise">{problema}</p>}
    </Modal>
  );

  // ─── detalhe de uma análise ───────────────────────────────────────────────
  if (selecionada) {
    return (
      <>
        <AnaliseRiscoDetalhe
          analise={selecionada.a} revisoes={selecionada.revs} perigos={selecionada.pgs}
          inventario={inventario.filter(i => i.analise_id === selecionada.a.id)} atribuicoes={atribuicoes.filter(x => x.analise_id === selecionada.a.id)}
          hoje={hoje} carregando={carregando} onVoltar={() => setSelId(null)} onEditarDados={() => abrirModal(selecionada.a)} onAlterado={carregar} onToast={onToast} onNavigate={onNavigate}
        />
        {modalAnalise}
      </>
    );
  }

  // ─── visão geral ──────────────────────────────────────────────────────────
  const primeiraCarga = carregando && analises.length === 0 && !erro;
  return (
    <div className="p-4 sm:p-6 space-y-4" data-testid="analise-risco-screen">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-800">Análise de Risco · PGR / PGRO</h2>
          <p className="text-[11px] text-slate-500">Perigos de cada local, processo e setor, com o risco (severidade × probabilidade) hoje e depois das ações. Revisão anual.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <BotaoAtualizar carregando={carregando} onClick={() => void carregar()} />
          <button type="button" onClick={() => abrirModal(null)} className={BTN_PRIMARIO} data-testid="btn-nova-analise"><Plus className="w-3.5 h-3.5" />Nova análise</button>
        </div>
      </div>

      {primeiraCarga ? <Carregando /> : erro && analises.length === 0 ? <FalhaCarga erro={erro} /> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Tile id="analises" rotulo="Análises" valor={filtradas.length} sub={`${totais.sst} de SST · ${totais.proc} de processos`} classes={TILE_NEUTRO} />
            <Tile id="perigos" rotulo="Perigos mapeados" valor={totais.r.total} sub={totais.r.paraConferir ? `${totais.r.paraConferir} para conferir` : 'nenhum para conferir'} classes={totais.r.paraConferir ? TILE_ALERTA : TILE_NEUTRO} />
            <Tile id="inaceitaveis" rotulo="Risco inaceitável hoje" valor={totais.r.atual.inaceitavel} sub={`após as ações: ${totais.r.apos.inaceitavel}`} classes={totais.r.atual.inaceitavel ? TILE_PERIGO : TILE_VERDE} />
            <Tile id="vencidas" rotulo="Revisões vencidas" valor={totais.vencidas}
              sub={totais.proxima?.rev.proxima ? `próxima: ${dataBR(totais.proxima.rev.proxima)} · ${totais.proxima.a.titulo}` : totais.vencidas ? 'revisão anual atrasada' : 'tudo em dia'} classes={totais.vencidas ? TILE_ALERTA : TILE_VERDE} />
          </div>

          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[200px] max-w-md">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar análise, local ou site" className={`${INPUT} w-full pl-8`} data-testid="busca" aria-label="Buscar análise" />
              </div>
              <select value={local} onChange={e => setLocal(e.target.value)} className={INPUT} aria-label="Local da análise" data-testid="filtro-local">
                <option value="">Todos os locais</option>
                {locais.map(l => <option key={l} value={l}>{l}</option>)}
              </select>
            </div>
            <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
              <Pills<FiltroCategoria> valor={categoria} onChange={setCategoria} rotulo="Tipo de risco" prefixo="cat"
                opcoes={[{ valor: 'todas', rotulo: 'Todas' }, { valor: 'SST', rotulo: 'SST' }, { valor: 'Processos', rotulo: 'Processos / negócio' }]} />
              <Pills<FiltroSituacao> valor={situacao} onChange={setSituacao} rotulo="Situação da revisão" prefixo="sit"
                opcoes={[
                  { valor: 'todas', rotulo: 'Todas' },
                  { valor: 'vencida', rotulo: 'Vencidas', n: contagemSituacao('vencida') },
                  { valor: 'vence-logo', rotulo: 'Vencem logo', n: contagemSituacao('vence-logo') },
                  { valor: 'em-dia', rotulo: 'Em dia', n: contagemSituacao('em-dia') },
                ]} />
            </div>
          </div>

          {filtradas.length === 0 ? <Vazio testid="sem-analises">Nenhuma análise com esses filtros.</Vazio> : (
            <>
              <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3" data-testid="matriz-geral-painel">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Onde estão os perigos <span className="font-normal text-slate-400 normal-case">· {totais.r.total} em {filtradas.length} {filtradas.length === 1 ? 'análise' : 'análises'}</span></h3>
                  <Pills<Cenario> valor={cenario} onChange={setCenario} rotulo="Cenário" prefixo="cen" opcoes={[{ valor: 'atual', rotulo: 'Hoje' }, { valor: 'apos', rotulo: 'Após as ações' }]} />
                </div>
                <div className="max-w-xl"><MatrizRisco celulas={celulasGerais} testid="matriz-geral" titulo={cenario === 'atual' ? 'Cenário atual (com os controles de hoje)' : 'Cenário após as ações (com as medidas de redução de risco)'}
                  dica={totais.r.semCenarioApos && cenario === 'apos' ? `${totais.r.semCenarioApos} perigo(s) sem cenário após as ações não aparecem aqui.` : undefined} /></div>
                <LegendaFaixas />
              </section>

              <ul className="grid grid-cols-1 xl:grid-cols-2 gap-3" data-testid="lista-analises">
                {filtradas.map(({ a, ultima, rev, resumo }) => {
                  const selo = SELO_REVISAO[rev.situacao];
                  const quando = rev.proxima ? (rev.situacao === 'vencida' ? `venceu em ${dataBR(rev.proxima)}` : `até ${dataBR(rev.proxima)}`) : '';
                  return (
                    <li key={a.id}>
                      <button type="button" onClick={() => setSelId(a.id)} data-testid={`card-${a.id}`}
                        className="w-full text-left bg-white border border-slate-200 hover:border-emerald-400 hover:shadow-sm rounded-xl p-4 space-y-3 transition-colors">
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5">
                              <Selo classes="bg-slate-800 text-white">{a.sigla}</Selo>
                              {a.categoria === 'Processos' && <Selo classes="bg-violet-100 text-violet-700">Processos</Selo>}
                              <h3 className="text-sm font-bold text-slate-800">{a.titulo}</h3>
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5 truncate">{[a.local_analise, a.site && a.site !== a.local_analise ? a.site : null].filter(Boolean).join(' · ') || 'Local não informado'}</p>
                          </div>
                          <ChevronRight className="w-4 h-4 text-slate-300 shrink-0 mt-1" />
                        </div>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] text-slate-500">
                          <span data-testid={`rev-${a.id}`}>{ultima ? <>Rev {ultima.revisao} · {dataBR(ultima.data)}</> : 'Sem revisão registrada'}</span>
                          <Selo classes={selo.classes} testid={`sit-${a.id}`}>{selo.rotulo}{quando && ` · ${quando}`}</Selo>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          {(['atual', 'apos'] as const).map(c => {
                            const cont = c === 'atual' ? resumo.atual : resumo.apos;
                            const tot = c === 'atual' ? resumo.total : resumo.total - resumo.semCenarioApos;
                            return (
                              <div key={c} className="space-y-1" data-testid={`faixas-${c}-${a.id}`}>
                                <p className="text-[10px] font-semibold text-slate-500 uppercase tracking-wide">{c === 'atual' ? 'Hoje' : 'Após as ações'}</p>
                                <BarraFaixas contagem={cont} total={tot} />
                                <p className="text-[11px] text-slate-600"><b className={cont.inaceitavel ? 'text-red-600' : ''}>{cont.inaceitavel}</b> inaceitáveis · {cont.moderado} moderados · {cont.aceitavel} aceitáveis</p>
                              </div>
                            );
                          })}
                        </div>
                        <p className="text-[11px] text-slate-400 flex flex-wrap items-center gap-x-3">
                          <span>{resumo.total} perigos</span>
                          {resumo.paraConferir > 0 && <span className="inline-flex items-center gap-1 text-amber-700"><AlertTriangle className="w-3 h-3" />{resumo.paraConferir} para conferir</span>}                        </p>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </>
          )}
        </>
      )}
      {modalAnalise}
    </div>
  );
}
