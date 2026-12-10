import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { MatrizDados, MatrizDoc, MatrizRegistro, MatrizRegra } from '@/lib/matriz-documentos';
import type { SstProgram, DocControlInput } from '@/types';
import { nivelNoModulo, type Acesso } from '@/lib/acesso';
import { TABELA_ESCRITA } from '@/lib/acesso-tabelas';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// ─── Guarda de edição (aviso na tela) ───────────────────────────────────────
// Quem manda é o banco (RLS). Esta guarda só impede que um "salvar" de quem está em modo
// Somente visualização pareça ter dado certo: o banco, ao negar um UPDATE/DELETE, responde
// "0 linhas" sem erro, e a tela ficaria mostrando um dado que não foi gravado.
let acessoAtual: Acesso | null = null;

/** Chamado pelo porteiro do portal quando a pessoa entra/sai ou o Administrador muda o acesso. */
export function definirAcessoAtual(a: Acesso | null) {
  acessoAtual = a;
}

export function podeEscreverNaTabela(tabela: string): boolean {
  if (!acessoAtual) return true; // sem sessão (rotas do servidor, links públicos): o banco decide
  const modulos = TABELA_ESCRITA[tabela];
  if (!modulos) return true; // tabela fora do mapa: o banco decide
  return modulos.some((m) => nivelNoModulo(acessoAtual as Acesso, m) === 'editar');
}

export const MSG_SOMENTE_LEITURA = 'Somente visualização: você não tem permissão para alterar dados neste módulo.';

function respostaBloqueada() {
  const resultado = {
    data: null, count: null, status: 403, statusText: 'Forbidden',
    error: { message: MSG_SOMENTE_LEITURA, details: '', hint: '', code: '42501', name: 'PostgrestError' },
  };
  // Imita o construtor de consultas: aceita .select().single().eq()... e vira a resposta no await
  const cadeia: unknown = new Proxy(function () {}, {
    get(_alvo, prop) {
      if (prop === 'then') return (ok: (v: unknown) => unknown, nok?: (e: unknown) => unknown) => Promise.resolve(resultado).then(ok, nok);
      return () => cadeia;
    },
    apply() { return cadeia; },
  });
  return cadeia;
}

const OPERACOES_ESCRITA = new Set(['insert', 'update', 'upsert', 'delete']);

function comGuardaDeEdicao(cliente: SupabaseClient): SupabaseClient {
  return new Proxy(cliente, {
    get(alvo, prop) {
      const valor = Reflect.get(alvo, prop);
      if (prop === 'from') {
        return (tabela: string) => {
          const consulta = alvo.from(tabela);
          if (podeEscreverNaTabela(tabela)) return consulta;
          return new Proxy(consulta, {
            get(q, p) {
              if (typeof p === 'string' && OPERACOES_ESCRITA.has(p)) return () => respostaBloqueada();
              const v = Reflect.get(q, p);
              return typeof v === 'function' ? v.bind(q) : v;
            },
          });
        };
      }
      return typeof valor === 'function' ? valor.bind(alvo) : valor;
    },
  });
}

/** fetch para as rotas /api/* protegidas: anexa o token de login do usuário. */
export async function fetchAutenticado(input: string, init: RequestInit = {}): Promise<Response> {
  const headers = new Headers(init.headers);
  try {
    const { data } = (await supabase?.auth.getSession()) ?? { data: null };
    const token = data?.session?.access_token;
    if (token) headers.set('Authorization', `Bearer ${token}`);
  } catch { /* sem sessão: a rota responde 401 */ }
  return fetch(input, { ...init, headers });
}

// Cliente ÚNICO do portal: todas as telas usam este mesmo cliente, para que a
// sessão de login (e-mail/senha) valha em qualquer parte do app.
export const supabase = (supabaseUrl && supabaseAnonKey)
  ? comGuardaDeEdicao(createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: false,
        storageKey: 'tiger-sgi-auth',
      },
    }))
  : null;

/** Mesmo cliente de `supabase`, já sem o `null` (para telas que sempre rodam com o banco configurado). */
export function clienteSupabase(): SupabaseClient {
  if (!supabase) throw new Error('Supabase não configurado');
  return supabase;
}

export const isSupabaseConfigured = Boolean(supabaseUrl && supabaseAnonKey);

// ─── Helpers tipados ────────────────────────────────────────────────────────

export async function fetchProcedures() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('procedures')
    .select('*, sector_procedure_matrix(sector)')
    .order('code');
  if (error) { console.error('fetchProcedures:', error); return null; }
  return data;
}

export async function fetchTrainingRecords() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('trainings')
    .select(`
      *,
      employees (id, name, role, sector, email, avatar_url),
      procedures (id, code, revision, name, sector, hours, program_content)
    `)
    // NULLs last: Pendente fica no fim, vencidos/reciclar primeiro
    .order('validity_date', { ascending: true, nullsFirst: false });
  if (error) { console.error('fetchTrainingRecords:', error); return null; }
  return data;
}

export async function fetchDashboardMetrics() {
  if (!supabase) return null;
  const today = new Date().toISOString().split('T')[0];
  const in60 = new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

  const [active, expiring, expired] = await Promise.all([
    supabase.from('trainings').select('id', { count: 'exact', head: true }).eq('status', 'Certificado'),
    supabase.from('trainings').select('id', { count: 'exact', head: true }).eq('status', 'Reciclar'),
    supabase.from('trainings').select('id', { count: 'exact', head: true }).eq('status', 'Vencido'),
  ]);

  const total = (active.count || 0) + (expiring.count || 0) + (expired.count || 0);
  const compliance = total > 0 ? Math.round(((active.count || 0) / total) * 1000) / 10 : 100;

  return {
    generalCompliance: compliance,
    activeCertifications: active.count || 0,
    expiringIn60Days: expiring.count || 0,
    expiredDocuments: expired.count || 0,
  };
}

export async function fetchSectorChartData() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('trainings')
    .select('status, employees(sector)');
  if (error || !data) return null;

  const map: Record<string, { certificados: number; falhas: number }> = {};
  for (const row of data as any[]) {
    const sector = row.employees?.sector || 'Outros';
    if (!map[sector]) map[sector] = { certificados: 0, falhas: 0 };
    if (row.status === 'Certificado') map[sector].certificados++;
    else map[sector].falhas++;
  }
  return Object.entries(map).map(([sector, v]) => ({ sector, ...v }));
}

