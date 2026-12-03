'use client';

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2, X, Save,
  AlertCircle, RefreshCw, MapPin, User, CheckCircle2, Clock, XCircle,
  LayoutGrid, Calendar, ExternalLink, ChevronDown, Layers,
} from 'lucide-react';

// ── Supabase ─────────────────────────────────────────────────────────────────
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// ── Types ─────────────────────────────────────────────────────────────────────
// Evento = item exibido no calendário. Vem de duas fontes:
//  · lançado aqui (tabela plano_anual_eventos)  → origem 'manual', editável
//  · automático (view plano_anual_auto)         → origem = tela de origem, somente leitura
interface Evento {
  id: string;                  // manual: uuid · automático: "<origem>:<origem_id>"
  titulo: string;
  categoria: string;
  data_inicio: string;
  data_fim: string | null;
  unidade: string | null;
  responsavel: string | null;
  status: string;
  observacoes: string | null;  // só nos eventos lançados aqui
  origem: string;              // 'manual' ou chave da tela de origem (ver ORIGENS)
  detalhe: string | null;      // só nos eventos automáticos
}

interface LinhaAuto {
  origem: string;
  origem_id: string;
  titulo: string;
  categoria: string;
  data_inicio: string;
  data_fim: string | null;
  unidade: string | null;
  responsavel: string | null;
  status: string;
  detalhe: string | null;
}

type View = 'calendario' | 'ano';

interface PlanoAnualProps {
  /** Abre outra tela do sistema (usado pelo botão "Abrir ..." dos eventos automáticos). */
  onNavigate?: (tab: string) => void;
}

const CATEGORIAS = [
  'Auditoria', 'Recertificação', 'Calibração', 'Análise Crítica', 'Treinamento',
  'Simulado', 'Inspeção', 'Reunião', 'Revisão', 'Vencimento', 'Prazo', 'Outros',
];
const STATUS_OPTIONS = ['Planejado', 'Realizado', 'Cancelado'];
const UNIDADES = ['Macaé', 'Rio das Ostras', 'Macaé e Rio das Ostras'];

const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];
const DIAS_SEMANA = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb'];

// Classes completas (Tailwind precisa enxergar as strings inteiras)
const CAT_STYLE: Record<string, { chip: string; dot: string }> = {
  'Auditoria':       { chip: 'bg-red-500/20 text-red-200 border-red-500/40',             dot: 'bg-red-400'     },
  'Recertificação':  { chip: 'bg-violet-500/20 text-violet-200 border-violet-500/40',    dot: 'bg-violet-400'  },
  'Calibração':      { chip: 'bg-sky-500/20 text-sky-200 border-sky-500/40',             dot: 'bg-sky-400'     },
  'Análise Crítica': { chip: 'bg-amber-500/20 text-amber-200 border-amber-500/40',       dot: 'bg-amber-400'   },
  'Treinamento':     { chip: 'bg-emerald-500/20 text-emerald-200 border-emerald-500/40', dot: 'bg-emerald-400' },
  'Simulado':        { chip: 'bg-orange-500/20 text-orange-200 border-orange-500/40',    dot: 'bg-orange-400'  },
  'Inspeção':        { chip: 'bg-teal-500/20 text-teal-200 border-teal-500/40',          dot: 'bg-teal-400'    },
  'Reunião':         { chip: 'bg-indigo-500/20 text-indigo-200 border-indigo-500/40',    dot: 'bg-indigo-400'  },
  'Revisão':         { chip: 'bg-fuchsia-500/20 text-fuchsia-200 border-fuchsia-500/40', dot: 'bg-fuchsia-400' },
  'Vencimento':      { chip: 'bg-rose-500/20 text-rose-200 border-rose-500/40',          dot: 'bg-rose-400'    },
  'Prazo':           { chip: 'bg-lime-500/20 text-lime-200 border-lime-500/40',          dot: 'bg-lime-400'    },
  'Outros':          { chip: 'bg-slate-500/20 text-slate-200 border-slate-500/40',       dot: 'bg-slate-400'   },
};

