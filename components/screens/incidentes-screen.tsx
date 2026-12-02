'use client';

import { useState, type ReactNode } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Siren, Plus, Edit2, Trash2, X, Save, AlertCircle, RefreshCw, Search, Paperclip, Megaphone,
  ChevronDown, ChevronUp, Link2,
} from 'lucide-react';
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, Legend,
} from 'recharts';
import {
  Incidente, AlertaSms, SITES, SITE_NOME, ORIGENS, TIPOS, TURNOS, LATERALIDADES, STATUS_INCIDENTE, STATUS_EFICACIA,
  AGENTES_SUGERIDOS, PARTES_SUGERIDAS, SETORES_SUGERIDOS, TIPO_STYLE, TIPO_COR, SITUACAO_LABEL, SITUACAO_STYLE,
  BUCKET_ANEXOS, NUMERO_RE, hojeLocal, fmtDate, fmtHora, msgErro, anoDe, mesDe, proximoNumero, pastaIncidente,
  diasSemAcidentes, resumir, situacao, comAfastamento,
} from '@/lib/incidentes';
import SmsAnexosPanel from '@/components/screens/sms-anexos-panel';
import AlertaSmsModal from '@/components/screens/alerta-sms-modal';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Props {
  /** Abre outra tela do sistema (Alertas de SMS). */
  onNavigate?: (tab: string) => void;
  onToast?: (msg: string, type?: 'success' | 'error') => void;
}

const MESES_CURTOS = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const CAMPO = 'w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600';
const FILTRO = 'bg-slate-900 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200';

// ── Formulário ───────────────────────────────────────────────────────────────
interface FormState {
  numero: string;
  data_ocorrencia: string;
  hora_ocorrencia: string;
  descricao: string;
  origem: string;
  tipo: string;
  agente_lesao: string;
  parte_afetada: string;
  lateralidade: string;
  dias_afastamento: string;
  colaborador_nome: string;
  empregador: string;
  site: string;
  setor: string;
  local_acidente: string;
  sexo: string;
  turno: string;
  cat_emitida: boolean;
  cat_data_registro: string;
  cat_numero: string;
  acao_corretiva: string;
  responsavel_acao: string;
  prazo_acao: string;
  data_eficacia: string;
  status_eficacia: string;
  status: string;
  ciia_data: string;
  ciia_horario: string;
  ciia_participantes: string;
  ciia_resumo: string;
  observacoes: string;
}

function emptyForm(hoje: string, numeros: string[]): FormState {
  return {
    numero: proximoNumero(numeros, anoDe(hoje)),
    data_ocorrencia: hoje, hora_ocorrencia: '', descricao: '', origem: 'Próprio', tipo: 'Pessoal',
    agente_lesao: '', parte_afetada: '', lateralidade: '', dias_afastamento: '0', colaborador_nome: '', empregador: '',
    site: 'Macaé', setor: '', local_acidente: '', sexo: '', turno: '',
    cat_emitida: false, cat_data_registro: '', cat_numero: '',
    acao_corretiva: '', responsavel_acao: '', prazo_acao: '', data_eficacia: '', status_eficacia: 'Pendente', status: 'Em tratamento',
    ciia_data: '', ciia_horario: '', ciia_participantes: '', ciia_resumo: '', observacoes: '',
  };
}

function formDe(i: Incidente): FormState {
  return {
    numero: i.numero, data_ocorrencia: i.data_ocorrencia, hora_ocorrencia: fmtHora(i.hora_ocorrencia) ?? '', descricao: i.descricao,
    origem: i.origem, tipo: i.tipo, agente_lesao: i.agente_lesao ?? '', parte_afetada: i.parte_afetada ?? '',
    lateralidade: i.lateralidade ?? '', dias_afastamento: String(i.dias_afastamento), colaborador_nome: i.colaborador_nome ?? '',
    empregador: i.empregador ?? '', site: i.site, setor: i.setor ?? '', local_acidente: i.local_acidente ?? '',
    sexo: i.sexo ?? '', turno: i.turno ?? '', cat_emitida: i.cat_emitida, cat_data_registro: i.cat_data_registro ?? '',
    cat_numero: i.cat_numero ?? '', acao_corretiva: i.acao_corretiva ?? '', responsavel_acao: i.responsavel_acao ?? '',
    prazo_acao: i.prazo_acao ?? '', data_eficacia: i.data_eficacia ?? '', status_eficacia: i.status_eficacia, status: i.status,
    ciia_data: i.ciia_data ?? '', ciia_horario: i.ciia_horario ?? '', ciia_participantes: i.ciia_participantes ?? '',
    ciia_resumo: i.ciia_resumo ?? '', observacoes: i.observacoes ?? '',
  };
}

const nn = (v: string) => v.trim() || null;

// ── Peças de layout ──────────────────────────────────────────────────────────
function Secao({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-[11px] uppercase tracking-wide text-amber-400/90 font-semibold border-b border-slate-800/80 pb-1">{titulo}</h3>
      {children}
    </section>
  );
}

function Campo({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="min-w-0">
      <p className="text-[11px] text-slate-500 mb-0.5">{label}</p>
      <div className="text-sm text-slate-200 break-words">{children}</div>
    </div>
  );
}

const TOOLTIP = {
  contentStyle: { background: '#0f172a', border: '1px solid #334155', borderRadius: 8, fontSize: 12, color: '#e2e8f0' },
  labelStyle: { color: '#e2e8f0' },
  itemStyle: { color: '#cbd5e1' },
  cursor: { fill: 'rgba(148,163,184,0.08)' },
};
const EIXO = { fill: '#94a3b8', fontSize: 11 };

function Grafico({ titulo, children, vazio }: { titulo: string; children: ReactNode; vazio: boolean }) {
  return (
    <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 min-w-0">
      <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold mb-3">{titulo}</p>
      {vazio ? <p className="text-xs text-slate-600 py-8 text-center">Sem dados para o filtro atual</p> : children}
    </div>
  );
}

function BarrasPorTipo({ dados, chave }: { dados: Record<string, string | number>[]; chave: string }) {
  return (
    <ResponsiveContainer width="100%" height={220}>
      <BarChart data={dados} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
        <CartesianGrid stroke="#1e293b" vertical={false} />
        <XAxis dataKey={chave} tick={EIXO} axisLine={{ stroke: '#334155' }} tickLine={false} />
        <YAxis allowDecimals={false} tick={EIXO} axisLine={false} tickLine={false} />
        <Tooltip {...TOOLTIP} />
        <Legend wrapperStyle={{ fontSize: 11, color: '#94a3b8' }} />
        {TIPOS.map(t => <Bar key={t} dataKey={t} stackId="tipo" fill={TIPO_COR[t]} />)}
      </BarChart>
    </ResponsiveContainer>
  );
}

