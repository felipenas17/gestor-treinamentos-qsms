'use client';

// Verificação em 2 etapas (código de 6 números de um aplicativo no celular).
// Quem ativa passa a precisar do código a cada entrada nova; o banco só libera os dados
// para a sessão que confirmou o código (ver supabase/migrations/20261207_acesso_mfa.sql).
// Este arquivo NÃO importa o acesso-provider (ele é quem importa este).
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Anchor, Copy, Loader2, LogOut, ShieldAlert, ShieldCheck, X } from 'lucide-react';
import { supabase } from '@/lib/supabase';

const EVENTO = 'portal-mfa-mudou';

function avisarMfaMudou() {
  try { window.dispatchEvent(new Event(EVENTO)); } catch { /* sem janela: nada a avisar */ }
}

/** Diz se a pessoa logada já ativou a 2ª etapa (null = ainda não sabemos). */
export function useMfaAtiva() {
  const [ativa, setAtiva] = useState<boolean | null>(null);
  const atualizar = useCallback(async () => {
    if (!supabase) return;
    const { data, error } = await supabase.auth.mfa.listFactors();
    if (error) { setAtiva(null); return; }
    setAtiva((data?.totp?.length ?? 0) > 0);
  }, []);
  useEffect(() => {
    const t = setTimeout(() => { void atualizar(); }, 0);
    window.addEventListener(EVENTO, atualizar);
    return () => { clearTimeout(t); window.removeEventListener(EVENTO, atualizar); };
  }, [atualizar]);
  return { ativa, atualizar };
}

function soNumeros(v: string) { return v.replace(/\D/g, '').slice(0, 6); }

type ErroAuth = { code?: string; message: string } | null;
const ehErroDeIp = (e: ErroAuth) => !!e && /ip_address_mismatch|IP addresses mismatch/i.test(`${e.code ?? ''} ${e.message}`);

/**
 * Confere o código. O Supabase recusa quando o "desafio" e a "confirmação" saem de endereços IP diferentes
 * (acontece em redes que alternam entre IPv4 e IPv6 ou têm vários endereços de saída). Nesse caso o código
 * ainda não foi consumido: tentamos de novo com um desafio novo.
 */
async function verificarCodigo(factorId: string, code: string): Promise<{ error: ErroAuth }> {
  if (!supabase) return { error: { message: 'sem conexão' } };
  let r = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  for (let i = 0; i < 5 && ehErroDeIp(r.error); i++) {
    r = await supabase.auth.mfa.challengeAndVerify({ factorId, code });
  }
  return { error: r.error };
}

const textoDoErro = (e: ErroAuth) =>
  ehErroDeIp(e) ? 'Não foi possível confirmar agora (a rede mudou no meio do caminho). Tente de novo.'
  : /rate|many|limit/i.test(e?.message ?? '') ? 'Muitas tentativas. Aguarde um minuto e tente de novo.'
  : 'Código incorreto ou vencido. Digite o código que está aparecendo agora no aplicativo.';

