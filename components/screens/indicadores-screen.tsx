'use client';

import { useCallback, useMemo, useRef, useState, type ReactNode } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  Gauge, LayoutDashboard, ClipboardCheck, ListChecks, BookOpen, RefreshCw, Loader2, AlertCircle, Plus, Search, Edit2, Copy, ChevronRight,
} from 'lucide-react';
import {
  AREAS_ORDEM, STATUS_ACAO, acaoAtrasada, fimTrimestre, fmtData, fmtMedia, fmtMeta, hojeSP, normalizarIndicador, normalizarResultado,
  PRAZO_ENVIO_DIAS, prazoEnvio, resumir, resumoPainel, rotuloTri, rotuloTriCurto, statusEnvio, trimestreFechado,
  type Acao, type Analise, type Indicador, type Resultado, type Resumo, type StatusAcao,
} from '@/lib/indicadores-qsms';
import { msgErro } from '@/lib/auditoria-interna';
import { EnvioModal, lerMes, type EnvioForm } from '@/components/screens/indicadores-modais';
import {
  COR_STATUS, DetalheIndicador, PilulaAcao, PilulaEnvio, PilulaStatus, PilulaTendencia, VariacaoTri,
} from '@/components/screens/indicadores-detalhe';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Props {
  onToast?: (msg: string, type?: 'success' | 'error') => void;
  onNavigate?: (tab: string) => void;
}

type Aba = 'indicadores' | 'envio' | 'acoes' | 'metodologia';
type Situacao = 'todas' | 'ok' | 'atencao' | 'fora' | 'sem' | 'melhorando' | 'estavel' | 'piorando';

const ABAS: { id: Aba; label: string; icone: ReactNode }[] = [
  { id: 'indicadores', label: 'Indicadores', icone: <LayoutDashboard className="w-3.5 h-3.5" /> },
  { id: 'envio', label: 'Envio por trimestre', icone: <ClipboardCheck className="w-3.5 h-3.5" /> },
  { id: 'acoes', label: 'Plano de ações', icone: <ListChecks className="w-3.5 h-3.5" /> },
  { id: 'metodologia', label: 'Como é calculado', icone: <BookOpen className="w-3.5 h-3.5" /> },
];

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const INPUT = 'px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500';
const TH = 'px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-slate-500 whitespace-nowrap';
const TD = 'px-3 py-2 text-xs text-slate-700 align-top';

// ─── Peças visuais ───────────────────────────────────────────────────────────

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
    <div data-testid={`kpi-${id}`} className={base}>{conteudo}</div>
  );
}

function Cartao({ titulo, subtitulo, children, acao, className = '' }: { titulo: string; subtitulo?: string; children: ReactNode; acao?: ReactNode; className?: string }) {
  return (
    <section className={`bg-white border border-slate-200 rounded-xl shadow-sm ${className}`}>
      <div className="flex items-start justify-between gap-3 px-4 pt-3.5 pb-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-800">{titulo}</h2>
          {subtitulo && <p className="text-[11px] text-slate-400 mt-0.5">{subtitulo}</p>}
        </div>
        {acao}
      </div>
      <div className="px-4 pb-4">{children}</div>
    </section>
  );
}

/** Mini gráfico do card: linha do resultado, meta tracejada e o último ponto na cor da situação. */
function Sparkline({ serie, cor, rotulos }: { serie: Resumo['serie']; cor: string; rotulos: boolean }) {
  const W = 340, H = 44, PX = 6, PY = 6;
  const valores = serie.flatMap(p => [p.valor, p.meta]).filter((v): v is number => v !== null);
  const temValor = serie.some(p => p.valor !== null);
  if (!temValor) {
    return <div className="aspect-[340/44] flex items-center text-[11px] text-slate-300">Sem números lançados</div>;
  }
  const min = Math.min(...valores), max = Math.max(...valores);
  const span = max - min || Math.abs(max) * 0.1 || 1;
  const x = (i: number) => (serie.length <= 1 ? W / 2 : PX + (i * (W - 2 * PX)) / (serie.length - 1));
  const y = (v: number) => PY + (1 - (v - min) / span) * (H - 2 * PY);
  const segmentos: string[] = [];
  let atual: string[] = [];
  serie.forEach((p, i) => {
    if (p.valor === null) { if (atual.length > 1) segmentos.push(atual.join(' ')); atual = []; return; }
    atual.push(`${x(i).toFixed(1)},${y(p.valor).toFixed(1)}`);
  });
  if (atual.length > 1) segmentos.push(atual.join(' '));
  const metas = serie.map((p, i) => (p.meta === null ? null : { i, v: p.meta }));
  const pontoMeta = metas.filter((m): m is { i: number; v: number } => m !== null);
  const constante = pontoMeta.length > 0 && pontoMeta.every(m => m.v === pontoMeta[0].v);
  const ultimo = [...serie.keys()].reverse().find(i => serie[i].valor !== null)!;
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto" preserveAspectRatio="xMinYMid meet" role="img" aria-label="Evolução do resultado" data-testid="sparkline">
      {constante && pontoMeta.length > 0 && (
        <line x1={x(pontoMeta[0].i)} x2={x(pontoMeta[pontoMeta.length - 1].i)} y1={y(pontoMeta[0].v)} y2={y(pontoMeta[0].v)} stroke="#94a3b8" strokeWidth={1} strokeDasharray="3 3" />
      )}
      {!constante && pontoMeta.length > 1 && (
        <polyline points={pontoMeta.map(m => `${x(m.i).toFixed(1)},${y(m.v).toFixed(1)}`).join(' ')} fill="none" stroke="#94a3b8" strokeWidth={1} strokeDasharray="3 3" />
      )}
      {segmentos.map((pts, i) => <polyline key={i} points={pts} fill="none" stroke="#6366f1" strokeWidth={1.75} strokeLinejoin="round" strokeLinecap="round" />)}
      {serie.map((p, i) => p.valor === null ? null : <circle key={i} cx={x(i)} cy={y(p.valor)} r={i === ultimo ? 3.5 : 1.8} fill={i === ultimo ? cor : '#6366f1'} stroke="#fff" strokeWidth={i === ultimo ? 1.25 : 0} />)}
      {rotulos && serie.map((p, i) => p.valor === null ? null : <text key={`t${i}`} x={x(i)} y={H - 0.5} fontSize={7} textAnchor="middle" fill="#94a3b8">{p.rotulo}</text>)}
    </svg>
  );
}

