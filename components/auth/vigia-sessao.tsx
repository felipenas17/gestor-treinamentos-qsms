'use client';

import React, { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  AVISO_ANTES_MS, LIMITE_INATIVIDADE_MS, marcarMotivoSaida, registrarAtividade, ultimaAtividade,
} from '@/lib/inatividade';

/** O servidor já encerrou esta sessão (ex.: "sair de todos os aparelhos" em outro lugar)? */
function sessaoEncerrada(erro: { status?: number; code?: string } | null): boolean {
  if (!erro) return false;
  if (erro.status === 401 || erro.status === 403) return true;
  return ['session_not_found', 'session_expired', 'refresh_token_not_found', 'refresh_token_already_used', 'user_not_found']
    .includes(erro.code ?? '');
}

/**
 * Fica ligado enquanto a pessoa está logada:
 *  1) sai sozinho depois de 30 min sem mexer (avisa no último minuto, com botão para continuar);
 *  2) confere de tempos em tempos se a sessão ainda existe no servidor — assim "sair de todos os aparelhos"
 *     derruba também as outras telas abertas, sem esperar o token expirar.
 */
export function VigiaDeSessao({ onSair }: { onSair: () => Promise<void> }) {
  const [restante, setRestante] = useState<number | null>(null); // segundos; só com o aviso aberto
  const avisoAberto = useRef(false);
  const saindo = useRef(false);
  const onSairRef = useRef(onSair);

  useEffect(() => { onSairRef.current = onSair; }, [onSair]);

  useEffect(() => {
    registrarAtividade();
    let ultimoRegistro = Date.now();
    let ultimaConferencia = Date.now();

    const atividade = () => {
      if (avisoAberto.current) return; // com o aviso aberto só o botão "Continuar conectado" conta
      const agora = Date.now();
      if (agora - ultimoRegistro < 5_000) return; // não grava a cada movimento do mouse
      ultimoRegistro = agora;
      registrarAtividade(agora);
    };
    const eventos = ['pointerdown', 'keydown', 'scroll', 'wheel', 'touchstart', 'mousemove'] as const;
    eventos.forEach((e) => window.addEventListener(e, atividade, { passive: true, capture: true }));

    const sairAgora = (motivo: 'inatividade' | 'encerrada') => {
      if (saindo.current) return;
      saindo.current = true;
      marcarMotivoSaida(motivo);
      void onSairRef.current();
    };

    const conferirParado = () => {
      if (saindo.current) return;
      const parado = Date.now() - ultimaAtividade();
      if (parado >= LIMITE_INATIVIDADE_MS) { sairAgora('inatividade'); return; }
      if (parado >= LIMITE_INATIVIDADE_MS - AVISO_ANTES_MS) {
        avisoAberto.current = true;
        setRestante(Math.max(1, Math.ceil((LIMITE_INATIVIDADE_MS - parado) / 1000)));
      } else if (avisoAberto.current) {
        avisoAberto.current = false; // houve atividade em outra aba
        setRestante(null);
      }
    };

    const conferirServidor = async () => {
      if (!supabase || saindo.current) return;
      ultimaConferencia = Date.now();
      const { error } = await supabase.auth.getUser();
      if (sessaoEncerrada(error)) sairAgora('encerrada');
    };

    const aoVoltar = () => {
      conferirParado();
      if (document.visibilityState === 'visible' && Date.now() - ultimaConferencia > 60_000) void conferirServidor();
    };

    const t1 = setInterval(conferirParado, 1000);
    const t2 = setInterval(() => { void conferirServidor(); }, 5 * 60_000);
    document.addEventListener('visibilitychange', aoVoltar);
    return () => {
      eventos.forEach((e) => window.removeEventListener(e, atividade, { capture: true }));
      clearInterval(t1); clearInterval(t2);
      document.removeEventListener('visibilitychange', aoVoltar);
    };
  }, []);

  const continuar = () => {
    avisoAberto.current = false;
    registrarAtividade();
    setRestante(null);
  };

  if (restante === null) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 p-4">
      <div
        role="alertdialog" aria-modal="true" aria-label="Sessão prestes a expirar" data-testid="aviso-inatividade"
        className="w-full max-w-sm rounded-2xl bg-white shadow-2xl border border-slate-200 p-5"
      >
        <div className="flex items-start gap-3">
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <Timer className="w-4 h-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold text-slate-900">Você ainda está aí?</h3>
            <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
              Por segurança, você será desconectado por inatividade em{' '}
              <strong data-testid="aviso-inatividade-segundos" className="text-slate-900">{restante}s</strong>.
            </p>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button" onClick={() => { saindo.current = true; void onSairRef.current(); }}
            className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-600 hover:bg-slate-50"
            data-testid="inatividade-sair"
          >
            Sair agora
          </button>
          <button
            type="button" autoFocus onClick={continuar} data-testid="inatividade-continuar"
            className="px-3.5 py-2 rounded-lg bg-blue-600 text-xs font-semibold text-white hover:bg-blue-700"
          >
            Continuar conectado
          </button>
        </div>
      </div>
    </div>
  );
}