export async function insertTraining(payload: {
  employee_id: string;
  procedure_id: string;
  completion_date: string;
  validity_date: string;
  compliance_rate: number;
  instructor?: string;
}) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('trainings')
    .insert({ ...payload, status: 'Certificado' })
    .select()
    .single();
  if (error) { console.error('insertTraining:', error); return null; }
  return data;
}

/**
 * Gera (ou reaproveita) o link público da prova. Roda no navegador de quem está logado:
 * o banco só deixa quem edita Treinamentos criar o link. Só avaliação aprovada (Ativa) tem link.
 */
export async function gerarLinkProva(
  assessmentId: string,
  employeeId?: string | null
): Promise<{ tokenUuid: string; reused?: boolean } | { erro: string }> {
  if (!supabase) {
    // Sem Supabase configurado (modo de demonstração): link de mentira para testes
    return { tokenUuid: `mock-${assessmentId.slice(0, 8)}-${Date.now()}` };
  }

  const { data: avaliacao, error: avErr } = await supabase
    .from('assessments')
    .select('id, status, max_attempts')
    .eq('id', assessmentId)
    .maybeSingle();
  if (avErr) { console.error('gerarLinkProva:', avErr); return { erro: 'Erro ao gerar link' }; }
  if (!avaliacao) return { erro: 'Avaliação não encontrada' };
  if (avaliacao.status !== 'Ativa') return { erro: 'Aprove a avaliação antes de gerar links' };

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
      return { tokenUuid: existente.token_uuid, reused: true };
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
  if (error || !data) { console.error('gerarLinkProva:', error); return { erro: 'Erro ao gerar link' }; }
  return { tokenUuid: data.token_uuid };
}

// ─── Employees ──────────────────────────────────────────────────────────────

export async function fetchEmployees() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('employees')
    .select('*')
    .order('name');
  if (error) { console.error('fetchEmployees:', error); return null; }
  return data;
}

export async function upsertEmployee(payload: {
  id?: string;
  name: string;
  role: string;
  sector: string;
  email: string;
  phone?: string;
  cpf_masked?: string;
  admission_date?: string;
  status?: string;
}) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('employees')
    .upsert({
      ...payload,
      admission_date: payload.admission_date || new Date().toISOString().split('T')[0],
      status: payload.status || 'Ativo',
    }, { onConflict: 'id' })
    .select()
    .single();
  if (error) { console.error('upsertEmployee:', error); return null; }
  return data;
}

export async function deleteEmployee(id: string) {
  if (!supabase) return false;
  const { error } = await supabase.from('employees').delete().eq('id', id);
  if (error) { console.error('deleteEmployee:', error); return false; }
  return true;
}

// ─── Auto-Matriz: gera registros pendentes ao cadastrar colaborador ─────────

export async function autoGenerateMatrixForEmployee(employeeId: string, sector: string) {
  if (!supabase) return { count: 0 };

  // 1. Busca todos os procedimentos obrigatórios para o setor
  const { data: matrix, error: matrixError } = await supabase
    .from('sector_procedure_matrix')
    .select('procedure_id')
    .eq('sector', sector);

  if (matrixError || !matrix || matrix.length === 0) {
    console.warn('autoGenerateMatrixForEmployee: sem procedimentos para setor', sector, matrixError);
    return { count: 0 };
  }

  // 2. Verifica quais treinamentos o colaborador já tem (evita duplicatas)
  const procedureIds = matrix.map((m: any) => m.procedure_id);
  const { data: existing } = await supabase
    .from('trainings')
    .select('procedure_id')
    .eq('employee_id', employeeId)
    .in('procedure_id', procedureIds);

  const existingIds = new Set((existing || []).map((t: any) => t.procedure_id));
  const missing = procedureIds.filter((id: string) => !existingIds.has(id));

  if (missing.length === 0) return { count: 0 };

  // 3. Insere registros pendentes — datas NULL (migração 20261016 tornou colunas nullable)
  // O trigger calcula_training_validity preserva status='Pendente' quando completion_date IS NULL.
  const records = missing.map((procedure_id: string) => ({
    employee_id: employeeId,
    procedure_id,
    status: 'Pendente',
    completion_date: null,
    validity_date: null,
    compliance_rate: 0,
  }));

  const { data: inserted, error: insertError } = await supabase
    .from('trainings')
    .insert(records)
    .select('id');

  if (insertError) {
    console.error('autoGenerateMatrixForEmployee insert error:', insertError);
    return { count: 0 };
  }

  return { count: inserted?.length ?? 0 };
}

export async function fetchAssessmentByProcedureCode(procedureCode: string) {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('assessments')
    .select('*, assessment_questions(*)')
    .eq('procedure_code', procedureCode)
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) { console.error('fetchAssessmentByProcedureCode:', error); return null; }
  return data;
}

export async function fetchLatestAssessment() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('assessments')
    .select('*, assessment_questions(*)')
    .eq('status', 'Ativa')
    .order('created_at', { ascending: false })
    .limit(1)
    .maybeSingle();
  if (error) { console.error('fetchLatestAssessment:', error); return null; }
  return data;
}

export async function fetchRespondentsByAssessment(assessmentId: string) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('assessment_links')
    .select('*, employees(name, role, sector, avatar_url)')
    .eq('assessment_id', assessmentId)
    .order('created_at', { ascending: false });
  if (error) { console.error('fetchRespondentsByAssessment:', error); return []; }
  return data || [];
}

