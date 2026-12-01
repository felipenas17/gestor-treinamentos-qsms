'use client';

import { Fragment, useState } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  Stethoscope, Plus, Edit2, Trash2, X, Save, AlertCircle, RefreshCw, ChevronDown, ChevronUp,
  Paperclip, Upload, ExternalLink, FileText, Users, Info,
} from 'lucide-react';
import {
  Sesmt, SesmtEvidencia, BUCKET_SESMT, GRAUS_RISCO, OBRIGATORIEDADE_SESMT, GR_DESCRICAO, GR_STYLE,
  CNAE_RE, mascaraCnae, mascaraCnpj, cnpjValido, sesmtAplicavel, faltamParaSesmt,
  faixaSesmt, acimaDoQuadro, profissionaisExigidos,
} from '@/lib/sesmt';
import { SITE_NOME, MIME_POR_EXT, ACCEPT_ANEXOS, extensao } from '@/lib/incidentes';
import { hojeLocal, fmtDate, fmtSize, safeFileName, msgErro } from '@/lib/auditoria-interna';
import { validarAnexo } from '@/components/screens/sms-anexos-panel';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const URL_VALIDADE_S = 60 * 60; // links assinados valem 1 hora

interface Props {
  onToast?: (msg: string, type?: 'success' | 'error') => void;
}

interface FormState {
  estabelecimento: string;
  cnpj: string;
  cnae: string;
  cnae_descricao: string;
  grau_risco: string;
  num_funcionarios: string;
  data_referencia: string;
  observacoes: string;
}

const CAMPO = 'w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600';

/** Envia um arquivo para o bucket e grava o registro em sesmt_evidencias (desfaz o envio se o registro falhar). */
async function enviarEvidencia(supabase: SupabaseClient, dimensionamentoId: string, file: File) {
  const path = `${dimensionamentoId}/${crypto.randomUUID().slice(0, 8)}-${safeFileName(file.name)}`;
  const mime = MIME_POR_EXT[extensao(file.name)];
  const { error: up } = await supabase.storage.from(BUCKET_SESMT).upload(path, file, { contentType: mime });
  if (up) throw new Error(`Falha ao enviar "${file.name}": ${up.message}`);
  const { error: ins } = await supabase.from('sesmt_evidencias').insert({
    dimensionamento_id: dimensionamentoId, nome: file.name, storage_path: path, mime, tamanho_bytes: file.size,
  });
  if (ins) {
    // não deixa arquivo órfão no bucket se o registro não foi gravado
    await supabase.storage.from(BUCKET_SESMT).remove([path]);
    throw ins;
  }
}

function formVazio(): FormState {
  return {
    estabelecimento: '', cnpj: '', cnae: '', cnae_descricao: '', grau_risco: '', num_funcionarios: '',
    data_referencia: hojeLocal(), observacoes: '',
  };
}

function formDe(s: Sesmt): FormState {
  return {
    estabelecimento: s.estabelecimento,
    cnpj: s.cnpj ?? '',
    cnae: s.cnae,
    cnae_descricao: s.cnae_descricao ?? '',
    grau_risco: String(s.grau_risco),
    num_funcionarios: String(s.num_funcionarios),
    data_referencia: s.data_referencia,
    observacoes: s.observacoes ?? '',
  };
}

function Aplicavel({ s }: { s: Pick<Sesmt, 'grau_risco' | 'num_funcionarios' | 'aplicavel'> }) {
  if (s.aplicavel) {
    return (
      <div data-testid="sesmt-aplicavel">
        <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-amber-500/15 text-amber-300 border border-amber-500/30">Sim</span>
        <p className="text-[11px] text-slate-500 mt-0.5">SESMT exigido</p>
      </div>
    );
  }
  const falta = faltamParaSesmt(s.grau_risco, s.num_funcionarios);
  return (
    <div data-testid="sesmt-aplicavel">
      <span className="inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-700/40 text-slate-300 border border-slate-600/40">Não</span>
      <p className="text-[11px] text-slate-500 mt-0.5">faltam {falta} p/ exigir</p>
    </div>
  );
}

