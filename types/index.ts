export type Sector = 
  | 'Operacional'
  | 'Brascabo'
  | 'RDO'
  | 'QSMS'
  | 'Suprimentos'
  | 'Transbordo'
  | 'Segurança do Trabalho'
  | 'Qualidade'
  | 'Operações Offshore'
  | 'Logística'
  | 'Tecnologia'
  | 'Meio Ambiente'
  | 'RH'
  | 'Segurança Patrimonial';

export type ComplianceStatus = 'Certificado' | 'Reciclar' | 'Vencido' | 'Pendente';
export type ProcedureStatus = 'Ativo' | 'Em Revisão' | 'Arquivado';
export type DocRevisionStatus = 'Vigente' | 'Para Revisão' | 'Vencido' | 'Indefinido';
export type DocStatus = 'Vigente' | 'Para Renovar' | 'Vencido' | 'Indefinido';
export type RenewalStatus = 'Não iniciado' | 'Em processo' | 'Aguardando aprovação' | 'Concluído';
/** Fase do documento dentro do ciclo de renovação (calculada no banco, todo dia). */
export type DocFase = 'Indefinido' | 'Vigente' | 'Avisar' | 'Dar entrada' | 'Em renovação' | 'Vencido';

export interface DocControl {
  id: string;
  code: string;
  name: string;
  docType: string;
  issuingBody?: string | null;
  issueDate?: string | null;
  expiryDate?: string | null;
  renewalMonths?: number;
  docStatus?: DocStatus;
  /** Fase atual: Vigente · Avisar · Dar entrada · Em renovação · Vencido */
  docFase?: DocFase;
  /** "Dar entrada com X dias antes do vencimento" (null = não definido) */
  entryLeadDays?: number | null;
  /** "Avisar com X dias antes do vencimento" (vazio = regra padrão de 90 dias) */
  alertDays?: number[];
  renewalStatus: RenewalStatus;
  responsible?: string | null;
  fileUrl?: string | null;
  notes?: string | null;
  base?: string | null;
}

/** Dados de um documento ao cadastrar ou editar (tela → banco). */
export interface DocControlInput {
  code: string;
  name: string;
  docType: string;
  issuingBody?: string;
  issueDate?: string;
  expiryDate?: string;
  renewalMonths?: number;
  responsible?: string;
  notes?: string;
  file?: File | null;
  base?: string;
  entryLeadDays?: number | null;
  alertDays?: number[];
}

export interface DocControlRenewal {
  id: string;
  docControlId: string;
  eventDate: string;
  notes?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  renewalStatus: RenewalStatus;
  createdAt: string;
}

export interface Procedure {
  id: string;
  code: string;
  revision?: string;
  name: string;
  sector: Sector;
  associatedRole: string;
  application: string;
  complianceRate: number; // 0 - 100
  lastRevision: string;
  status: ProcedureStatus;
  questionsCount: number;
  criticality: 'Alta' | 'Média' | 'Baixa';
  description?: string;
  validityMonths: number;
  fileUrl?: string;
  sectors?: string[];
  // Controle documental
  docType?: string;
  docLastRevisionDate?: string | null;
  docRevisionMonths?: number;
  docNextRevisionDate?: string | null;
  docRevisionStatus?: DocRevisionStatus;
  docResponsible?: string | null;
  programContent?: string[];
}

export interface Employee {
  id: string;
  name: string;
  role: string;
  sector: Sector;
  avatarUrl: string;
  admissionDate: string;
  cpfMasked: string;
  email: string;
  phone?: string;
  status?: 'Ativo' | 'Embarcado' | 'Desembarcado' | 'Afastado';
}

export interface TrainingRecord {
  id: string;
  employeeId: string;
  employeeName: string;
  employeeRole: string;
  employeeAvatar: string;
  sector: Sector;
  procedureCode: string;
  procedureName: string;
  completionDate: string;
  validityDate: string;
  daysRemaining: number;
  complianceRate: number;
  status: ComplianceStatus;
  instructor?: string;
  certificateHash?: string;
  hours?: number;
  procedureRevision?: string;
  programContent?: string[];
}