export async function saveProcedure(data: {
  code: string; revision?: string; name: string; description: string;
  hours: string; validityMonths: string;
  criticality: string; sectors: string[];
  file?: File;
  // Controle documental
  docType?: string;
  docLastRevisionDate?: string;
  docRevisionMonths?: number;
  docResponsible?: string;
}) {
  if (!supabase) return { error: 'not configured' };

  // Upload do PDF para o Storage antes de inserir o registro
  let fileUrl: string | null = null;
  if (data.file) {
    const ext = data.file.name.split('.').pop() || 'pdf';
    const safeName = data.code.replace(/[^a-zA-Z0-9-]/g, '_');
    const path = `procedures/${safeName}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('procedure-docs')
      .upload(path, data.file, { upsert: true, contentType: data.file.type || 'application/pdf' });
    if (!uploadError) {
      const { data: urlData } = supabase.storage
        .from('procedure-docs')
        .getPublicUrl(path);
      fileUrl = urlData.publicUrl;
    } else {
      console.warn('saveProcedure: upload falhou, procedimento será salvo sem arquivo', uploadError);
    }
  }

  const { data: proc, error } = await supabase
    .from('procedures')
    .insert({
      code: data.code,
      revision: data.revision || 'R00',
      name: data.name,
      description: data.description,
      hours: parseInt(data.hours) || 0,
      validity_months: parseInt(data.validityMonths),
      criticality: data.criticality,
      file_url: fileUrl,
      status: 'Ativo',
      // Controle documental
      doc_type: data.docType || 'Procedimento',
      doc_last_revision_date: data.docLastRevisionDate || null,
      doc_revision_months: data.docRevisionMonths ?? 36,
      doc_responsible: data.docResponsible || null,
    })
    .select('id').single();
  if (error || !proc) return { error };
  if (data.sectors.length > 0) {
    await supabase.from('sector_procedure_matrix')
      .insert(data.sectors.map(sector => ({ sector, procedure_id: proc.id })));
  }
  return { id: proc.id };
}

// ─── Assessments (banco completo) ───────────────────────────────────────────

export async function fetchAllAssessments() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('assessments')
    .select('*, assessment_questions(*)')
    .order('created_at', { ascending: false });
  if (error) { console.error('fetchAllAssessments:', error); return null; }
  return data;
}

export async function saveAssessmentDraft(payload: {
  procedure_code: string;
  title: string;
  questions: Array<{
    question: string;
    options: string[];
    correct_index: number;
    explanation: string;
  }>;
}) {
  if (!supabase) return null;
  const { data: asmnt, error } = await supabase
    .from('assessments')
    .insert({
      code: `AVAL-${payload.procedure_code}`,
      procedure_code: payload.procedure_code,
      title: payload.title,
      status: 'Rascunho',
      min_score_percent: 80,
      duration_minutes: 20,
      max_attempts: 2,
    })
    .select('id')
    .single();
  if (error || !asmnt) { console.error('saveAssessmentDraft:', error); return null; }
  if (payload.questions.length > 0) {
    const qRecords = payload.questions.map((q) => ({
      assessment_id: asmnt.id,
      question: q.question,
      options: q.options,
      correct_index: q.correct_index,
      explanation: q.explanation,
    }));
    const { error: qErr } = await supabase.from('assessment_questions').insert(qRecords);
    if (qErr) console.error('saveAssessmentDraft questions:', qErr);
  }
  return asmnt.id as string;
}

export async function updateAssessmentStatus(id: string, status: 'Ativa' | 'Rascunho' | 'Encerrada') {
  if (!supabase) return false;
  const { error } = await supabase.from('assessments').update({ status }).eq('id', id);
  if (error) { console.error('updateAssessmentStatus:', error); return false; }
  return true;
}

export async function deleteAssessment(id: string) {
  if (!supabase) return false;
  // Questions are deleted via ON DELETE CASCADE on assessment_id FK
  const { error } = await supabase.from('assessments').delete().eq('id', id);
  if (error) { console.error('deleteAssessment:', error); return false; }
  return true;
}

// ─── Auto-Matriz: ao ativar prova, cria registros pendentes para colaboradores ─
// Inverso de autoGenerateMatrixForEmployee: dado um procedimento + setores,
// garante que todos os colaboradores desses setores tenham um registro na trainings.
// ─── Sync: garante que todos os colaboradores têm registros para procedimentos ativos ─
export async function syncMatrixForAllActiveProcedures(): Promise<{ total: number }> {
  if (!supabase) return { total: 0 };

  // Busca todos os procedimentos ativos com seus setores
  const { data: procs, error: procError } = await supabase
    .from('procedures')
    .select('id, sector_procedure_matrix(sector)')
    .eq('status', 'Ativo');

  if (procError || !procs || procs.length === 0) return { total: 0 };

  let total = 0;
  for (const proc of procs as any[]) {
    const sectors: string[] = (proc.sector_procedure_matrix || []).map((s: any) => s.sector);
    if (sectors.length === 0) continue;
    const { count } = await autoGenerateMatrixForProcedure(proc.id, sectors);
    total += count;
  }
  return { total };
}

export async function autoGenerateMatrixForProcedure(
  procedureId: string,
  sectors: string[]
): Promise<{ count: number }> {
  if (!supabase || !procedureId || sectors.length === 0) return { count: 0 };

  // 1. Busca todos os colaboradores dos setores afetados
  const { data: empData, error: empError } = await supabase
    .from('employees')
    .select('id')
    .in('sector', sectors);

  if (empError || !empData || empData.length === 0) {
    console.warn('autoGenerateMatrixForProcedure: sem colaboradores nos setores', sectors, empError);
    return { count: 0 };
  }

  const employeeIds = empData.map((e: any) => e.id as string);

  // 2. Verifica quais já têm registro para este procedimento (evita duplicatas)
  const { data: existing } = await supabase
    .from('trainings')
    .select('employee_id')
    .eq('procedure_id', procedureId)
    .in('employee_id', employeeIds);

  const existingSet = new Set((existing || []).map((t: any) => t.employee_id as string));
  const missing = employeeIds.filter((eid) => !existingSet.has(eid));

  if (missing.length === 0) return { count: 0 };

  // 3. Insere registros pendentes — datas NULL (migração 20261016 tornou colunas nullable)
  // O trigger preserva status='Pendente' quando completion_date IS NULL.
  const records = missing.map((employee_id) => ({
    employee_id,
    procedure_id: procedureId,
    status: 'Pendente',
    completion_date: null,
    validity_date: null,
    compliance_rate: 0,
  }));

  const { data: inserted, error: insertError } = await supabase
    .from('trainings')
    .insert(records)
    .select('id');

  if (insertError) {
    console.error('autoGenerateMatrixForProcedure insert error:', insertError);
    return { count: 0 };
  }

  return { count: inserted?.length ?? 0 };
}

// ─── Normative Certifications ────────────────────────────────────────────────

export interface NormativeCertRow {
  id: string;
  employee_name: string;
  employee_cpf: string | null;
  sector: string;
  training_name: string;
  training_code: string | null;
  completion_date: string;
  validity_date: string;
  days_remaining: number;
  hours: number;
  provider: string | null;
  status: string;
  certificate_hash: string | null;
  certificate_file_url: string | null;
  created_at: string;
}

export async function fetchNormativeCerts(): Promise<NormativeCertRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('normative_certs')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) { console.error('fetchNormativeCerts:', error); return []; }
  return (data ?? []) as NormativeCertRow[];
}

// ─── Compliance Snapshots (histórico real de conformidade) ────────────────────
// Um snapshot por dia, gravado pelo banco (função registrar_snapshot_conformidade + pg_cron às 23:55 de Brasília).
// O app só pede para registrar o do dia ao carregar e envia o Score Global (calculado no app) para a coluna overall_score.

/** Data de hoje no fuso de Brasília (AAAA-MM-DD): o dia do snapshot vira à meia-noite daqui, não à do UTC. */
export function hojeSP(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

const diasEntre = (a: string, b: string) =>
  Math.round((Date.parse(`${a}T00:00:00Z`) - Date.parse(`${b}T00:00:00Z`)) / 86400000);

/** Variação do índice de conformidade de treinamentos em relação a um snapshot anterior real. */
export interface ComplianceDelta {
  delta: number;   // pontos percentuais (hoje − referência)
  since: string;   // AAAA-MM-DD do snapshot usado como referência
  days: number;    // dias entre a referência e hoje
}

/** Registra (ou atualiza) o snapshot de hoje — o banco calcula os números a partir de `trainings`. */
export async function saveComplianceSnapshot(): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.rpc('registrar_snapshot_conformidade');
  if (error) console.error('saveComplianceSnapshot:', error.message);
}

/** Grava o Score Global de hoje (média dos módulos) no snapshot do dia. */
export async function saveOverallScore(score: number): Promise<void> {
  if (!supabase) return;
  const { error } = await supabase.rpc('registrar_score_global', { p_score: score });
  if (error) console.error('saveOverallScore:', error.message);
}

/**
 * Compara o índice de hoje com o snapshot de ~30 dias atrás; se o histórico ainda é mais curto,
 * usa o snapshot válido mais antigo. Sem snapshot anterior válido → null (nunca inventa número).
 * Snapshot sem nenhum treinamento na base (0 certificados/reciclar/vencidos) não conta: o índice nem existia.
 */
export async function fetchComplianceDelta(atual: number): Promise<ComplianceDelta | null> {
  if (!supabase) return null;
  const hoje = hojeSP();
  const { data, error } = await supabase
    .from('compliance_snapshots')
    .select('snapshot_date, general_compliance, active_certifications, expiring_in_60_days, expired_documents')
    .lt('snapshot_date', hoje)
    .order('snapshot_date', { ascending: true });
  if (error || !data) return null;

  const validos = data.filter(
    (r: any) => (r.active_certifications ?? 0) + (r.expiring_in_60_days ?? 0) + (r.expired_documents ?? 0) > 0
  );
  if (validos.length === 0) return null;

  const alvo = new Date(Date.parse(`${hoje}T00:00:00Z`) - 30 * 86400000).toISOString().slice(0, 10);
  const ref = [...validos].reverse().find((r: any) => r.snapshot_date <= alvo) ?? validos[0];
  return {
    delta: Math.round((atual - Number(ref.general_compliance)) * 10) / 10,
    since: ref.snapshot_date as string,
    days: diasEntre(hoje, ref.snapshot_date as string),
  };
}

/** Matriz de Documentos (FOR-TR-SMS-005-01): dados para o Score Global e os alertas. null = não conseguiu carregar. */
export async function fetchMatrizDados(): Promise<MatrizDados | null> {
  if (!supabase) return null;
  const [d, r, m] = await Promise.all([
    supabase.from('matriz_documentos').select('*').order('categoria').order('ordem').range(0, 4999),
    supabase.from('matriz_registros_externos').select('*').order('ordem').range(0, 1999),
    supabase.from('matriz_metodologia').select('*').order('ordem'),
  ]);
  const err = d.error ?? r.error ?? m.error;
  if (err) { console.error('fetchMatrizDados:', err.message); return null; }
  return {
    docs: (d.data ?? []) as MatrizDoc[],
    registros: (r.data ?? []) as MatrizRegistro[],
    regras: (m.data ?? []) as MatrizRegra[],
  };
}

/** Programas SST (PGR, PCMSO, PPR, laudos...): alimentam o módulo "Programas SST" do Score Global e os alertas. null = não conseguiu carregar. */
export async function fetchSstProgramas(): Promise<SstProgram[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase.from('sst_programs').select('*').order('name').range(0, 1999);
  if (error) { console.error('fetchSstProgramas:', error.message); return null; }
  return (data ?? []) as SstProgram[];
}

/** Histórico do Score Global (um ponto por dia em que o app gravou o score). */
export async function fetchComplianceTrend(days = 90): Promise<{ date: string; score: number }[]> {
  if (!supabase) return [];
  const since = new Date(Date.parse(`${hojeSP()}T00:00:00Z`) - days * 86400000).toISOString().slice(0, 10);
  const { data } = await supabase
    .from('compliance_snapshots')
    .select('snapshot_date, overall_score')
    .gte('snapshot_date', since)
    .not('overall_score', 'is', null)
    .order('snapshot_date', { ascending: true });
  return (data ?? []).map((r: any) => ({ date: r.snapshot_date as string, score: Number(r.overall_score) }));
}

// ─── Assessment History (tentativas por colaborador) ──────────────────────────

export interface AssessmentAttempt {
  id: string;
  score: number;
  passed: boolean;
  status: 'Entregue' | 'Reprovado' | string;
  completedAt: string | null;
  procedureCode: string;
  assessmentTitle: string;
  minScore: number;
}

export async function fetchAssessmentHistory(
  employeeId: string,
  procedureCode?: string
): Promise<AssessmentAttempt[]> {
  if (!supabase) return [];

  // 1. Busca links do colaborador (com dados da avaliação)
  const { data: links, error: linksErr } = await supabase
    .from('assessment_links')
    .select('id, assessment_id, assessments(procedure_code, title, min_score_percent)')
    .eq('employee_id', employeeId);

  if (linksErr || !links || links.length === 0) return [];

  // 2. Filtra por procedimento se especificado
  const filteredLinks = procedureCode
    ? links.filter((l: any) => l.assessments?.procedure_code === procedureCode)
    : links;

  if (filteredLinks.length === 0) return [];

  const linkIds = filteredLinks.map((l: any) => l.id as string);

  // 3. Busca respostas para esses links
  const { data: responses, error: respErr } = await supabase
    .from('responses')
    .select('id, link_id, score_percent, status, completed_at')
    .in('link_id', linkIds)
    .order('completed_at', { ascending: false });

  if (respErr || !responses) return [];

  // 4. Mapeia com dados do link
  const linkMap = new Map(filteredLinks.map((l: any) => [l.id as string, l]));

  return responses.map((r: any): AssessmentAttempt => {
    const link = linkMap.get(r.link_id);
    return {
      id: r.id,
      score: r.score_percent ?? 0,
      passed: r.status === 'Entregue',
      status: r.status,
      completedAt: r.completed_at,
      procedureCode: link?.assessments?.procedure_code ?? '',
      assessmentTitle: link?.assessments?.title ?? '',
      minScore: link?.assessments?.min_score_percent ?? 80,
    };
  });
}

/** Returns the permanent file URL on success (null when no file), or false on failure. */
export async function saveNormativeCert(
  cert: Omit<NormativeCertRow, 'created_at'>,
  file?: File,
): Promise<string | null | false> {
  if (!supabase) return false;

  let fileUrl = cert.certificate_file_url;

  // Upload certificate file to Supabase Storage if provided
  if (file) {
    const ext = file.name.split('.').pop() || 'pdf';
    const path = `certs/${cert.id}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('normative-certificates')
      .upload(path, file, { upsert: true });
    if (!uploadError) {
      const { data: urlData } = supabase.storage
        .from('normative-certificates')
        .getPublicUrl(path);
      fileUrl = urlData?.publicUrl ?? fileUrl;
    } else {
      console.warn('saveNormativeCert upload warning:', uploadError.message);
    }
  }

  const row: Omit<NormativeCertRow, 'created_at'> = { ...cert, certificate_file_url: fileUrl };
  const { error } = await supabase.from('normative_certs').upsert(row);
  if (error) { console.error('saveNormativeCert error:', error); return false; }
  return fileUrl; // null when no file — caller distinguishes success (null) from failure (false)
}

