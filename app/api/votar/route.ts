import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// Votação da CIPA por link. Tudo é resolvido por funções do banco que só respondem
// com o token certo (o eleitor não tem login no portal).

// ── GET /api/votar?token=<uuid> ────────────────────────────────────────────
// Carrega dados do eleitor + eleição + chapas para a página de votação
export async function GET(req: NextRequest) {
  if (!supabase) return NextResponse.json({ error: 'Serviço indisponível' }, { status: 503 });

  const token = req.nextUrl.searchParams.get('token');
  if (!token) return NextResponse.json({ error: 'Token obrigatório' }, { status: 400 });

  const { data, error } = await supabase.rpc('votacao_carregar', { p_token: token });
  if (error || !data) {
    if (error) console.error('Erro votacao_carregar:', error.message);
    return NextResponse.json({ error: 'Token inválido' }, { status: 404 });
  }
  if (data.erro) return NextResponse.json({ error: data.erro }, { status: data.http ?? 404 });
  return NextResponse.json(data);
}

// ── POST /api/votar ────────────────────────────────────────────────────────
// Registra o voto: { token, chapa_id, vice_presidente_voto }
export async function POST(req: NextRequest) {
  if (!supabase) return NextResponse.json({ error: 'Serviço indisponível' }, { status: 503 });

  let body: { token?: string; chapa_id?: string; vice_presidente_voto?: string };
  try { body = await req.json(); }
  catch { return NextResponse.json({ error: 'JSON inválido' }, { status: 400 }); }

  const { token, chapa_id, vice_presidente_voto } = body;
  if (!token || !chapa_id)
    return NextResponse.json({ error: 'Campos obrigatórios: token, chapa_id' }, { status: 400 });

  if (!vice_presidente_voto || !['titular', 'suplente'].includes(vice_presidente_voto))
    return NextResponse.json({ error: 'Informe o voto para vice-presidente (titular ou suplente)' }, { status: 400 });

  const { data, error } = await supabase.rpc('votacao_votar', {
    p_token: token,
    p_chapa_id: chapa_id,
    p_vice: vice_presidente_voto,
  });
  if (error || !data) {
    console.error('Erro votacao_votar:', error?.message);
    return NextResponse.json({ error: 'Erro ao registrar voto' }, { status: 500 });
  }
  if (data.erro) return NextResponse.json({ error: data.erro }, { status: data.http ?? 400 });
  return NextResponse.json(data);
}
