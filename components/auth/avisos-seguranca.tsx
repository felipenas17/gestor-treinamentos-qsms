'use client';

// Aviso de segurança no topo do portal (só para o Administrador).
// Mostra quantos eventos de segurança novos aconteceram desde a última vez que ele marcou como visto:
// novo Administrador, senha redefinida, 2 etapas desativada, código bloqueado por tentativas erradas,
// ações de outro Administrador. A regra de "o que é aviso" mora no banco (acesso.eh_aviso) —
// ver supabase/migrations/20261208_acesso_avisos_seguranca.sql. O detalhe fica em Usuários e Acessos › Acessos.
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, ShieldAlert } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const EVENTO = 'portal-avisos-seguranca';
const A_CADA_MS = 5 * 60 * 1000;
const ESPERA_MIN_MS = 60 * 1000;

/** Chame depois de marcar avisos como vistos, para o aviso do topo sumir na hora. */
export function avisarAvisosMudaram() {
  try { window.dispatchEvent(new Event(EVENTO)); } catch { /* sem janela: nada a avisar */ }
}

export function AvisoSeguranca({ ehAdmin, onVer }: { ehAdmin: boolean; onVer: () => void }) {
  const [resumo, setResumo] = useState<{ novos: number; ultimo: string | null } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const ultimaBusca = useRef(0);

  const atualizar = useCallback(async () => {
    if (!supabase) return;
    ultimaBusca.current = Date.now();
    const { data, error } = await supabase.rpc('acesso_avisos', { p_limite: 0 });
    // o aviso é um complemento: se não deu para ler agora, fica quieto e tenta de novo depois
    if (error || !data) return;
    const d = data as { novos?: number; ultimo?: string | null };
    setResumo({ novos: Number(d.novos) || 0, ultimo: d.ultimo ?? null });
  }, []);

  useEffect(() => {
    if (!ehAdmin) return;
    const primeira = setTimeout(() => { void atualizar(); }, 0);
    const ciclo = setInterval(() => { void atualizar(); }, A_CADA_MS);
    const aoVoltar = () => {
      if (document.visibilityState === 'visible' && Date.now() - ultimaBusca.current > ESPERA_MIN_MS) void atualizar();
    };
    document.addEventListener('visibilitychange', aoVoltar);
    window.addEventListener(EVENTO, atualizar);
    return () => {
      clearTimeout(primeira); clearInterval(ciclo);
      document.removeEventListener('visibilitychange', aoVoltar);
      window.removeEventListener(EVENTO, atualizar);
    };
  }, [ehAdmin, atualizar]);

  async function marcarVistos() {
    if (!supabase || !resumo || salvando) return;
    setSalvando(true);
    // marca só até o aviso mais recente que esta tela viu: se chegar outro no meio do caminho, ele continua novo
    const { error } = await supabase.rpc('acesso_avisos_vistos', { p_ate: resumo.ultimo });
    setSalvando(false);
    if (error) return;
    setResumo({ novos: 0, ultimo: resumo.ultimo });
    avisarAvisosMudaram();
  }

  if (!ehAdmin || !resumo || resumo.novos <= 0) return null;
  const n = resumo.novos;
  return (
    <div role="status" data-testid="aviso-seguranca" className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 md:px-6 py-2 bg-amber-50 border-b border-amber-300 text-xs text-amber-950">
      <ShieldAlert className="w-3.5 h-3.5 shrink-0 text-amber-700" />
      <span className="flex-1 min-w-[12rem]">
        <strong>{n === 1 ? '1 aviso de segurança novo' : `${n} avisos de segurança novos`}.</strong>{' '}
        Veja o que aconteceu nos acessos do portal.
      </span>
      <button type="button" data-testid="aviso-seguranca-ver" onClick={onVer} className="shrink-0 rounded-md bg-amber-600 hover:bg-amber-700 px-2.5 py-1 text-xs font-semibold text-white">
        Ver agora
      </button>
      <button
        type="button" data-testid="aviso-seguranca-visto" onClick={() => void marcarVistos()} disabled={salvando}
        className="shrink-0 inline-flex items-center gap-1 rounded-md border border-amber-400 bg-white hover:bg-amber-100 px-2.5 py-1 text-xs font-semibold text-amber-900 disabled:opacity-60"
      >
        {salvando && <Loader2 className="w-3 h-3 animate-spin" />} Marcar como visto
      </button>
    </div>
  );
}