function BarrasSimples({ dados }: { dados: { nome: string; qtd: number }[] }) {
  return (
    <ResponsiveContainer width="100%" height={Math.max(120, dados.length * 28 + 20)}>
      <BarChart data={dados} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }}>
        <CartesianGrid stroke="#1e293b" horizontal={false} />
        <XAxis type="number" allowDecimals={false} tick={EIXO} axisLine={false} tickLine={false} />
        <YAxis type="category" dataKey="nome" width={110} tick={EIXO} axisLine={false} tickLine={false} />
        <Tooltip {...TOOLTIP} />
        <Bar dataKey="qtd" name="Incidentes" fill="#fbbf24" radius={[0, 4, 4, 0]} />
      </BarChart>
    </ResponsiveContainer>
  );
}

function contar(lista: Incidente[], chave: (i: Incidente) => string, topo = 8) {
  const m = new Map<string, number>();
  for (const i of lista) {
    const k = chave(i);
    m.set(k, (m.get(k) ?? 0) + 1);
  }
  return Array.from(m, ([nome, qtd]) => ({ nome, qtd })).sort((a, b) => b.qtd - a.qtd || a.nome.localeCompare(b.nome)).slice(0, topo);
}

// ── Tela ─────────────────────────────────────────────────────────────────────
export default function IncidentesScreen({ onNavigate, onToast }: Props) {
  const [supabase] = useState(() => createClient(SB_URL, SB_KEY));
  const [hoje] = useState(hojeLocal);

  const [incidentes, setIncidentes] = useState<Incidente[]>([]);
  const [alertas, setAlertas] = useState<AlertaSms[]>([]);
  const [qtdAnexos, setQtdAnexos] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [filtroAno, setFiltroAno] = useState<string | null>(null); // null = ano corrente (ou todos, se não houver)
  const [filtroSite, setFiltroSite] = useState('todos');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [filtroOrigem, setFiltroOrigem] = useState('todos');
  const [filtroSituacao, setFiltroSituacao] = useState('todos');
  const [busca, setBusca] = useState('');
  const [graficos, setGraficos] = useState(true);

  const [detalheId, setDetalheId] = useState<string | null>(null);
  const [form, setForm] = useState<{ editing: Incidente | null; dados: FormState; numeroManual: boolean } | null>(null);
  const [alertaDe, setAlertaDe] = useState<Incidente | null>(null);

  // ── Carga ─────────────────────────────────────────────────────────────────
  // silencioso = recarrega sem esconder a lista (depois de salvar/fechar)
  async function loadAll(silencioso = false) {
    if (!silencioso) setLoading(true);
    setError(null);
    const [inc, al, ax] = await Promise.allSettled([
      supabase.from('incidentes').select('*').order('data_ocorrencia', { ascending: false }).order('numero', { ascending: false }),
      supabase.from('alertas_sms').select('*').order('data_emissao', { ascending: false }),
      supabase.from('sms_anexos').select('incidente_id').not('incidente_id', 'is', null),
    ]);
    const erros: string[] = [];

    if (inc.status === 'fulfilled' && !inc.value.error) setIncidentes((inc.value.data ?? []) as Incidente[]);
    else erros.push(`incidentes (${inc.status === 'fulfilled' ? msgErro(inc.value.error) : msgErro(inc.reason)})`);

    if (al.status === 'fulfilled' && !al.value.error) setAlertas((al.value.data ?? []) as AlertaSms[]);
    else erros.push(`alertas (${al.status === 'fulfilled' ? msgErro(al.value.error) : msgErro(al.reason)})`);

    if (ax.status === 'fulfilled' && !ax.value.error) {
      const m: Record<string, number> = {};
      for (const r of (ax.value.data ?? []) as { incidente_id: string }[]) m[r.incidente_id] = (m[r.incidente_id] ?? 0) + 1;
      setQtdAnexos(m);
    } else erros.push(`arquivos (${ax.status === 'fulfilled' ? msgErro(ax.value.error) : msgErro(ax.reason)})`);

    if (erros.length) setError(`Não foi possível carregar: ${erros.join('; ')}.`);
    setLoading(false);
  }

  // Carga inicial — evita react-hooks/set-state-in-effect
  useState(() => { void loadAll(); return null; });

  // ── Formulário ────────────────────────────────────────────────────────────
  const numeros = incidentes.map(i => i.numero);

  function abrirNovo() {
    setForm({ editing: null, dados: emptyForm(hoje, numeros), numeroManual: false });
  }
  function abrirEdicao(i: Incidente) {
    setForm({ editing: i, dados: formDe(i), numeroManual: true });
  }
  function setCampo<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm(f => (f ? { ...f, dados: { ...f.dados, [k]: v } } : f));
  }
  function mudarData(v: string) {
    setForm(f => {
      if (!f) return f;
      const numero = !f.numeroManual && v ? proximoNumero(numeros, anoDe(v)) : f.dados.numero;
      return { ...f, dados: { ...f.dados, data_ocorrencia: v, numero } };
    });
  }

  const d = form?.dados;
  const diasNum = d ? parseInt(d.dias_afastamento, 10) : 0;
  const diasValidos = !!d && d.dias_afastamento !== '' && Number.isInteger(diasNum) && diasNum >= 0;
  const numeroValido = !!d && NUMERO_RE.test(d.numero);
  const numeroRepetido = !!d && !!form && incidentes.some(i => i.numero === d.numero && i.id !== form.editing?.id);
  const prazoInvalido = !!d && !!d.prazo_acao && !!d.data_ocorrencia && d.prazo_acao < d.data_ocorrencia;
  const podeSalvar = !!d && numeroValido && !numeroRepetido && !!d.data_ocorrencia && !!d.descricao.trim() && diasValidos && !prazoInvalido;

  async function salvar() {
    if (!form || !d || !podeSalvar) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        numero: d.numero,
        data_ocorrencia: d.data_ocorrencia,
        hora_ocorrencia: d.hora_ocorrencia || null,
        descricao: d.descricao.trim(),
        origem: d.origem,
        tipo: d.tipo,
        agente_lesao: nn(d.agente_lesao),
        parte_afetada: nn(d.parte_afetada),
        lateralidade: d.lateralidade || null,
        dias_afastamento: diasNum,
        colaborador_nome: nn(d.colaborador_nome),
        empregador: nn(d.empregador),
        site: d.site,
        setor: nn(d.setor),
        local_acidente: nn(d.local_acidente),
        sexo: d.sexo || null,
        turno: d.turno || null,
        cat_emitida: d.cat_emitida,
        cat_data_registro: d.cat_emitida ? d.cat_data_registro || null : null,
        cat_numero: d.cat_emitida ? nn(d.cat_numero) : null,
        acao_corretiva: nn(d.acao_corretiva),
        responsavel_acao: nn(d.responsavel_acao),
        prazo_acao: d.prazo_acao || null,
        data_eficacia: d.data_eficacia || null,
        status_eficacia: d.status_eficacia,
        status: d.status,
        ciia_data: d.ciia_data || null,
        ciia_horario: nn(d.ciia_horario),
        ciia_participantes: nn(d.ciia_participantes),
        ciia_resumo: nn(d.ciia_resumo),
        observacoes: nn(d.observacoes),
      };

      let idSalvo: string;
      if (form.editing) {
        const { error: err } = await supabase.from('incidentes').update(payload).eq('id', form.editing.id);
        if (err) throw err;
        idSalvo = form.editing.id;
      } else {
        const { data, error: err } = await supabase.from('incidentes').insert(payload).select('id').single();
        if (err) throw err;
        idSalvo = data.id as string;
      }

      const novo = !form.editing;
      setForm(null);
      await loadAll(true);
      onToast?.(novo ? `Incidente ${payload.numero} registrado` : `Incidente ${payload.numero} atualizado`);
      // Incidente novo: abre a ficha para anexar CAT, atestado, fotos…
      if (novo) setDetalheId(idSalvo);
    } catch (e) {
      const code = e && typeof e === 'object' && 'code' in e ? (e as { code?: string }).code : undefined;
      setError(code === '23505' ? 'Já existe um incidente com esse número.' : `Erro ao salvar: ${msgErro(e)}`);
    } finally {
      setSaving(false);
    }
  }

  async function remover(i: Incidente) {
    const n = qtdAnexos[i.id] ?? 0;
    const msg = `Remover o incidente ${i.numero}?${n ? ` Os ${n} arquivo(s) anexado(s) também serão removidos.` : ''} Os alertas ligados a ele continuam na lista.`;
    if (!window.confirm(msg)) return;
    try {
      const { data: arqs, error: errA } = await supabase.from('sms_anexos').select('storage_path').eq('incidente_id', i.id);
      if (errA) throw errA;
      const paths = (arqs ?? []).map(a => a.storage_path as string);
      if (paths.length) {
        const { error: rm } = await supabase.storage.from(BUCKET_ANEXOS).remove(paths);
        if (rm) throw new Error(`Falha ao apagar os arquivos: ${rm.message}`);
      }
      const { error: err } = await supabase.from('incidentes').delete().eq('id', i.id);
      if (err) throw err;
      if (detalheId === i.id) setDetalheId(null);
      await loadAll(true);
      onToast?.(`Incidente ${i.numero} removido`);
    } catch (e) {
      setError(`Erro ao remover: ${msgErro(e)}`);
    }
  }

  // ── Derivados ─────────────────────────────────────────────────────────────
  const anos = Array.from(new Set(incidentes.map(i => anoDe(i.data_ocorrencia)))).sort((a, b) => b - a);
  const anoCorrente = anoDe(hoje);
  const anoSel = filtroAno ?? (anos.includes(anoCorrente) ? String(anoCorrente) : 'todos');

  const termo = busca.trim().toLowerCase();
  const semAno = incidentes.filter(i =>
    (filtroSite === 'todos' || i.site === filtroSite) &&
    (filtroTipo === 'todos' || i.tipo === filtroTipo) &&
    (filtroOrigem === 'todos' || i.origem === filtroOrigem) &&
    (filtroSituacao === 'todos' || situacao(i, hoje) === filtroSituacao) &&
    (!termo || [i.numero, i.descricao, i.colaborador_nome ?? '', i.setor ?? '', i.agente_lesao ?? '', i.parte_afetada ?? '', i.empregador ?? '']
      .some(t => t.toLowerCase().includes(termo)))
  );
  const filtrados = semAno.filter(i => anoSel === 'todos' || anoDe(i.data_ocorrencia) === Number(anoSel));
  const res = resumir(filtrados);
  const pendentes = filtrados.filter(i => situacao(i, hoje) !== 'concluido').length;
  const semAcidentes = diasSemAcidentes(incidentes, hoje);

  const dadosAno = Array.from(new Set(semAno.map(i => anoDe(i.data_ocorrencia)))).sort((a, b) => a - b).map(ano => {
    const r = resumir(semAno.filter(i => anoDe(i.data_ocorrencia) === ano));
    return { ano: String(ano), ...r.porTipo };
  });
  const dadosMes = MESES_CURTOS.map((mes, n) => {
    const r = resumir(filtrados.filter(i => mesDe(i.data_ocorrencia) === n + 1));
    return { mes, ...r.porTipo };
  });

  const detalhe = detalheId ? incidentes.find(i => i.id === detalheId) ?? null : null;
  const setoresSug = Array.from(new Set([...SETORES_SUGERIDOS, ...incidentes.map(i => i.setor).filter((s): s is string => !!s)])).sort((a, b) => a.localeCompare(b));

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="border-b border-slate-800/60 bg-slate-900/50 px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20">
              <Siren size={20} className="text-red-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-100">Gestão de Incidentes</h1>
              <p className="text-xs text-slate-500">SMS — Registro de acidentes e incidentes, CAT, investigação (CIIA) e ação corretiva</p>
            </div>
          </div>
          <button
            onClick={abrirNovo}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-red-600 hover:bg-red-500 text-white text-sm font-medium transition-colors"
          >
            <Plus size={15} /> Novo Incidente
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-6 mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" /> <span className="min-w-0">{error}</span>
          <button onClick={() => setError(null)} className="ml-auto shrink-0" aria-label="Fechar aviso"><X size={14} /></button>
        </div>
      )}

      {loading && (
        <div className="flex justify-center py-8"><RefreshCw size={18} className="text-slate-500 animate-spin" /></div>
      )}

      {!loading && (
        <div className="p-6 space-y-6">
          {/* Dias sem acidentes */}
          <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4" data-testid="dias-sem-acidentes">
            <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold">Dias sem acidentes</p>
            <p className="text-[11px] text-slate-600 mt-0.5 mb-3">
              Conta qualquer incidente (pessoal, material, ambiental ou trajeto) desde o último registrado em cada base.
              Próprios = colaboradores Tiger; Terceiros = terceiros e clientes.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm min-w-[480px]">
                <thead>
                  <tr className="text-[11px] uppercase tracking-wide text-slate-500">
                    <th className="text-left font-medium pb-2 pr-3">Base</th>
                    <th className="text-left font-medium pb-2 pr-3">Próprios</th>
                    <th className="text-left font-medium pb-2">Terceiros</th>
                  </tr>
                </thead>
                <tbody>
                  {SITES.map(site => (
                    <tr key={site} className="border-t border-slate-800/60">
                      <td className="py-2 pr-3 text-slate-300 whitespace-nowrap">{SITE_NOME[site]}</td>
                      {(['Próprios', 'Terceiros'] as const).map(grupo => {
                        const c = semAcidentes.find(x => x.site === site && x.grupo === grupo);
                        return (
                          <td key={grupo} className="py-2 pr-3 align-top" data-testid={`dsa-${site}-${grupo}`}>
                            {c && c.dias !== null ? (
                              <>
                                <span className="text-lg font-bold text-emerald-300 tabular-nums">{c.dias.toLocaleString('pt-BR')}</span>
                                <span className="text-xs text-slate-500"> dias</span>
                                <p className="text-[11px] text-slate-600">
                                  {c.numero ? `último: ${fmtDate(c.ultimo)} · ${c.numero}` : `desde ${fmtDate(c.ultimo)}`}
                                </p>
                              </>
                            ) : (
                              <span className="text-xs text-slate-600">Sem registro</span>
                            )}
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Filtros */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="search"
                aria-label="Buscar incidente"
                placeholder="Buscar por número, nome, setor ou texto"
                value={busca}
                onChange={e => setBusca(e.target.value)}
                className="w-full bg-slate-900 border border-slate-700/60 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-200 placeholder-slate-600"
              />
            </div>
            <select aria-label="Filtrar por ano" value={anoSel} onChange={e => setFiltroAno(e.target.value)} className={FILTRO}>
              <option value="todos">Todos os anos</option>
              {anos.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
            <select aria-label="Filtrar por base" value={filtroSite} onChange={e => setFiltroSite(e.target.value)} className={FILTRO}>
              <option value="todos">Todas as bases</option>
              {SITES.map(s => <option key={s} value={s}>{SITE_NOME[s]}</option>)}
            </select>
            <select aria-label="Filtrar por tipo" value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} className={FILTRO}>
              <option value="todos">Todos os tipos</option>
              {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select aria-label="Filtrar por origem" value={filtroOrigem} onChange={e => setFiltroOrigem(e.target.value)} className={FILTRO}>
              <option value="todos">Todas as origens</option>
              {ORIGENS.map(o => <option key={o} value={o}>{o}</option>)}
            </select>
            <select aria-label="Filtrar por situação" value={filtroSituacao} onChange={e => setFiltroSituacao(e.target.value)} className={FILTRO}>
              <option value="todos">Todas as situações</option>
              {(Object.keys(SITUACAO_LABEL) as (keyof typeof SITUACAO_LABEL)[]).map(s => <option key={s} value={s}>{SITUACAO_LABEL[s]}</option>)}
            </select>
          </div>

          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-3" data-testid="kpis">
            {[
              { id: 'total',    label: 'Incidentes',        value: res.total,                 color: 'text-slate-100' },
              { id: 'pessoal',  label: 'Pessoais',          value: res.porTipo.Pessoal,       color: 'text-red-300' },
              { id: 'material', label: 'Materiais',         value: res.porTipo.Material,      color: 'text-amber-300' },
              { id: 'ambiental', label: 'Ambientais',       value: res.porTipo.Ambiental,     color: 'text-emerald-300' },
              { id: 'trajeto',  label: 'Trajeto',           value: res.porTipo.Trajeto,       color: 'text-violet-300' },
              { id: 'afast',    label: 'Com afastamento',   value: res.comAfastamento,        color: res.comAfastamento > 0 ? 'text-red-300' : 'text-slate-400' },
              { id: 'dias',     label: 'Dias perdidos',     value: res.diasPerdidos,          color: res.diasPerdidos > 0 ? 'text-orange-300' : 'text-slate-400' },
              { id: 'pend',     label: 'Em tratamento',     value: pendentes,                 color: pendentes > 0 ? 'text-amber-300' : 'text-slate-400' },
            ].map(k => (
              <div key={k.id} data-testid={`kpi-${k.id}`} className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-3 text-center">
                <p className={`text-2xl font-bold tabular-nums ${k.color}`}>{k.value}</p>
                <p className="text-[11px] text-slate-500 mt-1 leading-tight">{k.label}</p>
              </div>
            ))}
          </div>

          {/* Gráficos */}
          <div>
            <button
              onClick={() => setGraficos(v => !v)}
              aria-expanded={graficos}
              className="flex items-center gap-1.5 text-xs uppercase tracking-wide text-slate-500 font-semibold mb-3 hover:text-slate-300"
            >
              {graficos ? <ChevronUp size={13} /> : <ChevronDown size={13} />} Gráficos
            </button>
            {graficos && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <Grafico titulo="Incidentes por ano" vazio={dadosAno.length === 0}>
                  <BarrasPorTipo dados={dadosAno} chave="ano" />
                </Grafico>
                <Grafico titulo={`Incidentes por mês${anoSel === 'todos' ? ' (todos os anos)' : ` — ${anoSel}`}`} vazio={filtrados.length === 0}>
                  <BarrasPorTipo dados={dadosMes} chave="mes" />
                </Grafico>
                <Grafico titulo="Por setor" vazio={filtrados.length === 0}>
                  <BarrasSimples dados={contar(filtrados, i => i.setor ?? 'Não informado')} />
                </Grafico>
                <Grafico titulo="Por agente da lesão" vazio={filtrados.length === 0}>
                  <BarrasSimples dados={contar(filtrados, i => i.agente_lesao ?? 'Não informado')} />
                </Grafico>
                <Grafico titulo="Por base" vazio={filtrados.length === 0}>
                  <BarrasSimples dados={contar(filtrados, i => SITE_NOME[i.site] ?? i.site)} />
                </Grafico>
                <Grafico titulo="Por turno" vazio={filtrados.length === 0}>
                  <BarrasSimples dados={contar(filtrados, i => i.turno ?? 'Não informado')} />
                </Grafico>
              </div>
            )}
          </div>

          {/* Lista */}
          {incidentes.length === 0 && (
            <div className="text-center py-14 text-slate-600">
              <Siren size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhum incidente registrado</p>
              <p className="text-xs mt-1 text-slate-700">Clique em &quot;Novo Incidente&quot; para registrar o primeiro</p>
            </div>
          )}

          {incidentes.length > 0 && (
            <div>
              <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold mb-2">
                Registro de incidentes <span className="text-slate-600 normal-case tracking-normal">({filtrados.length} de {incidentes.length})</span>
              </p>
              {filtrados.length === 0 ? (
                <p className="text-sm text-slate-500 text-center py-8">Nenhum incidente com esses filtros.</p>
              ) : (
                <div className="relative overflow-x-auto bg-slate-900/60 border border-slate-800/60 rounded-xl">
                  <table className="w-full text-sm min-w-[980px]" data-testid="tabela-incidentes">
                    <thead>
                      <tr className="text-[11px] uppercase tracking-wide text-slate-500 border-b border-slate-800/60">
                        <th className="text-left font-medium px-3 py-2.5">Nº</th>
                        <th className="text-left font-medium px-3 py-2.5">Data</th>
                        <th className="text-left font-medium px-3 py-2.5">Tipo</th>
                        <th className="text-left font-medium px-3 py-2.5">Origem</th>
                        <th className="text-left font-medium px-3 py-2.5">Base · Setor</th>
                        <th className="text-left font-medium px-3 py-2.5">Colaborador</th>
                        <th className="text-left font-medium px-3 py-2.5">Agente · Parte</th>
                        <th className="text-right font-medium px-3 py-2.5">Dias</th>
                        <th className="text-left font-medium px-3 py-2.5">Situação</th>
                        <th className="px-3 py-2.5"><span className="sr-only">Ações</span></th>
                      </tr>
                    </thead>
                    <tbody>
                      {filtrados.map(i => {
                        const sit = situacao(i, hoje);
                        const arqs = qtdAnexos[i.id] ?? 0;
                        return (
                          <tr
                            key={i.id}
                            data-testid="incidente-item"
                            onClick={() => setDetalheId(i.id)}
                            className="border-b border-slate-800/40 last:border-0 hover:bg-slate-800/40 cursor-pointer"
                          >
                            <td className="px-3 py-2.5 whitespace-nowrap">
                              <button
                                onClick={e => { e.stopPropagation(); setDetalheId(i.id); }}
                                aria-label={`Abrir incidente ${i.numero}`}
                                className="font-semibold text-slate-100 tabular-nums hover:text-red-300 underline-offset-2 hover:underline"
                              >
                                {i.numero}
                              </button>
                              {arqs > 0 && (
                                <span className="ml-2 inline-flex items-center gap-0.5 text-[11px] text-slate-500" title={`${arqs} arquivo(s) anexado(s)`}>
                                  <Paperclip size={11} />{arqs}
                                </span>
                              )}
                            </td>
                            <td className="px-3 py-2.5 whitespace-nowrap text-slate-300 tabular-nums">{fmtDate(i.data_ocorrencia)}</td>
                            <td className="px-3 py-2.5">
                              <span className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${TIPO_STYLE[i.tipo] ?? ''}`}>{i.tipo}</span>
                            </td>
                            <td className="px-3 py-2.5 text-slate-300 whitespace-nowrap">{i.origem}</td>
                            <td className="px-3 py-2.5 text-slate-300">{SITE_NOME[i.site] ?? i.site}{i.setor ? <span className="text-slate-500"> · {i.setor}</span> : null}</td>
                            <td className="px-3 py-2.5 text-slate-300">{i.colaborador_nome ?? '—'}</td>
                            <td className="px-3 py-2.5 text-slate-300">
                              {i.agente_lesao ?? '—'}{i.parte_afetada ? <span className="text-slate-500"> · {i.parte_afetada}</span> : null}
                            </td>
                            <td className="px-3 py-2.5 text-right tabular-nums text-slate-300">{i.dias_afastamento}</td>
                            <td className="px-3 py-2.5">
                              <span className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium whitespace-nowrap ${SITUACAO_STYLE[sit]}`}>{SITUACAO_LABEL[sit]}</span>
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center justify-end gap-1">
                                <button
                                  onClick={e => { e.stopPropagation(); abrirEdicao(i); }}
                                  className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
                                  title="Editar"
                                  aria-label={`Editar incidente ${i.numero}`}
                                >
                                  <Edit2 size={14} />
                                </button>
                                <button
                                  onClick={e => { e.stopPropagation(); void remover(i); }}
                                  className="p-1.5 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
                                  title="Remover"
                                  aria-label={`Remover incidente ${i.numero}`}
                                >
                                  <Trash2 size={14} />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* ── Ficha do incidente ── */}
      {detalhe && !form && !alertaDe && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div role="dialog" aria-label={`Incidente ${detalhe.numero}`} className="bg-slate-900 border border-slate-700/60 rounded-2xl w-full max-w-3xl shadow-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-start justify-between gap-3 px-6 py-4 border-b border-slate-800/60">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-base font-semibold text-slate-100">Incidente {detalhe.numero}</h2>
                  <span className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${TIPO_STYLE[detalhe.tipo] ?? ''}`}>{detalhe.tipo}</span>
                  <span className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${SITUACAO_STYLE[situacao(detalhe, hoje)]}`}>{SITUACAO_LABEL[situacao(detalhe, hoje)]}</span>
                </div>
                <p className="text-xs text-slate-500 mt-0.5">
                  {fmtDate(detalhe.data_ocorrencia)}{fmtHora(detalhe.hora_ocorrencia) ? ` às ${fmtHora(detalhe.hora_ocorrencia)}` : ''} · {SITE_NOME[detalhe.site] ?? detalhe.site}{detalhe.setor ? ` · ${detalhe.setor}` : ''}
                </p>
              </div>
              <button onClick={() => setDetalheId(null)} className="text-slate-400 hover:text-slate-200 shrink-0" aria-label="Fechar"><X size={18} /></button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-6 flex-1">
              <Secao titulo="Descrição">
                <p className="text-sm text-slate-300 whitespace-pre-wrap">{detalhe.descricao}</p>
              </Secao>

              <Secao titulo="Ocorrência">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <Campo label="Origem">{detalhe.origem}</Campo>
                  <Campo label="Turno">{detalhe.turno ?? '—'}</Campo>
                  <Campo label="Local">{detalhe.local_acidente ?? '—'}</Campo>
                  <Campo label="Colaborador">{detalhe.colaborador_nome ?? '—'}{detalhe.sexo ? ` (${detalhe.sexo})` : ''}</Campo>
                  <Campo label="Empregador">{detalhe.empregador ?? '—'}</Campo>
                  <Campo label="Agente da lesão">{detalhe.agente_lesao ?? '—'}</Campo>
                  <Campo label="Parte afetada">{detalhe.parte_afetada ?? '—'}{detalhe.lateralidade ? ` (${detalhe.lateralidade})` : ''}</Campo>
                  <Campo label="Dias de afastamento">{detalhe.dias_afastamento}</Campo>
                </div>
              </Secao>

              <Secao titulo="CAT — Comunicação de Acidente de Trabalho">
                {detalhe.cat_emitida ? (
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <Campo label="CAT emitida">Sim</Campo>
                    <Campo label="Registrada no eSocial em">{fmtDate(detalhe.cat_data_registro)}</Campo>
                    <Campo label="Nº da CAT / recibo">{detalhe.cat_numero ?? '—'}</Campo>
                  </div>
                ) : (
                  <p className="text-sm text-slate-400">
                    CAT não registrada.
                    {detalhe.tipo === 'Pessoal' && comAfastamento(detalhe) && detalhe.origem === 'Próprio' && (
                      <span className="text-amber-300"> Acidente de colaborador próprio com afastamento: a CAT deve ser emitida até o primeiro dia útil seguinte.</span>
                    )}
                  </p>
                )}
              </Secao>

              {(detalhe.ciia_data || detalhe.ciia_resumo || detalhe.ciia_participantes) && (
                <Secao titulo="Investigação — reunião da CIIA">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                    <Campo label="Data">{fmtDate(detalhe.ciia_data)}</Campo>
                    <Campo label="Horário">{detalhe.ciia_horario ?? '—'}</Campo>
                  </div>
                  {detalhe.ciia_participantes && (
                    <Campo label="Presentes"><span className="whitespace-pre-line">{detalhe.ciia_participantes}</span></Campo>
                  )}
                  {detalhe.ciia_resumo && (
                    <Campo label="Resumo"><span className="whitespace-pre-wrap text-slate-300">{detalhe.ciia_resumo}</span></Campo>
                  )}
                </Secao>
              )}

              <Secao titulo="Ação corretiva e eficácia">
                {detalhe.acao_corretiva && <p className="text-sm text-slate-300 whitespace-pre-wrap">{detalhe.acao_corretiva}</p>}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <Campo label="Responsável">{detalhe.responsavel_acao ?? '—'}</Campo>
                  <Campo label="Prazo da ação">{fmtDate(detalhe.prazo_acao)}</Campo>
                  <Campo label="Verificação de eficácia">{fmtDate(detalhe.data_eficacia)}</Campo>
                  <Campo label="Eficácia">{detalhe.status_eficacia}</Campo>
                </div>
              </Secao>

              {detalhe.observacoes && (
                <Secao titulo="Observações">
                  <p className="text-sm text-slate-300 whitespace-pre-wrap">{detalhe.observacoes}</p>
                </Secao>
              )}

              <Secao titulo="Arquivos">
                <SmsAnexosPanel
                  key={detalhe.id}
                  dono={{ tipo: 'incidente', id: detalhe.id, pasta: pastaIncidente(detalhe.numero) }}
                  categoriaPadrao="CAT"
                  onChange={() => void loadAll(true)}
                  onError={setError}
                />
              </Secao>

              <Secao titulo="Alertas de SMS">
                {(() => {
                  const ligados = alertas.filter(a => a.incidente_id === detalhe.id);
                  return (
                    <div className="space-y-2">
                      {ligados.length === 0 && <p className="text-sm text-slate-500">Nenhum alerta emitido para este incidente.</p>}
                      {ligados.map(a => (
                        <div key={a.id} className="flex items-center gap-2 text-sm text-slate-300">
                          <Link2 size={13} className="text-amber-400 shrink-0" />
                          <span className="font-medium tabular-nums">Alerta {a.numero}</span>
                          <span className="text-slate-500 truncate">· {a.titulo} · {fmtDate(a.data_emissao)}</span>
                        </div>
                      ))}
                      <div className="flex flex-wrap gap-2 pt-1">
                        <button
                          onClick={() => setAlertaDe(detalhe)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/30 text-amber-200 text-xs font-medium transition-colors"
                        >
                          <Megaphone size={13} /> Emitir alerta de SMS
                        </button>
                        {onNavigate && ligados.length > 0 && (
                          <button
                            onClick={() => onNavigate('alertas-sms')}
                            className="px-3 py-1.5 rounded-lg text-xs text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors"
                          >
                            Ver na tela de Alertas
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </Secao>
            </div>

            <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-800/60">
              <button onClick={() => setDetalheId(null)} className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors">Fechar</button>
              <button
                onClick={() => abrirEdicao(detalhe)}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-red-700 hover:bg-red-600 text-white transition-colors"
              >
                <Edit2 size={14} /> Editar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Formulário ── */}
      {form && d && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div role="dialog" aria-label="Incidente" className="bg-slate-900 border border-slate-700/60 rounded-2xl w-full max-w-3xl shadow-2xl max-h-[92vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/60">
              <div className="flex items-center gap-2">
                <Siren size={18} className="text-red-400" />
                <h2 className="text-base font-semibold text-slate-100">{form.editing ? `Editar Incidente ${form.editing.numero}` : 'Novo Incidente'}</h2>
              </div>
              <button onClick={() => { if (!saving) setForm(null); }} className="text-slate-400 hover:text-slate-200" aria-label="Fechar"><X size={18} /></button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-6 flex-1">
              <Secao titulo="Ocorrência">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="in-numero" className="block text-xs text-slate-400 mb-1">Nº <span className="text-red-400">*</span></label>
                    <input
                      id="in-numero" type="text" value={d.numero} placeholder="001/2026"
                      onChange={e => { setForm(f => (f ? { ...f, numeroManual: true } : f)); setCampo('numero', e.target.value.trim()); }}
                      className={CAMPO}
                    />
                    {!numeroValido && <p className="text-[11px] text-red-300 mt-1">Use o formato 001/2026.</p>}
                    {numeroValido && numeroRepetido && <p className="text-[11px] text-red-300 mt-1">Já existe esse número.</p>}
                  </div>
                  <div>
                    <label htmlFor="in-data" className="block text-xs text-slate-400 mb-1">Data <span className="text-red-400">*</span></label>
                    <input id="in-data" type="date" value={d.data_ocorrencia} onChange={e => mudarData(e.target.value)} className={CAMPO} />
                  </div>
                  <div>
                    <label htmlFor="in-hora" className="block text-xs text-slate-400 mb-1">Hora</label>
                    <input id="in-hora" type="time" value={d.hora_ocorrencia} onChange={e => setCampo('hora_ocorrencia', e.target.value)} className={CAMPO} />
                  </div>
                  <div>
                    <label htmlFor="in-turno" className="block text-xs text-slate-400 mb-1">Turno</label>
                    <select id="in-turno" value={d.turno} onChange={e => setCampo('turno', e.target.value)} className={CAMPO}>
                      <option value="">Não informado</option>
                      {TURNOS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="in-tipo" className="block text-xs text-slate-400 mb-1">Tipo <span className="text-red-400">*</span></label>
                    <select id="in-tipo" value={d.tipo} onChange={e => setCampo('tipo', e.target.value)} className={CAMPO}>
                      {TIPOS.map(t => <option key={t} value={t}>{t}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="in-origem" className="block text-xs text-slate-400 mb-1">Origem <span className="text-red-400">*</span></label>
                    <select id="in-origem" value={d.origem} onChange={e => setCampo('origem', e.target.value)} className={CAMPO}>
                      {ORIGENS.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="in-site" className="block text-xs text-slate-400 mb-1">Base <span className="text-red-400">*</span></label>
                    <select id="in-site" value={d.site} onChange={e => setCampo('site', e.target.value)} className={CAMPO}>
                      {SITES.map(s => <option key={s} value={s}>{SITE_NOME[s]}</option>)}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="in-setor" className="block text-xs text-slate-400 mb-1">Setor</label>
                    <input id="in-setor" type="text" list="in-setores" value={d.setor} onChange={e => setCampo('setor', e.target.value)} className={CAMPO} />
                    <datalist id="in-setores">{setoresSug.map(s => <option key={s} value={s} />)}</datalist>
                  </div>
                </div>
                <div>
                  <label htmlFor="in-local" className="block text-xs text-slate-400 mb-1">Local do acidente</label>
                  <input id="in-local" type="text" value={d.local_acidente} onChange={e => setCampo('local_acidente', e.target.value)} className={CAMPO} />
                </div>
                <div>
                  <label htmlFor="in-desc" className="block text-xs text-slate-400 mb-1">Descrição <span className="text-red-400">*</span></label>
                  <textarea id="in-desc" rows={5} value={d.descricao} onChange={e => setCampo('descricao', e.target.value)} className={`${CAMPO} resize-none`} />
                </div>
              </Secao>

              <Secao titulo="Pessoa e lesão">
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="in-colab" className="block text-xs text-slate-400 mb-1">Colaborador</label>
                    <input id="in-colab" type="text" value={d.colaborador_nome} placeholder="Terceiro, se não identificado" onChange={e => setCampo('colaborador_nome', e.target.value)} className={CAMPO} />
                  </div>
                  <div>
                    <label htmlFor="in-sexo" className="block text-xs text-slate-400 mb-1">Sexo</label>
                    <select id="in-sexo" value={d.sexo} onChange={e => setCampo('sexo', e.target.value)} className={CAMPO}>
                      <option value="">Não informado</option>
                      <option value="M">Masculino</option>
                      <option value="F">Feminino</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="in-emp" className="block text-xs text-slate-400 mb-1">Empregador</label>
                    <input id="in-emp" type="text" value={d.empregador} onChange={e => setCampo('empregador', e.target.value)} className={CAMPO} />
                  </div>
                  <div>
                    <label htmlFor="in-agente" className="block text-xs text-slate-400 mb-1">Agente da lesão</label>
                    <input id="in-agente" type="text" list="in-agentes" value={d.agente_lesao} onChange={e => setCampo('agente_lesao', e.target.value)} className={CAMPO} />
                    <datalist id="in-agentes">{AGENTES_SUGERIDOS.map(s => <option key={s} value={s} />)}</datalist>
                  </div>
                  <div>
                    <label htmlFor="in-parte" className="block text-xs text-slate-400 mb-1">Parte afetada</label>
                    <input id="in-parte" type="text" list="in-partes" value={d.parte_afetada} onChange={e => setCampo('parte_afetada', e.target.value)} className={CAMPO} />
                    <datalist id="in-partes">{PARTES_SUGERIDAS.map(s => <option key={s} value={s} />)}</datalist>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label htmlFor="in-lado" className="block text-xs text-slate-400 mb-1">Lado</label>
                      <select id="in-lado" value={d.lateralidade} onChange={e => setCampo('lateralidade', e.target.value)} className={CAMPO}>
                        <option value="">—</option>
                        {LATERALIDADES.map(l => <option key={l} value={l}>{l}</option>)}
                      </select>
                    </div>
                    <div>
                      <label htmlFor="in-dias" className="block text-xs text-slate-400 mb-1">Dias de afastamento</label>
                      <input id="in-dias" type="number" min={0} step={1} value={d.dias_afastamento} onChange={e => setCampo('dias_afastamento', e.target.value)} className={`${CAMPO} tabular-nums`} />
                    </div>
                  </div>
                </div>
                {!diasValidos && <p className="text-xs text-red-300">Informe os dias de afastamento (0 se não houve).</p>}
              </Secao>

              <Secao titulo="CAT">
                <label className="flex items-center gap-2 text-sm text-slate-300 cursor-pointer w-fit">
                  <input type="checkbox" checked={d.cat_emitida} onChange={e => setCampo('cat_emitida', e.target.checked)} className="accent-red-500" />
                  CAT emitida
                </label>
                {d.cat_emitida ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label htmlFor="in-cat-data" className="block text-xs text-slate-400 mb-1">Registrada no eSocial em</label>
                      <input id="in-cat-data" type="date" value={d.cat_data_registro} onChange={e => setCampo('cat_data_registro', e.target.value)} className={CAMPO} />
                    </div>
                    <div>
                      <label htmlFor="in-cat-num" className="block text-xs text-slate-400 mb-1">Nº da CAT / recibo do eSocial</label>
                      <input id="in-cat-num" type="text" value={d.cat_numero} onChange={e => setCampo('cat_numero', e.target.value)} className={CAMPO} />
                    </div>
                  </div>
                ) : (
                  d.tipo === 'Pessoal' && diasValidos && diasNum > 0 && d.origem === 'Próprio' && (
                    <p className="text-xs text-amber-300">Acidente de colaborador próprio com afastamento: emita a CAT até o primeiro dia útil seguinte.</p>
                  )
                )}
                <p className="text-[11px] text-slate-600">O CPF e o CID não são gravados nos campos: ficam só nos documentos anexados (CAT e atestado) na ficha do incidente.</p>
              </Secao>

              <Secao titulo="Investigação — reunião da CIIA">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="in-ciia-data" className="block text-xs text-slate-400 mb-1">Data da reunião</label>
                    <input id="in-ciia-data" type="date" value={d.ciia_data} onChange={e => setCampo('ciia_data', e.target.value)} className={CAMPO} />
                  </div>
                  <div>
                    <label htmlFor="in-ciia-hora" className="block text-xs text-slate-400 mb-1">Horário</label>
                    <input id="in-ciia-hora" type="text" value={d.ciia_horario} placeholder="14:00 às 15:00" onChange={e => setCampo('ciia_horario', e.target.value)} className={CAMPO} />
                  </div>
                </div>
                <div>
                  <label htmlFor="in-ciia-part" className="block text-xs text-slate-400 mb-1">Presentes <span className="text-slate-600">(um por linha)</span></label>
                  <textarea id="in-ciia-part" rows={3} value={d.ciia_participantes} onChange={e => setCampo('ciia_participantes', e.target.value)} className={`${CAMPO} resize-none`} />
                </div>
                <div>
                  <label htmlFor="in-ciia-res" className="block text-xs text-slate-400 mb-1">Resumo da reunião</label>
                  <textarea id="in-ciia-res" rows={4} value={d.ciia_resumo} onChange={e => setCampo('ciia_resumo', e.target.value)} className={`${CAMPO} resize-none`} />
                </div>
              </Secao>

              <Secao titulo="Ação corretiva e eficácia">
                <div>
                  <label htmlFor="in-acao" className="block text-xs text-slate-400 mb-1">Ação corretiva</label>
                  <textarea id="in-acao" rows={3} value={d.acao_corretiva} onChange={e => setCampo('acao_corretiva', e.target.value)} className={`${CAMPO} resize-none`} />
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
                  <div className="col-span-2 sm:col-span-1">
                    <label htmlFor="in-resp" className="block text-xs text-slate-400 mb-1">Responsável</label>
                    <input id="in-resp" type="text" value={d.responsavel_acao} onChange={e => setCampo('responsavel_acao', e.target.value)} className={CAMPO} />
                  </div>
                  <div>
                    <label htmlFor="in-prazo" className="block text-xs text-slate-400 mb-1">Prazo da ação</label>
                    <input id="in-prazo" type="date" value={d.prazo_acao} min={d.data_ocorrencia || undefined} onChange={e => setCampo('prazo_acao', e.target.value)} className={CAMPO} />
                  </div>
                  <div>
                    <label htmlFor="in-efdata" className="block text-xs text-slate-400 mb-1">Verificação de eficácia</label>
                    <input id="in-efdata" type="date" value={d.data_eficacia} onChange={e => setCampo('data_eficacia', e.target.value)} className={CAMPO} />
                  </div>
                  <div>
                    <label htmlFor="in-efstatus" className="block text-xs text-slate-400 mb-1">Eficácia</label>
                    <select id="in-efstatus" value={d.status_eficacia} onChange={e => setCampo('status_eficacia', e.target.value)} className={CAMPO}>
                      {STATUS_EFICACIA.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                {prazoInvalido && <p className="text-xs text-red-300">O prazo da ação não pode ser anterior à data da ocorrência.</p>}
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
                  <div>
                    <label htmlFor="in-status" className="block text-xs text-slate-400 mb-1">Status do incidente</label>
                    <select id="in-status" value={d.status} onChange={e => setCampo('status', e.target.value)} className={CAMPO}>
                      {STATUS_INCIDENTE.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>
                {d.status === 'Concluído' && d.status_eficacia === 'Pendente' && (
                  <p className="text-xs text-amber-300">Incidente concluído com a eficácia ainda pendente: confirme se a verificação já foi feita.</p>
                )}
              </Secao>

              <div>
                <label htmlFor="in-obs" className="block text-xs text-slate-400 mb-1">Observações</label>
                <textarea id="in-obs" rows={2} value={d.observacoes} onChange={e => setCampo('observacoes', e.target.value)} className={`${CAMPO} resize-none`} />
              </div>

              {!form.editing && (
                <p className="text-[11px] text-slate-500">Depois de salvar, a ficha do incidente abre para você anexar a CAT, o atestado, as fotos e a ata da CIIA.</p>
              )}
            </div>

            <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-800/60">
              <button onClick={() => setForm(null)} disabled={saving} className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors disabled:opacity-40">Cancelar</button>
              <button
                onClick={() => void salvar()}
                disabled={saving || !podeSalvar}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-red-700 hover:bg-red-600 disabled:opacity-40 text-white transition-colors"
              >
                {saving ? <><RefreshCw size={14} className="animate-spin" /> Salvando...</> : <><Save size={14} /> {form.editing ? 'Salvar Alterações' : 'Salvar Incidente'}</>}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ── Emitir alerta a partir do incidente ── */}
      {alertaDe && (
        <AlertaSmsModal
          editing={null}
          incidenteBase={alertaDe}
          incidentes={incidentes}
          alertas={alertas}
          onClose={() => setAlertaDe(null)}
          onSaved={(mensagem, aviso) => {
            setAlertaDe(null);
            onToast?.(mensagem);
            void loadAll(true).then(() => { if (aviso) setError(aviso); });
          }}
        />
      )}
    </div>
  );
}
