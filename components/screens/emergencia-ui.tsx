'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import { X, Loader2, AlertCircle, CheckCircle2, Save, Upload, Trash2, FileText, ExternalLink, RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  SITUACOES_PRESENCA, BUCKET_EMERGENCIA, TIPOS_ARQUIVO_EMERGENCIA, extensaoArquivo, ehImagem, validarArquivo, tamanhoLegivel, slugArquivo, dataBR,
  UNIDADES, SIGLA_UNIDADE,
  type Brigadista, type PresencaEmerg, type SituacaoPresenca, type Anexo, type TipoAnexo, type Unidade, type StatusEvento,
} from '@/lib/emergencia';
import { msgErro } from './emergencia-dados';

// Peças de tela comuns às oito telas da Gestão de Emergência (mesmo visual das demais telas do SMS).

export const INPUT = 'px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500';
export const BTN_PRIMARIO = 'flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg';
export const BTN_SECUNDARIO = 'flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg';
export const BTN_ICONE = 'p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-40';

export interface PropsTela {
  onToast?: (msg: string, type?: 'success' | 'error') => void;
  /** abre outra tela do sistema pelo id da aba (ex.: 'emerg-reunioes') */
  onNavigate?: (tab: string) => void;
}

export function Tile({ id, rotulo, valor, sub, classes }: { id: string; rotulo: string; valor: number | string; sub: string; classes: string }) {
  return (
    <div data-testid={`tile-${id}`} className={`text-left rounded-xl border p-3.5 ${classes}`}>
      <p className="text-[10px] font-bold uppercase tracking-wider opacity-70">{rotulo}</p>
      <p className="text-2xl font-bold mt-1" data-testid={`valor-${id}`}>{valor}</p>
      <p className="text-[11px] opacity-80 mt-0.5 truncate" title={sub}>{sub}</p>
    </div>
  );
}

export const TILE_NEUTRO = 'bg-white text-slate-800 border-slate-200';
export const TILE_VERDE = 'bg-emerald-50 text-emerald-800 border-emerald-200';
export const TILE_AZUL = 'bg-blue-50 text-blue-800 border-blue-200';
export const TILE_ALERTA = 'bg-amber-50 text-amber-800 border-amber-200';
export const TILE_PERIGO = 'bg-red-50 text-red-800 border-red-200';

export function Selo({ classes, children, testid, title }: { classes: string; children: React.ReactNode; testid?: string; title?: string }) {
  return <span data-testid={testid} title={title} className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold whitespace-nowrap ${classes}`}>{children}</span>;
}

export function Rotulo({ texto: t, children, className = '' }: { texto: string; children: React.ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-[11px] font-semibold text-slate-600 mb-1">{t}</span>
      {children}
    </label>
  );
}

export function Vazio({ children, testid }: { children: React.ReactNode; testid?: string }) {
  return <div className="text-center py-12 text-sm text-slate-400 border border-dashed border-slate-300 rounded-xl" data-testid={testid}>{children}</div>;
}

export function Carregando({ texto = 'Carregando…' }: { texto?: string }) {
  return <div className="flex items-center justify-center gap-2 py-24 text-sm text-slate-400" data-testid="carregando"><Loader2 className="w-4 h-4 animate-spin" /> {texto}</div>;
}

export function FalhaCarga({ erro }: { erro: string }) {
  return (
    <div className="text-center py-16 text-sm text-slate-500 border border-dashed border-slate-300 rounded-xl space-y-1" data-testid="carga-falhou">
      <p>Os dados não chegaram. Use “Atualizar” para tentar de novo.</p>
      <p className="text-[11px] text-slate-400">{erro}</p>
    </div>
  );
}

export function BotaoAtualizar({ carregando, onClick }: { carregando: boolean; onClick: () => void }) {
  return <button type="button" onClick={onClick} className={BTN_SECUNDARIO} data-testid="btn-atualizar"><RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} />Atualizar</button>;
}

export function CabecalhoTela({ titulo, sub, children }: { titulo: string; sub: string; children?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2">
      <div className="min-w-0">
        <h2 className="text-sm font-bold text-slate-800">{titulo}</h2>
        <p className="text-[11px] text-slate-500">{sub}</p>
      </div>
      <div className="flex flex-wrap items-center gap-2">{children}</div>
    </div>
  );
}

/** Botões de filtro (um valor escolhido por vez). */
export function Pills<T extends string>({ valor, opcoes, onChange, rotulo, prefixo, escuro = false }: {
  valor: T; opcoes: Array<{ valor: T; rotulo: string; n?: number }>; onChange: (v: T) => void; rotulo: string; prefixo: string; escuro?: boolean;
}) {
  const ativo = escuro ? 'bg-slate-800 text-white border-slate-800' : 'bg-emerald-600 text-white border-emerald-600';
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={rotulo}>
      {opcoes.map(o => (
        <button key={o.valor} type="button" onClick={() => onChange(o.valor)} aria-pressed={valor === o.valor} data-testid={`${prefixo}-${o.valor}`}
          className={`px-3 py-1.5 text-[11px] font-semibold rounded-full border ${valor === o.valor ? ativo : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
          {o.rotulo}{o.n !== undefined && <span className="ml-1.5 opacity-70">{o.n}</span>}
        </button>
      ))}
    </div>
  );
}