function CardIndicador({ ind, resumo, envio, onAbrir }: {
  ind: Indicador; resumo: Resumo; envio: ReactNode; onAbrir: () => void;
}) {
  const anual = ind.periodicidade === 'anual';
  return (
    <button
      type="button" onClick={onAbrir} data-testid={`card-${ind.codigo}`}
      className="group text-left bg-white border border-slate-200 rounded-xl shadow-sm hover:shadow-md hover:border-indigo-200 transition-all p-4 flex flex-col gap-2.5 min-w-0"
    >
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 truncate">{ind.ordem}. {ind.area}{anual ? ' · anual' : ''}</p>
          <h3 className="text-sm font-bold text-slate-800 leading-snug line-clamp-2 group-hover:text-indigo-700" title={ind.nome}>{ind.nome}</h3>
        </div>
        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-indigo-500 shrink-0 mt-0.5" />
      </div>
      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <p className="text-2xl font-bold text-slate-900 tabular-nums leading-none truncate" data-testid="card-valor">{fmtMedia(ind, resumo.valor)}</p>
          <p className="text-[10px] text-slate-400 mt-1">
            {resumo.rotulo}{resumo.parcial ? ` · ${resumo.n} de 3 meses` : ''} · Meta: {fmtMeta(ind).replace('Sem meta', 'sem meta')}
          </p>
        </div>
        <div className="flex flex-col items-end gap-1 shrink-0">
          <PilulaStatus status={resumo.status} />
          <VariacaoTri sentido={ind.sentido} pct={resumo.variacaoPct} />
        </div>
      </div>
      <Sparkline serie={resumo.serie} cor={COR_STATUS[resumo.status]} rotulos={anual} />
      <div className="flex items-center justify-between gap-2 pt-2 border-t border-slate-100">
        <PilulaTendencia direcao={resumo.tendencia.direcao} />
        {envio}
      </div>
    </button>
  );
}

// ─── Tela ────────────────────────────────────────────────────────────────────

type ModalEnvio = { indId: string; tri: number };

