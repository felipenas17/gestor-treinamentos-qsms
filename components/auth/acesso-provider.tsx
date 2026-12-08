'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { Anchor, Loader2, LogOut, ShieldOff, UserX, WifiOff, RefreshCw } from 'lucide-react';
import { supabase, definirAcessoAtual } from '@/lib/supabase';
import {
  nivelNaAba, nivelNoModulo, type Acesso, type Nivel,
} from '@/lib/acesso';
import { LoginScreen } from './login-screen';
import { DesafioMfa } from './mfa';
import { esquecerLinksTemporarios } from '@/lib/arquivos';
import { VigiaDeSessao } from './vigia-sessao';
import { marcarMotivoSaida } from '@/lib/inatividade';

interface AcessoCtx {
  acesso: Acesso;
  /** nível da pessoa numa aba do menu */
  nivelAba: (aba: string) => Nivel;
  nivelModulo: (modulo: string) => Nivel;
  podeVerAba: (aba: string) => boolean;
  podeEditarAba: (aba: string) => boolean;
  sair: () => Promise<void>;
  /** encerra a sessão em TODOS os aparelhos (inclusive este) */
  sairDeTodos: () => Promise<void>;
  /** busca de novo as permissões (o Administrador pode ter mudado algo) */
  recarregar: () => Promise<void>;
}

const Ctx = createContext<AcessoCtx | null>(null);

export function useAcesso(): AcessoCtx {
  const v = useContext(Ctx);
  if (!v) throw new Error('useAcesso precisa estar dentro de <AcessoGate>');
  return v;
}

type Resultado =
  | { tipo: 'ok'; acesso: Acesso }
  | { tipo: 'sem-cadastro' }
  | { tipo: 'mfa' }
  | { tipo: 'desativado'; acesso: Acesso }
  | { tipo: 'erro' };

async function buscarAcesso(): Promise<Resultado> {
  if (!supabase) return { tipo: 'erro' };
  const { data, error } = await supabase.rpc('acesso_meu');
  if (error || !data || typeof data !== 'object') return { tipo: 'erro' };
  const d = data as Record<string, unknown>;
  if (!d.logado) return { tipo: 'erro' };
  if (!d.cadastrado) return { tipo: 'sem-cadastro' };
  // quem ativou a 2ª etapa e ainda não digitou o código desta sessão
  if (d.mfa_ok === false) return { tipo: 'mfa' };
  const acesso: Acesso = {
    user_id: String(d.user_id),
    email: String(d.email ?? ''),
    nome: (d.nome as string | null) ?? null,
    perfil: d.perfil as Acesso['perfil'],
    ativo: Boolean(d.ativo),
    modulos: (d.modulos as Acesso['modulos']) ?? {},
  };
  return acesso.ativo ? { tipo: 'ok', acesso } : { tipo: 'desativado', acesso };
}

function TelaCentral({ icone, titulo, children }: { icone: React.ReactNode; titulo: string; children?: React.ReactNode }) {
  return (
    <div className="keep-dark min-h-screen bg-[#0c1222] text-slate-200 flex items-center justify-center px-5">
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto mb-5 w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center border border-blue-400/30">
          {icone}
        </div>
        <h1 className="text-lg font-bold text-white tracking-tight">{titulo}</h1>
        <div className="mt-2 text-sm text-slate-400 leading-relaxed">{children}</div>
      </div>
    </div>
  );
}

function BotaoSair({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button" onClick={onClick}
      className="mt-6 inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition-colors"
    >
      <LogOut className="w-4 h-4" /> Sair
    </button>
  );
}

/**
 * Porteiro do portal: só deixa passar quem entrou (e-mail + senha) e tem acesso ativo.
 * As rotas públicas por link (prova do colaborador e votação da CIPA) ficam fora daqui.
 * A regra de verdade está no banco; isto só decide o que mostrar.
 */
