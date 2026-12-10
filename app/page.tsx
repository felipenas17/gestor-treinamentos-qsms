'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import { Sidebar } from '@/components/sidebar';
import { AcessoGate, useAcesso } from '@/components/auth/acesso-provider';
import { SemAcessoModulo, FaixaSomenteLeitura, AvisoModulosBloqueados } from '@/components/auth/avisos-acesso';
import { AvisoMfa } from '@/components/auth/mfa';
import { AvisoSeguranca } from '@/components/auth/avisos-seguranca';
import { primeiraAbaPermitida, modulosBloqueados, nivelNoModulo } from '@/lib/acesso';
import { Header } from '@/components/header';
import { DashboardScreen } from '@/components/screens/dashboard-screen';
import { ProceduresScreen } from '@/components/screens/procedures-screen';
import { AssessmentsScreen } from '@/components/screens/assessments-screen';
import { MatrixScreen } from '@/components/screens/matrix-screen';

import { ImageLinksModal } from '@/components/modals/image-links-modal';
import { SupabaseSchemaModal } from '@/components/modals/supabase-schema-modal';
import { AssessmentTakerModal } from '@/components/modals/assessment-taker-modal';
import { NewProcedureAiModal } from '@/components/modals/new-procedure-ai-modal';
import { NewTrainingPlanModal } from '@/components/modals/new-training-plan-modal';
import { ProcedureDetailsModal } from '@/components/modals/procedure-details-modal';
import { ProcedureExamModal } from '@/components/modals/procedure-exam-modal';
import { RegisterTrainingModal } from '@/components/modals/register-training-modal';
import { NotifyModal } from '@/components/modals/notify-modal';
import { TELAS_ESCURAS } from '@/lib/tema';
import { TrainingHistoryModal } from '@/components/modals/training-history-modal';
import { EmployeeHistoryModal } from '@/components/modals/employee-history-modal';
import { EmployeesScreen } from '@/components/screens/employees-screen';
import { CertificatesScreen } from '@/components/screens/certificates-screen';
import { DocControlScreen } from '@/components/screens/doc-control-screen';
import { LegalObligationsScreen } from '@/components/screens/legal-obligations-screen';
import { NCCAPAScreen, type NCFormData } from '@/components/screens/nc-capa-screen';
import { NCROIScreen } from '@/components/screens/nc-roi-screen';
import { NCDashboardScreen } from '@/components/screens/nc-dashboard-screen';
import { ManagementReportScreen } from '@/components/screens/management-report-screen';
import { AuditScreen } from '@/components/screens/audit-screen';
import { SstProgramsScreen } from '@/components/screens/sst-programs-screen';
import { AccidentIndicatorsScreen } from '@/components/screens/accident-indicators-screen';
import { PtPetScreen } from '@/components/screens/pt-pet-screen';
import { EpiScreen } from '@/components/screens/epi-screen';
import { LaaiprScreen } from '@/components/screens/laaipr-screen';
import AnaliseRiscoScreen from '@/components/screens/analise-risco-screen';
import { CipaScreen } from '@/components/screens/cipa-screen';
import SesmtScreen from '@/components/screens/sesmt-screen';
import { MatrizDocumentosScreen } from '@/components/screens/matriz-documentos-screen';
import { IndicadoresAmbientaisScreen } from '@/components/screens/indicadores-ambientais-screen';
import { ResiduosEteScreen } from '@/components/screens/residuos-ete-screen';
import GestaoMudancasScreen from '@/components/screens/gestao-mudancas-screen';
import MapeamentoProcessosScreen from '@/components/screens/mapeamento-processos-screen';
import RiscosOportunidadesScreen from '@/components/screens/riscos-oportunidades-screen';
import ObjetivosMetas from '@/components/screens/objetivos-metas-screen';
import { IndicadoresScreen } from '@/components/screens/indicadores-screen';
import MonitoramentoMedicaoScreen from '@/components/screens/monitoramento-medicao-screen';
import IntegracaoScreen from '@/components/screens/integracao-screen';
import DssScreen from '@/components/screens/dss-screen';
import EmergenciaCronogramaScreen from '@/components/screens/emergencia-cronograma-screen';
import EmergenciaReunioesScreen from '@/components/screens/emergencia-reunioes-screen';
import EmergenciaSimuladosScreen from '@/components/screens/emergencia-simulados-screen';
import EmergenciaEquipamentosScreen from '@/components/screens/emergencia-equipamentos-screen';
import EmergenciaInspecoesScreen from '@/components/screens/emergencia-inspecoes-screen';
import EmergenciaMapaScreen from '@/components/screens/emergencia-mapa-screen';
import EmergenciaComiteScreen from '@/components/screens/emergencia-comite-screen';
import EmergenciaBrigadistasScreen from '@/components/screens/emergencia-brigadistas-screen';
import PartesInteressadas from '@/components/screens/partes-interessadas-screen';
import GrlRelatorios from '@/components/screens/grl-relatorios-screen';
import PlanoAnual from '@/components/screens/plano-anual-screen';
import AuditoriaPlano from '@/components/screens/auditoria-plano-screen';
import AuditoriaRelatorio from '@/components/screens/auditoria-relatorio-screen';
import IncidentesScreen from '@/components/screens/incidentes-screen';
import UsuariosScreen from '@/components/screens/usuarios-screen';
import AlertasSmsScreen from '@/components/screens/alertas-sms-screen';
// import { ImportDocumentModal } from '@/components/modals/import-document-modal'; // modal não ativo

import {
  INITIAL_METRICS,
  SECTOR_CHART_DATA,
} from '@/lib/mock-data';

import {
  supabase,
  clienteSupabase,
  isSupabaseConfigured,
  fetchDashboardMetrics,
  fetchProcedures,
  fetchTrainingRecords,
  fetchSectorChartData,
  fetchAllAssessments,
  fetchEmployees,
  updateAssessmentStatus,
  saveAssessmentDraft,
  deleteAssessment,
  gerarLinkProva,
  fetchAutenticado,
  autoGenerateMatrixForProcedure,
  syncMatrixForAllActiveProcedures,
  fetchNormativeCerts,
  saveNormativeCert,
  fetchComplianceDelta,
  saveComplianceSnapshot,
  saveOverallScore,
  fetchDocuments,
  saveDocument,
  updateDocument,
  fetchLegalObligations,
  saveLegalObligation,
  deleteLegalObligation,
  deleteDocControl,
  addObligationRealization,
  fetchObligationRealizations,
  fetchDocControlRenewals,
  addDocControlRenewal,
  updateProcedure,
  saveRevisionHistory,
  fetchNonConformities,
  fetchMatrizDados,
  fetchSstProgramas,
  saveNonConformity,
  updateNonConformity,
  deleteNonConformity,
  type NormativeCertRow,
  type NonConformityRow,
  type ComplianceDelta,
} from '@/lib/supabase';

import { Employee, Procedure, TrainingRecord, Assessment, RespondentStatus, ChartProjectionMetric, DocControl, DocControlInput, LegalObligation, ExecutionStatus, ObligationRealization, DocControlRenewal, RenewalStatus, NonConformity, GlobalComplianceScore, ModuleScore, AlertItem, NCStatusHistoryEntry, SstProgram } from '@/types';
import { CertificateRecord } from '@/components/screens/certificates-screen';
import { alertasMatriz, calcularScoreMatriz, hojeSP, type MatrizDados } from '@/lib/matriz-documentos';
import { alertasSst, calcularScoreSst, chaveProgramaSst } from '@/lib/sst-programas';
import { CheckCircle2, XCircle, Loader2 } from 'lucide-react';

export default function GestorTreinamentosApp() {
  return (
    <AcessoGate>
      <PortalApp />
    </AcessoGate>
  );
}

