'use client';

import { Fragment, useCallback, useMemo, useState, type ReactNode } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  FileCheck2, LayoutDashboard, Plus, Search, ChevronDown, ChevronRight, Edit2, Trash2, MapPin, RefreshCw,
  ExternalLink, AlertCircle, BookOpen, Loader2, Info, GitCompare, Save,
} from 'lucide-react';
import {
  CATEGORIAS, CATEGORIA_POR_ID, FAIXAS, agrupar, calcularKpis, chaveGrupo, conferirProcedimentos, contagemVazia,
  fmtData, fmtRev, hojeSP, statusDoc, statusRegistro, ultimaRevisaoMatriz,
  type Categoria, type CategoriaInfo, type Conferencia, type ContagemFaixas, type Faixa, type Grupo,
  type MatrizDados, type MatrizDoc, type MatrizRegistro, type MatrizRegra, type MatrizRevisao, type ProcRef,
} from '@/lib/matriz-documentos';
import { msgErro } from '@/lib/auditoria-interna';
import {
  DocModal, NovaRevisaoModal, RegistroModal, anosDaRetencao,
  type DocForm, type RegistroForm,
} from '@/components/screens/matriz-documentos-modais';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Props {
  onToast?: (msg: string, type?: 'success' | 'error') => void;
  onNavigate?: (tab: string) => void;
  /** avisa o app (Score Global/alertas) sempre que a matriz é recarregada, para ele não ficar com número velho */
  onDadosAtualizados?: (d: MatrizDados) => void;
}

type Aba = 'painel' | Categoria | 'registros' | 'metodologia';

interface Filtros {
  busca: string;
  faixa: Faixa | 'todas';
  origem: string;
  modelo: string;
  tipo: string;
  ordem: 'planilha' | 'urgencia' | 'codigo';
}
const FILTROS_VAZIOS: Filtros = { busca: '', faixa: 'todas', origem: '', modelo: '', tipo: '', ordem: 'planilha' };

type Modal =
  | { tipo: 'doc'; modo: 'novo' | 'editar' | 'novo-local'; categoria: Categoria; doc?: MatrizDoc; grupo?: Grupo }
  | { tipo: 'revisao'; grupo: Grupo }
  | { tipo: 'registro'; registro?: MatrizRegistro };

const norm = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
const nul = (s: string) => (s.trim() === '' ? null : s.trim());
const inteiro = (s: string) => (s.trim() === '' ? null : Number(s.trim()));

// ─── Peças visuais ───────────────────────────────────────────────────────────

function BadgeFaixa({ faixa, rotulo, dica }: { faixa: Faixa; rotulo?: string; dica?: string }) {
  return (
    <span title={dica} className={`inline-flex items-center px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap ${FAIXAS[faixa].classes}`}>
      {rotulo ?? FAIXAS[faixa].label}
    </span>
  );
}

