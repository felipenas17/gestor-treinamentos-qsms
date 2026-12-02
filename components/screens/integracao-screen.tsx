'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  UserPlus, Plus, RefreshCw, Printer, Pencil, Trash2, Save, X, Upload, FileText, Users, FolderOpen,
  Loader2, AlertCircle, CheckCircle2, Search, AlertTriangle, CalendarClock, ClipboardList, ExternalLink, Presentation,
} from 'lucide-react';
import { supabase, isSupabaseConfigured, hojeSP } from '@/lib/supabase';
import {
  BASES_INTEGRACAO, NOME_BASE, SLUG_BASE, STATUS_TURMA, PARTES_CONTEUDO, PADRAO_TURMA, FORMULARIO_PADRAO,
  formatarDuracao, somarMinutos, dataBR, slugArquivo, situacaoColaborador, montarListaPresencaHtml,
  type BaseIntegracao, type StatusTurma, type TurmaIntegracao, type ParticipanteIntegracao, type MaterialIntegracao,
  type FormularioIntegracao, type SecaoIntegracao, type ConteudoIntegracao, type SituacaoColaborador,
} from '@/lib/integracao';

// Treinamentos › Integração: turmas de integração de novos colaboradores, lista de presença (FOR 620 01) para imprimir,
// material dos decks (Macaé e RDO) e a situação de cada colaborador. Não altera a Matriz de Treinamentos nem o Score.

interface Props { onToast?: (msg: string, type?: 'success' | 'error') => void }
interface Colaborador { id: string; name: string; role: string | null; sector: string | null }
type Aba = 'turmas' | 'material' | 'colaboradores';
type FiltroTurmas = 'todas' | 'agendadas' | 'realizadas' | 'sem-lista' | 'canceladas';

const BUCKET = 'integracao-docs';
const LIMITE_ARQUIVO = 50 * 1024 * 1024;
const INPUT = 'px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500';
const BTN_PRIMARIO = 'flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg';
const BTN_SECUNDARIO = 'flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg';

const CONTEUDO_VAZIO: ConteudoIntegracao = { A: [], B: [], C: [] };

const msgErro = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e));

// ─── leitura dos registros (o banco devolve tipos soltos) ───────────────────
const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const textoOuNulo = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null);

function normalizarTurma(r: Record<string, unknown>): TurmaIntegracao {
  return {
    id: texto(r.id), data: texto(r.data).slice(0, 10),
    base: r.base === 'RDO' ? 'RDO' : 'Macaé',
    descricao: texto(r.descricao), instrutores: texto(r.instrutores), local: texto(r.local),
    duracao_minutos: Number(r.duracao_minutos) || PADRAO_TURMA.duracao_minutos,
    status: (STATUS_TURMA as string[]).includes(texto(r.status)) ? (r.status as StatusTurma) : 'Agendada',
    lista_url: textoOuNulo(r.lista_url), lista_nome: textoOuNulo(r.lista_nome), observacoes: textoOuNulo(r.observacoes),
  };
}
function normalizarParticipante(r: Record<string, unknown>): ParticipanteIntegracao {
  return {
    id: texto(r.id), turma_id: texto(r.turma_id), employee_id: textoOuNulo(r.employee_id),
    nome: texto(r.nome), setor_funcao: textoOuNulo(r.setor_funcao), presente: r.presente === true, ordem: Number(r.ordem) || 0,
  };
}
function normalizarMaterial(r: Record<string, unknown>): MaterialIntegracao {
  const num = (v: unknown) => (v === null || v === undefined || v === '' ? null : Number(v));
  return {
    base: r.base === 'RDO' ? 'RDO' : 'Macaé', titulo: texto(r.titulo),
    pptx_url: textoOuNulo(r.pptx_url), pptx_nome: textoOuNulo(r.pptx_nome), pptx_atualizado_em: textoOuNulo(r.pptx_atualizado_em),
    pdf_url: textoOuNulo(r.pdf_url), pdf_nome: textoOuNulo(r.pdf_nome), pdf_atualizado_em: textoOuNulo(r.pdf_atualizado_em),
    slides_total: num(r.slides_total), slides_ocultos: num(r.slides_ocultos), observacao: textoOuNulo(r.observacao),
  };
}
const listaDeTextos = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : []);

function lerConfig(linhas: Array<{ chave: string; valor: unknown }>) {
  const por = new Map(linhas.map(l => [l.chave, l.valor] as const));
  const f = (por.get('formulario') ?? {}) as Record<string, unknown>;
  const formulario: FormularioIntegracao = {
    codigo: texto(f.codigo) || FORMULARIO_PADRAO.codigo, revisao: texto(f.revisao) || FORMULARIO_PADRAO.revisao,
    data: texto(f.data) || FORMULARIO_PADRAO.data, titulo: texto(f.titulo) || FORMULARIO_PADRAO.titulo,
  };
  const secoes: SecaoIntegracao[] = (Array.isArray(por.get('secoes')) ? (por.get('secoes') as unknown[]) : [])
    .map(s => ({ titulo: texto((s as Record<string, unknown>)?.titulo), minutos: Number((s as Record<string, unknown>)?.minutos) || 0 }))
    .filter(s => s.titulo);
  const c = (por.get('conteudo') ?? {}) as Record<string, unknown>;
  const conteudo: ConteudoIntegracao = { A: listaDeTextos(c.A), B: listaDeTextos(c.B), C: listaDeTextos(c.C) };
  return { formulario, secoes, conteudo };
}

// ─── peças de tela ──────────────────────────────────────────────────────────
function Tile({ id, rotulo, valor, sub, classes, onClick, ativo }: {
  id: string; rotulo: string; valor: number | string; sub: string; classes: string; onClick?: () => void; ativo?: boolean;
}) {
  const corpo = (
    <>
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{rotulo}</p>
      <p className="text-2xl font-bold mt-1" data-testid={`valor-${id}`}>{valor}</p>
      <p className="text-[11px] opacity-80 mt-0.5">{sub}</p>
    </>
  );
  const base = `text-left rounded-xl border p-3.5 ${classes} ${ativo ? 'ring-2 ring-emerald-500' : ''}`;
  return onClick
    ? <button type="button" onClick={onClick} aria-pressed={ativo} data-testid={`tile-${id}`} className={`${base} hover:shadow-sm transition-shadow`}>{corpo}</button>
    : <div data-testid={`tile-${id}`} className={base}>{corpo}</div>;
}