// ─── Controle Documental Institucional ──────────────────────────────────────

export async function fetchDocuments() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('doc_control')
    .select('*')
    .order('code', { ascending: true });
  if (error) { console.error('fetchDocuments:', error); return null; }
  return data;
}

export async function updateProcedure(
  id: string,
  data: {
    name?: string;
    revision?: string;
    status?: string;
    criticality?: string;
    docType?: string;
    docLastRevisionDate?: string | null;
    docRevisionMonths?: number;
    docResponsible?: string | null;
    programContent?: string[];
  }
) {
  if (!supabase) return { error: 'Supabase não configurado' };
  const patch: Record<string, any> = {};
  if (data.name !== undefined)               patch.name = data.name;
  if (data.revision !== undefined)           patch.revision = data.revision;
  if (data.status !== undefined)             patch.status = data.status;
  if (data.criticality !== undefined)        patch.criticality = data.criticality;
  if (data.docType !== undefined)            patch.doc_type = data.docType;
  if (data.docLastRevisionDate !== undefined) patch.doc_last_revision_date = data.docLastRevisionDate || null;
  if (data.docRevisionMonths !== undefined)  patch.doc_revision_months = data.docRevisionMonths;
  if (data.docResponsible !== undefined)     patch.doc_responsible = data.docResponsible || null;
  if (data.programContent !== undefined)     patch.program_content = data.programContent.length > 0 ? data.programContent : null;

  const { error } = await supabase.from('procedures').update(patch).eq('id', id);
  return { error: error?.message ?? null };
}

