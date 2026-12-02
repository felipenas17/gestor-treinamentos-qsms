'use client';

import React, { useEffect, useSyncExternalStore } from 'react';
import { Moon, Sun } from 'lucide-react';
import { definirTema, protegerImpressao, temaAtual, type Tema } from '@/lib/tema';

const assina = (aviso: () => void) => {
  window.addEventListener('sgi-tema', aviso);
  return () => window.removeEventListener('sgi-tema', aviso);
};

/** Botão sol/lua: alterna entre o modo claro e o escuro (a escolha fica salva neste aparelho). */
export function ThemeToggle() {
  // o servidor não sabe o tema do aparelho: começa "claro" e o navegador corrige logo após carregar
  const tema = useSyncExternalStore<Tema>(assina, temaAtual, () => 'claro');

  // a impressão do navegador (Ctrl+P) sai sempre clara
  useEffect(() => protegerImpressao(), []);

  const escuro = tema === 'escuro';
  return (
    <button
      type="button"
      onClick={() => definirTema(escuro ? 'claro' : 'escuro')}
      className="flex items-center justify-center w-9 h-9 rounded-lg border border-slate-200 bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 transition-colors shrink-0"
      aria-label={escuro ? 'Mudar para o modo claro' : 'Mudar para o modo escuro'}
      title={escuro ? 'Modo claro' : 'Modo escuro'}
    >
      {escuro ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
    </button>
  );
}