export interface AssessmentQuestion {
  id: string;
  question: string;
  options: string[];
  correctOptionIndex: number;
  explanation: string;
}

export interface Assessment {
  id: string;
  code: string;
  title: string;
  procedureCode: string;
  procedureTitle: string;
  questionsCount: number;
  minScorePercent: number;
  durationMinutes: number;
  maxAttempts: number;
  tokenUuid: string;
  status: 'Ativa' | 'Rascunho' | 'Encerrada';
  questions: AssessmentQuestion[];
  approvalRate: number;
  totalSubmissions: number;
  avgDurationMinutes: number;
}

export interface RespondentStatus {
  id: string;
  employeeId: string;
  name: string;
  role: string;
  sector: Sector;
  scorePercent: number | null;
  status: 'Entregue' | 'Pendente' | 'Reprovado' | 'Em Andamento';
  submissionDate: string | null;
  dueDate: string;
  attemptsUsed: number;
}

export interface DashboardMetrics {
  generalCompliance: number;
  activeCertifications: number;
  expiringIn60Days: number;
  expiredDocuments: number;
}

export interface ChartSectorMetric {
  sector: string;
  certificados: number;
  falhas: number;
}

export interface ChartProjectionMetric {
  month: string;
  reciclagens: number;
  vencimentos: number;
}

export type ObligationStatus = 'Vigente' | 'Próximo' | 'Vencido' | 'Indefinido';
export type ExecutionStatus = 'Pendente' | 'Em andamento' | 'Parcial' | 'Concluído';

export interface LegalObligation {
  id: string;
  title: string;
  description?: string | null;
  frequency: string;
  responsible?: string | null;
  lastDoneDate?: string | null;
  nextDueDate?: string | null;
  status: ObligationStatus;
  executionStatus: ExecutionStatus;
  base?: string | null;
  docControlId?: string | null;
  docControlCode?: string | null;
  notes?: string | null;
  createdAt: string;
}

export interface ObligationRealization {
  id: string;
  obligationId: string;
  doneDate: string;
  notes?: string | null;
  fileUrl?: string | null;
  fileName?: string | null;
  createdAt: string;
}

// ─── NC / CAPA ───────────────────────────────────────────────────────────────

export type NCType = 'NC' | 'Observação' | 'Oportunidade de Melhoria';
export type NCSeverity = 'Crítica' | 'Moderada' | 'Leve';
export type NCSource =
  | 'Auditoria Interna'
  | 'Auditoria Externa'
  | 'Inspeção'
  | 'Reclamação'
  | 'Análise Crítica'
  | 'Outro';
export type NCStatus =
  | 'Aberta'
  | 'Em tratamento'
  | 'Aguardando verificação'
  | 'Encerrada';

export type NCEffectiveness = 'Eficaz' | 'Não Eficaz';

export interface NCStatusHistoryEntry {
  status: NCStatus;
  changedAt: string;   // ISO timestamp
  note?: string;
}

export interface NonConformity {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  type: NCType;
  severity: NCSeverity;
  source: NCSource;
  detectedDate: string;
  deadline?: string | null;
  status: NCStatus;
  responsible?: string | null;
  sector?: string | null;

  // Item da Ocorrência (checkboxes)
  itemQualidade?: boolean;
  itemAmbiental?: boolean;
  itemSSO?: boolean;

  // Origem específica (FOR-TR-SMS-006)
  origin?: string | null;

  // Fase 1 — Registro
  immediateAction?: string | null;

  // Fase 2 — Investigação & CAPA
  rootCause?: string | null;
  correctiveAction?: string | null;
  actionResponsible?: string | null;
  actionDeadline?: string | null;
  riskReviewRequired?: boolean;
  changeManagementRequired?: boolean;

  // Follow-up
  actionImplemented?: string | null;
  implementationDate?: string | null;
  followUpStatus?: string | null;

  // Análise de Causas — Ishikawa 6M
  ishikawaManpower?: string | null;
  ishikawaEnvironment?: string | null;
  ishikawaMaterials?: string | null;
  ishikawaMachinery?: string | null;
  ishikawaMeasurement?: string | null;
  ishikawaMethods?: string | null;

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
  w2h_howMuch?: string | null;

