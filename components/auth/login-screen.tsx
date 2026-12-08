'use client';

import React, { useState } from 'react';
import {
  Anchor, Mail, Lock, KeyRound, Eye, EyeOff, ShieldCheck, Loader2, AlertCircle, CheckCircle2,
  ClipboardCheck, History, UserCog, ArrowLeft, Timer,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { consumirMotivoSaida, MotivoSaida } from '@/lib/inatividade';

type Modo = 'entrar' | 'primeiro' | 'redefinir';

const inputCls =
  'w-full bg-slate-950/60 border border-slate-700 rounded-lg pl-10 pr-3 py-2.5 text-sm text-slate-100 placeholder-slate-500 ' +
  'focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-500/60 transition-colors disabled:opacity-60';
const labelCls = 'block text-xs font-medium text-slate-400 mb-1.5';

/** Mantém só letras/números do código e põe o hífen no meio (XXXXX-XXXXX). */
function formatarCodigo(v: string): string {
  const limpo = v.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
  return limpo.length > 5 ? `${limpo.slice(0, 5)}-${limpo.slice(5)}` : limpo;
}

function emailValido(v: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.trim());
}

// "15 minutos" a partir dos segundos que o banco devolve quando trava por tentativas erradas
function textoEspera(segundos?: number): string {
  const m = Math.max(1, Math.ceil((segundos ?? 900) / 60));
  return `${m} minuto${m > 1 ? 's' : ''}`;
}

function traduzirErro(err: { message?: string; status?: number; code?: string } | null, contexto: Modo): string {
  const msg = (err?.message ?? '').toLowerCase();
  const code = (err?.code ?? '').toLowerCase();
  if (err?.status === 429 || msg.includes('rate limit') || code.includes('rate_limit')) {
    return 'Muitas tentativas. Aguarde alguns minutos e tente de novo.';
  }
  if (msg.includes('failed to fetch') || msg.includes('network')) {
    return 'Sem conexão com o servidor. Verifique a internet e tente de novo.';
  }
  if (contexto === 'entrar') {
    if (msg.includes('invalid login') || code === 'invalid_credentials') return 'E-mail ou senha incorretos.';
    if (msg.includes('not confirmed')) return 'Este e-mail ainda não foi confirmado.';
    return 'Não foi possível entrar. Tente de novo.';
  }
  if (contexto === 'redefinir') return 'Não foi possível redefinir a senha. Tente de novo.';
  if (msg.includes('already registered') || code === 'user_already_exists') {
    return 'Este e-mail já tem conta. Use a aba "Entrar".';
  }
  if (code === 'weak_password' || msg.includes('weak') || msg.includes('password should')) {
    return 'Senha fraca ou já vazada na internet. Escolha outra, maior e menos previsível.';
  }
  if (msg.includes('database error') || msg.includes('convite')) {
    return 'Convite inválido, vencido ou já usado. Peça um novo ao Administrador.';
  }
  return 'Não foi possível criar o acesso. Confira os dados e tente de novo.';
}

/** Regras da senha nova (a Supabase só exige 6; aqui exigimos mais). */
function problemaNaSenha(s: string): string | null {
  if (s.length < 10) return 'A senha precisa ter pelo menos 10 caracteres.';
  if (!/[A-Za-z]/.test(s) || !/\d/.test(s)) return 'Use letras e números na senha.';
  return null;
}

