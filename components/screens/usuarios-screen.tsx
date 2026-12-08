'use client';

import React, { useMemo, useState } from 'react';
import {
  Check, ChevronDown, ChevronRight, ClipboardList, Copy, History, KeyRound, Loader2, Mail, MessageCircle, Pencil,
  Power, RefreshCw, Send, ShieldAlert, ShieldCheck, Trash2, UserPlus, Users, X,
} from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { useAcesso } from '@/components/auth/acesso-provider';
import { avisarAvisosMudaram } from '@/components/auth/avisos-seguranca';
import HistoricoAlteracoes from '@/components/screens/historico-alteracoes';
import {
  MODULOS, NIVEIS, PERFIS, iniciais, nivelDoPerfil, nomeCurto,
  type Nivel, type Perfil,
} from '@/lib/acesso';

// ─── tipos ──────────────────────────────────────────────────────────────────
interface Pessoa {
  user_id: string; email: string; nome: string | null; perfil: Perfil; ativo: boolean;
  criado_em: string; ultimo_acesso: string | null;
}
interface Ajuste { user_id: string; modulo: string; nivel: Nivel }
interface Convite {
  id: string; email: string; nome: string | null; perfil: Perfil; modulos: Record<string, Nivel>;
  expira_em: string; usado_em: string | null; revogado_em: string | null; criado_em: string;
}
interface Evento {
  id: number; quando: string; user_id: string | null; email: string | null; acao: string;
  alvo_id: string | null; alvo_email: string | null; detalhe: Record<string, unknown> | null;
  novo?: boolean; // só nos avisos de segurança: aconteceu depois do último "marcar como visto"
}
interface CodigoGerado { titulo: string; email: string; codigo: string; expira_em: string; mensagem: string }

type Aba = 'pessoas' | 'convites' | 'registro' | 'alteracoes';
type Toast = (msg: string, type?: 'success' | 'error') => void;

const NIVEIS_ORDEM: Nivel[] = ['nenhum', 'ver', 'editar'];

const INPUT = 'w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-500 disabled:bg-slate-50 disabled:text-slate-500';
const BTN = 'inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed';
const BTN_PRIM = `${BTN} bg-blue-600 hover:bg-blue-700 text-white`;
const BTN_SEC = `${BTN} bg-white border border-slate-200 text-slate-700 hover:bg-slate-50`;

const dataHora = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short', timeStyle: 'short' }) : '—';
const soData = (iso: string) =>
  new Date(iso).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo', dateStyle: 'short' });

const nomeModulo = (id: string) => MODULOS.find((m) => m.id === id)?.nome ?? id;

function estadoConvite(c: Convite): { rotulo: string; classes: string } {
  if (c.usado_em) return { rotulo: 'Usado', classes: 'bg-emerald-50 text-emerald-700 border-emerald-200' };
  if (c.revogado_em) return { rotulo: 'Revogado', classes: 'bg-slate-100 text-slate-600 border-slate-200' };
  if (new Date(c.expira_em).getTime() < Date.now()) return { rotulo: 'Vencido', classes: 'bg-amber-50 text-amber-700 border-amber-200' };
  return { rotulo: 'Pendente', classes: 'bg-blue-50 text-blue-700 border-blue-200' };
}

function descreverEvento(e: Evento): string {
  const alvo = e.alvo_email ?? 'alguém';
  const d = e.detalhe ?? {};
  const perfil = (p: unknown) => PERFIS[p as Perfil]?.rotulo ?? String(p ?? '');
  const nivel = (n: unknown) => (n ? NIVEIS[n as Nivel] ?? String(n) : 'Padrão do perfil');
  switch (e.acao) {
    case 'login': return 'Entrou no portal';
    case 'primeiro_acesso': return `Criou o acesso (${perfil(d.perfil)})`;
    case 'admin_inicial': return 'Virou Administrador (configuração inicial)';
    case 'convite_criado': return `Gerou convite para ${alvo} (${perfil(d.perfil)})`;
    case 'convite_revogado': return `Revogou o convite de ${alvo}`;
    case 'perfil_alterado': return `Mudou o perfil de ${alvo}: ${perfil(d.de)} → ${perfil(d.para)}`;
    case 'usuario_desativado': return `Desativou o acesso de ${alvo}`;
    case 'usuario_reativado': return `Reativou o acesso de ${alvo}`;
    case 'usuario_removido': return `Removeu ${alvo}`;
    case 'modulo_alterado': return `Mudou ${nomeModulo(String(d.modulo))} de ${alvo}: ${nivel(d.de)} → ${nivel(d.para)}`;
    case 'redefinicao_gerada': return `Gerou código de redefinição de senha para ${alvo}`;
    case 'senha_redefinida': return 'Redefiniu a senha com código';
    case 'mfa_ativado': return 'Ativou a verificação em 2 etapas';
    case 'mfa_desativado': return 'Desativou a verificação em 2 etapas';
    case 'mfa_removido': return `Removeu a verificação em 2 etapas de ${alvo}`;
    case 'codigo_travado': {
      const ano = d.eleicao_ano ? ` da CIPA ${String(d.eleicao_ano)}` : ' da CIPA';
      switch (d.tipo) {
        case 'convite': return `Bloqueou o código de convite de ${alvo} (8 tentativas erradas, 15 min)`;
        case 'redefinicao': return `Bloqueou o código de redefinição de senha de ${alvo} (8 tentativas erradas, 15 min)`;
        case 'votacao_cpf': return `Bloqueou a identificação na votação${ano}: CPF de ${String(d.colaborador ?? 'um colaborador')} (tentativas erradas, 15 min)`;
        case 'votacao_eleicao': return `Pausou a identificação na votação${ano} por 5 min (muitas tentativas erradas na eleição)`;
        default: return 'Bloqueou um código por tentativas erradas';
      }
    }
    default: return e.acao;
  }
}