  // Causa Raiz Identificada (síntese)
  rootCauseIdentified?: string | null;

  // Verificação & Eficácia
  effectiveness?: NCEffectiveness | null;
  effectivenessDate?: string | null;
  qsmsResponsible?: string | null;
  effectivenessCheck?: string | null;

  // Campos legados / extras
  preventiveAction?: string | null;
  closedDate?: string | null;
  notes?: string | null;
  createdAt: string;
  statusHistory?: NCStatusHistoryEntry[];

  // Cliente (geral)
  client?: string | null;

  // Campos específicos Clariant
  qnsNumber?: string | null;
  endCustomer?: string | null;
  chemicalProduct?: string | null;
  originLocation?: string | null;

  // Controle de prazo D1 / D5 / D7 (Clariant)
  responseD1?: string | null;
  responseD5?: string | null;
  responseD7?: string | null;
  statusD1?: string | null;
  statusD5?: string | null;
  statusD7?: string | null;

  // URL do DOCX de tratativa (Clariant)
  tratativaFileUrl?: string | null;
}

// ─── NC Attachment (tratativas) ──────────────────────────────────────────────

export type NCAttachmentType = 'image' | 'email' | 'pdf' | 'document' | 'other';

export interface NCAttachment {
  id: string;
  ncId: string;
  type: NCAttachmentType;
  url: string;
  filename: string;
  notes?: string | null;
  createdAt: string;
}

// ─── ROI — Registro de Ocorrência Interna ────────────────────────────────────

export type ROISite = 'RDO' | 'MC' | 'CLIENTE';

export type ROILocal =
  | 'ESTOQUE'
  | 'TRANSBORDO'
  | 'CARREGAMENTO'
  | 'RECEBIMENTO'
  | 'DESCONTAMINAÇÃO'
  | 'LOGÍSTICA'
  | 'N/A';

export type ROITema =
  | 'VAZAMENTO'
  | 'PROCESSO'
  | 'DANO / AVARIA NA ESTRUTURA'
  | 'REVESTIMENTO'
  | 'ETIQUETA'
  | 'PLACAS / VALIDADE';

export type ROISetor =
  | 'ESTANQUEIDADE'
  | 'DESCONTAMINAÇÃO'
  | 'ASS. TÉCNICA'
  | 'MANUTENÇÃO'
  | 'PINTURA'
  | 'TRANSBORDO RDO'
  | 'INTERTANK'
  | 'CLARIANT'
  | 'ESLINGA';

export interface ROIRecord {
  id: string;
  registration_number?: number | null;
  serial_number?: string | null;
  equipment_desc?: string | null;
  recorded_date: string;           // YYYY-MM-DD
  site?: ROISite | null;
  local?: ROILocal | null;
  tema?: ROITema | null;
  subtema?: string | null;
  setor_responsavel?: ROISetor | null;
  tipo_processo: boolean;
  tipo_vazamento: boolean;
  tipo_revestimento: boolean;
  tipo_etiquetas: boolean;
  tipo_dano_avaria: boolean;
  tipo_placas: boolean;
  descricao?: string | null;
  created_at: string;
}

export interface EquipmentSuggestion {
  serial_number: string;
  description: string;
}

// ─── Score de Conformidade ────────────────────────────────────────────────────

export interface BreakdownItem {
  label: string;
  count: number;
  variant: 'green' | 'yellow' | 'red' | 'gray';
}

export interface AlertItem {
  id: string;
  module: string;
  label: string;
  daysUntilExpiry: number; // negative = already expired
  severity: 'expired' | 'critical' | 'warning';
}

export interface ModuleScore {
  module: string;
  compliant: number;
  total: number;
  score: number; // 0-100
  breakdown?: BreakdownItem[];
}

export interface GlobalComplianceScore {
  overall: number; // 0-100
  modules: ModuleScore[];
  generatedAt: string;
  alerts?: AlertItem[];
}

// ─── Programas SST ────────────────────────────────────────────────────────────

