import { NextRequest, NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

// Link genérico (sem colaborador) é compartilhado por todos; por isso o limite de usos é só uma folga técnica.
const LINK_GENERICO_MAX_USOS = 999;

const normalizarNome = (s: string) =>
  s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/\s+/g, ' ').trim();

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

  // ── Resolve assessment via assessment_links.token_uuid (fluxo normal) ────
  let assessmentId: string = token;
  let linkId: string | null = null;

  const { data: link } = await supabase
    .from('assessment_links')
    .select('id, assessment_id, expires_at, is_active, max_uses, uses_count, employee_id')
    .eq('token_uuid', token)
    .maybeSingle();

  if (link) {
    // Validações estáticas do link (não dependem de concorrência)
    if (!link.is_active) {
      return NextResponse.json({ error: 'Link desativado' }, { status: 403 });
    }
    if (new Date(link.expires_at) < new Date()) {
      return NextResponse.json({ error: 'Link expirado' }, { status: 403 });
    }
    assessmentId = link.assessment_id;
    linkId = link.id;
  }
  // Se não achou pelo token_uuid, trata token como id direto da avaliação (compatibilidade)

  // ── Busca avaliação com questões e respostas corretas ─────────────────────
  const { data, error } = await supabase
    .from('assessments')
    .select('*, assessment_questions(*)')
    .eq('id', assessmentId)
    .eq('status', 'Ativa')
    .maybeSingle();

  if (error || !data) {
    console.error('[submit] assessment not found:', { assessmentId, error });
    return NextResponse.json({ error: 'Avaliação não encontrada' }, { status: 404 });
  }

  // ── Calcula score ─────────────────────────────────────────────────────────
  const questions: any[] = data.assessment_questions || [];
  const totalQuestions = questions.length;
  let correctCount = 0;

  for (const q of questions) {
    const userAnswer = answers[q.id];
    if (typeof userAnswer === 'number' && userAnswer === q.correct_index) {
      correctCount++;
    }
  }

  const minScore: number = data.min_score_percent ?? 80;
  const score = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const passed = score >= minScore;

  // ── Soma o uso do link com trava no banco (FOR UPDATE + confere o limite antes de somar) ──
  // Sem plano B: se o banco não conseguir travar e contar, a prova NÃO é aceita (evita passar do limite).
  let usoContabilizado = false;
  let tentativa: number | null = null;
  if (linkId) {
    const { data: usesData, error: usesErr } = await supabase.rpc('increment_assessment_uses', {
      p_link_id: linkId,
    });
    if (usesErr) {
      console.error('[submit] rpc increment_assessment_uses falhou:', usesErr.message);
      return NextResponse.json(
        { error: 'Não foi possível validar o limite de tentativas. Tente novamente em instantes.' },
        { status: 503 }
      );
    }
    const result = Array.isArray(usesData) ? usesData[0] : usesData;
    if (!result || result.limit_reached) {
      const desativado = result?.is_active_val === false;
      return NextResponse.json(
        { error: desativado ? 'Link desativado' : 'Limite de usos atingido' },
        { status: 403 }
      );
    }
    usoContabilizado = true;
    tentativa = typeof result.new_count === 'number' ? result.new_count : null;
  }

  // ── Identifica o colaborador ──────────────────────────────────────────────
  // Link individual: o colaborador já vem no link. Link genérico (ou prova aberta pelo código):
  // procura pelo nome informado e só aceita se houver UM colaborador com esse nome (sem chute).
  let employeeId: string | null = link?.employee_id ?? null;
  if (!employeeId) {
    try {
      const alvo = normalizarNome(employeeName);
      const { data: emps } = await supabase.from('employees').select('id, name');
      const iguais = (emps ?? []).filter((e: { id: string; name: string }) => normalizarNome(e.name) === alvo);
      if (iguais.length === 1) employeeId = iguais[0].id;
      else console.warn('[submit] colaborador não identificado pelo nome', { encontrados: iguais.length });
    } catch (matchErr) {
      console.error('[submit] erro ao identificar colaborador:', matchErr);
    }
  }

  // ── Garante um link_id para inserir em responses ──────────────────────────
  if (!linkId) {
    const { data: existingLink } = await supabase
      .from('assessment_links')
      .select('id')
      .eq('assessment_id', data.id)
      .eq('is_active', true)
      .is('employee_id', null) // nunca anexa a resposta ao link individual de outro colaborador
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (existingLink) {
      linkId = existingLink.id;
    } else {
      const { data: newLink } = await supabase
        .from('assessment_links')
        .insert({
          assessment_id: data.id,
          expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
          max_uses: LINK_GENERICO_MAX_USOS,
        })
        .select('id')
        .single();
      linkId = newLink?.id ?? null;
    }
  }

  // ── Insere a resposta — se não gravar, devolve o uso e NÃO atualiza o treinamento ──
  const db = supabase;
  const desfazerUso = async () => {
    if (usoContabilizado && link?.id) {
      const { error: relErr } = await db.rpc('release_assessment_use', { p_link_id: link.id });
      if (relErr) console.error('[submit] não foi possível devolver o uso do link:', relErr.message);
    }
  };

  if (!linkId) {
    await desfazerUso();
    return NextResponse.json(
      { error: 'Não foi possível registrar a prova. Tente novamente.' },
      { status: 500 }
    );
  }

  const { error: respErr } = await supabase
    .from('responses')
    .insert({
      link_id: linkId,
      employee_id: employeeId,
      attempt_number: tentativa ?? 1,
      score_percent: score,
      status: passed ? 'Entregue' : 'Reprovado',
      answers,
      completed_at: new Date().toISOString(),
      employee_cpf: employeeCpf || null,
      employee_signature: signature || null,
    });
  if (respErr) {
    console.error('[submit] responses insert ERROR:', JSON.stringify(respErr));
    await desfazerUso();
    return NextResponse.json(
      { error: 'Não foi possível registrar a prova. Tente novamente.' },
      { status: 500 }
    );
  }

  // ── Atualiza trainings (aprovado → Certificado, reprovado → compliance_rate) ──
  let trainingAtualizado = false;
  if (data.procedure_code && employeeId) {
    try {
      const { data: proc } = await supabase
        .from('procedures')
        .select('id, validity_months')
        .eq('code', data.procedure_code)
        .maybeSingle();

      if (proc) {
        // CRITICAL: sempre filtra por employee_id para não sobrescrever o treinamento de outra pessoa
        const today = new Date();
        const completionDate = today.toISOString().split('T')[0];

        let updErr: { message: string } | null = null;
        if (passed) {
          const validityDate = new Date(today);
          validityDate.setMonth(validityDate.getMonth() + (proc.validity_months || 12));
          const r = await supabase
            .from('trainings')
            .update({
              status: 'Certificado',
              completion_date: completionDate,
              validity_date: validityDate.toISOString().split('T')[0],
              compliance_rate: score,
            })
            .eq('procedure_id', proc.id)
            .eq('employee_id', employeeId)
            .select('id');
          updErr = r.error;
          trainingAtualizado = !r.error && (r.data?.length ?? 0) > 0;
        } else {
          // Reprovado: registra tentativa, score e define validity_date = completion_date
          // O trigger calcula status a partir de validity_date:
          //   validity_date <= CURRENT_DATE + 60 dias → 'Reciclar'
          // Ao definir validity_date == completion_date (hoje), o trigger produz 'Reciclar'
          // sem recalcular validity_date (que só é recalculada quando é NULL).
          const r = await supabase
            .from('trainings')
            .update({
              compliance_rate: score,
              completion_date: completionDate,
              validity_date: completionDate, // mesmo dia → trigger → 'Reciclar'
            })
            .eq('procedure_id', proc.id)
            .eq('employee_id', employeeId)
            .select('id');
          updErr = r.error;
          trainingAtualizado = !r.error && (r.data?.length ?? 0) > 0;
        }
        if (updErr) console.error('[submit] trainings update ERROR:', updErr.message);
        else if (!trainingAtualizado) console.warn('[submit] colaborador sem registro de treinamento para este procedimento', { employeeId, code: data.procedure_code });
      }
    } catch (updateErr) {
      console.error('[submit] trainings update:', updateErr);
    }
  }

  return NextResponse.json({
    passed,
    score,
    minScore,
    correctCount,
    totalQuestions,
    attempt: tentativa,
    trainingUpdated: trainingAtualizado,
  });
}
