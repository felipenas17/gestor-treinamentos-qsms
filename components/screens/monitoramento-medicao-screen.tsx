'use client';

import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Ruler, RefreshCw, Loader2, AlertCircle, Plus, Search, Edit2, ChevronRight, History, X, Save, Trash2, ClipboardList, Ban, Link2Off,
} from 'lucide-react';
import {
  AREAS_PLANO, GRUPOS_FREQUENCIA, SUGESTOES_FREQUENCIA, TELAS_PORTAL,
  frequenciaPorExtenso, grupoFrequencia, normalizarItem, normalizarRevisao, resumirPlano, rotuloRevisao, semAcento, umaLinha,
  type GrupoFrequencia, type ItemPlano, type RevisaoPlano,
} from '@/lib/monitoramento-medicao';
import {
  fmtData, fmtMedia, fmtMeta, hojeSP, normalizarIndicador, normalizarResultado, resumir,
  type Indicador, type Resultado, type Resumo,
} from '@/lib/indicadores-qsms';
import { PilulaStatus, PilulaTendencia } from '@/components/screens/indicadores-detalhe';
import { msgErro } from '@/lib/auditoria-interna';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Props {
  onToast?: (msg: string, type?: 'success' | 'error') => void;
  onNavigate?: (tab: string) => void;
}

type Aba = 'plano' | 'revisoes';

const INPUT = 'px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500';

function Tile({ id, rotulo, valor, sub, classes, onClick, ativo }: {
  id: string; rotulo: string; valor: number | string; sub?: string; classes: string; onClick?: () => void; ativo?: boolean;
}) {
  const conteudo = (
    <>
      <div className="text-2xl font-bold leading-none tabular-nums">{valor}</div>
      <div className="text-xs font-semibold mt-1">{rotulo}</div>
      {sub && <div className="text-[10px] opacity-75 mt-0.5">{sub}</div>}
    </>
  );
  const base = `text-left px-4 py-3 rounded-xl border min-w-0 ${classes}`;
  return onClick ? (
    <button type="button" onClick={onClick} data-testid={`kpi-${id}`} aria-pressed={!!ativo} className={`${base} hover:shadow-sm transition-shadow ${ativo ? 'ring-2 ring-indigo-500 ring-offset-1' : ''}`}>{conteudo}</button>
  ) : (
    <div data-testid={`kpi-${id}`} className={`${base} opacity-60`}>{conteudo}</div>
  );
}

function Campo({ rotulo, valor, className = '' }: { rotulo: string; valor: string | null; className?: string }) {
  return (
    <div className={`min-w-0 ${className}`}>
      <dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{rotulo}</dt>
      <dd className={`text-xs mt-0.5 leading-relaxed whitespace-pre-line break-words ${valor ? 'text-slate-700' : 'text-slate-300'}`}>{valor ?? '—'}</dd>
    </div>
  );
}