export const COR_EVENTO: Record<StatusEvento, string> = { Planejado: 'bg-blue-100 text-blue-700', Realizado: 'bg-emerald-100 text-emerald-700', Cancelado: 'bg-slate-100 text-slate-500' };
export const COR_UNIDADE: Record<string, string> = { 'Macaé': 'bg-orange-100 text-orange-700', 'Rio das Ostras': 'bg-sky-100 text-sky-700', 'Macaé e Rio das Ostras': 'bg-violet-100 text-violet-700', Todas: 'bg-slate-100 text-slate-600' };

export function SeloUnidade({ unidade }: { unidade: string }) {
  return <Selo classes={COR_UNIDADE[unidade] ?? 'bg-slate-100 text-slate-600'} title={unidade}>{SIGLA_UNIDADE[unidade as Unidade] ?? (unidade === 'Todas' ? 'Todas' : unidade)}</Selo>;
}

// ─── janela (modal) ─────────────────────────────────────────────────────────

export function Modal({ titulo, subtitulo, onClose, onSubmit, podeSalvar, salvando, erro, children, rotuloSalvar = 'Salvar', rodapeEsquerda, testid, largura = 'max-w-2xl', semSalvar = false }: {
  titulo: string; subtitulo?: string; onClose: () => void; onSubmit?: () => void; podeSalvar?: boolean; salvando?: boolean; erro?: string | null;
  children: React.ReactNode; rotuloSalvar?: string; rodapeEsquerda?: React.ReactNode; testid: string; largura?: string; semSalvar?: boolean;
}) {
  // Esc fecha a janela (menos enquanto está salvando)
  useEffect(() => {
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape' && !salvando) onClose(); };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [onClose, salvando]);
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4" role="dialog" aria-modal="true" aria-label={titulo}>
      <form onSubmit={e => { e.preventDefault(); if (onSubmit && podeSalvar && !salvando) onSubmit(); }} className={`bg-white rounded-2xl shadow-2xl w-full ${largura} max-h-[94vh] flex flex-col`} data-testid={testid}>
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">{titulo}</h2>
            {subtitulo && <p className="text-xs text-slate-500 mt-0.5">{subtitulo}</p>}
          </div>
          <button type="button" onClick={onClose} className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100" aria-label="Fechar"><X className="w-4 h-4" /></button>
        </div>
        <div className="p-4 sm:p-5 overflow-y-auto space-y-4">
          {children}
          {erro && <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2.5" role="alert" data-testid="erro-modal"><AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" /><span>{erro}</span></div>}
        </div>
        <div className="flex flex-wrap items-center justify-between gap-2 p-4 sm:p-5 border-t border-slate-100">
          <div>{rodapeEsquerda}</div>
          <div className="flex gap-2">
            <button type="button" onClick={onClose} disabled={salvando} className={BTN_SECUNDARIO}>{semSalvar ? 'Fechar' : 'Cancelar'}</button>
            {!semSalvar && (
              <button type="submit" disabled={!podeSalvar || salvando} className={BTN_PRIMARIO} data-testid="btn-salvar">
                {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}{salvando ? 'Salvando…' : rotuloSalvar}
              </button>
            )}
          </div>
        </div>
      </form>
    </div>
  );
}

export function BotaoExcluir({ onClick, disabled, rotulo, testid }: { onClick: () => void; disabled?: boolean; rotulo: string; testid: string }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50" data-testid={testid}>
      <Trash2 className="w-3.5 h-3.5" />{rotulo}
    </button>
  );
}

