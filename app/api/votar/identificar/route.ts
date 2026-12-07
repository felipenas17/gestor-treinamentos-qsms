import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// ── POST /api/votar/identificar ────────────────────────────────────────────
// Identifica o eleitor por CPF + nome completo na eleição informada.
// A conferência (CPF, nome, lista de eleitores) é feita por função do banco.
// Body: { eleicao_id: string, cpf: string, nome: string }
// Returns: { token, eleitorNome, eleicao, chapas } | { votou: true, ... } | { error }
export async function POST(req: NextRequest) {
  if (!supabase) return NextResponse.json({ error: 'Serviço indisponível' }, { status: 503 });

  let body: { eleicao_id?: string; cpf?: string; nome?: string };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'JSON inválido' }, { status: 400 }); }

  const { eleicao_id, cpf, nome } = body;
  if (!eleicao_id || !cpf || !nome)
    return NextResponse.json({ error: 'Campos obrigatórios: eleicao_id, cpf, nome' }, { status: 400 });

  const { data, error } = await supabase.rpc('votacao_identificar', {
    p_eleicao_id: eleicao_id,
    p_cpf: cpf,
    p_nome: nome,
  });
  if (error || !data) {
    // id de eleição malformado (não é uuid) chega aqui como erro de tipo
    if (error) console.error('Erro votacao_identificar:', error.message);
    return NextResponse.json({ error: 'Eleição não encontrada.' }, { status: 404 });
  }
  if (data.erro) {
    const { erro, http, ...resto } = data;
    return NextResponse.json({ error: erro, ...resto }, { status: http ?? 400 });
  }
  return NextResponse.json(data);
}
