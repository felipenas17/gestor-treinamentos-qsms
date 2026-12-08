'use client';

import React, { useEffect, useRef, useState } from 'react';
import { ChevronDown, KeyRound, Loader2, LogOut, MonitorOff, ShieldCheck, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAcesso } from './acesso-provider';
import { ModalMfa, useMfaAtiva } from './mfa';
import { ConfirmarExclusao } from '@/components/confirmar-exclusao';
import { iniciais, nomeCurto, PERFIS } from '@/lib/acesso';

function TrocarSenhaModal({ onFechar }: { onFechar: () => void }) {
  const [senha, setSenha] = useState('');
  const [senha2, setSenha2] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ok, setOk] = useState(false);
  const [salvando, setSalvando] = useState(false);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') onFechar(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [onFechar]);

  const salvar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || salvando) return;
    setErro(null);
    if (senha.length < 10) { setErro('A senha precisa ter pelo menos 10 caracteres.'); return; }
    if (!/[A-Za-z]/.test(senha) || !/\d/.test(senha)) { setErro('Use letras e números na senha.'); return; }
    if (senha !== senha2) { setErro('As duas senhas não são iguais.'); return; }
    setSalvando(true);
    const { error } = await supabase.auth.updateUser({ password: senha });
    setSalvando(false);
    if (error) {
      setErro(/same|different/i.test(error.message)
        ? 'A senha nova precisa ser diferente da atual.'
        : 'Não foi possível trocar a senha. Escolha outra, maior e menos previsível.');
      return;
    }
    setOk(true);
  };

  const campo = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onFechar(); }}>
      <div role="dialog" aria-modal="true" aria-label="Alterar minha senha" className="w-full max-w-sm rounded-2xl bg-white shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Alterar minha senha</h2>
          <button type="button" onClick={onFechar} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Fechar"><X className="w-4 h-4" /></button>
        </div>
        {ok ? (
          <div className="px-5 py-6 text-sm text-slate-700">
            <p>Senha alterada com sucesso.</p>
            <button type="button" onClick={onFechar} className="mt-5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Fechar</button>
          </div>
        ) : (
          <form onSubmit={salvar} className="px-5 py-5 space-y-4" noValidate>
            <div>
              <label htmlFor="troca-senha" className="block text-xs font-medium text-slate-600 mb-1.5">Senha nova</label>
              <input id="troca-senha" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="new-password" className={campo} />
            </div>
            <div>
              <label htmlFor="troca-senha2" className="block text-xs font-medium text-slate-600 mb-1.5">Repita a senha nova</label>
              <input id="troca-senha2" type="password" value={senha2} onChange={(e) => setSenha2(e.target.value)} autoComplete="new-password" className={campo} />
            </div>
            <p className="text-xs text-slate-500">Mínimo de 10 caracteres, com letras e números.</p>
            {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
            <button type="submit" disabled={salvando} className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white">
              {salvando && <Loader2 className="w-4 h-4 animate-spin" />} Salvar senha nova
            </button>
          </form>
        )}
      </div>
    </div>
  );
}