// ─── Histórico de Revisões de Procedimentos ─────────────────────────────────

export interface RevisionHistoryEntry {
  id: string;
  procedure_id: string;
  procedure_code: string;
  revision: string | null;
  revision_date: string | null;
  responsible: string | null;
  notes: string | null;
  changed_by: string | null;
  created_at: string;
}

export async function saveRevisionHistory(data: {
  procedureId: string;
  procedureCode: string;
  revision?: string;
  revisionDate?: string | null;
  responsible?: string | null;
  notes?: string;
  changedBy?: string | null;
}) {
  if (!supabase) return false;
  const { error } = await supabase.from('procedure_revision_history').insert({
    procedure_id: data.procedureId,
    procedure_code: data.procedureCode,
    revision: data.revision || null,
    revision_date: data.revisionDate || null,
    responsible: data.responsible || null,
    notes: data.notes || null,
    changed_by: data.changedBy ?? 'Sistema',
  });
  if (error) { console.error('saveRevisionHistory:', error); return false; }
  return true;
}

export async function fetchRevisionHistory(procedureId: string): Promise<RevisionHistoryEntry[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('procedure_revision_history')
    .select('*')
    .eq('procedure_id', procedureId)
    .order('created_at', { ascending: false });
  if (error) { console.error('fetchRevisionHistory:', error); return []; }
  return (data ?? []) as RevisionHistoryEntry[];
}

/** Envia o arquivo de um documento para o Storage. Devolve a URL, ou null se o envio falhar. */
async function enviarArquivoDocumento(code: string, file: File, nomeUnico: boolean): Promise<string | null> {
  if (!supabase) return null;
  const ext = file.name.split('.').pop() || 'pdf';
  const safeName = code.replace(/[^a-zA-Z0-9-]/g, '_');
  // Ao trocar o arquivo de um documento já cadastrado o nome é novo, para não servir a versão antiga guardada em cache.
  const path = `institutional-docs/${safeName}${nomeUnico ? `-${Date.now()}` : ''}.${ext}`;
  const { error: uploadError } = await supabase.storage
    .from('procedure-docs')
    .upload(path, file, { upsert: true, contentType: file.type || 'application/pdf' });
  if (uploadError) {
    console.warn('enviarArquivoDocumento: upload falhou', uploadError);
    return null;
  }
  const { data: urlData } = supabase.storage.from('procedure-docs').getPublicUrl(path);
  return urlData.publicUrl;
}

