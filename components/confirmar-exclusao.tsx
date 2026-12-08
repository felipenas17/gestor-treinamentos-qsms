'use client';

import React, { useEffect, useRef } from 'react';
import { Trash2 } from 'lucide-react';

/**
 * Janela de confirmação para excluir um registro. O foco começa em "Cancelar" (Enter não apaga sem querer);
 * Esc e clique fora também cancelam. Quem chama decide o texto (o que some junto, o que fica sem vínculo).
 */
export function ConfirmarExclusao({
  titulo,
  children,
  ocupado = false,
  rotulo = 'Excluir',
  rotuloOcupado = 'Excluindo…',
  onConfirmar,
  onCancelar,
}: {
  titulo: string;
  children?: React.ReactNode;
  ocupado?: boolean;
  /** texto do botão vermelho (padrão "Excluir") */
  rotulo?: string;
  rotuloOcupado?: string;
  onConfirmar: () => void;
  onCancelar: () => void;
}) {
  const cancelarRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    cancelarRef.current?.focus();
    const aoTeclar = (e: KeyboardEvent) => { if (e.key === 'Escape' && !ocupado) onCancelar(); };
    window.addEventListener('keydown', aoTeclar);
    return () => window.removeEventListener('keydown', aoTeclar);
  }, [ocupado, onCancelar]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
      onClick={() => { if (!ocupado) onCancelar(); }}
    >
      <div
        role="alertdialog"
        aria-modal="true"
        aria-label={titulo}
        data-testid="confirmar-exclusao"
        className="w-full max-w-sm rounded-2xl bg-white shadow-xl border border-slate-200 p-5"
        onClick={e => e.stopPropagation()}
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
            <Trash2 className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <h3 className="text-sm font-bold text-slate-900">{titulo}</h3>
            <div className="mt-1.5 space-y-1.5 text-xs text-slate-600 leading-relaxed">{children}</div>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            ref={cancelarRef}
            type="button"
            data-testid="confirmar-exclusao-nao"
            disabled={ocupado}
            onClick={onCancelar}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50 disabled:opacity-50"
          >
            Cancelar
          </button>
          <button
            type="button"
            data-testid="confirmar-exclusao-sim"
            disabled={ocupado}
            onClick={onConfirmar}
            className="px-3.5 py-2 rounded-lg bg-red-600 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-60"
          >
            {ocupado ? rotuloOcupado : rotulo}
          </button>
        </div>
      </div>
    </div>
  );
}
