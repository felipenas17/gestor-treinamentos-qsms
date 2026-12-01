'use client';

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  Megaphone, Plus, Edit2, Trash2, X, AlertCircle, RefreshCw, CalendarDays, ExternalLink,
  ChevronDown, ChevronUp, Link2, FileX, Siren, Search,
} from 'lucide-react';
import {
  AlertaSms, Incidente, SmsAnexo, TIPOS_ALERTA, ALERTA_TIPO_STYLE, TIPO_STYLE, BUCKET_ANEXOS,
  hojeLocal, fmtDate, msgErro, anoDe,
} from '@/lib/incidentes';
import AlertaSmsModal from '@/components/screens/alerta-sms-modal';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Props {
  /** Abre outra tela do sistema (Incidentes). */
  onNavigate?: (tab: string) => void;
  onToast?: (msg: string, type?: 'success' | 'error') => void;
}

type AnexoResumo = Pick<SmsAnexo, 'id' | 'alerta_id' | 'categoria' | 'nome' | 'storage_path'>;

function linhas(t: string | null) {
  return (t ?? '').split('\n').map(x => x.trim()).filter(Boolean);
}

function Lista({ titulo, texto }: { titulo: string; texto: string | null }) {
  const itens = linhas(texto);
  if (itens.length === 0) return null;
  return (
    <div>
      <p className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold mb-1">{titulo}</p>
      <ul className="space-y-0.5">
        {itens.map((x, n) => (
          <li key={n} className="text-xs text-slate-300 flex gap-2"><span className="text-amber-500 shrink-0">•</span><span>{x}</span></li>
        ))}
      </ul>
    </div>
  );
}