/** Campos de ciclo/avisos gravados junto com o documento (a fase é calculada pelo banco) */
function camposCiclo(data: DocControlInput) {
  return {
    entry_lead_days: data.entryLeadDays ?? null,
    alert_days: data.alertDays ?? [],
  };
}

export async function saveDocument(data: DocControlInput & { fileUrl?: string }) {
  if (!supabase) return { error: 'Supabase não configurado' };

  // Upload do arquivo para o Storage
  let fileUrl = data.fileUrl ?? null;
  if (data.file) {
    const url = await enviarArquivoDocumento(data.code, data.file, false);
    if (url) fileUrl = url;
    else console.warn('saveDocument: upload falhou, documento será salvo sem arquivo');
  }

  const { error } = await supabase.from('doc_control').insert({
    code: data.code,
    name: data.name,
    doc_type: data.docType,
    issuing_body: data.issuingBody || null,
    issue_date: data.issueDate || null,
    expiry_date: data.expiryDate || null,
    renewal_months: data.renewalMonths ?? 12,
    responsible: data.responsible || null,
    file_url: fileUrl,
    notes: data.notes || null,
    base: data.base || null,
    ...camposCiclo(data),
  });
  return { error: error?.message ?? null };
}

/**
 * Edita um documento já cadastrado. Sem arquivo novo, o arquivo atual é mantido.
 * O banco recalcula status e fase sozinho (gatilho). Sem permissão, o UPDATE não grava nada e não dá erro,
 * por isso conferimos que 1 linha realmente foi alterada.
 */
export async function updateDocument(id: string, data: DocControlInput): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase não configurado' };

  const patch: Record<string, unknown> = {
    code: data.code,
    name: data.name,
    doc_type: data.docType,
    issuing_body: data.issuingBody || null,
    issue_date: data.issueDate || null,
    expiry_date: data.expiryDate || null,
    renewal_months: data.renewalMonths ?? 12,
    responsible: data.responsible || null,
    notes: data.notes || null,
    base: data.base || null,
    ...camposCiclo(data),
  };

  if (data.file) {
    const url = await enviarArquivoDocumento(data.code, data.file, true);
    if (!url) return { error: 'não foi possível enviar o arquivo — nada foi alterado' };
    patch.file_url = url;
  }

  const { data: linhas, error } = await supabase.from('doc_control').update(patch).eq('id', id).select('id');
  if (error) { console.error('updateDocument:', error); return { error: error.message }; }
  if (!linhas || linhas.length === 0) return { error: 'sem permissão para editar (ou o documento foi excluído)' };
  return { error: null };
}

// ─── Obrigações Legais ───────────────────────────────────────────────────────

export async function fetchLegalObligations() {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('legal_obligations')
    .select('*')
    .order('next_due_date', { ascending: true, nullsFirst: false });
  if (error) { console.error('fetchLegalObligations:', error); return null; }
  return data;
}

/**
 * Exclui uma condicionante (o histórico de realizações dela vai junto, por cascata no banco).
 * O banco só deixa quem pode editar "documentos"; sem permissão o DELETE não apaga nada e não dá erro,
 * por isso conferimos que 1 linha realmente saiu.
 */
export async function deleteLegalObligation(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase não configurado' };
  const { data, error } = await supabase.from('legal_obligations').delete().eq('id', id).select('id');
  if (error) { console.error('deleteLegalObligation:', error); return { error: error.message }; }
  if (!data || data.length === 0) return { error: 'sem permissão para excluir (ou já foi excluída)' };
  return { error: null };
}

/**
 * Exclui um documento/licença. Por cascata no banco: o histórico de renovações vai junto e as condicionantes
 * ligadas a ele ficam sem vínculo (não são apagadas). O arquivo anexado no Storage é mantido.
 */
export async function deleteDocControl(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase não configurado' };
  const { data, error } = await supabase.from('doc_control').delete().eq('id', id).select('id');
  if (error) { console.error('deleteDocControl:', error); return { error: error.message }; }
  if (!data || data.length === 0) return { error: 'sem permissão para excluir (ou já foi excluído)' };
  return { error: null };
}

export async function saveLegalObligation(data: {
  title: string;
  description?: string;
  frequency: string;
  responsible?: string;
  lastDoneDate?: string;
  base?: string;
  docControlId?: string;
  notes?: string;
}) {
  if (!supabase) return { error: 'Supabase não configurado' };
  const { error } = await supabase.from('legal_obligations').insert({
    title: data.title,
    description: data.description || null,
    frequency: data.frequency,
    responsible: data.responsible || null,
    last_done_date: data.lastDoneDate || null,
    base: data.base || null,
    doc_control_id: data.docControlId || null,
    notes: data.notes || null,
  });
  return { error: error?.message ?? null };
}

export async function updateLegalObligationDone(id: string, lastDoneDate: string) {
  if (!supabase) return { error: 'Supabase não configurado' };
  const { error } = await supabase
    .from('legal_obligations')
    .update({ last_done_date: lastDoneDate })
    .eq('id', id);
  return { error: error?.message ?? null };
}

// ─── Realizações de Obrigações (histórico) ───────────────────────────────────

export async function fetchObligationRealizations(obligationId: string) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('obligation_realizations')
    .select('*')
    .eq('obligation_id', obligationId)
    .order('done_date', { ascending: false });
  if (error) { console.error('fetchObligationRealizations:', error); return []; }
  return data ?? [];
}

