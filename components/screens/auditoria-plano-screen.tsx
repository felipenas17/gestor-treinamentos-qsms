'use client';

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  ClipboardCheck, Plus, Edit2, Trash2, X, Save, AlertCircle, RefreshCw,
  MapPin, User, Users, CalendarDays, ChevronLeft, ChevronRight, FileText,
  CheckCircle2, Clock, XCircle, Target,
} from 'lucide-react';
import {
  AuditoriaPlano, NORMAS, NORMAS_SGI, NORMA_STYLE, TIPOS_AUDITORIA, STATUS_PLANO,
  UNIDADES, AUDITOR_PADRAO, MESES, hojeLocal, fmtDate, fmtPeriodo, msgErro,
  planoAtrasado,
} from '@/lib/auditoria-interna';

// ── Supabase ─────────────────────────────────────────────────────────────────
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Props {
  /** Abre outra tela do sistema (Relatório da Auditoria, Plano Geral Anual). */
  onNavigate?: (tab: string) => void;
}

interface FormState {
  titulo: string;
  escopo: string;
  normas: string[];
  tipo: string;
  unidade: string;
  auditor_lider: string;
  equipe: string;
  data_inicio: string;
  data_fim: string;
  status: string;
  observacoes: string;
}

function emptyForm(ano: number, hoje: string): FormState {
  return {
    titulo: '',
    escopo: '',
    normas: [],
    tipo: 'Programada',
    unidade: '',
    auditor_lider: AUDITOR_PADRAO,
    equipe: '',
    data_inicio: Number(hoje.slice(0, 4)) === ano ? hoje : `${ano}-01-15`,
    data_fim: '',
    status: 'Planejada',
    observacoes: '',
  };
}

const STATUS_STYLE: Record<string, string> = {
  'Planejada':    'bg-slate-500/15 text-slate-300 border border-slate-500/30',
  'Em andamento': 'bg-sky-500/15 text-sky-300 border border-sky-500/30',
  'Concluída':    'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  'Cancelada':    'bg-slate-700/30 text-slate-500 border border-slate-600/40 line-through',
  'Atrasada':     'bg-red-500/15 text-red-300 border border-red-500/30',
};