// ─── presença (reunião ou simulado) ─────────────────────────────────────────

type Marcacao = SituacaoPresenca | '';
const COR_SITUACAO: Record<SituacaoPresenca, { ativo: string; sigla: string }> = {
  Presente: { ativo: 'bg-emerald-600 text-white border-emerald-600', sigla: 'P' },
  Ausente: { ativo: 'bg-red-600 text-white border-red-600', sigla: 'A' },
  'Férias': { ativo: 'bg-sky-600 text-white border-sky-600', sigla: 'F' },
  Justificado: { ativo: 'bg-amber-500 text-white border-amber-500', sigla: 'J' },
};

/** Painel de presença de um evento. Renasce pela `key` (evento + versão dos dados) em vez de usar efeito. */
export function PainelPresencaEvento({ brigadistas, presencas, salvando, bloqueado, onSalvar }: {
  brigadistas: Brigadista[]; presencas: PresencaEmerg[]; salvando: boolean; bloqueado?: boolean; onSalvar: (marcacoes: Record<string, Marcacao>) => void;
}) {
  const inicial = useMemo(() => {
    const m: Record<string, Marcacao> = {};
    for (const p of presencas) m[p.brigadista_id] = p.situacao;
    return m;
  }, [presencas]);
  const [marc, setMarc] = useState<Record<string, Marcacao>>(inicial);

  const visiveis = useMemo(() => brigadistas.filter(b => b.ativo || inicial[b.id]).sort((a, b) => a.unidade.localeCompare(b.unidade) || a.ordem - b.ordem), [brigadistas, inicial]);
  const marcar = (id: string, v: Marcacao) => setMarc(p => ({ ...p, [id]: p[id] === v ? '' : v }));
  const marcarTodos = (v: Marcacao) => setMarc(p => { const n = { ...p }; for (const b of visiveis) n[b.id] = v; return n; });
  const contagem = useMemo(() => {
    const c: Record<Marcacao, number> = { Presente: 0, Ausente: 0, 'Férias': 0, Justificado: 0, '': 0 };
    for (const b of visiveis) c[marc[b.id] ?? '']++;
    return c;
  }, [visiveis, marc]);
  const mudou = visiveis.some(b => (marc[b.id] ?? '') !== (inicial[b.id] ?? ''));
  const unidades = UNIDADES.filter(u => visiveis.some(b => b.unidade === u));

  if (visiveis.length === 0) return <Vazio testid="sem-brigadistas">Nenhum brigadista cadastrado para esta unidade. Cadastre a equipe em “Brigadistas”.</Vazio>;

  return (
    <div className="space-y-3" data-testid="painel-presenca">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5">
        <div className="flex flex-wrap items-center gap-1.5 text-[11px]" data-testid="contagem-presenca">
          {SITUACOES_PRESENCA.map(s => <Selo key={s} classes="bg-white text-slate-700 border border-slate-200">{s}: <b className="ml-1" data-testid={`cont-${s}`}>{contagem[s]}</b></Selo>)}
          <Selo classes="bg-white text-slate-400 border border-slate-200">Sem marcação: <b className="ml-1" data-testid="cont-vazio">{contagem['']}</b></Selo>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <button type="button" onClick={() => marcarTodos('Presente')} disabled={bloqueado} className={BTN_SECUNDARIO} data-testid="todos-presentes"><CheckCircle2 className="w-3.5 h-3.5" />Todos presentes</button>
          <button type="button" onClick={() => setMarc(inicial)} disabled={!mudou} className={BTN_SECUNDARIO} data-testid="desfazer-presenca">Desfazer</button>
          <button type="button" onClick={() => onSalvar(marc)} disabled={!mudou || salvando || bloqueado} className={BTN_PRIMARIO} data-testid="salvar-presenca">
            {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}{salvando ? 'Salvando…' : 'Salvar presença'}
          </button>
        </div>
      </div>
      <p className="text-[11px] text-slate-500">P = Presente · A = Ausente · F = Férias · J = Justificado. Clique de novo na mesma letra para limpar.</p>
      {unidades.map(u => (
        <section key={u} className="border border-slate-200 rounded-xl" data-testid={`presenca-unidade-${u}`}>
          {unidades.length > 1 && <h4 className="px-3 py-2 text-[11px] font-bold uppercase tracking-wide text-slate-600 border-b border-slate-100">{u}</h4>}
          <ul className="divide-y divide-slate-100">
            {visiveis.filter(b => b.unidade === u).map(b => (
              <li key={b.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-3 py-2" data-testid={`pessoa-${b.id}`}>
                <div className="flex-1 min-w-[170px]">
                  <p className="text-xs font-semibold text-slate-800">{b.nome}{!b.ativo && <span className="ml-1.5 text-[10px] font-normal text-slate-400">(inativo)</span>}</p>
                  <p className="text-[11px] text-slate-400">{[b.funcao, b.setor].filter(Boolean).join(' · ')}</p>
                </div>
                <div className="flex gap-1" role="group" aria-label={`Presença de ${b.nome}`}>
                  {SITUACOES_PRESENCA.map(s => {
                    const ativo = marc[b.id] === s;
                    return (
                      <button key={s} type="button" disabled={bloqueado} onClick={() => marcar(b.id, s)} aria-pressed={ativo} title={s} data-testid={`marca-${b.id}-${s}`}
                        className={`w-8 h-8 text-[11px] font-bold rounded-lg border disabled:opacity-50 ${ativo ? COR_SITUACAO[s].ativo : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}>{COR_SITUACAO[s].sigla}</button>
                    );
                  })}
                </div>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

// ─── arquivos (ata assinada, relatório, fotos, documentos) ──────────────────

export function PainelAnexos({ titulo, anexos, tipos, tipoPadrao, vinculo, pasta, onAlterado, onToast, apenasImagem = false, ajuda }: {
  titulo: string; anexos: Anexo[]; tipos: TipoAnexo[]; tipoPadrao?: TipoAnexo; vinculo: { reuniao_id: string | null; simulado_id: string | null };
  pasta: string; onAlterado: () => void | Promise<void>; onToast?: PropsTela['onToast']; apenasImagem?: boolean; ajuda?: string;
}) {
  const [tipo, setTipo] = useState<TipoAnexo>(tipoPadrao ?? tipos[0]);
  const [enviando, setEnviando] = useState(false);
  const [removendo, setRemovendo] = useState<string | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);

  const enviar = async (lista: FileList | null) => {
    if (!lista || lista.length === 0 || !supabase) return;
    const arquivos = Array.from(lista);
    if (campo.current) campo.current.value = '';
    setErro(null);
    for (const f of arquivos) {
      const problema = validarArquivo(f, apenasImagem);
      if (problema) { setErro(`${f.name}: ${problema}`); return; }
    }
    setEnviando(true);
    try {
      for (const f of arquivos) {
        const ext = extensaoArquivo(f.name);
        const base = f.name.slice(0, f.name.length - ext.length - 1);
        const caminho = `${pasta}/${Date.now()}-${slugArquivo(base)}.${ext}`;
        const up = await supabase.storage.from(BUCKET_EMERGENCIA).upload(caminho, f, { upsert: true, contentType: TIPOS_ARQUIVO_EMERGENCIA[ext] });
        if (up.error) throw up.error;
        const { data: pub } = supabase.storage.from(BUCKET_EMERGENCIA).getPublicUrl(caminho);
        const { error } = await supabase.from('emerg_anexos').insert({ ...vinculo, tipo, nome: f.name, url: pub.publicUrl, tamanho_bytes: f.size });
        if (error) throw error;
      }
      await onAlterado();
      onToast?.(arquivos.length === 1 ? 'Arquivo guardado.' : `${arquivos.length} arquivos guardados.`, 'success');
    } catch (e) {
      setErro(`Não foi possível enviar: ${msgErro(e)}`);
      await onAlterado();
    } finally {
      setEnviando(false);
    }
  };

  const remover = async (a: Anexo) => {
    if (!supabase) return;
    if (!window.confirm(`Tirar “${a.nome}” desta lista?`)) return;
    setRemovendo(a.id); setErro(null);
    try {
      const { error } = await supabase.from('emerg_anexos').delete().eq('id', a.id);
      if (error) throw error;
      await onAlterado();
      onToast?.('Arquivo removido da lista.', 'success');
    } catch (e) {
      setErro(`Não foi possível remover: ${msgErro(e)}`);
    } finally {
      setRemovendo(null);
    }
  };

  const aceita = apenasImagem ? '.jpg,.jpeg,.png,.webp' : '.pdf,.pptx,.ppt,.doc,.docx,.xlsx,.xls,.jpg,.jpeg,.png,.webp';
  return (
    <section className="space-y-2" data-testid="painel-anexos">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">{titulo} <span className="font-normal text-slate-400 normal-case">· {anexos.length}</span></h3>
        <div className="flex flex-wrap items-center gap-2">
          {tipos.length > 1 && (
            <select value={tipo} onChange={e => setTipo(e.target.value as TipoAnexo)} className={INPUT} aria-label="Tipo do arquivo" data-testid="anexo-tipo">
              {tipos.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
          )}
          <input ref={campo} type="file" multiple accept={aceita} onChange={e => void enviar(e.target.files)} className="hidden" data-testid="anexo-arquivo" />
          <button type="button" onClick={() => campo.current?.click()} disabled={enviando} className={BTN_SECUNDARIO} data-testid="anexo-enviar">
            {enviando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Upload className="w-3.5 h-3.5" />}{enviando ? 'Enviando…' : 'Enviar arquivo'}
          </button>
        </div>
      </div>
      {ajuda && <p className="text-[11px] text-slate-400">{ajuda}</p>}
      {erro && <div className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert" data-testid="erro-anexo">{erro}</div>}
      {anexos.length === 0 ? (
        <p className="text-[11px] text-slate-400 border border-dashed border-slate-200 rounded-lg px-3 py-3 text-center" data-testid="sem-anexos">Nenhum arquivo ainda.</p>
      ) : (
        <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl" data-testid="lista-anexos">
          {anexos.map(a => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-3 py-2" data-testid={`anexo-${a.id}`}>
              {ehImagem(a.nome)
                // eslint-disable-next-line @next/next/no-img-element
                ? <img src={a.url} alt={a.nome} className="w-10 h-10 object-cover rounded-md border border-slate-200 shrink-0" />
                : <FileText className="w-5 h-5 text-slate-400 shrink-0" />}
              <div className="flex-1 min-w-[160px]">
                <a href={a.url} target="_blank" rel="noopener noreferrer" className="text-xs font-semibold text-emerald-700 hover:underline break-all inline-flex items-center gap-1">{a.nome}<ExternalLink className="w-3 h-3 shrink-0" /></a>
                <p className="text-[11px] text-slate-400">{[a.tipo, tamanhoLegivel(a.tamanho_bytes), a.criado_em ? dataBR(a.criado_em) : ''].filter(Boolean).join(' · ')}</p>
              </div>
              <button type="button" onClick={() => void remover(a)} disabled={removendo === a.id} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-50" aria-label={`Remover ${a.nome}`} title="Remover da lista"><Trash2 className="w-3.5 h-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
