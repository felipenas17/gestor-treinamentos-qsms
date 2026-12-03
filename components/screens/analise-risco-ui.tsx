'use client';

import React, { useEffect } from 'react';
import { X, Loader2, AlertCircle, Save, RefreshCw } from 'lucide-react';
import {
  FAIXAS, ORDEM_FAIXAS, PROBABILIDADES, SEVERIDADES, faixaDoRisco,
  type Faixa, type Perigo,
} from '@/lib/analise-risco';

// Peças de tela da Análise de Risco (mesmo visual das demais telas do SMS).

export const INPUT = 'px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500';
export const BTN_PRIMARIO = 'flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg';
export const BTN_SECUNDARIO = 'flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 bg-white border border-slate-200 hover:bg-slate-50 disabled:opacity-50 rounded-lg';
export const BTN_ICONE = 'p-1.5 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 disabled:opacity-40';

export interface PropsTela {
  onToast?: (msg: string, type?: 'success' | 'error') => void;
  /** abre outra tela do sistema pelo id da aba (ex.: 'plano-anual') */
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

/** Botões de filtro (um valor escolhido por vez). */
export function Pills<T extends string>({ valor, opcoes, onChange, rotulo, prefixo }: {
  valor: T; opcoes: Array<{ valor: T; rotulo: string; n?: number }>; onChange: (v: T) => void; rotulo: string; prefixo: string;
}) {
  return (
    <div className="flex flex-wrap gap-1.5" role="group" aria-label={rotulo}>
      {opcoes.map(o => (
        <button key={o.valor} type="button" onClick={() => onChange(o.valor)} aria-pressed={valor === o.valor} data-testid={`${prefixo}-${o.valor}`}
          className={`px-3 py-1.5 text-[11px] font-semibold rounded-full border ${valor === o.valor ? 'bg-emerald-600 text-white border-emerald-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'}`}>
          {o.rotulo}{o.n !== undefined && <span className="ml-1.5 opacity-70">{o.n}</span>}
        </button>
      ))}
    </div>
  );
}

// ─── risco: número + nome da faixa (a cor nunca é a única pista) ─────────────

export function ChipRisco({ risco, testid, curto = false }: { risco: number | null; testid?: string; curto?: boolean }) {
  const f = faixaDoRisco(risco);
  if (risco === null || !f) return <span className="text-[11px] text-slate-400" data-testid={testid}>—</span>;
  const info = FAIXAS[f];
  return (
    <span data-testid={testid} title={`Risco ${risco} · ${info.rotulo} (${info.intervalo})`} className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md border text-[11px] font-bold whitespace-nowrap ${info.chip}`}>
      {risco}{!curto && <span className="font-semibold">· {info.rotulo}</span>}
    </span>
  );
}

/** Barra empilhada: quantos perigos em cada faixa. */
export function BarraFaixas({ contagem, total, testid }: { contagem: Record<Faixa, number>; total: number; testid?: string }) {
  if (total === 0) return <div className="h-2 rounded-full bg-slate-100" data-testid={testid} />;
  return (
    <div className="flex h-2 rounded-full overflow-hidden bg-slate-100" data-testid={testid} role="img"
      aria-label={ORDEM_FAIXAS.map(f => `${contagem[f]} ${FAIXAS[f].rotulo.toLowerCase()}`).join(', ')}>
      {ORDEM_FAIXAS.map(f => contagem[f] > 0 && <div key={f} className={FAIXAS[f].barra} style={{ width: `${(contagem[f] / total) * 100}%` }} />)}
    </div>
  );
}

/** Matriz de risco: probabilidade (linhas) × severidade (colunas); cada célula mostra quantos perigos caem ali. */
export function MatrizRisco({ celulas, titulo, testid, dica }: { celulas: Map<string, Perigo[]>; titulo: string; testid: string; dica?: string }) {
  return (
    <div data-testid={testid}>
      <p className="text-xs font-bold text-slate-700 mb-1.5">{titulo}</p>
      <div className="grid grid-cols-[auto_repeat(5,minmax(0,1fr))] gap-1 text-center" role="table" aria-label={titulo}>
        <div />
        {[...SEVERIDADES].reverse().map(s => (
          <div key={s.valor} className="text-[10px] font-semibold text-slate-500 leading-tight px-0.5" title={s.rotulo}>
            <span className="block text-slate-700">{s.valor}</span><span className="hidden sm:block truncate">{s.curto}</span>
          </div>
        ))}
        {PROBABILIDADES.map(p => (
          <React.Fragment key={p.valor}>
            <div className="text-[10px] font-semibold text-slate-500 pr-1.5 flex flex-col justify-center text-right leading-tight" title={p.rotulo}>
              <span className="text-slate-700">{p.valor}</span><span className="hidden sm:block">{p.curto}</span>
            </div>
            {[1, 2, 3, 4, 5].map(sv => {
              const lista = celulas.get(`${p.valor}-${sv}`) ?? [];
              const risco = p.valor * sv;
              const faixa = faixaDoRisco(risco) as Faixa;
              return (
                <div key={sv} data-testid={`${testid}-${p.valor}-${sv}`} data-total={lista.length}
                  title={`Probabilidade ${p.valor} × severidade ${sv} = ${risco} (${FAIXAS[faixa].rotulo})${lista.length ? ` · perigos ${lista.map(x => `nº ${x.numero}`).join(', ')}` : ''}`}
                  className={`rounded-md border h-10 sm:h-11 flex flex-col items-center justify-center ${FAIXAS[faixa].celula} ${lista.length ? '' : 'opacity-45'}`}>
                  <span className={`text-sm font-bold leading-none ${lista.length ? '' : 'font-normal'}`}>{lista.length || '·'}</span>
                  <span className="text-[9px] opacity-70 leading-none mt-0.5">{risco}</span>
                </div>
              );
            })}
          </React.Fragment>
        ))}
      </div>
      <p className="text-[10px] text-slate-400 mt-1.5">Linhas: probabilidade · colunas: severidade · número menor na célula = risco (S × P).{dica ? ` ${dica}` : ''}</p>
    </div>
  );
}

export function LegendaFaixas() {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1" aria-label="Faixas de risco">
      {ORDEM_FAIXAS.slice().reverse().map(f => (
        <li key={f} className="flex items-center gap-1.5 text-[11px] text-slate-600" title={FAIXAS[f].guia}>
          <span className={`inline-block w-3 h-3 rounded ${FAIXAS[f].barra}`} />
          <b>{FAIXAS[f].rotulo}</b> <span className="text-slate-400">{FAIXAS[f].intervalo}</span>
        </li>
      ))}
    </ul>
  );
}

// ─── janela (modal) ─────────────────────────────────────────────────────────

export function Modal({ titulo, subtitulo, onClose, onSubmit, podeSalvar, salvando, erro, children, rotuloSalvar = 'Salvar', rodapeEsquerda, testid, largura = 'max-w-2xl' }: {
  titulo: string; subtitulo?: string; onClose: () => void; onSubmit?: () => void; podeSalvar?: boolean; salvando?: boolean; erro?: string | null;
  children: React.ReactNode; rotuloSalvar?: string; rodapeEsquerda?: React.ReactNode; testid: string; largura?: string;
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
            <button type="button" onClick={onClose} disabled={salvando} className={BTN_SECUNDARIO}>Cancelar</button>
            <button type="submit" disabled={!podeSalvar || salvando} className={BTN_PRIMARIO} data-testid="btn-salvar">
              {salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}{salvando ? 'Salvando…' : rotuloSalvar}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}

export function BotaoExcluir({ onClick, disabled, rotulo, testid, icone }: { onClick: () => void; disabled?: boolean; rotulo: string; testid: string; icone: React.ReactNode }) {
  return (
    <button type="button" onClick={onClick} disabled={disabled} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg disabled:opacity-50" data-testid={testid}>
      {icone}{rotulo}
    </button>
  );
}