export function IndicadoresScreen({ onToast, onNavigate }: Props) {
  const [sb] = useState<SupabaseClient>(() => createClient(SB_URL, SB_KEY));
  const [inds, setInds] = useState<Indicador[]>([]);
  const [resultados, setResultados] = useState<Resultado[]>([]);
  const [analises, setAnalises] = useState<Analise[]>([]);
  const [acoes, setAcoes] = useState<Acao[]>([]);
  const [hoje, setHoje] = useState(hojeSP);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [aba, setAba] = useState<Aba>('indicadores');
  const [ano, setAno] = useState(() => Number(hojeSP().slice(0, 4)));
  const [area, setArea] = useState('todas');
  const [situacao, setSituacao] = useState<Situacao>('todas');
  const [busca, setBusca] = useState('');
  const [detalheId, setDetalheId] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalEnvio | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);
  const [filtroAcao, setFiltroAcao] = useState<'abertas' | 'atrasadas' | 'concluidas' | 'todas'>('abertas');
  const [areaAcao, setAreaAcao] = useState('todas');
  const topoRef = useRef<HTMLDivElement>(null);

  const carregar = useCallback(async () => {
    try {
      const [i, r, a, c] = await Promise.all([
        sb.from('indicadores').select('*').order('ordem'),
        sb.from('indicadores_resultados').select('*').range(0, 4999),
        sb.from('indicadores_analises').select('*').range(0, 4999),
        sb.from('indicadores_acoes').select('*').order('prazo', { ascending: true, nullsFirst: false }).range(0, 4999),
      ]);
      const err = i.error ?? r.error ?? a.error ?? c.error;
      if (err) throw err;
      setInds(((i.data ?? []) as Record<string, unknown>[]).map(normalizarIndicador));
      setResultados(((r.data ?? []) as Record<string, unknown>[]).map(normalizarResultado));
      setAnalises((a.data ?? []) as Analise[]);
      setAcoes((c.data ?? []) as Acao[]);
      setHoje(hojeSP());
      setErroCarga(null);
    } catch (e) {
      setErroCarga(msgErro(e));
    } finally {
      setCarregando(false);
    }
  }, [sb]);

  // carga inicial (mesmo padrão das outras telas: roda uma vez ao abrir)
  useState(() => { void carregar(); return null; });

  const ativos = useMemo(() => inds.filter(i => i.ativo), [inds]);
  const porInd = useMemo(() => {
    const m = new Map<string, { res: Resultado[]; an: Analise[]; ac: Acao[] }>();
    for (const i of inds) m.set(i.id, { res: [], an: [], ac: [] });
    for (const r of resultados) m.get(r.indicador_id)?.res.push(r);
    for (const a of analises) m.get(a.indicador_id)?.an.push(a);
    for (const a of acoes) m.get(a.indicador_id)?.ac.push(a);
    return m;
  }, [inds, resultados, analises, acoes]);

  const anos = useMemo(() => {
    const atual = Number(hoje.slice(0, 4));
    const set = new Set<number>([atual]);
    for (const r of resultados) set.add(r.ano);
    for (const a of analises) set.add(a.ano);
    return [...set].sort((a, b) => b - a);
  }, [resultados, analises, hoje]);

  const foco = useMemo(() => {
    const real = trimestreFechado(hoje);
    if (ano === real.ano) return real;
    return ano < real.ano ? { ano, tri: 4 } : { ano, tri: 1 };
  }, [ano, hoje]);

  const resumos = useMemo(() => {
    const m = new Map<string, Resumo>();
    for (const i of ativos) m.set(i.id, resumir(i, porInd.get(i.id)?.res ?? [], ano));
    return m;
  }, [ativos, porInd, ano]);

  const painel = useMemo(() => resumoPainel(ativos, resultados, analises, acoes, ano, foco, hoje), [ativos, resultados, analises, acoes, ano, foco, hoje]);

  const envioDe = useCallback((ind: Indicador, tri: number, a = ano) => {
    const d = porInd.get(ind.id);
    return statusEnvio(ind, d?.res ?? [], d?.an.find(x => x.ano === a && x.trimestre === tri), a, tri, hoje);
  }, [porInd, ano, hoje]);

  const areas = useMemo(() => {
    const todas = [...new Set(ativos.map(i => i.area))];
    return todas.sort((a, b) => {
      const ia = AREAS_ORDEM.indexOf(a), ib = AREAS_ORDEM.indexOf(b);
      return (ia < 0 ? 99 : ia) - (ib < 0 ? 99 : ib) || a.localeCompare(b, 'pt-BR');
    });
  }, [ativos]);

  const passa = useCallback((ind: Indicador) => {
    const r = resumos.get(ind.id);
    if (!r) return false;
    if (area !== 'todas' && ind.area !== area) return false;
    if (busca.trim() && !norm(`${ind.nome} ${ind.area} ${ind.responsavel ?? ''}`).includes(norm(busca.trim()))) return false;
    switch (situacao) {
      case 'todas': return true;
      case 'ok': return r.status === 'ok';
      case 'atencao': return r.status === 'atencao';
      case 'fora': return r.status === 'fora';
      case 'sem': return r.status === 'sem-dados' || r.status === 'sem-meta' || r.status === 'sem-base';
      default: return r.tendencia.direcao === situacao;
    }
  }, [resumos, area, busca, situacao]);

  const filtrados = useMemo(() => ativos.filter(passa), [ativos, passa]);
  const gruposArea = useMemo(
    () => areas.map(a => ({ area: a, itens: filtrados.filter(i => i.area === a) })).filter(g => g.itens.length > 0),
    [areas, filtrados],
  );

  const abrirDetalhe = (id: string) => {
    setDetalheId(id);
    requestAnimationFrame(() => topoRef.current?.scrollIntoView({ block: 'start' }));
  };
  const fecharDetalhe = () => {
    setDetalheId(null);
    requestAnimationFrame(() => topoRef.current?.scrollIntoView({ block: 'start' }));
  };
  const abrirEnvio = (indId: string, tri: number) => { setErroModal(null); setModal({ indId, tri }); };
  const fecharModal = () => { setModal(null); setErroModal(null); };

  const alternarSituacao = (s: Situacao) => setSituacao(atual => (atual === s ? 'todas' : s));

  // ─── gravação do envio ─────────────────────────────────────────────────────
  const salvarEnvio = async (f: EnvioForm) => {
    if (!modal) return;
    const ind = inds.find(i => i.id === modal.indId);
    if (!ind) return;
    const tri = ind.periodicidade === 'anual' ? 4 : modal.tri;
    const d = porInd.get(ind.id) ?? { res: [], an: [], ac: [] };
    const enviadoPor = f.enviado_por.trim() || null;
    setSalvando(true);
    setErroModal(null);
    let etapa = 'números';
    try {
      // números de cada mês
      const upserts: Record<string, unknown>[] = [];
      const apagarRes: string[] = [];
      for (const m of f.meses) {
        const l = lerMes(ind, m);
        const atual = d.res.find(r => r.ano === ano && r.mes === m.mes);
        const obs = m.observacao.trim() || null;
        const vazio = l.valor === null && l.meta_periodo === null && Object.keys(l.detalhe).length === 0 && !obs;
        if (vazio) { if (atual) apagarRes.push(atual.id); continue; }
        // mantém campos antigos que o formulário não conhece; troca só os que ele edita
        const detalhe: Record<string, number | null> = { ...(atual?.detalhe ?? {}) };
        for (const c of ind.campos) delete detalhe[c.chave];
        Object.assign(detalhe, l.detalhe);
        upserts.push({ indicador_id: ind.id, ano, mes: m.mes, valor: l.valor, meta_periodo: l.meta_periodo, detalhe, observacao: obs, enviado_por: enviadoPor });
      }
      if (upserts.length) {
        const { error } = await sb.from('indicadores_resultados').upsert(upserts, { onConflict: 'indicador_id,ano,mes' });
        if (error) throw error;
      }
      if (apagarRes.length) {
        const { error } = await sb.from('indicadores_resultados').delete().in('id', apagarRes);
        if (error) throw error;
      }

      // análise do trimestre
      etapa = 'análise';
      const atualAn = d.an.find(a => a.ano === ano && a.trimestre === tri);
      const txt = { analise: f.analise.trim() || null, causas: f.causas.trim() || null, tendencia: f.tendencia.trim() || null };
      const semMed = ind.periodicidade === 'anual' ? false : f.sem_medicao;
      if (!txt.analise && !txt.causas && !txt.tendencia && !semMed) {
        if (atualAn) {
          const { error } = await sb.from('indicadores_analises').delete().eq('id', atualAn.id);
          if (error) throw error;
        }
      } else {
        const { error } = await sb.from('indicadores_analises').upsert(
          { indicador_id: ind.id, ano, trimestre: tri, ...txt, sem_medicao: semMed, enviado_por: enviadoPor },
          { onConflict: 'indicador_id,ano,trimestre' },
        );
        if (error) throw error;
      }

      // ações do trimestre
      etapa = 'ações';
      const existentes = d.ac.filter(a => a.ano === ano && a.trimestre === tri);
      const manter = new Set(f.acoes.filter(a => a.id && a.acao.trim()).map(a => a.id as string));
      const remover = existentes.filter(a => !manter.has(a.id)).map(a => a.id);
      if (remover.length) {
        const { error } = await sb.from('indicadores_acoes').delete().in('id', remover);
        if (error) throw error;
      }
      for (const a of f.acoes) {
        const linha = { acao: a.acao.trim(), prazo: a.prazo || null, responsavel: a.responsavel.trim() || null, status: a.status };
        if (!linha.acao) continue;
        if (a.id) {
          const antes = existentes.find(x => x.id === a.id);
          if (antes && antes.acao === linha.acao && (antes.prazo ?? null) === linha.prazo && (antes.responsavel ?? null) === linha.responsavel && antes.status === linha.status) continue;
          const { error } = await sb.from('indicadores_acoes').update(linha).eq('id', a.id);
          if (error) throw error;
        } else {
          const { error } = await sb.from('indicadores_acoes').insert({ indicador_id: ind.id, ano, trimestre: tri, ...linha });
          if (error) throw error;
        }
      }

      await carregar();
      onToast?.(ind.periodicidade === 'anual' ? `${ind.nome}: resultado de ${ano} salvo.` : `${ind.nome}: ${rotuloTri(ano, tri)} salvo.`, 'success');
      fecharModal();
    } catch (e) {
      await carregar();
      setErroModal(`Não foi possível salvar (${etapa}): ${msgErro(e)}. O que já tinha sido gravado antes do erro ficou salvo — confira os números na tela antes de tentar de novo.`);
    } finally {
      setSalvando(false);
    }
  };

  const mudarStatusAcao = async (a: Acao, status: StatusAcao) => {
    const { error } = await sb.from('indicadores_acoes').update({ status }).eq('id', a.id);
    if (error) { onToast?.(`Não foi possível atualizar a ação: ${msgErro(error)}`, 'error'); return; }
    await carregar();
    onToast?.('Status da ação atualizado.', 'success');
  };

  // ─── pendências do trimestre em foco ───────────────────────────────────────
  const pendencias = useMemo(() => {
    const grupos = new Map<string, { responsavel: string; itens: { ind: Indicador; status: string; faltam: string[] }[] }>();
    for (const ind of ativos) {
      const e = envioDe(ind, foco.tri, foco.ano);
      if (e.status !== 'pendente' && e.status !== 'parcial' && e.status !== 'atrasado') continue;
      const resp = ind.responsavel ?? ind.area;
      const g = grupos.get(resp) ?? { responsavel: resp, itens: [] };
      g.itens.push({ ind, status: e.status, faltam: e.faltam });
      grupos.set(resp, g);
    }
    return [...grupos.values()].sort((a, b) => b.itens.length - a.itens.length || a.responsavel.localeCompare(b.responsavel, 'pt-BR'));
  }, [ativos, envioDe, foco]);

  const textoCobranca = useMemo(() => {
    if (pendencias.length === 0) return '';
    const linhas = [`Indicadores do QSMS — ${rotuloTri(foco.ano, foco.tri)} (prazo de envio: ${fmtData(prazoEnvio(foco.ano, foco.tri))})`, ''];
    for (const g of pendencias) {
      linhas.push(`${g.responsavel}:`);
      for (const it of g.itens) linhas.push(`• ${it.ind.nome} — falta: ${it.faltam.join(' e ')}`);
      linhas.push('');
    }
    return linhas.join('\n').trim();
  }, [pendencias, foco]);

  const copiarCobranca = async () => {
    try {
      await navigator.clipboard.writeText(textoCobranca);
      onToast?.('Lista de pendências copiada.', 'success');
    } catch {
      onToast?.('Não consegui copiar sozinho — selecione o texto abaixo e copie.', 'error');
    }
  };

  // ─── dados do modal e do detalhe ───────────────────────────────────────────
  const indModal = modal ? inds.find(i => i.id === modal.indId) : undefined;
  const dModal = indModal ? porInd.get(indModal.id) : undefined;
  const triModal = modal ? (indModal?.periodicidade === 'anual' ? 4 : modal.tri) : 1;
  const indDetalhe = detalheId ? inds.find(i => i.id === detalheId) : undefined;
  const dDetalhe = indDetalhe ? porInd.get(indDetalhe.id) : undefined;

  const focoTexto = rotuloTri(foco.ano, foco.tri);
  const total = painel.total;

  return (
    <div className="p-6 space-y-5" data-testid="indicadores-qsms">
      <div ref={topoRef} className="flex flex-wrap items-center justify-between gap-3 scroll-mt-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0">
            <Gauge className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900">Indicadores do QSMS</h1>
            <p className="text-xs text-slate-400">FOR-TR-SMS-005-02 · {total} indicadores · resultado por trimestre e tendência</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select value={ano} onChange={e => setAno(Number(e.target.value))} className={INPUT} aria-label="Ano" data-testid="ano">
            {anos.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
          <button type="button" onClick={() => { setCarregando(true); void carregar(); }} className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg">
            <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} /> Atualizar
          </button>
          <button
            type="button" disabled={ativos.length === 0} data-testid="btn-enviar"
            onClick={() => abrirEnvio(indDetalhe?.id ?? ativos[0]?.id ?? '', foco.tri)}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg"
          >
            <Plus className="w-3.5 h-3.5" /> Lançar números
          </button>
        </div>
      </div>

      {erroCarga && (
        <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5" role="alert" data-testid="erro-carga">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>Não foi possível carregar os indicadores: {erroCarga}</span>
        </div>
      )}

      {indDetalhe && dDetalhe ? (
        <DetalheIndicador
          ind={indDetalhe} resultados={dDetalhe.res} analises={dDetalhe.an} acoes={dDetalhe.ac}
          ano={ano} hoje={hoje} onVoltar={fecharDetalhe} onEnviar={t => abrirEnvio(indDetalhe.id, t)} triPadrao={foco.tri} onNavigate={onNavigate}
        />
      ) : (
        <>
          <div className="flex gap-1 relative overflow-x-auto border-b border-slate-200" role="tablist" aria-label="Abas dos indicadores">
            {ABAS.map(a => {
              const ativa = aba === a.id;
              return (
                <button
                  key={a.id} type="button" role="tab" aria-selected={ativa} data-testid={`aba-${a.id}`} onClick={() => setAba(a.id)}
                  className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px whitespace-nowrap ${ativa ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}
                >
                  {a.icone}{a.label}
                  {a.id === 'envio' && painel.envio.atrasados > 0 && (
                    <span className="px-1.5 py-0.5 rounded-full text-[10px] bg-red-100 text-red-700">{painel.envio.atrasados}</span>
                  )}
                  {a.id === 'acoes' && painel.acoesAbertas > 0 && (
                    <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${ativa ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>{painel.acoesAbertas}</span>
                  )}
                </button>
              );
            })}
          </div>

          {carregando && inds.length === 0 && !erroCarga ? (
            <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-400"><Loader2 className="w-4 h-4 animate-spin" /> Carregando os indicadores…</div>
          ) : (
            <>
              {aba === 'indicadores' && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Situação no resultado mais recente</p>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <Tile id="dentro" rotulo="Dentro da meta" valor={painel.dentro} sub={`de ${painel.avaliados} avaliados`} classes="bg-emerald-50 text-emerald-800 border-emerald-200" onClick={() => alternarSituacao('ok')} ativo={situacao === 'ok'} />
                      <Tile id="atencao" rotulo="Atenção" valor={painel.atencao} sub="a até 1% da meta" classes="bg-amber-50 text-amber-800 border-amber-200" onClick={() => alternarSituacao('atencao')} ativo={situacao === 'atencao'} />
                      <Tile id="fora" rotulo="Fora da meta" valor={painel.fora} sub={`de ${painel.avaliados} avaliados`} classes="bg-red-50 text-red-800 border-red-200" onClick={() => alternarSituacao('fora')} ativo={situacao === 'fora'} />
                      <Tile id="sem" rotulo="Sem meta ou sem dados" valor={painel.semDados} sub="não entram na conta" classes="bg-slate-50 text-slate-700 border-slate-200" onClick={() => alternarSituacao('sem')} ativo={situacao === 'sem'} />
                    </div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400 pt-1">Tendência e envio</p>
                    <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                      <Tile id="melhorando" rotulo="Melhorando" valor={painel.melhorando} sub="pela reta dos últimos meses" classes="bg-white text-emerald-700 border-slate-200" onClick={() => alternarSituacao('melhorando')} ativo={situacao === 'melhorando'} />
                      <Tile id="estavel" rotulo="Estável" valor={painel.estavel} sub="variação menor que 5%" classes="bg-white text-slate-700 border-slate-200" onClick={() => alternarSituacao('estavel')} ativo={situacao === 'estavel'} />
                      <Tile id="piorando" rotulo="Piorando" valor={painel.piorando} sub="pela reta dos últimos meses" classes="bg-white text-red-700 border-slate-200" onClick={() => alternarSituacao('piorando')} ativo={situacao === 'piorando'} />
                      <Tile
                        id="envio" rotulo={`Enviados — ${focoTexto}`} valor={`${painel.envio.enviados}/${painel.envio.total}`}
                        sub={painel.envio.atrasados > 0 ? `${painel.envio.atrasados} atrasados · ver pendências` : 'tudo em dia'}
                        classes={painel.envio.atrasados > 0 ? 'bg-red-50 text-red-800 border-red-200' : 'bg-white text-slate-700 border-slate-200'}
                        onClick={() => setAba('envio')}
                      />
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative flex-1 min-w-[180px] max-w-xs">
                      <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                      <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar indicador ou responsável" aria-label="Buscar indicador" className={`${INPUT} w-full pl-8`} data-testid="busca" />
                    </div>
                    <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por área">
                      {['todas', ...areas].map(a => (
                        <button
                          key={a} type="button" onClick={() => setArea(a)} aria-pressed={area === a} data-testid={`area-${a}`}
                          className={`px-3 py-1.5 rounded-full text-[11px] font-semibold border ${area === a ? 'bg-indigo-600 text-white border-indigo-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}
                        >
                          {a === 'todas' ? 'Todas as áreas' : a}
                        </button>
                      ))}
                    </div>
                    {(situacao !== 'todas' || area !== 'todas' || busca) && (
                      <button type="button" onClick={() => { setSituacao('todas'); setArea('todas'); setBusca(''); }} className="text-[11px] font-semibold text-indigo-600 hover:text-indigo-800">
                        Limpar filtros
                      </button>
                    )}
                  </div>

                  {gruposArea.length === 0 ? (
                    <div className="bg-white border border-slate-200 rounded-xl py-14 text-center text-xs text-slate-400" data-testid="sem-resultado">
                      {ativos.length === 0 ? 'Nenhum indicador cadastrado.' : 'Nenhum indicador com esse filtro.'}
                    </div>
                  ) : gruposArea.map(g => (
                    <section key={g.area} className="space-y-2.5" data-testid={`grupo-${g.area}`}>
                      <h2 className="text-xs font-bold text-slate-600 uppercase tracking-wide flex items-center gap-2">
                        {g.area} <span className="px-1.5 py-0.5 rounded-full bg-slate-100 text-slate-500 text-[10px]">{g.itens.length}</span>
                      </h2>
                      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                        {g.itens.map(ind => {
                          const e = envioDe(ind, foco.tri, foco.ano);
                          return (
                            <CardIndicador
                              key={ind.id} ind={ind} resumo={resumos.get(ind.id)!} onAbrir={() => abrirDetalhe(ind.id)}
                              envio={e.status === 'na' ? <span className="text-[10px] text-slate-300">Anual</span> : (
                                <span className="inline-flex items-center gap-1.5 text-[10px] text-slate-400">{rotuloTriCurto(foco.ano, foco.tri)} <PilulaEnvio status={e.status} /></span>
                              )}
                            />
                          );
                        })}
                      </div>
                    </section>
                  ))}
                </div>
              )}

              {aba === 'envio' && (
                <div className="space-y-4" data-testid="painel-envio">
                  <Cartao
                    titulo={`Pendências — ${focoTexto}`}
                    subtitulo={`Prazo de envio: ${fmtData(prazoEnvio(foco.ano, foco.tri))} (${PRAZO_ENVIO_DIAS} dias depois do fim do trimestre, ${fmtData(fimTrimestre(foco.ano, foco.tri))})`}
                    acao={pendencias.length > 0 ? (
                      <button type="button" onClick={() => { void copiarCobranca(); }} className="shrink-0 flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg" data-testid="copiar-cobranca">
                        <Copy className="w-3 h-3" /> Copiar lista
                      </button>
                    ) : undefined}
                  >
                    {pendencias.length === 0 ? (
                      <p className="text-xs text-emerald-700 bg-emerald-50 border border-emerald-100 rounded-lg px-3 py-2.5" data-testid="sem-pendencia">
                        Todos os indicadores de {focoTexto} foram enviados.
                      </p>
                    ) : (
                      <div className="space-y-3">
                        {pendencias.map(g => (
                          <div key={g.responsavel} className="border border-slate-200 rounded-xl p-3" data-testid="pendencia-grupo">
                            <p className="text-xs font-bold text-slate-800">{g.responsavel} <span className="font-normal text-slate-400">· {g.itens.length} {g.itens.length === 1 ? 'indicador' : 'indicadores'}</span></p>
                            <ul className="mt-2 space-y-1.5">
                              {g.itens.map(it => (
                                <li key={it.ind.id} className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
                                  <button type="button" onClick={() => abrirEnvio(it.ind.id, foco.tri)} className="font-semibold text-indigo-700 hover:underline text-left">{it.ind.nome}</button>
                                  <PilulaEnvio status={it.status as 'pendente' | 'parcial' | 'atrasado'} />
                                  <span className="text-slate-400">falta: {it.faltam.join(' e ')}</span>
                                </li>
                              ))}
                            </ul>
                          </div>
                        ))}
                        <details className="text-[11px] text-slate-500">
                          <summary className="cursor-pointer font-semibold text-slate-600">Texto da cobrança (para colar no WhatsApp ou e-mail)</summary>
                          <textarea readOnly value={textoCobranca} rows={Math.min(14, textoCobranca.split('\n').length + 1)} className={`${INPUT} w-full mt-2 font-mono`} aria-label="Texto da cobrança" />
                        </details>
                      </div>
                    )}
                  </Cartao>

                  <Cartao titulo={`Situação do envio — ${ano}`} subtitulo="Clique no trimestre para lançar ou corrigir os números do gestor">
                    <div className="overflow-x-auto -mx-1 px-1">
                      <table className="w-full min-w-[520px] md:min-w-[680px]" data-testid="tabela-envio">
                        <thead>
                          <tr className="border-b border-slate-200">
                            <th className={`${TH} sticky left-0 z-[1] bg-white`}>Indicador</th>
                            <th className={`${TH} hidden md:table-cell`}>Responsável</th>
                            {[1, 2, 3, 4].map(t => <th key={t} className={`${TH} text-center`}>{t}º tri</th>)}
                          </tr>
                        </thead>
                        <tbody>
                          {areas.map(a => (
                            <FragmentoArea key={a} area={a}>
                              {ativos.filter(i => i.area === a).map(ind => (
                                <tr key={ind.id} className="border-b border-slate-100 md:hover:bg-slate-50/60">
                                  <td className={`${TD} font-semibold sticky left-0 z-[1] bg-white max-w-[150px] md:max-w-none`}>
                                    <button type="button" onClick={() => abrirDetalhe(ind.id)} className="text-left hover:text-indigo-700">{ind.ordem}. {ind.nome}</button>
                                  </td>
                                  <td className={`${TD} text-slate-500 hidden md:table-cell`}>{ind.responsavel ?? ind.area}</td>
                                  {[1, 2, 3, 4].map(t => {
                                    const e = envioDe(ind, t);
                                    return (
                                      <td key={t} className={`${TD} text-center`}>
                                        {e.status === 'na' ? <span className="text-slate-200">—</span> : (
                                          <button
                                            type="button" onClick={() => abrirEnvio(ind.id, t)} data-testid={`envio-${ind.codigo}-${t}`}
                                            title={e.faltam.length ? `Falta: ${e.faltam.join(' e ')} · prazo ${fmtData(e.prazo)}` : `Enviado · prazo ${fmtData(e.prazo)}`}
                                          >
                                            <PilulaEnvio status={e.status} />
                                          </button>
                                        )}
                                      </td>
                                    );
                                  })}
                                </tr>
                              ))}
                            </FragmentoArea>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <p className="text-[10px] text-slate-400 mt-3">
                      Enviado = números dos 3 meses (ou “sem medição”) + análise do gestor. Indicadores anuais só contam no 4º trimestre.
                    </p>
                  </Cartao>
                </div>
              )}

              {aba === 'acoes' && (
                <PlanoAcoes
                  acoes={acoes} inds={inds} ano={ano} hoje={hoje} filtro={filtroAcao} setFiltro={setFiltroAcao} area={areaAcao} setArea={setAreaAcao} areas={areas}
                  onAbrirInd={abrirDetalhe} onEditar={(indId, tri) => abrirEnvio(indId, tri)} onStatus={mudarStatusAcao}
                />
              )}

              {aba === 'metodologia' && <Metodologia />}
            </>
          )}
        </>
      )}

      {modal && indModal && dModal && (
        <EnvioModal
          key={`${indModal.id}-${triModal}-${ano}`}
          ind={indModal} ano={ano} tri={triModal} resultados={dModal.res}
          analise={dModal.an.find(a => a.ano === ano && a.trimestre === triModal)}
          acoes={dModal.ac.filter(a => a.ano === ano && a.trimestre === triModal)}
          indicadores={ativos} saving={salvando} erro={erroModal} enviadoPorInicial=""
          onTrocar={(id, t) => { setErroModal(null); const alvo = inds.find(i => i.id === id); setModal({ indId: id, tri: alvo?.periodicidade === 'anual' ? 4 : t }); }}
          onSave={f => { void salvarEnvio(f); }} onClose={fecharModal}
        />
      )}
    </div>
  );
}

function FragmentoArea({ area, children }: { area: string; children: ReactNode }) {
  return (
    <>
      <tr className="bg-slate-50">
        <td colSpan={6} className="px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-500">{area}</td>
      </tr>
      {children}
    </>
  );
}

// ─── Plano de ações ──────────────────────────────────────────────────────────

function PlanoAcoes({ acoes, inds, ano, hoje, filtro, setFiltro, area, setArea, areas, onAbrirInd, onEditar, onStatus }: {
  acoes: Acao[]; inds: Indicador[]; ano: number; hoje: string;
  filtro: 'abertas' | 'atrasadas' | 'concluidas' | 'todas'; setFiltro: (f: 'abertas' | 'atrasadas' | 'concluidas' | 'todas') => void;
  area: string; setArea: (a: string) => void; areas: string[];
  onAbrirInd: (id: string) => void; onEditar: (indId: string, tri: number) => void; onStatus: (a: Acao, s: StatusAcao) => void;
}) {
  const porId = useMemo(() => new Map(inds.map(i => [i.id, i])), [inds]);
  const doAno = useMemo(() => acoes.filter(a => a.ano === ano), [acoes, ano]);
  const lista = useMemo(() => doAno.filter(a => {
    const ind = porId.get(a.indicador_id);
    if (!ind) return false;
    if (area !== 'todas' && ind.area !== area) return false;
    const aberta = a.status === 'Pendente' || a.status === 'Em andamento';
    if (filtro === 'abertas') return aberta;
    if (filtro === 'atrasadas') return acaoAtrasada(a, hoje);
    if (filtro === 'concluidas') return a.status === 'Concluída';
    return true;
  }).sort((x, y) => (x.prazo ?? '9999') .localeCompare(y.prazo ?? '9999') || x.trimestre - y.trimestre), [doAno, porId, area, filtro, hoje]);

  const abertas = doAno.filter(a => a.status === 'Pendente' || a.status === 'Em andamento').length;
  const atrasadas = doAno.filter(a => acaoAtrasada(a, hoje)).length;
  const concluidas = doAno.filter(a => a.status === 'Concluída').length;

  return (
    <div className="space-y-4" data-testid="painel-acoes">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Tile id="acoes-abertas" rotulo="Em aberto" valor={abertas} sub="pendentes ou em andamento" classes="bg-white text-slate-700 border-slate-200" onClick={() => setFiltro('abertas')} ativo={filtro === 'abertas'} />
        <Tile id="acoes-atrasadas" rotulo="Atrasadas" valor={atrasadas} sub="prazo vencido" classes="bg-red-50 text-red-800 border-red-200" onClick={() => setFiltro('atrasadas')} ativo={filtro === 'atrasadas'} />
        <Tile id="acoes-concluidas" rotulo="Concluídas" valor={concluidas} classes="bg-emerald-50 text-emerald-800 border-emerald-200" onClick={() => setFiltro('concluidas')} ativo={filtro === 'concluidas'} />
        <Tile id="acoes-todas" rotulo="Todas do ano" valor={doAno.length} classes="bg-white text-slate-700 border-slate-200" onClick={() => setFiltro('todas')} ativo={filtro === 'todas'} />
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <select value={area} onChange={e => setArea(e.target.value)} className={INPUT} aria-label="Filtrar ações por área" data-testid="acoes-area">
          <option value="todas">Todas as áreas</option>
          {areas.map(a => <option key={a} value={a}>{a}</option>)}
        </select>
        <p className="text-[11px] text-slate-400">As ações são cadastradas junto com o envio do trimestre (botão de lápis).</p>
      </div>
      <div className="md:hidden space-y-2.5" data-testid="lista-acoes-celular">
        {lista.length === 0 && (
          <p className="bg-white border border-slate-200 rounded-xl px-3 py-10 text-center text-xs text-slate-400">Nenhuma ação neste filtro.</p>
        )}
        {lista.map(a => {
          const ind = porId.get(a.indicador_id)!;
          const atrasada = acaoAtrasada(a, hoje);
          return (
            <div key={a.id} className="bg-white border border-slate-200 rounded-xl shadow-sm p-3.5 space-y-2" data-testid="acao-card">
              <div className="flex items-start justify-between gap-2">
                <button type="button" onClick={() => onAbrirInd(ind.id)} className="text-left min-w-0">
                  <span className="block text-xs font-bold text-slate-800 break-words">{ind.nome}</span>
                  <span className="block text-[10px] text-slate-400">{ind.area} · {rotuloTriCurto(a.ano, a.trimestre)}</span>
                </button>
                <button type="button" onClick={() => onEditar(ind.id, a.trimestre)} className="shrink-0 p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50" aria-label={`Editar o envio de ${ind.nome}`}>
                  <Edit2 className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-xs text-slate-700 break-words">{a.acao}</p>
              <p className="text-[11px] text-slate-500">
                {a.responsavel ?? 'Sem responsável'} · prazo <span className={atrasada ? 'text-red-600 font-semibold' : ''}>{fmtData(a.prazo)}</span>
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <PilulaAcao status={a.status} atrasada={atrasada} />
                <select value={a.status} onChange={e => onStatus(a, e.target.value as StatusAcao)} className={`${INPUT} py-1 text-[11px]`} aria-label={`Mudar status da ação de ${ind.nome} (celular)`}>
                  {STATUS_ACAO.map(st => <option key={st} value={st}>{st}</option>)}
                </select>
              </div>
            </div>
          );
        })}
      </div>
      <div className="hidden md:block bg-white border border-slate-200 rounded-xl shadow-sm overflow-x-auto">
        <table className="w-full min-w-[820px]" data-testid="tabela-acoes">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/60">
              <th className={TH}>Indicador</th><th className={TH}>Tri</th><th className={TH}>Ação</th><th className={TH}>Responsável</th><th className={TH}>Prazo</th><th className={TH}>Status</th><th className={TH} />
            </tr>
          </thead>
          <tbody>
            {lista.length === 0 && (
              <tr><td colSpan={7} className="px-3 py-10 text-center text-xs text-slate-400">Nenhuma ação neste filtro.</td></tr>
            )}
            {lista.map(a => {
              const ind = porId.get(a.indicador_id)!;
              const atrasada = acaoAtrasada(a, hoje);
              return (
                <tr key={a.id} className="border-b border-slate-100 hover:bg-slate-50/60" data-testid="linha-acao">
                  <td className={`${TD} font-semibold`}>
                    <button type="button" onClick={() => onAbrirInd(ind.id)} className="text-left hover:text-indigo-700">{ind.nome}</button>
                    <div className="text-[10px] font-normal text-slate-400">{ind.area}</div>
                  </td>
                  <td className={`${TD} whitespace-nowrap`}>{rotuloTriCurto(a.ano, a.trimestre)}</td>
                  <td className={`${TD} max-w-[320px] break-words`}>{a.acao}</td>
                  <td className={TD}>{a.responsavel ?? '—'}</td>
                  <td className={`${TD} whitespace-nowrap ${atrasada ? 'text-red-600 font-semibold' : ''}`}>{fmtData(a.prazo)}</td>
                  <td className={TD}>
                    <div className="flex flex-col gap-1 items-start">
                      <PilulaAcao status={a.status} atrasada={atrasada} />
                      <select value={a.status} onChange={e => onStatus(a, e.target.value as StatusAcao)} className={`${INPUT} py-1 text-[11px]`} aria-label={`Mudar status da ação de ${ind.nome}`}>
                        {STATUS_ACAO.map(s => <option key={s} value={s}>{s}</option>)}
                      </select>
                    </div>
                  </td>
                  <td className={TD}>
                    <button type="button" onClick={() => onEditar(ind.id, a.trimestre)} className="p-1.5 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50" aria-label={`Editar o envio de ${ind.nome}`}>
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Como é calculado ────────────────────────────────────────────────────────

function Metodologia() {
  const regras: [string, string][] = [
    ['Resultado do trimestre', 'Média dos meses do trimestre que têm número. Com menos de 3 meses, o card mostra “parcial”. Indicadores anuais mostram o resultado do ano.'],
    ['Dentro da meta', 'Quando o resultado atinge a meta no sentido do indicador: “quanto maior, melhor” (≥ meta) ou “quanto menor, melhor” (≤ meta). Meta mensal (ex.: combustível) usa a média das metas dos meses.'],
    ['Atenção', 'Ficou fora da meta por até 1% dela. Acima disso, “fora da meta”.'],
    ['Não conformidades', 'A meta é reduzir 5% em relação ao trimestre anterior. O 1º tri compara com o 4º tri do ano passado.'],
    ['Tendência', 'Reta de mínimos quadrados sobre os últimos 6 meses (indicadores anuais: últimos 5 anos). Precisa de pelo menos 3 resultados. Variação menor que 5% da média = estável; senão, melhorando ou piorando conforme o sentido do indicador.'],
    ['Envio do gestor', `Prazo de ${PRAZO_ENVIO_DIAS} dias depois do fim do trimestre. Conta como enviado quando há números dos 3 meses (ou “sem medição”) e a análise do gestor. Indicadores anuais contam no 4º trimestre.`],
  ];
  return (
    <Cartao titulo="Como os números são calculados" subtitulo="Nada disso fica gravado: a tela recalcula sempre que você lança ou corrige um mês." className="max-w-3xl">
      <dl className="divide-y divide-slate-100" data-testid="metodologia">
        {regras.map(([t, d]) => (
          <div key={t} className="py-2.5 grid grid-cols-1 sm:grid-cols-[170px_1fr] gap-1 sm:gap-4">
            <dt className="text-xs font-bold text-slate-700">{t}</dt>
            <dd className="text-xs text-slate-600 leading-relaxed">{d}</dd>
          </div>
        ))}
      </dl>
    </Cartao>
  );
}

export default IndicadoresScreen;
