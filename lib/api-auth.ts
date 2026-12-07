// Proteção das rotas /api/* que gastam recursos pagos (IA) ou mexem em dados.
// O navegador envia o token de login (Authorization: Bearer ...); aqui ele é
// conferido no próprio Supabase (acesso_meu) — nada é "confiado" só porque veio
// do navegador. Uso exclusivo do servidor.
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { nivelNoModulo, type Acesso } from '@/lib/acesso';

export type ResultadoAuth = { ok: true; acesso: Acesso } | { ok: false; resposta: NextResponse };

function negar(status: number, erro: string): ResultadoAuth {
  return { ok: false, resposta: NextResponse.json({ error: erro }, { status, headers: { 'Cache-Control': 'no-store' } }) };
}

// Limite simples por usuário (melhor esforço: vale por instância do servidor).
const JANELA_MS = 60_000;
const MAX_POR_JANELA = 20;
const usos = new Map<string, number[]>();

function estourouLimite(userId: string): boolean {
  const agora = Date.now();
  const lista = (usos.get(userId) ?? []).filter((t) => agora - t < JANELA_MS);
  if (lista.length >= MAX_POR_JANELA) { usos.set(userId, lista); return true; }
  lista.push(agora);
  usos.set(userId, lista);
  if (usos.size > 500) { for (const [k, v] of usos) if (!v.some((t) => agora - t < JANELA_MS)) usos.delete(k); }
  return false;
}

/**
 * Exige usuário logado, ativo e cadastrado. Se `modulos` for informado, exige
 * também permissão de EDIÇÃO em pelo menos um deles (admin sempre passa).
 */
export async function exigirLogin(req: Request, modulos?: string[]): Promise<ResultadoAuth> {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const chave = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !chave) return negar(503, 'Servidor sem configuração de acesso.');

  const cab = req.headers.get('authorization') || '';
  const token = cab.toLowerCase().startsWith('bearer ') ? cab.slice(7).trim() : '';
  if (!token || token.length < 20) return negar(401, 'Faça login para usar este recurso.');

  const sb = createClient(url, chave, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    global: { headers: { Authorization: `Bearer ${token}` } },
  });
  const { data, error } = await sb.rpc('acesso_meu');
  if (error || !data || typeof data !== 'object') return negar(401, 'Sessão inválida ou expirada. Entre novamente.');
  const d = data as Record<string, unknown>;
  if (!d.logado || !d.cadastrado) return negar(401, 'Sessão inválida ou expirada. Entre novamente.');
  if (!d.ativo) return negar(403, 'Acesso desativado.');
  // 2ª etapa ativada, mas esta sessão ainda não digitou o código
  if (d.mfa_ok === false) return negar(401, 'Confirme o código de 2 etapas para continuar.');

  const acesso: Acesso = {
    user_id: String(d.user_id),
    email: String(d.email ?? ''),
    nome: (d.nome as string | null) ?? null,
    perfil: d.perfil as Acesso['perfil'],
    ativo: true,
    modulos: (d.modulos as Acesso['modulos']) ?? {},
  };

  if (modulos && modulos.length > 0 && !modulos.some((m) => nivelNoModulo(acesso, m) === 'editar')) {
    return negar(403, 'Seu perfil não tem permissão para este recurso.');
  }
  if (estourouLimite(acesso.user_id)) return negar(429, 'Muitas solicitações em pouco tempo. Aguarde um minuto.');
  return { ok: true, acesso };
}

/** Só aceita baixar arquivos do próprio storage do Supabase deste projeto (evita SSRF). */
export function urlDoStoragePropria(valor: string): URL | null {
  try {
    const base = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '');
    const u = new URL(valor);
    if (u.protocol !== 'https:' || u.host !== base.host) return null;
    if (!u.pathname.startsWith('/storage/v1/object/')) return null;
    return u;
  } catch { return null; }
}