function Pilula({ children, classes }: { children: ReactNode; classes: string }) {
  return <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap ${classes}`}>{children}</span>;
}

// ─── resultado ao vivo dos indicadores ligados ──────────────────────────────
function Vivo({ linhas }: { linhas: { ind: Indicador; resumo: Resumo }[] }) {
  if (linhas.length === 0) return null;
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 space-y-1.5" data-testid="vivo">
      <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Resultado hoje no Indicadores do QSMS</p>
      {linhas.map(({ ind, resumo }) => (
        <div key={ind.id} className="flex flex-wrap items-center gap-x-2 gap-y-1" data-testid={`vivo-${ind.codigo}`}>
          <span className="text-[11px] font-semibold text-slate-700">{ind.nome}</span>
          <span className="text-[11px] text-slate-500 tabular-nums">
            {resumo.valor === null ? 'sem resultado lançado' : <>{resumo.rotulo}: <b className="text-slate-700">{fmtMedia(ind, resumo.valor)}</b></>} · Meta: {fmtMeta(ind).replace('Sem meta', 'sem meta')}
          </span>
          <PilulaStatus status={resumo.status} />
          {resumo.tendencia.direcao !== 'sem-dados' && <PilulaTendencia direcao={resumo.tendencia.direcao} />}
        </div>
      ))}
    </div>
  );
}

// ─── cartão de um item do plano ─────────────────────────────────────────────
function CartaoItem({ item, vivo, onEditar, onAbrir }: {
  item: ItemPlano; vivo: { ind: Indicador; resumo: Resumo }[]; onEditar: () => void; onAbrir?: (tela: string) => void;
}) {
  const grupo = grupoFrequencia(item.frequencia);
  const porExtenso = frequenciaPorExtenso(item.frequencia);
  const telaNome = item.tela_id ? (TELAS_PORTAL[item.tela_id] ?? item.tela_id) : null;
  return (
    <article className={`flex flex-col gap-3 rounded-xl border p-4 min-w-0 ${item.aplicavel ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200'}`} data-testid="item-plano" data-nome={item.o_que_medir}>
      <header className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1.5">
          <h3 className={`text-sm font-bold leading-snug break-words ${item.aplicavel ? 'text-slate-900' : 'text-slate-500'}`} data-testid="item-nome">{item.o_que_medir}</h3>
          <div className="flex flex-wrap items-center gap-1.5">
            <Pilula classes="bg-indigo-50 text-indigo-700 border-indigo-200"><span data-testid="item-frequencia">{grupo}</span></Pilula>
            {!item.aplicavel && <Pilula classes="bg-slate-100 text-slate-600 border-slate-300"><Ban className="w-3 h-3" /> Não se aplica</Pilula>}
          </div>
        </div>
        <button type="button" onClick={onEditar} className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50" aria-label={`Editar ${item.o_que_medir}`} data-testid="item-editar">
          <Edit2 className="w-3.5 h-3.5" />
        </button>
      </header>

      {item.aplicavel ? (
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3">
          {porExtenso && <Campo rotulo="Frequência" valor={porExtenso} className="sm:col-span-2" />}
          <Campo rotulo="Método de medição ou monitoramento" valor={item.metodo_medicao} />
          <Campo rotulo="Método de análise" valor={item.metodo_analise} />
          <Campo rotulo="Quando analisar" valor={item.quando_analisar} />
          <Campo rotulo="Quando avaliar" valor={item.quando_avaliar} />
          <Campo rotulo="Resultados" valor={item.resultados} className="sm:col-span-2" />
        </dl>
      ) : (
        <dl>
          <Campo rotulo="Método de medição ou monitoramento" valor={item.metodo_medicao} />
        </dl>
      )}

      {item.observacao && (
        <div className="rounded-lg bg-slate-50 border border-slate-200 px-3 py-2" data-testid="item-observacao">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{item.aplicavel ? 'Observação' : 'Por que não se aplica'}</p>
          <p className="text-xs text-slate-600 mt-0.5 leading-relaxed break-words">{item.observacao}</p>
        </div>
      )}

      <Vivo linhas={vivo} />

      <footer className="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
        {item.tela_id && onAbrir ? (
          <button type="button" onClick={() => onAbrir(item.tela_id as string)} data-testid="abrir-tela"
            className="inline-flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg">
            Abrir {telaNome} <ChevronRight className="w-3 h-3" />
          </button>
        ) : (
          <span className="inline-flex items-center gap-1 text-[11px] text-slate-400" data-testid="sem-tela">
            <Link2Off className="w-3 h-3" /> {item.tela_id ? telaNome : 'Ainda sem tela no portal'}
          </span>
        )}
      </footer>
    </article>
  );
}

// ─── edição de um item ──────────────────────────────────────────────────────
interface FormItem {
  o_que_medir: string; area: string; frequencia: string; aplicavel: boolean;
  metodo_medicao: string; metodo_analise: string; quando_analisar: string; resultados: string; quando_avaliar: string; observacao: string;
  tela_id: string; indicador_codigos: string[];
}

const formVazio = (area: string): FormItem => ({
  o_que_medir: '', area, frequencia: 'Mensal', aplicavel: true,
  metodo_medicao: '', metodo_analise: '', quando_analisar: '', resultados: '', quando_avaliar: '', observacao: '',
  tela_id: '', indicador_codigos: [],
});

const formDoItem = (i: ItemPlano): FormItem => ({
  o_que_medir: i.o_que_medir, area: i.area, frequencia: i.frequencia ?? '', aplicavel: i.aplicavel,
  metodo_medicao: i.metodo_medicao ?? '', metodo_analise: i.metodo_analise ?? '', quando_analisar: i.quando_analisar ?? '',
  resultados: i.resultados ?? '', quando_avaliar: i.quando_avaliar ?? '', observacao: i.observacao ?? '',
  tela_id: i.tela_id ?? '', indicador_codigos: i.indicador_codigos,
});

function Rotulo({ texto, children, className = '' }: { texto: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="block text-[11px] font-semibold text-slate-600 mb-1">{texto}</span>
      {children}
    </label>
  );
}