export interface SstProgramHistoryEntry {
  id: string;
  program_id: string;
  event: 'create' | 'update';
  changes: Record<string, { from: string | null; to: string | null }> | null;
  note: string | null;
  changed_by: string | null;
  changed_at: string;
  created_at: string;
}

export type SstProgramCategory = 'Programa' | 'Laudo' | 'Plano' | 'Controle';
export type SstProgramStatus = 'Vigente' | 'Vencendo' | 'Vencido' | 'Indefinido';

export interface SstProgram {
  id: string;
  name: string;
  full_name: string;
  category: SstProgramCategory;
  client: string | null;          // Cliente / Unidade (ex: Petrobras, Clariant)
  responsible: string | null;
  validity_start: string | null; // YYYY-MM-DD
  validity_end: string | null;   // YYYY-MM-DD
  notes: string | null;
  folder_ref: string | null;
  file_url: string | null;       // URL do documento (Supabase Storage ou link externo)
  created_at: string;
  updated_at: string;
  // computed client-side
  status?: SstProgramStatus;
  daysUntilExpiry?: number;
}

// ============================================================
// TFCA / TFSA — Indicadores de Acidentes (Accident REM)
// ============================================================
export type AccidentSite = 'Macaé' | 'RDO' | 'CS' | 'DCX';

export interface AccidentRem {
  id: string;
  site: AccidentSite;
  year: number;
  month: number;
  num_func_tr: number;
  num_func_terceiros: number;
  hher_tr: number;
  acidentes_tr: number;
  acidentes_terceiros: number;
  sem_afastamento: number;
  impacto_ambiental: number;
  perda_material: number;
  incidente: number;
  dias_perdidos: number;
  dias_debitados: number;
  changed_by: string;
  created_at: string;
  updated_at: string;
  // computed client-side
  tfca?: number;   // (acidentes_tr × 1_000_000) / hher_tr
  tfsa?: number;   // (sem_afastamento × 1_000_000) / hher_tr
  tg?: number;     // ((dias_perdidos + dias_debitados) × 1_000_000) / hher_tr
}

// ─── PT / PET — Permissões de Trabalho ───────────────────────────────────────

export type WorkPermitTipo    = 'PT' | 'PET';
// ─── EPI/EPC ────────────────────────────────────────────────────────────────
export type EpiTipo     = 'EPI' | 'EPC';
export type EpiStatus   = 'ativo' | 'inativo';
export type EpiCaStatus = 'vigente' | 'a_vencer' | 'vencido' | 'sem_ca';

export interface Epi {
  id:             string;
  nome:           string;
  tipo:           EpiTipo;
  categoria:      string;
  caNumero:       string | null;
  caValidade:     string | null;    // ISO date string
  fabricante:     string | null;
  fornecedor:     string | null;
  normaTecnica:   string | null;
  vidaUtilMeses:  number | null;
  funcoes:        string[];
  observacoes:    string | null;
  status:         EpiStatus;
  createdAt:      string;
  updatedAt:      string;
}

// ─── WorkPermit ─────────────────────────────────────────────────────────────
export type WorkPermitSubtipo = 'altura' | 'confinado' | 'quente' | 'eletrico' | 'icamento';
export type WorkPermitStatus  = 'emitida' | 'em_execucao' | 'encerrada' | 'cancelada';

export interface WorkPermit {
  id:                   string;
  numero:               string;
  tipo:                 WorkPermitTipo;
  subtipo:              WorkPermitSubtipo | null;
  dataEmissao:          string;
  horaInicio:           string;
  horaFimPrevista:      string;
  unidade:              string | null;
  localTrabalho:        string;
  descricaoAtividade:   string;
  empresaExecutante:    string | null;
  responsavelExecucao:  string;
  equipe:               string | null;
  riscos:               string | null;
  medidasControle:      string | null;
  episSelecionados:     string | null;
  autorizadorNome:      string | null;
  autorizadorFuncao:    string | null;
  status:               WorkPermitStatus;
  horaEncerramento:     string | null;
  observacoes:          string | null;
  createdAt:            string;
  updatedAt:            string;
}