function PortalApp() {
  const { acesso, nivelAba, podeVerAba } = useAcesso();
  const [currentTab, setCurrentTab] = useState(() => primeiraAbaPermitida(acesso));
  // cada clique em "Ver agora" (aviso de segurança) soma 1: a tela de Usuários reabre já nos avisos; o menu zera
  const [avisosPedido, setAvisosPedido] = useState(0);
  const nivelDaTela = nivelAba(currentTab);
  const [isLoading, setIsLoading] = useState(isSupabaseConfigured);

  // Core reactive data states (inicia com mock, substitui com Supabase quando disponível)
  const [metrics, setMetrics] = useState(INITIAL_METRICS);
  const [sectorData, setSectorData] = useState(SECTOR_CHART_DATA);
  const [procedures, setProcedures] = useState<Procedure[]>([]);
  const [records, setRecords] = useState<TrainingRecord[]>([]);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedAssessmentForTaker, setSelectedAssessmentForTaker] = useState<Assessment | null>(null);
  const [respondents, setRespondents] = useState<RespondentStatus[]>([]);
  const [documents, setDocuments] = useState<DocControl[]>([]);
  const [obligations, setObligations] = useState<LegalObligation[]>([]);
  const [nonConformities, setNonConformities] = useState<NonConformity[]>([]);
  // Matriz de Documentos (FOR-TR-SMS-005-01): alimenta o módulo "Matriz de Documentos" do Score Global e os alertas
  const [matrizDados, setMatrizDados] = useState<MatrizDados | null>(null);
  // Programas SST (PGR, PCMSO, PPR, laudos...): alimentam o módulo "Programas SST" do Score Global e os alertas
  const [sstProgramas, setSstProgramas] = useState<SstProgram[] | null>(null);
  // Celular: menu lateral em gaveta
  const [menuMobileAberto, setMenuMobileAberto] = useState(false);

  // Normative certifications (Supabase-persisted; localStorage as offline fallback)
  const [normativeCerts, setNormativeCerts] = useState<CertificateRecord[]>(() => {
    if (typeof window === 'undefined') return [];
    try {
      const stored = localStorage.getItem('tiger-normative-certs');
      return stored ? (JSON.parse(stored) as CertificateRecord[]) : [];
    } catch { return []; }
  });

  // Helper: map DB row → CertificateRecord
  const mapNormativeRow = useCallback((row: NormativeCertRow): CertificateRecord => ({
    id: row.id,
    employeeName: row.employee_name,
    employeeCpf: row.employee_cpf ?? '',
    sector: row.sector,
    trainingName: row.training_name,
    trainingCode: row.training_code ?? '',
    completionDate: row.completion_date,
    validityDate: row.validity_date,
    daysRemaining: row.days_remaining,
    hours: row.hours,
    type: 'normativo',
    provider: row.provider ?? undefined,
    status: row.status as CertificateRecord['status'],
    certificateHash: row.certificate_hash ?? `CERT-${row.id}`,
    certificateFileUrl: row.certificate_file_url ?? undefined,
  }), []);

  // Modal states
  const [isImagesModalOpen, setIsImagesModalOpen] = useState(false);
  const [isSchemaModalOpen, setIsSchemaModalOpen] = useState(false);
  const [isNewPlanModalOpen, setIsNewPlanModalOpen] = useState(false);
  const [isNewProcedureModalOpen, setIsNewProcedureModalOpen] = useState(false);
  const [isAssessmentTakerOpen, setIsAssessmentTakerOpen] = useState(false);
  const [isRegisterTrainingOpen, setIsRegisterTrainingOpen] = useState(false);
  const [prefillTrainingRecord, setPrefillTrainingRecord] = useState<TrainingRecord | null>(null);
  const [notifyRecord, setNotifyRecord] = useState<TrainingRecord | null>(null);
  const [isImportDocOpen, setIsImportDocOpen] = useState(false);
  const [selectedProcedureDetails, setSelectedProcedureDetails] = useState<Procedure | null>(null);
  const [selectedExamProcedure, setSelectedExamProcedure] = useState<Procedure | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [toastType, setToastType] = useState<'success' | 'error'>('success');
  const [complianceDelta, setComplianceDelta] = useState<ComplianceDelta | null>(null);
  const [historyRecord, setHistoryRecord] = useState<TrainingRecord | null>(null);
  const [employeeHistoryTarget, setEmployeeHistoryTarget] = useState<{
    id: string; name: string; role?: string; sector?: string;
  } | null>(null);

  // ─── Merge normative certs into dashboard data ───────────────────────────
  const adjustedMetrics = useMemo(() => {
    const active = normativeCerts.filter((c) => c.status === 'Certificado').length;
    const expiring = normativeCerts.filter((c) => c.daysRemaining >= 0 && c.daysRemaining <= 60).length;
    const expired = normativeCerts.filter((c) => c.status === 'Vencido').length;
    return {
      ...metrics,
      activeCertifications: metrics.activeCertifications + active,
      expiringIn60Days: metrics.expiringIn60Days + expiring,
      expiredDocuments: metrics.expiredDocuments + expired,
    };
  }, [metrics, normativeCerts]);

  // ─── Projection chart: compute from real records + normative certs ─────────
  const projectionData = useMemo<ChartProjectionMetric[]>(() => {
    const ptMonths = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
    const today = new Date();

    // Parse both "DD/MM/YYYY" (TrainingRecord) and "YYYY-MM-DD" (CertificateRecord from DB)
    function parseDate(s: string): Date | null {
      if (!s || s === '—') return null;
      if (/^\d{4}-\d{2}-\d{2}/.test(s)) return new Date(s);
      const p = s.split('/');
      if (p.length === 3) return new Date(+p[2], +p[1] - 1, +p[0]);
      return null;
    }

    return Array.from({ length: 6 }, (_, i) => {
      const d = new Date(today.getFullYear(), today.getMonth() + i, 1);
      const y = d.getFullYear();
      const m = d.getMonth();

      let vencimentos = 0;
      let reciclagens = 0;

      for (const rec of records) {
        const vd = parseDate(rec.validityDate);
        if (!vd) continue;
        if (vd.getFullYear() === y && vd.getMonth() === m) {
          vencimentos++;
          if (rec.status === 'Reciclar' || rec.status === 'Vencido') reciclagens++;
        }
      }

      for (const cert of normativeCerts) {
        const vd = parseDate(cert.validityDate);
        if (!vd) continue;
        if (vd.getFullYear() === y && vd.getMonth() === m) {
          vencimentos++;
          if (cert.status === 'Reciclar' || cert.status === 'Vencido') reciclagens++;
        }
      }

      return { month: ptMonths[m], reciclagens, vencimentos };
    });
  }, [records, normativeCerts]);

  // Convert normative certs to TrainingRecord shape for the critical table
  const normativeAsTraining = useMemo<TrainingRecord[]>(() =>
    normativeCerts
      .filter((c) => c.status !== 'Certificado' || c.daysRemaining <= 90)
      .map((c) => ({
        id: c.id,
        employeeId: c.id,
        employeeName: c.employeeName,
        employeeRole: c.provider || 'Externo',
        employeeAvatar: '/images/avatar_operator.svg',
        sector: c.sector as any,
        procedureCode: c.trainingCode,
        procedureName: c.trainingName,
        completionDate: c.completionDate,
        validityDate: c.validityDate,
        daysRemaining: c.daysRemaining,
        complianceRate: 100,
        status: c.status,
        instructor: c.provider || 'Externo',
        certificateHash: c.certificateHash,
      })),
    [normativeCerts],
  );

  // ─── Score de Conformidade Global ───────────────────────────────────────────
  const complianceScore = useMemo<GlobalComplianceScore>(() => {
    const now = new Date();

    // ── Documentos ─────────────────────────────────────────────────────────────
    const docVigente     = documents.filter((d) => d.docStatus === 'Vigente').length;
    const docParaRenovar = documents.filter((d) => d.docStatus === 'Para Renovar').length;
    const docVencido     = documents.filter((d) => d.docStatus === 'Vencido').length;
    const docIndefinido  = documents.filter((d) => !d.docStatus || d.docStatus === 'Indefinido').length;
    const docScore       = documents.length ? (docVigente / documents.length) * 100 : 0;

    // ── Condicionantes ──────────────────────────────────────────────────────
    const oblVigente = obligations.filter((o) => o.status === 'Vigente').length;
    const oblProximo = obligations.filter((o) => o.status === 'Próximo').length;
    const oblVencido = obligations.filter((o) => o.status === 'Vencido').length;
    const oblScore   = obligations.length ? (oblVigente / obligations.length) * 100 : 0;

    // ── Treinamentos ───────────────────────────────────────────────────────────
    const trainCertificado = records.filter((r) => r.status === 'Certificado').length;
    const trainReciclar    = records.filter((r) => r.status === 'Reciclar').length;
    const trainVencido     = records.filter((r) => r.status === 'Vencido').length;
    const trainPendente    = records.filter((r) => r.status === 'Pendente').length;
    const trainScore       = records.length ? (trainCertificado / records.length) * 100 : 0;

    // ── Não Conformidades ──────────────────────────────────────────────────────
    const ncConcluidas      = nonConformities.filter((nc) => nc.status === 'Encerrada').length;
    const ncEmAndamento     = nonConformities.filter((nc) => nc.status === 'Em tratamento').length;
    const ncEmInvestigacao  = nonConformities.filter((nc) => nc.status === 'Aguardando verificação').length;
    const ncAbertas         = nonConformities.filter((nc) => nc.status === 'Aberta').length;
    const ncScore           = nonConformities.length ? (ncConcluidas / nonConformities.length) * 100 : 0;

    // ── Alertas ────────────────────────────────────────────────────────────────
    const alerts: AlertItem[] = [];

    documents.forEach((d) => {
      if (d.expiryDate && d.docStatus && d.docStatus !== 'Vigente') {
        const days = Math.floor((new Date(d.expiryDate).getTime() - now.getTime()) / 86400000);
        // documento com avisos próprios aparece assim que entra na janela dele (pode ser bem antes de 60 dias)
        const comPrazoProprio = d.entryLeadDays != null || (d.alertDays?.length ?? 0) > 0;
        if (days <= 60 || comPrazoProprio) {
          alerts.push({
            id: d.id, module: 'Documentos', label: d.name,
            daysUntilExpiry: days,
            severity: days < 0 ? 'expired' : days <= 30 || d.docFase === 'Dar entrada' ? 'critical' : 'warning',
          });
        }
      }
    });

    obligations.forEach((o) => {
      if (o.nextDueDate && o.status !== 'Vigente') {
        const days = Math.floor((new Date(o.nextDueDate).getTime() - now.getTime()) / 86400000);
        if (days <= 60) {
          alerts.push({
            id: o.id, module: 'Condicionantes', label: o.title,
            daysUntilExpiry: days,
            severity: days < 0 ? 'expired' : days <= 30 ? 'critical' : 'warning',
          });
        }
      }
    });

    records.forEach((r) => {
      if (r.status === 'Vencido' || r.status === 'Reciclar') {
        alerts.push({
          id: r.id, module: 'Treinamentos',
          label: `${r.employeeName} — ${r.procedureName}`,
          daysUntilExpiry: r.daysRemaining,
          severity: r.daysRemaining < 0 ? 'expired' : r.daysRemaining <= 30 ? 'critical' : 'warning',
        });
      }
    });

    nonConformities.forEach((nc) => {
      if (nc.status !== 'Encerrada' && nc.deadline) {
        const days = Math.floor((new Date(nc.deadline).getTime() - now.getTime()) / 86400000);
        if (days <= 30) {
          alerts.push({
            id: nc.id, module: 'Não Conformidades',
            label: `${nc.code} — ${nc.title}`,
            daysUntilExpiry: days,
            severity: days < 0 ? 'expired' : days <= 7 ? 'critical' : 'warning',
          });
        }
      }
    });

    // ── Matriz de Documentos ───────────────────────────────────────────────────
    // Regras em lib/matriz-documentos.ts (calcularScoreMatriz): conta documentos, não cópias; conforme = não vencido;
    // a licença que já está no Controle Documental (mesmo código) não conta de novo, nem o programa que já está
    // cadastrado em Programas SST (lá ele entra como módulo próprio).
    const matriz = matrizDados
      ? calcularScoreMatriz(
          matrizDados.docs, matrizDados.registros, matrizDados.regras, hojeSP(),
          documents.map((d) => d.code),
          (sstProgramas ?? []).map(chaveProgramaSst),
        )
      : null;
    if (matriz) {
      for (const a of alertasMatriz(matriz)) {
        const plural = a.quantidade > 1;
        const label = a.tipo === 'vencido'
          ? (plural ? `${a.area}: ${a.quantidade} vencidos (mais atrasado: ${a.exemplo})` : `${a.area}: ${a.exemplo}`)
          : (plural ? `${a.area}: ${a.quantidade} vencem em até 60 dias (próximo: ${a.exemplo})` : `${a.area}: ${a.exemplo}`);
        alerts.push({
          id: a.id, module: 'Matriz de Documentos', label,
          daysUntilExpiry: a.dias,
          severity: a.dias < 0 ? 'expired' : a.dias <= 30 ? 'critical' : 'warning',
        });
      }
    }

    // ── Programas SST ──────────────────────────────────────────────────────────
    // Regras em lib/sst-programas.ts (calcularScoreSst): conta o programa com validade; conforme = só o vigente (vencendo ≤60d e vencido não contam).
    const sst = sstProgramas ? calcularScoreSst(sstProgramas, hojeSP()) : null;
    if (sst) alerts.push(...alertasSst(sst));

    alerts.sort((a, b) => a.daysUntilExpiry - b.daysUntilExpiry);

    // ── Modules ────────────────────────────────────────────────────────────────
    const modules: ModuleScore[] = [
      {
        module: 'Documentos', compliant: docVigente, total: documents.length, score: docScore,
        breakdown: [
          { label: 'Vigente', count: docVigente, variant: 'green' },
          { label: 'Para Renovar', count: docParaRenovar, variant: 'yellow' },
          { label: 'Vencido', count: docVencido, variant: 'red' },
          ...(docIndefinido > 0 ? [{ label: 'Indefinido', count: docIndefinido, variant: 'gray' as const }] : []),
        ],
      },
      ...(matriz ? [{
        module: 'Matriz de Documentos', compliant: matriz.conformes, total: matriz.total,
        score: matriz.total ? (matriz.conformes / matriz.total) * 100 : 0,
        breakdown: [
          { label: 'Vigente >180d', count: matriz.porFaixa.vigente, variant: 'green' as const },
          { label: 'Atenção 91–180d', count: matriz.porFaixa.atencao, variant: 'yellow' as const },
          { label: 'Crítico ≤90d', count: matriz.porFaixa.critico, variant: 'yellow' as const },
          { label: 'Vencido', count: matriz.porFaixa.vencido, variant: 'red' as const },
        ],
      }] : []),
      ...(sst ? [{
        module: 'Programas SST', compliant: sst.conformes, total: sst.total,
        score: sst.total ? (sst.conformes / sst.total) * 100 : 0,
        breakdown: [
          { label: 'Vigente', count: sst.porSituacao.Vigente, variant: 'green' as const },
          { label: 'Vencendo ≤60d', count: sst.porSituacao.Vencendo, variant: 'yellow' as const },
          { label: 'Vencido', count: sst.porSituacao.Vencido, variant: 'red' as const },
          ...(sst.semValidade > 0 ? [{ label: 'Sem validade (fora da conta)', count: sst.semValidade, variant: 'gray' as const }] : []),
        ],
      }] : []),
      {
        module: 'Condicionantes', compliant: oblVigente, total: obligations.length, score: oblScore,
        breakdown: [
          { label: 'Vigente', count: oblVigente, variant: 'green' },
          { label: 'Próximo', count: oblProximo, variant: 'yellow' },
          { label: 'Vencido', count: oblVencido, variant: 'red' },
        ],
      },
      {
        module: 'Treinamentos', compliant: trainCertificado, total: records.length, score: trainScore,
        breakdown: [
          { label: 'Certificado', count: trainCertificado, variant: 'green' },
          { label: 'Reciclar', count: trainReciclar, variant: 'yellow' },
          { label: 'Vencido', count: trainVencido, variant: 'red' },
          ...(trainPendente > 0 ? [{ label: 'Pendente', count: trainPendente, variant: 'gray' as const }] : []),
        ],
      },
      {
        module: 'Não Conformidades', compliant: ncConcluidas, total: nonConformities.length, score: ncScore,
        breakdown: [
          { label: 'Encerrada', count: ncConcluidas, variant: 'green' },
          { label: 'Em tratamento', count: ncEmAndamento, variant: 'yellow' },
          { label: 'Aguardando verificação', count: ncEmInvestigacao, variant: 'yellow' },
          { label: 'Aberta', count: ncAbertas, variant: 'red' },
        ],
      },
    ];

    const activeModules = modules.filter((m) => m.total > 0);
    const overall = activeModules.length
      ? activeModules.reduce((sum, m) => sum + m.score, 0) / activeModules.length
      : 0;

    return {
      overall: Math.round(overall * 10) / 10,
      modules,
      generatedAt: new Date().toISOString(),
      alerts: alerts.slice(0, 15),
    };
  }, [documents, obligations, records, nonConformities, matrizDados, sstProgramas]);

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const showToast = useCallback((msg: string, type: 'success' | 'error' = 'success') => {
    setToastMessage(msg);
    setToastType(type);
    // Um único timer: o aviso novo não some cedo por causa do timer do aviso anterior
    if (toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(() => setToastMessage(null), 4000);
  }, []);

  const handleSaveNormativeCert = useCallback(async (cert: CertificateRecord, file?: File) => {
    // Optimistic local update
    setNormativeCerts((prev) => {
      const next = [cert, ...prev];
      try { localStorage.setItem('tiger-normative-certs', JSON.stringify(next)); } catch { /* noop */ }
      return next;
    });
    // Persist to Supabase
    if (isSupabaseConfigured) {
      const result = await saveNormativeCert({
        id: cert.id,
        employee_name: cert.employeeName,
        employee_cpf: cert.employeeCpf ?? null,
        sector: cert.sector,
        training_name: cert.trainingName,
        training_code: cert.trainingCode ?? null,
        completion_date: cert.completionDate,
        validity_date: cert.validityDate,
        days_remaining: cert.daysRemaining,
        hours: cert.hours,
        provider: cert.provider ?? null,
        status: cert.status,
        certificate_hash: cert.certificateHash,
        certificate_file_url: cert.certificateFileUrl ?? null,
      }, file);

      if (result === false) {
        showToast('⚠️ Erro ao salvar no Supabase. Verifique se a tabela normative_certs foi criada.', 'error');
        return;
      }

      showToast('Certificado normativo salvo ✓', 'success');

      // If file was uploaded, update the cert with the permanent Supabase Storage URL
      if (result && result !== cert.certificateFileUrl) {
        setNormativeCerts((prev) => {
          const next = prev.map((c) => c.id === cert.id ? { ...c, certificateFileUrl: result } : c);
          try { localStorage.setItem('tiger-normative-certs', JSON.stringify(next)); } catch { /* noop */ }
          return next;
        });
      }
    }
  }, [showToast]); // eslint-disable-line react-hooks/exhaustive-deps

  const handleAttachNormativeCert = useCallback(async (id: string, file: File) => {
    if (!isSupabaseConfigured) { showToast('Supabase não configurado', 'error'); return; }
    const sb = clienteSupabase();
    const ext = file.name.split('.').pop() || 'pdf';
    const path = `certs/${id}.${ext}`;
    const { error: upErr } = await sb.storage.from('normative-certificates').upload(path, file, { upsert: true });
    if (upErr) { showToast('Erro ao enviar arquivo: ' + upErr.message, 'error'); return; }
    const { data: urlData } = sb.storage.from('normative-certificates').getPublicUrl(path);
    const fileUrl = urlData?.publicUrl;
    if (!fileUrl) { showToast('Erro ao obter URL do arquivo', 'error'); return; }
    const { error: updErr } = await sb.from('normative_certs').update({ certificate_file_url: fileUrl }).eq('id', id);
    if (updErr) { showToast('Erro ao atualizar registro: ' + updErr.message, 'error'); return; }
    setNormativeCerts((prev) => {
      const next = prev.map((c) => c.id === id ? { ...c, certificateFileUrl: fileUrl } : c);
      try { localStorage.setItem('tiger-normative-certs', JSON.stringify(next)); } catch { /* noop */ }
      return next;
    });
    showToast('Arquivo anexado com sucesso ✓', 'success');
  }, [showToast]);

  // ─── Carrega dados reais do Supabase (se configurado) ────────────────────
  const mapProcedures = useCallback((raw: any[]) => {
    return raw.map((p: any) => {
      const sectors: string[] = (p.sector_procedure_matrix || []).map((s: any) => s.sector);
      return {
        id: p.id,
        code: p.code,
        revision: p.revision || 'R00',
        name: p.name,
        sector: (sectors[0] || 'Geral') as any,
        sectors,
        associatedRole: sectors.join(', ') || '—',
        application: p.description || '—',
        complianceRate: 0,
        lastRevision: p.created_at ? new Date(p.created_at).toLocaleDateString('pt-BR') : '—',
        status: (p.status === 'active' ? 'Ativo' : (p.status || 'Ativo')) as any,
        questionsCount: 0,
        criticality: p.criticality || 'Média',
        description: p.description,
        validityMonths: p.validity_months || 12,
        fileUrl: p.pdf_url || p.file_url || undefined,
        // Controle documental
        docType: p.doc_type || undefined,
        docLastRevisionDate: p.issue_date || p.doc_last_revision_date || null,
        docRevisionMonths: p.doc_revision_months || undefined,
        docNextRevisionDate: p.next_revision_date || p.doc_next_revision_date || null,
        docRevisionStatus: (() => {
          if (p.doc_revision_status) return p.doc_revision_status;
          const nextRev = p.next_revision_date || p.doc_next_revision_date;
          if (!nextRev) return undefined;
          const today = new Date();
          const revDate = new Date(nextRev + 'T00:00:00');
          const diffDays = Math.floor((revDate.getTime() - today.getTime()) / 86400000);
          if (diffDays < 0) return 'Vencido';
          if (diffDays <= 60) return 'Para Revisão';
          return 'Vigente';
        })(),
        docResponsible: p.doc_responsible || null,
        programContent: Array.isArray(p.program_content) && p.program_content.length > 0 ? p.program_content : undefined,
      };
    });
  }, []);

  const mapDocuments = useCallback((raw: any[]): DocControl[] =>
    raw.map((d: any) => ({
      id: d.id,
      code: d.code,
      name: d.name,
      docType: d.doc_type,
      issuingBody: d.issuing_body || null,
      issueDate: d.issue_date || null,
      expiryDate: d.expiry_date || null,
      renewalMonths: d.renewal_months ?? 12,
      docStatus: d.doc_status || 'Indefinido',
      docFase: d.doc_fase || 'Indefinido',
      entryLeadDays: d.entry_lead_days ?? null,
      alertDays: Array.isArray(d.alert_days) ? d.alert_days : [],
      renewalStatus: (d.renewal_status || 'Não iniciado') as RenewalStatus,
      responsible: d.responsible || null,
      fileUrl: d.file_url || null,
      notes: d.notes || null,
      base: d.base || null,
    })),
  []);

  const mapObligations = useCallback((raw: any[]): LegalObligation[] =>
    raw.map((o: any) => ({
      id: o.id,
      title: o.title,
      description: o.description || null,
      frequency: o.frequency,
      responsible: o.responsible || null,
      lastDoneDate: o.last_done_date || null,
      nextDueDate: o.next_due_date || null,
      status: (o.obligation_status || 'Indefinido') as LegalObligation['status'],
      executionStatus: (o.execution_status || 'Pendente') as ExecutionStatus,
      base: o.base || null,
      docControlId: o.doc_control_id || null,
      notes: o.notes || null,
      createdAt: o.created_at,
    })),
  []);

  const loadProceduresFromDB = useCallback(async () => {
    const dbProcedures = await fetchProcedures();
    if (dbProcedures) setProcedures(mapProcedures(dbProcedures));
  }, [mapProcedures]);

  // Score Global de Conformidade → histórico (um registro por dia; o banco guarda no snapshot do dia)
  const scoreCompleto = useRef(false);
  const scoreRegistrado = useRef(false);

  useEffect(() => {
    if (!isSupabaseConfigured) return;

    const loadAll = async () => {
      setIsLoading(true);
      try {
        const [dbMetrics, dbProcedures, dbRecords, dbSector, dbAssessmentList, dbEmployees] = await Promise.all([
          fetchDashboardMetrics(),
          fetchProcedures(),
          fetchTrainingRecords(),
          fetchSectorChartData(),
          fetchAllAssessments(),
          fetchEmployees(),
        ]);

        if (dbMetrics) {
          setMetrics(dbMetrics);
          // O banco calcula e grava o snapshot de hoje (um por dia, fuso de Brasília; o cron das 23:55 também grava)
          saveComplianceSnapshot().catch(() => { /* não-crítico */ });
          // Variação real contra o snapshot de ~30 dias atrás (ou o mais antigo disponível); sem histórico → sem número
          fetchComplianceDelta(dbMetrics.generalCompliance).then(setComplianceDelta).catch(() => { /* não-crítico */ });
        }
        if (dbSector && dbSector.length > 0) setSectorData(dbSector);

        if (dbProcedures) {
          setProcedures(mapProcedures(dbProcedures));
        }

        if (dbRecords && dbRecords.length > 0) {
          setRecords(dbRecords.map((r: any) => {
            const isPendente = r.status === 'Pendente';
            return {
              id: r.id,
              employeeId: r.employee_id,
              employeeName: r.employees?.name || '—',
              employeeRole: r.employees?.role || '—',
              employeeAvatar: r.employees?.avatar_url || '/images/avatar_engineer.svg',
              sector: r.employees?.sector || '—',
              procedureCode: r.procedures?.code || '—',
              procedureRevision: r.procedures?.revision || undefined,
              procedureName: r.procedures?.name || '—',
              completionDate: isPendente ? '—' : (r.completion_date ? new Date(r.completion_date).toLocaleDateString('pt-BR') : '—'),
              validityDate: isPendente ? '—' : (r.validity_date ? new Date(r.validity_date).toLocaleDateString('pt-BR') : '—'),
              daysRemaining: isPendente ? 0 : (r.days_remaining ?? (r.validity_date ? Math.floor((new Date(r.validity_date).getTime() - Date.now()) / 86400000) : 0)),
              complianceRate: r.compliance_rate,
              status: r.status,
              instructor: r.instructor,
              certificateHash: r.certificate_hash,
              hours: r.procedures?.hours || 8,
              programContent: Array.isArray(r.procedures?.program_content) && r.procedures.program_content.length > 0 ? r.procedures.program_content : undefined,
            };
          }));
        }
        if (dbAssessmentList && dbAssessmentList.length > 0) {
          setAssessments(dbAssessmentList.map((a: any) => {
            const qs = (a.assessment_questions || []).map((q: any) => ({
              id: q.id,
              question: q.question,
              options: Array.isArray(q.options) ? q.options : [],
              correctOptionIndex: q.correct_index ?? 0,
              explanation: q.explanation || '',
            }));
            return {
              id: a.id,
              code: `AVAL-${a.procedure_code || a.id.slice(0, 6).toUpperCase()}`,
              title: a.title,
              procedureCode: a.procedure_code || '',
              procedureTitle: a.title,
              questionsCount: qs.length,
              minScorePercent: a.min_score_percent ?? 80,
              durationMinutes: a.duration_minutes ?? 20,
              maxAttempts: a.max_attempts ?? 2,
              tokenUuid: a.id,
              status: a.status as Assessment['status'],
              questions: qs,
              approvalRate: 0,
              totalSubmissions: 0,
              avgDurationMinutes: 0,
            };
          }));
        }
        if (dbEmployees) {
          setEmployees(dbEmployees.map((e: any) => ({
            id: e.id,
            name: e.name,
            role: e.role || '—',
            sector: e.sector || 'Operacional',
            avatarUrl: e.avatar_url || '/images/avatar_engineer.svg',
            admissionDate: e.admission_date ? new Date(e.admission_date).toLocaleDateString('pt-BR') : '—',
            cpfMasked: e.cpf ? `***.***.${e.cpf.slice(-6, -2)}-${e.cpf.slice(-2)}` : '—',
            email: e.email || '',
            phone: e.phone || undefined,
            status: e.status || 'Ativo',
          })));
        }

        // Load doc_control documents
        const dbDocuments = await fetchDocuments();
        if (dbDocuments) setDocuments(mapDocuments(dbDocuments));

        // Load legal obligations
        const dbObligations = await fetchLegalObligations();
        if (dbObligations) setObligations(mapObligations(dbObligations));

        // Load non-conformities / CAPA
        const dbNC = await fetchNonConformities();
        // Score Global só é gravado no histórico se TODOS os módulos que o compõem carregaram (senão o número sairia errado)
        // Matriz de Documentos entra no Score: se não carregou, o número do dia não é gravado
        const dbMatriz = await fetchMatrizDados();
        if (dbMatriz) setMatrizDados(dbMatriz);
        // Programas SST também entram no Score (e tiram da Matriz o item igual): sem eles o número do dia não é gravado
        const dbSst = await fetchSstProgramas();
        if (dbSst) setSstProgramas(dbSst);
        scoreCompleto.current = !!dbRecords && !!dbDocuments && !!dbObligations && !!dbNC && !!dbMatriz && !!dbSst;
        if (dbNC && dbNC.length > 0) {
          setNonConformities(dbNC.map((nc: NonConformityRow) => ({
            id: nc.id,
            code: nc.code,
            title: nc.title,
            description: nc.description ?? null,
            type: nc.type as NonConformity['type'],
            severity: nc.severity as NonConformity['severity'],
            source: nc.source as NonConformity['source'],
            detectedDate: nc.detected_date,
            deadline: nc.deadline ?? null,
            status: nc.status as NonConformity['status'],
            responsible: nc.responsible ?? null,
            sector: nc.sector ?? null,
            itemQualidade: nc.item_qualidade ?? false,
            itemAmbiental: nc.item_ambiental ?? false,
            itemSSO: nc.item_sso ?? false,
            origin: nc.origin ?? null,
            immediateAction: nc.immediate_action ?? null,
            rootCause: nc.root_cause ?? null,
            correctiveAction: nc.corrective_action ?? null,
            actionResponsible: nc.action_responsible ?? null,
            actionDeadline: nc.action_deadline ?? null,
            riskReviewRequired: nc.risk_review_required ?? false,
            changeManagementRequired: nc.change_management_required ?? false,
            actionImplemented: nc.action_implemented ?? null,
            implementationDate: nc.implementation_date ?? null,
            followUpStatus: nc.follow_up_status ?? null,
            ishikawaManpower: nc.ishikawa_manpower ?? null,
            ishikawaEnvironment: nc.ishikawa_environment ?? null,
            ishikawaMaterials: nc.ishikawa_materials ?? null,
            ishikawaMachinery: nc.ishikawa_machinery ?? null,
            ishikawaMeasurement: nc.ishikawa_measurement ?? null,
            ishikawaMethods: nc.ishikawa_methods ?? null,
            why1: nc.why1 ?? null,
            why2: nc.why2 ?? null,
            why3: nc.why3 ?? null,
            why4: nc.why4 ?? null,
            why5: nc.why5 ?? null,
            w2h_what: nc.w2h_what ?? null,
            w2h_why: nc.w2h_why ?? null,
            w2h_where: nc.w2h_where ?? null,
            w2h_when: nc.w2h_when ?? null,
            w2h_who: nc.w2h_who ?? null,
            w2h_how: nc.w2h_how ?? null,
            w2h_howMuch: nc.w2h_how_much ?? null,
            rootCauseIdentified: nc.root_cause_identified ?? null,
            effectiveness: (nc.effectiveness as NonConformity['effectiveness']) ?? null,
            effectivenessDate: nc.effectiveness_date ?? null,
            qsmsResponsible: nc.qsms_responsible ?? null,
            preventiveAction: nc.preventive_action ?? null,
            effectivenessCheck: nc.effectiveness_check ?? null,
            closedDate: nc.closed_date ?? null,
            notes: nc.notes ?? null,
            createdAt: nc.created_at,
            statusHistory: (nc.status_history ?? []) as NCStatusHistoryEntry[],
            client: nc.client ?? null,
            qnsNumber: nc.qns_number ?? null,
            endCustomer: nc.end_customer ?? null,
            chemicalProduct: nc.chemical_product ?? null,
            originLocation: nc.origin_location ?? null,
            responseD1: nc.response_d1 ?? null,
            responseD5: nc.response_d5 ?? null,
            responseD7: nc.response_d7 ?? null,
            statusD1: nc.status_d1 ?? null,
            statusD5: nc.status_d5 ?? null,
            statusD7: nc.status_d7 ?? null,
            tratativaFileUrl: nc.tratativa_file_url ?? null,
          })));
        }

        // Load normative certs from Supabase (primary source of truth)
        const dbNormative = await fetchNormativeCerts();
        if (dbNormative.length > 0) {
          const mapped = dbNormative.map(mapNormativeRow);
          setNormativeCerts(mapped);
          // Keep localStorage in sync as offline fallback
          try { localStorage.setItem('tiger-normative-certs', JSON.stringify(mapped)); } catch { /* noop */ }
        }
      } catch (err) {
        console.error('Erro ao carregar dados do Supabase:', err);
        showToast('Usando dados locais — verifique conexão com Supabase.', 'error');
      } finally {
        setIsLoading(false);
      }
    };

    loadAll();
  }, [showToast, mapProcedures, mapNormativeRow, mapDocuments, mapObligations]);

  useEffect(() => {
    if (isLoading || scoreRegistrado.current || !scoreCompleto.current) return;
    // Quem tem módulo travado enxerga só parte dos dados: o Score Global (histórico da empresa) só é gravado por quem vê tudo.
    // e só quem edita o Painel Geral (administrador/editor) — visualizador não altera o histórico.
    if (!acesso || modulosBloqueados(acesso).length > 0 || nivelNoModulo(acesso, 'visao_geral') !== 'editar') return;
    if (!complianceScore.modules.some((m) => m.total > 0)) return;
    scoreRegistrado.current = true;
    saveOverallScore(complianceScore.overall).catch(() => { /* não-crítico */ });
  }, [isLoading, complianceScore, acesso]);

  // ─── Realtime: atualiza trainings/metrics quando qualquer linha mudar ────
  const reloadLiveData = useCallback(async () => {
    try {
      const [dbRecords, dbMetrics, dbSector] = await Promise.all([
        fetchTrainingRecords(),
        fetchDashboardMetrics(),
        fetchSectorChartData(),
      ]);
      if (dbMetrics) setMetrics(dbMetrics);
      if (dbSector && dbSector.length > 0) setSectorData(dbSector);
      if (dbRecords) {
        setRecords(dbRecords.map((r: any) => ({
          id: r.id,
          employeeId: r.employee_id,
          employeeName: r.employees?.name || '—',
          employeeRole: r.employees?.role || '—',
          employeeAvatar: r.employees?.avatar_url || '/images/avatar_engineer.svg',
          sector: r.employees?.sector || '—',
          procedureCode: r.procedures?.code || '—',
          procedureRevision: r.procedures?.revision || undefined,
          procedureName: r.procedures?.name || '—',
          completionDate: r.completion_date
            ? new Date(r.completion_date).toLocaleDateString('pt-BR')
            : '—',
          validityDate: r.validity_date
            ? new Date(r.validity_date).toLocaleDateString('pt-BR')
            : '—',
          daysRemaining: r.days_remaining ?? (r.validity_date ? Math.floor((new Date(r.validity_date).getTime() - Date.now()) / 86400000) : 0),
          complianceRate: r.compliance_rate,
          status: r.status,
          instructor: r.instructor,
          certificateHash: r.certificate_hash,
          hours: r.procedures?.hours || 8,
          programContent: Array.isArray(r.procedures?.program_content) && r.procedures.program_content.length > 0 ? r.procedures.program_content : undefined,
        })));
      }
    } catch (err) {
      console.error('[realtime] reload failed:', err);
    }
  }, []);

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) return;

    const channel = supabase
      .channel('live-updates')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'trainings' },
        () => { reloadLiveData(); }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'responses' },
        () => { reloadLiveData(); }
      )
      .subscribe();

    return () => { supabase!.removeChannel(channel); };
  }, [reloadLiveData]);

  // ─── Handlers ────────────────────────────────────────────────────────────
  const handleImportCert = (rec: TrainingRecord) => {
    setRecords((prev) =>
      prev.map((r) =>
        r.id === rec.id
          ? { ...r, status: 'Certificado', daysRemaining: 365, complianceRate: 100, validityDate: new Date(Date.now() + 365 * 86400000).toLocaleDateString('pt-BR'), certificateHash: `CERT-${new Date().getFullYear()}-BR-${Math.floor(1000 + Math.random() * 9000)}` }
          : r
      )
    );
    showToast(`Certificado de ${rec.employeeName} homologado!`);
  };

  const handlePlanScheduled = (planName: string, count: number) => {
    showToast(`Plano "${planName}" gerado para ${count} colaboradores!`);
  };

  const handleProcedureCreated = (newProc: Procedure) => {
    setProcedures((prev) => [newProc, ...prev]);
    const sectors = newProc.sectors?.length ? newProc.sectors.join(', ') : newProc.sector;
    showToast(`Procedimento ${newProc.code} criado! Gerando avaliação para ${sectors}...`);
    // Dispara geração automática de avaliação logo após criar o procedimento
    handleGenerateAssessmentForProcedure(newProc);
  };

  const handleProcedureImported = (importedProc: Procedure) => {
    setProcedures((prev) => [importedProc, ...prev]);
    showToast(`Procedimento ${importedProc.code} importado com ${importedProc.questionsCount} questões!`);
  };

  const handleViewHistory = useCallback((rec: TrainingRecord) => {
    setHistoryRecord(rec);
  }, []);

  const handleViewEmployeeHistory = useCallback(
    (id: string, name: string, role?: string, sector?: string) => {
      setEmployeeHistoryTarget({ id, name, role, sector });
    },
    []
  );

  const handleSaveTrainingRecord = useCallback(async () => {
    showToast('Certificação registrada com sucesso!');
    await reloadLiveData();
  }, [showToast, reloadLiveData]);

  const handleAssessmentCompleted = useCallback((score: number, passed: boolean) => {
    if (passed) {
      showToast(`Aprovado com ${score}%! Certificado emitido.`);
    } else {
      showToast(`Nota ${score}% — abaixo do mínimo de ${selectedAssessmentForTaker?.minScorePercent ?? 80}%. Reteste disponível.`, 'error');
    }
    // Aprovado ou reprovado, a prova muda o treinamento (certificado ou reciclagem): recarrega a matriz e o painel
    reloadLiveData();
  }, [showToast, reloadLiveData, selectedAssessmentForTaker]);

  const handleApproveAssessment = async (id: string) => {
    const ok = await updateAssessmentStatus(id, 'Ativa');
    if (!ok) {
      showToast('Erro ao aprovar avaliação.', 'error');
      return;
    }

    setAssessments((prev) => prev.map((a) => a.id === id ? { ...a, status: 'Ativa' } : a));
    showToast('Avaliação aprovada! Vinculando aos colaboradores dos setores...');

    // Busca a avaliação aprovada para encontrar o procedimento e seus setores
    const assessment = assessments.find((a) => a.id === id);
    if (!assessment) {
      console.warn('handleApproveAssessment: avaliação não encontrada no estado', id);
      return;
    }

    let proc = procedures.find((p) => p.code === assessment.procedureCode);
    if (!proc) {
      // A lista local pode estar desatualizada: busca no banco antes de desistir (sem pedir para recarregar a página)
      const dbProcs = await fetchProcedures();
      if (dbProcs) {
        const atualizados = mapProcedures(dbProcs);
        setProcedures(atualizados);
        proc = atualizados.find((p) => p.code === assessment.procedureCode);
      }
    }
    if (!proc) {
      console.warn('handleApproveAssessment: procedimento não encontrado para código', assessment.procedureCode);
      showToast('Avaliação ativa! Procedimento não localizado — vincule os colaboradores pela Matriz.', 'error');
      return;
    }

    const sectors = proc.sectors?.length ? proc.sectors : (proc.sector ? [proc.sector] : []);
    if (sectors.length === 0) {
      showToast('Avaliação ativa! Nenhum setor configurado para este procedimento.');
      return;
    }

    const { count } = await autoGenerateMatrixForProcedure(proc.id, sectors);
    if (count > 0) {
      // Recarrega os registros da matriz para refletir os novos pendentes
      const updated = await fetchTrainingRecords();
      if (updated) {
        setRecords(updated.map((r: any) => {
          const isPendente = r.status === 'Pendente';
          return {
            id: r.id,
            employeeId: r.employee_id,
            employeeName: r.employees?.name || '—',
            employeeRole: r.employees?.role || '—',
            employeeAvatar: r.employees?.avatar_url || '/images/avatar_engineer.svg',
            sector: r.employees?.sector || '—',
            procedureCode: r.procedures?.code || '—',
            procedureRevision: r.procedures?.revision || undefined,
            procedureName: r.procedures?.name || '—',
            completionDate: isPendente ? '—' : (r.completion_date ? new Date(r.completion_date).toLocaleDateString('pt-BR') : '—'),
            validityDate: isPendente ? '—' : (r.validity_date ? new Date(r.validity_date).toLocaleDateString('pt-BR') : '—'),
            daysRemaining: isPendente ? 0 : (r.days_remaining ?? (r.validity_date ? Math.floor((new Date(r.validity_date).getTime() - Date.now()) / 86400000) : 0)),
            status: r.status || 'Pendente',
            complianceRate: r.compliance_rate ?? 0,
            instructor: r.instructor,
            certificateHash: r.certificate_hash || undefined,
            hours: r.procedures?.hours || 8,
            programContent: Array.isArray(r.procedures?.program_content) && r.procedures.program_content.length > 0 ? r.procedures.program_content : undefined,
          };
        }));
      }
      showToast(`✅ Avaliação ativa! ${count} colaborador(es) de "${sectors.join(', ')}" vinculado(s) automaticamente.`);
    } else {
      showToast('Avaliação ativa! Todos os colaboradores do setor já estão na matriz.');
    }
  };

  const handleArchiveAssessment = async (id: string) => {
    const ok = await updateAssessmentStatus(id, 'Encerrada');
    if (ok) {
      setAssessments((prev) => prev.map((a) => a.id === id ? { ...a, status: 'Encerrada' } : a));
      showToast('Avaliação encerrada.');
    } else {
      showToast('Erro ao encerrar avaliação.', 'error');
    }
  };

  const handleDeleteAssessment = async (id: string) => {
    const ok = await deleteAssessment(id);
    if (ok) {
      setAssessments((prev) => prev.filter((a) => a.id !== id));
      showToast('Rascunho descartado. Você pode gerar novamente.');
    } else {
      showToast('Erro ao descartar avaliação.', 'error');
    }
  };

  const handleGenerateEmployeeLink = async (assessmentId: string, employeeId: string): Promise<string | null> => {
    try {
      const r = await gerarLinkProva(assessmentId, employeeId);
      if ('erro' in r) {
        showToast(r.erro || 'Erro ao gerar link para o colaborador.', 'error');
        return null;
      }
      return r.tokenUuid;
    } catch {
      showToast('Erro ao gerar link.', 'error');
      return null;
    }
  };

  const handleGenerateAssessmentForProcedure = async (proc: Procedure): Promise<boolean> => {
    try {
      const res = await fetchAutenticado('/api/gemini/generate-questions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          promptText: [
            `Procedimento: ${proc.name}`,
            `Código: ${proc.code}`,
            proc.revision ? `Revisão: ${proc.revision}` : '',
            proc.criticality ? `Criticidade: ${proc.criticality}` : '',
            proc.sectors?.length ? `Setores: ${proc.sectors.join(', ')}` : '',
            (proc.description || proc.application)
              ? `Descrição/Conteúdo: ${proc.description || proc.application}`
              : '',
          ].filter(Boolean).join('\n'),
          procedureCode: proc.code,
          procedureName: proc.name,
          fileUrl: proc.fileUrl ?? null,
        }),
      });
      const qData = await res.json();
      if (!qData.questions?.length) {
        const errMsg = qData.error || 'IA não retornou questões. Tente novamente.';
        showToast(errMsg, 'error');
        return false;
      }
      // Avisa se usou questões padrão (Gemini indisponível ou sem chave configurada)
      if (qData.source === 'mock') {
        const reason = qData.geminiError || 'IA indisponível';
        console.warn('Usando questões padrão. Motivo:', reason);
        showToast(`Questões padrão geradas — IA indisponível. Configure GEMINI_API_KEY no Vercel para questões personalizadas ao procedimento.`, 'error');
        // Continua — salva as questões padrão mesmo assim
      }
      const newId = await saveAssessmentDraft({
        procedure_code: proc.code,
        title: proc.name,
        questions: qData.questions.map((q: any) => ({
          question: q.question,
          options: q.options,
          correct_index: q.correctOptionIndex ?? 0,
          explanation: q.explanation || '',
        })),
      });
      if (!newId) { showToast('Erro ao salvar avaliação.', 'error'); return false; }
      const qs = qData.questions.map((q: any, i: number) => ({
        id: `q-${newId}-${i}`,
        question: q.question,
        options: q.options,
        correctOptionIndex: q.correctOptionIndex ?? 0,
        explanation: q.explanation || '',
      }));
      const newAssessment: Assessment = {
        id: newId,
        code: `AVAL-${proc.code}`,
        title: proc.name,
        procedureCode: proc.code,
        procedureTitle: proc.name,
        questionsCount: qs.length,
        minScorePercent: 80,
        durationMinutes: Math.max(20, Math.round(qs.length * 2)),
        maxAttempts: 2,
        tokenUuid: newId,
        status: 'Rascunho',
        questions: qs,
        approvalRate: 0,
        totalSubmissions: 0,
        avgDurationMinutes: 0,
      };
      setAssessments((prev) => [newAssessment, ...prev]);
      showToast(`Avaliação de "${proc.code}" gerada! Revise e aprove.`);
      return true;
    } catch (err) {
      console.error('handleGenerateAssessmentForProcedure:', err);
      showToast('Erro ao gerar avaliação via IA.', 'error');
      return false;
    }
  };

  const handleProcedureUpdated = useCallback(async (id: string, data: {
    name?: string; revision?: string; status?: string; criticality?: string;
    docType?: string; docLastRevisionDate?: string | null;
    docRevisionMonths?: number; docResponsible?: string | null;
    revisionNotes?: string; procedureCode?: string; programContent?: string[];
  }) => {
    const result = await updateProcedure(id, data);
    if (result.error) {
      showToast('Erro ao atualizar procedimento: ' + result.error, 'error');
      return;
    }
    // Registra histórico de revisão quando há data de última revisão
    if (data.docLastRevisionDate && data.procedureCode) {
      await saveRevisionHistory({
        procedureId: id,
        procedureCode: data.procedureCode,
        revision: data.revision,
        revisionDate: data.docLastRevisionDate,
        responsible: data.docResponsible,
        notes: data.revisionNotes,
      });
    }
    showToast('Procedimento atualizado ✓');
    // Reload procedures from DB so trigger-computed fields refresh
    const dbProcs = await fetchProcedures();
    if (dbProcs) setProcedures(mapProcedures(dbProcs));
  }, [showToast]);

  const handleSaveDocument = useCallback(async (data: DocControlInput) => {
    const result = await saveDocument(data);
    if (result.error) {
      showToast('Erro ao salvar documento: ' + result.error, 'error');
      return;
    }
    showToast(`Documento ${data.code} cadastrado ✓`);
    // Reload from DB to get trigger-computed status
    const dbDocs = await fetchDocuments();
    if (dbDocs) setDocuments(mapDocuments(dbDocs));
  }, [showToast, mapDocuments]);

  const handleUpdateDocument = useCallback(async (id: string, data: DocControlInput) => {
    const result = await updateDocument(id, data);
    if (result.error) {
      showToast('Não foi possível salvar as alterações: ' + result.error, 'error');
      return;
    }
    showToast(`Documento ${data.code} atualizado ✓`);
    // recarrega para trazer o status e a fase calculados pelo banco
    const dbDocs = await fetchDocuments();
    if (dbDocs) setDocuments(mapDocuments(dbDocs));
  }, [showToast, mapDocuments]);

  const handleSaveObligation = useCallback(async (data: {
    title: string; description?: string; frequency: string;
    responsible?: string; lastDoneDate?: string;
    base?: string; docControlId?: string; notes?: string;
  }) => {
    const result = await saveLegalObligation(data);
    if (result.error) {
      showToast('Erro ao salvar condicionante: ' + result.error, 'error');
      return;
    }
    showToast(`Condicionante "${data.title}" cadastrada ✓`);
    const dbObs = await fetchLegalObligations();
    if (dbObs) setObligations(mapObligations(dbObs));
  }, [showToast, mapObligations]);

  const handleDeleteObligation = useCallback(async (id: string, title: string) => {
    const result = await deleteLegalObligation(id);
    if (result.error) {
      showToast('Não foi possível excluir a condicionante: ' + result.error, 'error');
      return false;
    }
    showToast(`Condicionante "${title}" excluída ✓`);
    const dbObs = await fetchLegalObligations();
    if (dbObs) setObligations(mapObligations(dbObs));
    return true;
  }, [showToast, mapObligations]);

  const handleDeleteDocument = useCallback(async (id: string, label: string) => {
    const result = await deleteDocControl(id);
    if (result.error) {
      showToast('Não foi possível excluir o documento: ' + result.error, 'error');
      return false;
    }
    showToast(`Documento "${label}" excluído ✓`);
    // as condicionantes ligadas a ele ficam sem vínculo (o banco faz isso) → recarrega as duas listas
    const [dbDocs, dbObs] = await Promise.all([fetchDocuments(), fetchLegalObligations()]);
    if (dbDocs) setDocuments(mapDocuments(dbDocs));
    if (dbObs) setObligations(mapObligations(dbObs));
    return true;
  }, [showToast, mapDocuments, mapObligations]);

  const handleAddRealization = useCallback(async (data: {
    obligationId: string;
    doneDate: string;
    notes?: string;
    executionStatus: string;
    file?: File | null;
  }) => {
    const result = await addObligationRealization(data);
    if (result.error) {
      showToast('Erro ao registrar realização: ' + result.error, 'error');
      return;
    }
    showToast('Realização registrada ✓');
    const dbObs = await fetchLegalObligations();
    if (dbObs) setObligations(mapObligations(dbObs));
  }, [showToast, mapObligations]);

  const handleLoadRealizations = useCallback(async (obligationId: string): Promise<ObligationRealization[]> => {
    const raw = await fetchObligationRealizations(obligationId);
    return raw.map((r: any) => ({
      id: r.id,
      obligationId: r.obligation_id,
      doneDate: r.done_date,
      notes: r.notes || null,
      fileUrl: r.file_url || null,
      fileName: r.file_name || null,
      createdAt: r.created_at,
    }));
  }, []);

  const handleAddDocRenewal = useCallback(async (data: {
    docControlId: string;
    eventDate: string;
    notes?: string;
    renewalStatus: string;
    file?: File | null;
    newIssueDate?: string;
    newExpiryDate?: string;
  }) => {
    const result = await addDocControlRenewal(data);
    if (result.error) {
      showToast('Erro ao registrar renovação: ' + result.error, 'error');
      return;
    }
    showToast('Renovação registrada ✓');
    const dbDocs = await fetchDocuments();
    if (dbDocs) setDocuments(mapDocuments(dbDocs));
  }, [showToast, mapDocuments]);

  const handleLoadDocRenewals = useCallback(async (docControlId: string): Promise<DocControlRenewal[]> => {
    const raw = await fetchDocControlRenewals(docControlId);
    return raw.map((r: any) => ({
      id: r.id,
      docControlId: r.doc_control_id,
      eventDate: r.event_date,
      notes: r.notes || null,
      fileUrl: r.file_url || null,
      fileName: r.file_name || null,
      renewalStatus: (r.renewal_status || 'Em processo') as RenewalStatus,
      createdAt: r.created_at,
    }));
  }, []);

  // ─── NC / CAPA handlers ──────────────────────────────────────────────────────
  // Garante que w2h_when seja sempre YYYY-MM-DD ou null (coluna DATE no Supabase)
  const sanitizeDateField = (val: string | null | undefined): string | null => {
    if (!val) return null;
    return /^\d{4}-\d{2}-\d{2}$/.test(val) ? val : null;
  };

  const handleSaveNC = useCallback(async (data: NCFormData, id?: string) => {
    const now = new Date().toISOString();

    if (id) {
      // Determine if status changed and build updated history
      const existing = nonConformities.find((nc) => nc.id === id);
      const prevHistory: NCStatusHistoryEntry[] = existing?.statusHistory ?? [];
      const newHistory: NCStatusHistoryEntry[] = existing && existing.status !== data.status
        ? [...prevHistory, { status: data.status, changedAt: now }]
        : prevHistory;

      const payload: Partial<Omit<NonConformityRow, 'id' | 'created_at'>> = {
        code: data.code,
        title: data.title,
        description: data.description || null,
        type: data.type,
        severity: data.severity,
        source: data.source,
        detected_date: data.detectedDate,
        deadline: data.deadline || null,
        status: data.status,
        responsible: data.responsible || null,
        sector: data.sector || null,
        item_qualidade: data.itemQualidade,
        item_ambiental: data.itemAmbiental,
        item_sso: data.itemSSO,
        origin: data.origin || null,
        immediate_action: data.immediateAction || null,
        root_cause: data.rootCause || null,
        corrective_action: data.correctiveAction || null,
        action_responsible: data.actionResponsible || null,
        action_deadline: data.actionDeadline || null,
        risk_review_required: data.riskReviewRequired,
        change_management_required: data.changeManagementRequired,
        action_implemented: data.actionImplemented || null,
        implementation_date: data.implementationDate || null,
        follow_up_status: data.followUpStatus || null,
        ishikawa_manpower: data.ishikawaManpower || null,
        ishikawa_environment: data.ishikawaEnvironment || null,
        ishikawa_materials: data.ishikawaMaterials || null,
        ishikawa_machinery: data.ishikawaMachinery || null,
        ishikawa_measurement: data.ishikawaMeasurement || null,
        ishikawa_methods: data.ishikawaMethods || null,
        why1: data.why1 || null,
        why2: data.why2 || null,
        why3: data.why3 || null,
        why4: data.why4 || null,
        why5: data.why5 || null,
        w2h_what: data.w2h_what || null,
        w2h_why: data.w2h_why || null,
        w2h_where: data.w2h_where || null,
        w2h_when: sanitizeDateField(data.w2h_when),
        w2h_who: data.w2h_who || null,
        w2h_how: data.w2h_how || null,
        w2h_how_much: data.w2h_howMuch || null,
        root_cause_identified: data.rootCauseIdentified || null,
        effectiveness: data.effectiveness !== '' ? data.effectiveness : null,
        effectiveness_date: data.effectivenessDate || null,
        qsms_responsible: data.qsmsResponsible || null,
        preventive_action: data.preventiveAction || null,
        effectiveness_check: data.effectivenessCheck || null,
        closed_date: data.status === 'Encerrada' ? now.split('T')[0] : null,
        notes: data.notes || null,
        status_history: newHistory,
        client: data.client || null,
        qns_number: data.qnsNumber || null,
        end_customer: data.endCustomer || null,
        chemical_product: data.chemicalProduct || null,
        origin_location: data.originLocation || null,
        response_d1: data.responseD1 || null,
        response_d5: data.responseD5 || null,
        response_d7: data.responseD7 || null,
        status_d1: data.statusD1 || null,
        status_d5: data.statusD5 || null,
        status_d7: data.statusD7 || null,
      };

      const ok = await updateNonConformity(id, payload);
      if (!ok) { showToast('Erro ao atualizar NC/CAPA.', 'error'); return; }
      setNonConformities((prev) =>
        prev.map((nc) =>
          nc.id === id
            ? {
                ...nc,
                ...data,
                effectiveness: data.effectiveness !== '' ? data.effectiveness : null,
                detectedDate: data.detectedDate,
                deadline: data.deadline || null,
                closedDate: data.status === 'Encerrada' ? now.split('T')[0] : nc.closedDate,
                statusHistory: newHistory,
              }
            : nc,
        ),
      );
      showToast('NC/CAPA atualizada ✓');
    } else {
      const initialHistory: NCStatusHistoryEntry[] = [{ status: data.status, changedAt: now }];
      const payload: Omit<NonConformityRow, 'id' | 'created_at'> = {
        code: data.code,
        title: data.title,
        description: data.description || null,
        type: data.type,
        severity: data.severity,
        source: data.source,
        detected_date: data.detectedDate,
        deadline: data.deadline || null,
        status: data.status,
        responsible: data.responsible || null,
        sector: data.sector || null,
        item_qualidade: data.itemQualidade,
        item_ambiental: data.itemAmbiental,
        item_sso: data.itemSSO,
        origin: data.origin || null,
        immediate_action: data.immediateAction || null,
        root_cause: data.rootCause || null,
        corrective_action: data.correctiveAction || null,
        action_responsible: data.actionResponsible || null,
        action_deadline: data.actionDeadline || null,
        risk_review_required: data.riskReviewRequired,
        change_management_required: data.changeManagementRequired,
        action_implemented: data.actionImplemented || null,
        implementation_date: data.implementationDate || null,
        follow_up_status: data.followUpStatus || null,
        ishikawa_manpower: data.ishikawaManpower || null,
        ishikawa_environment: data.ishikawaEnvironment || null,
        ishikawa_materials: data.ishikawaMaterials || null,
        ishikawa_machinery: data.ishikawaMachinery || null,
        ishikawa_measurement: data.ishikawaMeasurement || null,
        ishikawa_methods: data.ishikawaMethods || null,
        why1: data.why1 || null,
        why2: data.why2 || null,
        why3: data.why3 || null,
        why4: data.why4 || null,
        why5: data.why5 || null,
        w2h_what: data.w2h_what || null,
        w2h_why: data.w2h_why || null,
        w2h_where: data.w2h_where || null,
        w2h_when: sanitizeDateField(data.w2h_when),
        w2h_who: data.w2h_who || null,
        w2h_how: data.w2h_how || null,
        w2h_how_much: data.w2h_howMuch || null,
        root_cause_identified: data.rootCauseIdentified || null,
        effectiveness: data.effectiveness !== '' ? data.effectiveness : null,
        effectiveness_date: data.effectivenessDate || null,
        qsms_responsible: data.qsmsResponsible || null,
        preventive_action: data.preventiveAction || null,
        effectiveness_check: data.effectivenessCheck || null,
        closed_date: data.status === 'Encerrada' ? now.split('T')[0] : null,
        notes: data.notes || null,
        status_history: initialHistory,
        client: data.client || null,
        qns_number: data.qnsNumber || null,
        end_customer: data.endCustomer || null,
        chemical_product: data.chemicalProduct || null,
        origin_location: data.originLocation || null,
        response_d1: data.responseD1 || null,
        response_d5: data.responseD5 || null,
        response_d7: data.responseD7 || null,
        status_d1: data.statusD1 || null,
        status_d5: data.statusD5 || null,
        status_d7: data.statusD7 || null,
      };

      const newId = await saveNonConformity(payload);
      if (!newId) { showToast('Erro ao registrar NC/CAPA.', 'error'); return; }
      const newNC: NonConformity = {
        id: newId,
        code: data.code,
        title: data.title,
        description: data.description || null,
        type: data.type,
        severity: data.severity,
        source: data.source,
        detectedDate: data.detectedDate,
        deadline: data.deadline || null,
        status: data.status,
        responsible: data.responsible || null,
        sector: data.sector || null,
        itemQualidade: data.itemQualidade,
        itemAmbiental: data.itemAmbiental,
        itemSSO: data.itemSSO,
        origin: data.origin || null,
        immediateAction: data.immediateAction || null,
        rootCause: data.rootCause || null,
        correctiveAction: data.correctiveAction || null,
        actionResponsible: data.actionResponsible || null,
        actionDeadline: data.actionDeadline || null,
        riskReviewRequired: data.riskReviewRequired,
        changeManagementRequired: data.changeManagementRequired,
        actionImplemented: data.actionImplemented || null,
        implementationDate: data.implementationDate || null,
        followUpStatus: data.followUpStatus || null,
        ishikawaManpower: data.ishikawaManpower || null,
        ishikawaEnvironment: data.ishikawaEnvironment || null,
        ishikawaMaterials: data.ishikawaMaterials || null,
        ishikawaMachinery: data.ishikawaMachinery || null,
        ishikawaMeasurement: data.ishikawaMeasurement || null,
        ishikawaMethods: data.ishikawaMethods || null,
        why1: data.why1 || null,
        why2: data.why2 || null,
        why3: data.why3 || null,
        why4: data.why4 || null,
        why5: data.why5 || null,
        w2h_what: data.w2h_what || null,
        w2h_why: data.w2h_why || null,
        w2h_where: data.w2h_where || null,
        w2h_when: data.w2h_when || null,
        w2h_who: data.w2h_who || null,
        w2h_how: data.w2h_how || null,
        w2h_howMuch: data.w2h_howMuch || null,
        rootCauseIdentified: data.rootCauseIdentified || null,
        effectiveness: data.effectiveness !== '' ? data.effectiveness : null,
        effectivenessDate: data.effectivenessDate || null,
        qsmsResponsible: data.qsmsResponsible || null,
        preventiveAction: data.preventiveAction || null,
        effectivenessCheck: data.effectivenessCheck || null,
        closedDate: data.status === 'Encerrada' ? now.split('T')[0] : null,
        notes: data.notes || null,
        createdAt: now,
        statusHistory: initialHistory,
        client: data.client || null,
        qnsNumber: data.qnsNumber || null,
        endCustomer: data.endCustomer || null,
        chemicalProduct: data.chemicalProduct || null,
        originLocation: data.originLocation || null,
        responseD1: data.responseD1 || null,
        responseD5: data.responseD5 || null,
        responseD7: data.responseD7 || null,
        statusD1: data.statusD1 || null,
        statusD5: data.statusD5 || null,
        statusD7: data.statusD7 || null,
      };
      setNonConformities((prev) => [newNC, ...prev]);
      showToast(`NC ${data.code} registrada ✓`);
    }
  }, [showToast, nonConformities]);

  const handleDeleteNC = useCallback(async (id: string) => {
    const ok = await deleteNonConformity(id);
    if (!ok) { showToast('Erro ao excluir NC/CAPA.', 'error'); return; }
    setNonConformities((prev) => prev.filter((nc) => nc.id !== id));
    showToast('NC/CAPA excluída.');
  }, [showToast]);

  const handleExportData = (format: 'csv' | 'json' | 'print') => {
    if (format === 'csv') {
      const headers = 'Colaborador,Cargo,Setor,Procedimento,DataConclusao,Validade,DiasRestantes,Conformidade,Status\n';
      const rows = records
        .map((r) => `"${r.employeeName}","${r.employeeRole}","${r.sector}","${r.procedureCode}","${r.completionDate}","${r.validityDate}",${r.daysRemaining},${r.complianceRate}%,"${r.status}"`)
        .join('\n');
      const blob = new Blob(['\uFEFF' + headers + rows], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `matriz_conformidade_qsms_${new Date().toISOString().split('T')[0]}.csv`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Download da matriz CSV iniciado!');
    } else if (format === 'json') {
      const blob = new Blob([JSON.stringify(records, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `matriz_qsms_${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
      showToast('Download JSON iniciado!');
    } else {
      window.print();
    }
  };

  return (
    <div className="native-light h-screen bg-slate-50 dark:bg-[#060b18] text-slate-800 flex font-sans antialiased overflow-hidden">
      <Sidebar
        currentTab={currentTab}
        podeVerAba={podeVerAba}
        onSelectTab={(tab) => { setCurrentTab(tab); setAvisosPedido(0); setMenuMobileAberto(false); }}
        mobileOpen={menuMobileAberto}
        onCloseMobile={() => setMenuMobileAberto(false)}
      />

      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto overflow-x-hidden">
        <Header
          currentTab={currentTab}
          isSupabaseConnected={isSupabaseConfigured}
          onOpenMenu={() => setMenuMobileAberto(true)}
        />

        {isLoading && (
          <div className="flex items-center gap-2 px-6 py-2 bg-blue-50 border-b border-blue-100 text-xs text-blue-700">
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
            Carregando dados do Supabase...
          </div>
        )}

        <AvisoMfa ehAdmin={acesso.perfil === 'admin'} />
        <AvisoSeguranca ehAdmin={acesso.perfil === 'admin'} onVer={() => { setAvisosPedido((n) => n + 1); setCurrentTab('usuarios'); }} />

        <main className={`${TELAS_ESCURAS.has(currentTab) ? 'native-dark' : 'native-light'} flex-1 pb-12`}>
          {nivelDaTela === 'nenhum' ? (
            <SemAcessoModulo aba={currentTab} onIrParaInicio={() => setCurrentTab(primeiraAbaPermitida(acesso))} />
          ) : (<>
          {nivelDaTela === 'ver' && <FaixaSomenteLeitura />}
          {(currentTab === 'relatorio' || currentTab === 'plano-anual') && (
            <AvisoModulosBloqueados nomes={modulosBloqueados(acesso)} />
          )}
          {currentTab === 'dashboard' && (
            <DashboardScreen
              metrics={adjustedMetrics}
              sectorData={sectorData}
              projectionData={projectionData}
              criticalTrainings={[
                ...records.filter((r) => r.status !== 'Certificado' || r.daysRemaining <= 90),
                ...normativeAsTraining,
              ]}
              onOpenNewPlanModal={() => setIsNewPlanModalOpen(true)}
              onImportCert={handleImportCert}
              complianceDelta={complianceDelta}
            />
          )}
          {currentTab === 'procedimentos' && (
            <ProceduresScreen
              procedures={procedures}
              onOpenNewProcedureAiModal={() => setIsNewProcedureModalOpen(true)}
              onSelectProcedure={(p) => setSelectedProcedureDetails(p)}
              onImportDocument={() => setIsImportDocOpen(true)}
              onManageExam={(p) => setSelectedExamProcedure(p)}
              onProcedureCreated={loadProceduresFromDB}
              onEditProcedure={handleProcedureUpdated}
            />
          )}
          {currentTab === 'provas' && (
            <AssessmentsScreen
              procedures={procedures}
              assessments={assessments}
              records={records}
              employees={employees}
              onApproveAssessment={handleApproveAssessment}
              onArchiveAssessment={handleArchiveAssessment}
              onDeleteAssessment={handleDeleteAssessment}
              onOpenAssessmentTaker={(a) => {
                setSelectedAssessmentForTaker(a);
                setIsAssessmentTakerOpen(true);
              }}
              onGenerateAssessment={handleGenerateAssessmentForProcedure}
              onGenerateEmployeeLink={handleGenerateEmployeeLink}
              onSyncMatrix={async () => {
                showToast('Sincronizando matriz com procedimentos ativos...');
                const { total } = await syncMatrixForAllActiveProcedures();
                if (total > 0) {
                  const updated = await fetchTrainingRecords();
                  if (updated) {
                    setRecords(updated.map((r: any) => {
                      const isPendente = r.status === 'Pendente';
                      return {
                        id: r.id,
                        employeeId: r.employee_id,
                        employeeName: r.employees?.name || '—',
                        employeeRole: r.employees?.role || '—',
                        employeeAvatar: r.employees?.avatar_url || '/images/avatar_engineer.svg',
                        sector: r.employees?.sector || '—',
                        procedureCode: r.procedures?.code || '—',
                        procedureRevision: r.procedures?.revision || undefined,
                        procedureName: r.procedures?.name || '—',
                        completionDate: isPendente ? '—' : (r.completion_date ? new Date(r.completion_date).toLocaleDateString('pt-BR') : '—'),
                        validityDate: isPendente ? '—' : (r.validity_date ? new Date(r.validity_date).toLocaleDateString('pt-BR') : '—'),
                        daysRemaining: isPendente ? 0 : (r.days_remaining ?? 0),
                        complianceRate: r.compliance_rate ?? 0,
                        status: r.status || 'Pendente',
                        instructor: r.instructor,
                        certificateHash: r.certificate_hash || undefined,
                        hours: r.procedures?.hours || 8,
                        programContent: Array.isArray(r.procedures?.program_content) && r.procedures.program_content.length > 0 ? r.procedures.program_content : undefined,
                      };
                    }));
                  }
                  showToast(`✅ ${total} registro(s) criado(s) na matriz.`);
                } else {
                  showToast('Matriz já está sincronizada.');
                }
              }}
            />
          )}
          {currentTab === 'matriz-documentos' && (
            <MatrizDocumentosScreen onToast={showToast} onNavigate={setCurrentTab} onDadosAtualizados={setMatrizDados} />
          )}
          {currentTab === 'doc-controle' && (
            <DocControlScreen
              documents={documents}
              onDocumentSaved={handleSaveDocument}
              onDocumentUpdated={handleUpdateDocument}
              onAddRenewal={handleAddDocRenewal}
              onLoadRenewals={handleLoadDocRenewals}
              onDelete={handleDeleteDocument}
              linkedObligations={obligations.reduce<Record<string, number>>((m, o) => {
                if (o.docControlId) m[o.docControlId] = (m[o.docControlId] ?? 0) + 1;
                return m;
              }, {})}
            />
          )}
          {currentTab === 'obrigacoes-legais' && (
            <LegalObligationsScreen
              obligations={obligations}
              documents={documents}
              onObligationSaved={handleSaveObligation}
              onAddRealization={handleAddRealization}
              onLoadRealizations={handleLoadRealizations}
              onDelete={handleDeleteObligation}
            />
          )}
          {currentTab === 'colaboradores' && <EmployeesScreen />}
          {currentTab === 'certificados' && (
            <CertificatesScreen
              records={records}
              normativeCerts={normativeCerts}
              onSaveNormativeCert={handleSaveNormativeCert}
              onAttachNormativeCert={handleAttachNormativeCert}
            />
          )}
          {currentTab === 'matriz' && (
            <MatrixScreen
              records={records}
              assessments={assessments}
              onRegisterEmployee={() => setCurrentTab('colaboradores')}
              employees={employees}
              onSendLink={handleGenerateEmployeeLink}
              onRegisterTraining={(rec) => {
                setPrefillTrainingRecord(rec);
                setIsRegisterTrainingOpen(true);
              }}
              onViewHistory={handleViewHistory}
              onViewEmployeeHistory={handleViewEmployeeHistory}
            />
          )}
          {(currentTab === 'nc-capa' || currentTab === 'nc-rnc') && (
            <NCCAPAScreen
              items={nonConformities}
              onSave={handleSaveNC}
              onDelete={handleDeleteNC}
            />
          )}
          {currentTab === 'nc-roi' && <NCROIScreen />}
          {currentTab === 'nc-dashboard' && <NCDashboardScreen />}
          {currentTab === 'auditoria-interna' && <AuditScreen />}
          {currentTab === 'relatorio' && (
            <ManagementReportScreen
              documents={documents}
              obligations={obligations}
              records={records}
              nonConformities={nonConformities}
              complianceScore={complianceScore}
              onRefresh={async () => {
                const [dbDocs, dbObs, dbRecs, dbNC, dbMatriz, dbSst] = await Promise.all([
                  fetchDocuments(),
                  fetchLegalObligations(),
                  fetchTrainingRecords(),
                  fetchNonConformities(),
                  fetchMatrizDados(),
                  fetchSstProgramas(),
                ]);
                if (dbMatriz) setMatrizDados(dbMatriz);
                if (dbSst) setSstProgramas(dbSst);
                if (dbDocs) setDocuments(mapDocuments(dbDocs));
                if (dbObs) setObligations(mapObligations(dbObs));
                if (dbRecs && dbRecs.length > 0) {
                  setRecords(dbRecs.map((r: any) => {
                    const isPendente = r.status === 'Pendente';
                    return {
                      id: r.id,
                      employeeId: r.employee_id,
                      employeeName: r.employees?.name || '—',
                      employeeRole: r.employees?.role || '—',
                      employeeAvatar: r.employees?.avatar_url || '/images/avatar_engineer.svg',
                      sector: r.employees?.sector || '—',
                      procedureCode: r.procedures?.code || '—',
                      procedureRevision: r.procedures?.revision || undefined,
                      procedureName: r.procedures?.name || '—',
                      completionDate: isPendente ? '—' : (r.completion_date ? new Date(r.completion_date).toLocaleDateString('pt-BR') : '—'),
                      validityDate: isPendente ? '—' : (r.validity_date ? new Date(r.validity_date).toLocaleDateString('pt-BR') : '—'),
                      daysRemaining: isPendente ? 0 : (r.days_remaining ?? 0),
                      complianceRate: r.compliance_rate ?? 0,
                      status: r.status || 'Pendente',
                      instructor: r.instructor,
                      certificateHash: r.certificate_hash || undefined,
                      hours: r.procedures?.hours || 8,
                      programContent: Array.isArray(r.procedures?.program_content) && r.procedures.program_content.length > 0 ? r.procedures.program_content : undefined,
                    };
                  }));
                }
                if (dbNC && dbNC.length > 0) {
                  setNonConformities(dbNC.map((nc: NonConformityRow) => ({
                    id: nc.id,
                    code: nc.code,
                    title: nc.title,
                    description: nc.description ?? null,
                    type: nc.type as NonConformity['type'],
                    severity: nc.severity as NonConformity['severity'],
                    source: nc.source as NonConformity['source'],
                    detectedDate: nc.detected_date,
                    deadline: nc.deadline ?? null,
                    status: nc.status as NonConformity['status'],
                    responsible: nc.responsible ?? null,
                    sector: nc.sector ?? null,
                    itemQualidade: nc.item_qualidade ?? false,
                    itemAmbiental: nc.item_ambiental ?? false,
                    itemSSO: nc.item_sso ?? false,
                    origin: nc.origin ?? null,
                    immediateAction: nc.immediate_action ?? null,
                    rootCause: nc.root_cause ?? null,
                    correctiveAction: nc.corrective_action ?? null,
                    actionResponsible: nc.action_responsible ?? null,
                    actionDeadline: nc.action_deadline ?? null,
                    riskReviewRequired: nc.risk_review_required ?? false,
                    changeManagementRequired: nc.change_management_required ?? false,
                    actionImplemented: nc.action_implemented ?? null,
                    implementationDate: nc.implementation_date ?? null,
                    followUpStatus: nc.follow_up_status ?? null,
                    ishikawaManpower: nc.ishikawa_manpower ?? null,
                    ishikawaEnvironment: nc.ishikawa_environment ?? null,
                    ishikawaMaterials: nc.ishikawa_materials ?? null,
                    ishikawaMachinery: nc.ishikawa_machinery ?? null,
                    ishikawaMeasurement: nc.ishikawa_measurement ?? null,
                    ishikawaMethods: nc.ishikawa_methods ?? null,
                    why1: nc.why1 ?? null,
                    why2: nc.why2 ?? null,
                    why3: nc.why3 ?? null,
                    why4: nc.why4 ?? null,
                    why5: nc.why5 ?? null,
                    w2h_what: nc.w2h_what ?? null,
                    w2h_why: nc.w2h_why ?? null,
                    w2h_where: nc.w2h_where ?? null,
                    w2h_when: nc.w2h_when ?? null,
                    w2h_who: nc.w2h_who ?? null,
                    w2h_how: nc.w2h_how ?? null,
                    w2h_howMuch: nc.w2h_how_much ?? null,
                    rootCauseIdentified: nc.root_cause_identified ?? null,
                    effectiveness: (nc.effectiveness as NonConformity['effectiveness']) ?? null,
                    effectivenessDate: nc.effectiveness_date ?? null,
                    qsmsResponsible: nc.qsms_responsible ?? null,
                    preventiveAction: nc.preventive_action ?? null,
                    effectivenessCheck: nc.effectiveness_check ?? null,
                    closedDate: nc.closed_date ?? null,
                    notes: nc.notes ?? null,
                    createdAt: nc.created_at,
                    statusHistory: (nc.status_history ?? []) as NCStatusHistoryEntry[],
                    client: nc.client ?? null,
                    qnsNumber: nc.qns_number ?? null,
                    endCustomer: nc.end_customer ?? null,
                    chemicalProduct: nc.chemical_product ?? null,
                    originLocation: nc.origin_location ?? null,
                    responseD1: nc.response_d1 ?? null,
                    responseD5: nc.response_d5 ?? null,
                    responseD7: nc.response_d7 ?? null,
                    statusD1: nc.status_d1 ?? null,
                    statusD5: nc.status_d5 ?? null,
                    statusD7: nc.status_d7 ?? null,
                    tratativaFileUrl: nc.tratativa_file_url ?? null,
                  })));
                }
                showToast('Score atualizado ✓');
              }}
            />
          )}
          {currentTab === 'programas-sst' && (
            <SstProgramsScreen onToast={showToast} onDadosAtualizados={setSstProgramas} />
          )}
          {currentTab === 'incidentes-registro' && (
            <IncidentesScreen onNavigate={setCurrentTab} onToast={showToast} />
          )}
          {currentTab === 'alertas-sms' && (
            <AlertasSmsScreen onNavigate={setCurrentTab} onToast={showToast} />
          )}
          {currentTab === 'acidentes-indicadores' && (
            <AccidentIndicatorsScreen onToast={showToast} />
          )}
          {currentTab === 'acidentes-rem' && (
            <AccidentIndicatorsScreen modo="rem" onToast={showToast} />
          )}
          {currentTab === 'pt-pet' && (
            <PtPetScreen onToast={showToast} />
          )}
          {currentTab === 'epi-epc' && (
            <EpiScreen onToast={showToast} />
          )}
          {currentTab === 'laaipr' && (
            <LaaiprScreen onToast={showToast} />
          )}
          {currentTab === 'analise-risco' && (
            <AnaliseRiscoScreen onToast={showToast} onNavigate={setCurrentTab} />
          )}
          {currentTab === 'cipa' && (
            <CipaScreen onToast={showToast} />
          )}
          {currentTab === 'sesmt' && (
            <SesmtScreen onToast={showToast} />
          )}
          {currentTab === 'indicadores-ambientais' && (
            <IndicadoresAmbientaisScreen onToast={showToast} />
          )}
          {currentTab === 'residuos-ete' && (
            <ResiduosEteScreen onToast={showToast} />
          )}
          {currentTab === 'gestao-mudancas' && (
            <GestaoMudancasScreen />
          )}
          {currentTab === 'mapeamento-processos' && (
            <MapeamentoProcessosScreen />
          )}
          {currentTab === 'riscos-oportunidades' && (
            <RiscosOportunidadesScreen />
          )}
          {currentTab === 'objetivos-metas' && (
            <ObjetivosMetas />
          )}
          {currentTab === 'indicadores-qsms' && (
            <IndicadoresScreen onToast={showToast} onNavigate={setCurrentTab} />
          )}
          {currentTab === 'integracao' && <IntegracaoScreen onToast={showToast} />}
          {currentTab === 'dss' && <DssScreen onToast={showToast} />}
          {currentTab === 'emerg-cronograma' && <EmergenciaCronogramaScreen onToast={showToast} onNavigate={setCurrentTab} />}
          {currentTab === 'emerg-reunioes' && <EmergenciaReunioesScreen onToast={showToast} onNavigate={setCurrentTab} />}
          {currentTab === 'emerg-simulados' && <EmergenciaSimuladosScreen onToast={showToast} onNavigate={setCurrentTab} />}
          {currentTab === 'emerg-equipamentos' && <EmergenciaEquipamentosScreen onToast={showToast} onNavigate={setCurrentTab} />}
          {currentTab === 'emerg-inspecoes' && <EmergenciaInspecoesScreen onToast={showToast} onNavigate={setCurrentTab} />}
          {currentTab === 'emerg-mapa' && <EmergenciaMapaScreen onToast={showToast} onNavigate={setCurrentTab} />}
          {currentTab === 'emerg-comite' && <EmergenciaComiteScreen onToast={showToast} onNavigate={setCurrentTab} />}
          {currentTab === 'emerg-brigadistas' && <EmergenciaBrigadistasScreen onToast={showToast} onNavigate={setCurrentTab} />}
          {currentTab === 'monitoramento-medicao' && (
            <MonitoramentoMedicaoScreen onToast={showToast} onNavigate={setCurrentTab} />
          )}
          {currentTab === 'partes-interessadas' && (
            <PartesInteressadas />
          )}
          {currentTab === 'requisitos-legais-grl' && (
            <GrlRelatorios />
          )}
          {currentTab === 'plano-anual' && (
            <PlanoAnual onNavigate={setCurrentTab} />
          )}
          {currentTab === 'auditoria-plano' && (
            <AuditoriaPlano onNavigate={setCurrentTab} />
          )}
          {currentTab === 'auditoria-relatorio' && (
            <AuditoriaRelatorio onNavigate={setCurrentTab} />
          )}
          {currentTab === 'usuarios' && <UsuariosScreen key={avisosPedido} abrirAvisos={avisosPedido > 0} onToast={showToast} />}
          </>)}
        </main>
      </div>

      {/* Toast */}
      {toastMessage && (
        <div className={`fixed bottom-5 right-5 z-50 flex items-center gap-2.5 px-4 py-3 text-white text-xs font-medium rounded-xl shadow-xl border animate-slide-up ${toastType === 'error' ? 'bg-red-900 border-red-700' : 'bg-slate-900 border-slate-700'}`}>
          {toastType === 'error'
            ? <XCircle className="w-4 h-4 text-red-400 shrink-0" />
            : <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />}
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Modals */}
      <ImageLinksModal isOpen={isImagesModalOpen} onClose={() => setIsImagesModalOpen(false)} />
      <SupabaseSchemaModal isOpen={isSchemaModalOpen} onClose={() => setIsSchemaModalOpen(false)} />
      {selectedAssessmentForTaker && <AssessmentTakerModal isOpen={isAssessmentTakerOpen} onClose={() => { setIsAssessmentTakerOpen(false); setSelectedAssessmentForTaker(null); }} assessment={selectedAssessmentForTaker} onComplete={handleAssessmentCompleted} />}
      <NewProcedureAiModal isOpen={isNewProcedureModalOpen} onClose={() => setIsNewProcedureModalOpen(false)} onProcedureCreated={handleProcedureCreated} />
      <NewTrainingPlanModal isOpen={isNewPlanModalOpen} onClose={() => setIsNewPlanModalOpen(false)} procedures={procedures} onPlanScheduled={handlePlanScheduled} />
      <ProcedureDetailsModal procedure={selectedProcedureDetails} onClose={() => setSelectedProcedureDetails(null)} />
      <ProcedureExamModal
        procedure={selectedExamProcedure}
        onClose={() => setSelectedExamProcedure(null)}
        onGoToAssessments={() => setCurrentTab('provas')}
      />
      <RegisterTrainingModal
        key={prefillTrainingRecord?.id ?? 'default'}
        isOpen={isRegisterTrainingOpen}
        onClose={() => { setIsRegisterTrainingOpen(false); setPrefillTrainingRecord(null); }}
        procedures={procedures}
        onSaved={handleSaveTrainingRecord}
        initialEmployeeName={prefillTrainingRecord?.employeeName}
        initialProcedureCode={prefillTrainingRecord?.procedureCode}
      />
      <NotifyModal isOpen={notifyRecord !== null} onClose={() => setNotifyRecord(null)} record={notifyRecord} assessments={assessments} />
      {historyRecord && (
        <TrainingHistoryModal
          isOpen={historyRecord !== null}
          onClose={() => setHistoryRecord(null)}
          employeeId={historyRecord.employeeId}
          employeeName={historyRecord.employeeName}
          procedureCode={historyRecord.procedureCode}
          procedureName={historyRecord.procedureName}
        />
      )}
      {employeeHistoryTarget && (
        <EmployeeHistoryModal
          isOpen={employeeHistoryTarget !== null}
          onClose={() => setEmployeeHistoryTarget(null)}
          employeeId={employeeHistoryTarget.id}
          employeeName={employeeHistoryTarget.name}
          employeeRole={employeeHistoryTarget.role}
          employeeSector={employeeHistoryTarget.sector}
        />
      )}
      {/* <ImportDocumentModal isOpen={isImportDocOpen} onClose={() => setIsImportDocOpen(false)} onProcedureImported={handleProcedureImported} /> */}
    </div>
  );
}
