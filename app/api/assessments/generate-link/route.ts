import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  try {
    const { assessmentId, employeeId } = await req.json();

    if (!assessmentId) {
      return NextResponse.json({ error: 'assessmentId obrigatório' }, { status: 400 });
    }

    if (!supabase) {
      // Mock: retorna um UUID falso para testes sem Supabase
      return NextResponse.json({
        tokenUuid: `mock-${assessmentId.slice(0, 8)}-${Date.now()}`,
        source: 'mock',
      });
    }

    // Só gera link para avaliação aprovada (Ativa) — a página pública não abre rascunho
    const { data: avaliacao } = await supabase
      .from('assessments')
      .select('id, status, max_attempts')
      .eq('id', assessmentId)
      .maybeSingle();
    if (!avaliacao) {
      return NextResponse.json({ error: 'Avaliação não encontrada' }, { status: 404 });
    }
    if (avaliacao.status !== 'Ativa') {
      return NextResponse.json({ error: 'Aprove a avaliação antes de gerar links' }, { status: 409 });
    }

    // Um único limite de tentativas em todo o sistema: o da própria avaliação (padrão 2)
    const maxUses = avaliacao.max_attempts && avaliacao.max_attempts > 0 ? avaliacao.max_attempts : 2;

    // Link individual já válido e com tentativas sobrando: devolve o mesmo (não cria duplicado)
    if (employeeId) {
      const { data: existente } = await supabase
        .from('assessment_links')
        .select('token_uuid, uses_count, max_uses')
        .eq('assessment_id', assessmentId)
        .eq('employee_id', employeeId)
        .eq('is_active', true)
        .gt('expires_at', new Date().toISOString())
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (existente && (existente.uses_count ?? 0) < (existente.max_uses ?? maxUses)) {
        return NextResponse.json({ tokenUuid: existente.token_uuid, reused: true });
      }
    }

    const { data, error } = await supabase
      .from('assessment_links')
      .insert({
        assessment_id: assessmentId,
        employee_id: employeeId || null,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        max_uses: maxUses,
        is_active: true,
      })
      .select('token_uuid')
      .single();

    if (error || !data) {
      console.error('[generate-link]', error);
      return NextResponse.json({ error: 'Erro ao gerar link' }, { status: 500 });
    }

    return NextResponse.json({ tokenUuid: data.token_uuid });
  } catch (err) {
    console.error('[generate-link] unexpected:', err);
    return NextResponse.json({ error: 'Erro inesperado' }, { status: 500 });
  }
}
