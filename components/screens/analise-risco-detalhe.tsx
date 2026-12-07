'use client';

import React, { useMemo, useRef, useState } from 'react';
import { ArrowLeft, Pencil, Plus, Upload, Loader2, ExternalLink, FileSpreadsheet, CalendarClock, Trash2, CalendarRange, Printer } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  BUCKET_ANALISE_RISCO, TIPOS_ARQUIVO_ANALISE, SELO_REVISAO, NOME_CATEGORIA,
  celulasDaMatriz, resumoPerigos, situacaoRevisao, ultimaRevisao, tituloCompleto, dataBR, validarRevisao, validarArquivoAnalise, extensaoArquivo, slugArquivo,
  type Analise, type Revisao, type Perigo, type ItemInventario, type Atribuicao, type FormRevisao,
} from '@/lib/analise-risco';
import { montarAnaliseHtml } from '@/lib/analise-risco-impressao';
import { msgErro } from './analise-risco-dados';
import {
  INPUT, BTN_PRIMARIO, BTN_SECUNDARIO, BTN_ICONE, Selo, Rotulo, Vazio, Modal, BotaoExcluir, BarraFaixas, MatrizRisco, LegendaFaixas, type PropsTela,
} from './analise-risco-ui';
import { AbaPerigos, AbaInventario, AbaAtividades } from './analise-risco-tabelas';
import { LinkArquivo } from '@/components/arquivos';

// Detalhe de uma análise de risco: resumo (matrizes antes/depois), perigos, inventário, atividades e histórico de revisões.

type Aba = 'resumo' | 'perigos' | 'inventario' | 'atividades' | 'revisoes';

interface Props {
  analise: Analise; revisoes: Revisao[]; perigos: Perigo[]; inventario: ItemInventario[]; atribuicoes: Atribuicao[];
  hoje: string; carregando: boolean; onVoltar: () => void; onEditarDados: () => void; onAlterado: () => Promise<void>;
  onToast?: PropsTela['onToast']; onNavigate?: PropsTela['onNavigate'];
}

const ouNulo = (s: string) => (s.trim() ? s.trim() : null);