export function AcessoGate({ children }: { children: React.ReactNode }) {
  // undefined = ainda não sabemos | null = sem sessão | string = id de quem entrou
  const [sessaoId, setSessaoId] = useState<string | null | undefined>(supabase ? undefined : null);
  const [dados, setDados] = useState<{ uid: string; r: Resultado } | null>(null);
  const [tentativa, setTentativa] = useState(0);
  const ultimaBusca = useRef(0);
  const saidaPropria = useRef(false); // fui eu (este aparelho) que pedi para sair?
  const tinhaSessao = useRef(false);

  useEffect(() => {
    if (!supabase) return;
    const { data } = supabase.auth.onAuthStateChange((evento, sessao) => {
      if (evento === 'TOKEN_REFRESHED') return;
      // a sessão caiu sem eu pedir (saiu em outra aba/aparelho, ou o servidor a encerrou): a tela de login explica
      if (evento === 'SIGNED_OUT' && tinhaSessao.current && !saidaPropria.current) marcarMotivoSaida('encerrada');
      if (evento === 'SIGNED_OUT') saidaPropria.current = false;
      tinhaSessao.current = Boolean(sessao);
      setSessaoId(sessao?.user?.id ?? null);
    });
    return () => data.subscription.unsubscribe();
  }, []);

  // carrega as permissões de quem entrou
  useEffect(() => {
    if (!sessaoId) return;
    let cancelado = false;
    ultimaBusca.current = Date.now();
    buscarAcesso().then((r) => { if (!cancelado) setDados({ uid: sessaoId, r }); });
    return () => { cancelado = true; };
  }, [sessaoId, tentativa]);

  // ao voltar para a aba, confere se o Administrador mudou algo (no máx. 1 vez por minuto)
  useEffect(() => {
    if (!sessaoId) return;
    const aoVoltar = () => {
      if (document.visibilityState !== 'visible') return;
      if (Date.now() - ultimaBusca.current < 60_000) return;
      ultimaBusca.current = Date.now();
      buscarAcesso().then((r) => { if (r.tipo !== 'erro') setDados({ uid: sessaoId, r }); });
    };
    document.addEventListener('visibilitychange', aoVoltar);
    return () => document.removeEventListener('visibilitychange', aoVoltar);
  }, [sessaoId]);

  const sair = useCallback(async () => {
    if (!supabase) return;
    esquecerLinksTemporarios();
    saidaPropria.current = true;
    // só este aparelho: o padrão do supabase-js ('global') derrubaria também os outros
    await supabase.auth.signOut({ scope: 'local' });
    setDados(null);
  }, []);

  const sairDeTodos = useCallback(async () => {
    if (!supabase) return;
    esquecerLinksTemporarios();
    saidaPropria.current = true;
    await supabase.auth.signOut({ scope: 'global' });
    setDados(null);
  }, []);

  const recarregar = useCallback(async () => {
    if (!sessaoId) return;
    const r = await buscarAcesso();
    if (r.tipo !== 'erro') setDados({ uid: sessaoId, r });
  }, [sessaoId]);

  const resultado: Resultado | null = dados && dados.uid === sessaoId ? dados.r : null;
  const acessoOk = resultado?.tipo === 'ok' ? resultado.acesso : null;

  const valor = useMemo<AcessoCtx | null>(() => {
    // a guarda de edição do cliente do banco precisa saber o acesso ANTES de as telas renderizarem
    definirAcessoAtual(acessoOk);
    if (!acessoOk) return null;
    return {
      acesso: acessoOk,
      nivelAba: (aba) => nivelNaAba(acessoOk, aba),
      nivelModulo: (m) => nivelNoModulo(acessoOk, m),
      podeVerAba: (aba) => nivelNaAba(acessoOk, aba) !== 'nenhum',
      podeEditarAba: (aba) => nivelNaAba(acessoOk, aba) === 'editar',
      sair,
      sairDeTodos,
      recarregar,
    };
  }, [acessoOk, sair, sairDeTodos, recarregar]);

  // sem Supabase configurado (desenvolvimento com dados de exemplo): sem porteiro
  if (!supabase) {
    const dev: Acesso = { user_id: 'local', email: 'local@dev', nome: 'Desenvolvimento', perfil: 'admin', ativo: true, modulos: {} };
    const vDev: AcessoCtx = {
      acesso: dev, nivelAba: () => 'editar', nivelModulo: () => 'editar',
      podeVerAba: () => true, podeEditarAba: () => true, sair: async () => {}, sairDeTodos: async () => {}, recarregar: async () => {},
    };
    return <Ctx.Provider value={vDev}>{children}</Ctx.Provider>;
  }

  if (sessaoId === undefined || (sessaoId && !resultado)) {
    return (
      <TelaCentral icone={<Anchor className="w-5 h-5 text-white" />} titulo="Gestor QSMS">
        <Loader2 className="w-5 h-5 animate-spin mx-auto text-blue-400" aria-label="Carregando" />
      </TelaCentral>
    );
  }
  if (sessaoId === null) return <LoginScreen />;

  if (resultado?.tipo === 'erro') {
    return (
      <TelaCentral icone={<WifiOff className="w-5 h-5 text-white" />} titulo="Não deu para conferir seu acesso">
        <p>Verifique a internet e tente de novo.</p>
        <div className="flex items-center justify-center gap-3">
          <button
            type="button" onClick={() => { setDados(null); setTentativa((t) => t + 1); }}
            className="mt-6 inline-flex items-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 px-4 py-2 text-sm font-semibold text-white transition-colors"
          >
            <RefreshCw className="w-4 h-4" /> Tentar de novo
          </button>
          <BotaoSair onClick={() => void sair()} />
        </div>
      </TelaCentral>
    );
  }
  if (resultado?.tipo === 'mfa') {
    return (
      <DesafioMfa
        onVerificado={() => { setDados(null); setTentativa((t) => t + 1); }}
        onSair={() => void sair()}
      />
    );
  }
  if (resultado?.tipo === 'sem-cadastro') {
    return (
      <TelaCentral icone={<ShieldOff className="w-5 h-5 text-white" />} titulo="Sua conta ainda não tem acesso">
        <p>Esta conta existe, mas não foi liberada no portal. Fale com o Administrador.</p>
        <BotaoSair onClick={() => void sair()} />
      </TelaCentral>
    );
  }
  if (resultado?.tipo === 'desativado') {
    return (
      <TelaCentral icone={<UserX className="w-5 h-5 text-white" />} titulo="Acesso desativado">
        <p>O seu acesso ao portal foi desativado. Fale com o Administrador.</p>
        <BotaoSair onClick={() => void sair()} />
      </TelaCentral>
    );
  }

  return (
    <Ctx.Provider value={valor!}>
      {children}
      <VigiaDeSessao onSair={sair} />
    </Ctx.Provider>
  );
}