// Fontes de eventos. As chaves de origem automática são as da coluna "origem" da view
// plano_anual_auto (supabase/migrations/20261130_plano_anual_auto.sql).
// tab = id da aba no menu lateral; padrao = começa visível (false = volume grande, começa oculta).
const ORIGENS: Record<string, { label: string; tab: string | null; padrao: boolean }> = {
  'manual':        { label: 'Lançados aqui',            tab: null,                    padrao: true  },
  'cipa':          { label: 'CIPA',                     tab: 'cipa',                  padrao: true  },
  'procedimentos': { label: 'Procedimentos & POPs',     tab: 'procedimentos',         padrao: true  },
  'doc-controle':  { label: 'Controle Documental',      tab: 'doc-controle',          padrao: true  },
  'obrigacoes':    { label: 'Condicionantes',           tab: 'obrigacoes-legais',     padrao: true  },
  'grl':           { label: 'Requisitos Legais (GRL)',  tab: 'requisitos-legais-grl', padrao: true  },
  'objetivos':     { label: 'Objetivos e Metas',        tab: 'objetivos-metas',       padrao: true  },
  'riscos':        { label: 'Riscos e Oportunidades',   tab: 'riscos-oportunidades',  padrao: true  },
  'mudancas':      { label: 'Gestão de Mudanças',       tab: 'gestao-mudancas',       padrao: true  },
  'auditorias':    { label: 'Auditoria · Plano',        tab: 'auditoria-plano',     padrao: true },
  'auditorias-relatorios': { label: 'Auditoria · Relatórios', tab: 'auditoria-relatorio', padrao: true },
  'incidentes':    { label: 'Incidentes',               tab: 'incidentes-registro',   padrao: true  },
  'integracao':    { label: 'Integração',               tab: 'integracao',            padrao: true  },
  'emergencia-reunioes':  { label: 'Emergência · Reuniões',  tab: 'emerg-reunioes',  padrao: true  },
  'emergencia-simulados': { label: 'Emergência · Simulados', tab: 'emerg-simulados', padrao: true  },
  'analise-risco': { label: 'Análise de Risco',         tab: 'analise-risco',         padrao: true  },
  'certificados':  { label: 'Certificados',             tab: 'certificados',          padrao: false },
  'treinamentos':  { label: 'Treinamentos',             tab: 'matriz',                padrao: false },
  'epis':          { label: 'EPI / EPC',                tab: 'epi-epc',               padrao: false },
};

function infoOrigem(origem: string) {
  return ORIGENS[origem] ?? { label: origem, tab: null, padrao: true };
}

interface FormState {
  titulo: string;
  categoria: string;
  data_inicio: string;
  data_fim: string;
  unidade: string;
  responsavel: string;
  status: string;
  observacoes: string;
}

// ── Helpers de data (sem fuso: trabalha só com 'YYYY-MM-DD') ──────────────────
const pad = (n: number) => String(n).padStart(2, '0');

function hojeLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function isoFromUTC(ms: number) {
  return new Date(ms).toISOString().slice(0, 10);
}

function utcMs(iso: string) {
  const [y, m, d] = iso.split('-').map(Number);
  return Date.UTC(y, m - 1, d);
}

function eachDay(inicio: string, fim: string | null): string[] {
  const start = utcMs(inicio);
  const end = fim ? utcMs(fim) : start;
  const out: string[] = [];
  for (let t = start, n = 0; t <= end && n < 400; t += 86400000, n++) out.push(isoFromUTC(t));
  return out;
}