export default function SesmtScreen({ onToast }: Props) {
  const [supabase] = useState(() => createClient(SB_URL, SB_KEY));

  const [linhas, setLinhas] = useState<Sesmt[]>([]);
  const [evidencias, setEvidencias] = useState<SesmtEvidencia[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [colaboradores, setColaboradores] = useState<number | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [abertos, setAbertos] = useState<Set<string>>(new Set());
  const [modal, setModal] = useState<{ editing: Sesmt | null } | null>(null);
  const [form, setForm] = useState<FormState>(formVazio);
  const [formErro, setFormErro] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [enviandoId, setEnviandoId] = useState<string | null>(null);
  const [erroEvidencia, setErroEvidencia] = useState<{ id: string; msg: string } | null>(null);

  // silencioso = recarrega sem esconder a lista
  async function loadAll(silencioso = false) {
    if (!silencioso) setLoading(true);
    setError(null);
    const [dm, ev, em] = await Promise.allSettled([
      supabase.from('sesmt_dimensionamento').select('*').order('estabelecimento', { ascending: true }),
      supabase.from('sesmt_evidencias').select('*').order('created_at', { ascending: true }),
      supabase.from('employees').select('id', { count: 'exact', head: true }),
    ]);
    const erros: string[] = [];
    if (dm.status === 'fulfilled' && !dm.value.error) setLinhas((dm.value.data ?? []) as Sesmt[]);
    else erros.push(`dimensionamento (${dm.status === 'fulfilled' ? msgErro(dm.value.error) : msgErro(dm.reason)})`);

    if (ev.status === 'fulfilled' && !ev.value.error) {
      const lista = (ev.value.data ?? []) as SesmtEvidencia[];
      setEvidencias(lista);
      const mapa: Record<string, string> = {};
      if (lista.length) {
        const { data: assinadas, error: errUrl } = await supabase.storage
          .from(BUCKET_SESMT).createSignedUrls(lista.map(a => a.storage_path), URL_VALIDADE_S);
        if (errUrl) erros.push(`links dos arquivos (${msgErro(errUrl)})`);
        for (const s of assinadas ?? []) {
          if (s.path && s.signedUrl) mapa[s.path] = s.signedUrl;
        }
      }
      setUrls(mapa);
    } else erros.push(`evidências (${ev.status === 'fulfilled' ? msgErro(ev.value.error) : msgErro(ev.reason)})`);

    // nº de colaboradores cadastrados: só ajuda a preencher; se falhar, o campo continua manual
    if (em.status === 'fulfilled' && !em.value.error) setColaboradores(em.value.count ?? 0);

    if (erros.length) setError(`Não foi possível carregar: ${erros.join('; ')}.`);
    setLoading(false);
  }

  // Carga inicial — evita react-hooks/set-state-in-effect
  useState(() => { void loadAll(); return null; });

  const evidenciasDe = (id: string) => evidencias.filter(e => e.dimensionamento_id === id);
  const total = linhas.length;
  const totalAplicaveis = linhas.filter(l => l.aplicavel).length;
  const totalSemEvidencia = linhas.filter(l => evidenciasDe(l.id).length === 0).length;

  function alternar(id: string) {
    setAbertos(prev => {
      const novo = new Set(prev);
      if (novo.has(id)) novo.delete(id); else novo.add(id);
      return novo;
    });
  }

  function abrirNovo() {
    setForm(formVazio());
    setFormErro(null);
    setModal({ editing: null });
  }

  function abrirEdicao(s: Sesmt) {
    setForm(formDe(s));
    setFormErro(null);
    setModal({ editing: s });
  }

  function set<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm(f => ({ ...f, [k]: v }));
  }

  const grForm = Number(form.grau_risco);
  const nForm = form.num_funcionarios.trim() === '' ? NaN : Number(form.num_funcionarios);
  const nFormValido = Number.isInteger(nForm) && nForm >= 0;
  const grValido = (GRAUS_RISCO as readonly number[]).includes(grForm);
  const cnaeValido = CNAE_RE.test(form.cnae);
  const cnpjOk = form.cnpj.trim() === '' || cnpjValido(form.cnpj);
  const podeSalvar = !!form.estabelecimento.trim() && cnaeValido && grValido && nFormValido && !!form.data_referencia && cnpjOk;

  async function salvar() {
    if (!podeSalvar || !modal) return;
    setSaving(true);
    setFormErro(null);
    try {
      const payload = {
        estabelecimento: form.estabelecimento.trim(),
        cnpj: form.cnpj.trim() || null,
        cnae: form.cnae,
        cnae_descricao: form.cnae_descricao.trim() || null,
        grau_risco: grForm,
        num_funcionarios: nForm,
        data_referencia: form.data_referencia,
        observacoes: form.observacoes.trim() || null,
      };
      let idSalvo: string;
      if (modal.editing) {
        const { error: err } = await supabase.from('sesmt_dimensionamento').update(payload).eq('id', modal.editing.id);
        if (err) throw err;
        idSalvo = modal.editing.id;
      } else {
        const { data, error: err } = await supabase.from('sesmt_dimensionamento').insert(payload).select('id').single();
        if (err) throw err;
        idSalvo = (data as { id: string }).id;
      }
      const novo = !modal.editing;
      setModal(null);
      await loadAll(true);
      // estabelecimento novo: já abre a linha para anexar a evidência
      if (novo) setAbertos(prev => new Set(prev).add(idSalvo));
      onToast?.(novo ? '✓ Estabelecimento cadastrado' : '✓ Dimensionamento atualizado', 'success');
    } catch (e) {
      setFormErro(`Erro ao salvar: ${msgErro(e)}`);
    } finally {
      setSaving(false);
    }
  }

  async function excluir(s: Sesmt) {
    const arquivos = evidenciasDe(s.id);
    const aviso = arquivos.length
      ? `Excluir "${s.estabelecimento}" e os ${arquivos.length} arquivo(s) de evidência? Não dá para desfazer.`
      : `Excluir "${s.estabelecimento}"? Não dá para desfazer.`;
    if (!window.confirm(aviso)) return;
    try {
      if (arquivos.length) {
        const { error: rm } = await supabase.storage.from(BUCKET_SESMT).remove(arquivos.map(a => a.storage_path));
        if (rm) throw new Error(`Falha ao apagar os arquivos: ${rm.message}`);
      }
      const { error: err } = await supabase.from('sesmt_dimensionamento').delete().eq('id', s.id);
      if (err) throw err;
      await loadAll(true);
      onToast?.('Estabelecimento excluído', 'success');
    } catch (e) {
      onToast?.(`Erro ao excluir: ${msgErro(e)}`, 'error');
    }
  }

  async function anexar(s: Sesmt, files: FileList | null) {
    if (!files || files.length === 0) return;
    const lista = Array.from(files);
    const problema = lista.map(validarAnexo).find(m => m !== null);
    if (problema) { setErroEvidencia({ id: s.id, msg: problema }); return; }
    setEnviandoId(s.id);
    setErroEvidencia(null);
    let enviados = 0;
    try {
      for (const f of lista) {
        await enviarEvidencia(supabase, s.id, f);
        enviados += 1;
      }
    } catch (e) {
      setErroEvidencia({ id: s.id, msg: `Erro ao anexar: ${msgErro(e)}` });
    } finally {
      setEnviandoId(null);
      if (enviados > 0) {
        await loadAll(true);
        onToast?.(enviados === 1 ? '✓ Evidência anexada' : `✓ ${enviados} evidências anexadas`, 'success');
      }
    }
  }

  async function removerEvidencia(s: Sesmt, a: SesmtEvidencia) {
    if (!window.confirm(`Remover o arquivo "${a.nome}"?`)) return;
    setErroEvidencia(null);
    try {
      const { error: rm } = await supabase.storage.from(BUCKET_SESMT).remove([a.storage_path]);
      if (rm) throw new Error(`Falha ao apagar o arquivo: ${rm.message}`);
      const { error: err } = await supabase.from('sesmt_evidencias').delete().eq('id', a.id);
      if (err) throw err;
      await loadAll(true);
    } catch (e) {
      setErroEvidencia({ id: s.id, msg: `Erro ao remover: ${msgErro(e)}` });
    }
  }

  const minimo = grValido ? OBRIGATORIEDADE_SESMT[grForm] : null;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      {/* Cabeçalho */}
      <div className="border-b border-slate-800/60 bg-slate-900/50 px-6 py-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-teal-500/10 border border-teal-500/20">
              <Stethoscope size={20} className="text-teal-300" />
            </div>
            <div>
              <h1 className="text-lg font-semibold text-slate-100">SESMT — Dimensionamento</h1>
              <p className="text-xs text-slate-500">NR-4 · Anexo II · Portaria MTP nº 2.318/2022</p>
            </div>
          </div>
          <button
            type="button"
            onClick={abrirNovo}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 text-white text-sm font-medium transition-colors"
          >
            <Plus size={15} /> Novo estabelecimento
          </button>
        </div>
      </div>

      {error && (
        <div className="mx-6 mt-4 p-3 rounded-lg bg-red-500/10 border border-red-500/30 text-red-300 text-sm flex items-center gap-2">
          <AlertCircle size={15} className="shrink-0" /> <span className="min-w-0">{error}</span>
          <button type="button" onClick={() => setError(null)} className="ml-auto shrink-0" aria-label="Fechar aviso"><X size={14} /></button>
        </div>
      )}

      <div className="p-6 space-y-6">
        {/* Resumo */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[
            { id: 'sesmt-total', label: 'Estabelecimentos', value: total, color: 'text-slate-100' },
            { id: 'sesmt-total-aplicaveis', label: 'SESMT exigido', value: totalAplicaveis, color: totalAplicaveis > 0 ? 'text-amber-300' : 'text-slate-400' },
            { id: 'sesmt-total-sem-evidencia', label: 'Sem evidência anexada', value: totalSemEvidencia, color: totalSemEvidencia > 0 ? 'text-amber-300' : 'text-emerald-300' },
          ].map(k => (
            <div key={k.id} className="bg-slate-900/60 border border-slate-800/60 rounded-xl p-4 text-center">
              <p className={`text-2xl font-bold ${k.color}`} data-testid={k.id}>{k.value}</p>
              <p className="text-xs text-slate-500 mt-1">{k.label}</p>
            </div>
          ))}
        </div>

        {/* Regra */}
        <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl px-4 py-3 space-y-2" data-testid="sesmt-regra">
          <p className="text-xs text-slate-400">
            O SESMT passa a ser exigido a partir de um número mínimo de trabalhadores, que depende do <strong className="text-slate-200">grau de risco (GR)</strong> do CNAE:
          </p>
          <div className="flex flex-wrap gap-2">
            {GRAUS_RISCO.map(g => (
              <span key={g} className={`px-2.5 py-1 rounded-lg text-xs font-medium ${GR_STYLE[g]}`}>
                GR {g}: a partir de {OBRIGATORIEDADE_SESMT[g]}
              </span>
            ))}
          </div>
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Vale o maior grau de risco entre a atividade principal (CNAE do CNPJ) e a preponderante (a que mais emprega). Terceiros que trabalham de forma não eventual nas instalações entram na conta (NR-4, itens 4.5.1 e 4.5.2). O GR de cada CNAE está no Anexo I da NR-4.
          </p>
        </div>

      {/* Lista */}
      {loading && linhas.length === 0 ? (
        <div className="flex justify-center py-10"><RefreshCw size={18} className="text-slate-500 animate-spin" /></div>
      ) : linhas.length === 0 ? (
        <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl px-6 py-10 text-center" data-testid="sesmt-vazio">
          <Stethoscope size={28} className="mx-auto text-slate-600 mb-2" />
          <p className="text-sm text-slate-300 font-medium">Nenhum estabelecimento cadastrado</p>
          <p className="text-xs text-slate-500 mt-1">Cadastre cada base com o CNAE, o grau de risco e o nº de funcionários — o sistema diz se o SESMT é exigido.</p>
        </div>
      ) : (
        <div className="bg-slate-900/60 border border-slate-800/60 rounded-xl overflow-x-auto">
          <table className="w-full text-sm min-w-[820px]">
            <thead>
              <tr className="text-[11px] uppercase tracking-wide text-slate-500 border-b border-slate-800/60">
                <th className="px-4 py-3 text-left font-semibold">Estabelecimento</th>
                <th className="px-4 py-3 text-left font-semibold">CNAE</th>
                <th className="px-4 py-3 text-left font-semibold">GR</th>
                <th className="px-4 py-3 text-right font-semibold">Nº Func.</th>
                <th className="px-4 py-3 text-left font-semibold">Aplicável</th>
                <th className="px-4 py-3 text-left font-semibold">Evidência</th>
                <th className="px-4 py-3 text-right font-semibold">Ações</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map(s => {
                const ev = evidenciasDe(s.id);
                const aberto = abertos.has(s.id);
                const exigidos = s.aplicavel ? profissionaisExigidos(s.grau_risco, s.num_funcionarios) : [];
                const faixa = faixaSesmt(s.grau_risco, s.num_funcionarios);
                return (
                  <Fragment key={s.id}>
                    <tr data-testid="sesmt-linha" className="border-b border-slate-800/40 hover:bg-slate-800/30">
                      <td className="px-4 py-3">
                        <p className="font-medium text-slate-100">{s.estabelecimento}</p>
                        {s.cnpj && <p className="text-[11px] text-slate-500">{s.cnpj}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <p className="text-slate-200 font-mono text-xs">{s.cnae}</p>
                        {s.cnae_descricao && <p className="text-[11px] text-slate-500 max-w-[220px] truncate" title={s.cnae_descricao}>{s.cnae_descricao}</p>}
                      </td>
                      <td className="px-4 py-3">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${GR_STYLE[s.grau_risco]}`}>GR {s.grau_risco}</span>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <p className="text-slate-100 font-semibold">{s.num_funcionarios}</p>
                        <p className="text-[11px] text-slate-500">em {fmtDate(s.data_referencia)}</p>
                      </td>
                      <td className="px-4 py-3"><Aplicavel s={s} /></td>
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => alternar(s.id)}
                          aria-expanded={aberto}
                          data-testid="sesmt-evidencia"
                          className={`inline-flex items-center gap-1.5 text-xs font-medium ${ev.length ? 'text-teal-300 hover:text-teal-200' : 'text-amber-300 hover:text-amber-200'}`}
                        >
                          <Paperclip size={13} />
                          {ev.length ? `${ev.length} arquivo${ev.length > 1 ? 's' : ''}` : 'Falta evidência'}
                          {aberto ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
                        </button>
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-1">
                          <button type="button" onClick={() => abrirEdicao(s)} aria-label={`Editar ${s.estabelecimento}`} className="p-1.5 rounded-md text-slate-400 hover:text-slate-100 hover:bg-slate-700/50"><Edit2 size={14} /></button>
                          <button type="button" onClick={() => void excluir(s)} aria-label={`Excluir ${s.estabelecimento}`} className="p-1.5 rounded-md text-slate-400 hover:text-red-400 hover:bg-red-500/10"><Trash2 size={14} /></button>
                        </div>
                      </td>
                    </tr>
                    {aberto && (
                      <tr data-testid="sesmt-detalhe" className="border-b border-slate-800/40 bg-slate-950/40">
                        <td colSpan={7} className="px-4 py-4">
                          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                            {/* O que a NR-4 pede */}
                            <div className="space-y-2">
                              <p className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold">O que a NR-4 exige</p>
                              {!s.aplicavel && (
                                <p className="text-xs text-slate-300">
                                  Com {s.num_funcionarios} trabalhador(es) e GR {s.grau_risco}, o SESMT ainda não é exigido (mínimo: {OBRIGATORIEDADE_SESMT[s.grau_risco]}). Guarde aqui a evidência da contagem — por exemplo, a relação de empregados e terceiros e a classificação do CNAE.
                                </p>
                              )}
                              {s.aplicavel && acimaDoQuadro(s.num_funcionarios) && (
                                <p className="text-xs text-slate-300">Acima de 5.000 trabalhadores o Anexo II pede cálculo por grupo adicional; consulte o texto da NR-4.</p>
                              )}
                              {s.aplicavel && exigidos.length > 0 && (
                                <>
                                  <p className="text-xs text-slate-400">Faixa de {faixa?.rotulo} trabalhadores, GR {s.grau_risco}:</p>
                                  <ul className="space-y-0.5" data-testid="sesmt-exigidos">
                                    {exigidos.map(p => (
                                      <li key={p.chave} className="text-xs text-slate-300 flex gap-2">
                                        <span className="text-teal-400 shrink-0">•</span>
                                        <span>{p.qtd} {p.rotulo}</span>
                                      </li>
                                    ))}
                                  </ul>
                                </>
                              )}
                              {s.observacoes && (
                                <p className="text-xs text-slate-400 pt-1 whitespace-pre-line"><span className="text-slate-500">Observações: </span>{s.observacoes}</p>
                              )}
                            </div>

                            {/* Evidências */}
                            <div className="space-y-2">
                              <p className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold">Evidência</p>
                              {erroEvidencia?.id === s.id && <p className="text-xs text-red-300">{erroEvidencia.msg}</p>}
                              {ev.length === 0 && <p className="text-xs text-slate-500">Nenhum arquivo anexado.</p>}
                              {ev.map(a => (
                                <div key={a.id} data-testid="sesmt-arquivo" className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800/60 border border-slate-700/40">
                                  <FileText size={15} className="text-rose-400 shrink-0" />
                                  <div className="flex-1 min-w-0">
                                    <p className="text-xs text-slate-200 truncate" title={a.nome}>{a.nome}</p>
                                    <p className="text-[11px] text-slate-500">{fmtSize(a.tamanho_bytes)} · {fmtDate(a.created_at.slice(0, 10))}</p>
                                  </div>
                                  {urls[a.storage_path] && (
                                    <a href={urls[a.storage_path]} target="_blank" rel="noopener noreferrer" aria-label={`Abrir ${a.nome}`} title="Abrir" className="p-1.5 rounded-md text-slate-400 hover:text-teal-300"><ExternalLink size={14} /></a>
                                  )}
                                  <button type="button" onClick={() => void removerEvidencia(s, a)} aria-label={`Remover ${a.nome}`} title="Remover" className="p-1.5 rounded-md text-slate-400 hover:text-red-400"><Trash2 size={14} /></button>
                                </div>
                              ))}
                              <label className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-slate-600 text-xs font-medium cursor-pointer ${enviandoId === s.id ? 'opacity-60 pointer-events-none' : 'text-slate-300 hover:border-teal-500/60 hover:text-teal-300'}`}>
                                {enviandoId === s.id ? <RefreshCw size={13} className="animate-spin" /> : <Upload size={13} />}
                                {enviandoId === s.id ? 'Enviando...' : 'Anexar evidência'}
                                <input
                                  type="file"
                                  multiple
                                  accept={ACCEPT_ANEXOS}
                                  data-testid="sesmt-arquivo-input"
                                  className="hidden"
                                  onChange={e => { void anexar(s, e.target.files); e.target.value = ''; }}
                                />
                              </label>
                              <p className="text-[11px] text-slate-600">PDF, imagem, Word ou Excel, até 50 MB.</p>
                            </div>
                          </div>
                        </td>
                      </tr>
                    )}
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      </div>

      {/* Formulário */}
      {modal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div role="dialog" aria-label="Estabelecimento" className="bg-slate-900 border border-slate-700/60 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/60">
              <div className="flex items-center gap-2">
                <Stethoscope size={18} className="text-teal-300" />
                <h3 className="text-base font-semibold text-slate-100">{modal.editing ? 'Editar estabelecimento' : 'Novo estabelecimento'}</h3>
              </div>
              <button type="button" onClick={() => { if (!saving) setModal(null); }} className="text-slate-400 hover:text-slate-200" aria-label="Fechar"><X size={18} /></button>
            </div>

            <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1">
              {formErro && <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">{formErro}</p>}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="se-estab" className="block text-xs text-slate-400 mb-1">Estabelecimento <span className="text-red-400">*</span></label>
                  <input id="se-estab" type="text" list="se-estab-lista" value={form.estabelecimento} onChange={e => set('estabelecimento', e.target.value)} placeholder="Ex.: Macaé" className={CAMPO} />
                  <datalist id="se-estab-lista">
                    {Object.values(SITE_NOME).map(n => <option key={n} value={n} />)}
                  </datalist>
                </div>
                <div>
                  <label htmlFor="se-cnpj" className="block text-xs text-slate-400 mb-1">CNPJ <span className="text-slate-600">(opcional)</span></label>
                  <input id="se-cnpj" type="text" inputMode="numeric" value={form.cnpj} onChange={e => set('cnpj', mascaraCnpj(e.target.value))} placeholder="00.000.000/0000-00" className={CAMPO} />
                  {!cnpjOk && <p className="text-[11px] text-red-300 mt-1">CNPJ inválido.</p>}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="se-cnae" className="block text-xs text-slate-400 mb-1">CNAE <span className="text-red-400">*</span></label>
                  <input id="se-cnae" type="text" inputMode="numeric" value={form.cnae} onChange={e => set('cnae', mascaraCnae(e.target.value))} placeholder="0000-0/00" className={`${CAMPO} font-mono`} />
                  {form.cnae !== '' && !cnaeValido && <p className="text-[11px] text-red-300 mt-1">Use o formato 0000-0/00.</p>}
                </div>
                <div className="sm:col-span-2">
                  <label htmlFor="se-cnae-desc" className="block text-xs text-slate-400 mb-1">Descrição do CNAE</label>
                  <input id="se-cnae-desc" type="text" value={form.cnae_descricao} onChange={e => set('cnae_descricao', e.target.value)} className={CAMPO} />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label htmlFor="se-gr" className="block text-xs text-slate-400 mb-1">Grau de risco (GR) <span className="text-red-400">*</span></label>
                  <select id="se-gr" value={form.grau_risco} onChange={e => set('grau_risco', e.target.value)} className={CAMPO}>
                    <option value="">Selecione</option>
                    {GRAUS_RISCO.map(g => <option key={g} value={g}>{GR_DESCRICAO[g]}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="se-nfun" className="block text-xs text-slate-400 mb-1">Nº de funcionários <span className="text-red-400">*</span></label>
                  <input id="se-nfun" type="number" min={0} step={1} value={form.num_funcionarios} onChange={e => set('num_funcionarios', e.target.value)} className={CAMPO} />
                  {form.num_funcionarios !== '' && !nFormValido && <p className="text-[11px] text-red-300 mt-1">Informe um número inteiro.</p>}
                </div>
                <div>
                  <label htmlFor="se-data" className="block text-xs text-slate-400 mb-1">Data da contagem <span className="text-red-400">*</span></label>
                  <input id="se-data" type="date" value={form.data_referencia} onChange={e => set('data_referencia', e.target.value)} className={CAMPO} />
                </div>
              </div>

              {colaboradores !== null && (
                <button
                  type="button"
                  data-testid="sesmt-usar-colaboradores"
                  onClick={() => { set('num_funcionarios', String(colaboradores)); set('data_referencia', hojeLocal()); }}
                  className="inline-flex items-center gap-1.5 text-xs text-teal-300 hover:text-teal-200"
                >
                  <Users size={13} /> Usar os {colaboradores} colaboradores cadastrados no sistema (somar terceiros fixos, se houver)
                </button>
              )}

              {/* Resultado em tempo real */}
              {grValido && nFormValido && minimo !== null && (
                <div data-testid="sesmt-previa" className={`rounded-lg px-3 py-2 text-sm border ${sesmtAplicavel(grForm, nForm) ? 'bg-amber-500/10 border-amber-500/30 text-amber-200' : 'bg-slate-800/60 border-slate-700/50 text-slate-300'}`}>
                  {sesmtAplicavel(grForm, nForm)
                    ? <>SESMT <strong>exigido</strong>: GR {grForm} a partir de {minimo} trabalhadores.</>
                    : <>SESMT <strong>não exigido</strong>: GR {grForm} pede {minimo} trabalhadores ou mais (faltam {faltamParaSesmt(grForm, nForm)}).</>}
                </div>
              )}

              <div>
                <label htmlFor="se-obs" className="block text-xs text-slate-400 mb-1">Observações</label>
                <textarea id="se-obs" rows={3} value={form.observacoes} onChange={e => set('observacoes', e.target.value)} className={`${CAMPO} resize-none`} />
              </div>

              <p className="text-[11px] text-slate-500 flex items-center gap-1">
                <Info size={11} /> O GR de cada CNAE está no Anexo I da NR-4. Use o CNAE de maior grau de risco entre a atividade principal e a preponderante.
              </p>
            </div>

            <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-800/60">
              <button type="button" onClick={() => setModal(null)} disabled={saving} className="px-4 py-2 rounded-lg text-sm text-slate-300 hover:bg-slate-800">Cancelar</button>
              <button
                type="button"
                onClick={() => void salvar()}
                disabled={!podeSalvar || saving}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-teal-600 hover:bg-teal-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-sm font-semibold"
              >
                {saving ? <RefreshCw size={14} className="animate-spin" /> : <Save size={14} />} {saving ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