const COR_STATUS: Record<StatusTurma, string> = {
  Agendada: 'bg-blue-100 text-blue-700', Realizada: 'bg-emerald-100 text-emerald-700', Cancelada: 'bg-slate-100 text-slate-500',
};
const COR_SITUACAO: Record<SituacaoColaborador, string> = {
  Integrado: 'bg-emerald-100 text-emerald-700', Agendado: 'bg-blue-100 text-blue-700',
  Faltou: 'bg-amber-100 text-amber-700', 'Sem registro': 'bg-slate-100 text-slate-500',
};
function Selo({ classes, children, testid }: { classes: string; children: React.ReactNode; testid?: string }) {
  return <span data-testid={testid} className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${classes}`}>{children}</span>;
}

function Rotulo({ texto: t, children, className = '' }: { texto: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-[11px] font-semibold text-slate-600 mb-1">{t}</span>
      {children}
    </label>
  );
}

// ─── modal da turma ─────────────────────────────────────────────────────────
interface FormTurma { data: string; base: BaseIntegracao; status: StatusTurma; descricao: string; instrutores: string; local: string; horas: string; observacoes: string }
interface LinhaPart { chave: string; id: string | null; employee_id: string | null; nome: string; setor_funcao: string; presente: boolean }

const setorDe = (c: Colaborador) => {
  const f = (c.role ?? '').trim();
  return f && f.toLowerCase() !== 'colaborador' ? `${c.sector ?? ''} / ${f}`.replace(/^ \/ /, '') : (c.sector ?? '');
};
const horasParaMinutos = (h: string) => Math.round(parseFloat(h.replace(',', '.')) * 60);

function ModalTurma({ turma, partes, colaboradores, formulario, conteudo, saving, uploading, erro, onClose, onSalvar, onExcluir, onEnviarLista }: {
  turma: TurmaIntegracao | null; partes: ParticipanteIntegracao[]; colaboradores: Colaborador[];
  formulario: FormularioIntegracao; conteudo: ConteudoIntegracao; saving: boolean; uploading: boolean; erro: string | null;
  onClose: () => void; onSalvar: (f: FormTurma, linhas: LinhaPart[]) => void; onExcluir: () => void; onEnviarLista: (file: File) => void;
}) {
  const [f, setF] = useState<FormTurma>(() => turma ? {
    data: turma.data, base: turma.base, status: turma.status, descricao: turma.descricao, instrutores: turma.instrutores, local: turma.local,
    horas: String(turma.duracao_minutos / 60).replace('.', ','), observacoes: turma.observacoes ?? '',
  } : {
    data: hojeSP(), base: 'Macaé', status: 'Agendada', descricao: PADRAO_TURMA.descricao, instrutores: PADRAO_TURMA.instrutores, local: PADRAO_TURMA.local,
    horas: String(PADRAO_TURMA.duracao_minutos / 60), observacoes: '',
  });
  const contador = useRef(0);
  const [linhas, setLinhas] = useState<LinhaPart[]>(() => partes.map(p => ({
    chave: p.id, id: p.id, employee_id: p.employee_id, nome: p.nome, setor_funcao: p.setor_funcao ?? '', presente: p.presente,
  })));
  const [avulso, setAvulso] = useState('');
  const arquivo = useRef<HTMLInputElement>(null);
  const set = <K extends keyof FormTurma>(k: K, v: FormTurma[K]) => setF(p => ({ ...p, [k]: v }));

  const minutos = horasParaMinutos(f.horas);
  const duracaoOk = Number.isFinite(minutos) && minutos >= 1 && minutos <= 1440;
  const nomesOk = linhas.every(l => l.nome.trim().length > 0);
  const podeSalvar = !!f.data && duracaoOk && f.descricao.trim().length > 0 && nomesOk && !saving;

  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape' && !saving) onClose(); };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [saving, onClose]);

  const idsNaTurma = new Set(linhas.map(l => l.employee_id).filter(Boolean));
  const disponiveis = colaboradores.filter(c => !idsNaTurma.has(c.id));
  const novaChave = () => `novo-${++contador.current}`;
  const addColaborador = (id: string) => {
    const c = colaboradores.find(x => x.id === id);
    if (!c) return;
    setLinhas(p => [...p, { chave: novaChave(), id: null, employee_id: c.id, nome: c.name, setor_funcao: setorDe(c), presente: f.status === 'Realizada' }]);
  };
  const addAvulso = () => {
    const n = avulso.trim();
    if (!n) return;
    setLinhas(p => [...p, { chave: novaChave(), id: null, employee_id: null, nome: n, setor_funcao: '', presente: f.status === 'Realizada' }]);
    setAvulso('');
  };
  const mudaLinha = (chave: string, patch: Partial<LinhaPart>) => setLinhas(p => p.map(l => (l.chave === chave ? { ...l, ...patch } : l)));
  const presentes = linhas.filter(l => l.presente).length;

  const imprimir = () => {
    const pw = window.open('', '_blank');
    if (!pw) { alert('Permita pop-ups para imprimir a lista.'); return; }
    pw.document.write(montarListaPresencaHtml({
      turma: { data: f.data, descricao: f.descricao.trim() || PADRAO_TURMA.descricao, instrutores: f.instrutores, local: f.local, duracao_minutos: duracaoOk ? minutos : PADRAO_TURMA.duracao_minutos },
      participantes: linhas.filter(l => l.nome.trim()).map(l => ({ nome: l.nome.trim(), setor_funcao: l.setor_funcao.trim() || null })),
      formulario, conteudo, origem: window.location.origin,
    }));
    pw.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4" role="dialog" aria-modal="true" aria-label={turma ? 'Editar turma de integração' : 'Nova turma de integração'}>
      <form onSubmit={e => { e.preventDefault(); if (podeSalvar) onSalvar(f, linhas); }} className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[94vh] flex flex-col" data-testid="modal-turma">
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">{turma ? 'Editar turma de integração' : 'Nova turma de integração'}</h2>
            <p className="text-xs text-slate-500 mt-0.5">{formulario.codigo} · {formulario.titulo}</p>
          </div>
          <button type="button" onClick={onClose} className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100" aria-label="Fechar"><X className="w-4 h-4" /></button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Rotulo texto="Data *"><input type="date" value={f.data} onChange={e => set('data', e.target.value)} className={`${INPUT} w-full`} data-testid="f-data" required /></Rotulo>
            <Rotulo texto="Base *">
              <select value={f.base} onChange={e => set('base', e.target.value as BaseIntegracao)} className={`${INPUT} w-full`} data-testid="f-base">
                {BASES_INTEGRACAO.map(b => <option key={b} value={b}>{NOME_BASE[b]}</option>)}
              </select>
            </Rotulo>
            <Rotulo texto="Situação">
              <select value={f.status} onChange={e => set('status', e.target.value as StatusTurma)} className={`${INPUT} w-full`} data-testid="f-status">
                {STATUS_TURMA.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Rotulo>
            <Rotulo texto="Duração (horas) *">
              <input value={f.horas} onChange={e => set('horas', e.target.value)} inputMode="decimal" className={`${INPUT} w-full ${duracaoOk ? '' : 'border-red-400'}`} data-testid="f-horas" />
              <span className="block text-[10px] text-slate-400 mt-0.5">{duracaoOk ? formatarDuracao(minutos) : 'use de 0,5 a 24'}</span>
            </Rotulo>
            <Rotulo texto="Descrição do treinamento *" className="col-span-2 sm:col-span-4"><input value={f.descricao} onChange={e => set('descricao', e.target.value)} className={`${INPUT} w-full`} data-testid="f-descricao" /></Rotulo>
            <Rotulo texto="Instrutores" className="col-span-2 sm:col-span-2"><input value={f.instrutores} onChange={e => set('instrutores', e.target.value)} className={`${INPUT} w-full`} data-testid="f-instrutores" /></Rotulo>
            <Rotulo texto="Local do treinamento" className="col-span-2 sm:col-span-2"><input value={f.local} onChange={e => set('local', e.target.value)} className={`${INPUT} w-full`} data-testid="f-local" /></Rotulo>
            <Rotulo texto="Observações" className="col-span-2 sm:col-span-4"><input value={f.observacoes} onChange={e => set('observacoes', e.target.value)} className={`${INPUT} w-full`} data-testid="f-obs" /></Rotulo>
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Participantes</h3>
              <span className="text-[11px] text-slate-500" data-testid="resumo-participantes">{linhas.length} na lista · {presentes} {presentes === 1 ? 'presente' : 'presentes'}</span>
            </div>
            {linhas.length === 0 ? (
              <p className="text-xs text-slate-400 border border-dashed border-slate-300 rounded-lg px-3 py-4 text-center">Ninguém na lista ainda. A lista impressa sai com linhas em branco para assinar na hora.</p>
            ) : (
              <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg" data-testid="lista-participantes">
                {linhas.map((l, i) => (
                  <li key={l.chave} className="flex flex-wrap items-center gap-2 px-3 py-2" data-testid={`part-${i}`}>
                    <label className="flex items-center gap-1.5 text-[11px] text-slate-500 shrink-0" title="Marque depois da turma, para quem assinou a lista">
                      <input type="checkbox" checked={l.presente} onChange={e => mudaLinha(l.chave, { presente: e.target.checked })} className="accent-emerald-600" data-testid={`part-presente-${i}`} /> Presente
                    </label>
                    <input value={l.nome} onChange={e => mudaLinha(l.chave, { nome: e.target.value })} aria-label="Nome" className={`${INPUT} flex-1 min-w-[160px] ${l.nome.trim() ? '' : 'border-red-400'}`} />
                    <input value={l.setor_funcao} onChange={e => mudaLinha(l.chave, { setor_funcao: e.target.value })} aria-label="Setor / função" placeholder="Setor / função" className={`${INPUT} w-44`} />
                    {!l.employee_id && <Selo classes="bg-slate-100 text-slate-500">fora do cadastro</Selo>}
                    <button type="button" onClick={() => setLinhas(p => p.filter(x => x.chave !== l.chave))} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" aria-label={`Remover ${l.nome}`}><Trash2 className="w-3.5 h-3.5" /></button>
                  </li>
                ))}
              </ul>
            )}
            <div className="flex flex-wrap gap-2">
              <select value="" onChange={e => { if (e.target.value) addColaborador(e.target.value); }} className={`${INPUT} flex-1 min-w-[200px]`} aria-label="Adicionar do cadastro" data-testid="add-colaborador" disabled={disponiveis.length === 0}>
                <option value="">{disponiveis.length ? 'Adicionar do cadastro de colaboradores…' : 'Todos do cadastro já estão na lista'}</option>
                {disponiveis.map(c => <option key={c.id} value={c.id}>{c.name}{c.sector ? ` — ${c.sector}` : ''}</option>)}
              </select>
              <div className="flex gap-2 flex-1 min-w-[220px]">
                <input value={avulso} onChange={e => setAvulso(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addAvulso(); } }} placeholder="…ou digite um nome fora do cadastro" aria-label="Nome fora do cadastro" className={`${INPUT} flex-1`} data-testid="add-avulso" />
                <button type="button" onClick={addAvulso} disabled={!avulso.trim()} className={BTN_SECUNDARIO} data-testid="btn-add-avulso"><Plus className="w-3.5 h-3.5" />Incluir</button>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Lista assinada</h3>
            {turma ? (
              <div className="flex flex-wrap items-center gap-2">
                {turma.lista_url ? (
                  <a href={turma.lista_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline" data-testid="link-lista"><FileText className="w-3.5 h-3.5" />{turma.lista_nome ?? 'Abrir lista assinada'}<ExternalLink className="w-3 h-3" /></a>
                ) : (
                  <span className={`text-xs ${turma.status === 'Realizada' ? 'text-amber-700' : 'text-slate-500'}`}>{turma.status === 'Realizada' ? 'Turma realizada, mas a lista assinada ainda não foi anexada.' : 'Depois da turma, anexe aqui a lista assinada (foto ou PDF).'}</span>
                )}
                <input ref={arquivo} type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*" className="hidden" data-testid="input-lista"
                  onChange={e => { const file = e.target.files?.[0]; if (file) onEnviarLista(file); e.target.value = ''; }} />
                <button type="button" onClick={() => arquivo.current?.click()} disabled={uploading} className={BTN_SECUNDARIO} data-testid="btn-enviar-lista">
                  {uploading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}{turma.lista_url ? 'Trocar arquivo' : 'Anexar lista assinada'}
                </button>
              </div>
            ) : <p className="text-xs text-slate-400">Salve a turma primeiro; depois dá para anexar a lista assinada.</p>}
          </div>

          {erro && <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5" role="alert" data-testid="erro-modal"><AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>{erro}</span></div>}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 p-4 sm:p-5 border-t border-slate-100">
          <div className="flex gap-2">
            {turma && <button type="button" onClick={onExcluir} disabled={saving} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50" data-testid="btn-excluir-turma"><Trash2 className="w-3.5 h-3.5" />Excluir turma</button>}
            <button type="button" onClick={imprimir} className={BTN_SECUNDARIO} data-testid="btn-imprimir-modal"><Printer className="w-3.5 h-3.5" />Imprimir lista de presença</button>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} disabled={saving} className={BTN_SECUNDARIO}>Cancelar</button>
            <button type="submit" disabled={!podeSalvar} className={BTN_PRIMARIO} data-testid="btn-salvar-turma">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}{saving ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

// ─── blocos editáveis da aba Material ───────────────────────────────────────
function BlocoEditavel({ titulo, subtitulo, editando, salvando, onEditar, onCancelar, onSalvar, podeSalvar = true, testid, children }: {
  titulo: string; subtitulo?: string; editando: boolean; salvando: boolean; onEditar: () => void; onCancelar: () => void; onSalvar: () => void;
  podeSalvar?: boolean; testid: string; children: React.ReactNode;
}) {
  return (
    <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3" data-testid={testid}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-800">{titulo}</h3>
          {subtitulo && <p className="text-[11px] text-slate-500 mt-0.5">{subtitulo}</p>}
        </div>
        {editando ? (
          <div className="flex gap-2">
            <button type="button" onClick={onCancelar} disabled={salvando} className={BTN_SECUNDARIO}>Cancelar</button>
            <button type="button" onClick={onSalvar} disabled={salvando || !podeSalvar} className={BTN_PRIMARIO} data-testid={`${testid}-salvar`}>
              {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}Salvar
            </button>
          </div>
        ) : (
          <button type="button" onClick={onEditar} className={BTN_SECUNDARIO} data-testid={`${testid}-editar`}><Pencil className="w-3.5 h-3.5" />Editar</button>
        )}
      </div>
      {children}
    </section>
  );
}

function CartaoMaterial({ m, trabalhando, onTrocar }: { m: MaterialIntegracao; trabalhando: string | null; onTrocar: (base: BaseIntegracao, tipo: 'pptx' | 'pdf', file: File) => void }) {
  const pptx = useRef<HTMLInputElement>(null);
  const pdf = useRef<HTMLInputElement>(null);
  const idPptx = `${m.base}-pptx`; const idPdf = `${m.base}-pdf`;
  const pdfAntigo = !!(m.pptx_atualizado_em && m.pdf_atualizado_em && Date.parse(m.pptx_atualizado_em) - Date.parse(m.pdf_atualizado_em) > 60_000);
  const visiveis = m.slides_total != null ? m.slides_total - (m.slides_ocultos ?? 0) : null;
  const data = (iso: string | null) => (iso ? new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }) : '—');
  return (
    <div className="bg-white border border-slate-200 rounded-xl p-4 space-y-3" data-testid={`material-${m.base}`}>
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-lg bg-emerald-50 text-emerald-700 flex items-center justify-center shrink-0"><Presentation className="w-5 h-5" /></div>
        <div className="min-w-0">
          <h3 className="text-sm font-bold text-slate-800">{m.titulo || `Integração — ${NOME_BASE[m.base]}`}</h3>
          <p className="text-[11px] text-slate-500 mt-0.5">
            {m.slides_total != null ? `${m.slides_total} slides${m.slides_ocultos ? ` · ${m.slides_ocultos} ocultos na apresentação (${visiveis} visíveis)` : ''}` : 'Quantidade de slides não informada'}
          </p>
        </div>
      </div>
      {m.observacao && <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2" data-testid={`obs-${m.base}`}>{m.observacao}</p>}

      <div className="grid sm:grid-cols-2 gap-3">
        <div className="border border-slate-200 rounded-lg p-3 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">PDF (para abrir no navegador)</p>
          {m.pdf_url ? <a href={m.pdf_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline break-all" data-testid={`abrir-pdf-${m.base}`}><FileText className="w-3.5 h-3.5 shrink-0" />{m.pdf_nome ?? 'Abrir PDF'}<ExternalLink className="w-3 h-3 shrink-0" /></a>
            : <p className="text-xs text-slate-400">Nenhum PDF enviado.</p>}
          <p className="text-[10px] text-slate-400">Atualizado em {data(m.pdf_atualizado_em)}</p>
          <input ref={pdf} type="file" accept=".pdf,application/pdf" className="hidden" data-testid={`input-${idPdf}`} onChange={e => { const f = e.target.files?.[0]; if (f) onTrocar(m.base, 'pdf', f); e.target.value = ''; }} />
          <button type="button" onClick={() => pdf.current?.click()} disabled={trabalhando !== null} className={BTN_SECUNDARIO}>
            {trabalhando === idPdf ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}Trocar PDF
          </button>
        </div>
        <div className="border border-slate-200 rounded-lg p-3 space-y-2">
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">PPTX (arquivo original)</p>
          {m.pptx_url ? <a href={m.pptx_url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-1.5 text-xs font-semibold text-emerald-700 hover:underline break-all" data-testid={`baixar-pptx-${m.base}`}><Presentation className="w-3.5 h-3.5 shrink-0" />{m.pptx_nome ?? 'Baixar PPTX'}<ExternalLink className="w-3 h-3 shrink-0" /></a>
            : <p className="text-xs text-slate-400">Nenhum PPTX enviado.</p>}
          <p className="text-[10px] text-slate-400">Atualizado em {data(m.pptx_atualizado_em)}</p>
          <input ref={pptx} type="file" accept=".pptx,.ppt,application/vnd.openxmlformats-officedocument.presentationml.presentation" className="hidden" data-testid={`input-${idPptx}`} onChange={e => { const f = e.target.files?.[0]; if (f) onTrocar(m.base, 'pptx', f); e.target.value = ''; }} />
          <button type="button" onClick={() => pptx.current?.click()} disabled={trabalhando !== null} className={BTN_SECUNDARIO}>
            {trabalhando === idPptx ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}Trocar PPTX
          </button>
        </div>
      </div>
      {pdfAntigo && <div className="flex items-start gap-2 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2" data-testid={`aviso-pdf-${m.base}`}><AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />O PDF é mais antigo que o PPTX. Exporte o PowerPoint em PDF e envie o PDF novo, para os dois ficarem iguais.</div>}
    </div>
  );
}

// ─── tela ───────────────────────────────────────────────────────────────────
export default function IntegracaoScreen({ onToast }: Props) {
  const [hoje] = useState(() => hojeSP());
  const ano = hoje.slice(0, 4);

  const [turmas, setTurmas] = useState<TurmaIntegracao[]>([]);
  const [partes, setPartes] = useState<ParticipanteIntegracao[]>([]);
  const [materiais, setMateriais] = useState<MaterialIntegracao[]>([]);
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [formulario, setFormulario] = useState<FormularioIntegracao>(FORMULARIO_PADRAO);
  const [secoes, setSecoes] = useState<SecaoIntegracao[]>([]);
  const [conteudo, setConteudo] = useState<ConteudoIntegracao>(CONTEUDO_VAZIO);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);

  const [aba, setAba] = useState<Aba>('turmas');
  const [baseFiltro, setBaseFiltro] = useState<BaseIntegracao | 'todas'>('todas');
  const [filtro, setFiltro] = useState<FiltroTurmas>('todas');
  const [buscaColab, setBuscaColab] = useState('');
  const [situacaoFiltro, setSituacaoFiltro] = useState<SituacaoColaborador | 'todas'>('todas');

  const [modal, setModal] = useState<{ turma: TurmaIntegracao | null } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [enviandoLista, setEnviandoLista] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);
  const [trabalhandoMaterial, setTrabalhandoMaterial] = useState<string | null>(null);

  // edição dos blocos da aba Material
  const [editando, setEditando] = useState<'formulario' | 'secoes' | 'conteudo' | null>(null);
  const [rascForm, setRascForm] = useState<FormularioIntegracao>(FORMULARIO_PADRAO);
  const [rascSecoes, setRascSecoes] = useState<SecaoIntegracao[]>([]);
  const [rascConteudo, setRascConteudo] = useState<Record<'A' | 'B' | 'C', string>>({ A: '', B: '', C: '' });
  const [salvandoConfig, setSalvandoConfig] = useState(false);

  const carregar = useCallback(async () => {
    if (!supabase) { setErroCarga('O banco de dados não está configurado neste ambiente.'); setCarregando(false); return; }
    try {
      const [t, p, m, c, e] = await Promise.all([
        supabase.from('integracao_turmas').select('*').order('data', { ascending: false }).order('created_at', { ascending: false }),
        supabase.from('integracao_participantes').select('*').order('ordem'),
        supabase.from('integracao_materiais').select('*').order('base'),
        supabase.from('integracao_config').select('chave, valor'),
        supabase.from('employees').select('id, name, role, sector').order('name'),
      ]);
      if (t.error) throw t.error;
      if (p.error) throw p.error;
      if (m.error) throw m.error;
      if (c.error) throw c.error;
      setTurmas((t.data ?? []).map(r => normalizarTurma(r as Record<string, unknown>)));
      setPartes((p.data ?? []).map(r => normalizarParticipante(r as Record<string, unknown>)));
      setMateriais((m.data ?? []).map(r => normalizarMaterial(r as Record<string, unknown>)));
      const cfg = lerConfig((c.data ?? []) as Array<{ chave: string; valor: unknown }>);
      setFormulario(cfg.formulario); setSecoes(cfg.secoes); setConteudo(cfg.conteudo);
      // O cadastro de colaboradores é só para escolher nomes e ver a situação: se falhar, o resto da tela continua.
      setColaboradores(e.error ? [] : (e.data ?? []).map(r => ({ id: texto(r.id), name: texto(r.name), role: textoOuNulo(r.role), sector: textoOuNulo(r.sector) })));
      setErroCarga(null);
    } catch (err) {
      setErroCarga(msgErro(err));
    } finally {
      setCarregando(false);
    }
  }, []);

  useState(() => { void carregar(); return null; });

  // ─── derivados ────────────────────────────────────────────────────────────
  const partesPorTurma = useMemo(() => {
    const m = new Map<string, ParticipanteIntegracao[]>();
    for (const p of partes) m.set(p.turma_id, [...(m.get(p.turma_id) ?? []), p]);
    return m;
  }, [partes]);

  const resumo = useMemo(() => {
    const realizadasAno = turmas.filter(t => t.status === 'Realizada' && t.data.startsWith(ano)).length;
    const proximas = turmas.filter(t => t.status === 'Agendada' && t.data >= hoje).length;
    const semLista = turmas.filter(t => t.status === 'Realizada' && !t.lista_url).length;
    const integrados = colaboradores.filter(c => situacaoColaborador(c.id, turmas, partes).situacao === 'Integrado').length;
    return { realizadasAno, proximas, semLista, integrados };
  }, [turmas, partes, colaboradores, ano, hoje]);

  const turmasFiltradas = useMemo(() => turmas.filter(t => {
    if (baseFiltro !== 'todas' && t.base !== baseFiltro) return false;
    if (filtro === 'agendadas') return t.status === 'Agendada';
    if (filtro === 'realizadas') return t.status === 'Realizada';
    if (filtro === 'canceladas') return t.status === 'Cancelada';
    if (filtro === 'sem-lista') return t.status === 'Realizada' && !t.lista_url;
    return true;
  }), [turmas, baseFiltro, filtro]);

  const linhasColab = useMemo(() => {
    const q = buscaColab.trim().toLowerCase();
    return colaboradores
      .map(c => ({ c, s: situacaoColaborador(c.id, turmas, partes) }))
      .filter(x => (situacaoFiltro === 'todas' || x.s.situacao === situacaoFiltro)
        && (!q || `${x.c.name} ${x.c.sector ?? ''} ${x.c.role ?? ''}`.toLowerCase().includes(q)));
  }, [colaboradores, turmas, partes, buscaColab, situacaoFiltro]);

  const contagemSituacao = useMemo(() => {
    const m: Record<SituacaoColaborador, number> = { Integrado: 0, Agendado: 0, Faltou: 0, 'Sem registro': 0 };
    for (const c of colaboradores) m[situacaoColaborador(c.id, turmas, partes).situacao]++;
    return m;
  }, [colaboradores, turmas, partes]);

  // ─── ações: turma ─────────────────────────────────────────────────────────
  const fecharModal = useCallback(() => { setModal(null); setErroModal(null); }, []);

  const salvarTurma = async (f: FormTurma, linhas: LinhaPart[]) => {
    if (!supabase || !modal) return;
    const existente = modal.turma;
    setSalvando(true); setErroModal(null);
    let turmaId = existente?.id ?? null;
    let gravouTurma = false;
    try {
      const payload = {
        data: f.data, base: f.base, status: f.status, descricao: f.descricao.trim(),
        instrutores: f.instrutores.trim(), local: f.local.trim(), duracao_minutos: horasParaMinutos(f.horas),
        observacoes: f.observacoes.trim() || null,
      };
      if (existente) {
        const { error } = await supabase.from('integracao_turmas').update(payload).eq('id', existente.id);
        if (error) throw error;
      } else {
        const { data, error } = await supabase.from('integracao_turmas').insert(payload).select('id').single();
        if (error) throw error;
        turmaId = data.id as string;
      }
      gravouTurma = true;
      if (!turmaId) throw new Error('a turma não voltou do banco');

      // Participantes: primeiro entram e mudam os novos/existentes, por último saem os removidos
      // (se algo falhar no meio, ninguém some da lista).
      const antes = partes.filter(p => p.turma_id === turmaId);
      const idsMantidos = new Set(linhas.map(l => l.id).filter((x): x is string => !!x));
      const novos = linhas.map((l, ordem) => ({ l, ordem })).filter(x => !x.l.id);
      if (novos.length) {
        const { error } = await supabase.from('integracao_participantes').insert(novos.map(({ l, ordem }) => ({
          turma_id: turmaId, employee_id: l.employee_id, nome: l.nome.trim(), setor_funcao: l.setor_funcao.trim() || null, presente: l.presente, ordem,
        })));
        if (error) throw error;
      }
      for (const [ordem, l] of linhas.entries()) {
        if (!l.id) continue;
        const ant = antes.find(p => p.id === l.id);
        const mudou = !ant || ant.nome !== l.nome.trim() || (ant.setor_funcao ?? '') !== l.setor_funcao.trim() || ant.presente !== l.presente || ant.ordem !== ordem;
        if (!mudou) continue;
        const { error } = await supabase.from('integracao_participantes').update({ nome: l.nome.trim(), setor_funcao: l.setor_funcao.trim() || null, presente: l.presente, ordem }).eq('id', l.id);
        if (error) throw error;
      }
      const removidos = antes.filter(p => !idsMantidos.has(p.id)).map(p => p.id);
      if (removidos.length) {
        const { error } = await supabase.from('integracao_participantes').delete().in('id', removidos);
        if (error) throw error;
      }
      await carregar();
      onToast?.(existente ? 'Turma atualizada.' : 'Turma criada.', 'success');
      fecharModal();
    } catch (e) {
      await carregar();
      if (gravouTurma && !existente && turmaId) {
        // a turma nova foi criada, mas a lista de participantes não terminou: abre a turma criada para completar
        onToast?.(`A turma foi criada, mas não consegui salvar todos os participantes (${msgErro(e)}). Abra a turma para completar.`, 'error');
        fecharModal();
      } else {
        setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
      }
    } finally {
      setSalvando(false);
    }
  };

  const excluirTurma = async () => {
    const t = modal?.turma;
    if (!t || !supabase) return;
    const n = (partesPorTurma.get(t.id) ?? []).length;
    if (!window.confirm(`Excluir a turma de ${dataBR(t.data)} (${NOME_BASE[t.base]})${n ? ` e os ${n} participantes dela` : ''}? Isso não dá para desfazer.`)) return;
    setSalvando(true); setErroModal(null);
    try {
      const { error } = await supabase.from('integracao_turmas').delete().eq('id', t.id);
      if (error) throw error;
      await carregar();
      onToast?.('Turma excluída.', 'success');
      fecharModal();
    } catch (e) {
      setErroModal(`Não foi possível excluir: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const enviarLista = async (file: File) => {
    const t = modal?.turma;
    if (!t || !supabase) return;
    const ext = (file.name.split('.').pop() ?? '').toLowerCase();
    if (!['pdf', 'jpg', 'jpeg', 'png', 'webp'].includes(ext)) { setErroModal('Envie a lista em PDF, JPG, PNG ou WEBP.'); return; }
    if (file.size > LIMITE_ARQUIVO) { setErroModal('O arquivo passa de 50 MB.'); return; }
    setEnviandoLista(true); setErroModal(null);
    try {
      const tipo = ext === 'pdf' ? 'application/pdf' : ext === 'png' ? 'image/png' : ext === 'webp' ? 'image/webp' : 'image/jpeg';
      const caminho = `listas/${t.id}/${Date.now()}-${slugArquivo(file.name.replace(/\.[^.]+$/, ''))}.${ext}`;
      const up = await supabase.storage.from(BUCKET).upload(caminho, file, { upsert: true, contentType: tipo });
      if (up.error) throw up.error;
      const url = supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
      const { error } = await supabase.from('integracao_turmas').update({ lista_url: url, lista_nome: file.name }).eq('id', t.id);
      if (error) throw error;
      await carregar();
      setModal({ turma: { ...t, lista_url: url, lista_nome: file.name } });
      onToast?.('Lista assinada anexada.', 'success');
    } catch (e) {
      setErroModal(`Não foi possível anexar a lista: ${msgErro(e)}`);
    } finally {
      setEnviandoLista(false);
    }
  };

  const imprimirDaTabela = (t: TurmaIntegracao) => {
    const pw = window.open('', '_blank');
    if (!pw) { onToast?.('Permita pop-ups para imprimir a lista.', 'error'); return; }
    pw.document.write(montarListaPresencaHtml({
      turma: t,
      participantes: (partesPorTurma.get(t.id) ?? []).map(p => ({ nome: p.nome, setor_funcao: p.setor_funcao })),
      formulario, conteudo, origem: window.location.origin,
    }));
    pw.document.close();
  };

  // ─── ações: material e configuração ───────────────────────────────────────
  const trocarMaterial = async (base: BaseIntegracao, tipo: 'pptx' | 'pdf', file: File) => {
    if (!supabase) return;
    const ext = (file.name.split('.').pop() ?? '').toLowerCase();
    const permitidas = tipo === 'pdf' ? ['pdf'] : ['pptx', 'ppt'];
    if (!permitidas.includes(ext)) { onToast?.(tipo === 'pdf' ? 'Aqui só entra arquivo PDF.' : 'Aqui só entra arquivo do PowerPoint (.pptx ou .ppt).', 'error'); return; }
    if (file.size > LIMITE_ARQUIVO) { onToast?.('O arquivo passa de 50 MB.', 'error'); return; }
    const atual = materiais.find(m => m.base === base);
    if (tipo === 'pptx' && (atual?.slides_total != null || atual?.observacao)
      && !window.confirm(`Trocar o PPTX de ${NOME_BASE[base]}? A contagem de slides e a observação sobre os slides ocultos descrevem o arquivo atual e serão limpas.`)) return;
    const id = `${base}-${tipo}`;
    setTrabalhandoMaterial(id);
    try {
      const contentType = tipo === 'pdf' ? 'application/pdf' : ext === 'ppt' ? 'application/vnd.ms-powerpoint' : 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
      const caminho = `material/${SLUG_BASE[base]}/integracao-${SLUG_BASE[base]}.${ext}`;
      const up = await supabase.storage.from(BUCKET).upload(caminho, file, { upsert: true, contentType });
      if (up.error) throw up.error;
      const url = supabase.storage.from(BUCKET).getPublicUrl(caminho).data.publicUrl;
      const agora = new Date().toISOString();
      const patch = tipo === 'pdf'
        ? { pdf_url: url, pdf_nome: file.name, pdf_atualizado_em: agora }
        : { pptx_url: url, pptx_nome: file.name, pptx_atualizado_em: agora, slides_total: null, slides_ocultos: null, observacao: null };
      const { error } = await supabase.from('integracao_materiais').update(patch).eq('base', base);
      if (error) throw error;
      await carregar();
      onToast?.(tipo === 'pdf' ? `PDF de ${NOME_BASE[base]} atualizado.` : `PPTX de ${NOME_BASE[base]} atualizado.`, 'success');
    } catch (e) {
      onToast?.(`Não foi possível enviar o arquivo: ${msgErro(e)}`, 'error');
    } finally {
      setTrabalhandoMaterial(null);
    }
  };

  const gravarConfig = async (chave: 'formulario' | 'secoes' | 'conteudo', valor: unknown, aviso: string) => {
    if (!supabase) return;
    setSalvandoConfig(true);
    try {
      const { error } = await supabase.from('integracao_config').upsert({ chave, valor }, { onConflict: 'chave' });
      if (error) throw error;
      await carregar();
      setEditando(null);
      onToast?.(aviso, 'success');
    } catch (e) {
      onToast?.(`Não foi possível salvar: ${msgErro(e)}`, 'error');
    } finally {
      setSalvandoConfig(false);
    }
  };

  const abrirEdicao = (qual: 'formulario' | 'secoes' | 'conteudo') => {
    if (qual === 'formulario') setRascForm(formulario);
    if (qual === 'secoes') setRascSecoes(secoes.map(s => ({ ...s })));
    if (qual === 'conteudo') setRascConteudo({ A: conteudo.A.join('\n'), B: conteudo.B.join('\n'), C: conteudo.C.join('\n') });
    setEditando(qual);
  };

  const somaSecoes = somarMinutos(secoes);
  const secoesValidas = rascSecoes.length > 0 && rascSecoes.every(s => s.titulo.trim() && Number.isFinite(s.minutos) && s.minutos >= 0);
  const formValido = rascForm.codigo.trim() && rascForm.titulo.trim() && rascForm.revisao.trim() && rascForm.data.trim();

  // ─── tela ─────────────────────────────────────────────────────────────────
  const abas: Array<[Aba, string, React.ReactNode, number]> = [
    ['turmas', 'Turmas', <ClipboardList key="t" className="w-3.5 h-3.5" />, turmas.length],
    ['material', 'Material', <FolderOpen key="m" className="w-3.5 h-3.5" />, materiais.length],
    ['colaboradores', 'Colaboradores', <Users key="c" className="w-3.5 h-3.5" />, colaboradores.length],
  ];
  const filtrosTurma: Array<[FiltroTurmas, string]> = [['todas', 'Todas'], ['agendadas', 'Agendadas'], ['realizadas', 'Realizadas'], ['sem-lista', 'Sem lista assinada'], ['canceladas', 'Canceladas']];

  return (
    <div className="p-6 space-y-5" data-testid="integracao">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-emerald-600 flex items-center justify-center shrink-0"><UserPlus className="w-5 h-5 text-white" /></div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900">Integração de Novos Colaboradores</h1>
            <p className="text-xs text-slate-400" data-testid="subtitulo">{formulario.codigo} · {formulario.titulo} · Rev. {formulario.revisao}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => { setCarregando(true); void carregar(); }} className={BTN_SECUNDARIO}>
            <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} /> Atualizar
          </button>
          <button type="button" onClick={() => { setErroModal(null); setModal({ turma: null }); }} disabled={!isSupabaseConfigured || !!erroCarga} className={BTN_PRIMARIO} data-testid="btn-nova-turma">
            <Plus className="w-3.5 h-3.5" /> Nova turma
          </button>
        </div>
      </div>

      {erroCarga && (
        <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5" role="alert" data-testid="erro-carga">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>Não foi possível carregar a Integração: {erroCarga}</span>
        </div>
      )}

      <div className="flex gap-1 overflow-x-auto border-b border-slate-200" role="tablist" aria-label="Abas da Integração">
        {abas.map(([id, rotulo, icone, n]) => {
          const ativa = aba === id;
          return (
            <button key={id} type="button" role="tab" aria-selected={ativa} data-testid={`aba-${id}`} onClick={() => setAba(id)}
              className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px whitespace-nowrap ${ativa ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {icone}{rotulo}
              <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${ativa ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{n}</span>
            </button>
          );
        })}
      </div>

      {carregando && turmas.length === 0 && !erroCarga ? (
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-400"><Loader2 className="w-4 h-4 animate-spin" /> Carregando a Integração…</div>
      ) : erroCarga && turmas.length === 0 && materiais.length === 0 ? (
        <div className="text-center py-16 text-sm text-slate-400 border border-dashed border-slate-300 rounded-xl" data-testid="carga-falhou">Os dados não chegaram. Use “Atualizar” para tentar de novo.</div>
      ) : aba === 'turmas' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Tile id="realizadas" rotulo={`Turmas realizadas em ${ano}`} valor={resumo.realizadasAno} sub={resumo.realizadasAno === 1 ? 'turma' : 'turmas'} classes="bg-white text-slate-800 border-slate-200"
              onClick={() => setFiltro(filtro === 'realizadas' ? 'todas' : 'realizadas')} ativo={filtro === 'realizadas'} />
            <Tile id="integrados" rotulo="Colaboradores integrados" valor={resumo.integrados} sub={`de ${colaboradores.length} no cadastro`} classes="bg-emerald-50 text-emerald-800 border-emerald-200"
              onClick={() => { setSituacaoFiltro('Integrado'); setAba('colaboradores'); }} />
            <Tile id="proximas" rotulo="Próximas turmas" valor={resumo.proximas} sub="agendadas daqui para frente" classes="bg-blue-50 text-blue-800 border-blue-200"
              onClick={() => setFiltro(filtro === 'agendadas' ? 'todas' : 'agendadas')} ativo={filtro === 'agendadas'} />
            <Tile id="sem-lista" rotulo="Listas assinadas pendentes" valor={resumo.semLista} sub={resumo.semLista === 0 ? 'nenhuma pendente' : 'turmas realizadas sem o arquivo'} classes={resumo.semLista > 0 ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-white text-slate-800 border-slate-200'}
              onClick={resumo.semLista > 0 ? () => setFiltro(filtro === 'sem-lista' ? 'todas' : 'sem-lista') : undefined} ativo={filtro === 'sem-lista'} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por base">
              {(['todas', ...BASES_INTEGRACAO] as const).map(b => (
                <button key={b} type="button" onClick={() => setBaseFiltro(b)} aria-pressed={baseFiltro === b} data-testid={`base-${b}`}
                  className={`px-3 py-1.5 text-[11px] font-semibold rounded-full border ${baseFiltro === b ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
                  {b === 'todas' ? 'Todas as bases' : NOME_BASE[b]}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por situação">
              {filtrosTurma.map(([id, rotulo]) => (
                <button key={id} type="button" onClick={() => setFiltro(id)} aria-pressed={filtro === id} data-testid={`filtro-${id}`}
                  className={`px-3 py-1.5 text-[11px] font-semibold rounded-full border ${filtro === id ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{rotulo}</button>
              ))}
            </div>
          </div>

          {turmas.length === 0 ? (
            <div className="text-center py-14 border border-dashed border-slate-300 rounded-xl space-y-3" data-testid="sem-turmas">
              <CalendarClock className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm text-slate-500">Nenhuma turma de integração registrada ainda.</p>
              <p className="text-xs text-slate-400">Crie a primeira em “Nova turma”: dá para montar a lista de presença e imprimir na hora.</p>
            </div>
          ) : turmasFiltradas.length === 0 ? (
            <p className="text-center py-10 text-sm text-slate-400 border border-dashed border-slate-300 rounded-xl" data-testid="sem-resultado">Nenhuma turma neste filtro.</p>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs min-w-[760px]" data-testid="tabela-turmas">
                <thead>
                  <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                    <th className="px-4 py-2.5">Data</th><th className="px-3 py-2.5">Base</th><th className="px-3 py-2.5">Turma</th>
                    <th className="px-3 py-2.5">Participantes</th><th className="px-3 py-2.5">Duração</th><th className="px-3 py-2.5">Lista assinada</th>
                    <th className="px-3 py-2.5">Situação</th><th className="px-3 py-2.5 text-right">Ações</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {turmasFiltradas.map(t => {
                    const ps = partesPorTurma.get(t.id) ?? [];
                    const pres = ps.filter(p => p.presente).length;
                    return (
                      <tr key={t.id} className="hover:bg-slate-50" data-testid={`turma-${t.id}`}>
                        <td className="px-4 py-3 font-semibold text-slate-800 whitespace-nowrap">{dataBR(t.data)}</td>
                        <td className="px-3 py-3 whitespace-nowrap">{NOME_BASE[t.base]}</td>
                        <td className="px-3 py-3 min-w-[200px]"><p className="font-semibold text-slate-700">{t.descricao}</p><p className="text-[11px] text-slate-400">{t.instrutores}{t.local ? ` · ${t.local}` : ''}</p></td>
                        <td className="px-3 py-3 whitespace-nowrap">{ps.length === 0 ? <span className="text-slate-400">—</span> : <>{ps.length} {t.status === 'Realizada' ? <span className="text-slate-400">({pres} presentes)</span> : null}</>}</td>
                        <td className="px-3 py-3 whitespace-nowrap">{formatarDuracao(t.duracao_minutos)}</td>
                        <td className="px-3 py-3 whitespace-nowrap">
                          {t.lista_url ? <a href={t.lista_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline"><CheckCircle2 className="w-3.5 h-3.5" />Anexada</a>
                            : t.status === 'Realizada' ? <Selo classes="bg-amber-100 text-amber-700">Pendente</Selo> : <span className="text-slate-400">—</span>}
                        </td>
                        <td className="px-3 py-3"><Selo classes={COR_STATUS[t.status]}>{t.status}</Selo></td>
                        <td className="px-3 py-3 text-right whitespace-nowrap">
                          <button type="button" onClick={() => imprimirDaTabela(t)} className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50" title="Imprimir lista de presença" aria-label="Imprimir lista de presença" data-testid={`imprimir-${t.id}`}><Printer className="w-4 h-4" /></button>
                          <button type="button" onClick={() => { setErroModal(null); setModal({ turma: t }); }} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100" title="Editar turma" aria-label="Editar turma" data-testid={`editar-${t.id}`}><Pencil className="w-4 h-4" /></button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : aba === 'material' ? (
        <div className="space-y-4">
          <div className="grid lg:grid-cols-2 gap-4">
            {BASES_INTEGRACAO.map(b => {
              const m = materiais.find(x => x.base === b);
              return m ? <CartaoMaterial key={b} m={m} trabalhando={trabalhandoMaterial} onTrocar={trocarMaterial} />
                : <div key={b} className="border border-dashed border-slate-300 rounded-xl p-4 text-xs text-slate-400" data-testid={`material-${b}-vazio`}>Sem material cadastrado para {NOME_BASE[b]}.</div>;
            })}
          </div>

          <BlocoEditavel testid="bloco-secoes" titulo="Seções e carga horária" subtitulo="Como o deck divide o dia (slide “Seções”)."
            editando={editando === 'secoes'} salvando={salvandoConfig} onEditar={() => abrirEdicao('secoes')} onCancelar={() => setEditando(null)}
            podeSalvar={secoesValidas}
            onSalvar={() => void gravarConfig('secoes', rascSecoes.map(s => ({ titulo: s.titulo.trim(), minutos: Math.round(s.minutos) })), 'Seções salvas.')}>
            {editando === 'secoes' ? (
              <div className="space-y-2">
                {rascSecoes.map((s, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <input value={s.titulo} onChange={e => setRascSecoes(p => p.map((x, j) => (j === i ? { ...x, titulo: e.target.value } : x)))} aria-label="Seção" className={`${INPUT} flex-1`} />
                    <input type="number" min={0} step={5} value={Number.isFinite(s.minutos) ? s.minutos : ''} onChange={e => setRascSecoes(p => p.map((x, j) => (j === i ? { ...x, minutos: e.target.value === '' ? NaN : Number(e.target.value) } : x)))} aria-label="Minutos" className={`${INPUT} w-24`} />
                    <span className="text-[11px] text-slate-400 w-16">{Number.isFinite(s.minutos) ? formatarDuracao(s.minutos) : ''}</span>
                    <button type="button" onClick={() => setRascSecoes(p => p.filter((_, j) => j !== i))} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" aria-label={`Remover ${s.titulo}`}><Trash2 className="w-3.5 h-3.5" /></button>
                  </div>
                ))}
                <button type="button" onClick={() => setRascSecoes(p => [...p, { titulo: '', minutos: 60 }])} className={BTN_SECUNDARIO}><Plus className="w-3.5 h-3.5" />Incluir seção</button>
              </div>
            ) : secoes.length === 0 ? <p className="text-xs text-slate-400">Nenhuma seção cadastrada.</p> : (
              <div>
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg" data-testid="lista-secoes">
                  {secoes.map(s => <li key={s.titulo} className="flex items-center justify-between px-3 py-2 text-xs"><span className="text-slate-700">{s.titulo}</span><span className="font-semibold text-slate-800">{formatarDuracao(s.minutos)}</span></li>)}
                </ul>
                <p className="text-[11px] text-slate-500 mt-2" data-testid="soma-secoes">Soma das seções: <b className="text-slate-700">{formatarDuracao(somaSecoes)}</b> · Duração que a “Nova turma” já sugere: <b className="text-slate-700">{formatarDuracao(PADRAO_TURMA.duracao_minutos)}</b>
                  {somaSecoes !== PADRAO_TURMA.duracao_minutos && <span className="text-amber-700"> — os dois números não batem; a duração de cada turma pode ser ajustada ao criar.</span>}</p>
              </div>
            )}
          </BlocoEditavel>

          <BlocoEditavel testid="bloco-conteudo" titulo="Conteúdo programático" subtitulo="Sai na última página da lista de presença impressa."
            editando={editando === 'conteudo'} salvando={salvandoConfig} onEditar={() => abrirEdicao('conteudo')} onCancelar={() => setEditando(null)}
            onSalvar={() => void gravarConfig('conteudo', Object.fromEntries(PARTES_CONTEUDO.map(p => [p, rascConteudo[p].split('\n').map(l => l.trim()).filter(Boolean)])), 'Conteúdo programático salvo.')}>
            <div className="grid md:grid-cols-3 gap-3">
              {PARTES_CONTEUDO.map(p => (
                <div key={p} className="border border-slate-200 rounded-lg p-3">
                  <h4 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">Parte {p}</h4>
                  {editando === 'conteudo'
                    ? <textarea value={rascConteudo[p]} onChange={e => setRascConteudo(r => ({ ...r, [p]: e.target.value }))} rows={12} aria-label={`Parte ${p}`} className={`${INPUT} w-full`} placeholder="Um item por linha" />
                    : <ul className="space-y-1 text-xs text-slate-700 list-disc pl-4" data-testid={`conteudo-${p}`}>{conteudo[p].map(i => <li key={i}>{i}</li>)}</ul>}
                </div>
              ))}
            </div>
            {editando === 'conteudo' && <p className="text-[11px] text-slate-400">Um item por linha.</p>}
          </BlocoEditavel>

          <BlocoEditavel testid="bloco-formulario" titulo="Formulário da lista de presença" subtitulo="Código, revisão e data que saem no cabeçalho da lista impressa."
            editando={editando === 'formulario'} salvando={salvandoConfig} onEditar={() => abrirEdicao('formulario')} onCancelar={() => setEditando(null)} podeSalvar={!!formValido}
            onSalvar={() => void gravarConfig('formulario', { codigo: rascForm.codigo.trim(), revisao: rascForm.revisao.trim(), data: rascForm.data.trim(), titulo: rascForm.titulo.trim() }, 'Dados do formulário salvos.')}>
            {editando === 'formulario' ? (
              <div className="grid sm:grid-cols-4 gap-3">
                <Rotulo texto="Código"><input value={rascForm.codigo} onChange={e => setRascForm(f => ({ ...f, codigo: e.target.value }))} className={`${INPUT} w-full`} /></Rotulo>
                <Rotulo texto="Revisão"><input value={rascForm.revisao} onChange={e => setRascForm(f => ({ ...f, revisao: e.target.value }))} className={`${INPUT} w-full`} /></Rotulo>
                <Rotulo texto="Data da revisão"><input value={rascForm.data} onChange={e => setRascForm(f => ({ ...f, data: e.target.value }))} placeholder="dd/mm/aaaa" className={`${INPUT} w-full`} /></Rotulo>
                <Rotulo texto="Título" className="sm:col-span-4"><input value={rascForm.titulo} onChange={e => setRascForm(f => ({ ...f, titulo: e.target.value }))} className={`${INPUT} w-full`} /></Rotulo>
              </div>
            ) : (
              <dl className="grid sm:grid-cols-4 gap-3 text-xs" data-testid="dados-formulario">
                <div><dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Código</dt><dd className="font-semibold text-slate-800">{formulario.codigo}</dd></div>
                <div><dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Revisão</dt><dd className="font-semibold text-slate-800">{formulario.revisao}</dd></div>
                <div><dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Data da revisão</dt><dd className="font-semibold text-slate-800">{formulario.data}</dd></div>
                <div className="sm:col-span-4"><dt className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Título</dt><dd className="font-semibold text-slate-800">{formulario.titulo}</dd></div>
              </dl>
            )}
          </BlocoEditavel>
        </div>
      ) : (
        <div className="space-y-4">
          <p className="text-xs text-slate-500" data-testid="resumo-colaboradores">
            <b className="text-slate-700">{contagemSituacao.Integrado}</b> integrados · <b className="text-slate-700">{contagemSituacao.Agendado}</b> agendados · <b className="text-slate-700">{contagemSituacao.Faltou}</b> faltaram · <b className="text-slate-700">{contagemSituacao['Sem registro']}</b> sem registro.
            {' '}“Sem registro” quer dizer que a pessoa não consta em nenhuma turma registrada aqui; não significa que não fez a integração.
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 min-w-[180px] max-w-xs">
              <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input value={buscaColab} onChange={e => setBuscaColab(e.target.value)} placeholder="Buscar colaborador" aria-label="Buscar colaborador" className={`${INPUT} w-full pl-8`} data-testid="busca-colab" />
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por situação">
              {(['todas', 'Integrado', 'Agendado', 'Faltou', 'Sem registro'] as const).map(s => (
                <button key={s} type="button" onClick={() => setSituacaoFiltro(s)} aria-pressed={situacaoFiltro === s} data-testid={`sit-${s}`}
                  className={`px-3 py-1.5 text-[11px] font-semibold rounded-full border ${situacaoFiltro === s ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{s === 'todas' ? 'Todos' : s}</button>
              ))}
            </div>
          </div>
          {colaboradores.length === 0 ? (
            <p className="text-center py-10 text-sm text-slate-400 border border-dashed border-slate-300 rounded-xl">O cadastro de colaboradores não carregou.</p>
          ) : linhasColab.length === 0 ? (
            <p className="text-center py-10 text-sm text-slate-400 border border-dashed border-slate-300 rounded-xl" data-testid="sem-colab">Ninguém neste filtro.</p>
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs min-w-[560px]" data-testid="tabela-colaboradores">
                <thead><tr className="text-left text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                  <th className="px-4 py-2.5">Colaborador</th><th className="px-3 py-2.5">Setor / função</th><th className="px-3 py-2.5">Situação</th><th className="px-3 py-2.5">Turma</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {linhasColab.map(({ c, s }) => (
                    <tr key={c.id} className="hover:bg-slate-50" data-testid={`colab-${c.id}`}>
                      <td className="px-4 py-2.5 font-semibold text-slate-800">{c.name}</td>
                      <td className="px-3 py-2.5 text-slate-600">{setorDe(c) || '—'}</td>
                      <td className="px-3 py-2.5"><Selo classes={COR_SITUACAO[s.situacao]}>{s.situacao}</Selo></td>
                      <td className="px-3 py-2.5 text-slate-600 whitespace-nowrap">{s.turma ? `${dataBR(s.turma.data)} · ${NOME_BASE[s.turma.base]}` : '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {modal && (
        <ModalTurma
          key={modal.turma?.id ?? 'nova'}
          turma={modal.turma} partes={modal.turma ? (partesPorTurma.get(modal.turma.id) ?? []) : []} colaboradores={colaboradores}
          formulario={formulario} conteudo={conteudo} saving={salvando} uploading={enviandoLista} erro={erroModal}
          onClose={fecharModal} onSalvar={salvarTurma} onExcluir={excluirTurma} onEnviarLista={enviarLista}
        />
      )}
    </div>
  );
}