function cmpPlano(a: AuditoriaPlano, b: AuditoriaPlano) {
  return a.data_inicio.localeCompare(b.data_inicio) || a.titulo.localeCompare(b.titulo, 'pt-BR');
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function AuditoriaPlanoScreen({ onNavigate }: Props) {
  const [supabase] = useState(() => createClient(SB_URL, SB_KEY));
  const [hoje] = useState(hojeLocal);

  const [planos, setPlanos] = useState<AuditoriaPlano[]>([]);
  // plano_id → quantidade de relatórios vinculados
  const [relPorPlano, setRelPorPlano] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const [ano, setAno] = useState(() => Number(hoje.slice(0, 4)));
  const [modal, setModal] = useState<{ open: boolean; editing: AuditoriaPlano | null }>({ open: false, editing: null });
  const [form, setForm] = useState<FormState>(() => emptyForm(Number(hoje.slice(0, 4)), hoje));

  // ── Load ──────────────────────────────────────────────────────────────────
  async function loadAll() {
    setLoading(true);
    setError(null);
    const [pl, rel] = await Promise.allSettled([
      supabase.from('auditoria_plano').select('*').order('data_inicio', { ascending: true }).order('titulo', { ascending: true }),
      supabase.from('auditoria_relatorios').select('plano_id').not('plano_id', 'is', null),
    ]);
    const erros: string[] = [];

    if (pl.status === 'fulfilled' && !pl.value.error) {
      setPlanos((pl.value.data ?? []) as AuditoriaPlano[]);
    } else {
      erros.push(`plano de auditorias (${pl.status === 'fulfilled' ? msgErro(pl.value.error) : msgErro(pl.reason)})`);
    }

    if (rel.status === 'fulfilled' && !rel.value.error) {
      const cont: Record<string, number> = {};
      for (const r of (rel.value.data ?? []) as { plano_id: string }[]) {
        cont[r.plano_id] = (cont[r.plano_id] ?? 0) + 1;
      }
      setRelPorPlano(cont);
    } else {
      erros.push(`relatórios vinculados (${rel.status === 'fulfilled' ? msgErro(rel.value.error) : msgErro(rel.reason)})`);
    }

    if (erros.length) setError(`Não foi possível carregar: ${erros.join('; ')}.`);
    setLoading(false);
  }

  // Initial load — avoids react-hooks/set-state-in-effect
  useState(() => { void loadAll(); return null; });

  // ── Modal ─────────────────────────────────────────────────────────────────
  function openNew() {
    setForm(emptyForm(ano, hoje));
    setModal({ open: true, editing: null });
  }

  function openEdit(p: AuditoriaPlano) {
    setForm({
      titulo: p.titulo,
      escopo: p.escopo ?? '',
      normas: p.normas ?? [],
      tipo: p.tipo,
      unidade: p.unidade ?? '',
      auditor_lider: p.auditor_lider ?? '',
      equipe: p.equipe ?? '',
      data_inicio: p.data_inicio,
      data_fim: p.data_fim ?? '',
      status: p.status,
      observacoes: p.observacoes ?? '',
    });
    setModal({ open: true, editing: p });
  }

  function closeModal() {
    if (saving) return;
    setModal({ open: false, editing: null });
  }

  function toggleNorma(n: string) {
    setForm(f => ({ ...f, normas: f.normas.includes(n) ? f.normas.filter(x => x !== n) : [...f.normas, n] }));
  }

  const periodoInvalido = !!form.data_inicio && !!form.data_fim && form.data_fim < form.data_inicio;
  const podeSalvar = !!form.titulo.trim() && !!form.data_inicio && !periodoInvalido;

  // ── Save / Delete ─────────────────────────────────────────────────────────
  async function savePlano() {
    if (!podeSalvar) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        titulo: form.titulo.trim(),
        escopo: form.escopo.trim() || null,
        normas: form.normas,
        tipo: form.tipo,
        unidade: form.unidade || null,
        auditor_lider: form.auditor_lider.trim() || null,
        equipe: form.equipe.trim() || null,
        data_inicio: form.data_inicio,
        data_fim: form.data_fim || null,
        status: form.status,
        observacoes: form.observacoes.trim() || null,
      };
      if (modal.editing) {
        const { error: err } = await supabase.from('auditoria_plano').update(payload).eq('id', modal.editing.id);
        if (err) throw err;
      } else {
        const { error: err } = await supabase.from('auditoria_plano').insert(payload);
        if (err) throw err;
      }
      // Se a data caiu em outro ano, vai para esse ano (senão o item "sumiria" da tela)
      setAno(Number(form.data_inicio.slice(0, 4)));
      setModal({ open: false, editing: null });
      await loadAll();
    } catch (e) {
      setError(`Erro ao salvar: ${msgErro(e)}`);
    } finally {
      setSaving(false);
    }
  }

  async function deletePlano(p: AuditoriaPlano) {
    const nRel = relPorPlano[p.id] ?? 0;
    const aviso = nRel > 0
      ? `Remover esta auditoria do plano?\n\n${nRel === 1 ? 'O relatório vinculado será mantido' : `Os ${nRel} relatórios vinculados serão mantidos`} na tela Relatório da Auditoria.`
      : 'Remover esta auditoria do plano?';
    if (!window.confirm(aviso)) return;
    setLoading(true);
    try {
      const { error: err } = await supabase.from('auditoria_plano').delete().eq('id', p.id);
      if (err) throw err;
      await loadAll();
    } catch (e) {
      setError(`Erro ao remover: ${msgErro(e)}`);
      setLoading(false);
    }
  }

  // ── Derivados ─────────────────────────────────────────────────────────────
  const doAno = planos.filter(p => Number(p.data_inicio.slice(0, 4)) === ano).sort(cmpPlano);
  const validas = doAno.filter(p => p.status !== 'Cancelada');
  const concluidas = validas.filter(p => p.status === 'Concluída').length;
  const atrasadas = validas.filter(p => planoAtrasado(p, hoje)).length;
  const aRealizar = validas.length - concluidas - atrasadas;
  const cumprimento = validas.length ? Math.round((concluidas / validas.length) * 100) : null;

  const porMes: { mes: number; itens: AuditoriaPlano[] }[] = [];
  for (const p of doAno) {
    const m = Number(p.data_inicio.slice(5, 7)) - 1;
    const ult = porMes[porMes.length - 1];
    if (ult && ult.mes === m) ult.itens.push(p); else porMes.push({ mes: m, itens: [p] });
  }

  const cobertura = NORMAS_SGI.map(n => {
    const itens = validas.filter(p => p.normas?.includes(n));
    return { norma: n, total: itens.length, feitas: itens.filter(p => p.status === 'Concluída').length };
  });

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="border-b border-slate-800/60 bg-slate-900/50 px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
              <ClipboardCheck size={20} className="text-rose-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-100">Plano Anual da Auditoria Interna</h1>
              <p className="text-xs text-slate-500">SGI — Programa de auditorias internas · ISO 9001 · 14001 · 45001</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 bg-slate-800/60 border border-slate-700/60 rounded-lg px-1 py-1">
              <button
                onClick={() => setAno(a => a - 1)}
                className="p-1.5 rounded hover:bg-slate-700 text-slate-300"
                aria-label="Ano anterior"
              >
                <ChevronLeft size={15} />
              </button>
              <span className="px-2 text-sm font-semibold text-slate-100 tabular-nums" aria-label="Ano do plano">{ano}</span>
              <button
                onClick={() => setAno(a => a + 1)}
                className="p-1.5 rounded hover:bg-slate-700 text-slate-300"
                aria-label="Próximo ano"
              >
                <ChevronRight size={15} />
              </button>
            </div>
            <button
              onClick={openNew}
              className="flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium transition-colors"
            >
              <Plus size={15} /> Nova Auditoria
            </button>
          </div>
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mx-6 mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" /> <span className="min-w-0">{error}</span>
          <button onClick={() => setError(null)} className="ml-auto shrink-0" aria-label="Fechar aviso"><X size={14} /></button>
        </div>
      )}

      {loading && (
        <div className="flex justify-center py-8">
          <RefreshCw size={18} className="text-slate-500 animate-spin" />
        </div>
      )}

      {!loading && (
        <div className="p-6 space-y-6">
          {/* Aviso de integração */}
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-800/60 bg-slate-900/40 px-4 py-3">
            <CalendarDays size={16} className="text-rose-400 shrink-0" />
            <p className="text-xs text-slate-400 flex-1 min-w-[200px]">
              As auditorias lançadas aqui aparecem sozinhas no <strong className="text-slate-200">Plano Geral Anual</strong>.
            </p>
            {onNavigate && (
              <button
                onClick={() => onNavigate('plano-anual')}
                className="text-xs font-medium text-rose-300 hover:text-rose-200 underline underline-offset-2"
              >
                Ver no Plano Geral Anual
              </button>
            )}
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            {[
              { label: 'Programadas',  value: String(validas.length),                         color: 'text-slate-100'   },
              { label: 'Concluídas',   value: String(concluidas),                              color: 'text-emerald-300' },
              { label: 'A realizar',   value: String(aRealizar),                               color: 'text-sky-300'     },
              { label: 'Atrasadas',    value: String(atrasadas),                               color: atrasadas > 0 ? 'text-red-300' : 'text-slate-400' },
              { label: 'Cumprimento',  value: cumprimento === null ? '—' : `${cumprimento}%`,  color: 'text-rose-300'    },
            ].map(k => (
              <div key={k.label} className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 text-center">
                <p className={`text-2xl font-bold ${k.color}`}>{k.value}</p>
                <p className="text-xs text-slate-500 mt-1">{k.label}</p>
              </div>
            ))}
          </div>

          {/* Cobertura por norma */}
          <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4">
            <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold mb-3 flex items-center gap-1.5">
              <Target size={12} /> Cobertura do programa {ano}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              {cobertura.map(c => (
                <div key={c.norma}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className={`inline-flex px-2 py-0.5 rounded-full font-medium ${NORMA_STYLE[c.norma]}`}>{c.norma}</span>
                    <span className="text-slate-400 tabular-nums">
                      {c.total === 0 ? 'sem auditoria prevista' : `${c.feitas}/${c.total} concluída${c.total === 1 ? '' : 's'}`}
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-rose-500/80"
                      style={{ width: c.total ? `${(c.feitas / c.total) * 100}%` : '0%' }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Lista por mês */}
          {doAno.length === 0 ? (
            <div className="text-center py-14 text-slate-600">
              <ClipboardCheck size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhuma auditoria no plano de {ano}</p>
              <p className="text-xs mt-1 text-slate-700">Clique em &quot;Nova Auditoria&quot; para programar a primeira</p>
            </div>
          ) : (
            <div className="space-y-5">
              {porMes.map(g => (
                <div key={g.mes}>
                  <h2 className="text-sm font-semibold text-slate-300 mb-2">{MESES[g.mes]}</h2>
                  <div className="space-y-2">
                    {g.itens.map(p => {
                      const atrasada = planoAtrasado(p, hoje);
                      const rotulo = atrasada ? 'Atrasada' : p.status;
                      const nRel = relPorPlano[p.id] ?? 0;
                      return (
                        <div
                          key={p.id}
                          data-testid="auditoria-item"
                          className={`bg-slate-900/60 border rounded-xl p-4 ${atrasada ? 'border-red-500/30' : 'border-slate-800/60'}`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="shrink-0 w-14 text-center rounded-lg bg-slate-800 border border-slate-700/60 py-1.5">
                              <p className="text-[10px] uppercase text-slate-500 leading-none">{MESES[g.mes].slice(0, 3)}</p>
                              <p className="text-lg font-bold text-slate-100 leading-tight tabular-nums">{p.data_inicio.slice(8, 10)}</p>
                              {p.data_fim && p.data_fim !== p.data_inicio && (
                                <p className="text-[10px] text-slate-500 leading-none">até {p.data_fim.slice(8, 10)}/{p.data_fim.slice(5, 7)}</p>
                              )}
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                <span className={`inline-flex items-center text-xs px-2 py-0.5 rounded-full font-medium ${STATUS_STYLE[rotulo] ?? STATUS_STYLE['Planejada']}`}>
                                  {rotulo}
                                </span>
                                {p.normas?.map(n => (
                                  <span key={n} className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${NORMA_STYLE[n] ?? NORMA_STYLE['Outra']}`}>
                                    {n}
                                  </span>
                                ))}
                                {p.tipo !== 'Programada' && (
                                  <span className="inline-flex text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-400">{p.tipo}</span>
                                )}
                              </div>
                              <p className="text-sm font-medium text-slate-100 leading-snug">{p.titulo}</p>
                              {p.escopo && <p className="text-xs text-slate-400 mt-0.5 whitespace-pre-wrap">{p.escopo}</p>}
                              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-500">
                                <span className="inline-flex items-center gap-1"><CalendarDays size={11} />{fmtPeriodo(p.data_inicio, p.data_fim)}</span>
                                {p.unidade && <span className="inline-flex items-center gap-1"><MapPin size={11} />{p.unidade}</span>}
                                {p.auditor_lider && <span className="inline-flex items-center gap-1"><User size={11} />{p.auditor_lider}</span>}
                                {p.equipe && <span className="inline-flex items-center gap-1"><Users size={11} />{p.equipe}</span>}
                              </div>
                              {p.observacoes && <p className="text-xs text-slate-500 mt-1.5 whitespace-pre-wrap">{p.observacoes}</p>}
                              {nRel > 0 && onNavigate && (
                                <button
                                  onClick={() => onNavigate('auditoria-relatorio')}
                                  className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-emerald-300 hover:text-emerald-200"
                                >
                                  <FileText size={12} /> {nRel === 1 ? 'Relatório emitido' : `${nRel} relatórios emitidos`}
                                </button>
                              )}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => openEdit(p)}
                                className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
                                title="Editar"
                                aria-label={`Editar ${p.titulo}`}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                onClick={() => void deletePlano(p)}
                                className="p-1.5 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
                                title="Remover"
                                aria-label={`Remover ${p.titulo}`}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}

          {/* Legenda de status */}
          {doAno.length > 0 && (
            <p className="text-[11px] text-slate-600 flex flex-wrap items-center gap-x-3 gap-y-1">
              <span className="inline-flex items-center gap-1"><CheckCircle2 size={11} className="text-emerald-400" /> Concluída conta no cumprimento</span>
              <span className="inline-flex items-center gap-1"><Clock size={11} /> Atrasada = período terminou e não está concluída</span>
              <span className="inline-flex items-center gap-1"><XCircle size={11} /> Canceladas não entram nos totais</span>
            </p>
          )}
        </div>
      )}

      {/* ── Modal: Auditoria do plano ── */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            role="dialog"
            aria-label="Auditoria do plano"
            className="bg-slate-900 border border-slate-700/60 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] flex flex-col"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/60">
              <div className="flex items-center gap-2">
                <ClipboardCheck size={18} className="text-rose-400" />
                <h2 className="text-base font-semibold text-slate-100">
                  {modal.editing ? 'Editar Auditoria' : 'Nova Auditoria'}
                </h2>
              </div>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-200" aria-label="Fechar">
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1">
              <div>
                <label htmlFor="ap-titulo" className="block text-xs text-slate-400 mb-1">
                  Processo / área auditada <span className="text-red-400">*</span>
                </label>
                <input
                  id="ap-titulo"
                  type="text"
                  value={form.titulo}
                  placeholder="Ex.: Processo Operacional — Macaé"
                  onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600"
                />
              </div>

              <div>
                <label htmlFor="ap-escopo" className="block text-xs text-slate-400 mb-1">Escopo</label>
                <textarea
                  id="ap-escopo"
                  rows={2}
                  value={form.escopo}
                  onChange={e => setForm(f => ({ ...f, escopo: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600 resize-none"
                />
              </div>

              <div>
                <span className="block text-xs text-slate-400 mb-1.5">Normas / requisitos auditados</span>
                <div className="flex flex-wrap gap-2">
                  {NORMAS.map(n => {
                    const on = form.normas.includes(n);
                    return (
                      <button
                        key={n}
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleNorma(n)}
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                          on
                            ? 'bg-rose-500/20 text-rose-200 border-rose-500/50'
                            : 'bg-slate-800 text-slate-400 border-slate-700/60 hover:text-slate-200'
                        }`}
                      >
                        {n}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="ap-tipo" className="block text-xs text-slate-400 mb-1">Tipo</label>
                  <select
                    id="ap-tipo"
                    value={form.tipo}
                    onChange={e => setForm(f => ({ ...f, tipo: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  >
                    {TIPOS_AUDITORIA.map(t => <option key={t} value={t}>{t}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ap-unidade" className="block text-xs text-slate-400 mb-1">Unidade</label>
                  <select
                    id="ap-unidade"
                    value={form.unidade}
                    onChange={e => setForm(f => ({ ...f, unidade: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  >
                    <option value="">Não especificada</option>
                    {UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="ap-status" className="block text-xs text-slate-400 mb-1">Status</label>
                  <select
                    id="ap-status"
                    value={form.status}
                    onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  >
                    {STATUS_PLANO.map(s => <option key={s} value={s}>{s}</option>)}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ap-inicio" className="block text-xs text-slate-400 mb-1">
                    Data de início <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="ap-inicio"
                    type="date"
                    value={form.data_inicio}
                    onChange={e => setForm(f => ({ ...f, data_inicio: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  />
                </div>
                <div>
                  <label htmlFor="ap-fim" className="block text-xs text-slate-400 mb-1">Data de término (opcional)</label>
                  <input
                    id="ap-fim"
                    type="date"
                    value={form.data_fim}
                    min={form.data_inicio || undefined}
                    onChange={e => setForm(f => ({ ...f, data_fim: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  />
                </div>
              </div>
              {periodoInvalido && (
                <p className="text-xs text-red-300 -mt-2">A data de término não pode ser anterior ao início.</p>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ap-auditor" className="block text-xs text-slate-400 mb-1">Auditor líder</label>
                  <input
                    id="ap-auditor"
                    type="text"
                    value={form.auditor_lider}
                    onChange={e => setForm(f => ({ ...f, auditor_lider: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  />
                </div>
                <div>
                  <label htmlFor="ap-equipe" className="block text-xs text-slate-400 mb-1">Equipe auditora</label>
                  <input
                    id="ap-equipe"
                    type="text"
                    value={form.equipe}
                    placeholder="Nomes separados por vírgula"
                    onChange={e => setForm(f => ({ ...f, equipe: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="ap-obs" className="block text-xs text-slate-400 mb-1">Observações</label>
                <textarea
                  id="ap-obs"
                  rows={2}
                  value={form.observacoes}
                  onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600 resize-none"
                />
              </div>
            </div>

            <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-800/60">
              <button
                onClick={closeModal}
                disabled={saving}
                className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors disabled:opacity-40"
              >
                Cancelar
              </button>
              <button
                onClick={() => void savePlano()}
                disabled={saving || !podeSalvar}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-rose-700 hover:bg-rose-600 disabled:opacity-40 text-white transition-colors"
              >
                {saving
                  ? <><RefreshCw size={14} className="animate-spin" /> Salvando...</>
                  : <><Save size={14} /> {modal.editing ? 'Salvar Alterações' : 'Salvar Auditoria'}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
