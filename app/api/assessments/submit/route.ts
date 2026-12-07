import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(req: NextRequest) {
  let body: {
    token: string;
    answers: Record<string, number>;
    employeeName: string;
    employeeCpf?: string;
    signature: string;
  };

  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 });
  }

  const { token, answers, employeeName, employeeCpf, signature } = body;

  if (!token || !answers || !employeeName) {
    return NextResponse.json({ error: 'Missing required fields' }, { status: 400 });
  }

  // ── Mock mode quando Supabase não configurado ─────────────────────────────
  if (!supabase) {
    const totalQuestions = Object.keys(answers).length || 10;
    const correctCount = Math.round(totalQuestions * 0.85);
    const score = Math.round((correctCount / totalQuestions) * 100);
    const minScore = 80;
    return NextResponse.json({
      passed: score >= minScore,
      score,
      minScore,
      correctCount,
      totalQuestions,
      source: 'mock',
    });
  }

  // ── Correção e gravação no banco (uma transação só) ───────────────────────
  // A função confere o link, corrige com o gabarito (que nunca sai do banco),
  // conta a tentativa com trava, grava a resposta e atualiza o treinamento.
  const { data, error } = await supabase.rpc('prova_enviar', {
    p_token: token,
    p_respostas: answers,
    p_nome: employeeName,
    p_cpf: employeeCpf ?? null,
    p_assinatura: signature ?? null,
  });

  if (error || !data) {
    console.error('[submit] prova_enviar:', error?.message);
    return NextResponse.json(
      { error: 'Não foi possível registrar a prova. Tente novamente.' },
      { status: 500 }
    );
  }
  if (data.erro) {
    return NextResponse.json({ error: data.erro }, { status: data.http ?? 400 });
  }
  return NextResponse.json(data);
}
