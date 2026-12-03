'use client';

import React, { useCallback, useMemo, useState } from 'react';
import {
  Plus, RefreshCw, Printer, Pencil, Trash2, Save, X, Users, Loader2, AlertCircle, CheckCircle2, CalendarDays,
  ClipboardCheck, BarChart3, ChevronUp, ChevronDown, CalendarClock, Search,
} from 'lucide-react';
import { supabase, hojeSP } from '@/lib/supabase';
import {
  TEMAS_DSS, NOME_TEMA, STATUS_DSS, SITUACOES_PRESENCA, FORMULARIO_DSS_PADRAO, PADRAO_SESSAO, MESES_PT,
  dataBR, diaMes, diaSemanaCurto, nomeDiaSemana, ehSegunda, anoDe, mesDe, formatarDuracaoDss,
  proximaSessao, anoPadrao, sessaoParaPresenca, calcularAssiduidade, mapaSituacoes, contarPaginas, montarListasDssHtml,
  type TemaDss, type StatusDss, type SituacaoPresenca, type SessaoDss, type ListaDss, type MembroDss, type PresencaDss, type FormularioDss,
} from '@/lib/dss';

// Treinamentos › DSS (Diálogo Semanal de Segurança): plano anual (uma sessão por segunda-feira), listas de presença por
// equipe no modelo FOR-TR-RCH-030-01 para imprimir (por equipe ou todas juntas), registro de presença e assiduidade.
// Plano próprio: não altera o Plano Geral Anual, a Matriz de Treinamentos nem o Score.

interface Props { onToast?: (msg: string, type?: 'success' | 'error') => void }
interface Colaborador { id: string; name: string; sector: string | null }
type Aba = 'plano' | 'imprimir' | 'presenca' | 'assiduidade' | 'equipes';
type Marcacao = SituacaoPresenca | '';

const INPUT = 'px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500';
const BTN_PRIMARIO = 'flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg';
const BTN_SECUNDARIO = 'flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg';
const PAGINA_BANCO = 1000;

const msgErro = (e: unknown) => (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e));

// ─── leitura dos registros (o banco devolve tipos soltos) ───────────────────
const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const textoOuNulo = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null);

function normalizarSessao(r: Record<string, unknown>): SessaoDss {
  return {
    id: texto(r.id), data: texto(r.data).slice(0, 10),
    tema: (TEMAS_DSS as string[]).includes(texto(r.tema)) ? (r.tema as TemaDss) : 'SST',
    assunto: texto(r.assunto), responsavel: texto(r.responsavel) || PADRAO_SESSAO.responsavel,
    duracao_minutos: Number(r.duracao_minutos) || PADRAO_SESSAO.duracao_minutos,
    instrutor: texto(r.instrutor), conteudo: textoOuNulo(r.conteudo),
    status: (STATUS_DSS as string[]).includes(texto(r.status)) ? (r.status as StatusDss) : 'Planejado',
    observacoes: textoOuNulo(r.observacoes),
  };
}
const normalizarLista = (r: Record<string, unknown>): ListaDss => ({
  id: texto(r.id), nome: texto(r.nome), local: texto(r.local), ordem: Number(r.ordem) || 0, ativa: r.ativa !== false,
});
const normalizarMembro = (r: Record<string, unknown>): MembroDss => ({
  id: texto(r.id), lista_id: texto(r.lista_id), employee_id: textoOuNulo(r.employee_id), nome: texto(r.nome),
  setor: textoOuNulo(r.setor), ordem: Number(r.ordem) || 0, ativo: r.ativo !== false,
});
function normalizarPresenca(r: Record<string, unknown>): PresencaDss | null {
  const situacao = texto(r.situacao);
  if (!(SITUACOES_PRESENCA as string[]).includes(situacao)) return null;
  return { id: texto(r.id), sessao_id: texto(r.sessao_id), membro_id: texto(r.membro_id), situacao: situacao as SituacaoPresenca };
}
function lerFormulario(linhas: Array<{ chave: string; valor: unknown }>): FormularioDss {
  const f = (linhas.find(l => l.chave === 'formulario')?.valor ?? {}) as Record<string, unknown>;
  return {
    codigo: texto(f.codigo) || FORMULARIO_DSS_PADRAO.codigo, titulo: texto(f.titulo) || FORMULARIO_DSS_PADRAO.titulo,
    data: texto(f.data) || FORMULARIO_DSS_PADRAO.data, revisao: texto(f.revisao) || FORMULARIO_DSS_PADRAO.revisao,
    titulo_treinamento: texto(f.titulo_treinamento) || FORMULARIO_DSS_PADRAO.titulo_treinamento,
  };
}

/** O banco devolve no máximo 1000 linhas por consulta: lê em páginas para não perder presenças. */
async function buscarTodas(db: NonNullable<typeof supabase>, tabela: string, ordem: string): Promise<Record<string, unknown>[]> {
  const linhas: Record<string, unknown>[] = [];
  for (let de = 0; ; de += PAGINA_BANCO) {
    const { data, error } = await db.from(tabela).select('*').order(ordem).range(de, de + PAGINA_BANCO - 1);
    if (error) throw error;
    linhas.push(...((data ?? []) as Record<string, unknown>[]));
    if (!data || data.length < PAGINA_BANCO) break;
  }
  return linhas;
}

// ─── peças de tela ──────────────────────────────────────────────────────────
function Tile({ id, rotulo, valor, sub, classes }: { id: string; rotulo: string; valor: number | string; sub: string; classes: string }) {
  return (
    <div data-testid={`tile-${id}`} className={`text-left rounded-xl border p-3.5 ${classes}`}>
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{rotulo}</p>
      <p className="text-2xl font-bold mt-1" data-testid={`valor-${id}`}>{valor}</p>
      <p className="text-[11px] opacity-80 mt-0.5 truncate" title={sub}>{sub}</p>
    </div>
  );
}

