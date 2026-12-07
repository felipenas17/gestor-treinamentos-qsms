'use client';

import React from 'react';
import { Eye, Info, Lock } from 'lucide-react';
import { moduloDaAba, MODULOS } from '@/lib/acesso';

/** Tela mostrada quando a pessoa abre (por link interno ou botão) um módulo que está travado para ela. */
export function SemAcessoModulo({ aba, onIrParaInicio }: { aba: string; onIrParaInicio: () => void }) {
  const modulo = MODULOS.find((m) => m.id === moduloDaAba(aba));
  return (
    <div className="flex items-center justify-center px-6 py-24">
      <div className="max-w-md text-center">
        <div className="mx-auto mb-5 w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 flex items-center justify-center">
          <Lock className="w-6 h-6 text-slate-500" />
        </div>
        <h2 className="text-lg font-bold text-slate-900 tracking-tight">Você não tem acesso a este módulo</h2>
        <p className="mt-2 text-sm text-slate-600 leading-relaxed">
          {modulo ? <>O módulo <strong>{modulo.nome}</strong> está bloqueado para a sua conta. </> : null}
          Se precisar dele, peça a liberação ao Administrador do portal.
        </p>
        <button
          type="button" onClick={onIrParaInicio}
          className="mt-6 inline-flex items-center rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-semibold text-white transition-colors"
        >
          Ir para uma tela liberada
        </button>
      </div>
    </div>
  );
}

/** Faixa fina no topo da tela quando o módulo é só para ver. */
export function FaixaSomenteLeitura() {
  return (
    <div role="status" className="flex items-center gap-2 px-4 md:px-6 py-1.5 bg-amber-50 border-b border-amber-200 text-xs text-amber-800">
      <Eye className="w-3.5 h-3.5 shrink-0" />
      <span><strong>Somente visualização.</strong> Você pode consultar este módulo, mas não alterar dados.</span>
    </div>
  );
}

/** O Painel Geral e o Plano Anual somam dados de vários módulos; avisa quando algum está bloqueado. */
export function AvisoModulosBloqueados({ nomes }: { nomes: string[] }) {
  if (nomes.length === 0) return null;
  return (
    <div role="note" className="flex items-start gap-2 px-4 md:px-6 py-2 bg-slate-100 border-b border-slate-200 text-xs text-slate-700">
      <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-500" />
      <span>
        Alguns módulos estão bloqueados para a sua conta ({nomes.join(', ')}). Os números desta tela
        consideram só o que você pode ver.
      </span>
    </div>
  );
}
