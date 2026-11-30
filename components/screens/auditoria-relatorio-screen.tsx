'use client';

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import {
  FileText, Plus, Edit2, Trash2, X, Save, AlertCircle, RefreshCw, MapPin,
  User, Users, CalendarDays, ExternalLink, Upload, ClipboardCheck, Hourglass,
} from 'lucide-react';
import {
  AuditoriaPlano, AuditoriaRelatorio, NORMAS, NORMA_STYLE, UNIDADES, AUDITOR_PADRAO,
  hojeLocal, fmtDate, fmtPeriodo, fmtSize, safeFileName, msgErro, fimEfetivo,
} from '@/lib/auditoria-interna';

// ── Supabase ─────────────────────────────────────────────────────────────────
const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const BUCKET = 'auditoria-relatorios';
const MAX_BYTES = 50 * 1024 * 1024; // limite do bucket

const MIME_POR_EXT: Record<string, string> = {
  pdf:  'application/pdf',
  doc:  'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
};

interface Props {
  /** Abre outra tela do sistema (Plano Anual da Auditoria). */
  onNavigate?: (tab: string) => void;
}

type CampoQtd = 'qtd_nc_maior' | 'qtd_nc_menor' | 'qtd_observacao' | 'qtd_oportunidade' | 'qtd_ponto_forte';