export async function addObligationRealization(data: {
  obligationId: string;
  doneDate: string;
  notes?: string;
  executionStatus?: string;
  file?: File | null;
}) {
  if (!supabase) return { error: 'Supabase não configurado' };

  let fileUrl: string | null = null;
  let fileName: string | null = null;

  if (data.file) {
    const ext = data.file.name.split('.').pop() || 'pdf';
    const path = `obligation-reports/${data.obligationId}/${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('procedure-docs')
      .upload(path, data.file, { upsert: false, contentType: data.file.type || 'application/pdf' });
    if (!uploadError) {
      const { data: urlData } = supabase.storage.from('procedure-docs').getPublicUrl(path);
      fileUrl = urlData.publicUrl;
      fileName = data.file.name;
    } else {
      console.warn('addObligationRealization: upload falhou', uploadError);
    }
  }

  const { error: insErr } = await supabase.from('obligation_realizations').insert({
    obligation_id: data.obligationId,
    done_date: data.doneDate,
    notes: data.notes || null,
    file_url: fileUrl,
    file_name: fileName,
  });
  if (insErr) return { error: insErr.message };

  if (data.executionStatus) {
    const { error: statusErr } = await supabase
      .from('legal_obligations')
      .update({ execution_status: data.executionStatus })
      .eq('id', data.obligationId);
    if (statusErr) console.warn('addObligationRealization: status update falhou', statusErr);
  }

  return { error: null };
}

export async function updateObligationExecutionStatus(id: string, status: string) {
  if (!supabase) return { error: 'Supabase não configurado' };
  const { error } = await supabase
    .from('legal_obligations')
    .update({ execution_status: status })
    .eq('id', id);
  return { error: error?.message ?? null };
}

// ─── Histórico de Renovações — Controle Documental ──────────────────────────

export async function fetchDocControlRenewals(docControlId: string) {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('doc_control_renewals')
    .select('*')
    .eq('doc_control_id', docControlId)
    .order('event_date', { ascending: false });
  if (error) { console.error('fetchDocControlRenewals:', error); return []; }
  return data ?? [];
}

// ─── NC / CAPA ───────────────────────────────────────────────────────────────

export interface NonConformityRow {
  id: string;
  code: string;
  title: string;
  description: string | null;
  type: string;
  severity: string;
  source: string;
  detected_date: string;
  deadline: string | null;
  status: string;
  responsible: string | null;
  sector: string | null;
  // Checkboxes
  item_qualidade?: boolean | null;
  item_ambiental?: boolean | null;
  item_sso?: boolean | null;
  // Origem específica
  origin?: string | null;
  // Fase 1
  immediate_action: string | null;
  // Fase 2 — Investigação & CAPA
  root_cause: string | null;
  corrective_action: string | null;
  action_responsible?: string | null;
  action_deadline?: string | null;
  risk_review_required?: boolean | null;
  change_management_required?: boolean | null;
  // Follow-up
  action_implemented?: string | null;
  implementation_date?: string | null;
  follow_up_status?: string | null;
  // Ishikawa 6M
  ishikawa_manpower?: string | null;
  ishikawa_environment?: string | null;
  ishikawa_materials?: string | null;
  ishikawa_machinery?: string | null;
  ishikawa_measurement?: string | null;
  ishikawa_methods?: string | null;
  // 5 Porquês
  why1?: string | null;
  why2?: string | null;
  why3?: string | null;
  why4?: string | null;
  why5?: string | null;
  // 5W2H
  w2h_what?: string | null;
  w2h_why?: string | null;
  w2h_where?: string | null;
  w2h_when?: string | null;
  w2h_who?: string | null;
  w2h_how?: string | null;
  w2h_how_much?: string | null;
  // Causa raiz identificada (síntese)
  root_cause_identified?: string | null;
  // Verificação & Eficácia
  effectiveness?: string | null;
  effectiveness_date?: string | null;
  qsms_responsible?: string | null;
  effectiveness_check: string | null;
  // Legado
  preventive_action: string | null;
  closed_date: string | null;
  notes: string | null;
  created_at: string;
  // JSONB column — array of {status, changedAt, note?} entries
  status_history: Array<{ status: string; changedAt: string; note?: string }> | null;

  // Cliente (geral)
  client?: string | null;

  // Campos específicos Clariant
  qns_number?: string | null;
  end_customer?: string | null;
  chemical_product?: string | null;
  origin_location?: string | null;

  // Controle de prazo D1 / D5 / D7
  response_d1?: string | null;
  response_d5?: string | null;
  response_d7?: string | null;
  status_d1?: string | null;
  status_d5?: string | null;
  status_d7?: string | null;

  // URL do DOCX de tratativa (Clariant)
  tratativa_file_url?: string | null;
}

export async function fetchNonConformities(): Promise<NonConformityRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('non_conformities')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) { console.error('fetchNonConformities:', error); return []; }
  return (data ?? []) as NonConformityRow[];
}

export async function saveNonConformity(payload: Omit<NonConformityRow, 'id' | 'created_at'>): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('non_conformities')
    .insert(payload)
    .select('id')
    .single();
  if (error) { console.error('saveNonConformity:', error); return null; }
  return data?.id ?? null;
}

export async function updateNonConformity(id: string, patch: Partial<Omit<NonConformityRow, 'id' | 'created_at'>>): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('non_conformities')
    .update(patch)
    .eq('id', id);
  if (error) { console.error('updateNonConformity:', error); return false; }
  return true;
}

export async function deleteNonConformity(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('non_conformities').delete().eq('id', id);
  if (error) { console.error('deleteNonConformity:', error); return false; }
  return true;
}

// ─── ROI — Registro de Ocorrência Interna ────────────────────────────────────

export interface ROIRow {
  id: string;
  registration_number: number | null;
  serial_number: string | null;
  equipment_desc: string | null;
  recorded_date: string;
  site: string | null;
  local: string | null;
  tema: string | null;
  subtema: string | null;
  setor_responsavel: string | null;
  tipo_processo: boolean;
  tipo_vazamento: boolean;
  tipo_revestimento: boolean;
  tipo_etiquetas: boolean;
  tipo_dano_avaria: boolean;
  tipo_placas: boolean;
  descricao: string | null;
  created_at: string;
}

export async function fetchROIRecords(): Promise<ROIRow[]> {
  if (!supabase) return [];
  const { data, error } = await supabase
    .from('roi_records')
    .select('*')
    .order('recorded_date', { ascending: false });
  if (error) { console.error('fetchROIRecords:', error); return []; }
  return (data ?? []) as ROIRow[];
}

export async function saveROIRecord(
  payload: Omit<ROIRow, 'id' | 'created_at'>
): Promise<string | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('roi_records')
    .insert(payload)
    .select('id')
    .single();
  if (error) { console.error('saveROIRecord:', error); return null; }
  return data?.id ?? null;
}

export async function updateROIRecord(
  id: string,
  patch: Partial<Omit<ROIRow, 'id' | 'created_at'>>
): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase
    .from('roi_records')
    .update(patch)
    .eq('id', id);
  if (error) { console.error('updateROIRecord:', error); return false; }
  return true;
}

export async function deleteROIRecord(id: string): Promise<boolean> {
  if (!supabase) return false;
  const { error } = await supabase.from('roi_records').delete().eq('id', id);
  if (error) { console.error('deleteROIRecord:', error); return false; }
  return true;
}

// Busca equipamentos pelo número de série (autocomplete)
export async function searchEquipmentBySerial(
  query: string,
  limit = 8
): Promise<Array<{ serial_number: string; description: string }>> {
  if (!supabase || !query.trim()) return [];
  const { data, error } = await supabase
    .from('equipment')
    .select('serial_number, description')
    .ilike('serial_number', `%${query}%`)
    .limit(limit);
  if (error) { console.error('searchEquipmentBySerial:', error); return []; }
  return (data ?? []) as Array<{ serial_number: string; description: string }>;
}

// ─── Fim ROI ──────────────────────────────────────────────────────────────────

export async function addDocControlRenewal(data: {
  docControlId: string;
  eventDate: string;
  notes?: string;
  renewalStatus: string;
  file?: File | null;
  /** Só ao concluir a renovação: datas do novo ciclo (o documento volta a contar a partir delas) */
  newIssueDate?: string;
  newExpiryDate?: string;
}) {
  if (!supabase) return { error: 'Supabase não configurado' };

  let fileUrl: string | null = null;
  let fileName: string | null = null;

  if (data.file) {
    const ext = data.file.name.split('.').pop() || 'pdf';
    const path = `doc-renewal-reports/${data.docControlId}/${Date.now()}.${ext}`;
    const { error: uploadError } = await supabase.storage
      .from('procedure-docs')
      .upload(path, data.file, { upsert: false, contentType: data.file.type || 'application/pdf' });
    if (!uploadError) {
      const { data: urlData } = supabase.storage.from('procedure-docs').getPublicUrl(path);
      fileUrl = urlData.publicUrl;
      fileName = data.file.name;
    } else {
      console.warn('addDocControlRenewal: upload falhou', uploadError);
    }
  }

  const novoCiclo = data.renewalStatus === 'Concluído' && Boolean(data.newExpiryDate);
  const fmt = (iso: string) => iso.split('-').reverse().join('/');
  const notaCiclo = novoCiclo
    ? `Novo ciclo: ${data.newIssueDate ? `emissão ${fmt(data.newIssueDate)} · ` : ''}vencimento ${fmt(data.newExpiryDate as string)}`
    : null;
  const notas = [data.notes?.trim(), notaCiclo].filter(Boolean).join('\n') || null;

  const { error: insErr } = await supabase.from('doc_control_renewals').insert({
    doc_control_id: data.docControlId,
    event_date: data.eventDate,
    notes: notas,
    file_url: fileUrl,
    file_name: fileName,
    renewal_status: data.renewalStatus,
  });
  if (insErr) return { error: insErr.message };

  // Atualiza o documento: etapa da renovação e, ao concluir, as datas do novo ciclo
  // (a etapa volta para "Não iniciado" e o banco recalcula status e fase)
  const patch: Record<string, unknown> = novoCiclo
    ? {
        ...(data.newIssueDate ? { issue_date: data.newIssueDate } : {}),
        expiry_date: data.newExpiryDate,
        renewal_status: 'Não iniciado',
      }
    : { renewal_status: data.renewalStatus };

  const { data: linhas, error: statusErr } = await supabase
    .from('doc_control')
    .update(patch)
    .eq('id', data.docControlId)
    .select('id');
  if (statusErr || !linhas || linhas.length === 0) {
    console.warn('addDocControlRenewal: atualização do documento falhou', statusErr);
    return { error: `o evento foi registrado no histórico, mas o documento não foi atualizado${statusErr ? ` (${statusErr.message})` : ''}` };
  }

  return { error: null };
}

// ─── NC Attachments (tratativas) ─────────────────────────────────────────────

import type { NCAttachment, NCAttachmentType } from '@/types';

export async function fetchNCAttachments(ncId: string): Promise<NCAttachment[] | null> {
  if (!supabase) return null;
  const { data, error } = await supabase
    .from('nc_attachments')
    .select('*')
    .eq('nc_id', ncId)
    .order('created_at', { ascending: true });
  if (error) { console.error('fetchNCAttachments:', error); return null; }
  return (data ?? []).map((r: Record<string, unknown>) => ({
    id: r.id as string,
    ncId: r.nc_id as string,
    type: r.type as NCAttachmentType,
    url: r.url as string,
    filename: r.filename as string,
    notes: r.notes as string | null,
    createdAt: r.created_at as string,
  }));
}

export async function addNCAttachment(
  ncId: string,
  file: File,
  type: NCAttachmentType,
  notes: string
): Promise<{ error: string | null; attachment?: NCAttachment }> {
  if (!supabase) return { error: 'Supabase não configurado' };

  const ext = file.name.split('.').pop() || 'bin';
  const uid = crypto.randomUUID();
  const path = `${ncId}/${uid}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from('nc-attachments')
    .upload(path, file, { upsert: false, contentType: file.type || 'application/octet-stream' });
  if (uploadError) return { error: uploadError.message };

  const { data: urlData } = supabase.storage.from('nc-attachments').getPublicUrl(path);
  const url = urlData.publicUrl;

  const { data, error: insErr } = await supabase
    .from('nc_attachments')
    .insert({ nc_id: ncId, type, url, filename: file.name, notes: notes || null })
    .select()
    .single();
  if (insErr) return { error: insErr.message };

  return {
    error: null,
    attachment: {
      id: (data as Record<string, unknown>).id as string,
      ncId: (data as Record<string, unknown>).nc_id as string,
      type: (data as Record<string, unknown>).type as NCAttachmentType,
      url: (data as Record<string, unknown>).url as string,
      filename: (data as Record<string, unknown>).filename as string,
      notes: (data as Record<string, unknown>).notes as string | null,
      createdAt: (data as Record<string, unknown>).created_at as string,
    },
  };
}

export async function deleteNCAttachment(id: string): Promise<{ error: string | null }> {
  if (!supabase) return { error: 'Supabase não configurado' };
  const { error } = await supabase.from('nc_attachments').delete().eq('id', id);
  if (error) return { error: error.message };
  return { error: null };
}