const ACOES_ENTRADA = new Set(['login', 'primeiro_acesso', 'senha_redefinida']);

// ─── peças ──────────────────────────────────────────────────────────────────
/** Linha de um módulo: Padrão do perfil | Sem acesso | Só ver | Ver e editar. */
function LinhaModulo({ id, nome, descricao, valor, padrao, onChange, desabilitado }: {
  id: string; nome: string; descricao: string; valor: Nivel | undefined; padrao: Nivel;
  onChange: (n: Nivel | undefined) => void; desabilitado?: boolean;
}) {
  const opcoes: { v: Nivel | undefined; rotulo: string }[] = [
    { v: undefined, rotulo: `Padrão (${NIVEIS[padrao]})` },
    ...NIVEIS_ORDEM.map((n) => ({ v: n as Nivel | undefined, rotulo: NIVEIS[n] })),
  ];
  return (
    <div className="flex flex-col lg:flex-row lg:items-center gap-2 py-2.5 border-b border-slate-100 last:border-0">
      <div className="lg:w-2/5 min-w-0">
        <p className="text-sm font-medium text-slate-800">{nome}</p>
        <p className="text-[11px] text-slate-500 truncate" title={descricao}>{descricao}</p>
      </div>
      <div className="flex flex-wrap gap-1.5" role="radiogroup" aria-label={`Acesso a ${nome}`}>
        {opcoes.map((o) => {
          const ativo = valor === o.v;
          return (
            <button
              key={o.rotulo} type="button" role="radio" aria-checked={ativo} disabled={desabilitado}
              data-testid={`mod-${id}-${o.v ?? 'padrao'}`}
              onClick={() => onChange(o.v)}
              className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors disabled:opacity-50 ${
                ativo
                  ? o.v === 'nenhum' ? 'bg-red-600 border-red-600 text-white'
                    : o.v === 'ver' ? 'bg-amber-500 border-amber-500 text-white'
                      : o.v === 'editar' ? 'bg-emerald-600 border-emerald-600 text-white'
                        : 'bg-slate-700 border-slate-700 text-white'
                  : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              {o.rotulo}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function ModalCodigo({ info, onFechar, onToast }: { info: CodigoGerado; onFechar: () => void; onToast: Toast }) {
  const copiar = async (texto: string, ok: string) => {
    try { await navigator.clipboard.writeText(texto); onToast(ok, 'success'); }
    catch { onToast('Não consegui copiar. Selecione o texto e copie manualmente.', 'error'); }
  };
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onFechar(); }}>
      <div role="dialog" aria-modal="true" aria-label={info.titulo} data-testid="modal-codigo" className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
          <h2 className="text-base font-bold text-slate-900">{info.titulo}</h2>
          <button type="button" onClick={onFechar} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Fechar"><X className="w-4 h-4" /></button>
        </div>
        <div className="px-5 py-5 space-y-4">
          <div className="rounded-xl bg-slate-900 text-white px-4 py-4 text-center">
            <p className="text-[11px] uppercase tracking-widest text-slate-400">Código (aparece só agora)</p>
            <p data-testid="codigo-gerado" className="mt-1 text-2xl font-mono font-bold tracking-[0.2em]">{info.codigo}</p>
            <p className="mt-1 text-xs text-slate-400">Para {info.email} · vale até {dataHora(info.expira_em)}</p>
          </div>
          <div>
            <p className="text-xs font-medium text-slate-600 mb-1.5">Mensagem pronta para enviar</p>
            <pre className="whitespace-pre-wrap text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-lg p-3 font-sans leading-relaxed">{info.mensagem}</pre>
          </div>
          <div className="flex flex-wrap gap-2">
            <button type="button" className={BTN_PRIM} onClick={() => void copiar(info.mensagem, 'Mensagem copiada.')}><Copy className="w-3.5 h-3.5" /> Copiar mensagem</button>
            <button type="button" className={BTN_SEC} onClick={() => void copiar(info.codigo, 'Código copiado.')}><Copy className="w-3.5 h-3.5" /> Copiar só o código</button>
            <a className={BTN_SEC} target="_blank" rel="noopener noreferrer" href={`https://wa.me/?text=${encodeURIComponent(info.mensagem)}`}>
              <MessageCircle className="w-3.5 h-3.5" /> Enviar por WhatsApp
            </a>
          </div>
          <p className="text-xs text-slate-500">Por segurança o código não é guardado em texto: se perder, gere outro (o anterior deixa de valer).</p>
        </div>
      </div>
    </div>
  );
}

// ─── tela ───────────────────────────────────────────────────────────────────
export default function UsuariosScreen({ onToast, abrirAvisos = false }: { onToast: Toast; abrirAvisos?: boolean }) {
  const { acesso, recarregar } = useAcesso();
  // abrirAvisos: veio do aviso de segurança no topo do portal → já abre em Acessos, filtrado nos avisos
  const [aba, setAba] = useState<Aba>(abrirAvisos ? 'registro' : 'pessoas');
  const [carregando, setCarregando] = useState(true);
  const [erroCarga, setErroCarga] = useState<string | null>(null);
  const [pessoas, setPessoas] = useState<Pessoa[]>([]);
  const [ajustes, setAjustes] = useState<Ajuste[]>([]);
  const [convites, setConvites] = useState<Convite[]>([]);
  const [eventos, setEventos] = useState<Evento[]>([]);
  const [avisos, setAvisos] = useState<Evento[]>([]);
  const [avisosUltimo, setAvisosUltimo] = useState<string | null>(null);
  const [marcando, setMarcando] = useState(false);
  const [aberta, setAberta] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);
  const [codigoGerado, setCodigoGerado] = useState<CodigoGerado | null>(null);
  const [mfaPessoas, setMfaPessoas] = useState<string[]>([]);
  const [confirmaMfa, setConfirmaMfa] = useState<string | null>(null);

  // formulário de convite
  const [fEmail, setFEmail] = useState('');
  const [fNome, setFNome] = useState('');
  const [fPerfil, setFPerfil] = useState<Perfil>('visualizador');
  const [fDias, setFDias] = useState(7);
  const [fAjustes, setFAjustes] = useState<Record<string, Nivel | undefined>>({});
  const [fMostrarModulos, setFMostrarModulos] = useState(false);

  // filtros do registro
  const [rQuem, setRQuem] = useState('');
  const [rTipo, setRTipo] = useState<'todos' | 'entradas' | 'mudancas' | 'avisos'>(abrirAvisos ? 'avisos' : 'todos');

  async function carregar() {
    if (!supabase) return;
    setCarregando(true);
    const [p, a, c, r, m, av] = await Promise.all([
      supabase.from('acesso_usuarios').select('*').order('criado_em'),
      supabase.from('acesso_usuario_modulos').select('*'),
      supabase.from('acesso_convites').select('id,email,nome,perfil,modulos,expira_em,usado_em,revogado_em,criado_em').order('criado_em', { ascending: false }).limit(100),
      supabase.from('acesso_registro').select('*').order('quando', { ascending: false }).limit(400),
      supabase.rpc('acesso_mfa_pessoas'),
      supabase.rpc('acesso_avisos', { p_limite: 200 }),
    ]);
    const falha = p.error ?? a.error ?? c.error ?? r.error ?? av.error;
    if (falha) setErroCarga(falha.message); else setErroCarga(null);
    setPessoas((p.data as Pessoa[]) ?? []);
    setAjustes((a.data as Ajuste[]) ?? []);
    setConvites((c.data as Convite[]) ?? []);
    setEventos((r.data as Evento[]) ?? []);
    setMfaPessoas(!m.error && Array.isArray(m.data) ? (m.data as string[]) : []);
    const dAv = (av.error ? null : av.data) as { itens?: Evento[]; ultimo?: string | null } | null;
    setAvisos(Array.isArray(dAv?.itens) ? dAv.itens : []);
    setAvisosUltimo(dAv?.ultimo ?? null);
    setCarregando(false);
  }
  useState(() => { void carregar(); return null; });

  const ajustesDe = (uid: string) => {
    const m: Record<string, Nivel> = {};
    ajustes.filter((x) => x.user_id === uid).forEach((x) => { m[x.modulo] = x.nivel; });
    return m;
  };

  // ── ações sobre pessoas ──
  async function mudarPerfil(p: Pessoa, perfil: Perfil) {
    if (!supabase || perfil === p.perfil) return;
    setOcupado(p.user_id);
    const { error } = await supabase.from('acesso_usuarios').update({ perfil }).eq('user_id', p.user_id);
    setOcupado(null);
    if (error) { onToast(error.message, 'error'); return; }
    onToast(`${nomeCurto(p)} agora é ${PERFIS[perfil].rotulo}.`, 'success');
    await carregar();
    if (p.user_id === acesso.user_id) await recarregar();
  }

  async function alternarAtivo(p: Pessoa) {
    if (!supabase) return;
    setOcupado(p.user_id);
    const { error } = await supabase.from('acesso_usuarios').update({ ativo: !p.ativo }).eq('user_id', p.user_id);
    setOcupado(null);
    if (error) { onToast(error.message, 'error'); return; }
    onToast(p.ativo ? `Acesso de ${nomeCurto(p)} desativado.` : `Acesso de ${nomeCurto(p)} reativado.`, 'success');
    await carregar();
  }

  async function removerMfa(p: Pessoa) {
    if (!supabase) return;
    setOcupado(p.user_id);
    const { error } = await supabase.rpc('acesso_resetar_mfa', { p_user_id: p.user_id });
    setOcupado(null); setConfirmaMfa(null);
    if (error) { onToast(error.message, 'error'); return; }
    onToast(`Verificação em 2 etapas de ${nomeCurto(p)} removida. A pessoa pode ativar de novo quando quiser.`, 'success');
    await carregar();
  }

  async function salvarNome(p: Pessoa, nome: string) {
    if (!supabase) return;
    const limpo = nome.trim();
    if (limpo === (p.nome ?? '')) return;
    const { error } = await supabase.from('acesso_usuarios').update({ nome: limpo || null }).eq('user_id', p.user_id);
    if (error) { onToast(error.message, 'error'); return; }
    onToast('Nome atualizado.', 'success');
    await carregar();
    if (p.user_id === acesso.user_id) await recarregar();
  }

  async function ajustarModulo(p: Pessoa, modulo: string, nivel: Nivel | undefined) {
    if (!supabase) return;
    const antes = ajustes;
    // atualiza a tela na hora; se o banco recusar, volta
    setAjustes((prev) => {
      const sem = prev.filter((x) => !(x.user_id === p.user_id && x.modulo === modulo));
      return nivel ? [...sem, { user_id: p.user_id, modulo, nivel }] : sem;
    });
    const { error } = nivel
      ? await supabase.from('acesso_usuario_modulos').upsert({ user_id: p.user_id, modulo, nivel }, { onConflict: 'user_id,modulo' })
      : await supabase.from('acesso_usuario_modulos').delete().eq('user_id', p.user_id).eq('modulo', modulo);
    if (error) { setAjustes(antes); onToast(error.message, 'error'); return; }
    if (p.user_id === acesso.user_id) await recarregar();
  }

  async function gerarRedefinicao(p: Pessoa) {
    if (!supabase) return;
    setOcupado(p.user_id);
    const { data, error } = await supabase.rpc('acesso_gerar_redefinicao', { p_user_id: p.user_id, p_horas: 24 });
    setOcupado(null);
    if (error || !data) { onToast(error?.message ?? 'Não foi possível gerar o código.', 'error'); return; }
    const d = data as { email: string; codigo: string; expira_em: string };
    setCodigoGerado({
      titulo: `Redefinir a senha de ${nomeCurto(p)}`, email: d.email, codigo: d.codigo, expira_em: d.expira_em,
      mensagem:
        `Olá${p.nome ? `, ${p.nome.split(' ')[0]}` : ''}! Para criar uma senha nova no Gestor QSMS:\n\n` +
        `1) Abra ${window.location.origin}\n` +
        `2) Em "Entrar", toque em "use o código aqui"\n` +
        `3) E-mail: ${d.email}\n` +
        `4) Código: ${d.codigo} (vale até ${dataHora(d.expira_em)})\n` +
        `5) Crie a senha nova (mínimo de 10 caracteres, com letras e números).`,
    });
    await carregar();
  }

  // ── convites ──
  async function gerarConvite(e: React.FormEvent) {
    e.preventDefault();
    if (!supabase || ocupado) return;
    const email = fEmail.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { onToast('Digite um e-mail válido.', 'error'); return; }
    setOcupado('convite');
    const modulos: Record<string, Nivel> = {};
    if (fPerfil !== 'admin') Object.entries(fAjustes).forEach(([m, n]) => { if (n) modulos[m] = n; });
    const { data, error } = await supabase.rpc('acesso_criar_convite', {
      p_email: email, p_nome: fNome.trim(), p_perfil: fPerfil, p_modulos: modulos, p_dias: fDias,
    });
    setOcupado(null);
    if (error || !data) { onToast(error?.message ?? 'Não foi possível gerar o convite.', 'error'); return; }
    const d = data as { email: string; codigo: string; expira_em: string };
    setCodigoGerado({
      titulo: 'Convite gerado', email: d.email, codigo: d.codigo, expira_em: d.expira_em,
      mensagem:
        `Olá${fNome.trim() ? `, ${fNome.trim().split(' ')[0]}` : ''}! Seu acesso ao Gestor QSMS (Tiger Rentank) foi liberado.\n\n` +
        `1) Abra ${window.location.origin}\n` +
        `2) Toque em "Primeiro acesso"\n` +
        `3) E-mail: ${d.email}\n` +
        `4) Código: ${d.codigo} (vale até ${dataHora(d.expira_em)})\n` +
        `5) Crie a sua senha (mínimo de 10 caracteres, com letras e números).`,
    });
    setFEmail(''); setFNome(''); setFPerfil('visualizador'); setFDias(7); setFAjustes({}); setFMostrarModulos(false);
    await carregar();
  }

  async function revogarConvite(c: Convite) {
    if (!supabase) return;
    setOcupado(c.id);
    const { error } = await supabase.rpc('acesso_revogar_convite', { p_id: c.id });
    setOcupado(null);
    if (error) { onToast(error.message, 'error'); return; }
    onToast(`Convite de ${c.email} revogado.`, 'success');
    await carregar();
  }

  async function marcarVistos() {
    if (!supabase || marcando) return;
    setMarcando(true);
    // só até o aviso mais recente que esta tela mostrou: se chegar outro no meio do caminho, ele continua novo
    const { error } = await supabase.rpc('acesso_avisos_vistos', { p_ate: avisosUltimo });
    setMarcando(false);
    if (error) { onToast(error.message, 'error'); return; }
    onToast('Avisos marcados como vistos.', 'success');
    await carregar();
    avisarAvisosMudaram();
  }

  // ── registro filtrado ──
  const eventosFiltrados = useMemo(() => (rTipo === 'avisos' ? avisos : eventos).filter((e) => {
    if (rQuem && e.email !== rQuem && e.alvo_email !== rQuem) return false;
    if (rTipo === 'entradas') return ACOES_ENTRADA.has(e.acao);
    if (rTipo === 'mudancas') return !ACOES_ENTRADA.has(e.acao);
    return true;
  }), [eventos, avisos, rQuem, rTipo]);

  const avisosNovos = avisos.filter((a) => a.novo).length;
  const idsNovos = useMemo(() => new Set(avisos.filter((a) => a.novo).map((a) => a.id)), [avisos]);

  const emailsRegistro = useMemo(
    () => Array.from(new Set(eventos.flatMap((e) => [e.email, e.alvo_email]).filter((x): x is string => !!x))).sort(),
    [eventos],
  );

  const pendentes = convites.filter((c) => estadoConvite(c).rotulo === 'Pendente').length;

  // ── render ──
  return (
    <div className="p-4 md:p-6 max-w-6xl mx-auto" data-testid="tela-usuarios">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div>
          <h2 className="text-lg font-bold text-slate-900 tracking-tight flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" /> Usuários e Acessos
          </h2>
          <p className="text-sm text-slate-500 mt-0.5">Quem entra no portal, o que cada pessoa pode ver ou alterar, e o histórico.</p>
        </div>
        <button type="button" className={BTN_SEC} onClick={() => void carregar()} disabled={carregando}>
          <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} /> Atualizar
        </button>
      </div>

      {erroCarga && <p role="alert" className="mb-4 text-sm text-red-600">Não consegui carregar tudo: {erroCarga}</p>}

      <div className="flex gap-1 p-1 rounded-lg bg-slate-100 border border-slate-200 w-full sm:w-fit max-w-full overflow-x-auto mb-5" role="tablist">
        {([
          ['pessoas', 'Pessoas', Users, pessoas.length],
          ['convites', 'Convites', UserPlus, pendentes],
          ['registro', 'Acessos', History, avisosNovos],
          ['alteracoes', 'Alterações', ClipboardList, 0],
        ] as const).map(([id, rotulo, Icon, n]) => (
          <button
            key={id} type="button" role="tab" aria-selected={aba === id} data-testid={`aba-${id}`} onClick={() => setAba(id)}
            className={`flex-1 sm:flex-none inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors ${
              aba === id ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Icon className="w-4 h-4" /> {rotulo}
            {n > 0 && (
              <span
                data-testid={`aba-${id}-contador`}
                className={`text-[11px] font-semibold text-white rounded-full px-1.5 ${id === 'registro' ? 'bg-amber-600' : 'bg-blue-600'}`}
                title={id === 'registro' ? 'Avisos de segurança novos' : undefined}
              >{n}</span>
            )}
          </button>
        ))}
      </div>

      {carregando && pessoas.length === 0 && (
        <div className="flex items-center gap-2 text-sm text-slate-500 py-10 justify-center"><Loader2 className="w-4 h-4 animate-spin" /> Carregando…</div>
      )}

      {/* ───────── PESSOAS ───────── */}
      {aba === 'pessoas' && (
        <div className="space-y-3">
          {pessoas.map((p) => {
            const eu = p.user_id === acesso.user_id;
            const ehAberta = aberta === p.user_id;
            const aj = ajustesDe(p.user_id);
            const trav = Object.values(aj).filter((n) => n === 'nenhum').length;
            return (
              <div key={p.user_id} data-testid={`pessoa-${p.email}`} className={`rounded-xl border bg-white ${p.ativo ? 'border-slate-200' : 'border-slate-200 opacity-75'}`}>
                <div className="p-4 flex flex-col md:flex-row md:items-center gap-3">
                  <div className="flex items-center gap-3 min-w-0 flex-1">
                    <span className={`w-10 h-10 rounded-full text-sm font-bold flex items-center justify-center shrink-0 ${p.ativo ? 'bg-blue-600 text-white' : 'bg-slate-300 text-slate-600'}`} aria-hidden="true">
                      {iniciais(p)}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900 truncate">
                        {nomeCurto(p)} {eu && <span className="ml-1 text-[11px] font-medium text-blue-700 bg-blue-50 border border-blue-100 rounded-full px-1.5 py-0.5">você</span>}
                        {!p.ativo && <span className="ml-1 text-[11px] font-medium text-slate-600 bg-slate-100 border border-slate-200 rounded-full px-1.5 py-0.5">desativado</span>}
                        {mfaPessoas.includes(p.user_id) && <span data-testid={`mfa-badge-${p.email}`} className="ml-1 inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-full px-1.5 py-0.5"><ShieldCheck className="w-3 h-3" />2 etapas</span>}
                      </p>
                      <p className="text-xs text-slate-500 truncate flex items-center gap-1"><Mail className="w-3 h-3 shrink-0" />{p.email}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Último acesso: {dataHora(p.ultimo_acesso)}</p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="sr-only" htmlFor={`perfil-${p.user_id}`}>Perfil de {nomeCurto(p)}</label>
                    <select
                      id={`perfil-${p.user_id}`} data-testid={`perfil-${p.email}`} value={p.perfil} disabled={ocupado === p.user_id}
                      onChange={(e) => void mudarPerfil(p, e.target.value as Perfil)}
                      className="px-2.5 py-2 text-xs font-semibold border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/60"
                    >
                      {(Object.keys(PERFIS) as Perfil[]).map((k) => <option key={k} value={k}>{PERFIS[k].rotulo}</option>)}
                    </select>
                    <button type="button" className={BTN_SEC} onClick={() => setAberta(ehAberta ? null : p.user_id)} aria-expanded={ehAberta} data-testid={`abrir-${p.email}`}>
                      {ehAberta ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                      Módulos{p.perfil !== 'admin' && Object.keys(aj).length > 0 && ` (${Object.keys(aj).length}${trav ? ` · ${trav} travado${trav > 1 ? 's' : ''}` : ''})`}
                    </button>
                    {p.ativo && (
                      <button type="button" className={BTN_SEC} disabled={ocupado === p.user_id} onClick={() => void gerarRedefinicao(p)} data-testid={`redefinir-${p.email}`} title="Gera um código para a pessoa criar uma senha nova">
                        <KeyRound className="w-3.5 h-3.5" /> Redefinir senha
                      </button>
                    )}
                    {!eu && mfaPessoas.includes(p.user_id) && (confirmaMfa === p.user_id ? (
                      <>
                        <button type="button" className={`${BTN} border bg-red-600 border-red-600 text-white hover:bg-red-700`} disabled={ocupado === p.user_id} onClick={() => void removerMfa(p)} data-testid={`mfa-remover-sim-${p.email}`}>
                          <ShieldCheck className="w-3.5 h-3.5" /> Confirmar remoção
                        </button>
                        <button type="button" className={BTN_SEC} onClick={() => setConfirmaMfa(null)}>Cancelar</button>
                      </>
                    ) : (
                      <button type="button" className={BTN_SEC} disabled={ocupado === p.user_id} onClick={() => setConfirmaMfa(p.user_id)} data-testid={`mfa-remover-${p.email}`} title="Use só se a pessoa perdeu o celular. Ela entra só com a senha e pode ativar de novo.">
                        <ShieldCheck className="w-3.5 h-3.5" /> Remover 2ª etapa
                      </button>
                    ))}
                    <button
                      type="button" disabled={ocupado === p.user_id || eu} onClick={() => void alternarAtivo(p)} data-testid={`ativo-${p.email}`}
                      title={eu ? 'Você não pode desativar o próprio acesso' : p.ativo ? 'Impede a pessoa de usar o portal (pode reativar depois)' : 'Libera o acesso de novo'}
                      className={`${BTN} border ${p.ativo ? 'bg-white border-red-200 text-red-700 hover:bg-red-50' : 'bg-white border-emerald-200 text-emerald-700 hover:bg-emerald-50'}`}
                    >
                      <Power className="w-3.5 h-3.5" /> {p.ativo ? 'Desativar' : 'Reativar'}
                    </button>
                  </div>
                </div>

                {ehAberta && (
                  <div className="border-t border-slate-100 px-4 py-4 bg-slate-50/60 rounded-b-xl space-y-4">
                    <NomeEditavel pessoa={p} onSalvar={(n) => void salvarNome(p, n)} />
                    {p.perfil === 'admin' ? (
                      <p className="text-sm text-slate-600">O Administrador vê e edita todos os módulos — não há ajuste por módulo.</p>
                    ) : (
                      <div>
                        <p className="text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1">Acesso por módulo</p>
                        <p className="text-xs text-slate-500 mb-2">
                          Por padrão, {PERFIS[p.perfil].rotulo} <strong>{NIVEIS[nivelDoPerfil(p.perfil)].toLowerCase()}</strong> em todos.
                          Use os botões para abrir uma exceção só para esta pessoa.
                        </p>
                        <div className="rounded-lg border border-slate-200 bg-white px-3">
                          {MODULOS.map((m) => (
                            <LinhaModulo
                              key={m.id} id={m.id} nome={m.nome} descricao={m.descricao}
                              valor={aj[m.id]} padrao={nivelDoPerfil(p.perfil)}
                              onChange={(n) => void ajustarModulo(p, m.id, n)}
                            />
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
          {!carregando && pessoas.length === 0 && <p className="text-sm text-slate-500 py-8 text-center">Nenhuma pessoa cadastrada.</p>}
          <p className="text-xs text-slate-500 pt-1">
            Para incluir alguém, use a aba <strong>Convites</strong>. Desativar não apaga nada: a pessoa só deixa de entrar.
          </p>
        </div>
      )}

      {/* ───────── CONVITES ───────── */}
      {aba === 'convites' && (
        <div className="space-y-6">
          <form onSubmit={gerarConvite} className="rounded-xl border border-slate-200 bg-white p-4 md:p-5 space-y-4" data-testid="form-convite" noValidate>
            <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2"><UserPlus className="w-4 h-4 text-blue-600" /> Convidar uma pessoa</h3>
            <div className="grid gap-3 md:grid-cols-2">
              <div>
                <label htmlFor="cv-email" className="block text-xs font-medium text-slate-600 mb-1">E-mail</label>
                <input id="cv-email" type="email" value={fEmail} onChange={(e) => setFEmail(e.target.value)} className={INPUT} placeholder="pessoa@empresa.com.br" autoComplete="off" />
              </div>
              <div>
                <label htmlFor="cv-nome" className="block text-xs font-medium text-slate-600 mb-1">Nome (opcional)</label>
                <input id="cv-nome" value={fNome} onChange={(e) => setFNome(e.target.value)} className={INPUT} placeholder="Nome e sobrenome" autoComplete="off" />
              </div>
              <div>
                <label htmlFor="cv-perfil" className="block text-xs font-medium text-slate-600 mb-1">Perfil</label>
                <select id="cv-perfil" value={fPerfil} onChange={(e) => setFPerfil(e.target.value as Perfil)} className={INPUT}>
                  {(Object.keys(PERFIS) as Perfil[]).map((k) => <option key={k} value={k}>{PERFIS[k].rotulo} — {PERFIS[k].descricao}</option>)}
                </select>
              </div>
              <div>
                <label htmlFor="cv-dias" className="block text-xs font-medium text-slate-600 mb-1">O código vale por</label>
                <select id="cv-dias" value={fDias} onChange={(e) => setFDias(Number(e.target.value))} className={INPUT}>
                  {[1, 3, 7, 15, 30].map((d) => <option key={d} value={d}>{d} {d === 1 ? 'dia' : 'dias'}</option>)}
                </select>
              </div>
            </div>

            {fPerfil !== 'admin' && (
              <div>
                <button type="button" onClick={() => setFMostrarModulos((v) => !v)} className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1" aria-expanded={fMostrarModulos}>
                  {fMostrarModulos ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronRight className="w-3.5 h-3.5" />}
                  Ajustar módulos desta pessoa{Object.values(fAjustes).filter(Boolean).length > 0 && ` (${Object.values(fAjustes).filter(Boolean).length} ajuste${Object.values(fAjustes).filter(Boolean).length > 1 ? 's' : ''})`}
                </button>
                {fMostrarModulos && (
                  <div className="mt-2 rounded-lg border border-slate-200 bg-white px-3">
                    {MODULOS.map((m) => (
                      <LinhaModulo
                        key={m.id} id={`novo-${m.id}`} nome={m.nome} descricao={m.descricao}
                        valor={fAjustes[m.id]} padrao={nivelDoPerfil(fPerfil)}
                        onChange={(n) => setFAjustes((prev) => ({ ...prev, [m.id]: n }))}
                      />
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="flex items-center gap-3">
              <button type="submit" className={BTN_PRIM} disabled={ocupado === 'convite'} data-testid="gerar-convite">
                {ocupado === 'convite' ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />} Gerar convite
              </button>
              <p className="text-xs text-slate-500">Você recebe um código de uso único para mandar à pessoa. Ela cria a própria senha.</p>
            </div>
          </form>

          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-2">Convites enviados</h3>
            {convites.length === 0 ? (
              <p className="text-sm text-slate-500 py-6 text-center rounded-xl border border-dashed border-slate-200 bg-white">Nenhum convite ainda.</p>
            ) : (
              <div className="rounded-xl border border-slate-200 bg-white overflow-x-auto">
                <table className="w-full text-sm" data-testid="tabela-convites">
                  <thead className="text-[11px] uppercase tracking-wide text-slate-500 bg-slate-50">
                    <tr>
                      <th className="text-left font-semibold px-4 py-2">Pessoa</th>
                      <th className="text-left font-semibold px-4 py-2">Perfil</th>
                      <th className="text-left font-semibold px-4 py-2">Vale até</th>
                      <th className="text-left font-semibold px-4 py-2">Situação</th>
                      <th className="px-4 py-2" />
                    </tr>
                  </thead>
                  <tbody>
                    {convites.map((c) => {
                      const st = estadoConvite(c);
                      return (
                        <tr key={c.id} className="border-t border-slate-100" data-testid={`convite-${c.email}`}>
                          <td className="px-4 py-2.5"><p className="font-medium text-slate-800">{c.nome || c.email}</p>{c.nome && <p className="text-xs text-slate-500">{c.email}</p>}</td>
                          <td className="px-4 py-2.5 text-slate-700">{PERFIS[c.perfil].rotulo}{Object.keys(c.modulos ?? {}).length > 0 && <span className="text-xs text-slate-400"> · {Object.keys(c.modulos).length} ajuste(s)</span>}</td>
                          <td className="px-4 py-2.5 text-slate-700 whitespace-nowrap">{soData(c.expira_em)}</td>
                          <td className="px-4 py-2.5"><span className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${st.classes}`}>{st.rotulo}</span></td>
                          <td className="px-4 py-2.5 text-right">
                            {st.rotulo === 'Pendente' && (
                              <button type="button" className={`${BTN} text-red-700 hover:bg-red-50`} disabled={ocupado === c.id} onClick={() => void revogarConvite(c)} data-testid={`revogar-${c.email}`}>
                                <Trash2 className="w-3.5 h-3.5" /> Revogar
                              </button>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ───────── REGISTRO ───────── */}
      {aba === 'registro' && (
        <div>
          <div className="flex flex-wrap gap-2 mb-3">
            <select value={rQuem} onChange={(e) => setRQuem(e.target.value)} className={`${INPUT} sm:w-64`} aria-label="Filtrar por pessoa">
              <option value="">Todas as pessoas</option>
              {emailsRegistro.map((m) => <option key={m} value={m}>{m}</option>)}
            </select>
            <select value={rTipo} onChange={(e) => setRTipo(e.target.value as typeof rTipo)} className={`${INPUT} sm:w-72`} aria-label="Filtrar por tipo">
              <option value="todos">Tudo</option>
              <option value="entradas">Só entradas</option>
              <option value="mudancas">Só mudanças de acesso</option>
              <option value="avisos">Só avisos de segurança{avisosNovos > 0 ? ` (${avisosNovos} novo${avisosNovos > 1 ? 's' : ''})` : ''}</option>
            </select>
          </div>
          {rTipo === 'avisos' && (
            <div data-testid="avisos-faixa" className="mb-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-950 flex flex-wrap items-center gap-x-4 gap-y-2">
              <ShieldAlert className="w-4 h-4 shrink-0 text-amber-700" />
              <p className="flex-1 min-w-[14rem]">
                Novo Administrador, senha redefinida, 2 etapas desativada, códigos bloqueados por tentativas erradas e ações de outro Administrador.
                Senha errada na tela de entrada <strong>não</strong> aparece aqui: o serviço de login não grava isso no banco.
              </p>
              <button type="button" data-testid="avisos-marcar-vistos" className={BTN_SEC} disabled={avisosNovos === 0 || marcando} onClick={() => void marcarVistos()}>
                {marcando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />} Marcar como vistos
              </button>
            </div>
          )}
          <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100" data-testid="lista-registro">
            {eventosFiltrados.length === 0 && <p className="text-sm text-slate-500 py-8 text-center">Nada registrado com esse filtro.</p>}
            {eventosFiltrados.map((e) => (
              <div key={e.id} data-testid={`evento-${e.id}`} className="px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-4">
                <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap sm:w-36">{dataHora(e.quando)}</span>
                <span className="text-sm text-slate-800 flex-1 min-w-0">
                  {idsNovos.has(e.id) && (
                    <span data-testid="evento-novo" className="mr-2 align-middle text-[10px] font-bold uppercase tracking-wide bg-amber-600 text-white rounded px-1.5 py-0.5">Novo</span>
                  )}
                  <strong className="font-semibold">{e.email ?? 'Sistema'}</strong>{' '}
                  <span className="text-slate-600">{descreverEvento(e).replace(/^./, (c) => c.toLowerCase())}</span>
                </span>
              </div>
            ))}
          </div>
          <p className="text-xs text-slate-500 mt-2">
            {rTipo === 'avisos' ? 'Mostrando até os 200 avisos mais recentes.' : 'Mostrando até os 400 registros mais recentes.'}
          </p>
        </div>
      )}

      {/* ───────── ALTERAÇÕES (histórico dos dados) ───────── */}
      {aba === 'alteracoes' && <HistoricoAlteracoes emails={pessoas.map((p) => p.email).sort()} />}

      {codigoGerado && <ModalCodigo info={codigoGerado} onFechar={() => setCodigoGerado(null)} onToast={onToast} />}
    </div>
  );
}

function NomeEditavel({ pessoa, onSalvar }: { pessoa: Pessoa; onSalvar: (nome: string) => void }) {
  const [nome, setNome] = useState(pessoa.nome ?? '');
  const mudou = nome.trim() !== (pessoa.nome ?? '');
  return (
    <div>
      <label htmlFor={`nome-${pessoa.user_id}`} className="block text-xs font-semibold text-slate-600 uppercase tracking-wide mb-1.5">Nome</label>
      <div className="flex gap-2 max-w-md">
        <input
          id={`nome-${pessoa.user_id}`} value={nome} onChange={(e) => setNome(e.target.value)} className={INPUT} placeholder="Nome e sobrenome"
          onKeyDown={(e) => { if (e.key === 'Enter' && mudou) onSalvar(nome); }}
        />
        <button type="button" className={BTN_SEC} disabled={!mudou} onClick={() => onSalvar(nome)}>
          {mudou ? <Check className="w-3.5 h-3.5" /> : <Pencil className="w-3.5 h-3.5" />} Salvar
        </button>
      </div>
    </div>
  );
}
