import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// Carrega a prova pelo link. Quem responde é uma função do banco que só devolve
// o necessário (nunca o gabarito) e só com o token certo.
export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ token: string }> }
) {
  const { token } = await params;

  if (!supabase) {
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }

  const { data, error } = await supabase.rpc('prova_carregar', { p_token: token });
  if (error || !data) {
    if (error) console.error('[prova] prova_carregar:', error.message);
    return NextResponse.json({ error: 'Not found' }, { status: 404 });
  }
  if (data.erro) {
    return NextResponse.json({ error: data.erro }, { status: data.http ?? 404 });
  }
  return NextResponse.json(data);
}