function fmtDate(d: string | null) {
  if (!d) return '—';
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

function fmtShort(d: string) {
  const [, m, day] = d.split('-');
  return `${day}/${m}`;
}

function periodo(e: Evento) {
  return e.data_fim && e.data_fim !== e.data_inicio
    ? `${fmtShort(e.data_inicio)} a ${fmtShort(e.data_fim)}`
    : fmtShort(e.data_inicio);
}

function emptyForm(data: string): FormState {
  return {
    titulo: '',
    categoria: 'Auditoria',
    data_inicio: data,
    data_fim: '',
    unidade: '',
    responsavel: '',
    status: 'Planejado',
    observacoes: '',
  };
}

function cmpEvento(a: Evento, b: Evento) {
  return a.data_inicio.localeCompare(b.data_inicio) || a.titulo.localeCompare(b.titulo, 'pt-BR');
}

function msgErro(e: unknown) {
  if (e && typeof e === 'object' && 'message' in e && typeof (e as { message: unknown }).message === 'string') {
    return (e as { message: string }).message;
  }
  return 'erro desconhecido';
}

function StatusIcon({ status, size = 12 }: { status: string; size?: number }) {
  if (status === 'Realizado') return <CheckCircle2 size={size} className="text-emerald-400 shrink-0" />;
  if (status === 'Cancelado') return <XCircle size={size} className="text-slate-500 shrink-0" />;
  return <Clock size={size} className="text-slate-400 shrink-0" />;
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function PlanoAnual({ onNavigate }: PlanoAnualProps) {
  const [supabase] = useState(() => createClient(SB_URL, SB_KEY));
  const [hojeIso] = useState(hojeLocal);

  const [eventos, setEventos] = useState<Evento[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const [view, setView] = useState<View>('calendario');
  const [ano,  setAno]  = useState(() => Number(hojeIso.slice(0, 4)));
  const [mes,  setMes]  = useState(() => Number(hojeIso.slice(5, 7)) - 1);
  const [diaSel, setDiaSel] = useState<string | null>(null);
  const [ocultas, setOcultas] = useState<Set<string>>(new Set());
  const [origensOcultas, setOrigensOcultas] = useState<Set<string>>(
    () => new Set(Object.keys(ORIGENS).filter(k => !ORIGENS[k].padrao))
  );
  const [fontesAbertas, setFontesAbertas] = useState(false);
  const [detalheAuto, setDetalheAuto] = useState<Evento | null>(null);

  const [modal, setModal] = useState<{ open: boolean; editing: Evento | null }>({ open: false, editing: null });
  const [form,  setForm]  = useState<FormState>(() => emptyForm(hojeLocal()));

  // ── Load ──────────────────────────────────────────────────────────────────
  // Eventos lançados nesta tela
  async function fetchManuais(): Promise<Evento[]> {
    const { data, error: err } = await supabase
      .from('plano_anual_eventos')
      .select('id, titulo, categoria, data_inicio, data_fim, unidade, responsavel, status, observacoes');
    if (err) throw err;
    return (data ?? []).map(r => ({ ...r, origem: 'manual', detalhe: null }));
  }

  // Eventos automáticos (view somente leitura). Pagina de 1000 em 1000 para nunca truncar.
  async function fetchAuto(): Promise<Evento[]> {
    const tamanho = 1000;
    const linhas: LinhaAuto[] = [];
    for (let de = 0; ; de += tamanho) {
      const { data, error: err } = await supabase
        .from('plano_anual_auto')
        .select('origem, origem_id, titulo, categoria, data_inicio, data_fim, unidade, responsavel, status, detalhe')
        .order('data_inicio')
        .order('origem')
        .order('origem_id')
        .range(de, de + tamanho - 1);
      if (err) throw err;
      linhas.push(...((data ?? []) as LinhaAuto[]));
      if (!data || data.length < tamanho) break;
    }
    return linhas.map(l => ({
      id: `${l.origem}:${l.origem_id}`,
      titulo: l.titulo,
      categoria: l.categoria,
      data_inicio: l.data_inicio,
      data_fim: l.data_fim,
      unidade: l.unidade,
      responsavel: l.responsavel,
      status: l.status,
      observacoes: null,
      origem: l.origem,
      detalhe: l.detalhe,
    }));
  }

  async function loadAll() {
    setLoading(true);
    setError(null);
    const [manuais, auto] = await Promise.allSettled([fetchManuais(), fetchAuto()]);
    const lista: Evento[] = [];
    const falhas: string[] = [];
    if (manuais.status === 'fulfilled') lista.push(...manuais.value);
    else falhas.push(`eventos lançados aqui (${msgErro(manuais.reason)})`);
    if (auto.status === 'fulfilled') lista.push(...auto.value);
    else falhas.push(`eventos automáticos (${msgErro(auto.reason)})`);
    lista.sort(cmpEvento);
    setEventos(lista);
    if (falhas.length > 0) setError(`Não foi possível carregar: ${falhas.join(' e ')}.`);
    setLoading(false);
  }

  // Initial load — avoids react-hooks/set-state-in-effect
  useState(() => { void loadAll(); return null; });

  // ── Navegação ─────────────────────────────────────────────────────────────
  function prev() {
    if (view === 'ano') { setAno(a => a - 1); return; }
    if (mes === 0) { setMes(11); setAno(a => a - 1); } else setMes(m => m - 1);
  }

  function next() {
    if (view === 'ano') { setAno(a => a + 1); return; }
    if (mes === 11) { setMes(0); setAno(a => a + 1); } else setMes(m => m + 1);
  }

  function irParaHoje() {
    setAno(Number(hojeIso.slice(0, 4)));
    setMes(Number(hojeIso.slice(5, 7)) - 1);
    setDiaSel(hojeIso);
  }

  function abrirMes(m: number) {
    setMes(m);
    setView('calendario');
  }

  function toggleCategoria(c: string) {
    setOcultas(prev => {
      const n = new Set(prev);
      if (n.has(c)) n.delete(c); else n.add(c);
      return n;
    });
  }

  function toggleOrigem(o: string) {
    setOrigensOcultas(prev => {
      const n = new Set(prev);
      if (n.has(o)) n.delete(o); else n.add(o);
      return n;
    });
  }

  // Lançado aqui → abre para editar · automático → abre o detalhe (somente leitura)
  function openEvento(e: Evento) {
    if (e.origem === 'manual') openEdit(e);
    else setDetalheAuto(e);
  }

  // ── Modal / CRUD ──────────────────────────────────────────────────────────
  function openNew(data: string) {
    setForm(emptyForm(data));
    setModal({ open: true, editing: null });
  }

  function openEdit(e: Evento) {
    setForm({
      titulo: e.titulo,
      categoria: e.categoria,
      data_inicio: e.data_inicio,
      data_fim: e.data_fim ?? '',
      unidade: e.unidade ?? '',
      responsavel: e.responsavel ?? '',
      status: e.status,
      observacoes: e.observacoes ?? '',
    });
    setModal({ open: true, editing: e });
  }

  function closeModal() {
    if (saving) return;
    setModal({ open: false, editing: null });
  }

  async function saveEvento() {
    if (!form.titulo.trim() || !form.data_inicio) return;
    if (form.data_fim && form.data_fim < form.data_inicio) {
      setError('A data final não pode ser anterior à data inicial.');
      return;
    }
    setSaving(true);
    setError(null);
    try {
      const payload = {
        titulo: form.titulo.trim(),
        categoria: form.categoria,
        data_inicio: form.data_inicio,
        data_fim: form.data_fim || null,
        unidade: form.unidade || null,
        responsavel: form.responsavel.trim() || null,
        status: form.status,
        observacoes: form.observacoes.trim() || null,
      };
      if (modal.editing) {
        const { error: err } = await supabase.from('plano_anual_eventos').update(payload).eq('id', modal.editing.id);
        if (err) throw err;
      } else {
        const { error: err } = await supabase.from('plano_anual_eventos').insert(payload);
        if (err) throw err;
      }
      setModal({ open: false, editing: null });
      await loadAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao salvar');
    } finally {
      setSaving(false);
    }
  }

  async function deleteEvento() {
    if (!modal.editing) return;
    if (!window.confirm('Excluir este evento do plano?')) return;
    setSaving(true);
    try {
      const { error: err } = await supabase.from('plano_anual_eventos').delete().eq('id', modal.editing.id);
      if (err) throw err;
      setModal({ open: false, editing: null });
      await loadAll();
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao excluir');
    } finally {
      setSaving(false);
    }
  }

  // ── Derivados ─────────────────────────────────────────────────────────────
  // Filtros: categoria (legenda) e fonte (seletor "Fontes"). KPIs, próximos e calendário usam o mesmo recorte.
  const visiveis = eventos.filter(e => !ocultas.has(e.categoria) && !origensOcultas.has(e.origem));
  const atrasado = (e: Evento) => e.status === 'Planejado' && (e.data_fim ?? e.data_inicio) < hojeIso;

  const doAno = visiveis.filter(e => e.data_inicio.startsWith(`${ano}-`));
  const kpiTotal      = doAno.length;
  const kpiRealizados = doAno.filter(e => e.status === 'Realizado').length;
  const kpiAFazer     = doAno.filter(e => e.status === 'Planejado' && !atrasado(e)).length;
  const kpiAtrasados  = doAno.filter(atrasado).length;

  const proximos = visiveis
    .filter(e => e.status === 'Planejado' && (e.data_fim ?? e.data_inicio) >= hojeIso)
    .slice(0, 4);

  // Fontes presentes: quantidade de eventos de cada origem no ano exibido (mesmo recorte dos KPIs, sem o filtro de fonte)
  const eventosAnoSemFiltroFonte = eventos.filter(
    e => !ocultas.has(e.categoria) && e.data_inicio.startsWith(`${ano}-`)
  );
  const origensLista = [
    ...Object.keys(ORIGENS),
    ...Array.from(new Set(eventos.map(e => e.origem))).filter(o => !(o in ORIGENS)),
  ];
  const origensAtivas = origensLista.filter(o => !origensOcultas.has(o)).length;
  const origemDet = detalheAuto ? infoOrigem(detalheAuto.origem) : null;

  // Eventos por dia (para o mês exibido), expandindo períodos
  const porDia = new Map<string, Evento[]>();
  if (view === 'calendario') {
    const prefixo = `${ano}-${pad(mes + 1)}-`;
    for (const e of visiveis) {
      for (const dia of eachDay(e.data_inicio, e.data_fim)) {
        if (!dia.startsWith(prefixo)) continue;
        const arr = porDia.get(dia) ?? [];
        arr.push(e);
        porDia.set(dia, arr);
      }
    }
  }

  const primeiroDia = new Date(Date.UTC(ano, mes, 1)).getUTCDay();
  const diasNoMes   = new Date(Date.UTC(ano, mes + 1, 0)).getUTCDate();
  const celulas: (number | null)[] = [
    ...Array<null>(primeiroDia).fill(null),
    ...Array.from({ length: diasNoMes }, (_, i) => i + 1),
  ];
  while (celulas.length % 7 !== 0) celulas.push(null);

  const eventosDoDiaSel = diaSel
    ? visiveis.filter(e => eachDay(e.data_inicio, e.data_fim).includes(diaSel))
    : [];

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="border-b border-slate-800/60 bg-slate-900/50 px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <CalendarDays size={20} className="text-amber-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-100 flex items-center gap-2">
                Plano Geral Anual
                {loading && <RefreshCw size={14} className="text-slate-500 animate-spin" />}
              </h1>
              <p className="text-xs text-slate-500">Agenda do QSMS — o que você lança aqui e o que vem automático das demais telas</p>
            </div>
          </div>
          <button
            onClick={() => openNew(diaSel ?? hojeIso)}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium transition-colors"
          >
            <Plus size={15} /> Novo Evento
          </button>
        </div>

        {/* Tabs + navegação */}
        <div className="flex flex-wrap items-center justify-between gap-3 mt-4">
          <div className="flex gap-1">
            {([
              { id: 'calendario', label: 'Calendário',    icon: Calendar   },
              { id: 'ano',        label: 'Visão do Ano',  icon: LayoutGrid },
            ] as { id: View; label: string; icon: React.ElementType }[]).map(t => (
              <button
                key={t.id}
                onClick={() => setView(t.id)}
                className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                  view === t.id
                    ? 'bg-amber-600/20 text-amber-300 border border-amber-500/30'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
                }`}
              >
                <t.icon size={14} /> {t.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            <button onClick={prev} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors" title="Anterior">
              <ChevronLeft size={16} />
            </button>
            <span className="min-w-[10rem] text-center text-sm font-semibold text-slate-100">
              {view === 'ano' ? ano : `${MESES[mes]} ${ano}`}
            </span>
            <button onClick={next} className="p-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors" title="Próximo">
              <ChevronRight size={16} />
            </button>
            <button onClick={irParaHoje} className="px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-medium transition-colors">
              Hoje
            </button>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mx-6 mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle size={15} /> {error}
          <button onClick={() => setError(null)} className="ml-auto"><X size={14} /></button>
        </div>
      )}

      <div className="p-6 space-y-5">
        {/* KPIs */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
          {[
            { label: `Eventos em ${ano}`, value: kpiTotal,      color: 'text-slate-200'   },
            { label: 'Realizados',        value: kpiRealizados, color: 'text-emerald-300' },
            { label: 'A realizar',        value: kpiAFazer,     color: 'text-amber-300'   },
            { label: 'Atrasados',         value: kpiAtrasados,  color: kpiAtrasados > 0 ? 'text-red-300' : 'text-slate-400' },
          ].map(k => (
            <div key={k.label} className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 text-center">
              <p className={`text-2xl font-bold ${k.color}`}>{k.value}</p>
              <p className="text-xs text-slate-500 mt-1">{k.label}</p>
            </div>
          ))}
        </div>

        {/* Próximos eventos */}
        {proximos.length > 0 && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4">
            <p className="text-xs uppercase tracking-wide text-amber-400 font-semibold mb-2">Próximos eventos</p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {proximos.map(e => (
                <button
                  key={e.id}
                  onClick={() => openEvento(e)}
                  className="flex items-center gap-3 text-left rounded-lg px-3 py-2 hover:bg-slate-800/50 transition-colors"
                >
                  <span className={`w-2 h-2 rounded-full shrink-0 ${(CAT_STYLE[e.categoria] ?? CAT_STYLE['Outros']).dot}`} />
                  <span className="text-xs text-slate-400 shrink-0 w-24">{fmtDate(e.data_inicio)}</span>
                  <span className="text-sm text-slate-100 truncate">{e.titulo}</span>
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Legenda / filtro por categoria */}
        <div className="flex flex-wrap gap-2">
          {CATEGORIAS.map(c => {
            const oculta = ocultas.has(c);
            return (
              <button
                key={c}
                onClick={() => toggleCategoria(c)}
                className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border transition-colors ${
                  oculta
                    ? 'border-slate-800 text-slate-600 line-through'
                    : 'border-slate-700 text-slate-300 hover:bg-slate-800/60'
                }`}
                title={oculta ? 'Mostrar' : 'Ocultar'}
              >
                <span className={`w-2 h-2 rounded-full ${oculta ? 'bg-slate-700' : CAT_STYLE[c].dot}`} />
                {c}
              </button>
            );
          })}
        </div>

        {/* Fontes: o que vem automático de cada tela */}
        <div>
          <button
            onClick={() => setFontesAbertas(v => !v)}
            className="inline-flex items-center gap-2 text-xs text-slate-400 hover:text-slate-200 transition-colors"
            aria-expanded={fontesAbertas}
          >
            <Layers size={13} />
            Fontes automáticas · {origensAtivas} de {origensLista.length} ativas
            <ChevronDown size={13} className={`transition-transform ${fontesAbertas ? 'rotate-180' : ''}`} />
          </button>
          {fontesAbertas && (
            <div className="mt-2 rounded-xl border border-slate-800/60 bg-slate-900/40 p-3">
              <p className="text-xs text-slate-500 mb-2">
                Tudo que é lançado nestas telas aparece aqui sozinho. Certificados, treinamentos e EPIs começam
                ocultos por terem muitos itens; ative quando quiser ver.
              </p>
              <div className="flex flex-wrap gap-2">
                {origensLista.map(o => {
                  const oculta = origensOcultas.has(o);
                  const qtd = eventosAnoSemFiltroFonte.filter(e => e.origem === o).length;
                  return (
                    <button
                      key={o}
                      onClick={() => toggleOrigem(o)}
                      aria-pressed={!oculta}
                      className={`inline-flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full border transition-colors ${
                        oculta
                          ? 'border-slate-800 text-slate-600'
                          : 'border-amber-500/40 bg-amber-500/10 text-amber-200 hover:bg-amber-500/20'
                      }`}
                      title={oculta ? 'Mostrar no calendário' : 'Ocultar do calendário'}
                    >
                      {infoOrigem(o).label}
                      <span className={oculta ? 'text-slate-700' : 'text-amber-400/80'}>{qtd}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* ── Calendário mensal ── */}
        {view === 'calendario' && (
          <>
            <div className="rounded-xl border border-slate-800/60 overflow-hidden bg-slate-900/40">
              <div className="grid grid-cols-7 bg-slate-900/80">
                {DIAS_SEMANA.map(d => (
                  <div key={d} className="px-2 py-2 text-center text-xs font-semibold text-slate-500 uppercase tracking-wide">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {celulas.map((dia, idx) => {
                  if (dia === null) {
                    return <div key={`v${idx}`} className="min-h-[96px] border-t border-l border-slate-800/40 bg-slate-950/40" />;
                  }
                  const iso = `${ano}-${pad(mes + 1)}-${pad(dia)}`;
                  const evs = porDia.get(iso) ?? [];
                  const ehHoje = iso === hojeIso;
                  const ehSel = iso === diaSel;
                  return (
                    <div
                      key={iso}
                      onClick={() => setDiaSel(iso)}
                      className={`group min-h-[96px] p-1.5 border-t border-l border-slate-800/60 cursor-pointer transition-colors hover:bg-slate-800/30 ${
                        ehSel ? 'bg-slate-800/50 ring-1 ring-inset ring-amber-500/50' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className={`text-xs inline-flex items-center justify-center w-5 h-5 rounded-full ${
                          ehHoje ? 'bg-amber-500 text-slate-950 font-bold' : 'text-slate-400'
                        }`}>{dia}</span>
                      </div>
                      <div className="mt-1 space-y-0.5">
                        {evs.slice(0, 3).map(e => (
                          <button
                            key={e.id}
                            onClick={ev => { ev.stopPropagation(); openEvento(e); }}
                            title={`${e.titulo} — ${e.status}${e.origem !== 'manual' ? ` · ${infoOrigem(e.origem).label}` : ''}`}
                            className={`w-full text-left truncate text-[11px] leading-tight px-1.5 py-0.5 rounded border ${
                              e.origem !== 'manual' ? 'border-dashed' : ''
                            } ${
                              (CAT_STYLE[e.categoria] ?? CAT_STYLE['Outros']).chip
                            } ${e.status === 'Cancelado' ? 'opacity-50 line-through' : ''}`}
                          >
                            {e.status === 'Realizado' ? '✓ ' : atrasado(e) ? '⚠ ' : ''}{e.titulo}
                          </button>
                        ))}
                        {evs.length > 3 && (
                          <span className="block text-[10px] text-slate-500 pl-1">+{evs.length - 3} mais</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Painel do dia selecionado */}
            {diaSel && (
              <div className="rounded-xl border border-slate-800/60 bg-slate-900/60 p-4">
                <div className="flex items-center justify-between gap-3 mb-3">
                  <p className="text-sm font-semibold text-slate-200">Dia {fmtDate(diaSel)}</p>
                  <button
                    onClick={() => openNew(diaSel)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-medium transition-colors"
                  >
                    <Plus size={13} /> Novo evento neste dia
                  </button>
                </div>
                {eventosDoDiaSel.length === 0 && (
                  <p className="text-sm text-slate-600">Nenhum evento neste dia.</p>
                )}
                <div className="space-y-2">
                  {eventosDoDiaSel.map(e => (
                    <button
                      key={e.id}
                      onClick={() => openEvento(e)}
                      className="w-full text-left flex items-start gap-3 rounded-lg border border-slate-800/60 bg-slate-950/40 hover:bg-slate-800/40 p-3 transition-colors"
                    >
                      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${(CAT_STYLE[e.categoria] ?? CAT_STYLE['Outros']).dot}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-100">{e.titulo}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-500">
                          <span>{e.categoria}</span>
                          {e.origem !== 'manual' && (
                            <span className="inline-flex items-center gap-1 text-amber-400/80"><Layers size={11} />{infoOrigem(e.origem).label}</span>
                          )}
                          <span>{periodo(e)}</span>
                          {e.unidade && <span className="inline-flex items-center gap-1"><MapPin size={11} />{e.unidade}</span>}
                          {e.responsavel && <span className="inline-flex items-center gap-1"><User size={11} />{e.responsavel}</span>}
                        </div>
                      </div>
                      <span className={`inline-flex items-center gap-1 text-xs shrink-0 ${atrasado(e) ? 'text-red-300' : 'text-slate-400'}`}>
                        <StatusIcon status={e.status} size={13} />
                        {atrasado(e) ? 'Atrasado' : e.status}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}
          </>
        )}

        {/* ── Visão do ano ── */}
        {view === 'ano' && (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {MESES.map((nome, m) => {
              const prefixo = `${ano}-${pad(m + 1)}-`;
              const doMes = visiveis.filter(e => e.data_inicio.startsWith(prefixo));
              return (
                <div key={nome} className="rounded-xl border border-slate-800/60 bg-slate-900/60 p-4">
                  <button
                    onClick={() => abrirMes(m)}
                    className="flex items-center justify-between w-full mb-2 text-left"
                    title="Abrir o mês no calendário"
                  >
                    <span className="text-sm font-semibold text-slate-200">{nome}</span>
                    <span className="text-xs text-slate-500">{doMes.length} {doMes.length === 1 ? 'evento' : 'eventos'}</span>
                  </button>
                  {doMes.length === 0 && <p className="text-xs text-slate-700">Sem eventos</p>}
                  <div className="space-y-1">
                    {doMes.map(e => (
                      <button
                        key={e.id}
                        onClick={() => openEvento(e)}
                        className="w-full flex items-center gap-2 text-left rounded-md px-1.5 py-1 hover:bg-slate-800/50 transition-colors"
                      >
                        <span className={`w-2 h-2 rounded-full shrink-0 ${(CAT_STYLE[e.categoria] ?? CAT_STYLE['Outros']).dot}`} />
                        <span className="text-xs text-slate-500 shrink-0 w-[4.5rem]">{periodo(e)}</span>
                        <span className={`text-xs truncate flex-1 ${e.status === 'Cancelado' ? 'text-slate-600 line-through' : 'text-slate-200'}`}>{e.titulo}</span>
                        {atrasado(e)
                          ? <AlertCircle size={12} className="text-red-400 shrink-0" />
                          : <StatusIcon status={e.status} />}
                      </button>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* ── Detalhe de evento automático (somente leitura) ── */}
      {detalheAuto && origemDet && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div role="dialog" aria-label="Evento automático" className="bg-slate-900 border border-slate-700/60 rounded-2xl w-full max-w-lg shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/60">
              <div className="flex items-center gap-2">
                <Layers size={18} className="text-amber-400" />
                <h2 className="text-base font-semibold text-slate-100">Evento automático</h2>
              </div>
              <button onClick={() => setDetalheAuto(null)} className="text-slate-400 hover:text-slate-200" aria-label="Fechar">
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1">
              <p className="text-base font-semibold text-slate-100">{detalheAuto.titulo}</p>

              <div className="flex flex-wrap items-center gap-2">
                <span className={`text-xs px-2 py-0.5 rounded border ${(CAT_STYLE[detalheAuto.categoria] ?? CAT_STYLE['Outros']).chip}`}>
                  {detalheAuto.categoria}
                </span>
                <span className={`inline-flex items-center gap-1 text-xs ${atrasado(detalheAuto) ? 'text-red-300' : 'text-slate-400'}`}>
                  <StatusIcon status={detalheAuto.status} size={13} />
                  {atrasado(detalheAuto) ? 'Atrasado' : detalheAuto.status}
                </span>
              </div>

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm">
                <div>
                  <dt className="text-xs text-slate-500">Data</dt>
                  <dd className="text-slate-200">
                    {fmtDate(detalheAuto.data_inicio)}
                    {detalheAuto.data_fim && detalheAuto.data_fim !== detalheAuto.data_inicio && ` a ${fmtDate(detalheAuto.data_fim)}`}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs text-slate-500">Origem</dt>
                  <dd className="text-slate-200">{origemDet.label}</dd>
                </div>
                {detalheAuto.unidade && (
                  <div>
                    <dt className="text-xs text-slate-500">Unidade</dt>
                    <dd className="text-slate-200">{detalheAuto.unidade}</dd>
                  </div>
                )}
                {detalheAuto.responsavel && (
                  <div>
                    <dt className="text-xs text-slate-500">Responsável</dt>
                    <dd className="text-slate-200">{detalheAuto.responsavel}</dd>
                  </div>
                )}
                {detalheAuto.detalhe && (
                  <div className="sm:col-span-2">
                    <dt className="text-xs text-slate-500">Detalhes</dt>
                    <dd className="text-slate-200 break-words">{detalheAuto.detalhe}</dd>
                  </div>
                )}
              </dl>

              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-xs text-amber-200/90">
                Vem automaticamente de <strong>{origemDet.label}</strong>. Para alterar, edite lá: o calendário se atualiza sozinho.
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 px-6 py-4 border-t border-slate-800/60">
              <button
                onClick={() => setDetalheAuto(null)}
                className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
              >
                Fechar
              </button>
              {origemDet.tab && onNavigate && (
                <button
                  onClick={() => { const tab = origemDet.tab!; setDetalheAuto(null); onNavigate(tab); }}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-amber-700 hover:bg-amber-600 text-white transition-colors"
                >
                  <ExternalLink size={14} /> Abrir {origemDet.label}
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* ── Modal: Evento ── */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-slate-900 border border-slate-700/60 rounded-2xl w-full max-w-xl shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/60">
              <div className="flex items-center gap-2">
                <CalendarDays size={18} className="text-amber-400" />
                <h2 className="text-base font-semibold text-slate-100">
                  {modal.editing ? 'Editar Evento' : 'Novo Evento'}
                </h2>
              </div>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-200">
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1">
              <div>
                <label className="block text-xs text-slate-400 mb-1">Título <span className="text-red-400">*</span></label>
                <input
                  type="text"
                  value={form.titulo}
                  onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))}
                  placeholder="Ex: Auditoria de recertificação ISO 9001/14001/45001"
                  className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Categoria</label>
                  <select
                    value={form.categoria}
                    onChange={e => setForm(f => ({ ...f, categoria: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  >
                    {CATEGORIAS.map(c => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Status</label>
                  <select
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  >
                    {STATUS_OPTIONS.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Data inicial <span className="text-red-400">*</span></label>
                  <input
                    type="date"
                    value={form.data_inicio}
                    onChange={e => setForm(f => ({ ...f, data_inicio: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Data final (se durar mais de um dia)</label>
                  <input
                    type="date"
                    value={form.data_fim}
                    min={form.data_inicio}
                    onChange={e => setForm(f => ({ ...f, data_fim: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Unidade</label>
                  <select
                    value={form.unidade}
                    onChange={e => setForm(f => ({ ...f, unidade: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  >
                    <option value="">Não especificada</option>
                    {UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div>
                  <label className="block text-xs text-slate-400 mb-1">Responsável</label>
                  <input
                    type="text"
                    value={form.responsavel}
                    onChange={e => setForm(f => ({ ...f, responsavel: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs text-slate-400 mb-1">Observações</label>
                <textarea
                  rows={3}
                  value={form.observacoes}
                  onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600 resize-none"
                />
              </div>
            </div>

            <div className="flex items-center justify-between gap-2 px-6 py-4 border-t border-slate-800/60">
              {modal.editing ? (
                <button
                  onClick={() => void deleteEvento()}
                  disabled={saving}
                  className="flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm text-red-400 hover:bg-red-500/10 transition-colors disabled:opacity-40"
                >
                  <Trash2 size={14} /> Excluir
                </button>
              ) : <span />}
              <div className="flex gap-2">
                <button
                  onClick={closeModal}
                  disabled={saving}
                  className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors disabled:opacity-40"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => void saveEvento()}
                  disabled={saving || !form.titulo.trim() || !form.data_inicio}
                  className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-amber-700 hover:bg-amber-600 disabled:opacity-40 text-white transition-colors"
                >
                  <Save size={14} /> {modal.editing ? 'Salvar Alterações' : 'Criar Evento'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