export default function AlertasSmsScreen({ onNavigate, onToast }: Props) {
  const [supabase] = useState(() => createClient(SB_URL, SB_KEY));
  const [hoje] = useState(hojeLocal);

  const [alertas, setAlertas] = useState<AlertaSms[]>([]);
  const [incidentes, setIncidentes] = useState<Incidente[]>([]);
  const [anexos, setAnexos] = useState<AnexoResumo[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [modal, setModal] = useState<{ editing: AlertaSms | null; incidenteBase: Incidente | null } | null>(null);
  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const [filtroAno, setFiltroAno] = useState('todos');
  const [filtroTipo, setFiltroTipo] = useState('todos');
  const [busca, setBusca] = useState('');
  const [semAlertaAberto, setSemAlertaAberto] = useState(true);

  // silencioso = recarrega sem esconder a lista (depois de fechar o formulário)
  async function loadAll(silencioso = false) {
    if (!silencioso) setLoading(true);
    setError(null);
    const [al, inc, ax] = await Promise.allSettled([
      supabase.from('alertas_sms').select('*').order('data_emissao', { ascending: false }).order('numero', { ascending: false }),
      supabase.from('incidentes').select('*').order('data_ocorrencia', { ascending: false }),
      supabase.from('sms_anexos').select('id, alerta_id, categoria, nome, storage_path').not('alerta_id', 'is', null),
    ]);
    const erros: string[] = [];
    const ok = <T,>(r: PromiseSettledResult<{ data: T[] | null; error: unknown }>, nome: string, set: (v: T[]) => void) => {
      if (r.status === 'fulfilled' && !r.value.error) set((r.value.data ?? []) as T[]);
      else erros.push(`${nome} (${r.status === 'fulfilled' ? msgErro(r.value.error) : msgErro(r.reason)})`);
    };
    ok(al, 'alertas', v => setAlertas(v as AlertaSms[]));
    ok(inc, 'incidentes', v => setIncidentes(v as Incidente[]));
    ok(ax, 'arquivos', v => setAnexos(v as AnexoResumo[]));
    if (erros.length) setError(`Não foi possível carregar: ${erros.join('; ')}.`);
    setLoading(false);
  }

  // Carga inicial — evita react-hooks/set-state-in-effect
  useState(() => { void loadAll(); return null; });

  // Abre o arquivo com link assinado (bucket privado). A aba é aberta no clique para o navegador não bloquear.
  async function abrirArquivo(path: string) {
    const aba = window.open('', '_blank');
    const { data, error: err } = await supabase.storage.from(BUCKET_ANEXOS).createSignedUrl(path, 300);
    if (err || !data?.signedUrl) {
      aba?.close();
      setError(`Não foi possível abrir o arquivo: ${msgErro(err)}`);
      return;
    }
    if (aba) aba.location.href = data.signedUrl;
    else window.open(data.signedUrl, '_blank', 'noopener');
  }

  async function removerAlerta(a: AlertaSms) {
    if (!window.confirm(`Remover o alerta ${a.numero}? Os arquivos anexados também serão removidos.`)) return;
    try {
      const paths = anexos.filter(x => x.alerta_id === a.id).map(x => x.storage_path);
      if (paths.length) {
        const { error: rm } = await supabase.storage.from(BUCKET_ANEXOS).remove(paths);
        if (rm) throw new Error(`Falha ao apagar os arquivos: ${rm.message}`);
      }
      const { error: err } = await supabase.from('alertas_sms').delete().eq('id', a.id);
      if (err) throw err;
      onToast?.(`Alerta ${a.numero} removido`);
      await loadAll(true);
    } catch (e) {
      setError(`Erro ao remover: ${msgErro(e)}`);
    }
  }

  function toggle(id: string) {
    setAbertos(s => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id); else n.add(id);
      return n;
    });
  }

  function aoSalvar(mensagem: string, aviso?: string) {
    setModal(null);
    onToast?.(mensagem);
    void loadAll(true).then(() => { if (aviso) setError(aviso); });
  }

  // ── Derivados ─────────────────────────────────────────────────────────────
  const incPorId = new Map(incidentes.map(i => [i.id, i]));
  const docsDoAlerta = (id: string) => anexos.filter(x => x.alerta_id === id && x.categoria === 'Alerta');
  const comDoc = alertas.filter(a => docsDoAlerta(a.id).length > 0).length;
  const anos = Array.from(new Set(alertas.map(a => anoDe(a.data_emissao)))).sort((a, b) => b - a);

  // Incidentes do ano corrente e do anterior que ainda não têm alerta vinculado
  const anoAtual = anoDe(hoje);
  const comAlerta = new Set(alertas.map(a => a.incidente_id).filter((x): x is string => !!x));
  const semAlerta = incidentes
    .filter(i => anoDe(i.data_ocorrencia) >= anoAtual - 1 && !comAlerta.has(i.id))
    .sort((a, b) => b.data_ocorrencia.localeCompare(a.data_ocorrencia) || b.numero.localeCompare(a.numero));

  const termo = busca.trim().toLowerCase();
  const filtrados = alertas.filter(a =>
    (filtroAno === 'todos' || anoDe(a.data_emissao) === Number(filtroAno)) &&
    (filtroTipo === 'todos' || a.tipo === filtroTipo) &&
    (!termo || [a.numero, a.titulo, a.descricao ?? '', a.causas_imediatas ?? '', a.recomendacoes ?? ''].some(t => t.toLowerCase().includes(termo)))
  );
  const anosLista = Array.from(new Set(filtrados.map(a => anoDe(a.data_emissao)))).sort((a, b) => b - a);

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <div className="border-b border-slate-800/60 bg-slate-900/50 px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-500/10 border border-amber-500/20">
              <Megaphone size={20} className="text-amber-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-100">Alertas de SMS</h1>
              <p className="text-xs text-slate-500">SMS — Alertas emitidos a partir de incidentes e alertas preventivos (FOR-TR-SMS-004)</p>
            </div>
          </div>
          <button
            onClick={() => setModal({ editing: null, incidenteBase: null })}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-sm font-medium transition-colors"
          >
            <Plus size={15} /> Novo Alerta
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
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Alertas emitidos',     value: String(alertas.length),            color: 'text-slate-100' },
              { label: 'Com documento anexado', value: String(comDoc),                    color: 'text-emerald-300' },
              { label: 'Sem documento',         value: String(alertas.length - comDoc),   color: alertas.length - comDoc > 0 ? 'text-amber-300' : 'text-slate-400' },
              { label: `Incidentes sem alerta (${anoAtual - 1}–${anoAtual})`, value: String(semAlerta.length), color: semAlerta.length > 0 ? 'text-red-300' : 'text-slate-400' },
            ].map(k => (
              <div key={k.label} className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 text-center">
                <p className={`text-2xl font-bold ${k.color}`}>{k.value}</p>
                <p className="text-xs text-slate-500 mt-1">{k.label}</p>
              </div>
            ))}
          </div>

          {/* Incidentes sem alerta */}
          {semAlerta.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4" data-testid="sem-alerta">
              <button
                onClick={() => setSemAlertaAberto(v => !v)}
                className="w-full flex items-center gap-2 text-left"
                aria-expanded={semAlertaAberto}
              >
                <Siren size={13} className="text-amber-400" />
                <span className="text-xs uppercase tracking-wide text-amber-400 font-semibold flex-1">
                  Incidentes de {anoAtual - 1} e {anoAtual} ainda sem Alerta de SMS ({semAlerta.length})
                </span>
                {semAlertaAberto ? <ChevronUp size={14} className="text-amber-400" /> : <ChevronDown size={14} className="text-amber-400" />}
              </button>
              {semAlertaAberto && (
                <div className="space-y-2 mt-3">
                  {semAlerta.map(i => (
                    <div key={i.id} className="flex flex-wrap items-center gap-3">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-100 leading-snug flex flex-wrap items-center gap-2">
                          <span>Incidente {i.numero}</span>
                          <span className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${TIPO_STYLE[i.tipo] ?? ''}`}>{i.tipo}</span>
                        </p>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {fmtDate(i.data_ocorrencia)} · {i.site}{i.setor ? ` · ${i.setor}` : ''} · {i.descricao}
                        </p>
                      </div>
                      <button
                        onClick={() => setModal({ editing: null, incidenteBase: i })}
                        aria-label={`Emitir alerta do incidente ${i.numero}`}
                        className="px-3 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/30 text-amber-200 text-xs font-medium transition-colors"
                      >
                        Emitir alerta
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* Filtros */}
          {alertas.length > 0 && (
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 min-w-[180px] max-w-xs">
                <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="search"
                  aria-label="Buscar alerta"
                  placeholder="Buscar por número, título ou texto"
                  value={busca}
                  onChange={e => setBusca(e.target.value)}
                  className="w-full bg-slate-900 border border-slate-700/60 rounded-lg pl-9 pr-3 py-2 text-sm text-slate-200 placeholder-slate-600"
                />
              </div>
              <select aria-label="Filtrar por ano" value={filtroAno} onChange={e => setFiltroAno(e.target.value)} className="bg-slate-900 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200">
                <option value="todos">Todos os anos</option>
                {anos.map(a => <option key={a} value={a}>{a}</option>)}
              </select>
              <select aria-label="Filtrar por tipo" value={filtroTipo} onChange={e => setFiltroTipo(e.target.value)} className="bg-slate-900 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200">
                <option value="todos">Todos os tipos</option>
                {TIPOS_ALERTA.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          )}

          {alertas.length === 0 && (
            <div className="text-center py-14 text-slate-600">
              <Megaphone size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhum alerta de SMS cadastrado</p>
              <p className="text-xs mt-1 text-slate-700">Clique em &quot;Novo Alerta&quot; para registrar o primeiro</p>
            </div>
          )}

          {alertas.length > 0 && filtrados.length === 0 && (
            <p className="text-sm text-slate-500 text-center py-8">Nenhum alerta com esses filtros.</p>
          )}

          {/* Lista por ano */}
          <div className="space-y-5">
            {anosLista.map(ano => (
              <div key={ano}>
                <h2 className="text-sm font-semibold text-slate-300 mb-2">{ano}</h2>
                <div className="space-y-2">
                  {filtrados.filter(a => anoDe(a.data_emissao) === ano).map(a => {
                    const inc = a.incidente_id ? incPorId.get(a.incidente_id) : undefined;
                    const docs = docsDoAlerta(a.id);
                    const aberto = abertos.has(a.id);
                    const temTexto = !!(a.descricao || a.causas_imediatas || a.recomendacoes || a.recomendacoes_adicionais || a.impactos_riscos);
                    return (
                      <div key={a.id} data-testid="alerta-item" className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4">
                        <div className="flex items-start gap-3">
                          <div className="shrink-0 p-2 rounded-lg bg-slate-800 border border-slate-700/60">
                            <Megaphone size={16} className="text-amber-400" />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-1.5 mb-1">
                              <span className="text-sm font-semibold text-slate-100 tabular-nums">Nº {a.numero}</span>
                              <span className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${ALERTA_TIPO_STYLE[a.tipo] ?? ''}`}>{a.tipo}</span>
                              {inc && (
                                onNavigate ? (
                                  <button
                                    onClick={() => onNavigate('incidentes-registro')}
                                    title="Abrir a tela de Incidentes"
                                    className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 hover:text-white"
                                  >
                                    <Link2 size={10} /> Incidente {inc.numero}
                                  </button>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                                    <Link2 size={10} /> Incidente {inc.numero}
                                  </span>
                                )
                              )}
                              {docs.length === 0 && (
                                <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-500">
                                  <FileX size={10} /> Sem documento
                                </span>
                              )}
                            </div>
                            <p className="text-sm font-medium text-slate-100 leading-snug">{a.titulo}</p>
                            <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-500">
                              <span className="inline-flex items-center gap-1"><CalendarDays size={11} />{fmtDate(a.data_emissao)}</span>
                              <span>{a.emissor}</span>
                            </div>
                            {a.observacoes && <p className="text-xs text-slate-500 mt-1.5 whitespace-pre-wrap">{a.observacoes}</p>}

                            {temTexto && (
                              <button
                                onClick={() => toggle(a.id)}
                                aria-expanded={aberto}
                                className="mt-2 inline-flex items-center gap-1 text-xs text-amber-300 hover:text-amber-200"
                              >
                                {aberto ? <><ChevronUp size={12} /> Ocultar conteúdo</> : <><ChevronDown size={12} /> Ver conteúdo do alerta</>}
                              </button>
                            )}
                            {aberto && (
                              <div className="mt-3 space-y-3 border-t border-slate-800/60 pt-3">
                                {a.descricao && (
                                  <div>
                                    <p className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold mb-1">Descrição do evento</p>
                                    <p className="text-xs text-slate-300 whitespace-pre-wrap">{a.descricao}</p>
                                  </div>
                                )}
                                <Lista titulo="Causas imediatas" texto={a.causas_imediatas} />
                                <Lista titulo="Recomendações de QSMS" texto={a.recomendacoes} />
                                <Lista titulo="Recomendações adicionais" texto={a.recomendacoes_adicionais} />
                                <Lista titulo="Impactos e riscos" texto={a.impactos_riscos} />
                              </div>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {docs.map(d => (
                              <button
                                key={d.id}
                                onClick={() => void abrirArquivo(d.storage_path)}
                                title={d.nome}
                                aria-label={`Abrir alerta ${a.numero}`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-200 text-xs font-medium transition-colors"
                              >
                                <ExternalLink size={13} /> Abrir alerta
                              </button>
                            ))}
                            <button
                              onClick={() => setModal({ editing: a, incidenteBase: null })}
                              className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
                              title="Editar"
                              aria-label={`Editar alerta ${a.numero}`}
                            >
                              <Edit2 size={14} />
                            </button>
                            <button
                              onClick={() => void removerAlerta(a)}
                              className="p-1.5 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
                              title="Remover"
                              aria-label={`Remover alerta ${a.numero}`}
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
        </div>
      )}

      {modal && (
        <AlertaSmsModal
          key={modal.editing?.id ?? modal.incidenteBase?.id ?? 'novo'}
          editing={modal.editing}
          incidenteBase={modal.incidenteBase}
          incidentes={incidentes}
          alertas={alertas}
          onClose={() => { setModal(null); void loadAll(true); }}
          onSaved={aoSalvar}
        />
      )}
    </div>
  );
}