function Tile({ id, rotulo, valor, sub, classes, onClick, ativo }: {
  id: string; rotulo: string; valor: number | string; sub?: string; classes: string; onClick?: () => void; ativo?: boolean;
}) {
  const conteudo = (
    <>
      <div className="text-2xl font-bold leading-none">{valor}</div>
      <div className="text-xs font-semibold mt-1">{rotulo}</div>
      {sub && <div className="text-[10px] opacity-75 mt-0.5">{sub}</div>}
    </>
  );
  const base = `text-left px-4 py-3 rounded-xl border min-w-0 ${classes}`;
  return onClick ? (
    <button type="button" onClick={onClick} data-testid={`kpi-${id}`} className={`${base} hover:shadow-sm transition-shadow ${ativo ? 'ring-2 ring-indigo-500 ring-offset-1' : ''}`}>{conteudo}</button>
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

function Barras({ itens, cor }: { itens: [string, number][]; cor: string }) {
  const max = Math.max(1, ...itens.map(i => i[1]));
  if (!itens.length) return <p className="text-xs text-slate-400">Sem dados.</p>;
  return (
    <ul className="space-y-1.5">
      {itens.map(([nome, n]) => (
        <li key={nome} className="flex items-center gap-2 text-xs">
          <span className="w-28 shrink-0 truncate text-slate-600" title={nome}>{nome}</span>
          <div className="flex-1 h-2.5 bg-slate-100 rounded-full overflow-hidden">
            <div className={`h-full rounded-full ${cor}`} style={{ width: `${(n / max) * 100}%` }} />
          </div>
          <span className="w-8 text-right font-semibold text-slate-700 tabular-nums">{n}</span>
        </li>
      ))}
    </ul>
  );
}

function BarraFaixas({ c }: { c: ContagemFaixas }) {
  const ordem: Faixa[] = ['vencido', 'critico', 'atencao', 'vigente', 'sem_prazo', 'obsoleto'];
  const total = ordem.reduce((s, f) => s + c[f], 0);
  return (
    <div>
      <div className="flex h-3.5 rounded-full overflow-hidden bg-slate-100" role="img" aria-label="Distribuição das cópias por situação do prazo">
        {ordem.map(f => c[f] > 0 && <div key={f} className={FAIXAS[f].barra} style={{ width: `${(c[f] / Math.max(1, total)) * 100}%` }} title={`${FAIXAS[f].label}: ${c[f]}`} />)}
      </div>
      <ul className="flex flex-wrap gap-x-4 gap-y-1 mt-2.5">
        {ordem.map(f => (
          <li key={f} className="flex items-center gap-1.5 text-[11px] text-slate-600">
            <span className={`w-2.5 h-2.5 rounded-full ${FAIXAS[f].barra}`} />
            {FAIXAS[f].label} <strong className="text-slate-800 tabular-nums" data-testid={`faixa-${f}`}>{c[f]}</strong>
          </li>
        ))}
      </ul>
    </div>
  );
}

const TH = 'px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-slate-500 whitespace-nowrap';
const TD = 'px-3 py-2 text-xs text-slate-700 align-top';

function textoDias(dias: number | null) {
  if (dias == null) return '';
  if (dias < 0) return `há ${-dias} d`;
  if (dias === 0) return 'hoje';
  return `em ${dias} d`;
}

// ─── Conferência com a tela Procedimentos & POPs ────────────────────────────

function PainelConferencia({ controle, carregarProcedimentos, onNavigate }: {
  controle: MatrizDoc[];
  carregarProcedimentos: () => Promise<ProcRef[]>;
  onNavigate?: (tab: string) => void;
}) {
  const [aberto, setAberto] = useState(false);
  const [estado, setEstado] = useState<'idle' | 'carregando' | 'ok' | 'erro'>('idle');
  const [erro, setErro] = useState<string | null>(null);
  const [procs, setProcs] = useState<ProcRef[]>([]);
  const [lista, setLista] = useState<null | 'rev' | 'obs' | 'matriz' | 'sistema'>(null);

  const conf: Conferencia | null = useMemo(() => (estado === 'ok' ? conferirProcedimentos(controle, procs) : null), [estado, controle, procs]);

  const abrir = async () => {
    const novo = !aberto;
    setAberto(novo);
    if (novo && estado !== 'ok' && estado !== 'carregando') {
      setEstado('carregando');
      try {
        setProcs(await carregarProcedimentos());
        setErro(null);
        setEstado('ok');
      } catch (e) {
        setErro(msgErro(e));
        setEstado('erro');
      }
    }
  };

  const item = (id: 'rev' | 'obs' | 'matriz' | 'sistema', n: number, rotulo: string, classes: string) => (
    <button type="button" onClick={() => setLista(lista === id ? null : id)} data-testid={`conf-${id}`}
      className={`text-left px-3 py-2 rounded-lg border min-w-0 ${classes} ${lista === id ? 'ring-2 ring-indigo-500 ring-offset-1' : ''}`}>
      <div className="text-lg font-bold leading-none">{n}</div>
      <div className="text-[11px] mt-1 leading-tight">{rotulo}</div>
    </button>
  );

  return (
    <section className="bg-white border border-slate-200 rounded-xl shadow-sm" data-testid="conferencia">
      <button type="button" onClick={abrir} className="w-full flex items-center gap-3 px-4 py-3 text-left" aria-expanded={aberto}>
        <GitCompare className="w-4 h-4 text-indigo-600 shrink-0" />
        <div className="flex-1 min-w-0">
          <div className="text-sm font-bold text-slate-800">Conferência com Procedimentos &amp; POPs</div>
          <div className="text-[11px] text-slate-400">Compara os códigos e as revisões da matriz com os procedimentos cadastrados no sistema. Só mostra as diferenças, não altera nada.</div>
        </div>
        {aberto ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
      </button>
      {aberto && (
        <div className="px-4 pb-4 space-y-3">
          {estado === 'carregando' && <p className="flex items-center gap-2 text-xs text-slate-500"><Loader2 className="w-3.5 h-3.5 animate-spin" /> Comparando…</p>}
          {estado === 'erro' && <p className="text-xs text-red-600" role="alert">Não foi possível carregar os procedimentos: {erro}</p>}
          {conf && (
            <>
              <p className="text-xs text-slate-600" data-testid="conf-resumo">
                A matriz tem <strong>{conf.matrizTotal}</strong> códigos e o sistema tem <strong>{conf.sistemaTotal}</strong> procedimentos;
                <strong> {conf.casados}</strong> aparecem nos dois.
              </p>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-2">
                {item('rev', conf.revisaoDiferente.length, 'Revisão diferente entre matriz e sistema', 'bg-amber-50 border-amber-200 text-amber-800')}
                {item('obs', conf.obsoletoNaMatrizAtivoNoSistema.length, 'Obsoleto na matriz, mas ativo no sistema', 'bg-red-50 border-red-200 text-red-800')}
                {item('matriz', conf.soMatriz.length, 'Só na matriz (falta cadastrar no sistema)', 'bg-indigo-50 border-indigo-200 text-indigo-800')}
                {item('sistema', conf.soSistema.length, 'Só no sistema (falta na matriz)', 'bg-slate-50 border-slate-200 text-slate-700')}
              </div>
              {lista && (
                <div className="border border-slate-200 rounded-lg relative overflow-auto max-h-72" data-testid={`conf-lista-${lista}`}>
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 sticky top-0">
                      {lista === 'rev' && <tr><th className={TH}>Código</th><th className={TH}>Título (matriz)</th><th className={TH}>Matriz</th><th className={TH}>Sistema</th></tr>}
                      {lista === 'obs' && <tr><th className={TH}>Código</th><th className={TH}>Título (matriz)</th></tr>}
                      {lista === 'matriz' && <tr><th className={TH}>Código</th><th className={TH}>Título</th><th className={TH}>Situação</th><th className={TH}>Possível correspondente no sistema</th></tr>}
                      {lista === 'sistema' && <tr><th className={TH}>Código</th><th className={TH}>Nome no sistema</th><th className={TH}>Revisão</th><th className={TH}>Possível correspondente na matriz</th></tr>}
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {lista === 'rev' && conf.revisaoDiferente.map(r => (
                        <tr key={r.codigo}><td className={`${TD} font-mono`}>{r.codigo}</td><td className={TD}>{r.titulo}</td><td className={TD}>{fmtRev(r.revMatriz)}</td><td className={TD}>{fmtRev(r.revSistema)}</td></tr>
                      ))}
                      {lista === 'obs' && conf.obsoletoNaMatrizAtivoNoSistema.map(r => (
                        <tr key={r.codigo}><td className={`${TD} font-mono`}>{r.codigo}</td><td className={TD}>{r.titulo}</td></tr>
                      ))}
                      {lista === 'matriz' && conf.soMatriz.map(r => (
                        <tr key={r.codigo}><td className={`${TD} font-mono`}>{r.codigo}</td><td className={TD}>{r.titulo}</td><td className={TD}>{r.situacao}</td>
                          <td className={`${TD} font-mono`}>{r.provavel ? <span title="Mesmo código com POR × OPR trocado">{r.provavel}</span> : '—'}</td></tr>
                      ))}
                      {lista === 'sistema' && conf.soSistema.map(r => (
                        <tr key={r.codigo}><td className={`${TD} font-mono`}>{r.codigo}</td><td className={TD}>{r.nome ?? '—'}</td><td className={TD}>{r.revisao ?? '—'}</td>
                          <td className={`${TD} font-mono`}>{r.provavel ?? '—'}</td></tr>
                      ))}
                      {((lista === 'rev' && !conf.revisaoDiferente.length) || (lista === 'obs' && !conf.obsoletoNaMatrizAtivoNoSistema.length)
                        || (lista === 'matriz' && !conf.soMatriz.length) || (lista === 'sistema' && !conf.soSistema.length)) && (
                        <tr><td colSpan={4} className="px-3 py-4 text-center text-xs text-slate-400">Nenhuma diferença.</td></tr>
                      )}
                    </tbody>
                  </table>
                </div>
              )}
              <div className="flex flex-wrap items-center gap-3">
                <p className="text-[11px] text-slate-400 flex-1 min-w-[200px]">
                  Códigos com <strong>POR</strong> na matriz e <strong>OPR</strong> no sistema (ou o contrário) aparecem como &quot;possível correspondente&quot;. A matriz não é alterada por esta conferência.
                </p>
                {onNavigate && (
                  <button type="button" onClick={() => onNavigate('procedimentos')} className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800">
                    <ExternalLink className="w-3.5 h-3.5" /> Abrir Procedimentos &amp; POPs
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </section>
  );
}

// ─── Aba de documentos (Controle, Programas, PGRO, LAIPR, Mapeamento, Formulários) ───

interface AcoesDoc {
  onNovo: () => void;
  onEditar: (g: Grupo, d: MatrizDoc) => void;
  onNovoLocal: (g: Grupo) => void;
  onNovaRevisao: (g: Grupo) => void;
  onExcluir: (ids: string[]) => void;
}

function AbaDocumentos({ info, grupos, regras, hoje, filtros, setFiltros, acoes, onNavigate, extra }: {
  info: CategoriaInfo;
  grupos: Grupo[];
  regras: MatrizRegra[];
  hoje: string;
  filtros: Filtros;
  setFiltros: (f: Filtros) => void;
  acoes: AcoesDoc;
  onNavigate?: (tab: string) => void;
  extra?: ReactNode;
}) {
  // escolha explícita do usuário (abrir/fechar); sem escolha, abre sozinho quando a busca deixa poucos resultados
  const [abertos, setAbertos] = useState<Record<string, boolean>>({});
  const [excluindo, setExcluindo] = useState<string | null>(null);
  const q = norm(filtros.busca.trim());

  const origens = useMemo(() => [...new Set(grupos.map(g => g.origem).filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [grupos]);
  const modelos = useMemo(() => [...new Set(grupos.map(g => g.modelo).filter((x): x is string => !!x))].sort(), [grupos]);
  const tipos = useMemo(() => [...new Set(grupos.map(g => g.tipo).filter((x): x is 'INT' | 'EXT' => !!x))].sort(), [grupos]);

  const base = useMemo(() => grupos.filter(g => {
    if (filtros.origem && g.origem !== filtros.origem) return false;
    if (filtros.modelo && g.modelo !== filtros.modelo) return false;
    if (filtros.tipo && g.tipo !== filtros.tipo) return false;
    if (!q) return true;
    return norm([g.codigo, g.titulo, g.modelo ?? '', g.origem ?? '', ...g.linhas.map(l => l.local_distribuicao ?? '')].join(' ')).includes(q);
  }), [grupos, filtros.origem, filtros.modelo, filtros.tipo, q]);

  const contagem = useMemo(() => {
    const c = contagemVazia();
    for (const g of base) c[g.faixa]++;
    return c;
  }, [base]);

  const filtrados = useMemo(() => {
    const lista = filtros.faixa === 'todas' ? [...base] : base.filter(g => g.faixa === filtros.faixa);
    if (filtros.ordem === 'codigo') lista.sort((a, b) => a.codigo.localeCompare(b.codigo, 'pt-BR', { numeric: true }));
    if (filtros.ordem === 'urgencia') {
      lista.sort((a, b) => {
        const ra = a.faixa === 'obsoleto' || a.dias == null ? Infinity : a.dias;
        const rb = b.faixa === 'obsoleto' || b.dias == null ? Infinity : b.dias;
        return ra - rb;
      });
    }
    return lista;
  }, [base, filtros.faixa, filtros.ordem]);

  const mostraModelo = modelos.length > 0;
  const mostraOrigem = origens.length > 1;
  const colunas = 7 + (mostraModelo ? 1 : 0) + (mostraOrigem ? 1 : 0) + 1;
  const chips: (Faixa | 'todas')[] = ['todas', 'vencido', 'critico', 'atencao', 'vigente', 'sem_prazo', ...(info.temSituacao ? (['obsoleto'] as Faixa[]) : [])];
  const abreAuto = q.length > 0 && filtrados.length <= 5;
  const copias = grupos.reduce((s, g) => s + g.linhas.length, 0);

  const estaAberto = (k: string) => abertos[k] ?? abreAuto;
  const alterna = (k: string) => setAbertos(prev => ({ ...prev, [k]: !(prev[k] ?? abreAuto) }));
  const set = (p: Partial<Filtros>) => setFiltros({ ...filtros, ...p });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1 min-w-[220px] text-xs text-slate-500">
          {info.descricao} <strong className="text-slate-700">{grupos.length}</strong> documento(s) · <strong className="text-slate-700">{copias}</strong> cópia(s) distribuída(s).
        </p>
        {info.telaOrigem && onNavigate && (
          <button type="button" onClick={() => onNavigate(info.telaOrigem!.id)} className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800">
            <ExternalLink className="w-3.5 h-3.5" /> Abrir {info.telaOrigem.label}
          </button>
        )}
        <button type="button" onClick={acoes.onNovo} data-testid="novo-doc" className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm">
          <Plus className="w-3.5 h-3.5" /> Novo documento
        </button>
      </div>

      {extra}

      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input type="search" data-testid="busca" placeholder="Buscar por código, título ou local de distribuição…" value={filtros.busca} onChange={e => set({ busca: e.target.value })}
            className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        {mostraOrigem && (
          <select value={filtros.origem} onChange={e => set({ origem: e.target.value })} aria-label="Origem" className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
            <option value="">{info.id === 'CONTROLE' || info.id === 'FORMULARIO' ? 'Todos os departamentos' : 'Todas as origens'}</option>
            {origens.map(o => <option key={o} value={o}>{o}</option>)}
          </select>
        )}
        {mostraModelo && (
          <select value={filtros.modelo} onChange={e => set({ modelo: e.target.value })} aria-label="Modelo" className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
            <option value="">Todos os modelos</option>
            {modelos.map(m => <option key={m} value={m}>{m}</option>)}
          </select>
        )}
        {tipos.length > 1 && (
          <select value={filtros.tipo} onChange={e => set({ tipo: e.target.value })} aria-label="Tipo" className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
            <option value="">INT e EXT</option>
            {tipos.map(t => <option key={t} value={t}>{t === 'INT' ? 'INT (interno)' : 'EXT (externo)'}</option>)}
          </select>
        )}
        <select value={filtros.ordem} onChange={e => set({ ordem: e.target.value as Filtros['ordem'] })} aria-label="Ordenar" className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
          <option value="planilha">Ordem da planilha</option>
          <option value="urgencia">Mais urgentes primeiro</option>
          <option value="codigo">Código</option>
        </select>
      </div>

      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por situação do prazo">
        {chips.map(f => {
          const n = f === 'todas' ? base.length : contagem[f];
          const ativo = filtros.faixa === f;
          return (
            <button key={f} type="button" onClick={() => set({ faixa: f })} data-testid={`chip-${f}`} aria-pressed={ativo}
              className={`px-3 py-1 rounded-full border text-[11px] font-semibold ${ativo ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              {f === 'todas' ? 'Todos' : FAIXAS[f].label} <span className={ativo ? 'text-indigo-100' : 'text-slate-400'}>{n}</span>
            </button>
          );
        })}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl shadow-sm relative overflow-x-auto">
        <table className="w-full min-w-[820px]" data-testid="tabela-docs">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className={`${TH} w-8`} />
              <th className={TH}>Código</th>
              <th className={TH}>Título</th>
              {mostraModelo && <th className={TH}>Modelo</th>}
              {mostraOrigem && <th className={TH}>Origem</th>}
              <th className={TH}>Tipo</th>
              <th className={TH}>Rev.</th>
              <th className={TH}>Cópias</th>
              <th className={TH}>{info.id === 'PROGRAMA' ? 'Validade' : 'Próx. revisão'}</th>
              <th className={TH}>Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtrados.length === 0 && (
              <tr><td colSpan={colunas} className="px-4 py-12 text-center text-sm text-slate-400" data-testid="sem-resultado">
                {grupos.length === 0 ? 'Nenhum documento cadastrado nesta aba.' : 'Nenhum documento com esses filtros.'}
              </td></tr>
            )}
            {filtrados.map(g => {
              const aberto = estaAberto(g.chave);
              return (
                <Fragment key={g.chave}>
                  <tr onClick={() => alterna(g.chave)} data-testid="doc-row" data-codigo={g.codigo}
                    className={`cursor-pointer hover:bg-slate-50 ${g.faixa === 'obsoleto' ? 'bg-slate-50/70 text-slate-500' : ''}`}>
                    <td className={TD}>{aberto ? <ChevronDown className="w-3.5 h-3.5 text-slate-400" /> : <ChevronRight className="w-3.5 h-3.5 text-slate-400" />}</td>
                    <td className={`${TD} font-mono font-semibold text-slate-800 whitespace-nowrap`}>{g.codigo}</td>
                    <td className={`${TD} min-w-[220px]`}>{g.titulo}</td>
                    {mostraModelo && <td className={`${TD} whitespace-nowrap`}>{g.modelo ?? '—'}</td>}
                    {mostraOrigem && <td className={`${TD} whitespace-nowrap`}>{g.origem ?? '—'}</td>}
                    <td className={TD}>{g.tipo ?? '—'}</td>
                    <td className={`${TD} whitespace-nowrap`}>
                      {fmtRev(g.revisao)}
                      {g.revisoesDiferentes && <span className="ml-1 text-amber-600" title="As cópias não estão todas na mesma revisão"><AlertCircle className="inline w-3 h-3" /></span>}
                    </td>
                    <td className={`${TD} text-center`}>{g.linhas.length}</td>
                    <td className={`${TD} whitespace-nowrap`}>
                      {g.proxima ? (<>{fmtData(g.proxima)}<span className="block text-[10px] text-slate-400">{textoDias(g.dias)}</span></>) : '—'}
                    </td>
                    <td className={TD}><BadgeFaixa faixa={g.faixa} /></td>
                  </tr>
                  {aberto && (
                    <tr className="bg-slate-50/60">
                      <td colSpan={colunas} className="px-4 py-3">
                        <DetalheCopias g={g} info={info} regras={regras} hoje={hoje} acoes={acoes}
                          excluindo={excluindo} setExcluindo={setExcluindo} />
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function DetalheCopias({ g, info, regras, hoje, acoes, excluindo, setExcluindo }: {
  g: Grupo; info: CategoriaInfo; regras: MatrizRegra[]; hoje: string; acoes: AcoesDoc;
  excluindo: string | null; setExcluindo: (k: string | null) => void;
}) {
  const chaveDoc = `doc:${g.chave}`;
  return (
    <div className="space-y-3" data-testid="detalhe">
      <div className="flex flex-wrap items-center gap-2">
        <h3 className="text-xs font-bold text-slate-700 flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-indigo-500" /> Onde está distribuído ({g.linhas.length})</h3>
        {g.revisoesDiferentes && (
          <span className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-full px-2 py-0.5">
            Cópias em revisões diferentes — confira se as mais antigas já foram trocadas
          </span>
        )}
        <div className="ml-auto flex flex-wrap items-center gap-2">
          <button type="button" onClick={() => acoes.onNovaRevisao(g)} data-testid="nova-revisao" className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg">
            <RefreshCw className="w-3 h-3" /> Nova revisão
          </button>
          <button type="button" onClick={() => acoes.onNovoLocal(g)} data-testid="novo-local" className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg">
            <Plus className="w-3 h-3" /> Adicionar local
          </button>
          {excluindo === chaveDoc ? (
            <span className="flex items-center gap-1.5 text-[11px]">
              <span className="text-red-700 font-semibold">Excluir o documento e as {g.linhas.length} cópias?</span>
              <button type="button" data-testid="confirma-excluir-doc" onClick={() => { setExcluindo(null); acoes.onExcluir(g.linhas.map(l => l.id)); }} className="px-2.5 py-1 rounded-lg bg-red-600 text-white font-semibold">Excluir</button>
              <button type="button" onClick={() => setExcluindo(null)} className="px-2.5 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 font-semibold">Cancelar</button>
            </span>
          ) : (
            <button type="button" onClick={() => setExcluindo(chaveDoc)} data-testid="excluir-doc" className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-red-600 hover:bg-red-50 rounded-lg">
              <Trash2 className="w-3 h-3" /> Excluir documento
            </button>
          )}
        </div>
      </div>
      <div className="border border-slate-200 rounded-lg bg-white relative overflow-x-auto">
        <table className="w-full min-w-[720px]">
          <thead className="bg-slate-50">
            <tr>
              <th className={TH}>Cópia</th>
              <th className={TH}>Local de distribuição</th>
              <th className={TH}>Rev.</th>
              <th className={TH}>Rev. anterior</th>
              <th className={TH}>{info.rotuloRevAtual}</th>
              <th className={TH}>{info.id === 'PROGRAMA' ? 'Validade' : 'Próx. revisão'}</th>
              <th className={TH}>Status</th>
              <th className={TH}><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {g.linhas.map(l => {
              const st = statusDoc(l, regras, hoje);
              const chaveL = `linha:${l.id}`;
              return (
                <tr key={l.id} data-testid="copia-row">
                  <td className={`${TD} tabular-nums`}>{l.num_copia ?? '—'}</td>
                  <td className={`${TD} min-w-[200px] whitespace-pre-line`}>{l.local_distribuicao ?? '—'}</td>
                  <td className={`${TD} whitespace-nowrap`}>{fmtRev(l.revisao)}</td>
                  <td className={`${TD} whitespace-nowrap`}>{fmtData(l.rev_anterior)}</td>
                  <td className={`${TD} whitespace-nowrap`}>{fmtData(l.rev_atual)}</td>
                  <td className={`${TD} whitespace-nowrap`}>
                    {st.proxima ? (<>{fmtData(st.proxima)}<span className="block text-[10px] text-slate-400">{textoDias(st.dias)}</span></>) : '—'}
                  </td>
                  <td className={TD}><BadgeFaixa faixa={st.faixa} dica={st.motivoSemPrazo} /></td>
                  <td className={`${TD} whitespace-nowrap text-right`}>
                    {excluindo === chaveL ? (
                      <span className="inline-flex items-center gap-1.5">
                        <button type="button" data-testid="confirma-excluir-copia" onClick={() => { setExcluindo(null); acoes.onExcluir([l.id]); }} className="px-2 py-1 rounded-lg bg-red-600 text-white text-[11px] font-semibold">Excluir</button>
                        <button type="button" onClick={() => setExcluindo(null)} className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 text-[11px] font-semibold">Cancelar</button>
                      </span>
                    ) : (
                      <>
                        <button type="button" onClick={() => acoes.onEditar(g, l)} data-testid="editar-copia" className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50" aria-label={`Editar cópia de ${l.local_distribuicao ?? g.codigo}`}><Edit2 className="w-3.5 h-3.5" /></button>
                        <button type="button" onClick={() => setExcluindo(chaveL)} data-testid="excluir-copia" className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" aria-label={`Excluir cópia de ${l.local_distribuicao ?? g.codigo}`}><Trash2 className="w-3.5 h-3.5" /></button>
                      </>
                    )}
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

// ─── Aba de registros externos ──────────────────────────────────────────────

function AbaRegistros({ registros, hoje, filtros, setFiltros, onNovo, onEditar, onExcluir }: {
  registros: MatrizRegistro[]; hoje: string; filtros: Filtros; setFiltros: (f: Filtros) => void;
  onNovo: () => void; onEditar: (r: MatrizRegistro) => void; onExcluir: (id: string) => void;
}) {
  const [excluindo, setExcluindo] = useState<string | null>(null);
  const q = norm(filtros.busca.trim());
  const comStatus = useMemo(() => registros.map(r => ({ r, st: statusRegistro(r, hoje) })), [registros, hoje]);
  const orgaos = useMemo(() => [...new Set(registros.map(r => r.orgao_emissor).filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, 'pt-BR')), [registros]);

  const base = useMemo(() => comStatus.filter(({ r }) => {
    if (filtros.origem && r.orgao_emissor !== filtros.origem) return false;
    if (!q) return true;
    return norm([r.codigo, r.titulo, r.orgao_emissor, r.indexacao, r.distribuicao, r.local_rede, r.disposicao].filter(Boolean).join(' ')).includes(q);
  }), [comStatus, filtros.origem, q]);
  const contagem = useMemo(() => { const c = contagemVazia(); for (const x of base) c[x.st.faixa]++; return c; }, [base]);
  const filtrados = filtros.faixa === 'todas' ? base : base.filter(x => x.st.faixa === filtros.faixa);
  const chips: (Faixa | 'todas')[] = ['todas', 'vencido', 'critico', 'atencao', 'vigente', 'sem_prazo'];
  const set = (p: Partial<Filtros>) => setFiltros({ ...filtros, ...p });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-3">
        <p className="flex-1 min-w-[220px] text-xs text-slate-500">
          Controle de registros gerados externamente: certificados, licenças, laudos, normas e métodos de clientes, com indexação, retenção, disposição e onde estão guardados.{' '}
          <strong className="text-slate-700">{registros.length}</strong> registro(s).
        </p>
        <button type="button" onClick={onNovo} data-testid="novo-registro" className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg shadow-sm">
          <Plus className="w-3.5 h-3.5" /> Novo registro
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px]">
          <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 w-3.5 h-3.5 text-slate-400" />
          <input type="search" data-testid="busca" placeholder="Buscar por título, código, órgão, local…" value={filtros.busca} onChange={e => set({ busca: e.target.value })}
            className="w-full pl-8 pr-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500" />
        </div>
        <select value={filtros.origem} onChange={e => set({ origem: e.target.value })} aria-label="Órgão emissor" className="px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white">
          <option value="">Todos os órgãos emissores</option>
          {orgaos.map(o => <option key={o} value={o}>{o}</option>)}
        </select>
      </div>
      <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por validade">
        {chips.map(f => {
          const n = f === 'todas' ? base.length : contagem[f];
          const ativo = filtros.faixa === f;
          return (
            <button key={f} type="button" onClick={() => set({ faixa: f })} data-testid={`chip-${f}`} aria-pressed={ativo}
              className={`px-3 py-1 rounded-full border text-[11px] font-semibold ${ativo ? 'bg-indigo-600 border-indigo-600 text-white' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'}`}>
              {f === 'todas' ? 'Todos' : f === 'sem_prazo' ? 'Sem data' : FAIXAS[f].label} <span className={ativo ? 'text-indigo-100' : 'text-slate-400'}>{n}</span>
            </button>
          );
        })}
      </div>
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm relative overflow-x-auto">
        <table className="w-full min-w-[1100px]" data-testid="tabela-registros">
          <thead className="bg-slate-50 border-b border-slate-200">
            <tr>
              <th className={TH}>Código</th><th className={TH}>Título</th><th className={TH}>Órgão emissor</th><th className={TH}>Indexação</th>
              <th className={TH}>Distribuição</th><th className={TH}>Validade</th><th className={TH}>Retenção</th><th className={TH}>Disposição</th>
              <th className={TH}>Local na rede</th><th className={TH}><span className="sr-only">Ações</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filtrados.length === 0 && <tr><td colSpan={10} className="px-4 py-12 text-center text-sm text-slate-400" data-testid="sem-resultado">Nenhum registro com esses filtros.</td></tr>}
            {filtrados.map(({ r, st }) => (
              <tr key={r.id} data-testid="registro-row" className="hover:bg-slate-50">
                <td className={`${TD} font-mono whitespace-nowrap`}>{r.codigo ?? '—'}</td>
                <td className={`${TD} min-w-[200px] font-medium text-slate-800`}>{r.titulo}</td>
                <td className={`${TD} whitespace-nowrap`}>{r.orgao_emissor ?? '—'}</td>
                <td className={`${TD} whitespace-nowrap`}>{r.indexacao ?? '—'}</td>
                <td className={`${TD} whitespace-pre-line min-w-[140px]`}>{r.distribuicao ?? '—'}</td>
                <td className={`${TD} whitespace-nowrap`}>
                  {r.validade_data ? (<>{fmtData(r.validade_data)}<span className="block mt-0.5"><BadgeFaixa faixa={st.faixa} /></span></>) : <BadgeFaixa faixa="sem_prazo" rotulo={st.rotulo} />}
                </td>
                <td className={`${TD} min-w-[90px]`}>{r.retencao_texto ?? '—'}</td>
                <td className={`${TD} min-w-[120px]`}>{r.disposicao ?? '—'}</td>
                <td className={`${TD} min-w-[220px] max-w-[320px] break-words text-[11px] text-slate-500`}>{r.local_rede ?? '—'}</td>
                <td className={`${TD} whitespace-nowrap text-right`}>
                  {excluindo === r.id ? (
                    <span className="inline-flex items-center gap-1.5">
                      <button type="button" data-testid="confirma-excluir-registro" onClick={() => { setExcluindo(null); onExcluir(r.id); }} className="px-2 py-1 rounded-lg bg-red-600 text-white text-[11px] font-semibold">Excluir</button>
                      <button type="button" onClick={() => setExcluindo(null)} className="px-2 py-1 rounded-lg bg-white border border-slate-200 text-slate-600 text-[11px] font-semibold">Cancelar</button>
                    </span>
                  ) : (
                    <>
                      <button type="button" onClick={() => onEditar(r)} data-testid="editar-registro" className="p-1.5 rounded-lg text-slate-400 hover:text-indigo-600 hover:bg-indigo-50" aria-label={`Editar ${r.titulo}`}><Edit2 className="w-3.5 h-3.5" /></button>
                      <button type="button" onClick={() => setExcluindo(r.id)} data-testid="excluir-registro" className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" aria-label={`Excluir ${r.titulo}`}><Trash2 className="w-3.5 h-3.5" /></button>
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// ─── Aba da metodologia ─────────────────────────────────────────────────────

function AbaMetodologia({ regras, revisoes, hoje, onRegistrarRevisao }: {
  regras: MatrizRegra[]; revisoes: MatrizRevisao[]; hoje: string;
  onRegistrarRevisao: (v: { numero: number; data: string; descricao: string; participantes: string }) => Promise<boolean>;
}) {
  const proximo = (ultimaRevisaoMatriz(revisoes)?.numero ?? 0) + 1;
  const [numero, setNumero] = useState(String(proximo));
  const [data, setData] = useState(hoje);
  const [descricao, setDescricao] = useState('');
  const [participantes, setParticipantes] = useState('');
  const [msg, setMsg] = useState<string | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [aberto, setAberto] = useState(false);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d+$/.test(numero.trim())) return setMsg('O número da revisão deve ser inteiro.');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(data)) return setMsg('Informe a data da revisão.');
    if (!descricao.trim()) return setMsg('Descreva o que foi revisado.');
    if (revisoes.some(r => r.numero === Number(numero))) return setMsg(`A revisão ${numero} já está registrada.`);
    setMsg(null);
    setSalvando(true);
    const ok = await onRegistrarRevisao({ numero: Number(numero), data, descricao: descricao.trim(), participantes: participantes.trim() });
    setSalvando(false);
    if (ok) { setAberto(false); setDescricao(''); setParticipantes(''); setNumero(String(Number(numero) + 1)); }
  };

  const campo = 'w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-indigo-500';
  return (
    <div className="space-y-5">
      <Cartao titulo="Metodologia de revisão" subtitulo="Prazo para revisão de cada tipo de documento (aba Metodologia da planilha)">
        <div className="relative overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full min-w-[520px]" data-testid="tabela-metodologia">
            <thead className="bg-slate-50"><tr><th className={TH}>Origem</th><th className={TH}>Título</th><th className={TH}>Prazo para revisão</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {regras.map(r => (
                <tr key={r.id}>
                  <td className={`${TD} whitespace-nowrap`}>{r.origem}</td>
                  <td className={`${TD} font-medium text-slate-800`}>{r.titulo}</td>
                  <td className={TD}>
                    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[11px] font-semibold ${r.prazo_dias ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-slate-100 text-slate-600 border-slate-200'}`}>{r.prazo_texto}</span>
                    {r.prazo_dias && <span className="ml-2 text-[11px] text-slate-400">{r.prazo_dias} dias</span>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="mt-3 flex gap-2 text-[11px] text-slate-600 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2.5">
          <Info className="w-3.5 h-3.5 text-indigo-500 shrink-0 mt-0.5" />
          <p>
            Documentos internos são revisados a cada <strong>3 anos</strong>, ou antes quando houver manifestações de partes interessadas ou mudanças significativas nos processos.
            Documentos externos e de clientes são revisados conforme a atualização do cliente. A <strong>próxima revisão</strong> é a data da revisão atual + o prazo, e o status é recalculado todo dia:
          </p>
        </div>
        <ul className="mt-2 flex flex-wrap gap-x-5 gap-y-1.5 text-[11px] text-slate-600">
          <li className="flex items-center gap-1.5"><BadgeFaixa faixa="vencido" /> prazo já passou</li>
          <li className="flex items-center gap-1.5"><BadgeFaixa faixa="critico" /> faltam até 90 dias</li>
          <li className="flex items-center gap-1.5"><BadgeFaixa faixa="atencao" /> faltam de 91 a 180 dias</li>
          <li className="flex items-center gap-1.5"><BadgeFaixa faixa="vigente" /> mais de 180 dias</li>
          <li className="flex items-center gap-1.5"><BadgeFaixa faixa="sem_prazo" /> sem prazo definido</li>
          <li className="flex items-center gap-1.5"><BadgeFaixa faixa="obsoleto" /> retirado de uso</li>
        </ul>
      </Cartao>

      <Cartao
        titulo="Controle de revisões da matriz"
        subtitulo="FOR-TR-SMS-005-01 — histórico de revisões desta própria matriz"
        acao={<button type="button" onClick={() => setAberto(!aberto)} data-testid="nova-rev-matriz" className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold text-indigo-700 bg-indigo-50 hover:bg-indigo-100 rounded-lg shrink-0"><Plus className="w-3 h-3" /> Registrar revisão</button>}
      >
        {aberto && (
          <form onSubmit={enviar} noValidate className="mb-4 p-3 border border-indigo-100 bg-indigo-50/40 rounded-lg space-y-3" data-testid="form-rev-matriz">
            {msg && <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert">{msg}</p>}
            <div className="grid sm:grid-cols-3 gap-3">
              <label className="block"><span className="block text-[11px] font-semibold text-slate-600 mb-1">Número da revisão *</span><input className={campo} inputMode="numeric" value={numero} onChange={e => setNumero(e.target.value)} data-testid="rm-numero" /></label>
              <label className="block"><span className="block text-[11px] font-semibold text-slate-600 mb-1">Data *</span><input type="date" className={campo} value={data} onChange={e => setData(e.target.value)} /></label>
              <label className="block sm:col-span-3"><span className="block text-[11px] font-semibold text-slate-600 mb-1">O que foi revisado *</span><textarea className={campo} rows={2} value={descricao} onChange={e => setDescricao(e.target.value)} data-testid="rm-descricao" /></label>
              <label className="block sm:col-span-3"><span className="block text-[11px] font-semibold text-slate-600 mb-1">Participantes</span><input className={campo} value={participantes} onChange={e => setParticipantes(e.target.value)} placeholder="Nomes separados por vírgula" /></label>
            </div>
            <div className="flex justify-end">
              <button type="submit" disabled={salvando} data-testid="rm-salvar" className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg">
                {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />} Salvar revisão
              </button>
            </div>
          </form>
        )}
        <div className="relative overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full min-w-[640px]" data-testid="tabela-revisoes">
            <thead className="bg-slate-50"><tr><th className={TH}>Revisão</th><th className={TH}>Data</th><th className={TH}>O que foi revisado</th><th className={TH}>Participantes</th></tr></thead>
            <tbody className="divide-y divide-slate-100">
              {revisoes.length === 0 && <tr><td colSpan={4} className="px-4 py-8 text-center text-xs text-slate-400">Nenhuma revisão registrada.</td></tr>}
              {revisoes.map(r => (
                <tr key={r.id}>
                  <td className={`${TD} font-semibold whitespace-nowrap`}>{fmtRev(r.numero)}</td>
                  <td className={`${TD} whitespace-nowrap`}>{fmtData(r.data)}</td>
                  <td className={`${TD} min-w-[260px]`}>{r.descricao}</td>
                  <td className={`${TD} min-w-[200px] text-slate-500`}>{r.participantes && r.participantes !== '-' ? r.participantes : '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Cartao>
    </div>
  );
}

// ─── Painel (indicadores calculados na hora) ────────────────────────────────

function Painel({ docs, registros, regras, hoje, gruposPorCat, onAbrir }: {
  docs: MatrizDoc[]; registros: MatrizRegistro[]; regras: MatrizRegra[]; hoje: string;
  gruposPorCat: Record<Categoria, Grupo[]>;
  onAbrir: (aba: Aba, preset?: Partial<Filtros>) => void;
}) {
  const controle = useMemo(() => docs.filter(d => d.categoria === 'CONTROLE'), [docs]);
  const k = useMemo(() => calcularKpis(controle, regras, hoje), [controle, regras, hoje]);

  const resumo = useMemo(() => CATEGORIAS.map(c => {
    const linhas = docs.filter(d => d.categoria === c.id);
    const faixas = contagemVazia();
    for (const l of linhas) faixas[statusDoc(l, regras, hoje).faixa]++;
    return { c, documentos: gruposPorCat[c.id].length, copias: linhas.length, faixas };
  }), [docs, regras, hoje, gruposPorCat]);

  const regFaixas = useMemo(() => { const c = contagemVazia(); for (const r of registros) c[statusRegistro(r, hoje).faixa]++; return c; }, [registros, hoje]);

  const urgentes = useMemo(() => CATEGORIAS.flatMap(c => gruposPorCat[c.id])
    .filter(g => (g.faixa === 'vencido' || g.faixa === 'critico') && g.dias != null)
    .sort((a, b) => (a.dias as number) - (b.dias as number)).slice(0, 10), [gruposPorCat]);

  const obsoletos = useMemo(() => gruposPorCat.CONTROLE.filter(g => g.faixa === 'obsoleto'), [gruposPorCat]);
  const f = k.faixas;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        <Tile id="total" rotulo="Total de cópias" valor={k.linhas} sub={`${k.documentos} documentos distintos`} classes="bg-white border-slate-200 text-slate-800" onClick={() => onAbrir('CONTROLE')} />
        <Tile id="ativos" rotulo="Ativos" valor={k.ativos} classes="bg-emerald-50 border-emerald-200 text-emerald-800" onClick={() => onAbrir('CONTROLE')} />
        <Tile id="obsoletos" rotulo="Obsoletos" valor={k.obsoletos} sub="recolher das áreas" classes="bg-slate-100 border-slate-200 text-slate-700" onClick={() => onAbrir('CONTROLE', { faixa: 'obsoleto' })} />
        <Tile id="vencidos" rotulo="Vencidos" valor={f.vencido} sub="entre os ativos" classes="bg-red-50 border-red-200 text-red-800" onClick={() => onAbrir('CONTROLE', { faixa: 'vencido' })} />
        <Tile id="criticos" rotulo="A vencer ≤ 90 dias" valor={f.critico} classes="bg-orange-50 border-orange-200 text-orange-800" onClick={() => onAbrir('CONTROLE', { faixa: 'critico' })} />
        <Tile id="atencao" rotulo="Atenção 91–180 dias" valor={f.atencao} classes="bg-amber-50 border-amber-200 text-amber-800" onClick={() => onAbrir('CONTROLE', { faixa: 'atencao' })} />
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Cartao titulo="Situação dos prazos" subtitulo="Cópias do Controle de Documentos (cada local de distribuição conta uma vez)">
          <BarraFaixas c={f} />
        </Cartao>
        <Cartao titulo="Por departamento" subtitulo="Cópias do Controle de Documentos">
          <Barras itens={k.porOrigem} cor="bg-indigo-500" />
        </Cartao>
      </div>

      <div className="grid lg:grid-cols-2 gap-5">
        <Cartao titulo="Por tipo de documento" subtitulo="Cópias do Controle de Documentos">
          <Barras itens={k.porModelo} cor="bg-violet-500" />
        </Cartao>
        <Cartao titulo="Obsoletos — ação requerida" subtitulo="Retirar de circulação as cópias abaixo, para evitar uso indevido">
          {obsoletos.length === 0 ? <p className="text-xs text-slate-400">Nenhum documento obsoleto.</p> : (
            <ul className="divide-y divide-slate-100 max-h-64 overflow-y-auto" data-testid="lista-obsoletos">
              {obsoletos.map(g => (
                <li key={g.chave} className="py-2 text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono font-semibold text-slate-800">{g.codigo}</span>
                    <span className="text-slate-400">{g.origem}</span>
                    <span className="ml-auto text-[11px] text-slate-500">{g.linhas.length} cópia(s)</span>
                  </div>
                  <div className="text-slate-600">{g.titulo}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">Onde recolher: {[...new Set(g.linhas.map(l => l.local_distribuicao).filter(Boolean))].join(' · ')}</div>
                </li>
              ))}
            </ul>
          )}
        </Cartao>
      </div>

      <Cartao titulo="Resumo por aba" subtitulo="Cópias distribuídas por situação do prazo — clique numa linha para abrir a aba">
        <div className="relative overflow-x-auto border border-slate-200 rounded-lg">
          <table className="w-full min-w-[720px]" data-testid="resumo-categorias">
            <thead className="bg-slate-50">
              <tr>
                <th className={TH}>Aba</th><th className={`${TH} text-right`}>Documentos</th><th className={`${TH} text-right`}>Cópias</th>
                <th className={`${TH} text-right`}>Vencidos</th><th className={`${TH} text-right`}>≤ 90 d</th><th className={`${TH} text-right`}>91–180 d</th>
                <th className={`${TH} text-right`}>Vigentes</th><th className={`${TH} text-right`}>Sem prazo</th><th className={`${TH} text-right`}>Obsoletos</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {resumo.map(({ c, documentos, copias, faixas }) => (
                <tr key={c.id} onClick={() => onAbrir(c.id)} className="cursor-pointer hover:bg-slate-50" data-testid={`resumo-${c.id}`}>
                  <td className={`${TD} font-semibold text-slate-800`}>{c.label}</td>
                  <td className={`${TD} text-right tabular-nums`}>{documentos}</td>
                  <td className={`${TD} text-right tabular-nums`}>{copias}</td>
                  <td className={`${TD} text-right tabular-nums ${faixas.vencido ? 'text-red-600 font-semibold' : ''}`}>{faixas.vencido}</td>
                  <td className={`${TD} text-right tabular-nums ${faixas.critico ? 'text-orange-600 font-semibold' : ''}`}>{faixas.critico}</td>
                  <td className={`${TD} text-right tabular-nums`}>{faixas.atencao}</td>
                  <td className={`${TD} text-right tabular-nums`}>{faixas.vigente}</td>
                  <td className={`${TD} text-right tabular-nums text-slate-400`}>{faixas.sem_prazo}</td>
                  <td className={`${TD} text-right tabular-nums text-slate-400`}>{faixas.obsoleto}</td>
                </tr>
              ))}
              <tr onClick={() => onAbrir('registros')} className="cursor-pointer hover:bg-slate-50" data-testid="resumo-registros">
                <td className={`${TD} font-semibold text-slate-800`}>Registros Externos</td>
                <td className={`${TD} text-right tabular-nums`}>{registros.length}</td>
                <td className={`${TD} text-right tabular-nums`}>{registros.length}</td>
                <td className={`${TD} text-right tabular-nums ${regFaixas.vencido ? 'text-red-600 font-semibold' : ''}`}>{regFaixas.vencido}</td>
                <td className={`${TD} text-right tabular-nums ${regFaixas.critico ? 'text-orange-600 font-semibold' : ''}`}>{regFaixas.critico}</td>
                <td className={`${TD} text-right tabular-nums`}>{regFaixas.atencao}</td>
                <td className={`${TD} text-right tabular-nums`}>{regFaixas.vigente}</td>
                <td className={`${TD} text-right tabular-nums text-slate-400`}>{regFaixas.sem_prazo}</td>
                <td className={`${TD} text-right tabular-nums text-slate-400`}>—</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Cartao>

      <Cartao titulo="Mais urgentes" subtitulo="Documentos ativos com a revisão vencida ou a vencer em até 90 dias (todas as abas)">
        {urgentes.length === 0 ? <p className="text-xs text-slate-400">Nada vencido nem a vencer nos próximos 90 dias.</p> : (
          <ul className="divide-y divide-slate-100" data-testid="lista-urgentes">
            {urgentes.map(g => (
              <li key={g.chave}>
                <button type="button" onClick={() => onAbrir(g.categoria, { busca: g.categoria === 'CONTROLE' ? g.codigo : g.titulo })}
                  className="w-full flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1 py-2 text-left text-xs hover:bg-slate-50 px-1 rounded">
                  <span className="w-24 shrink-0 text-[10px] font-semibold uppercase tracking-wide text-slate-400">{CATEGORIA_POR_ID[g.categoria].curto}</span>
                  <span className="font-mono font-semibold text-slate-800 shrink-0 max-w-[150px] truncate">{g.codigo}</span>
                  <span className="flex-1 min-w-0 truncate text-slate-600">{g.titulo}</span>
                  <span className="shrink-0 text-slate-500 tabular-nums">{fmtData(g.proxima)}</span>
                  <BadgeFaixa faixa={g.faixa} rotulo={g.dias != null && g.dias < 0 ? `Vencido ${textoDias(g.dias)}` : `Vence ${textoDias(g.dias)}`} />
                </button>
              </li>
            ))}
          </ul>
        )}
      </Cartao>
    </div>
  );
}

// ─── Tela ───────────────────────────────────────────────────────────────────

const ABAS: { id: Aba; label: string }[] = [
  { id: 'painel', label: 'Painel' },
  { id: 'CONTROLE', label: 'Controle de Documentos' },
  { id: 'registros', label: 'Registros Externos' },
  { id: 'PROGRAMA', label: 'Programas SST' },
  { id: 'ANALISE_RISCO', label: 'Análise de Risco' },
  { id: 'LAIPR', label: 'LAIPR' },
  { id: 'MAPEAMENTO', label: 'Mapeamento' },
  { id: 'FORMULARIO', label: 'Formulários' },
  { id: 'metodologia', label: 'Metodologia' },
];

export function MatrizDocumentosScreen({ onToast, onNavigate, onDadosAtualizados }: Props) {
  const [sb] = useState<SupabaseClient>(() => createClient(SB_URL, SB_KEY));
  const [docs, setDocs] = useState<MatrizDoc[]>([]);
  const [registros, setRegistros] = useState<MatrizRegistro[]>([]);
  const [regras, setRegras] = useState<MatrizRegra[]>([]);
  const [revisoes, setRevisoes] = useState<MatrizRevisao[]>([]);
  const [hoje, setHoje] = useState(hojeSP);
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [aba, setAba] = useState<Aba>('painel');
  const [filtros, setFiltros] = useState<Filtros>(FILTROS_VAZIOS);
  const [modal, setModal] = useState<Modal | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    try {
      const [d, r, m, v] = await Promise.all([
        sb.from('matriz_documentos').select('*').order('categoria').order('ordem').range(0, 4999),
        sb.from('matriz_registros_externos').select('*').order('ordem').range(0, 1999),
        sb.from('matriz_metodologia').select('*').order('ordem'),
        sb.from('matriz_revisoes').select('*').order('numero', { ascending: false }),
      ]);
      const err = d.error ?? r.error ?? m.error ?? v.error;
      if (err) throw err;
      setDocs((d.data ?? []) as MatrizDoc[]);
      setRegistros((r.data ?? []) as MatrizRegistro[]);
      setRegras((m.data ?? []) as MatrizRegra[]);
      setRevisoes((v.data ?? []) as MatrizRevisao[]);
      setHoje(hojeSP());
      setErroCarga(null);
      onDadosAtualizados?.({
        docs: (d.data ?? []) as MatrizDoc[],
        registros: (r.data ?? []) as MatrizRegistro[],
        regras: (m.data ?? []) as MatrizRegra[],
      });
    } catch (e) {
      setErroCarga(msgErro(e));
    } finally {
      setCarregando(false);
    }
  }, [sb, onDadosAtualizados]);

  // carga inicial (mesmo padrão das outras telas: roda uma vez ao abrir)
  useState(() => { void carregar(); return null; });

  const gruposPorCat = useMemo(() => {
    const out = {} as Record<Categoria, Grupo[]>;
    for (const c of CATEGORIAS) out[c.id] = agrupar(docs.filter(d => d.categoria === c.id), regras, hoje);
    return out;
  }, [docs, regras, hoje]);

  const ultima = useMemo(() => ultimaRevisaoMatriz(revisoes), [revisoes]);

  const abrirAba = (nova: Aba, preset?: Partial<Filtros>) => {
    setFiltros({ ...FILTROS_VAZIOS, ...preset });
    setAba(nova);
  };

  const origensSugeridas = (cat: Categoria) =>
    [...new Set(docs.filter(d => d.categoria === cat).map(d => d.origem).filter((x): x is string => !!x))].sort((a, b) => a.localeCompare(b, 'pt-BR'));

  const fecharModal = () => { setModal(null); setErroModal(null); };

  /** roda uma gravação, mostra o erro dentro do modal e recarrega a tela */
  const gravar = async (fn: () => Promise<string | null>, okMsg: string) => {
    setSalvando(true);
    setErroModal(null);
    try {
      const erro = await fn();
      if (erro) { setErroModal(erro); return false; }
      await carregar();
      onToast?.(okMsg, 'success');
      fecharModal();
      return true;
    } catch (e) {
      setErroModal(msgErro(e));
      return false;
    } finally {
      setSalvando(false);
    }
  };

  const proximaOrdem = (cat: Categoria) => Math.max(0, ...docs.filter(d => d.categoria === cat).map(d => d.ordem)) + 1;

  const salvarDoc = (f: DocForm) => {
    if (!modal || modal.tipo !== 'doc') return;
    const { modo, categoria, doc, grupo } = modal;
    const info = CATEGORIA_POR_ID[categoria];
    const grupoPatch = {
      codigo: f.codigo.trim(), titulo: f.titulo.trim(),
      modelo: info.temSituacao ? nul(f.modelo) : null, origem: nul(f.origem),
      situacao: info.temSituacao ? f.situacao : null, tipo: nul(f.tipo),
    };
    const linhaPatch = {
      revisao: inteiro(f.revisao), local_distribuicao: nul(f.local_distribuicao), num_copia: inteiro(f.num_copia),
      rev_anterior: nul(f.rev_anterior), rev_atual: nul(f.rev_atual),
      validade_dias: categoria === 'PROGRAMA' ? null : inteiro(f.validade_dias),
      validade_data: categoria === 'PROGRAMA' ? nul(f.validade_data) : null,
    };
    // não deixa dois documentos diferentes ficarem com o mesmo código + título (viraria um só na tela)
    const chaveNova = chaveGrupo({ categoria, codigo: grupoPatch.codigo, titulo: grupoPatch.titulo });
    const existe = gruposPorCat[categoria].some(g => g.chave === chaveNova);
    if (modo === 'novo' && existe) {
      setErroModal('Já existe um documento com esse código e título. Abra-o e use "Adicionar local".');
      return;
    }
    if (modo === 'editar' && grupo && chaveNova !== grupo.chave && existe) {
      setErroModal('Já existe outro documento com esse código e título.');
      return;
    }

    void gravar(async () => {
      if (modo === 'editar' && doc && grupo) {
        const mudouGrupo = (['codigo', 'titulo', 'modelo', 'origem', 'situacao', 'tipo'] as const).some(k => (grupoPatch[k] ?? null) !== (doc[k] ?? null));
        if (mudouGrupo) {
          const { error } = await sb.from('matriz_documentos').update(grupoPatch).in('id', grupo.linhas.map(l => l.id));
          if (error) return msgErro(error);
        }
        const { error } = await sb.from('matriz_documentos').update(linhaPatch).eq('id', doc.id);
        return error ? msgErro(error) : null;
      }
      const { error } = await sb.from('matriz_documentos').insert({ categoria, ordem: proximaOrdem(categoria), ...grupoPatch, ...linhaPatch });
      return error ? msgErro(error) : null;
    }, modo === 'editar' ? 'Cópia atualizada.' : modo === 'novo-local' ? 'Local de distribuição adicionado.' : 'Documento adicionado à matriz.');
  };

  const salvarRevisao = (v: { numero: number; data: string; ids: string[]; validade_data: string | null }) => {
    if (!modal || modal.tipo !== 'revisao') return;
    const grupo = modal.grupo;
    void gravar(async () => {
      const alvo = grupo.linhas.filter(l => v.ids.includes(l.id));
      const res = await Promise.all(alvo.map(l => sb.from('matriz_documentos').update({
        revisao: v.numero, rev_anterior: l.rev_atual ?? l.rev_anterior, rev_atual: v.data,
        ...(v.validade_data ? { validade_data: v.validade_data } : {}),
      }).eq('id', l.id)));
      const falhas = res.filter(r => r.error);
      if (falhas.length) {
        // parte das cópias pode ter sido gravada: atualiza a tela e avisa quantas ficaram de fora
        await carregar();
        return `A revisão foi registrada em ${alvo.length - falhas.length} de ${alvo.length} cópias (${msgErro(falhas[0].error)}). Confira as cópias na lista antes de tentar de novo.`;
      }
      return null;
    }, `Revisão ${fmtRev(v.numero)} registrada.`);
  };

  const excluirDocs = async (ids: string[]) => {
    const { error } = await sb.from('matriz_documentos').delete().in('id', ids);
    if (error) { onToast?.(`Não foi possível excluir: ${msgErro(error)}`, 'error'); return; }
    await carregar();
    onToast?.(ids.length > 1 ? `${ids.length} cópias excluídas.` : 'Cópia excluída.', 'success');
  };

  const salvarRegistro = (f: RegistroForm) => {
    if (!modal || modal.tipo !== 'registro') return;
    const atual = modal.registro;
    const payload = {
      origem: 'EXT', codigo: nul(f.codigo), titulo: f.titulo.trim(), orgao_emissor: nul(f.orgao_emissor), indexacao: nul(f.indexacao),
      distribuicao: nul(f.distribuicao), validade_data: nul(f.validade_data), validade_texto: f.validade_data ? null : nul(f.validade_texto),
      retencao_texto: nul(f.retencao_texto), retencao_anos: anosDaRetencao(f.retencao_texto), local_rede: nul(f.local_rede), disposicao: nul(f.disposicao),
    };
    void gravar(async () => {
      if (atual) {
        const { error } = await sb.from('matriz_registros_externos').update(payload).eq('id', atual.id);
        return error ? msgErro(error) : null;
      }
      const ordem = Math.max(0, ...registros.map(r => r.ordem)) + 1;
      const { error } = await sb.from('matriz_registros_externos').insert({ ordem, ...payload });
      return error ? msgErro(error) : null;
    }, atual ? 'Registro atualizado.' : 'Registro adicionado.');
  };

  const excluirRegistro = async (id: string) => {
    const { error } = await sb.from('matriz_registros_externos').delete().eq('id', id);
    if (error) { onToast?.(`Não foi possível excluir: ${msgErro(error)}`, 'error'); return; }
    await carregar();
    onToast?.('Registro excluído.', 'success');
  };

  const registrarRevisaoMatriz = async (v: { numero: number; data: string; descricao: string; participantes: string }) => {
    const { error } = await sb.from('matriz_revisoes').insert({ numero: v.numero, data: v.data, descricao: v.descricao, participantes: nul(v.participantes) });
    if (error) { onToast?.(`Não foi possível registrar: ${msgErro(error)}`, 'error'); return false; }
    await carregar();
    onToast?.(`Revisão ${fmtRev(v.numero)} da matriz registrada.`, 'success');
    return true;
  };

  const carregarProcedimentos = async (): Promise<ProcRef[]> => {
    const { data, error } = await sb.from('procedures').select('code, name, revision, status').range(0, 4999);
    if (error) throw error;
    return (data ?? []) as ProcRef[];
  };

  const acoesDoc = (cat: Categoria): AcoesDoc => ({
    onNovo: () => setModal({ tipo: 'doc', modo: 'novo', categoria: cat }),
    onEditar: (grupo, doc) => setModal({ tipo: 'doc', modo: 'editar', categoria: cat, doc, grupo }),
    onNovoLocal: grupo => setModal({ tipo: 'doc', modo: 'novo-local', categoria: cat, grupo }),
    onNovaRevisao: grupo => setModal({ tipo: 'revisao', grupo }),
    onExcluir: ids => { void excluirDocs(ids); },
  });

  const contadorAba = (id: Aba): number | null => {
    if (id === 'painel' || id === 'metodologia') return null;
    if (id === 'registros') return registros.length;
    return gruposPorCat[id].length;
  };

  const catAtual = aba !== 'painel' && aba !== 'registros' && aba !== 'metodologia' ? CATEGORIA_POR_ID[aba] : null;

  return (
    <div className="p-6 space-y-5" data-testid="matriz-documentos">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-indigo-600 flex items-center justify-center shrink-0">
            <FileCheck2 className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0">
            <h1 className="text-lg font-bold text-slate-900">Matriz de Documentos</h1>
            <p className="text-xs text-slate-400" data-testid="matriz-cabecalho">
              FOR-TR-SMS-005-01 · Matriz de Distribuição de Documentos
              {ultima && <> · {fmtRev(ultima.numero)} de {fmtData(ultima.data)}</>}
            </p>
          </div>
        </div>
        <button type="button" onClick={() => { setCarregando(true); void carregar(); }} className="flex items-center gap-2 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg">
          <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} /> Atualizar
        </button>
      </div>

      {erroCarga && (
        <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5" role="alert" data-testid="erro-carga">
          <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>Não foi possível carregar a matriz: {erroCarga}</span>
        </div>
      )}

      <div className="flex gap-1 relative overflow-x-auto border-b border-slate-200" role="tablist" aria-label="Abas da matriz">
        {ABAS.map(a => {
          const ativa = aba === a.id;
          const n = contadorAba(a.id);
          return (
            <button key={a.id} type="button" role="tab" aria-selected={ativa} data-testid={`aba-${a.id}`} onClick={() => abrirAba(a.id)}
              className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px whitespace-nowrap ${ativa ? 'border-indigo-600 text-indigo-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
              {a.id === 'painel' && <LayoutDashboard className="w-3.5 h-3.5" />}
              {a.id === 'metodologia' && <BookOpen className="w-3.5 h-3.5" />}
              {a.label}
              {n != null && <span className={`px-1.5 py-0.5 rounded-full text-[10px] ${ativa ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-100 text-slate-500'}`}>{n}</span>}
            </button>
          );
        })}
      </div>

      {carregando && docs.length === 0 && !erroCarga ? (
        <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-400"><Loader2 className="w-4 h-4 animate-spin" /> Carregando a matriz…</div>
      ) : (
        <>
          {aba === 'painel' && <Painel docs={docs} registros={registros} regras={regras} hoje={hoje} gruposPorCat={gruposPorCat} onAbrir={abrirAba} />}
          {catAtual && (
            <AbaDocumentos
              key={catAtual.id}
              info={catAtual}
              grupos={gruposPorCat[catAtual.id]}
              regras={regras} hoje={hoje} filtros={filtros} setFiltros={setFiltros}
              acoes={acoesDoc(catAtual.id)} onNavigate={onNavigate}
              extra={catAtual.id === 'CONTROLE'
                ? <PainelConferencia controle={docs.filter(d => d.categoria === 'CONTROLE')} carregarProcedimentos={carregarProcedimentos} onNavigate={onNavigate} />
                : undefined}
            />
          )}
          {aba === 'registros' && (
            <AbaRegistros registros={registros} hoje={hoje} filtros={filtros} setFiltros={setFiltros}
              onNovo={() => setModal({ tipo: 'registro' })} onEditar={r => setModal({ tipo: 'registro', registro: r })} onExcluir={id => { void excluirRegistro(id); }} />
          )}
          {aba === 'metodologia' && <AbaMetodologia regras={regras} revisoes={revisoes} hoje={hoje} onRegistrarRevisao={registrarRevisaoMatriz} />}
        </>
      )}

      {modal?.tipo === 'doc' && (
        <DocModal modo={modal.modo} categoria={modal.categoria} doc={modal.doc} grupo={modal.grupo} regras={regras}
          origensSugeridas={origensSugeridas(modal.categoria)} saving={salvando} erro={erroModal} onSave={salvarDoc} onClose={fecharModal} />
      )}
      {modal?.tipo === 'revisao' && (
        <NovaRevisaoModal grupo={modal.grupo} saving={salvando} erro={erroModal} onSave={salvarRevisao} onClose={fecharModal} />
      )}
      {modal?.tipo === 'registro' && (
        <RegistroModal registro={modal.registro} saving={salvando} erro={erroModal} onSave={salvarRegistro} onClose={fecharModal} />
      )}
    </div>
  );
}

export default MatrizDocumentosScreen;