/** Quem está logado + botão Sair (canto direito do cabeçalho). */
export function MenuUsuario() {
  const { acesso, sair, sairDeTodos } = useAcesso();
  const [aberto, setAberto] = useState(false);
  const [trocandoSenha, setTrocandoSenha] = useState(false);
  const [configurandoMfa, setConfigurandoMfa] = useState(false);
  const [confirmandoSairTodos, setConfirmandoSairTodos] = useState(false);
  const [saindoTodos, setSaindoTodos] = useState(false);
  const { ativa: mfaAtiva } = useMfaAtiva();
  const raiz = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!aberto) return;
    const fora = (e: MouseEvent) => { if (!raiz.current?.contains(e.target as Node)) setAberto(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setAberto(false); };
    document.addEventListener('mousedown', fora);
    window.addEventListener('keydown', esc);
    return () => { document.removeEventListener('mousedown', fora); window.removeEventListener('keydown', esc); };
  }, [aberto]);

  const perfil = PERFIS[acesso.perfil];
  return (
    <div ref={raiz} className="relative pl-2 border-l border-slate-200">
      <button
        type="button" onClick={() => setAberto((v) => !v)} aria-haspopup="menu" aria-expanded={aberto}
        className="flex items-center gap-2.5 rounded-lg px-1.5 py-1 hover:bg-slate-100 transition-colors"
      >
        <span className="w-8 h-8 rounded-full bg-blue-600 text-white text-xs font-bold flex items-center justify-center shrink-0" aria-hidden="true">
          {iniciais(acesso)}
        </span>
        <span className="hidden md:block min-w-0 text-left">
          <span className="block text-xs font-semibold text-slate-800 truncate leading-tight max-w-[10rem]">{nomeCurto(acesso)}</span>
          <span className="block text-[11px] text-slate-500 truncate leading-tight">{perfil.rotulo}</span>
        </span>
        <ChevronDown className="hidden md:block w-3.5 h-3.5 text-slate-400" />
      </button>

      {aberto && (
        <div role="menu" className="absolute right-0 top-full mt-2 w-64 rounded-xl border border-slate-200 bg-white shadow-xl z-30 overflow-hidden">
          <div className="px-4 py-3 border-b border-slate-100">
            <p className="text-sm font-semibold text-slate-900 truncate">{nomeCurto(acesso)}</p>
            <p className="text-xs text-slate-500 truncate">{acesso.email}</p>
            <p className="mt-1.5 inline-flex rounded-full bg-blue-50 border border-blue-100 px-2 py-0.5 text-[11px] font-medium text-blue-700">
              {perfil.rotulo}
            </p>
          </div>
          <button
            type="button" role="menuitem" onClick={() => { setAberto(false); setTrocandoSenha(true); }}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <KeyRound className="w-4 h-4 text-slate-500" /> Alterar minha senha
          </button>
          <button
            type="button" role="menuitem" data-testid="menu-mfa" onClick={() => { setAberto(false); setConfigurandoMfa(true); }}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <ShieldCheck className="w-4 h-4 text-slate-500" /> Verificação em 2 etapas
            {mfaAtiva !== null && (
              <span className={`ml-auto rounded-full px-2 py-0.5 text-[10px] font-semibold ${mfaAtiva ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-slate-100 text-slate-500 border border-slate-200'}`}>
                {mfaAtiva ? 'Ativa' : 'Desativada'}
              </span>
            )}
          </button>
          <button
            type="button" role="menuitem" onClick={() => { setAberto(false); void sair(); }}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <LogOut className="w-4 h-4 text-slate-500" /> Sair
          </button>
          <button
            type="button" role="menuitem" data-testid="menu-sair-todos" onClick={() => { setAberto(false); setConfirmandoSairTodos(true); }}
            className="w-full flex items-center gap-2 px-4 py-2.5 text-sm text-slate-700 hover:bg-slate-50 transition-colors"
          >
            <MonitorOff className="w-4 h-4 text-slate-500" /> Sair de todos os aparelhos
          </button>
        </div>
      )}
      {trocandoSenha && <TrocarSenhaModal onFechar={() => setTrocandoSenha(false)} />}
      {configurandoMfa && <ModalMfa onFechar={() => setConfigurandoMfa(false)} />}
      {confirmandoSairTodos && (
        <ConfirmarExclusao
          titulo="Sair de todos os aparelhos?"
          rotulo="Sair de todos"
          rotuloOcupado="Saindo…"
          ocupado={saindoTodos}
          onCancelar={() => setConfirmandoSairTodos(false)}
          onConfirmar={async () => { setSaindoTodos(true); await sairDeTodos(); }}
        >
          <p>Sua conta será desconectada em todos os computadores e celulares, inclusive neste.</p>
          <p>Use se perdeu um aparelho ou entrou em um computador que não é seu. Depois é só entrar de novo.</p>
        </ConfirmarExclusao>
      )}
    </div>
  );
}