function ModalItem({ item, areas, inds, saving, erro, onClose, onSalvar, onExcluir }: {
  item: ItemPlano | null; areas: string[]; inds: Indicador[]; saving: boolean; erro: string | null;
  onClose: () => void; onSalvar: (f: FormItem) => void; onExcluir: () => void;
}) {
  const [f, setF] = useState<FormItem>(() => (item ? formDoItem(item) : formVazio(areas[0])));
  const set = <K extends keyof FormItem>(k: K, v: FormItem[K]) => setF(p => ({ ...p, [k]: v }));
  const nomePorCodigo = (c: string) => inds.find(i => i.codigo === c)?.nome ?? c;
  const disponiveis = inds.filter(i => !f.indicador_codigos.includes(i.codigo));
  const podeSalvar = f.o_que_medir.trim().length > 0 && !saving;
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [saving, onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4" role="dialog" aria-modal="true" aria-label={item ? 'Editar item do plano' : 'Novo item do plano'}>
      <form onSubmit={e => { e.preventDefault(); if (podeSalvar) onSalvar(f); }} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[94vh] flex flex-col" data-testid="modal-item">
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">{item ? 'Editar item do plano' : 'Novo item do plano'}</h2>
            <p className="text-xs text-slate-500 mt-0.5">Cada alteração entra sozinha na aba Revisões.</p>
          </div>
          <button type="button" onClick={onClose} className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100" aria-label="Fechar">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          <Rotulo texto="O que medir ou monitorar *">
            <input value={f.o_que_medir} onChange={e => set('o_que_medir', e.target.value)} className={`${INPUT} w-full`} data-testid="f-nome" autoFocus={!item} />
          </Rotulo>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Rotulo texto="Área">
              <select value={f.area} onChange={e => set('area', e.target.value)} className={`${INPUT} w-full`} data-testid="f-area">
                {areas.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
            </Rotulo>
            <Rotulo texto="Frequência">
              <input value={f.frequencia} onChange={e => set('frequencia', e.target.value)} list="frequencias-plano" className={`${INPUT} w-full`} data-testid="f-frequencia" />
              <datalist id="frequencias-plano">{SUGESTOES_FREQUENCIA.map(s => <option key={s} value={s} />)}</datalist>
            </Rotulo>
          </div>
          <label className="flex items-start gap-2 text-xs text-slate-700">
            <input type="checkbox" checked={!f.aplicavel} onChange={e => set('aplicavel', !e.target.checked)} className="mt-0.5" data-testid="f-nao-aplica" />
            <span><b>Não se aplica à Tiger Rentank</b> — explique o motivo no campo Observação.</span>
          </label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Rotulo texto="Método de medição ou monitoramento"><textarea rows={3} value={f.metodo_medicao} onChange={e => set('metodo_medicao', e.target.value)} className={`${INPUT} w-full`} data-testid="f-medicao" /></Rotulo>
            <Rotulo texto="Método de análise"><textarea rows={3} value={f.metodo_analise} onChange={e => set('metodo_analise', e.target.value)} className={`${INPUT} w-full`} /></Rotulo>
            <Rotulo texto="Quando analisar"><textarea rows={2} value={f.quando_analisar} onChange={e => set('quando_analisar', e.target.value)} className={`${INPUT} w-full`} /></Rotulo>
            <Rotulo texto="Quando avaliar"><textarea rows={2} value={f.quando_avaliar} onChange={e => set('quando_avaliar', e.target.value)} className={`${INPUT} w-full`} /></Rotulo>
          </div>
          <Rotulo texto="Resultados"><textarea rows={2} value={f.resultados} onChange={e => set('resultados', e.target.value)} className={`${INPUT} w-full`} /></Rotulo>
          <Rotulo texto={f.aplicavel ? 'Observação' : 'Observação (por que não se aplica)'}>
            <textarea rows={2} value={f.observacao} onChange={e => set('observacao', e.target.value)} className={`${INPUT} w-full`} data-testid="f-observacao" />
          </Rotulo>

          <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Ligação com o resto do portal</p>
            <Rotulo texto="Tela onde isso é acompanhado">
              <select value={f.tela_id} onChange={e => set('tela_id', e.target.value)} className={`${INPUT} w-full`} data-testid="f-tela">
                <option value="">Nenhuma (controle fora do portal)</option>
                {Object.entries(TELAS_PORTAL).map(([id, nome]) => <option key={id} value={id}>{nome}</option>)}
              </select>
            </Rotulo>
            <div className="space-y-1.5">
              <span className="block text-[11px] font-semibold text-slate-600">Indicadores do QSMS ligados (mostram o resultado no cartão)</span>
              {f.indicador_codigos.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {f.indicador_codigos.map(c => (
                    <span key={c} className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full bg-white border border-slate-300 text-[11px] text-slate-700">
                      {nomePorCodigo(c)}
                      <button type="button" onClick={() => set('indicador_codigos', f.indicador_codigos.filter(x => x !== c))} className="p-0.5 rounded-full text-slate-400 hover:text-red-600" aria-label={`Tirar ${nomePorCodigo(c)}`}>
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
              <select value="" onChange={e => e.target.value && set('indicador_codigos', [...f.indicador_codigos, e.target.value])} className={`${INPUT} w-full`} aria-label="Ligar indicador" data-testid="f-ligar-indicador">
                <option value="">Ligar um indicador…</option>
                {disponiveis.map(i => <option key={i.codigo} value={i.codigo}>{i.nome}</option>)}
              </select>
            </div>
          </div>

          {erro && (
            <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert" data-testid="modal-erro">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>{erro}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 p-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl">
          {item && (
            <button type="button" onClick={onExcluir} disabled={saving} data-testid="modal-excluir" className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50 mr-auto">
              <Trash2 className="w-3.5 h-3.5" /> Excluir item
            </button>
          )}
          <div className="flex items-center gap-2 ml-auto">
            <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50">Cancelar</button>
            <button type="submit" disabled={!podeSalvar} data-testid="modal-salvar" className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
              {saving ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

// ─── edição de uma revisão ──────────────────────────────────────────────────
function ModalRevisao({ rev, saving, erro, onClose, onSalvar }: {
  rev: RevisaoPlano | null; saving: boolean; erro: string | null; onClose: () => void;
  onSalvar: (f: { descricao: string; participantes: string; data: string }) => void;
}) {
  const [f, setF] = useState({ descricao: rev?.descricao ?? '', participantes: rev?.participantes ?? '', data: rev?.data ?? hojeSP() });
  const podeSalvar = f.descricao.trim().length > 0 && !saving;
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [saving, onClose]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4" role="dialog" aria-modal="true" aria-label={rev ? 'Editar revisão' : 'Nova revisão'}>
      <form onSubmit={e => { e.preventDefault(); if (podeSalvar) onSalvar(f); }} className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[94vh] flex flex-col" data-testid="modal-revisao">
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">{rev ? `Editar revisão ${rotuloRevisao(rev.numero)}` : 'Nova revisão'}</h2>
          <button type="button" onClick={onClose} className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100" aria-label="Fechar"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          <Rotulo texto="Descrição *"><textarea rows={3} value={f.descricao} onChange={e => setF(p => ({ ...p, descricao: e.target.value }))} className={`${INPUT} w-full`} data-testid="r-descricao" /></Rotulo>
          <Rotulo texto="Participantes"><textarea rows={2} value={f.participantes} onChange={e => setF(p => ({ ...p, participantes: e.target.value }))} className={`${INPUT} w-full`} /></Rotulo>
          <Rotulo texto="Data"><input type="date" value={f.data} onChange={e => setF(p => ({ ...p, data: e.target.value }))} className={INPUT} /></Rotulo>
          {erro && (
            <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>{erro}</span>
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 p-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl">
          <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50">Cancelar</button>
          <button type="submit" disabled={!podeSalvar} data-testid="r-salvar" className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}{saving ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </form>
    </div>
  );
}

// ─── tela ───────────────────────────────────────────────────────────────────
export default function MonitoramentoMedicaoScreen({ onToast, onNavigate }: Props) {
  const [sb] = useState(() => createClient(SB_URL, SB_KEY));
  const [hoje] = useState(() => hojeSP());
  const ano = Number(hoje.slice(0, 4));

  const [itens, setItens] = useState<ItemPlano[]>([]);
  const [revisoes, setRevisoes] = useState<RevisaoPlano[]>([]);
  const [inds, setInds] = useState<Indicador[]>([]);
  const [resultados, setResultados] = useState<Resultado[]>([]);
  // ids dos indicadores cujos números já chegaram: só esses mostram o resultado ao vivo (antes disso apareceria "sem resultado" por engano)
  const [idsComNumeros, setIdsComNumeros] = useState<Set<string>>(() => new Set());
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  const [aba, setAba] = useState<Aba>('plano');
  const [freq, setFreq] = useState<GrupoFrequencia | 'todas'>('todas');
  const [area, setArea] = useState<string>('todas');
  const [semTela, setSemTela] = useState(false);
  const [busca, setBusca] = useState('');

  const [modalItem, setModalItem] = useState<{ item: ItemPlano | null } | null>(null);
  const [modalRev, setModalRev] = useState<{ rev: RevisaoPlano | null } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const [pl, rv, ind] = await Promise.all([
        sb.from('monitoramento_medicao').select('*').order('ordem').order('created_at'),
        sb.from('monitoramento_medicao_revisoes').select('*').order('numero', { ascending: false }),
        sb.from('indicadores').select('*').eq('ativo', true).order('ordem'),
      ]);
      if (pl.error) throw pl.error;
      if (rv.error) throw rv.error;
      const lista = (pl.data ?? []).map(r => normalizarItem(r as Record<string, unknown>));
      setItens(lista);
      setRevisoes((rv.data ?? []).map(r => normalizarRevisao(r as Record<string, unknown>)));
      setErroCarga(null);
      // O resultado ao vivo é um complemento: se os indicadores não carregarem, o plano continua inteiro na tela.
      if (ind.error) { setIdsComNumeros(new Set()); } else {
        const todos = (ind.data ?? []).map(r => normalizarIndicador(r as Record<string, unknown>));
        const codigos = new Set(lista.flatMap(i => i.indicador_codigos));
        const ids = todos.filter(i => codigos.has(i.codigo)).map(i => i.id);
        let numeros: Resultado[] = [];
        let numerosOk = true;
        if (ids.length) {
          const rs = await sb.from('indicadores_resultados').select('*').in('indicador_id', ids);
          if (rs.error) numerosOk = false; else numeros = (rs.data ?? []).map(r => normalizarResultado(r as Record<string, unknown>));
        }
        setInds(todos);
        setResultados(numeros);
        setIdsComNumeros(numerosOk ? new Set(ids) : new Set());
      }
    } catch (e) {
      setErroCarga(msgErro(e));
    } finally {
      setCarregando(false);
    }
  }, [sb]);

  useState(() => { void carregar(); return null; });

  // ─── derivados ────────────────────────────────────────────────────────────
  const areas = useMemo(() => {
    const extras = [...new Set(itens.map(i => i.area))].filter(a => !(AREAS_PLANO as readonly string[]).includes(a)).sort((a, b) => a.localeCompare(b, 'pt-BR'));
    return [...AREAS_PLANO, ...extras];
  }, [itens]);

  const resumo = useMemo(() => resumirPlano(itens), [itens]);

  const vivoPorCodigo = useMemo(() => {
    const m = new Map<string, { ind: Indicador; resumo: Resumo }>();
    for (const ind of inds) {
      if (!idsComNumeros.has(ind.id)) continue;
      m.set(ind.codigo, { ind, resumo: resumir(ind, resultados.filter(r => r.indicador_id === ind.id), ano) });
    }
    return m;
  }, [inds, resultados, idsComNumeros, ano]);

  const termo = semAcento(busca.trim());
  const visiveis = useMemo(() => itens.filter(i => {
    if (area !== 'todas' && i.area !== area) return false;
    if (freq !== 'todas' && grupoFrequencia(i.frequencia) !== freq) return false;
    if (semTela && i.tela_id) return false;
    if (termo) {
      const alvo = semAcento([i.o_que_medir, i.area, i.frequencia, i.metodo_medicao, i.metodo_analise, i.quando_analisar, i.resultados, i.quando_avaliar, i.observacao].filter(Boolean).join(' '));
      if (!alvo.includes(termo)) return false;
    }
    return true;
  }), [itens, area, freq, semTela, termo]);

  const grupos = useMemo(() => areas
    .map(a => ({ area: a, itens: visiveis.filter(i => i.area === a) }))
    .filter(g => g.itens.length > 0), [areas, visiveis]);

  const filtrando = area !== 'todas' || freq !== 'todas' || semTela || termo !== '';
  const limparFiltros = () => { setArea('todas'); setFreq('todas'); setSemTela(false); setBusca(''); };
  const revVigente = revisoes[0];

  // ─── gravação ─────────────────────────────────────────────────────────────
  const registrarRevisao = useCallback(async (descricao: string) => {
    for (let t = 0; t < 3; t++) {
      const { data, error } = await sb.from('monitoramento_medicao_revisoes').select('numero').order('numero', { ascending: false }).limit(1).maybeSingle();
      if (error) throw error;
      const numero = ((data?.numero ?? -1) as number) + 1;
      const { error: e2 } = await sb.from('monitoramento_medicao_revisoes').insert({ numero, descricao, data: hojeSP() });
      if (!e2) return;
      if (e2.code !== '23505') throw e2; // 23505 = outro salvamento pegou o mesmo número; tenta de novo
    }
    throw new Error('não consegui numerar a revisão');
  }, [sb]);

  const fecharModais = () => { setModalItem(null); setModalRev(null); setErroModal(null); };

  const salvarItem = async (f: FormItem) => {
    if (!modalItem) return;
    const existente = modalItem.item;
    const limpo = (s: string) => s.trim() || null;
    const payload = {
      o_que_medir: f.o_que_medir.trim(), area: f.area, frequencia: limpo(f.frequencia), aplicavel: f.aplicavel,
      metodo_medicao: limpo(f.metodo_medicao), metodo_analise: limpo(f.metodo_analise), quando_analisar: limpo(f.quando_analisar),
      resultados: limpo(f.resultados), quando_avaliar: limpo(f.quando_avaliar), observacao: limpo(f.observacao),
      tela_id: f.tela_id || null, indicador_codigos: f.indicador_codigos,
    };
    if (existente
      && existente.o_que_medir === payload.o_que_medir && existente.area === payload.area && existente.aplicavel === payload.aplicavel
      && existente.frequencia === payload.frequencia && existente.metodo_medicao === payload.metodo_medicao && existente.metodo_analise === payload.metodo_analise
      && existente.quando_analisar === payload.quando_analisar && existente.resultados === payload.resultados && existente.quando_avaliar === payload.quando_avaliar
      && existente.observacao === payload.observacao && existente.tela_id === payload.tela_id
      && existente.indicador_codigos.join('|') === payload.indicador_codigos.join('|')) {
      fecharModais();
      onToast?.('Nada mudou, então não registrei revisão.', 'success');
      return;
    }
    setSalvando(true); setErroModal(null);
    let gravou = false;
    try {
      if (existente) {
        const { error } = await sb.from('monitoramento_medicao').update(payload).eq('id', existente.id);
        if (error) throw error;
      } else {
        const ordem = itens.reduce((m, i) => Math.max(m, i.ordem), 0) + 1;
        const { error } = await sb.from('monitoramento_medicao').insert({ ...payload, ordem });
        if (error) throw error;
      }
      gravou = true;
      await registrarRevisao(`${existente ? 'Atualização de item' : 'Novo item'} — ${umaLinha(payload.o_que_medir)}`);
      await carregar();
      onToast?.(existente ? 'Item atualizado e revisão registrada.' : 'Item criado e revisão registrada.', 'success');
      fecharModais();
    } catch (e) {
      await carregar();
      if (gravou) {
        onToast?.(`O item foi salvo, mas não consegui registrar a revisão (${msgErro(e)}). Registre na aba Revisões.`, 'error');
        fecharModais();
      } else {
        setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
      }
    } finally {
      setSalvando(false);
    }
  };

  const excluirItem = async () => {
    const item = modalItem?.item;
    if (!item) return;
    if (!window.confirm(`Excluir "${item.o_que_medir}" do plano? Isso não dá para desfazer.`)) return;
    setSalvando(true); setErroModal(null);
    let apagou = false;
    try {
      const { error } = await sb.from('monitoramento_medicao').delete().eq('id', item.id);
      if (error) throw error;
      apagou = true;
      await registrarRevisao(`Exclusão de item — ${umaLinha(item.o_que_medir)}`);
      await carregar();
      onToast?.('Item excluído e revisão registrada.', 'success');
      fecharModais();
    } catch (e) {
      await carregar();
      if (apagou) {
        onToast?.(`O item foi excluído, mas não consegui registrar a revisão (${msgErro(e)}). Registre na aba Revisões.`, 'error');
        fecharModais();
      } else {
        setErroModal(`Não foi possível excluir: ${msgErro(e)}`);
      }
    } finally {
      setSalvando(false);
    }
  };

  const salvarRevisao = async (f: { descricao: string; participantes: string; data: string }) => {
    if (!modalRev) return;
    const existente = modalRev.rev;
    setSalvando(true); setErroModal(null);
    try {
      const base = { descricao: f.descricao.trim(), participantes: f.participantes.trim() || null, data: f.data || null };
      if (existente) {
        const { error } = await sb.from('monitoramento_medicao_revisoes').update(base).eq('id', existente.id);
        if (error) throw error;
      } else {
        let feito = false;
        for (let t = 0; t < 3 && !feito; t++) {
          const { data, error } = await sb.from('monitoramento_medicao_revisoes').select('numero').order('numero', { ascending: false }).limit(1).maybeSingle();
          if (error) throw error;
          const numero = ((data?.numero ?? -1) as number) + 1;
          const { error: e2 } = await sb.from('monitoramento_medicao_revisoes').insert({ numero, ...base });
          if (!e2) feito = true; else if (e2.code !== '23505') throw e2;
        }
        if (!feito) throw new Error('não consegui numerar a revisão');
      }
      await carregar();
      onToast?.('Revisão salva.', 'success');
      fecharModais();
    } catch (e) {
      setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const excluirRevisao = async (r: RevisaoPlano) => {
    if (!window.confirm(`Remover a revisão ${rotuloRevisao(r.numero)} do histórico? Isso não dá para desfazer.`)) return;
    const { error } = await sb.from('monitoramento_medicao_revisoes').delete().eq('id', r.id);
    if (error) { onToast?.(`Não foi possível remover a revisão: ${msgErro(error)}`, 'error'); return; }
    await carregar();
    onToast?.('Revisão removida.', 'success');
  };

  // ─── tela ─────────────────────────────────────────────────────────────────
  return (
    <div className="p-6 space-y-5" data-testid="monitoramento-medicao">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0"><Ruler className="w-5 h-5 text-white" /></div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900">Monitoramento e Medição</h1>
            <p className="text-xs text-slate-400" data-testid="subtitulo">
              Plano de monitoramento, medição, análise e avaliação · ISO 9.1
              {revVigente ? ` · Rev. ${rotuloRevisao(revVigente.numero)}${revVigente.data ? ` de ${fmtData(revVigente.data)}` : ''}` : ''}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => { setCarregando(true); void carregar(); }} className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg">
            <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} /> Atualizar
          </button>
          <button type="button" onClick={() => { setErroModal(null); setModalItem({ item: null }); }} disabled={areas.length === 0} data-testid="btn-novo-item"
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg">
            <Plus className="w-3.5 h-3.5" /> Novo item
          </button>
        </div>
      </div>

      {erroCarga && (
        <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5" role="alert" data-testid="erro-carga">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>Não foi possível carregar o plano: {erroCarga}</span>
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist" aria-label="Abas do plano">
        {([['plano', 'Plano', <ClipboardList key="p" className="w-3.5 h-3.5" />, itens.length], ['revisoes', 'Revisões', <History key="r" className="w-3.5 h-3.5" />, revisoes.length]] as const).map(([id, rotulo, icone, n]) => {
          const ativa = aba === id;
          return (
            <button key={id} type="button" role="tab" aria-selected={ativa} data-testid={`aba-${id}`} onClick={() => setAba(id)}
              className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px whitespace-nowrap ${ativa ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {icone}{rotulo}
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${ativa ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>{n}</span>
            </button>
          );
        })}
      </div>

      {carregando && itens.length === 0 && !erroCarga ? (
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-400"><Loader2 className="w-4 h-4 animate-spin" /> Carregando o plano…</div>
      ) : erroCarga && itens.length === 0 && revisoes.length === 0 ? (
        // Carga falhou e não há nada na tela: não mostrar "plano vazio" nem zeros, que fariam parecer que o plano foi apagado.
        <div className="text-center py-16 text-sm text-slate-400 border border-dashed border-slate-300 rounded-xl" data-testid="carga-falhou">
          Os dados não chegaram. Use “Atualizar” para tentar de novo.
        </div>
      ) : aba === 'plano' ? (
        <div className="space-y-4">
          <p className="text-xs text-slate-500" data-testid="resumo-plano">
            <b className="text-slate-700">{resumo.total}</b> itens no plano · <b className="text-slate-700">{resumo.aplicaveis}</b> em monitoramento · <b className="text-slate-700">{resumo.naoAplicam}</b> {resumo.naoAplicam === 1 ? 'não se aplica' : 'não se aplicam'}
          </p>

          <div className="space-y-2">
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Com que frequência cada coisa é acompanhada</p>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              {GRUPOS_FREQUENCIA.map(g => {
                const d = resumo.porFrequencia[g];
                return (
                  <Tile key={g} id={`freq-${g}`} rotulo={g} valor={d.total}
                    sub={d.naoAplicam > 0 ? `${d.naoAplicam} ${d.naoAplicam === 1 ? 'não se aplica' : 'não se aplicam'}` : d.total === 1 ? 'item' : 'itens'}
                    classes="bg-white text-slate-800 border-slate-200"
                    onClick={d.total > 0 ? () => setFreq(freq === g ? 'todas' : g) : undefined} ativo={freq === g} />
                );
              })}
              <Tile id="sem-tela" rotulo="Sem tela no portal" valor={resumo.semTela} sub="acompanhados fora do portal" classes="bg-amber-50 text-amber-800 border-amber-200"
                onClick={resumo.semTela > 0 ? () => setSemTela(v => !v) : undefined} ativo={semTela} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar no plano" aria-label="Buscar no plano" className={`${INPUT} w-full pl-8`} data-testid="busca" />
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por área">
              {['todas', ...areas].map(a => (
                <button key={a} type="button" onClick={() => setArea(a)} aria-pressed={area === a} data-testid={`area-${a}`}
                  className={`px-3 py-1.5 text-[11px] font-semibold rounded-full border ${area === a ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
                  {a === 'todas' ? 'Todas as áreas' : a}
                </button>
              ))}
            </div>
            {filtrando && (
              <button type="button" onClick={limparFiltros} className="px-3 py-1.5 text-[11px] font-semibold text-slate-600 hover:bg-slate-100 rounded-full">Limpar filtros</button>
            )}
          </div>

          {itens.length === 0 ? (
            <div className="text-center py-16 text-sm text-slate-400 border border-dashed border-slate-300 rounded-xl">O plano está vazio. Use “Novo item” para começar.</div>
          ) : visiveis.length === 0 ? (
            <div className="text-center py-16 text-sm text-slate-400 border border-dashed border-slate-300 rounded-xl" data-testid="sem-resultado">
              Nenhum item com esses filtros. <button type="button" onClick={limparFiltros} className="font-semibold text-indigo-600 hover:underline">Limpar filtros</button>
            </div>
          ) : (
            <div className="space-y-6">
              {grupos.map(g => (
                <section key={g.area} aria-label={g.area} data-testid={`grupo-${g.area}`} className="space-y-3">
                  <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                    {g.area}
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-500">{g.itens.length}</span>
                  </h2>
                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
                    {g.itens.map(item => (
                      <CartaoItem key={item.id} item={item}
                        vivo={item.indicador_codigos.map(c => vivoPorCodigo.get(c)).filter((x): x is { ind: Indicador; resumo: Resumo } => !!x)}
                        onEditar={() => { setErroModal(null); setModalItem({ item }); }} onAbrir={onNavigate} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-3" data-testid="painel-revisoes">
          <div className="flex items-center justify-between gap-3">
            <p className="text-xs text-slate-500">Histórico de revisões do plano. Alterações nos itens entram aqui automaticamente.</p>
            <button type="button" onClick={() => { setErroModal(null); setModalRev({ rev: null }); }} data-testid="btn-nova-revisao"
              className="shrink-0 flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg"><Plus className="w-3.5 h-3.5" /> Nova revisão</button>
          </div>
          {revisoes.length === 0 ? (
            <div className="text-center py-16 text-sm text-slate-400 border border-dashed border-slate-300 rounded-xl">Nenhuma revisão registrada.</div>
          ) : (
            <ul className="space-y-2">
              {revisoes.map(r => (
                <li key={r.id} className="flex items-start gap-3 rounded-xl border border-slate-200 bg-white p-4" data-testid="linha-revisao">
                  <div className="shrink-0 w-11 h-11 rounded-lg bg-indigo-50 text-indigo-700 flex flex-col items-center justify-center">
                    <span className="text-[9px] font-bold uppercase leading-none">Rev.</span>
                    <span className="text-sm font-bold tabular-nums leading-tight">{rotuloRevisao(r.numero)}</span>
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="text-xs font-semibold text-slate-800 break-words">{r.descricao}</p>
                    <p className="text-[11px] text-slate-500">{r.data ? fmtData(r.data) : 'sem data'}</p>
                    {r.participantes && <p className="text-[11px] text-slate-500 break-words"><span className="font-semibold text-slate-600">Participantes:</span> {r.participantes}</p>}
                  </div>
                  <div className="shrink-0 flex items-center">
                    <button type="button" onClick={() => { setErroModal(null); setModalRev({ rev: r }); }} className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50" aria-label={`Editar revisão ${rotuloRevisao(r.numero)}`}><Edit2 className="w-3.5 h-3.5" /></button>
                    <button type="button" onClick={() => void excluirRevisao(r)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" aria-label={`Remover revisão ${rotuloRevisao(r.numero)}`}><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}

      {modalItem && (
        <ModalItem key={modalItem.item?.id ?? 'novo'} item={modalItem.item} areas={areas} inds={inds} saving={salvando} erro={erroModal}
          onClose={fecharModais} onSalvar={f => void salvarItem(f)} onExcluir={() => void excluirItem()} />
      )}
      {modalRev && (
        <ModalRevisao key={modalRev.rev?.id ?? 'nova'} rev={modalRev.rev} saving={salvando} erro={erroModal} onClose={fecharModais} onSalvar={f => void salvarRevisao(f)} />
      )}
    </div>
  );
}