export function LoginScreen() {
  const [modo, setModo] = useState<Modo>('entrar');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [codigo, setCodigo] = useState('');
  const [senha2, setSenha2] = useState('');
  const [verSenha, setVerSenha] = useState(false);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  // por que a pessoa caiu aqui (saída por inatividade / sessão encerrada em outro aparelho); lido uma vez
  const [motivoSaida, setMotivoSaida] = useState<MotivoSaida | null>(() => consumirMotivoSaida());

  const trocarModo = (m: Modo) => {
    setModo(m); setErro(null); setAviso(null); setMotivoSaida(null); setSenha(''); setSenha2('');
  };

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || carregando) return;
    setErro(null); setAviso(null); setMotivoSaida(null);
    if (!emailValido(email)) { setErro('Digite um e-mail válido.'); return; }
    if (!senha) { setErro('Digite a senha.'); return; }
    setCarregando(true);
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim().toLowerCase(), password: senha });
    if (error) {
      setErro(traduzirErro(error, 'entrar'));
      setCarregando(false);
      return;
    }
    await supabase.rpc('acesso_registrar_login');
    // a tela some sozinha: o portal percebe a sessão nova e abre
  };

  const primeiroAcesso = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || carregando) return;
    setErro(null); setAviso(null);
    const mail = email.trim().toLowerCase();
    if (!emailValido(mail)) { setErro('Digite o e-mail que recebeu o convite.'); return; }
    if (codigo.replace(/[^A-Z0-9]/g, '').length !== 10) { setErro('O código tem 10 caracteres (ex.: ABCDE-FGHIJ).'); return; }
    const pSenha = problemaNaSenha(senha);
    if (pSenha) { setErro(pSenha); return; }
    if (senha !== senha2) { setErro('As duas senhas não são iguais.'); return; }

    setCarregando(true);
    const { data: conv, error: eConv } = await supabase.rpc('acesso_validar_convite', { p_email: mail, p_codigo: codigo });
    if (eConv) { setErro(traduzirErro(eConv, 'primeiro')); setCarregando(false); return; }
    if (!conv?.ok) {
      setErro(conv?.bloqueado
        ? `Muitas tentativas com o código errado. Aguarde ${textoEspera(conv.espera_s)} e tente de novo, ou peça um novo código ao Administrador.`
        : 'Convite inválido, vencido ou já usado. Confira o e-mail e o código, ou peça um novo ao Administrador.');
      setCarregando(false);
      return;
    }
    const { data, error } = await supabase.auth.signUp({
      email: mail, password: senha, options: { data: { codigo_convite: codigo } },
    });
    if (error) { setErro(traduzirErro(error, 'primeiro')); setCarregando(false); return; }
    if (data.session) {
      await supabase.rpc('acesso_registrar_login');
      return; // o portal abre sozinho
    }
    setAviso('Conta criada. Agora entre com seu e-mail e senha.');
    setModo('entrar'); setSenha(''); setSenha2(''); setCodigo('');
    setCarregando(false);
  };

  const redefinir = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supabase || carregando) return;
    setErro(null); setAviso(null);
    const mail = email.trim().toLowerCase();
    if (!emailValido(mail)) { setErro('Digite o seu e-mail.'); return; }
    if (codigo.replace(/[^A-Z0-9]/g, '').length !== 10) { setErro('O código tem 10 caracteres (ex.: ABCDE-FGHIJ).'); return; }
    const pSenha = problemaNaSenha(senha);
    if (pSenha) { setErro(pSenha); return; }
    if (senha !== senha2) { setErro('As duas senhas não são iguais.'); return; }

    setCarregando(true);
    const { data, error } = await supabase.rpc('acesso_redefinir_senha', { p_email: mail, p_codigo: codigo, p_senha: senha });
    setCarregando(false);
    if (error) { setErro(traduzirErro(error, 'redefinir')); return; }
    if (!data?.ok) {
      setErro(data?.motivo === 'senha_fraca'
        ? 'A senha precisa ter 10 caracteres ou mais, com letras e números.'
        : data?.motivo === 'muitas_tentativas'
          ? `Muitas tentativas com o código errado. Aguarde ${textoEspera(data.espera_s)} e tente de novo, ou peça um novo código ao Administrador.`
          : 'Código inválido, vencido ou já usado. Peça um novo ao Administrador.');
      return;
    }
    setAviso('Senha alterada. Entre com a senha nova.');
    setModo('entrar'); setSenha(''); setSenha2(''); setCodigo('');
  };

  const campoSenha = (id: string, valor: string, set: (v: string) => void, auto: string, rotulo: string) => (
    <div>
      <label htmlFor={id} className={labelCls}>{rotulo}</label>
      <div className="relative">
        <Lock className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
        <input
          id={id} type={verSenha ? 'text' : 'password'} value={valor} onChange={(e) => set(e.target.value)}
          autoComplete={auto} disabled={carregando} className={`${inputCls} pr-10`} placeholder="••••••••••"
        />
        <button
          type="button" onClick={() => setVerSenha((v) => !v)} tabIndex={-1}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 rounded text-slate-500 hover:text-slate-300"
          aria-label={verSenha ? 'Esconder a senha' : 'Mostrar a senha'}
        >
          {verSenha ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>
    </div>
  );

  return (
    <div className="keep-dark min-h-screen bg-[#0c1222] text-slate-200 flex">
      {/* Painel da marca (telas grandes) */}
      <aside className="hidden lg:flex lg:w-[44%] xl:w-[48%] flex-col justify-between p-12 bg-gradient-to-br from-[#0a1020] via-[#0c1630] to-[#13224d] border-r border-slate-800/80">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center shadow-md shadow-blue-900/40 border border-blue-400/30">
            <Anchor className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="font-bold text-white text-lg tracking-tight leading-tight">Gestor QSMS</p>
            <p className="text-xs text-slate-400">Tiger Rentank — Offshore</p>
          </div>
        </div>

        <div className="max-w-md">
          <p className="text-[11px] font-semibold uppercase tracking-widest text-blue-300/80 mb-3">
            ISO 9001 · ISO 14001 · ISO 45001
          </p>
          <h1 className="text-3xl xl:text-4xl font-bold text-white tracking-tight leading-tight text-balance">
            Sistema de Gestão Integrado
          </h1>
          <p className="mt-4 text-slate-400 leading-relaxed">
            Qualidade, segurança e meio ambiente num só lugar — com acesso individual, por perfil e por módulo.
          </p>
          <ul className="mt-8 space-y-4 text-sm">
            <li className="flex items-start gap-3">
              <UserCog className="w-4 h-4 mt-0.5 shrink-0 text-blue-400" />
              <span className="text-slate-300">Cada pessoa entra com o próprio e-mail e senha. Não existe senha compartilhada.</span>
            </li>
            <li className="flex items-start gap-3">
              <ClipboardCheck className="w-4 h-4 mt-0.5 shrink-0 text-blue-400" />
              <span className="text-slate-300">Perfis de Administrador, Editor e Visualizador, com módulos liberados ou travados por pessoa.</span>
            </li>
            <li className="flex items-start gap-3">
              <History className="w-4 h-4 mt-0.5 shrink-0 text-blue-400" />
              <span className="text-slate-300">Entradas e mudanças de acesso ficam registradas.</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-slate-500">Acesso restrito a colaboradores autorizados.</p>
      </aside>

      {/* Formulário */}
      <main className="flex-1 flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="lg:hidden flex items-center gap-3 mb-8">
            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center border border-blue-400/30">
              <Anchor className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-bold text-white tracking-tight leading-tight">Gestor QSMS</p>
              <p className="text-xs text-slate-400">Tiger Rentank — Offshore</p>
            </div>
          </div>

          <div className="flex items-center gap-2 mb-1">
            <ShieldCheck className="w-5 h-5 text-blue-400" />
            <h2 className="text-xl font-bold text-white tracking-tight">
              {modo === 'entrar' ? 'Entrar no portal' : modo === 'primeiro' ? 'Primeiro acesso' : 'Redefinir a senha'}
            </h2>
          </div>
          <p className="text-sm text-slate-400 mb-6">
            {modo === 'entrar'
              ? 'Use o e-mail e a senha da sua conta.'
              : modo === 'primeiro'
                ? 'Use o e-mail e o código que o Administrador enviou e crie a sua senha.'
                : 'Use o código de redefinição que o Administrador gerou e crie uma senha nova.'}
          </p>

          {modo !== 'redefinir' ? (
            <div className="grid grid-cols-2 gap-1 p-1 rounded-lg bg-slate-900/80 border border-slate-800 mb-6" role="tablist" aria-label="Tipo de acesso">
              {(['entrar', 'primeiro'] as const).map((m) => (
                <button
                  key={m} type="button" role="tab" aria-selected={modo === m} onClick={() => trocarModo(m)}
                  className={`py-2 text-sm font-medium rounded-md transition-colors ${
                    modo === m ? 'bg-blue-600 text-white shadow' : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {m === 'entrar' ? 'Entrar' : 'Primeiro acesso'}
                </button>
              ))}
            </div>
          ) : (
            <button
              type="button" onClick={() => trocarModo('entrar')}
              className="mb-6 inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-slate-200"
            >
              <ArrowLeft className="w-4 h-4" /> Voltar para Entrar
            </button>
          )}

          <form
            onSubmit={modo === 'entrar' ? entrar : modo === 'primeiro' ? primeiroAcesso : redefinir}
            className="space-y-4" noValidate
          >
            <div>
              <label htmlFor="acesso-email" className={labelCls}>E-mail</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                <input
                  id="acesso-email" type="email" inputMode="email" value={email} onChange={(e) => setEmail(e.target.value)}
                  autoComplete="username" autoCapitalize="none" spellCheck={false} disabled={carregando}
                  className={inputCls} placeholder="voce@empresa.com.br"
                />
              </div>
            </div>

            {modo !== 'entrar' && (
              <div>
                <label htmlFor="acesso-codigo" className={labelCls}>
                  {modo === 'primeiro' ? 'Código do convite' : 'Código de redefinição'}
                </label>
                <div className="relative">
                  <KeyRound className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" aria-hidden="true" />
                  <input
                    id="acesso-codigo" value={codigo} onChange={(e) => setCodigo(formatarCodigo(e.target.value))}
                    autoComplete="off" autoCapitalize="characters" spellCheck={false} disabled={carregando}
                    className={`${inputCls} font-mono tracking-widest`} placeholder="ABCDE-FGHIJ"
                  />
                </div>
              </div>
            )}

            {campoSenha(
              'acesso-senha', senha, setSenha,
              modo === 'entrar' ? 'current-password' : 'new-password',
              modo === 'entrar' ? 'Senha' : modo === 'primeiro' ? 'Crie uma senha' : 'Senha nova',
            )}
            {modo !== 'entrar' && (
              <>
                {campoSenha('acesso-senha2', senha2, setSenha2, 'new-password', 'Repita a senha')}
                <p className="text-xs text-slate-500 -mt-1">Mínimo de 10 caracteres, com letras e números.</p>
              </>
            )}

            {motivoSaida && (
              <div role="status" data-testid="motivo-saida" className="flex items-start gap-2 rounded-lg border border-amber-500/30 bg-amber-950/40 px-3 py-2.5 text-sm text-amber-200">
                <Timer className="w-4 h-4 mt-0.5 shrink-0 text-amber-400" />
                <span>
                  {motivoSaida === 'inatividade'
                    ? 'Você foi desconectado por inatividade. Entre de novo para continuar.'
                    : 'Sua sessão foi encerrada (por exemplo, você saiu em outra tela ou em outro aparelho). Entre de novo para continuar.'}
                </span>
              </div>
            )}
            {erro && (
              <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-500/30 bg-red-950/40 px-3 py-2.5 text-sm text-red-200">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-400" />
                <span>{erro}</span>
              </div>
            )}
            {aviso && (
              <div role="status" className="flex items-start gap-2 rounded-lg border border-emerald-500/30 bg-emerald-950/40 px-3 py-2.5 text-sm text-emerald-200">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-400" />
                <span>{aviso}</span>
              </div>
            )}

            <button
              type="submit" disabled={carregando}
              className="w-full flex items-center justify-center gap-2 rounded-lg bg-blue-600 hover:bg-blue-500 disabled:opacity-60 disabled:cursor-not-allowed text-white font-semibold py-2.5 text-sm transition-colors"
            >
              {carregando && <Loader2 className="w-4 h-4 animate-spin" />}
              {modo === 'entrar' ? 'Entrar' : modo === 'primeiro' ? 'Criar meu acesso' : 'Salvar senha nova'}
            </button>
          </form>

          {modo === 'entrar' && (
            <div className="mt-6 space-y-1.5 text-xs text-slate-500 leading-relaxed">
              <p>
                Esqueceu a senha? Peça ao Administrador um código de redefinição e{' '}
                <button type="button" onClick={() => trocarModo('redefinir')} className="text-blue-400 hover:text-blue-300 underline underline-offset-2">
                  use o código aqui
                </button>.
              </p>
            </div>
          )}
          {modo === 'primeiro' && (
            <p className="mt-6 text-xs text-slate-500 leading-relaxed">
              Sem convite não é possível criar conta. Peça ao Administrador do portal.
            </p>
          )}
        </div>
      </main>
    </div>
  );
}