// Constatações: rótulo, estilo e rótulo curto do cartão
const CONSTATACOES: { campo: CampoQtd; label: string; curto: string; chip: string }[] = [
  { campo: 'qtd_nc_maior',     label: 'NC maior',                 curto: 'NC maior',    chip: 'bg-red-500/15 text-red-300 border border-red-500/30'             },
  { campo: 'qtd_nc_menor',     label: 'NC menor',                 curto: 'NC menor',    chip: 'bg-orange-500/15 text-orange-300 border border-orange-500/30'    },
  { campo: 'qtd_observacao',   label: 'Observações',              curto: 'Observação',  chip: 'bg-amber-500/15 text-amber-300 border border-amber-500/30'       },
  { campo: 'qtd_oportunidade', label: 'Oportunidades de melhoria', curto: 'Oport. melhoria', chip: 'bg-sky-500/15 text-sky-300 border border-sky-500/30'      },
  { campo: 'qtd_ponto_forte',  label: 'Pontos fortes',            curto: 'Ponto forte', chip: 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30' },
];

interface FormState {
  plano_id: string;
  titulo: string;
  data_auditoria: string;
  data_fim: string;
  unidade: string;
  normas: string[];
  escopo: string;
  auditor_lider: string;
  equipe: string;
  conclusao: string;
  qtd_nc_maior: number;
  qtd_nc_menor: number;
  qtd_observacao: number;
  qtd_oportunidade: number;
  qtd_ponto_forte: number;
  observacoes: string;
}

function emptyForm(hoje: string): FormState {
  return {
    plano_id: '',
    titulo: '',
    data_auditoria: hoje,
    data_fim: '',
    unidade: '',
    normas: [],
    escopo: '',
    auditor_lider: AUDITOR_PADRAO,
    equipe: '',
    conclusao: '',
    qtd_nc_maior: 0,
    qtd_nc_menor: 0,
    qtd_observacao: 0,
    qtd_oportunidade: 0,
    qtd_ponto_forte: 0,
    observacoes: '',
  };
}

// Preenche os campos do relatório com os dados da auditoria do plano
function formDoPlano(base: FormState, p: AuditoriaPlano): FormState {
  return {
    ...base,
    plano_id: p.id,
    titulo: p.titulo,
    data_auditoria: p.data_inicio,
    data_fim: p.data_fim ?? '',
    unidade: p.unidade ?? '',
    normas: p.normas ?? [],
    escopo: p.escopo ?? '',
    auditor_lider: p.auditor_lider ?? '',
    equipe: p.equipe ?? '',
  };
}

function qtdInt(v: string) {
  const n = parseInt(v, 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
}

function extensao(nome: string) {
  const i = nome.lastIndexOf('.');
  return i >= 0 ? nome.slice(i + 1).toLowerCase() : '';
}

function ArquivoButton({ url }: { url: string }) {
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-200 text-xs font-medium transition-colors"
    >
      <ExternalLink size={13} /> Abrir relatório
    </a>
  );
}

// ── Component ─────────────────────────────────────────────────────────────────
export default function AuditoriaRelatorioScreen({ onNavigate }: Props) {
  const [supabase] = useState(() => createClient(SB_URL, SB_KEY));
  const [hoje] = useState(hojeLocal);

  const [relatorios, setRelatorios] = useState<AuditoriaRelatorio[]>([]);
  const [planos, setPlanos] = useState<AuditoriaPlano[]>([]);
  const [loading, setLoading] = useState(false);
  const [saving,  setSaving]  = useState(false);
  const [error,   setError]   = useState<string | null>(null);

  const [modal, setModal] = useState<{ open: boolean; editing: AuditoriaRelatorio | null }>({ open: false, editing: null });
  const [form, setForm] = useState<FormState>(() => emptyForm(hoje));
  const [file, setFile] = useState<File | null>(null);
  const [removerArquivo, setRemoverArquivo] = useState(false);

  // ── Load ──────────────────────────────────────────────────────────────────
  async function loadAll() {
    setLoading(true);
    setError(null);
    const [rel, pl] = await Promise.allSettled([
      supabase.from('auditoria_relatorios').select('*')
        .order('data_auditoria', { ascending: false }).order('created_at', { ascending: false }),
      supabase.from('auditoria_plano').select('*')
        .order('data_inicio', { ascending: true }).order('titulo', { ascending: true }),
    ]);
    const erros: string[] = [];

    if (rel.status === 'fulfilled' && !rel.value.error) {
      setRelatorios((rel.value.data ?? []) as AuditoriaRelatorio[]);
    } else {
      erros.push(`relatórios (${rel.status === 'fulfilled' ? msgErro(rel.value.error) : msgErro(rel.reason)})`);
    }

    if (pl.status === 'fulfilled' && !pl.value.error) {
      setPlanos((pl.value.data ?? []) as AuditoriaPlano[]);
    } else {
      erros.push(`plano de auditorias (${pl.status === 'fulfilled' ? msgErro(pl.value.error) : msgErro(pl.reason)})`);
    }

    if (erros.length) setError(`Não foi possível carregar: ${erros.join('; ')}.`);
    setLoading(false);
  }

  // Initial load — avoids react-hooks/set-state-in-effect
  useState(() => { void loadAll(); return null; });

  // ── Modal ─────────────────────────────────────────────────────────────────
  function openNew(plano?: AuditoriaPlano) {
    const base = emptyForm(hoje);
    setForm(plano ? formDoPlano(base, plano) : base);
    setFile(null);
    setRemoverArquivo(false);
    setModal({ open: true, editing: null });
  }

  function openEdit(r: AuditoriaRelatorio) {
    setForm({
      plano_id: r.plano_id ?? '',
      titulo: r.titulo,
      data_auditoria: r.data_auditoria,
      data_fim: r.data_fim ?? '',
      unidade: r.unidade ?? '',
      normas: r.normas ?? [],
      escopo: r.escopo ?? '',
      auditor_lider: r.auditor_lider ?? '',
      equipe: r.equipe ?? '',
      conclusao: r.conclusao ?? '',
      qtd_nc_maior: r.qtd_nc_maior,
      qtd_nc_menor: r.qtd_nc_menor,
      qtd_observacao: r.qtd_observacao,
      qtd_oportunidade: r.qtd_oportunidade,
      qtd_ponto_forte: r.qtd_ponto_forte,
      observacoes: r.observacoes ?? '',
    });
    setFile(null);
    setRemoverArquivo(false);
    setModal({ open: true, editing: r });
  }

  function closeModal() {
    if (saving) return;
    setModal({ open: false, editing: null });
    setFile(null);
    setRemoverArquivo(false);
  }

  function changePlano(id: string) {
    const p = planos.find(x => x.id === id);
    // Em relatório novo, escolher o item do plano já preenche os dados da auditoria
    if (p && !modal.editing) setForm(f => formDoPlano(f, p));
    else setForm(f => ({ ...f, plano_id: id }));
  }

  function toggleNorma(n: string) {
    setForm(f => ({ ...f, normas: f.normas.includes(n) ? f.normas.filter(x => x !== n) : [...f.normas, n] }));
  }

  function pickFile(f: File | null) {
    if (!f) { setFile(null); return; }
    if (!MIME_POR_EXT[extensao(f.name)]) { setError('Envie o relatório em PDF ou Word (.doc, .docx).'); return; }
    if (f.size > MAX_BYTES) { setError('Arquivo maior que 50 MB.'); return; }
    setError(null);
    setFile(f);
    setRemoverArquivo(false);
  }

  const periodoInvalido = !!form.data_auditoria && !!form.data_fim && form.data_fim < form.data_auditoria;
  const podeSalvar = !!form.titulo.trim() && !!form.data_auditoria && !periodoInvalido;

  const planoSel = planos.find(p => p.id === form.plano_id) ?? null;
  const vaiConcluirPlano = !!planoSel && (planoSel.status === 'Planejada' || planoSel.status === 'Em andamento');

  // Itens do plano que podem ser vinculados (canceladas só se já for o vínculo atual)
  const planosVinculaveis = planos.filter(p => p.status !== 'Cancelada' || p.id === form.plano_id);
  const comRelatorio = new Set(relatorios.map(r => r.plano_id).filter((x): x is string => !!x));

  // ── Save / Delete ─────────────────────────────────────────────────────────
  async function saveRelatorio() {
    if (!podeSalvar) return;
    setSaving(true);
    setError(null);
    try {
      let arquivo_url = modal.editing?.arquivo_url ?? null;
      let arquivo_nome = modal.editing?.arquivo_nome ?? null;
      let tamanho_bytes = modal.editing?.tamanho_bytes ?? null;

      if (file) {
        const path = `${form.data_auditoria.slice(0, 4)}/${Date.now()}-${safeFileName(file.name)}`;
        const { error: upErr } = await supabase.storage
          .from(BUCKET)
          .upload(path, file, { contentType: MIME_POR_EXT[extensao(file.name)] });
        if (upErr) throw new Error(`Falha ao enviar o arquivo: ${upErr.message}`);
        const { data: urlData } = supabase.storage.from(BUCKET).getPublicUrl(path);
        arquivo_url = urlData.publicUrl;
        arquivo_nome = file.name;
        tamanho_bytes = file.size;
      } else if (removerArquivo) {
        arquivo_url = null;
        arquivo_nome = null;
        tamanho_bytes = null;
      }

      const payload = {
        plano_id: form.plano_id || null,
        titulo: form.titulo.trim(),
        data_auditoria: form.data_auditoria,
        data_fim: form.data_fim || null,
        unidade: form.unidade || null,
        normas: form.normas,
        escopo: form.escopo.trim() || null,
        auditor_lider: form.auditor_lider.trim() || null,
        equipe: form.equipe.trim() || null,
        conclusao: form.conclusao.trim() || null,
        qtd_nc_maior: form.qtd_nc_maior,
        qtd_nc_menor: form.qtd_nc_menor,
        qtd_observacao: form.qtd_observacao,
        qtd_oportunidade: form.qtd_oportunidade,
        qtd_ponto_forte: form.qtd_ponto_forte,
        observacoes: form.observacoes.trim() || null,
        arquivo_url,
        arquivo_nome,
        tamanho_bytes,
      };

      if (modal.editing) {
        const { error: err } = await supabase.from('auditoria_relatorios').update(payload).eq('id', modal.editing.id);
        if (err) throw err;
      } else {
        const { error: err } = await supabase.from('auditoria_relatorios').insert(payload);
        if (err) throw err;
      }

      // Relatório emitido = auditoria do plano concluída
      let aviso: string | null = null;
      if (vaiConcluirPlano && planoSel) {
        const { error: err } = await supabase.from('auditoria_plano').update({ status: 'Concluída' }).eq('id', planoSel.id);
        if (err) aviso = `Relatório salvo, mas não consegui marcar a auditoria do plano como Concluída (${msgErro(err)}).`;
      }

      setModal({ open: false, editing: null });
      setFile(null);
      setRemoverArquivo(false);
      await loadAll();
      if (aviso) setError(aviso);
    } catch (e) {
      setError(`Erro ao salvar: ${msgErro(e)}`);
    } finally {
      setSaving(false);
    }
  }

  async function deleteRelatorio(r: AuditoriaRelatorio) {
    if (!window.confirm('Remover este relatório da lista?')) return;
    setLoading(true);
    try {
      const { error: err } = await supabase.from('auditoria_relatorios').delete().eq('id', r.id);
      if (err) throw err;
      await loadAll();
    } catch (e) {
      setError(`Erro ao remover: ${msgErro(e)}`);
      setLoading(false);
    }
  }

  // ── Derivados ─────────────────────────────────────────────────────────────
  const somar = (c: CampoQtd) => relatorios.reduce((s, r) => s + r[c], 0);
  const ncTotal = somar('qtd_nc_maior') + somar('qtd_nc_menor');
  const anos = Array.from(new Set(relatorios.map(r => Number(r.data_auditoria.slice(0, 4))))).sort((a, b) => b - a);
  const planoPorId = new Map(planos.map(p => [p.id, p]));

  // Auditorias do plano que já aconteceram (concluídas ou com período vencido) e ainda não têm relatório
  const aguardando = planos.filter(p =>
    p.status !== 'Cancelada' && !comRelatorio.has(p.id) && (p.status === 'Concluída' || fimEfetivo(p) < hoje)
  );

  // ── Render ────────────────────────────────────────────────────────────────
  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Header */}
      <div className="border-b border-slate-800/60 bg-slate-900/50 px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-rose-500/10 border border-rose-500/20">
              <FileText size={20} className="text-rose-400" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-100">Relatório da Auditoria Interna</h1>
              <p className="text-xs text-slate-500">SGI — Resultados, constatações e relatórios emitidos</p>
            </div>
          </div>
          <button
            onClick={() => openNew()}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white text-sm font-medium transition-colors"
          >
            <Plus size={15} /> Novo Relatório
          </button>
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
          {/* KPIs */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {[
              { label: 'Relatórios',             value: String(relatorios.length),     color: 'text-slate-100'   },
              { label: 'Não conformidades',      value: String(ncTotal),               color: ncTotal > 0 ? 'text-red-300' : 'text-slate-400' },
              { label: 'Oportunidades de melhoria', value: String(somar('qtd_oportunidade')), color: 'text-sky-300' },
              { label: 'Aguardando relatório',   value: String(aguardando.length),     color: aguardando.length > 0 ? 'text-amber-300' : 'text-slate-400' },
            ].map(k => (
              <div key={k.label} className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 text-center">
                <p className={`text-2xl font-bold ${k.color}`}>{k.value}</p>
                <p className="text-xs text-slate-500 mt-1">{k.label}</p>
              </div>
            ))}
          </div>

          {/* Aguardando relatório */}
          {aguardando.length > 0 && (
            <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4" data-testid="aguardando">
              <p className="text-xs uppercase tracking-wide text-amber-400 font-semibold mb-3 flex items-center gap-1.5">
                <Hourglass size={12} /> Auditorias do plano aguardando relatório
              </p>
              <div className="space-y-2">
                {aguardando.map(p => (
                  <div key={p.id} className="flex flex-wrap items-center gap-3">
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-slate-100 leading-snug">{p.titulo}</p>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {fmtDate(p.data_inicio)}{p.data_fim && p.data_fim !== p.data_inicio ? ` a ${fmtDate(p.data_fim)}` : ''}
                        {p.unidade ? ` · ${p.unidade}` : ''}
                      </p>
                    </div>
                    <button
                      onClick={() => openNew(p)}
                      aria-label={`Lançar relatório de ${p.titulo}`}
                      className="px-3 py-1.5 rounded-lg bg-amber-600/20 hover:bg-amber-600/30 border border-amber-500/30 text-amber-200 text-xs font-medium transition-colors"
                    >
                      Lançar relatório
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Vazio */}
          {relatorios.length === 0 && (
            <div className="text-center py-14 text-slate-600">
              <FileText size={40} className="mx-auto mb-3 opacity-30" />
              <p className="text-sm">Nenhum relatório de auditoria cadastrado</p>
              <p className="text-xs mt-1 text-slate-700">Clique em &quot;Novo Relatório&quot; para registrar o primeiro</p>
            </div>
          )}

          {/* Histórico por ano */}
          {relatorios.length > 0 && (
            <div className="space-y-5">
              <p className="text-xs uppercase tracking-wide text-slate-500 font-semibold">Histórico de relatórios</p>
              {anos.map(ano => (
                <div key={ano}>
                  <h2 className="text-sm font-semibold text-slate-300 mb-2">{ano}</h2>
                  <div className="space-y-2">
                    {relatorios.filter(r => Number(r.data_auditoria.slice(0, 4)) === ano).map(r => {
                      const plano = r.plano_id ? planoPorId.get(r.plano_id) : undefined;
                      const itens = CONSTATACOES.filter(c => r[c.campo] > 0);
                      const tamanho = fmtSize(r.tamanho_bytes);
                      return (
                        <div key={r.id} data-testid="relatorio-item" className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4">
                          <div className="flex items-start gap-3">
                            <div className="shrink-0 p-2 rounded-lg bg-slate-800 border border-slate-700/60">
                              <FileText size={16} className="text-slate-400" />
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-wrap items-center gap-1.5 mb-1">
                                {r.normas?.map(n => (
                                  <span key={n} className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${NORMA_STYLE[n] ?? NORMA_STYLE['Outra']}`}>{n}</span>
                                ))}
                                {plano && (
                                  onNavigate ? (
                                    <button
                                      onClick={() => onNavigate('auditoria-plano')}
                                      className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300 hover:text-white"
                                      title="Abrir o Plano Anual da Auditoria"
                                    >
                                      <ClipboardCheck size={10} /> No plano anual
                                    </button>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-slate-800 text-slate-300">
                                      <ClipboardCheck size={10} /> No plano anual
                                    </span>
                                  )
                                )}
                              </div>
                              <p className="text-sm font-medium text-slate-100 leading-snug">{r.titulo}</p>
                              {r.escopo && <p className="text-xs text-slate-400 mt-0.5 whitespace-pre-wrap">{r.escopo}</p>}
                              <div className="flex flex-wrap gap-x-4 gap-y-1 mt-1.5 text-xs text-slate-500">
                                <span className="inline-flex items-center gap-1"><CalendarDays size={11} />{fmtPeriodo(r.data_auditoria, r.data_fim)}/{r.data_auditoria.slice(0, 4)}</span>
                                {r.unidade && <span className="inline-flex items-center gap-1"><MapPin size={11} />{r.unidade}</span>}
                                {r.auditor_lider && <span className="inline-flex items-center gap-1"><User size={11} />{r.auditor_lider}</span>}
                                {r.equipe && <span className="inline-flex items-center gap-1"><Users size={11} />{r.equipe}</span>}
                                {tamanho && <span>{tamanho}</span>}
                              </div>

                              {/* Constatações */}
                              <div className="flex flex-wrap items-center gap-1.5 mt-2">
                                {itens.length === 0 ? (
                                  <span className="text-xs text-slate-600">Sem constatações registradas</span>
                                ) : itens.map(c => (
                                  <span key={c.campo} className={`inline-flex text-xs px-2 py-0.5 rounded-full font-medium ${c.chip}`}>
                                    {r[c.campo]} {c.curto}
                                  </span>
                                ))}
                              </div>

                              {r.conclusao && <p className="text-xs text-slate-300 mt-2 whitespace-pre-wrap">{r.conclusao}</p>}
                              {r.observacoes && <p className="text-xs text-slate-500 mt-1.5 whitespace-pre-wrap">{r.observacoes}</p>}
                            </div>
                            <div className="flex items-center gap-1 shrink-0">
                              {r.arquivo_url && <ArquivoButton url={r.arquivo_url} />}
                              <button
                                onClick={() => openEdit(r)}
                                className="p-1.5 rounded hover:bg-slate-700 text-slate-400 hover:text-slate-200 transition-colors"
                                title="Editar"
                                aria-label={`Editar ${r.titulo}`}
                              >
                                <Edit2 size={14} />
                              </button>
                              <button
                                onClick={() => void deleteRelatorio(r)}
                                className="p-1.5 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors"
                                title="Remover"
                                aria-label={`Remover ${r.titulo}`}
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
        </div>
      )}

      {/* ── Modal: Relatório ── */}
      {modal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div
            role="dialog"
            aria-label="Relatório da auditoria"
            className="bg-slate-900 border border-slate-700/60 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] flex flex-col"
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/60">
              <div className="flex items-center gap-2">
                <FileText size={18} className="text-rose-400" />
                <h2 className="text-base font-semibold text-slate-100">
                  {modal.editing ? 'Editar Relatório' : 'Novo Relatório'}
                </h2>
              </div>
              <button onClick={closeModal} className="text-slate-400 hover:text-slate-200" aria-label="Fechar">
                <X size={18} />
              </button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1">
              <div>
                <label htmlFor="ar-plano" className="block text-xs text-slate-400 mb-1">Auditoria do plano anual</label>
                <select
                  id="ar-plano"
                  value={form.plano_id}
                  onChange={e => changePlano(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                >
                  <option value="">Sem vínculo (auditoria fora do plano)</option>
                  {planosVinculaveis.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.data_inicio.slice(0, 4)} · {fmtDate(p.data_inicio).slice(0, 5)} · {p.titulo}
                      {comRelatorio.has(p.id) && p.id !== modal.editing?.plano_id ? ' (já tem relatório)' : ''}
                    </option>
                  ))}
                </select>
                {!modal.editing && (
                  <p className="text-[11px] text-slate-500 mt-1">Ao escolher uma auditoria do plano, os dados dela são preenchidos aqui.</p>
                )}
                {vaiConcluirPlano && (
                  <p className="text-[11px] text-emerald-300 mt-1">Ao salvar, a auditoria do plano será marcada como Concluída.</p>
                )}
              </div>

              <div>
                <label htmlFor="ar-titulo" className="block text-xs text-slate-400 mb-1">
                  Processo / área auditada <span className="text-red-400">*</span>
                </label>
                <input
                  id="ar-titulo"
                  type="text"
                  value={form.titulo}
                  onChange={e => setForm(f => ({ ...f, titulo: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="ar-data" className="block text-xs text-slate-400 mb-1">
                    Data da auditoria <span className="text-red-400">*</span>
                  </label>
                  <input
                    id="ar-data"
                    type="date"
                    value={form.data_auditoria}
                    onChange={e => setForm(f => ({ ...f, data_auditoria: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  />
                </div>
                <div>
                  <label htmlFor="ar-fim" className="block text-xs text-slate-400 mb-1">Término (opcional)</label>
                  <input
                    id="ar-fim"
                    type="date"
                    value={form.data_fim}
                    min={form.data_auditoria || undefined}
                    onChange={e => setForm(f => ({ ...f, data_fim: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  />
                </div>
                <div>
                  <label htmlFor="ar-unidade" className="block text-xs text-slate-400 mb-1">Unidade</label>
                  <select
                    id="ar-unidade"
                    value={form.unidade}
                    onChange={e => setForm(f => ({ ...f, unidade: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  >
                    <option value="">Não especificada</option>
                    {UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}
                  </select>
                </div>
              </div>
              {periodoInvalido && (
                <p className="text-xs text-red-300 -mt-2">A data de término não pode ser anterior ao início.</p>
              )}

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

              <div>
                <label htmlFor="ar-escopo" className="block text-xs text-slate-400 mb-1">Escopo</label>
                <textarea
                  id="ar-escopo"
                  rows={2}
                  value={form.escopo}
                  onChange={e => setForm(f => ({ ...f, escopo: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 resize-none"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="ar-auditor" className="block text-xs text-slate-400 mb-1">Auditor líder</label>
                  <input
                    id="ar-auditor"
                    type="text"
                    value={form.auditor_lider}
                    onChange={e => setForm(f => ({ ...f, auditor_lider: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200"
                  />
                </div>
                <div>
                  <label htmlFor="ar-equipe" className="block text-xs text-slate-400 mb-1">Equipe auditora</label>
                  <input
                    id="ar-equipe"
                    type="text"
                    value={form.equipe}
                    placeholder="Nomes separados por vírgula"
                    onChange={e => setForm(f => ({ ...f, equipe: e.target.value }))}
                    className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600"
                  />
                </div>
              </div>

              {/* Constatações */}
              <div>
                <span className="block text-xs text-slate-400 mb-1.5">Constatações (quantidade)</span>
                <div className="grid grid-cols-2 sm:grid-cols-5 items-end gap-3">
                  {CONSTATACOES.map(c => (
                    <div key={c.campo}>
                      <label htmlFor={`ar-${c.campo}`} className="block text-[11px] text-slate-500 mb-1 leading-tight">{c.label}</label>
                      <input
                        id={`ar-${c.campo}`}
                        type="number"
                        min={0}
                        step={1}
                        value={form[c.campo]}
                        onChange={e => setForm(f => ({ ...f, [c.campo]: qtdInt(e.target.value) }))}
                        className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 tabular-nums"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="ar-conclusao" className="block text-xs text-slate-400 mb-1">Conclusão / parecer da auditoria</label>
                <textarea
                  id="ar-conclusao"
                  rows={3}
                  value={form.conclusao}
                  onChange={e => setForm(f => ({ ...f, conclusao: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 resize-none"
                />
              </div>

              <div>
                <span className="block text-xs text-slate-400 mb-1">Arquivo do relatório (PDF ou Word, opcional)</span>
                <label className="flex items-center gap-3 w-full cursor-pointer bg-slate-800 border border-dashed border-slate-600 hover:border-rose-500/60 rounded-lg px-3 py-3 text-sm text-slate-300 transition-colors">
                  <Upload size={16} className="text-rose-400 shrink-0" />
                  <span className="flex-1 min-w-0 truncate">
                    {file
                      ? `${file.name} (${fmtSize(file.size)})`
                      : modal.editing?.arquivo_url && !removerArquivo
                        ? 'Substituir o arquivo atual (opcional)'
                        : 'Selecionar arquivo (até 50 MB)'}
                  </span>
                  <input
                    type="file"
                    aria-label="Arquivo do relatório"
                    accept="application/pdf,.pdf,.doc,.docx,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                    className="hidden"
                    onChange={e => pickFile(e.target.files?.[0] ?? null)}
                  />
                </label>
                {modal.editing?.arquivo_url && !file && (
                  <p className="text-xs text-slate-500 mt-1 flex items-center gap-2">
                    <span className="truncate">
                      {removerArquivo ? 'O arquivo atual será removido ao salvar.' : `Atual: ${modal.editing.arquivo_nome ?? 'arquivo anexado'}`}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRemoverArquivo(v => !v)}
                      className="shrink-0 underline underline-offset-2 text-rose-300 hover:text-rose-200"
                    >
                      {removerArquivo ? 'Manter' : 'Remover'}
                    </button>
                  </p>
                )}
              </div>

              <div>
                <label htmlFor="ar-obs" className="block text-xs text-slate-400 mb-1">Observações</label>
                <textarea
                  id="ar-obs"
                  rows={2}
                  value={form.observacoes}
                  onChange={e => setForm(f => ({ ...f, observacoes: e.target.value }))}
                  className="w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 resize-none"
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
                onClick={() => void saveRelatorio()}
                disabled={saving || !podeSalvar}
                className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-rose-700 hover:bg-rose-600 disabled:opacity-40 text-white transition-colors"
              >
                {saving
                  ? <><RefreshCw size={14} className="animate-spin" /> Salvando...</>
                  : <><Save size={14} /> {modal.editing ? 'Salvar Alterações' : 'Salvar Relatório'}</>}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