/** Tela cheia: a senha estava certa, falta o código do aplicativo. */
export function DesafioMfa({ onVerificado, onSair }: { onVerificado: () => void; onSair: () => void }) {
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [verificando, setVerificando] = useState(false);
  const campo = useRef<HTMLInputElement>(null);

  useEffect(() => { campo.current?.focus(); }, []);

  const enviar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || verificando) return;
    if (codigo.length !== 6) { setErro('Digite os 6 números que aparecem no aplicativo.'); return; }
    setErro(null); setVerificando(true);
    const { data: fat, error: eFat } = await supabase.auth.mfa.listFactors();
    const fator = fat?.totp?.[0];
    if (eFat || !fator) { setErro('Não foi possível conferir agora. Tente de novo.'); setVerificando(false); return; }
    const { error } = await verificarCodigo(fator.id, codigo);
    if (error) {
      setErro(textoDoErro(error));
      setCodigo(''); setVerificando(false); campo.current?.focus();
      return;
    }
    await supabase.rpc('acesso_registrar_login');
    setVerificando(false);
    onVerificado();
  };

  return (
    <div data-testid="mfa-desafio" className="keep-dark min-h-screen bg-[#0c1222] text-slate-200 flex items-center justify-center px-5">
      <div className="w-full max-w-sm text-center">
        <div className="mx-auto mb-5 w-12 h-12 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center border border-blue-400/30">
          <Anchor className="w-5 h-5 text-white" />
        </div>
        <h1 className="text-lg font-bold text-white tracking-tight">Verificação em 2 etapas</h1>
        <p className="mt-2 text-sm text-slate-400 leading-relaxed">
          Abra o aplicativo autenticador no celular e digite o código de 6 números do Gestor QSMS.
        </p>
        <form onSubmit={enviar} className="mt-6 space-y-4" noValidate>
          <input
            ref={campo} data-testid="mfa-codigo" value={codigo} onChange={(e) => setCodigo(soNumeros(e.target.value))}
            inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000"
            aria-label="Código de 6 números"
            className="w-full rounded-lg border border-slate-700 bg-slate-900/70 px-3 py-3 text-center text-2xl tracking-[0.5em] font-mono text-white placeholder:text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-500"
          />
          {erro && <p role="alert" className="text-sm text-red-400">{erro}</p>}
          <button
            type="submit" data-testid="mfa-enviar" disabled={verificando}
            className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white transition-colors"
          >
            {verificando && <Loader2 className="w-4 h-4 animate-spin" />} Confirmar
          </button>
        </form>
        <p className="mt-5 text-xs text-slate-500 leading-relaxed">
          Perdeu o celular? Peça ao Administrador para remover a verificação da sua conta.
        </p>
        <button
          type="button" data-testid="mfa-sair" onClick={onSair}
          className="mt-4 inline-flex items-center gap-2 rounded-lg border border-slate-700 bg-slate-900/70 hover:bg-slate-800 px-4 py-2 text-sm font-medium text-slate-200 transition-colors"
        >
          <LogOut className="w-4 h-4" /> Sair
        </button>
      </div>
    </div>
  );
}

type Fase =
  | { t: 'carregando' }
  | { t: 'inativa' }
  | { t: 'configurando'; factorId: string; qr: string; segredo: string }
  | { t: 'ativa'; factorId: string }
  | { t: 'feito'; ligou: boolean };

function agrupar(segredo: string) { return segredo.replace(/(.{4})/g, '$1 ').trim(); }