export default function AnaliseRiscoDetalhe({ analise, revisoes, perigos, inventario, atribuicoes, hoje, onVoltar, onEditarDados, onAlterado, onToast, onNavigate }: Props) {
  const [aba, setAba] = useState<Aba>('resumo');
  const rev = useMemo(() => situacaoRevisao(revisoes, hoje), [revisoes, hoje]);
  const ultima = useMemo(() => ultimaRevisao(revisoes), [revisoes]);
  const resumo = useMemo(() => resumoPerigos(perigos), [perigos]);
  const celAtual = useMemo(() => celulasDaMatriz(perigos, 'atual'), [perigos]);
  const celApos = useMemo(() => celulasDaMatriz(perigos, 'apos'), [perigos]);
  const selo = SELO_REVISAO[rev.situacao];

  // ─── impressão / PDF ────────────────────────────────────────────────────
  const imprimir = () => {
    const janela = window.open('', '_blank');
    if (!janela) { onToast?.('Permita pop-ups para imprimir a análise.', 'error'); return; }
    janela.document.write(montarAnaliseHtml({ analise, revisoes, perigos, inventario, atribuicoes, hoje, origem: window.location.origin }));
    janela.document.close();
  };

  // ─── arquivo original ───────────────────────────────────────────────────
  const campoArquivo = useRef<HTMLInputElement>(null);
  const [enviando, setEnviando] = useState(false);
  const [erroArquivo, setErroArquivo] = useState<string | null>(null);
  const enviarArquivo = async (lista: FileList | null) => {
    const arq = lista?.[0];
    if (campoArquivo.current) campoArquivo.current.value = '';
    if (!arq || !supabase) return;
    const problema = validarArquivoAnalise(arq);
    if (problema) { setErroArquivo(`${arq.name}: ${problema}`); return; }
    setEnviando(true); setErroArquivo(null);
    try {
      const ext = extensaoArquivo(arq.name);
      const caminho = `analises/${slugArquivo(tituloCompleto(analise))}/${Date.now()}-${slugArquivo(arq.name.slice(0, arq.name.length - ext.length - 1))}.${ext}`;
      const up = await supabase.storage.from(BUCKET_ANALISE_RISCO).upload(caminho, arq, { upsert: false, contentType: TIPOS_ARQUIVO_ANALISE[ext] });
      if (up.error) throw up.error;
      const { data: pub } = supabase.storage.from(BUCKET_ANALISE_RISCO).getPublicUrl(caminho);
      const { error } = await supabase.from('risco_analises').update({ arquivo_url: pub.publicUrl, arquivo_nome: arq.name }).eq('id', analise.id);
      if (error) throw error;
      await onAlterado();
      onToast?.('Arquivo guardado.', 'success');
    } catch (e) {
      setErroArquivo(`Não foi possível enviar: ${msgErro(e)}`);
    } finally {
      setEnviando(false);
    }
  };

  // ─── revisões ───────────────────────────────────────────────────────────
  const [modalRev, setModalRev] = useState<{ revisao: Revisao | null } | null>(null);
  const [fr, setFr] = useState<FormRevisao>({ revisao: '', data: hoje, descricao: '', participantes: '' });
  const [salvandoRev, setSalvandoRev] = useState(false);
  const [erroRev, setErroRev] = useState<string | null>(null);
  const proximoNumero = revisoes.length ? Math.max(...revisoes.map(r => r.revisao)) + 1 : 0;
  const abrirRev = (r: Revisao | null) => {
    setErroRev(null);
    setFr(r ? { revisao: String(r.revisao), data: r.data, descricao: r.descricao ?? '', participantes: r.participantes ?? '' }
      : { revisao: String(proximoNumero), data: hoje, descricao: 'Revisão anual', participantes: '' });
    setModalRev({ revisao: r });
  };
  const fecharRev = () => { setModalRev(null); setErroRev(null); };
  const problemaRev = modalRev ? validarRevisao(fr, revisoes, modalRev.revisao) : null;
  const salvarRev = async () => {
    if (!supabase || !modalRev || problemaRev) return;
    setSalvandoRev(true); setErroRev(null);
    const payload = { revisao: Number(fr.revisao), data: fr.data, descricao: ouNulo(fr.descricao), participantes: ouNulo(fr.participantes) };
    try {
      const { error } = modalRev.revisao
        ? await supabase.from('risco_analise_revisoes').update(payload).eq('id', modalRev.revisao.id)
        : await supabase.from('risco_analise_revisoes').insert({ ...payload, analise_id: analise.id });
      if (error) throw error;
      await onAlterado();
      fecharRev();
      onToast?.(modalRev.revisao ? 'Revisão salva.' : `Rev ${payload.revisao} registrada.`, 'success');
    } catch (e) {
      setErroRev(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvandoRev(false);
    }
  };
  const excluirRev = async () => {
    if (!supabase || !modalRev?.revisao) return;
    if (revisoes.length <= 1) { setErroRev('Uma análise precisa ter pelo menos uma revisão (é ela que define a vigência).'); return; }
    if (!window.confirm(`Excluir a Rev ${modalRev.revisao.revisao} (${dataBR(modalRev.revisao.data)})?`)) return;
    setSalvandoRev(true); setErroRev(null);
    try {
      const { error } = await supabase.from('risco_analise_revisoes').delete().eq('id', modalRev.revisao.id);
      if (error) throw error;
      await onAlterado();
      fecharRev();
      onToast?.('Revisão excluída.', 'success');
    } catch (e) {
      setErroRev(`Não foi possível excluir: ${msgErro(e)}`);
    } finally {
      setSalvandoRev(false);
    }
  };

  const abas: Array<{ id: Aba; rotulo: string; n?: number }> = [
    { id: 'resumo', rotulo: 'Resumo' },
    { id: 'perigos', rotulo: 'Perigos', n: perigos.length },
    { id: 'inventario', rotulo: 'Inventário', n: inventario.length },
    { id: 'atividades', rotulo: 'Atividades', n: atribuicoes.length },
    { id: 'revisoes', rotulo: 'Revisões', n: revisoes.length },
  ];
  const revisoesOrdenadas = [...revisoes].sort((a, b) => b.data.localeCompare(a.data) || b.revisao - a.revisao);

  return (
    <div className="p-4 sm:p-6 space-y-4" data-testid="analise-risco-detalhe">
      <button type="button" onClick={onVoltar} className="flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800" data-testid="btn-voltar"><ArrowLeft className="w-3.5 h-3.5" />Todas as análises</button>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-1.5">
            <Selo classes="bg-slate-800 text-white">{analise.sigla}</Selo>
            {analise.categoria === 'Processos' && <Selo classes="bg-violet-100 text-violet-700">Processos / negócio</Selo>}
            <h2 className="text-base font-bold text-slate-800" data-testid="titulo-analise">{analise.titulo}</h2>
          </div>
          <p className="text-[11px] text-slate-500 mt-0.5">{[analise.local_analise, analise.site && analise.site !== analise.local_analise ? analise.site : null].filter(Boolean).join(' · ') || 'Local não informado'}</p>
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 mt-2 text-[11px] text-slate-500">
            <span data-testid="rev-atual">{ultima ? <>Rev {ultima.revisao} · {dataBR(ultima.data)}</> : 'Sem revisão registrada'}</span>
            <Selo classes={selo.classes} testid="situacao-revisao">{selo.rotulo}{rev.proxima && ` · ${rev.situacao === 'vencida' ? 'venceu em' : 'até'} ${dataBR(rev.proxima)}`}</Selo>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => abrirRev(null)} className={BTN_PRIMARIO} data-testid="btn-nova-revisao"><CalendarClock className="w-3.5 h-3.5" />Nova revisão</button>
          <button type="button" onClick={imprimir} className={BTN_SECUNDARIO} data-testid="btn-imprimir-analise"><Printer className="w-3.5 h-3.5" />Imprimir / PDF</button>
          <button type="button" onClick={onEditarDados} className={BTN_SECUNDARIO} data-testid="btn-editar-dados"><Pencil className="w-3.5 h-3.5" />Dados da análise</button>
        </div>
      </div>

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist" aria-label="Seções da análise">
        {abas.map(a => (
          <button key={a.id} type="button" role="tab" aria-selected={aba === a.id} onClick={() => setAba(a.id)} data-testid={`aba-${a.id}`}
            className={`px-3.5 py-2 text-xs font-semibold whitespace-nowrap border-b-2 -mb-px ${aba === a.id ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {a.rotulo}{a.n !== undefined && <span className="ml-1.5 text-[10px] opacity-70">{a.n}</span>}
          </button>
        ))}
      </div>

      {aba === 'resumo' && (
        <div className="space-y-4" data-testid="painel-resumo">
          <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Matriz de risco · {resumo.total} perigos</h3>
              <LegendaFaixas />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <MatrizRisco celulas={celAtual} testid="matriz-atual" titulo="Hoje (com os controles atuais)" />
              <MatrizRisco celulas={celApos} testid="matriz-apos" titulo="Após as ações (medidas de redução de risco)"
                dica={resumo.semCenarioApos ? `${resumo.semCenarioApos} perigo(s) sem cenário após as ações.` : undefined} />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[11px] text-slate-600">
              {(['atual', 'apos'] as const).map(c => {
                const cont = c === 'atual' ? resumo.atual : resumo.apos;
                return (
                  <div key={c} className="space-y-1" data-testid={`faixas-${c}`}>
                    <BarraFaixas contagem={cont} total={c === 'atual' ? resumo.total : resumo.total - resumo.semCenarioApos} />
                    <p><b className={cont.inaceitavel ? 'text-red-600' : ''}>{cont.inaceitavel}</b> inaceitáveis · {cont.moderado} moderados · {cont.aceitavel} aceitáveis</p>
                  </div>
                );
              })}
            </div>
            {resumo.paraConferir > 0 && (
              <button type="button" onClick={() => setAba('perigos')} className="text-[11px] font-semibold text-amber-700 hover:underline" data-testid="ir-conferir">
                {resumo.paraConferir} {resumo.paraConferir === 1 ? 'perigo tem' : 'perigos têm'} divergência da planilha de origem para conferir →
              </button>
            )}
          </section>

          <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5 text-xs text-slate-700">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Sobre a análise</h3>
              <dl className="space-y-2">
                <div><dt className="text-[11px] text-slate-400">Tipo de risco</dt><dd>{NOME_CATEGORIA[analise.categoria]}</dd></div>
                <div><dt className="text-[11px] text-slate-400">Contexto e objeto de estudo</dt><dd className="whitespace-pre-line">{analise.contexto ?? '—'}</dd></div>
                <div><dt className="text-[11px] text-slate-400">Aprovador</dt><dd>{analise.aprovador ?? '—'}</dd></div>
                <div><dt className="text-[11px] text-slate-400">Equipe que fez a análise</dt><dd className="whitespace-pre-line">{analise.responsaveis ?? '—'}</dd></div>
                {analise.observacoes && <div><dt className="text-[11px] text-slate-400">Observações</dt><dd className="whitespace-pre-line">{analise.observacoes}</dd></div>}
              </dl>
            </div>
            <div className="space-y-4">
              <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-2.5" data-testid="painel-arquivo">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Planilha original</h3>
                {analise.arquivo_url ? (
                  <LinkArquivo href={analise.arquivo_url} className="flex items-center gap-2 text-xs font-semibold text-emerald-700 hover:underline break-all" data-testid="link-arquivo">
                    <FileSpreadsheet className="w-5 h-5 shrink-0 text-slate-400" />{analise.arquivo_nome ?? 'Abrir arquivo'}<ExternalLink className="w-3 h-3 shrink-0" />
                  </LinkArquivo>
                ) : <p className="text-[11px] text-slate-400" data-testid="sem-arquivo">Nenhum arquivo guardado ainda.</p>}
                <input ref={campoArquivo} type="file" accept=".xlsx,.xls,.pdf,.doc,.docx" onChange={e => void enviarArquivo(e.target.files)} className="hidden" data-testid="arquivo-input" />
                <button type="button" onClick={() => campoArquivo.current?.click()} disabled={enviando} className={BTN_SECUNDARIO} data-testid="btn-enviar-arquivo">
                  {enviando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}{enviando ? 'Enviando…' : analise.arquivo_url ? 'Trocar arquivo' : 'Enviar arquivo'}
                </button>
                <p className="text-[11px] text-slate-400">Guarde aqui a versão assinada ou a planilha atualizada (Excel, PDF ou Word, até 50 MB).</p>
                {erroArquivo && <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert" data-testid="erro-arquivo">{erroArquivo}</div>}
              </div>
              {onNavigate && (
                <button type="button" onClick={() => onNavigate('plano-anual')} className="flex items-center gap-2 text-[11px] font-semibold text-slate-500 hover:text-emerald-700" data-testid="ir-plano-anual">
                  <CalendarRange className="w-3.5 h-3.5" />A próxima revisão aparece no Plano Geral Anual
                </button>
              )}
            </div>
          </section>
        </div>
      )}

      {aba === 'perigos' && <AbaPerigos analise={analise} perigos={perigos} onAlterado={onAlterado} onToast={onToast} />}
      {aba === 'inventario' && <AbaInventario analise={analise} itens={inventario} onAlterado={onAlterado} onToast={onToast} />}
      {aba === 'atividades' && <AbaAtividades analise={analise} itens={atribuicoes} onAlterado={onAlterado} onToast={onToast} />}

      {aba === 'revisoes' && (
        <section className="space-y-3" data-testid="painel-revisoes">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[11px] text-slate-500">A revisão mais recente define a vigência; a próxima é {`12 meses`} depois dela.</p>
            <button type="button" onClick={() => abrirRev(null)} className={BTN_SECUNDARIO} data-testid="btn-nova-revisao-aba"><Plus className="w-3.5 h-3.5" />Nova revisão</button>
          </div>
          {revisoesOrdenadas.length === 0 ? <Vazio testid="sem-revisoes">Nenhuma revisão registrada.</Vazio> : (
            <ul className="divide-y divide-slate-100 bg-white border border-slate-200 rounded-xl" data-testid="lista-revisoes">
              {revisoesOrdenadas.map(r => (
                <li key={r.id} className="flex flex-wrap items-start gap-x-3 gap-y-1 px-4 py-3" data-testid={`revisao-${r.revisao}`}>
                  <Selo classes={r.id === ultima?.id ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-600'}>Rev {r.revisao}</Selo>
                  <div className="flex-1 min-w-[180px]">
                    <p className="text-xs font-semibold text-slate-800">{dataBR(r.data)}{r.id === ultima?.id && <span className="ml-2 text-[11px] font-normal text-emerald-700">vigente</span>}</p>
                    {r.descricao && <p className="text-xs text-slate-600">{r.descricao}</p>}
                    {r.participantes && <p className="text-[11px] text-slate-400 mt-0.5">Participantes: {r.participantes}</p>}
                  </div>
                  <button type="button" onClick={() => abrirRev(r)} className={BTN_ICONE} aria-label={`Editar Rev ${r.revisao}`} data-testid={`editar-revisao-${r.revisao}`}><Pencil className="w-3.5 h-3.5" /></button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {modalRev && (
        <Modal titulo={modalRev.revisao ? `Rev ${modalRev.revisao.revisao}` : 'Nova revisão'} subtitulo={tituloCompleto(analise)} largura="max-w-lg"
          onClose={fecharRev} onSubmit={() => void salvarRev()} podeSalvar={!problemaRev} salvando={salvandoRev} erro={erroRev} testid="modal-revisao"
          rodapeEsquerda={modalRev.revisao ? <BotaoExcluir onClick={() => void excluirRev()} disabled={salvandoRev} rotulo="Excluir" testid="btn-excluir-revisao" icone={<Trash2 className="w-3.5 h-3.5" />} /> : undefined}>
          <div className="grid grid-cols-2 gap-3">
            <Rotulo texto="Nº da revisão"><input type="number" min={0} max={99} value={fr.revisao} onChange={e => setFr(p => ({ ...p, revisao: e.target.value }))} className={`${INPUT} w-full`} data-testid="f-revisao" /></Rotulo>
            <Rotulo texto="Data"><input type="date" value={fr.data} onChange={e => setFr(p => ({ ...p, data: e.target.value }))} className={`${INPUT} w-full`} data-testid="f-data-revisao" /></Rotulo>
          </div>
          <Rotulo texto="O que foi revisado"><input value={fr.descricao} onChange={e => setFr(p => ({ ...p, descricao: e.target.value }))} className={`${INPUT} w-full`} placeholder="Ex.: Revisão anual" data-testid="f-descricao-revisao" /></Rotulo>
          <Rotulo texto="Participantes"><textarea value={fr.participantes} onChange={e => setFr(p => ({ ...p, participantes: e.target.value }))} rows={2} className={`${INPUT} w-full`} data-testid="f-participantes-revisao" /></Rotulo>
          {problemaRev && <p className="text-[11px] text-amber-700" data-testid="problema-revisao">{problemaRev}</p>}
        </Modal>
      )}
    </div>
  );
}