const COR_STATUS: Record<StatusDss, string> = { Planejado: 'bg-blue-100 text-blue-700', Realizado: 'bg-emerald-100 text-emerald-700', Cancelado: 'bg-slate-100 text-slate-500' };
const COR_TEMA: Record<TemaDss, string> = { QSMS: 'bg-violet-100 text-violet-700', SST: 'bg-orange-100 text-orange-700', SO: 'bg-rose-100 text-rose-700', MA: 'bg-green-100 text-green-700' };
const COR_SITUACAO: Record<SituacaoPresenca, { ativo: string; sigla: string }> = {
  Presente: { ativo: 'bg-emerald-600 text-white border-emerald-600', sigla: 'P' },
  Ausente: { ativo: 'bg-red-600 text-white border-red-600', sigla: 'A' },
  'Férias': { ativo: 'bg-sky-600 text-white border-sky-600', sigla: 'F' },
  Justificado: { ativo: 'bg-amber-500 text-white border-amber-500', sigla: 'J' },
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
function Vazio({ children, testid }: { children: React.ReactNode; testid?: string }) {
  return <div className="text-center py-12 text-sm text-slate-400 border border-dashed border-slate-300 rounded-xl" data-testid={testid}>{children}</div>;
}

const rotuloSessao = (s: SessaoDss) => `${diaMes(s.data)} ${diaSemanaCurto(s.data)} — ${s.assunto}${s.status === 'Cancelado' ? ' (cancelada)' : ''}`;

// ─── modal da sessão ────────────────────────────────────────────────────────
interface FormSessao { data: string; tema: TemaDss; assunto: string; minutos: string; instrutor: string; responsavel: string; status: StatusDss; conteudo: string; observacoes: string }

function ModalSessao({ sessao, dataSugerida, saving, erro, onClose, onSalvar, onExcluir }: {
  sessao: SessaoDss | null; dataSugerida: string; saving: boolean; erro: string | null;
  onClose: () => void; onSalvar: (f: FormSessao) => void; onExcluir: () => void;
}) {
  const [f, setF] = useState<FormSessao>(() => sessao ? {
    data: sessao.data, tema: sessao.tema, assunto: sessao.assunto, minutos: String(sessao.duracao_minutos), instrutor: sessao.instrutor,
    responsavel: sessao.responsavel, status: sessao.status, conteudo: sessao.conteudo ?? '', observacoes: sessao.observacoes ?? '',
  } : {
    data: dataSugerida, tema: PADRAO_SESSAO.tema, assunto: '', minutos: String(PADRAO_SESSAO.duracao_minutos),
    instrutor: PADRAO_SESSAO.instrutor, responsavel: PADRAO_SESSAO.responsavel, status: 'Planejado', conteudo: '', observacoes: '',
  });
  const set = <K extends keyof FormSessao>(k: K, v: FormSessao[K]) => setF(p => ({ ...p, [k]: v }));
  const minutos = Math.round(Number(f.minutos));
  const minutosOk = Number.isFinite(minutos) && minutos >= 5 && minutos <= 1440;
  const podeSalvar = !!f.data && f.assunto.trim().length > 0 && minutosOk && !saving;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4" role="dialog" aria-modal="true" aria-label={sessao ? 'Editar sessão de DSS' : 'Nova sessão de DSS'}>
      <form onSubmit={e => { e.preventDefault(); if (podeSalvar) onSalvar(f); }} className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[94vh] flex flex-col" data-testid="modal-sessao">
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">{sessao ? 'Editar sessão de DSS' : 'Nova sessão de DSS'}</h2>
            {sessao && <p className="text-xs text-slate-500 mt-0.5">{dataBR(sessao.data)} · {nomeDiaSemana(sessao.data)}</p>}
          </div>
          <button type="button" onClick={onClose} className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100" aria-label="Fechar"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Rotulo texto="Data *">
              <input type="date" value={f.data} onChange={e => set('data', e.target.value)} className={`${INPUT} w-full`} data-testid="f-data" required />
              {f.data && !ehSegunda(f.data) && <span className="block text-[10px] text-amber-700 mt-0.5">{nomeDiaSemana(f.data)}</span>}
            </Rotulo>
            <Rotulo texto="Tema *">
              <select value={f.tema} onChange={e => set('tema', e.target.value as TemaDss)} className={`${INPUT} w-full`} data-testid="f-tema">
                {TEMAS_DSS.map(t => <option key={t} value={t}>{t} — {NOME_TEMA[t]}</option>)}
              </select>
            </Rotulo>
            <Rotulo texto="Duração (min) *">
              <input value={f.minutos} onChange={e => set('minutos', e.target.value)} inputMode="numeric" className={`${INPUT} w-full ${minutosOk ? '' : 'border-red-400'}`} data-testid="f-minutos" />
              <span className="block text-[10px] text-slate-400 mt-0.5">{minutosOk ? formatarDuracaoDss(minutos) : 'use de 5 a 1440'}</span>
            </Rotulo>
            <Rotulo texto="Situação">
              <select value={f.status} onChange={e => set('status', e.target.value as StatusDss)} className={`${INPUT} w-full`} data-testid="f-status">
                {STATUS_DSS.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
            </Rotulo>
            <Rotulo texto="Assunto *" className="col-span-2 sm:col-span-4"><input value={f.assunto} onChange={e => set('assunto', e.target.value)} className={`${INPUT} w-full`} data-testid="f-assunto" /></Rotulo>
            <Rotulo texto="Instrutor (sai na lista)" className="col-span-2"><input value={f.instrutor} onChange={e => set('instrutor', e.target.value)} className={`${INPUT} w-full`} data-testid="f-instrutor" /></Rotulo>
            <Rotulo texto="Responsável" className="col-span-2"><input value={f.responsavel} onChange={e => set('responsavel', e.target.value)} className={`${INPUT} w-full`} data-testid="f-responsavel" /></Rotulo>
            <Rotulo texto="Conteúdo programático impresso (um item por linha; vazio = usa o assunto)" className="col-span-2 sm:col-span-4">
              <textarea value={f.conteudo} onChange={e => set('conteudo', e.target.value)} rows={3} className={`${INPUT} w-full`} data-testid="f-conteudo" />
            </Rotulo>
            <Rotulo texto="Observações" className="col-span-2 sm:col-span-4"><input value={f.observacoes} onChange={e => set('observacoes', e.target.value)} className={`${INPUT} w-full`} data-testid="f-obs" /></Rotulo>
          </div>
          {erro && <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5" role="alert" data-testid="erro-modal"><AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>{erro}</span></div>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 p-4 sm:p-5 border-t border-slate-100">
          <div>{sessao && <button type="button" onClick={onExcluir} disabled={saving} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50" data-testid="btn-excluir-sessao"><Trash2 className="w-3.5 h-3.5" />Excluir sessão</button>}</div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} disabled={saving} className={BTN_SECUNDARIO}>Cancelar</button>
            <button type="submit" disabled={!podeSalvar} className={BTN_PRIMARIO} data-testid="btn-salvar-sessao">
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}{saving ? 'Salvando…' : 'Salvar'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

// ─── painel de presença de uma sessão (renasce com a chave: sessão + versão dos dados) ──────────
function PainelPresenca({ sessao, listas, membros, presencas, salvando, onSalvar }: {
  sessao: SessaoDss; listas: ListaDss[]; membros: MembroDss[]; presencas: PresencaDss[]; salvando: boolean;
  onSalvar: (marcacoes: Record<string, Marcacao>) => void;
}) {
  const inicial = useMemo(() => {
    const m: Record<string, Marcacao> = {};
    for (const p of presencas) m[p.membro_id] = p.situacao;
    return m;
  }, [presencas]);
  const [marc, setMarc] = useState<Record<string, Marcacao>>(inicial);

  const visiveis = useMemo(() => membros.filter(m => m.ativo || inicial[m.id]), [membros, inicial]);
  const marcar = (id: string, v: Marcacao) => setMarc(p => ({ ...p, [id]: p[id] === v ? '' : v }));
  const marcarLista = (ids: string[], v: Marcacao) => setMarc(p => { const n = { ...p }; for (const id of ids) n[id] = v; return n; });
  const contagem = useMemo(() => {
    const c: Record<Marcacao, number> = { Presente: 0, Ausente: 0, 'Férias': 0, Justificado: 0, '': 0 };
    for (const m of visiveis) c[marc[m.id] ?? '']++;
    return c;
  }, [visiveis, marc]);
  const mudou = visiveis.some(m => (marc[m.id] ?? '') !== (inicial[m.id] ?? ''));
  const cancelada = sessao.status === 'Cancelado';

  return (
    <div className="space-y-3" data-testid="painel-presenca">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]" data-testid="contagem-presenca">
          {SITUACOES_PRESENCA.map(s => <Selo key={s} classes="bg-slate-100 text-slate-700">{s}: <b className="ml-1" data-testid={`cont-${s}`}>{contagem[s]}</b></Selo>)}
          <Selo classes="bg-slate-50 text-slate-400 border border-slate-200">Sem marcação: <b className="ml-1" data-testid="cont-vazio">{contagem['']}</b></Selo>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" onClick={() => marcarLista(visiveis.map(m => m.id), 'Presente')} disabled={cancelada} className={BTN_SECUNDARIO} data-testid="todos-presentes"><CheckCircle2 className="w-3.5 h-3.5" />Todos presentes</button>
          <button type="button" onClick={() => setMarc(inicial)} disabled={!mudou} className={BTN_SECUNDARIO} data-testid="desfazer-presenca">Desfazer</button>
          <button type="button" onClick={() => onSalvar(marc)} disabled={!mudou || salvando || cancelada} className={BTN_PRIMARIO} data-testid="salvar-presenca">
            {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}{salvando ? 'Salvando…' : 'Salvar presença'}
          </button>
        </div>
      </div>
      {cancelada && <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">Esta sessão está cancelada. Mude a situação para registrar presença.</p>}
      <p className="text-[11px] text-slate-500">P = Presente · A = Ausente · F = Férias · J = Justificado. Clique de novo na mesma letra para limpar. Ao salvar com alguém presente, a sessão passa a Realizada.</p>

      {listas.map(l => {
        const doGrupo = visiveis.filter(m => m.lista_id === l.id);
        if (doGrupo.length === 0) return null;
        const ids = doGrupo.map(m => m.id);
        return (
          <section key={l.id} className="bg-white border border-slate-200 rounded-xl" data-testid={`presenca-lista-${l.nome}`}>
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 border-b border-slate-100">
              <h3 className="text-xs font-bold text-slate-700">{l.nome} <span className="font-normal text-slate-400">· {doGrupo.length} {doGrupo.length === 1 ? 'pessoa' : 'pessoas'}</span></h3>
              <div className="flex gap-1.5">
                <button type="button" onClick={() => marcarLista(ids, 'Presente')} disabled={cancelada} className="px-2.5 py-1 text-[11px] font-semibold text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-lg disabled:opacity-50" data-testid={`lista-presentes-${l.nome}`}>Todos presentes</button>
                <button type="button" onClick={() => marcarLista(ids, '')} disabled={cancelada} className="px-2.5 py-1 text-[11px] font-semibold text-slate-500 hover:bg-slate-100 rounded-lg disabled:opacity-50">Limpar</button>
              </div>
            </div>
            <ul className="divide-y divide-slate-100">
              {doGrupo.map(m => (
                <li key={m.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2" data-testid={`pessoa-${m.id}`}>
                  <div className="flex-1 min-w-[170px]">
                    <p className="text-xs font-semibold text-slate-800">{m.nome}{!m.ativo && <span className="ml-1.5 text-[10px] font-normal text-slate-400">(inativo)</span>}</p>
                    <p className="text-[11px] text-slate-400">{m.setor ?? ''}</p>
                  </div>
                  <div className="flex gap-1" role="group" aria-label={`Presença de ${m.nome}`}>
                    {SITUACOES_PRESENCA.map(s => {
                      const ativo = marc[m.id] === s;
                      return (
                        <button key={s} type="button" disabled={cancelada} onClick={() => marcar(m.id, s)} aria-pressed={ativo} title={s} data-testid={`marca-${m.id}-${s}`}
                          className={`w-8 h-8 text-[11px] font-bold rounded-lg border disabled:opacity-50 ${ativo ? COR_SITUACAO[s].ativo : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}>{COR_SITUACAO[s].sigla}</button>
                      );
                    })}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

// ─── linha de membro na aba Equipes (edita ao sair do campo) ────────────────
function LinhaMembro({ m, indice, total, ocupado, onMudar, onMover, onExcluir }: {
  m: MembroDss; indice: number; total: number; ocupado: boolean;
  onMudar: (patch: Partial<Pick<MembroDss, 'nome' | 'setor' | 'ativo'>>) => void; onMover: (dir: -1 | 1) => void; onExcluir: () => void;
}) {
  const [nome, setNome] = useState(m.nome);
  const [setor, setSetor] = useState(m.setor ?? '');
  const gravaNome = () => { const n = nome.trim(); if (!n) { setNome(m.nome); return; } if (n !== m.nome) onMudar({ nome: n }); };
  const gravaSetor = () => { const s = setor.trim(); if (s !== (m.setor ?? '')) onMudar({ setor: s || null }); };
  return (
    <li className={`flex flex-wrap items-center gap-2 px-3 py-2 ${m.ativo ? '' : 'bg-slate-50'}`} data-testid={`membro-${m.id}`}>
      <div className="flex flex-col">
        <button type="button" onClick={() => onMover(-1)} disabled={ocupado || indice === 0} className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-30" aria-label={`Subir ${m.nome}`}><ChevronUp className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => onMover(1)} disabled={ocupado || indice === total - 1} className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-30" aria-label={`Descer ${m.nome}`}><ChevronDown className="w-3.5 h-3.5" /></button>
      </div>
      <input value={nome} onChange={e => setNome(e.target.value)} onBlur={gravaNome} disabled={ocupado} aria-label="Nome" className={`${INPUT} flex-1 min-w-[170px]`} />
      <input value={setor} onChange={e => setSetor(e.target.value)} onBlur={gravaSetor} disabled={ocupado} aria-label="Setor" placeholder="Setor" className={`${INPUT} w-40`} />
      {!m.employee_id && <Selo classes="bg-slate-100 text-slate-500">fora do cadastro</Selo>}
      <label className="flex items-center gap-1.5 text-[11px] text-slate-500 shrink-0" title="Quem saiu fica inativo: some da lista impressa e da presença, e o histórico fica guardado">
        <input type="checkbox" checked={m.ativo} disabled={ocupado} onChange={e => onMudar({ ativo: e.target.checked })} className="accent-emerald-600" data-testid={`ativo-${m.id}`} /> Ativo
      </label>
      <button type="button" onClick={onExcluir} disabled={ocupado} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-50" aria-label={`Excluir ${m.nome}`}><Trash2 className="w-3.5 h-3.5" /></button>
    </li>
  );
}

// ─── tela ───────────────────────────────────────────────────────────────────
export default function DssScreen({ onToast }: Props) {
  const [hoje] = useState(() => hojeSP());

  const [sessoes, setSessoes] = useState<SessaoDss[]>([]);
  const [listas, setListas] = useState<ListaDss[]>([]);
  const [membros, setMembros] = useState<MembroDss[]>([]);
  const [presencas, setPresencas] = useState<PresencaDss[]>([]);
  const [colaboradores, setColaboradores] = useState<Colaborador[]>([]);
  const [formulario, setFormulario] = useState<FormularioDss>(FORMULARIO_DSS_PADRAO);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);

  const [aba, setAba] = useState<Aba>('plano');
  const [anoSel, setAnoSel] = useState<number | null>(null);
  const [filtroTema, setFiltroTema] = useState<TemaDss | 'todos'>('todos');
  const [filtroStatus, setFiltroStatus] = useState<StatusDss | 'todos'>('todos');

  const [modal, setModal] = useState<{ sessao: SessaoDss | null } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const [imprSessaoId, setImprSessaoId] = useState<string | null>(null);
  const [imprQtd, setImprQtd] = useState(1);
  const [imprListas, setImprListas] = useState<Set<string> | null>(null);

  const [presSessaoId, setPresSessaoId] = useState<string | null>(null);
  const [salvandoPresenca, setSalvandoPresenca] = useState(false);

  const [listaFiltro, setListaFiltro] = useState<string>('todas');
  const [soComFaltas, setSoComFaltas] = useState(false);
  const [buscaNome, setBuscaNome] = useState('');

  const [equipeId, setEquipeId] = useState<string | null>(null);
  const [ocupadoEquipe, setOcupadoEquipe] = useState(false);
  const [novoColab, setNovoColab] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [novoSetor, setNovoSetor] = useState('');
  const [novaEquipe, setNovaEquipe] = useState('');
  const [editForm, setEditForm] = useState<FormularioDss | null>(null);

  const carregar = useCallback(async () => {
    if (!supabase) { setErroCarga('O banco de dados não está configurado neste ambiente.'); setCarregando(false); return; }
    try {
      const [s, l, m, p, c, e] = await Promise.all([
        buscarTodas(supabase, 'dss_sessoes', 'data'),
        buscarTodas(supabase, 'dss_listas', 'ordem'),
        buscarTodas(supabase, 'dss_membros', 'ordem'),
        buscarTodas(supabase, 'dss_presencas', 'id'),
        supabase.from('dss_config').select('chave, valor'),
        supabase.from('employees').select('id, name, sector').order('name'),
      ]);
      if (c.error) throw c.error;
      setSessoes(s.map(normalizarSessao));
      setListas(l.map(normalizarLista));
      setMembros(m.map(normalizarMembro));
      setPresencas(p.map(normalizarPresenca).filter((x): x is PresencaDss => !!x));
      setFormulario(lerFormulario((c.data ?? []) as Array<{ chave: string; valor: unknown }>));
      // O cadastro de colaboradores só serve para escolher nomes: se falhar, o resto da tela continua.
      setColaboradores(e.error ? [] : (e.data ?? []).map(r => ({ id: texto(r.id), name: texto(r.name), sector: textoOuNulo(r.sector) })));
      setErroCarga(null);
      setVersao(v => v + 1);
    } catch (err) {
      setErroCarga(msgErro(err));
    } finally {
      setCarregando(false);
    }
  }, []);

  useState(() => { void carregar(); return null; });

  // ─── derivados ────────────────────────────────────────────────────────────
  const anos = useMemo(() => [...new Set(sessoes.map(s => anoDe(s.data)))].sort((a, b) => a - b), [sessoes]);
  const ano = anoSel !== null && anos.includes(anoSel) ? anoSel : anoPadrao(sessoes, hoje);
  const sessoesAno = useMemo(() => sessoes.filter(s => anoDe(s.data) === ano).sort((a, b) => a.data.localeCompare(b.data)), [sessoes, ano]);
  const listasAtivas = useMemo(() => listas.filter(l => l.ativa).sort((a, b) => a.ordem - b.ordem), [listas]);
  const membrosPorLista = useMemo(() => {
    const m = new Map<string, MembroDss[]>();
    for (const x of membros) m.set(x.lista_id, [...(m.get(x.lista_id) ?? []), x]);
    for (const arr of m.values()) arr.sort((a, b) => a.ordem - b.ordem);
    return m;
  }, [membros]);
  const proxima = useMemo(() => proximaSessao(sessoes, hoje), [sessoes, hoje]);

  const resumo = useMemo(() => {
    const realizadas = sessoesAno.filter(s => s.status === 'Realizado').length;
    const validas = sessoesAno.filter(s => s.status !== 'Cancelado').length;
    const pendentes = sessoesAno.filter(s => s.status === 'Planejado' && s.data < hoje).length;
    return { realizadas, validas, pendentes };
  }, [sessoesAno, hoje]);

  const sessoesFiltradas = useMemo(() => sessoesAno.filter(s =>
    (filtroTema === 'todos' || s.tema === filtroTema) && (filtroStatus === 'todos' || s.status === filtroStatus)), [sessoesAno, filtroTema, filtroStatus]);
  const porMes = useMemo(() => {
    const m = new Map<number, SessaoDss[]>();
    for (const s of sessoesFiltradas) m.set(mesDe(s.data), [...(m.get(mesDe(s.data)) ?? []), s]);
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [sessoesFiltradas]);

  // Imprimir: sessão e equipes escolhidas (sem escolha ainda = a próxima sessão e todas as equipes)
  const sessaoImpr = sessoesAno.find(s => s.id === imprSessaoId) ?? (proxima && anoDe(proxima.data) === ano ? proxima : null) ?? sessoesAno[0] ?? null;
  const listasImprIds = imprListas ?? new Set(listasAtivas.map(l => l.id));
  const listasParaImprimir = listasAtivas.filter(l => listasImprIds.has(l.id));
  const sessoesParaImprimir = useMemo(() => {
    if (!sessaoImpr) return [];
    return sessoesAno.filter(s => s.status !== 'Cancelado' && s.data >= sessaoImpr.data).slice(0, imprQtd);
  }, [sessoesAno, sessaoImpr, imprQtd]);
  const dadosImpressao = useMemo(() => listasParaImprimir.map(l => ({
    lista: l, membros: (membrosPorLista.get(l.id) ?? []).filter(m => m.ativo).map(m => ({ nome: m.nome, setor: m.setor })),
  })), [listasParaImprimir, membrosPorLista]);
  const totalPaginas = contarPaginas(dadosImpressao, sessoesParaImprimir.length);

  // Presença
  const sessaoPres = sessoesAno.find(s => s.id === presSessaoId) ?? sessaoParaPresenca(sessoesAno, hoje);
  const membrosDeListasAtivas = useMemo(() => { const ids = new Set(listasAtivas.map(l => l.id)); return membros.filter(m => ids.has(m.lista_id)); }, [membros, listasAtivas]);
  const presencasDaSessao = useMemo(() => presencas.filter(p => sessaoPres && p.sessao_id === sessaoPres.id), [presencas, sessaoPres]);

  // Assiduidade (só sessões já realizadas no ano)
  const situacaoPor = useMemo(() => mapaSituacoes(presencas), [presencas]);
  const realizadasAno = useMemo(() => sessoesAno.filter(s => s.status === 'Realizado'), [sessoesAno]);
  const linhasAssid = useMemo(() => {
    const q = buscaNome.trim().toLowerCase();
    return listasAtivas.flatMap(l => (membrosPorLista.get(l.id) ?? []).map(m => ({ l, m, a: calcularAssiduidade(m.id, realizadasAno, situacaoPor) })))
      .filter(x => (x.m.ativo || x.a.base > 0 || x.a.ferias > 0 || x.a.justificados > 0)
        && (listaFiltro === 'todas' || x.l.id === listaFiltro)
        && (!soComFaltas || x.a.ausentes > 0)
        && (!q || x.m.nome.toLowerCase().includes(q)));
  }, [listasAtivas, membrosPorLista, realizadasAno, situacaoPor, listaFiltro, soComFaltas, buscaNome]);
  const resumoAssid = useMemo(() => {
    const todas = listasAtivas.flatMap(l => (membrosPorLista.get(l.id) ?? []).map(m => ({ l, a: calcularAssiduidade(m.id, realizadasAno, situacaoPor) })));
    const pres = todas.reduce((n, x) => n + x.a.presentes, 0);
    const base = todas.reduce((n, x) => n + x.a.base, 0);
    const comFalta = todas.filter(x => x.a.ausentes > 0).length;
    const porLista = listasAtivas.map(l => {
      const xs = todas.filter(x => x.l.id === l.id);
      const p = xs.reduce((n, x) => n + x.a.presentes, 0), b = xs.reduce((n, x) => n + x.a.base, 0);
      return { l, pct: b === 0 ? null : Math.round((p / b) * 100), base: b };
    });
    return { pct: base === 0 ? null : Math.round((pres / base) * 100), comFalta, porLista };
  }, [listasAtivas, membrosPorLista, realizadasAno, situacaoPor]);

  // Equipes
  const equipe = listas.find(l => l.id === equipeId) ?? listas.slice().sort((a, b) => a.ordem - b.ordem)[0] ?? null;
  const membrosEquipe = equipe ? (membrosPorLista.get(equipe.id) ?? []) : [];

  // ─── ações: sessão ────────────────────────────────────────────────────────
  const fecharModal = useCallback(() => { setModal(null); setErroModal(null); }, []);

  const salvarSessao = async (f: FormSessao) => {
    if (!supabase || !modal) return;
    const existente = modal.sessao;
    setSalvando(true); setErroModal(null);
    try {
      const payload = {
        data: f.data, tema: f.tema, assunto: f.assunto.trim(), duracao_minutos: Math.round(Number(f.minutos)),
        instrutor: f.instrutor.trim(), responsavel: f.responsavel.trim() || PADRAO_SESSAO.responsavel, status: f.status,
        conteudo: f.conteudo.trim() || null, observacoes: f.observacoes.trim() || null,
      };
      const { error } = existente
        ? await supabase.from('dss_sessoes').update(payload).eq('id', existente.id)
        : await supabase.from('dss_sessoes').insert(payload);
      if (error) throw error;
      await carregar();
      onToast?.(existente ? 'Sessão atualizada.' : 'Sessão criada.', 'success');
      fecharModal();
    } catch (e) {
      setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const excluirSessao = async () => {
    const s = modal?.sessao;
    if (!s || !supabase) return;
    const n = presencas.filter(p => p.sessao_id === s.id).length;
    if (!window.confirm(`Excluir a sessão de ${dataBR(s.data)} (${s.assunto})${n ? ` e as ${n} presenças registradas nela` : ''}? Isso não dá para desfazer.`)) return;
    setSalvando(true); setErroModal(null);
    try {
      const { error } = await supabase.from('dss_sessoes').delete().eq('id', s.id);
      if (error) throw error;
      await carregar();
      onToast?.('Sessão excluída.', 'success');
      fecharModal();
    } catch (e) {
      setErroModal(`Não foi possível excluir: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  // ─── ações: imprimir ──────────────────────────────────────────────────────
  const imprimir = () => {
    if (sessoesParaImprimir.length === 0 || dadosImpressao.length === 0) return;
    const pw = window.open('', '_blank');
    if (!pw) { onToast?.('Permita pop-ups para imprimir as listas.', 'error'); return; }
    pw.document.write(montarListasDssHtml({
      sessoes: sessoesParaImprimir, listas: dadosImpressao.map(d => ({ lista: d.lista, membros: d.membros })),
      formulario, origem: window.location.origin,
    }));
    pw.document.close();
  };
  const alternarListaImpr = (id: string) => {
    const novo = new Set(listasImprIds);
    if (novo.has(id)) novo.delete(id); else novo.add(id);
    setImprListas(novo);
  };
  const irParaImprimir = (s: SessaoDss) => { setImprSessaoId(s.id); setAba('imprimir'); };
  const irParaPresenca = (s: SessaoDss) => { setPresSessaoId(s.id); setAba('presenca'); };

  // ─── ações: presença ──────────────────────────────────────────────────────
  const salvarPresenca = async (marc: Record<string, Marcacao>) => {
    if (!supabase || !sessaoPres) return;
    setSalvandoPresenca(true);
    try {
      const antes = new Map(presencasDaSessao.map(p => [p.membro_id, p] as const));
      const ids = new Set(membros.map(m => m.id));
      const gravar: Array<{ sessao_id: string; membro_id: string; situacao: SituacaoPresenca }> = [];
      const apagar: string[] = [];
      for (const [membroId, v] of Object.entries(marc)) {
        if (!ids.has(membroId)) continue;
        const ant = antes.get(membroId);
        if (v === '') { if (ant) apagar.push(ant.id); continue; }
        if (!ant || ant.situacao !== v) gravar.push({ sessao_id: sessaoPres.id, membro_id: membroId, situacao: v });
      }
      if (gravar.length) {
        const { error } = await supabase.from('dss_presencas').upsert(gravar, { onConflict: 'sessao_id,membro_id' });
        if (error) throw error;
      }
      if (apagar.length) {
        const { error } = await supabase.from('dss_presencas').delete().in('id', apagar);
        if (error) throw error;
      }
      const haPresente = Object.values(marc).some(v => v === 'Presente');
      const viraRealizada = sessaoPres.status === 'Planejado' && haPresente;
      if (viraRealizada) {
        const { error } = await supabase.from('dss_sessoes').update({ status: 'Realizado' }).eq('id', sessaoPres.id);
        if (error) throw error;
      }
      await carregar();
      onToast?.(viraRealizada ? 'Presença salva e sessão marcada como Realizada.' : 'Presença salva.', 'success');
    } catch (e) {
      await carregar();
      onToast?.(`Não foi possível salvar a presença: ${msgErro(e)}`, 'error');
    } finally {
      setSalvandoPresenca(false);
    }
  };

  // ─── ações: equipes (cada alteração é gravada na hora) ────────────────────
  const executarEquipe = async (acao: () => PromiseLike<{ error: { message: string } | null }>, ok?: string) => {
    setOcupadoEquipe(true);
    try {
      const { error } = await acao();
      if (error) throw error;
      await carregar();
      if (ok) onToast?.(ok, 'success');
    } catch (e) {
      await carregar();
      onToast?.(`Não foi possível salvar: ${msgErro(e)}`, 'error');
    } finally {
      setOcupadoEquipe(false);
    }
  };
  const proximaOrdem = (lista: string) => (membrosPorLista.get(lista) ?? []).reduce((n, m) => Math.max(n, m.ordem), 0) + 1;

  const incluirDoCadastro = async (id: string) => {
    const c = colaboradores.find(x => x.id === id);
    if (!c || !supabase || !equipe) return;
    await executarEquipe(() => supabase!.from('dss_membros').insert({ lista_id: equipe.id, employee_id: c.id, nome: c.name, setor: c.sector, ordem: proximaOrdem(equipe.id) }), `${c.name} incluído(a).`);
    setNovoColab('');
  };
  const incluirAvulso = async () => {
    const n = novoNome.trim();
    if (!n || !supabase || !equipe) return;
    await executarEquipe(() => supabase!.from('dss_membros').insert({ lista_id: equipe.id, employee_id: null, nome: n, setor: novoSetor.trim() || null, ordem: proximaOrdem(equipe.id) }), `${n} incluído(a).`);
    setNovoNome(''); setNovoSetor('');
  };
  const mudarMembro = (m: MembroDss, patch: Partial<Pick<MembroDss, 'nome' | 'setor' | 'ativo'>>) => {
    if (!supabase) return;
    void executarEquipe(() => supabase!.from('dss_membros').update(patch).eq('id', m.id));
  };
  const moverMembro = (m: MembroDss, dir: -1 | 1) => {
    if (!supabase) return;
    const arr = membrosEquipe;
    const i = arr.findIndex(x => x.id === m.id);
    const vizinho = arr[i + dir];
    if (!vizinho) return;
    // as posições trocam; se duas pessoas tiverem a mesma posição, reordena a lista toda
    const nova = arr.slice(); nova[i] = vizinho; nova[i + dir] = m;
    void executarEquipe(async () => {
      for (const [pos, x] of nova.entries()) {
        if (x.ordem === pos + 1) continue;
        const { error } = await supabase!.from('dss_membros').update({ ordem: pos + 1 }).eq('id', x.id);
        if (error) return { error };
      }
      return { error: null };
    });
  };
  const excluirMembro = (m: MembroDss) => {
    if (!supabase) return;
    const n = presencas.filter(p => p.membro_id === m.id).length;
    const aviso = n ? `${m.nome} tem ${n} presenças registradas, que serão apagadas junto. Para guardar o histórico, desmarque “Ativo” em vez de excluir.\n\nExcluir mesmo assim?` : `Excluir ${m.nome} da lista?`;
    if (!window.confirm(aviso)) return;
    void executarEquipe(() => supabase!.from('dss_membros').delete().eq('id', m.id), `${m.nome} excluído(a).`);
  };
  const criarEquipe = async () => {
    const n = novaEquipe.trim();
    if (!n || !supabase) return;
    if (listas.some(l => l.nome.toLowerCase() === n.toLowerCase())) { onToast?.('Já existe uma equipe com esse nome.', 'error'); return; }
    const ordem = listas.reduce((x, l) => Math.max(x, l.ordem), 0) + 1;
    await executarEquipe(() => supabase!.from('dss_listas').insert({ nome: n, local: 'MC', ordem }), 'Equipe criada.');
    setNovaEquipe('');
  };
  const mudarEquipe = (patch: Partial<Pick<ListaDss, 'nome' | 'local' | 'ativa'>>) => {
    if (!supabase || !equipe) return;
    void executarEquipe(() => supabase!.from('dss_listas').update(patch).eq('id', equipe.id));
  };
  const excluirEquipe = () => {
    if (!supabase || !equipe) return;
    if (membrosEquipe.length > 0) return;
    if (!window.confirm(`Excluir a equipe “${equipe.nome}”? Ela está vazia.`)) return;
    void executarEquipe(() => supabase!.from('dss_listas').delete().eq('id', equipe.id), 'Equipe excluída.');
    setEquipeId(null);
  };
  const salvarFormulario = async () => {
    if (!supabase || !editForm) return;
    await executarEquipe(() => supabase!.from('dss_config').upsert({ chave: 'formulario', valor: editForm }, { onConflict: 'chave' }), 'Dados do formulário salvos.');
    setEditForm(null);
  };

  // ─── abas ─────────────────────────────────────────────────────────────────
  const abas: Array<{ id: Aba; rotulo: string; icone: React.ReactNode; n: number }> = [
    { id: 'plano', rotulo: 'Plano', icone: <CalendarDays className="w-3.5 h-3.5" />, n: sessoesAno.length },
    { id: 'imprimir', rotulo: 'Imprimir listas', icone: <Printer className="w-3.5 h-3.5" />, n: listasAtivas.length },
    { id: 'presenca', rotulo: 'Presença', icone: <ClipboardCheck className="w-3.5 h-3.5" />, n: resumo.pendentes },
    { id: 'assiduidade', rotulo: 'Assiduidade', icone: <BarChart3 className="w-3.5 h-3.5" />, n: realizadasAno.length },
    { id: 'equipes', rotulo: 'Equipes', icone: <Users className="w-3.5 h-3.5" />, n: membros.filter(m => m.ativo).length },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-4" data-testid="dss-screen">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-800">DSS — Diálogo Semanal de Segurança</h2>
          <p className="text-[11px] text-slate-500">Uma sessão por segunda-feira · listas de presença no modelo {formulario.codigo} · plano {ano}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {anos.length > 1 && (
            <select value={ano} onChange={e => { setAnoSel(Number(e.target.value)); setImprSessaoId(null); setPresSessaoId(null); }} className={INPUT} aria-label="Ano do plano" data-testid="sel-ano">
              {anos.map(a => <option key={a} value={a}>{a}</option>)}
            </select>
          )}
          <button type="button" onClick={() => void carregar()} className={BTN_SECUNDARIO} data-testid="btn-atualizar"><RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} />Atualizar</button>
          <button type="button" onClick={() => { setErroModal(null); setModal({ sessao: null }); }} className={BTN_PRIMARIO} data-testid="btn-nova-sessao"><Plus className="w-3.5 h-3.5" />Nova sessão</button>
        </div>
      </div>

      <div className="flex gap-1 border-b border-slate-200 overflow-x-auto" role="tablist">
        {abas.map(({ id, rotulo, icone, n }) => {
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

      {carregando && sessoes.length === 0 && !erroCarga ? (
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-400"><Loader2 className="w-4 h-4 animate-spin" /> Carregando o DSS…</div>
      ) : erroCarga && sessoes.length === 0 && listas.length === 0 ? (
        <div className="text-center py-16 text-sm text-slate-400 border border-dashed border-slate-300 rounded-xl" data-testid="carga-falhou">Os dados não chegaram. Use “Atualizar” para tentar de novo.</div>
      ) : aba === 'plano' ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
            <Tile id="sessoes" rotulo={`Sessões em ${ano}`} valor={resumo.validas} sub="uma por semana" classes="bg-white text-slate-800 border-slate-200" />
            <Tile id="realizadas" rotulo="Realizadas" valor={resumo.realizadas} sub={`de ${resumo.validas} planejadas`} classes="bg-emerald-50 text-emerald-800 border-emerald-200" />
            <Tile id="proxima" rotulo="Próxima sessão" valor={proxima ? diaMes(proxima.data) : '—'} sub={proxima ? proxima.assunto : 'nenhuma planejada'} classes="bg-blue-50 text-blue-800 border-blue-200" />
            <Tile id="pendentes" rotulo="Presença a registrar" valor={resumo.pendentes} sub={resumo.pendentes === 0 ? 'nada atrasado' : 'sessões passadas sem registro'} classes={resumo.pendentes > 0 ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-white text-slate-800 border-slate-200'} />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por tema">
              {(['todos', ...TEMAS_DSS] as const).map(t => (
                <button key={t} type="button" onClick={() => setFiltroTema(t)} aria-pressed={filtroTema === t} data-testid={`tema-${t}`} title={t === 'todos' ? 'Todos os temas' : NOME_TEMA[t]}
                  className={`px-3 py-1.5 text-[11px] font-semibold rounded-full border ${filtroTema === t ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{t === 'todos' ? 'Todos os temas' : t}</button>
              ))}
            </div>
            <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por situação">
              {(['todos', ...STATUS_DSS] as const).map(s => (
                <button key={s} type="button" onClick={() => setFiltroStatus(s)} aria-pressed={filtroStatus === s} data-testid={`status-${s}`}
                  className={`px-3 py-1.5 text-[11px] font-semibold rounded-full border ${filtroStatus === s ? 'bg-slate-800 text-white border-slate-800' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>{s === 'todos' ? 'Todas' : s}</button>
              ))}
            </div>
          </div>
          <p className="text-[11px] text-slate-500">SST = Segurança do Trabalho · SO = Saúde Ocupacional · MA = Meio Ambiente · QSMS = Política e resultados do sistema de gestão.</p>

          {sessoesAno.length === 0 ? (
            <Vazio testid="sem-sessoes"><CalendarClock className="w-8 h-8 text-slate-300 mx-auto mb-2" />Nenhuma sessão em {ano}. Crie a primeira em “Nova sessão”.</Vazio>
          ) : porMes.length === 0 ? (
            <Vazio testid="sem-resultado">Nenhuma sessão neste filtro.</Vazio>
          ) : porMes.map(([mes, lista]) => (
            <section key={mes} className="bg-white border border-slate-200 rounded-xl" data-testid={`mes-${mes}`}>
              <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">{MESES_PT[mes - 1]}</h3>
                <span className="text-[11px] text-slate-400">{lista.length} {lista.length === 1 ? 'sessão' : 'sessões'}</span>
              </div>
              <ul className="divide-y divide-slate-100">
                {lista.map(s => (
                  <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 hover:bg-slate-50" data-testid={`sessao-${s.data}`}>
                    <div className="w-[74px] shrink-0">
                      <p className="text-xs font-bold text-slate-800">{diaMes(s.data)}</p>
                      <p className={`text-[11px] ${ehSegunda(s.data) ? 'text-slate-400' : 'text-amber-700 font-semibold'}`}>{nomeDiaSemana(s.data).replace('-feira', '')}</p>
                    </div>
                    <Selo classes={COR_TEMA[s.tema]}><span title={NOME_TEMA[s.tema]}>{s.tema}</span></Selo>
                    <p className="flex-1 min-w-[180px] text-xs font-semibold text-slate-700">{s.assunto}{s.observacoes && <span className="block font-normal text-[11px] text-slate-400">{s.observacoes}</span>}</p>
                    <span className="text-[11px] text-slate-500 whitespace-nowrap">{formatarDuracaoDss(s.duracao_minutos)}</span>
                    <Selo classes={COR_STATUS[s.status]}>{s.status}</Selo>
                    <div className="flex shrink-0">
                      <button type="button" onClick={() => irParaPresenca(s)} className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50" title="Registrar presença" aria-label="Registrar presença" data-testid={`presenca-${s.data}`}><ClipboardCheck className="w-4 h-4" /></button>
                      <button type="button" onClick={() => irParaImprimir(s)} className="p-1.5 rounded-lg text-slate-500 hover:text-emerald-700 hover:bg-emerald-50" title="Imprimir listas desta sessão" aria-label="Imprimir listas desta sessão" data-testid={`imprimir-${s.data}`}><Printer className="w-4 h-4" /></button>
                      <button type="button" onClick={() => { setErroModal(null); setModal({ sessao: s }); }} className="p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100" title="Editar sessão" aria-label="Editar sessão" data-testid={`editar-${s.data}`}><Pencil className="w-4 h-4" /></button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      ) : aba === 'imprimir' ? (
        <div className="space-y-4" data-testid="painel-imprimir">
          {!sessaoImpr ? <Vazio>Não há sessões em {ano} para imprimir.</Vazio> : (
            <>
              <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">1 · Sessão</h3>
                <div className="grid sm:grid-cols-[1fr_auto] gap-3 items-end">
                  <Rotulo texto="Começar em">
                    <select value={sessaoImpr.id} onChange={e => setImprSessaoId(e.target.value)} className={`${INPUT} w-full`} data-testid="impr-sessao">
                      {sessoesAno.map(s => <option key={s.id} value={s.id}>{rotuloSessao(s)}</option>)}
                    </select>
                  </Rotulo>
                  <Rotulo texto="Quantas semanas imprimir">
                    <select value={imprQtd} onChange={e => setImprQtd(Number(e.target.value))} className={`${INPUT} w-full`} data-testid="impr-qtd">
                      {[1, 2, 3, 4, 5].map(n => <option key={n} value={n}>{n === 1 ? 'só esta' : `esta + as ${n - 1} seguintes`}</option>)}
                    </select>
                  </Rotulo>
                </div>
                <p className="text-[11px] text-slate-500" data-testid="impr-resumo-sessoes">
                  {sessoesParaImprimir.length === 0 ? 'Nenhuma sessão válida a partir daqui.' : sessoesParaImprimir.map(s => `${diaMes(s.data)} — ${s.assunto}`).join('  ·  ')}
                </p>
              </section>

              <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">2 · Equipes (listas)</h3>
                  <div className="flex gap-1.5">
                    <button type="button" onClick={() => setImprListas(new Set(listasAtivas.map(l => l.id)))} className={BTN_SECUNDARIO} data-testid="impr-todas">Todas</button>
                    <button type="button" onClick={() => setImprListas(new Set())} className={BTN_SECUNDARIO} data-testid="impr-nenhuma">Nenhuma</button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Equipes a imprimir">
                  {listasAtivas.map(l => {
                    const n = (membrosPorLista.get(l.id) ?? []).filter(m => m.ativo).length;
                    const marcada = listasImprIds.has(l.id);
                    return (
                      <button key={l.id} type="button" onClick={() => alternarListaImpr(l.id)} aria-pressed={marcada} data-testid={`impr-lista-${l.nome}`}
                        className={`text-left px-3 py-2 rounded-xl border text-xs ${marcada ? 'bg-emerald-50 border-emerald-500 text-emerald-800' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
                        <span className="font-semibold">{l.nome}</span>
                        <span className="block text-[11px] opacity-70">{n === 0 ? 'folha em branco' : `${n} ${n === 1 ? 'pessoa' : 'pessoas'}`} · {l.local}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              <div className="flex flex-wrap items-center justify-between gap-3 bg-white border border-slate-200 rounded-xl px-4 py-3">
                <p className="text-xs text-slate-600" data-testid="impr-resumo">
                  <b className="text-slate-800">{sessoesParaImprimir.length}</b> {sessoesParaImprimir.length === 1 ? 'sessão' : 'sessões'} × <b className="text-slate-800">{dadosImpressao.length}</b> {dadosImpressao.length === 1 ? 'equipe' : 'equipes'} = <b className="text-slate-800" data-testid="impr-paginas">{totalPaginas}</b> {totalPaginas === 1 ? 'página' : 'páginas'} (A4, saem todas juntas)
                </p>
                <button type="button" onClick={imprimir} disabled={sessoesParaImprimir.length === 0 || dadosImpressao.length === 0} className={BTN_PRIMARIO} data-testid="btn-imprimir"><Printer className="w-3.5 h-3.5" />Imprimir</button>
              </div>
            </>
          )}
        </div>
      ) : aba === 'presenca' ? (
        <div className="space-y-4" data-testid="aba-presenca-corpo">
          {!sessaoPres ? <Vazio>Não há sessões em {ano}.</Vazio> : (
            <>
              <div className="flex flex-wrap items-end gap-3">
                <Rotulo texto="Sessão" className="flex-1 min-w-[260px]">
                  <select value={sessaoPres.id} onChange={e => setPresSessaoId(e.target.value)} className={`${INPUT} w-full`} data-testid="pres-sessao">
                    {sessoesAno.map(s => <option key={s.id} value={s.id}>{rotuloSessao(s)} · {s.status}</option>)}
                  </select>
                </Rotulo>
                <div className="pb-2 text-[11px] text-slate-500">{dataBR(sessaoPres.data)} · {nomeDiaSemana(sessaoPres.data)} · {formatarDuracaoDss(sessaoPres.duracao_minutos)} · <Selo classes={COR_STATUS[sessaoPres.status]}>{sessaoPres.status}</Selo></div>
              </div>
              <PainelPresenca key={`${sessaoPres.id}-${versao}`} sessao={sessaoPres} listas={listasAtivas} membros={membrosDeListasAtivas} presencas={presencasDaSessao} salvando={salvandoPresenca} onSalvar={marc => void salvarPresenca(marc)} />
            </>
          )}
        </div>
      ) : aba === 'assiduidade' ? (
        <div className="space-y-4" data-testid="painel-assiduidade">
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-3">
            <Tile id="assid-sessoes" rotulo={`Sessões realizadas em ${ano}`} valor={realizadasAno.length} sub="entram na conta" classes="bg-white text-slate-800 border-slate-200" />
            <Tile id="assid-pct" rotulo="Presença geral" valor={resumoAssid.pct === null ? '—' : `${resumoAssid.pct}%`} sub="presentes ÷ (presentes + ausentes)" classes="bg-emerald-50 text-emerald-800 border-emerald-200" />
            <Tile id="assid-faltas" rotulo="Pessoas com falta" valor={resumoAssid.comFalta} sub={`em ${ano}`} classes={resumoAssid.comFalta > 0 ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-white text-slate-800 border-slate-200'} />
          </div>
          {realizadasAno.length === 0 ? (
            <Vazio testid="sem-realizadas">Nenhuma sessão realizada em {ano} ainda. A assiduidade aparece aqui conforme a presença for registrada na aba Presença.</Vazio>
          ) : (
            <>
              <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-2">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Por equipe</h3>
                <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-2" data-testid="assid-por-lista">
                  {resumoAssid.porLista.map(({ l, pct, base }) => (
                    <li key={l.id} className="flex items-center gap-2 text-xs">
                      <span className="w-36 shrink-0 truncate text-slate-700 font-semibold">{l.nome}</span>
                      <span className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><span className="block h-full bg-emerald-500" style={{ width: `${pct ?? 0}%` }} /></span>
                      <span className="w-10 text-right font-semibold text-slate-700">{pct === null ? '—' : `${pct}%`}</span>
                      <span className="sr-only">{base} registros</span>
                    </li>
                  ))}
                </ul>
              </section>
              <div className="flex flex-wrap items-center gap-2">
                <select value={listaFiltro} onChange={e => setListaFiltro(e.target.value)} className={INPUT} aria-label="Equipe" data-testid="assid-lista">
                  <option value="todas">Todas as equipes</option>
                  {listasAtivas.map(l => <option key={l.id} value={l.id}>{l.nome}</option>)}
                </select>
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                  <input value={buscaNome} onChange={e => setBuscaNome(e.target.value)} placeholder="Buscar nome…" aria-label="Buscar nome" className={`${INPUT} pl-8`} data-testid="assid-busca" />
                </div>
                <label className="flex items-center gap-1.5 text-xs text-slate-600"><input type="checkbox" checked={soComFaltas} onChange={e => setSoComFaltas(e.target.checked)} className="accent-emerald-600" data-testid="assid-faltas" /> Só quem tem falta</label>
              </div>
              <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
                <table className="w-full text-xs min-w-[640px]" data-testid="tabela-assiduidade">
                  <thead>
                    <tr className="text-left text-[10px] font-bold uppercase tracking-wider text-slate-400 border-b border-slate-100">
                      <th className="px-4 py-2.5">Nome</th><th className="px-3 py-2.5">Equipe</th>
                      <th className="px-3 py-2.5 text-center">Presente</th><th className="px-3 py-2.5 text-center">Ausente</th>
                      <th className="px-3 py-2.5 text-center">Férias</th><th className="px-3 py-2.5 text-center">Justif.</th><th className="px-3 py-2.5 text-right">Presença</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {linhasAssid.length === 0 ? (
                      <tr><td colSpan={7} className="px-4 py-8 text-center text-slate-400" data-testid="assid-sem-linhas">Ninguém neste filtro.</td></tr>
                    ) : linhasAssid.map(({ l, m, a }) => (
                      <tr key={m.id} className="hover:bg-slate-50" data-testid={`assid-${m.id}`}>
                        <td className="px-4 py-2.5 font-semibold text-slate-800">{m.nome}{!m.ativo && <span className="ml-1.5 text-[10px] font-normal text-slate-400">(inativo)</span>}</td>
                        <td className="px-3 py-2.5 text-slate-500 whitespace-nowrap">{l.nome}</td>
                        <td className="px-3 py-2.5 text-center">{a.presentes}</td>
                        <td className={`px-3 py-2.5 text-center ${a.ausentes > 0 ? 'text-red-600 font-semibold' : ''}`}>{a.ausentes}</td>
                        <td className="px-3 py-2.5 text-center">{a.ferias}</td>
                        <td className="px-3 py-2.5 text-center">{a.justificados}</td>
                        <td className="px-3 py-2.5 text-right font-bold text-slate-800" data-testid={`assid-pct-${m.id}`}>{a.percentual === null ? '—' : `${a.percentual}%`}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <p className="text-[11px] text-slate-500">Férias e Justificado não contam como falta e ficam fora da porcentagem. Só entram sessões já realizadas.</p>
            </>
          )}
        </div>
      ) : (
        <div className="space-y-4" data-testid="painel-equipes">
          <div className="flex flex-wrap items-center gap-2">
            {listas.slice().sort((a, b) => a.ordem - b.ordem).map(l => {
              const sel = equipe?.id === l.id;
              const n = (membrosPorLista.get(l.id) ?? []).filter(m => m.ativo).length;
              return (
                <button key={l.id} type="button" onClick={() => setEquipeId(l.id)} aria-pressed={sel} data-testid={`equipe-${l.nome}`}
                  className={`px-3 py-1.5 text-[11px] font-semibold rounded-full border ${sel ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'} ${l.ativa ? '' : 'opacity-60'}`}>
                  {l.nome} <span className="opacity-70">· {n}</span>
                </button>
              );
            })}
            <div className="flex gap-1.5 w-full sm:w-auto sm:ml-auto">
              <input value={novaEquipe} onChange={e => setNovaEquipe(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void criarEquipe(); } }} placeholder="Nova equipe…" aria-label="Nome da nova equipe" className={`${INPUT} flex-1 min-w-0 sm:w-40 sm:flex-none`} data-testid="nova-equipe-nome" />
              <button type="button" onClick={() => void criarEquipe()} disabled={!novaEquipe.trim() || ocupadoEquipe} className={BTN_SECUNDARIO} data-testid="btn-nova-equipe"><Plus className="w-3.5 h-3.5" />Criar</button>
            </div>
          </div>

          {!equipe ? <Vazio>Nenhuma equipe cadastrada.</Vazio> : (
            <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-4" key={`${equipe.id}-${versao}`} data-testid="equipe-painel">
              <div className="grid sm:grid-cols-[1fr_140px_auto] gap-3 items-end">
                <Rotulo texto="Nome da equipe (sai no título da lista)">
                  <input defaultValue={equipe.nome} onBlur={e => { const v = e.target.value.trim(); if (v && v !== equipe.nome) mudarEquipe({ nome: v }); else e.target.value = equipe.nome; }} className={`${INPUT} w-full`} data-testid="equipe-nome" />
                </Rotulo>
                <Rotulo texto="Local (sai na lista)">
                  <input defaultValue={equipe.local} onBlur={e => { const v = e.target.value.trim(); if (v && v !== equipe.local) mudarEquipe({ local: v }); else e.target.value = equipe.local; }} className={`${INPUT} w-full`} data-testid="equipe-local" />
                </Rotulo>
                <label className="flex items-center gap-1.5 text-xs text-slate-600 pb-2" title="Equipe inativa não sai na impressão nem na presença"><input type="checkbox" checked={equipe.ativa} disabled={ocupadoEquipe} onChange={e => mudarEquipe({ ativa: e.target.checked })} className="accent-emerald-600" data-testid="equipe-ativa" /> Equipe ativa</label>
              </div>
              {membrosEquipe.length === 0 && (
                <div><button type="button" onClick={excluirEquipe} disabled={ocupadoEquipe} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50" data-testid="btn-excluir-equipe"><Trash2 className="w-3.5 h-3.5" />Excluir equipe vazia</button></div>
              )}

              {membrosEquipe.length === 0 ? (
                <p className="text-xs text-slate-400 border border-dashed border-slate-300 rounded-lg px-3 py-4 text-center" data-testid="equipe-vazia">Ninguém nesta equipe ainda. A lista impressa sai com as linhas em branco para assinar.</p>
              ) : (
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-lg" data-testid="lista-membros">
                  {membrosEquipe.map((m, i) => (
                    <LinhaMembro key={`${m.id}-${m.nome}-${m.setor}-${m.ativo}`} m={m} indice={i} total={membrosEquipe.length} ocupado={ocupadoEquipe}
                      onMudar={patch => mudarMembro(m, patch)} onMover={dir => moverMembro(m, dir)} onExcluir={() => excluirMembro(m)} />
                  ))}
                </ul>
              )}

              <div className="flex flex-wrap gap-2">
                <select value={novoColab} onChange={e => { if (e.target.value) void incluirDoCadastro(e.target.value); }} disabled={ocupadoEquipe} className={`${INPUT} flex-1 min-w-[220px]`} aria-label="Incluir do cadastro" data-testid="incluir-cadastro">
                  <option value="">Incluir do cadastro de colaboradores…</option>
                  {colaboradores.filter(c => !membrosEquipe.some(m => m.employee_id === c.id)).map(c => <option key={c.id} value={c.id}>{c.name}{c.sector ? ` — ${c.sector}` : ''}</option>)}
                </select>
                <div className="flex flex-wrap gap-2 flex-1 min-w-[260px]">
                  <input value={novoNome} onChange={e => setNovoNome(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void incluirAvulso(); } }} placeholder="…ou digite um nome" aria-label="Nome fora do cadastro" className={`${INPUT} flex-1 min-w-[140px]`} data-testid="incluir-nome" />
                  <input value={novoSetor} onChange={e => setNovoSetor(e.target.value)} onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); void incluirAvulso(); } }} placeholder="Setor" aria-label="Setor" className={`${INPUT} w-28 min-w-0`} data-testid="incluir-setor" />
                  <button type="button" onClick={() => void incluirAvulso()} disabled={!novoNome.trim() || ocupadoEquipe} className={BTN_SECUNDARIO} data-testid="btn-incluir-nome"><Plus className="w-3.5 h-3.5" />Incluir</button>
                </div>
              </div>
            </section>
          )}

          <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3" data-testid="bloco-formulario">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-slate-800">Formulário impresso</h3>
                <p className="text-[11px] text-slate-500 mt-0.5">Código, revisão e título que saem no cabeçalho das listas.</p>
              </div>
              {editForm ? (
                <div className="flex gap-2">
                  <button type="button" onClick={() => setEditForm(null)} disabled={ocupadoEquipe} className={BTN_SECUNDARIO}>Cancelar</button>
                  <button type="button" onClick={() => void salvarFormulario()} disabled={ocupadoEquipe || !editForm.codigo.trim() || !editForm.titulo_treinamento.trim()} className={BTN_PRIMARIO} data-testid="formulario-salvar"><Save className="w-3.5 h-3.5" />Salvar</button>
                </div>
              ) : (
                <button type="button" onClick={() => setEditForm(formulario)} className={BTN_SECUNDARIO} data-testid="formulario-editar"><Pencil className="w-3.5 h-3.5" />Editar</button>
              )}
            </div>
            {editForm ? (
              <div className="grid sm:grid-cols-4 gap-3">
                <Rotulo texto="Código"><input value={editForm.codigo} onChange={e => setEditForm({ ...editForm, codigo: e.target.value })} className={`${INPUT} w-full`} data-testid="form-codigo" /></Rotulo>
                <Rotulo texto="Data da revisão"><input value={editForm.data} onChange={e => setEditForm({ ...editForm, data: e.target.value })} className={`${INPUT} w-full`} /></Rotulo>
                <Rotulo texto="Revisão"><input value={editForm.revisao} onChange={e => setEditForm({ ...editForm, revisao: e.target.value })} className={`${INPUT} w-full`} /></Rotulo>
                <Rotulo texto="Título do formulário"><input value={editForm.titulo} onChange={e => setEditForm({ ...editForm, titulo: e.target.value })} className={`${INPUT} w-full`} /></Rotulo>
                <Rotulo texto="Título do treinamento (sai em “TÍTULO DO TREINAMENTO”, seguido da equipe)" className="sm:col-span-4"><input value={editForm.titulo_treinamento} onChange={e => setEditForm({ ...editForm, titulo_treinamento: e.target.value })} className={`${INPUT} w-full`} data-testid="form-titulo-trein" /></Rotulo>
              </div>
            ) : (
              <p className="text-xs text-slate-600" data-testid="formulario-atual">{formulario.codigo} · {formulario.titulo} · {formulario.data} {formulario.revisao} · “{formulario.titulo_treinamento}”</p>
            )}
          </section>
        </div>
      )}

      {modal && <ModalSessao key={modal.sessao?.id ?? 'nova'} sessao={modal.sessao} dataSugerida={hoje.startsWith(String(ano)) ? hoje : `${ano}-01-01`} saving={salvando} erro={erroModal} onClose={fecharModal} onSalvar={f => void salvarSessao(f)} onExcluir={() => void excluirSessao()} />}
    </div>
  );
}
