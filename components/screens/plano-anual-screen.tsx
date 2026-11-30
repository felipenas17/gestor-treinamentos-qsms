'use client';

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  CalendarDays, ChevronLeft, ChevronRight, Plus, Trash2, X, Save,
  AlertCircle, RefreshCw, MapPin, User, CheckCircle2, Clock, XCircle,
  LayoutGrid, Calendar,
} from 'lucide-react';

// ── Supabase ─────────────────────────────────────────────────────────────────
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

// ── Types ─────────────────────────────────────────────────────────────────────
interface Evento {
  id: string;
  titulo: string;
  categoria: string;
  data_inicio: string;
  data_fim: string | null;
  unidade: string | null;
  responsavel: string | null;
  status: string;
  observacoes: string | null;
  created_at: string;
  updated_at: string;
}

type View = 'calendario' | 'ano';

const CATEGORIAS = [
  'Auditoria', 'Recertificação', 'Calibração', 'Análise Crítica', 'Treinamento',
  'Simulado', 'Inspeção', 'Reunião', 'Outros',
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
  'Outros':          { chip: 'bg-slate-500/20 text-slate-200 border-slate-500/40',       dot: 'bg-slate-400'   },
};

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

function StatusIcon({ status, size = 12 }: { status: string; size?: number }) {
  if (status === 'Realizado') return <CheckCircle2 size={size} className="text-emerald-400 shrink-0" />;
  if (status === 'Cancelado') return <XCircle size={size} className="text-slate-500 shrink-0" />;
  return <Clock size={size} className="text-slate-400 shrink-0" />;
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function PlanoAnual() {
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

  const [modal, setModal] = useState<{ open: boolean; editing: Evento | null }>({ open: false, editing: null });
  const [form,  setForm]  = useState<FormState>(() => emptyForm(hojeLocal()));

  // ── Load ──────────────────────────────────────────────────────────────────
  async function loadAll() {
    setLoading(true);
    setError(null);
    try {
      const { data, error: err } = await supabase
        .from('plano_anual_eventos')
        .select('*')
        .order('data_inicio')
        .order('titulo');
      if (err) throw err;
      setEventos(data ?? []);
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Erro ao carregar eventos');
    } finally {
      setLoading(false);
    }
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
  const visiveis = eventos.filter(e => !ocultas.has(e.categoria));
  const atrasado = (e: Evento) => e.status === 'Planejado' && (e.data_fim ?? e.data_inicio) < hojeIso;

  const doAno = eventos.filter(e => e.data_inicio.startsWith(`${ano}-`));
  const kpiTotal      = doAno.length;
  const kpiRealizados = doAno.filter(e => e.status === 'Realizado').length;
  const kpiAFazer     = doAno.filter(e => e.status === 'Planejado' && !atrasado(e)).length;
  const kpiAtrasados  = doAno.filter(atrasado).length;

  const proximos = eventos
    .filter(e => e.status === 'Planejado' && (e.data_fim ?? e.data_inicio) >= hojeIso)
    .slice(0, 4);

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
              <p className="text-xs text-slate-500">Agenda do QSMS — auditorias, recertificações, calibrações e demais eventos</p>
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
                  onClick={() => openEdit(e)}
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
                            onClick={ev => { ev.stopPropagation(); openEdit(e); }}
                            title={`${e.titulo} — ${e.status}`}
                            className={`w-full text-left truncate text-[11px] leading-tight px-1.5 py-0.5 rounded border ${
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
                      onClick={() => openEdit(e)}
                      className="w-full text-left flex items-start gap-3 rounded-lg border border-slate-800/60 bg-slate-950/40 hover:bg-slate-800/40 p-3 transition-colors"
                    >
                      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${(CAT_STYLE[e.categoria] ?? CAT_STYLE['Outros']).dot}`} />
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-100">{e.titulo}</p>
                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1 text-xs text-slate-500">
                          <span>{e.categoria}</span>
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
                        onClick={() => openEdit(e)}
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