/** Janela para ativar ou desativar a 2ª etapa da própria conta. */
export function ModalMfa({ onFechar }: { onFechar: () => void }) {
  const [fase, setFase] = useState<Fase>({ t: 'carregando' });
  const [codigo, setCodigo] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [confirmaDesativar, setConfirmaDesativar] = useState(false);
  const [copiado, setCopiado] = useState(false);
  // fator criado mas ainda não confirmado: se a pessoa fechar, ele é descartado
  const pendente = useRef<string | null>(null);

  const fechar = useCallback(() => {
    const id = pendente.current;
    pendente.current = null;
    if (id && supabase) void supabase.auth.mfa.unenroll({ factorId: id });
    onFechar();
  }, [onFechar]);

  useEffect(() => {
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') fechar(); };
    window.addEventListener('keydown', esc);
    return () => window.removeEventListener('keydown', esc);
  }, [fechar]);

  useEffect(() => {
    let cancelado = false;
    (async () => {
      if (!supabase) return;
      const { data, error } = await supabase.auth.mfa.listFactors();
      if (cancelado) return;
      if (error) { setErro('Não foi possível conferir agora. Feche e tente de novo.'); setFase({ t: 'inativa' }); return; }
      const ativo = data?.totp?.[0];
      setFase(ativo ? { t: 'ativa', factorId: ativo.id } : { t: 'inativa' });
    })();
    return () => { cancelado = true; };
  }, []);

  const comecar = async () => {
    if (!supabase || ocupado) return;
    setErro(null); setOcupado(true);
    // sobras de uma tentativa anterior abandonada atrapalhariam o novo cadastro
    const { data: lista } = await supabase.auth.mfa.listFactors();
    for (const f of lista?.all ?? []) {
      if (f.status === 'unverified') await supabase.auth.mfa.unenroll({ factorId: f.id });
    }
    const { data, error } = await supabase.auth.mfa.enroll({ factorType: 'totp', friendlyName: 'Gestor QSMS', issuer: 'Gestor QSMS' });
    setOcupado(false);
    if (error || !data) { setErro('Não foi possível iniciar agora. Tente de novo em instantes.'); return; }
    pendente.current = data.id;
    setCodigo('');
    setFase({ t: 'configurando', factorId: data.id, qr: data.totp.qr_code, segredo: data.totp.secret });
  };

  const confirmar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || ocupado || fase.t !== 'configurando') return;
    if (codigo.length !== 6) { setErro('Digite os 6 números que aparecem no aplicativo.'); return; }
    setErro(null); setOcupado(true);
    const { error } = await verificarCodigo(fase.factorId, codigo);
    if (error) {
      setOcupado(false); setCodigo('');
      setErro(textoDoErro(error));
      return;
    }
    pendente.current = null;
    await supabase.rpc('acesso_registrar_mfa', { p_acao: 'mfa_ativado' });
    setOcupado(false);
    avisarMfaMudou();
    setFase({ t: 'feito', ligou: true });
  };

  const desativar = async () => {
    if (!supabase || ocupado || fase.t !== 'ativa') return;
    setErro(null); setOcupado(true);
    const { error } = await supabase.auth.mfa.unenroll({ factorId: fase.factorId });
    if (error) {
      setOcupado(false); setConfirmaDesativar(false);
      setErro('Não foi possível desativar agora. Saia, entre de novo com o código e tente outra vez.');
      return;
    }
    await supabase.rpc('acesso_registrar_mfa', { p_acao: 'mfa_desativado' });
    setOcupado(false); setConfirmaDesativar(false);
    avisarMfaMudou();
    setFase({ t: 'feito', ligou: false });
  };

  const copiar = async (texto: string) => {
    try { await navigator.clipboard.writeText(texto); setCopiado(true); setTimeout(() => setCopiado(false), 2000); } catch { /* o texto fica visível para copiar à mão */ }
  };

  const campo = 'w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-center text-xl tracking-[0.4em] font-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500';
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) fechar(); }}>
      <div role="dialog" aria-modal="true" aria-label="Verificação em 2 etapas" data-testid="mfa-modal" className="w-full max-w-sm max-h-[92vh] overflow-y-auto rounded-2xl bg-white shadow-2xl border border-slate-200">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">Verificação em 2 etapas</h2>
          <button type="button" onClick={fechar} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Fechar"><X className="w-4 h-4" /></button>
        </div>

        {fase.t === 'carregando' && (
          <div className="px-5 py-10 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-blue-600" aria-label="Carregando" /></div>
        )}

        {fase.t === 'inativa' && (
          <div className="px-5 py-5 space-y-4 text-sm text-slate-700">
            <p className="inline-flex items-center gap-2 rounded-full bg-amber-50 border border-amber-200 px-3 py-1 text-xs font-medium text-amber-800">
              <ShieldAlert className="w-3.5 h-3.5" /> Desativada
            </p>
            <p>Além da senha, a entrada passa a pedir um código de 6 números que muda a cada 30 segundos, gerado por um aplicativo no seu celular. Mesmo que a senha vaze, ninguém entra sem o seu celular.</p>
            <p className="text-xs text-slate-500">Você vai precisar de um aplicativo autenticador (Google Authenticator, Microsoft Authenticator ou similar).</p>
            {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
            <button type="button" data-testid="mfa-ativar" onClick={() => void comecar()} disabled={ocupado}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white">
              {ocupado && <Loader2 className="w-4 h-4 animate-spin" />} Ativar verificação em 2 etapas
            </button>
          </div>
        )}

        {fase.t === 'configurando' && (
          <form onSubmit={confirmar} className="px-5 py-5 space-y-4 text-sm text-slate-700" noValidate>
            <ol className="list-decimal pl-5 space-y-1 text-xs text-slate-600">
              <li>No aplicativo autenticador, escolha <strong>adicionar conta</strong> e leia o QR code abaixo.</li>
              <li>Digite aqui o código de 6 números que o aplicativo mostrar.</li>
            </ol>
            <div className="flex justify-center">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={fase.qr} alt="QR code para o aplicativo autenticador" data-testid="mfa-qr" className="w-44 h-44 rounded-lg border border-slate-200 bg-white p-1" />
            </div>
            <div>
              <p className="text-xs text-slate-500 mb-1">Sem câmera? Digite esta chave no aplicativo:</p>
              <div className="flex items-center gap-2">
                <code data-testid="mfa-segredo" className="flex-1 rounded-lg bg-slate-100 px-3 py-2 text-xs font-mono text-slate-800 break-all select-all">{agrupar(fase.segredo)}</code>
                <button type="button" onClick={() => void copiar(fase.segredo)} className="p-2 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50" aria-label="Copiar chave">
                  <Copy className="w-4 h-4" />
                </button>
              </div>
              {copiado && <p className="mt-1 text-xs text-emerald-600">Chave copiada.</p>}
            </div>
            <div>
              <label htmlFor="mfa-confirma" className="block text-xs font-medium text-slate-600 mb-1.5">Código de 6 números</label>
              <input id="mfa-confirma" data-testid="mfa-confirma" value={codigo} onChange={(e) => setCodigo(soNumeros(e.target.value))}
                inputMode="numeric" autoComplete="one-time-code" maxLength={6} placeholder="000000" className={campo} />
            </div>
            {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
            <button type="submit" data-testid="mfa-confirmar" disabled={ocupado}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-white">
              {ocupado && <Loader2 className="w-4 h-4 animate-spin" />} Confirmar e ativar
            </button>
          </form>
        )}

        {fase.t === 'ativa' && (
          <div className="px-5 py-5 space-y-4 text-sm text-slate-700">
            <p className="inline-flex items-center gap-2 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-medium text-emerald-800">
              <ShieldCheck className="w-3.5 h-3.5" /> Ativada
            </p>
            <p>A entrada nesta conta pede o código do aplicativo. Se trocar de celular, desative aqui e ative de novo no aparelho novo.</p>
            {erro && <p role="alert" className="text-sm text-red-600">{erro}</p>}
            {!confirmaDesativar ? (
              <button type="button" data-testid="mfa-desativar" onClick={() => setConfirmaDesativar(true)}
                className="w-full rounded-lg border border-red-200 bg-white hover:bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700">
                Desativar verificação em 2 etapas
              </button>
            ) : (
              <div className="rounded-lg border border-red-200 bg-red-50 p-3 space-y-3">
                <p className="text-xs text-red-800">Sem a 2ª etapa, só a senha protege esta conta. Desativar mesmo?</p>
                <div className="flex gap-2">
                  <button type="button" data-testid="mfa-desativar-sim" onClick={() => void desativar()} disabled={ocupado}
                    className="flex-1 flex items-center justify-center gap-2 rounded-lg bg-red-600 hover:bg-red-700 disabled:opacity-60 px-3 py-2 text-sm font-semibold text-white">
                    {ocupado && <Loader2 className="w-4 h-4 animate-spin" />} Sim, desativar
                  </button>
                  <button type="button" onClick={() => setConfirmaDesativar(false)} disabled={ocupado}
                    className="flex-1 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700">
                    Manter ativa
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {fase.t === 'feito' && (
          <div className="px-5 py-6 text-sm text-slate-700">
            <p data-testid="mfa-feito">{fase.ligou
              ? 'Verificação em 2 etapas ativada. Da próxima vez que entrar, o código do aplicativo será pedido.'
              : 'Verificação em 2 etapas desativada.'}</p>
            <button type="button" onClick={fechar} className="mt-5 rounded-lg bg-blue-600 hover:bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Fechar</button>
          </div>
        )}
      </div>
    </div>
  );
}

/** Faixa para o Administrador que ainda não ativou a 2ª etapa (pode dispensar até fechar a aba). */
export function AvisoMfa({ ehAdmin }: { ehAdmin: boolean }) {
  const { ativa } = useMfaAtiva();
  // só renderiza depois do porteiro (no navegador), então ler o storage aqui não gera diferença com o servidor
  const [dispensado, setDispensado] = useState(() => {
    try { return sessionStorage.getItem('mfa-aviso-dispensado') === '1'; } catch { return false; }
  });
  const [abrir, setAbrir] = useState(false);

  if (!ehAdmin || ativa !== false) return null;
  return (
    <>
      {!dispensado && (
        <div role="note" data-testid="mfa-aviso" className="flex items-center gap-2 px-4 md:px-6 py-2 bg-blue-50 border-b border-blue-200 text-xs text-blue-900">
          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
          <span className="flex-1 min-w-0"><strong>Proteja a conta de Administrador.</strong> Ative a verificação em 2 etapas: mesmo com a senha vazada, ninguém entra sem o seu celular.</span>
          <button type="button" data-testid="mfa-aviso-ativar" onClick={() => setAbrir(true)} className="shrink-0 rounded-md bg-blue-600 hover:bg-blue-700 px-2.5 py-1 text-xs font-semibold text-white">Ativar agora</button>
          <button
            type="button" aria-label="Dispensar aviso"
            onClick={() => { setDispensado(true); try { sessionStorage.setItem('mfa-aviso-dispensado', '1'); } catch { /* sem storage: some só desta vez */ } }}
            className="shrink-0 p-1 rounded text-blue-700 hover:bg-blue-100"
          ><X className="w-3.5 h-3.5" /></button>
        </div>
      )}
      {abrir && <ModalMfa onFechar={() => setAbrir(false)} />}
    </>
  );
}
