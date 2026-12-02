'use client';

import React, { useState, useMemo, useRef, useEffect } from 'react';
import {
  BarChart3, Download, FileText, GraduationCap, Scale,
  ShieldCheck, AlertTriangle, CheckCircle2, XCircle, Clock,
  Calendar, Building2, Loader2, TrendingUp, TrendingDown, Minus, RefreshCw,
} from 'lucide-react';

import jsPDF from 'jspdf';
import html2canvas from 'html2canvas';
import { comTemaClaro } from '@/lib/tema';
import {
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip,
  Legend, ResponsiveContainer, Cell,
} from 'recharts';
import {
  DocControl, LegalObligation, TrainingRecord, NonConformity, GlobalComplianceScore,
} from '@/types';
import { fetchComplianceTrend } from '@/lib/supabase';
import { TrendChart, TrendPoint } from '@/components/ui/trend-chart';
import { ScoreDetalhamento } from '@/components/screens/score-detalhamento';

// ─── Helpers ──────────────────────────────────────────────────────────────────

/** nome curto do módulo para gráficos e resumos (antes cortava na 1ª palavra: "Não Conformidades" virava "Não") */
function nomeCurto(modulo: string) {
  if (modulo === 'Não Conformidades') return 'NCs';
  if (modulo === 'Matriz de Documentos') return 'Matriz';
  if (modulo === 'Programas SST') return 'SST';
  return modulo.split(' ')[0];
}

function pct(num: number, den: number) {
  if (!den) return 0;
  return Math.round((num / den) * 100);
}

function scoreColor(s: number) {
  if (s >= 80) return 'text-emerald-600';
  if (s >= 60) return 'text-amber-600';
  return 'text-red-600';
}

function scoreBg(s: number) {
  if (s >= 80) return 'bg-emerald-50 border-emerald-200';
  if (s >= 60) return 'bg-amber-50 border-amber-200';
  return 'bg-red-50 border-red-200';
}

// ─── Small stat card ──────────────────────────────────────────────────────────

function StatCard({
  icon, label, value, sub, accent = false,
}: {
  icon: React.ReactNode;
  label: string;
  value: string | number;
  sub?: string;
  accent?: boolean;
}) {
  return (
    <div className={`rounded-xl p-4 border ${accent ? 'bg-blue-50 border-blue-200' : 'bg-white border-slate-200'}`}>
      <div className={`flex items-center gap-1.5 mb-2 ${accent ? 'text-blue-600' : 'text-slate-500'}`}>
        {icon}
        <span className="text-xs font-medium">{label}</span>
      </div>
      <p className={`text-2xl font-bold ${accent ? 'text-blue-700' : 'text-slate-800'}`}>{value}</p>
      {sub && <p className="text-xs text-slate-400 mt-0.5">{sub}</p>}
    </div>
  );
}

// ─── Section header ───────────────────────────────────────────────────────────

function SectionHeader({
  icon, title, score,
}: {
  icon: React.ReactNode;
  title: string;
  score?: number;
}) {
  return (
    <div className="flex items-center justify-between mb-4">
      <div className="flex items-center gap-2">
        {icon}
        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide">{title}</h3>
      </div>
      {score !== undefined && (
        <span className={`text-sm font-bold ${scoreColor(score)}`}>{score}% conformidade</span>
      )}
    </div>
  );
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface ManagementReportScreenProps {
  documents: DocControl[];
  obligations: LegalObligation[];
  records: TrainingRecord[];
  nonConformities: NonConformity[];
  complianceScore: GlobalComplianceScore;
  /** recarrega do banco os dados que alimentam o Score */
  onRefresh?: () => void | Promise<void>;
}

// ─── Main Screen ──────────────────────────────────────────────────────────────

export function ManagementReportScreen({
  documents,
  obligations,
  records,
  nonConformities,
  complianceScore,
  onRefresh,
}: ManagementReportScreenProps) {
  const [isGenerating, setIsGenerating] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const reportRef = useRef<HTMLDivElement>(null);
  const [trend, setTrend] = useState<TrendPoint[]>([]);

  useEffect(() => {
    fetchComplianceTrend(90).then(setTrend).catch(() => {});
  }, [complianceScore.overall]);

  // ─── Document stats ─────────────────────────────────────────────────────────
  const docStats = useMemo(() => {
    const vigentes = documents.filter((d) => d.docStatus === 'Vigente').length;
    const renovar = documents.filter((d) => d.docStatus === 'Para Renovar').length;
    const vencidos = documents.filter((d) => d.docStatus === 'Vencido').length;
    const total = documents.length;
    return { vigentes, renovar, vencidos, total, score: pct(vigentes, total) };
  }, [documents]);

  // ─── Obligation stats ────────────────────────────────────────────────────────
  const oblStats = useMemo(() => {
    const vigentes = obligations.filter((o) => o.status === 'Vigente').length;
    const proximas = obligations.filter((o) => o.status === 'Próximo').length;
    const vencidas = obligations.filter((o) => o.status === 'Vencido').length;
    const total = obligations.length;
    return { vigentes, proximas, vencidas, total, score: pct(vigentes, total) };
  }, [obligations]);

  // ─── Training stats ──────────────────────────────────────────────────────────
  const trainStats = useMemo(() => {
    const certificados = records.filter((r) => r.status === 'Certificado').length;
    const reciclar = records.filter((r) => r.status === 'Reciclar').length;
    const vencidos = records.filter((r) => r.status === 'Vencido').length;
    const total = records.length;
    return { certificados, reciclar, vencidos, total, score: pct(certificados, total) };
  }, [records]);

  // ─── NC stats ────────────────────────────────────────────────────────────────
  const ncStats = useMemo(() => {
    const abertas = nonConformities.filter((n) => n.status === 'Aberta').length;
    const emAndamento = nonConformities.filter((n) => n.status === 'Em tratamento' || n.status === 'Aguardando verificação').length;
    const concluidas = nonConformities.filter((n) => n.status === 'Encerrada').length;
    const criticas = nonConformities.filter((n) => n.severity === 'Crítica' && n.status !== 'Encerrada').length;
    const total = nonConformities.length;
    return { abertas, emAndamento, concluidas, criticas, total };
  }, [nonConformities]);

  // ─── Critical items ──────────────────────────────────────────────────────────
  const criticalDocs = useMemo(
    () => documents.filter((d) => d.docStatus === 'Vencido').slice(0, 5),
    [documents]
  );
  const criticalObls = useMemo(
    () => obligations.filter((o) => o.status === 'Vencido').slice(0, 5),
    [obligations]
  );
  const criticalTraining = useMemo(
    () => records.filter((r) => r.status === 'Vencido').slice(0, 5),
    [records]
  );

  // ─── Chart data ──────────────────────────────────────────────────────────────

  // Módulos sem registros ficam fora do gráfico, da prioridade e do "pior módulo"
  const moduleChartData = useMemo(() =>
    complianceScore.modules.filter((m) => m.total > 0).map((m) => ({
      name: nomeCurto(m.module),
      fullName: m.module,
      score: Math.round(m.score),
      conformes: m.compliant,
      total: m.total,
    })),
    [complianceScore.modules]
  );

  const expiryChartData = useMemo(() => {
    const now = new Date();
    const weeks = [
      { label: 'Sem. 1 (0–7d)', Documentos: 0, Condicionantes: 0, Treinamentos: 0 },
      { label: 'Sem. 2 (8–14d)', Documentos: 0, Condicionantes: 0, Treinamentos: 0 },
      { label: 'Sem. 3 (15–21d)', Documentos: 0, Condicionantes: 0, Treinamentos: 0 },
      { label: 'Sem. 4 (22–30d)', Documentos: 0, Condicionantes: 0, Treinamentos: 0 },
    ];
    const bucket = (diff: number) => {
      if (diff >= 0 && diff <= 7) return 0;
      if (diff >= 8 && diff <= 14) return 1;
      if (diff >= 15 && diff <= 21) return 2;
      if (diff >= 22 && diff <= 30) return 3;
      return -1;
    };
    documents.forEach((d) => {
      if (!d.expiryDate) return;
      const diff = Math.floor((new Date(d.expiryDate).getTime() - now.getTime()) / 86_400_000);
      const i = bucket(diff);
      if (i >= 0) weeks[i].Documentos++;
    });
    obligations.forEach((o) => {
      if (!o.nextDueDate) return;
      const diff = Math.floor((new Date(o.nextDueDate).getTime() - now.getTime()) / 86_400_000);
      const i = bucket(diff);
      if (i >= 0) weeks[i].Condicionantes++;
    });
    records.forEach((r) => {
      const i = bucket(r.daysRemaining);
      if (i >= 0) weeks[i].Treinamentos++;
    });
    return weeks;
  }, [documents, obligations, records]);

  const ncStatusData = useMemo(() => [
    { name: 'Aberta', value: ncStats.abertas, fill: '#ef4444' },
    { name: 'Em Andamento', value: ncStats.emAndamento, fill: '#f59e0b' },
    { name: 'Concluída', value: ncStats.concluidas, fill: '#10b981' },
  ], [ncStats]);

  // ─── Executive narrative ─────────────────────────────────────────────────────
  const executiveNarrative = useMemo(() => {
    const overall = Math.round(complianceScore.overall);

    // Status label
    const statusLabel =
      overall >= 80 ? 'Satisfatório' :
      overall >= 60 ? 'Em Atenção' :
      'Crítico';

    // Trend sentence
    let trendSentence = '';
    if (trend.length >= 2) {
      const delta = trend[trend.length - 1].score - trend[0].score;
      // Período real do histórico (não 90 dias fixos): do primeiro ao último registro do Score Global
      const dias = Math.round((Date.parse(trend[trend.length - 1].date) - Date.parse(trend[0].date)) / 86400000);
      const periodo = `em ${dias} dia${dias !== 1 ? 's' : ''} de histórico`;
      if (Math.abs(delta) >= 1) {
        const dir = delta > 0 ? 'alta' : 'queda';
        trendSentence = ` O índice apresenta tendência de ${dir} de ${Math.abs(delta).toFixed(1)}pp ${periodo}.`;
      } else {
        trendSentence = ` O índice permanece estável ${periodo}.`;
      }
    }

    // Worst module
    const modulosAtivos = complianceScore.modules.filter((m) => m.total > 0);
    const worstModule = modulosAtivos.length
      ? modulosAtivos.reduce((prev, curr) => curr.score < prev.score ? curr : prev, modulosAtivos[0])
      : undefined;

    // Critical items sentence
    const critItems: string[] = [];
    if (docStats.vencidos > 0) critItems.push(`${docStats.vencidos} documento(s) vencido(s)`);
    if (oblStats.vencidas > 0) critItems.push(`${oblStats.vencidas} condicionante(s) vencida(s)`);
    if (trainStats.vencidos > 0) critItems.push(`${trainStats.vencidos} certificação(ões) expirada(s)`);
    const matrizVencidos = complianceScore.modules.find((m) => m.module === 'Matriz de Documentos')
      ?.breakdown?.find((b) => b.label === 'Vencido')?.count ?? 0;
    if (matrizVencidos > 0) critItems.push(`${matrizVencidos} documento(s)/registro(s) vencido(s) na Matriz de Documentos`);
    const sstVencidos = complianceScore.modules.find((m) => m.module === 'Programas SST')
      ?.breakdown?.find((b) => b.label === 'Vencido')?.count ?? 0;
    if (sstVencidos > 0) critItems.push(`${sstVencidos} programa(s) SST vencido(s)`);

    let critSentence = '';
    if (critItems.length > 0) {
      critSentence = ` Requerem ação imediata: ${critItems.join(', ')}.`;
    }

    // NC sentence
    let ncSentence = '';
    if (ncStats.criticas > 0) {
      ncSentence = ` Há ${ncStats.criticas} não conformidade(s) crítica(s) em aberto com elaboração de CAPA prioritária.`;
    } else if (ncStats.abertas > 0) {
      ncSentence = ` Há ${ncStats.abertas} NC(s) em aberto aguardando tratamento.`;
    }

    // Closing recommendation
    const needsAttention = modulosAtivos
      .filter((m) => m.score < 80)
      .map((m) => nomeCurto(m.module));
    const closeSentence =
      needsAttention.length > 0
        ? ` Prioridade de melhoria: ${needsAttention.join(', ')}.`
        : ' Todos os módulos atingiram o índice mínimo recomendado.';

    return {
      overall,
      statusLabel,
      trendSentence,
      worstModule: worstModule ? `${worstModule.module} (${Math.round(worstModule.score)}%)` : '',
      critSentence,
      ncSentence,
      closeSentence,
    };
  }, [complianceScore, trend, docStats, oblStats, trainStats, ncStats]);

  const today = new Date().toLocaleDateString('pt-BR', {
    day: '2-digit', month: 'long', year: 'numeric',
  });

  const handleExport = async () => {
    if (!reportRef.current) return;
    setIsGenerating(true);
    try {
      // Capture the report DOM at 2× resolution for sharp text
      // o PDF sai sempre no tema claro, mesmo com a tela no modo escuro
      const alvo = reportRef.current;
      const canvas = await comTemaClaro(() => html2canvas(alvo, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#f8fafc',
        logging: false,
      }));

      const imgData = canvas.toDataURL('image/png');
      const imgW = canvas.width;
      const imgH = canvas.height;

      // A4 page in mm
      const pageW = 210;
      const pageH = 297;
      const marginMm = 10;
      const printW = pageW - marginMm * 2;
      const printH = (imgH * printW) / imgW;    // maintain aspect ratio

      const pdf = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });

      let yOffset = marginMm;
      let remainingH = printH;

      // Split tall report across multiple pages
      while (remainingH > 0) {
        const sliceH = Math.min(pageH - marginMm * 2, remainingH);
        const srcY = ((printH - remainingH) / printH) * imgH;
        const srcH = (sliceH / printH) * imgH;

        // Create a slice canvas for each page
        const sliceCanvas = document.createElement('canvas');
        sliceCanvas.width = imgW;
        sliceCanvas.height = srcH;
        const ctx = sliceCanvas.getContext('2d')!;
        ctx.drawImage(canvas, 0, srcY, imgW, srcH, 0, 0, imgW, srcH);

        pdf.addImage(sliceCanvas.toDataURL('image/png'), 'PNG', marginMm, yOffset, printW, sliceH);

        remainingH -= sliceH;
        if (remainingH > 0) {
          pdf.addPage();
          yOffset = marginMm;
        }
      }

      const fileName = `relatorio-gerencial-tiger-${new Date().toISOString().slice(0, 10)}.pdf`;
      pdf.save(fileName);
    } catch (err) {
      console.error('PDF export error:', err);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="p-6 space-y-6">
      {/* Page header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800 flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-blue-500" />
            Relatório Gerencial
          </h1>
          <p className="text-sm text-slate-500 mt-0.5">
            Visão consolidada de todos os módulos — {today}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {onRefresh && (
            <button
              onClick={async () => {
                setIsRefreshing(true);
                try { await onRefresh(); } finally { setIsRefreshing(false); }
              }}
              disabled={isRefreshing}
              className="flex items-center gap-1.5 px-3 py-2 text-sm text-slate-600 hover:text-slate-800 border border-slate-200 hover:border-slate-300 disabled:opacity-60 rounded-lg bg-white transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
          )}
          <button
            onClick={handleExport}
            disabled={isGenerating}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-medium rounded-lg transition-colors shadow-sm"
          >
            {isGenerating ? (
              <><Loader2 className="w-3.5 h-3.5 animate-spin" /> Gerando...</>
            ) : (
              <><Download className="w-3.5 h-3.5" /> Exportar PDF</>
            )}
          </button>
        </div>
      </div>

      {/* Printable report body */}
      <div ref={reportRef} className="space-y-6">

        {/* ── Cabeçalho do relatório ── */}
        <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-2xl p-6 text-white">
          <div className="flex items-start justify-between">
            <div>
              <div className="flex items-center gap-2 mb-1">
                <Building2 className="w-4 h-4 opacity-80" />
                <span className="text-xs opacity-80 font-medium">Tiger Rentank</span>
              </div>
              <h2 className="text-xl font-bold mb-0.5">Relatório Gerencial QSMS</h2>
              <p className="text-sm opacity-80">Sistema de Gestão Integrado — ISO 9001 · ISO 14001 · ISO 45001</p>
            </div>
            <div className="text-right">
              <div className="flex items-center gap-1.5 justify-end mb-1">
                <Calendar className="w-3.5 h-3.5 opacity-70" />
                <span className="text-xs opacity-70">Período de referência</span>
              </div>
              <p className="font-semibold">{today}</p>
            </div>
          </div>
        </div>

        {/* ── Análise Executiva ── */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div className="flex-1">
              <div className="flex items-center gap-2 mb-1">
                <ShieldCheck className="w-4 h-4 text-blue-500" />
                <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Análise Executiva</h3>
                <span className={`text-xs px-2 py-0.5 rounded-full font-semibold ${
                  executiveNarrative.overall >= 80
                    ? 'bg-emerald-100 text-emerald-700'
                    : executiveNarrative.overall >= 60
                    ? 'bg-amber-100 text-amber-700'
                    : 'bg-red-100 text-red-700'
                }`}>
                  {executiveNarrative.statusLabel}
                </span>
              </div>
              <p className="text-sm text-slate-600 leading-relaxed">
                O SGI Tiger Rentank apresenta conformidade de{' '}
                <strong className={
                  executiveNarrative.overall >= 80 ? 'text-emerald-700' :
                  executiveNarrative.overall >= 60 ? 'text-amber-700' : 'text-red-700'
                }>
                  {executiveNarrative.overall}%
                </strong>{' '}
                em {today}.{executiveNarrative.trendSentence}
                {executiveNarrative.worstModule && (
                  <> O módulo com menor índice é <strong className="text-slate-700">{executiveNarrative.worstModule}</strong>.</>
                )}
                {executiveNarrative.critSentence}
                {executiveNarrative.ncSentence}
                {executiveNarrative.closeSentence}
              </p>
            </div>
            {/* Delta indicator */}
            {trend.length >= 2 && (() => {
              const delta = trend[trend.length - 1].score - trend[0].score;
              const Icon = delta > 0.5 ? TrendingUp : delta < -0.5 ? TrendingDown : Minus;
              const cls = delta > 0.5 ? 'text-emerald-600 bg-emerald-50 border-emerald-200'
                        : delta < -0.5 ? 'text-red-600 bg-red-50 border-red-200'
                        : 'text-slate-500 bg-slate-50 border-slate-200';
              return (
                <div className={`shrink-0 flex flex-col items-center px-4 py-3 rounded-xl border ${cls}`}>
                  <Icon className="w-5 h-5 mb-1" />
                  <span className="text-xs font-semibold">
                    {delta > 0 ? '+' : ''}{delta.toFixed(1)}pp
                  </span>
                  <span className="text-[10px] opacity-70">
                    {Math.round((Date.parse(trend[trend.length - 1].date) - Date.parse(trend[0].date)) / 86400000)}d
                  </span>
                </div>
              );
            })()}
          </div>

          {/* Mini trend chart */}
          {trend.length >= 2 && (
            <div className="border-t border-slate-100 pt-3">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-2">
                Histórico do Score Global — desde {trend[0].date.slice(8, 10)}/{trend[0].date.slice(5, 7)}
              </p>
              <TrendChart data={trend} heightClass="h-14" />
            </div>
          )}
        </div>

        {/* ── Score Global + Alertas ── */}
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">

          {/* Gauge circular */}
          <div className={`lg:col-span-2 rounded-2xl border p-5 flex flex-col items-center justify-center gap-4 ${scoreBg(complianceScore.overall)}`}>
            {(() => {
              const score = Math.round(complianceScore.overall);
              const R = 54;
              const circ = 2 * Math.PI * R;
              const dash = circ - (score / 100) * circ;
              const col = score >= 80 ? '#10b981' : score >= 60 ? '#f59e0b' : '#ef4444';
              return (
                <div className="flex flex-col items-center gap-3">
                  <svg width="140" height="140" viewBox="0 0 140 140">
                    <circle cx="70" cy="70" r={R} fill="none" stroke="#e2e8f0" strokeWidth="12" />
                    <circle
                      cx="70" cy="70" r={R} fill="none"
                      stroke={col} strokeWidth="12"
                      strokeDasharray={circ}
                      strokeDashoffset={dash}
                      strokeLinecap="round"
                      transform="rotate(-90 70 70)"
                      style={{ transition: 'stroke-dashoffset 0.8s ease' }}
                    />
                    <text x="70" y="65" textAnchor="middle" dominantBaseline="middle" fontSize="26" fontWeight="700" fill={col}>{score}%</text>
                    <text x="70" y="85" textAnchor="middle" dominantBaseline="middle" fontSize="11" fill="#64748b">conformidade</text>
                  </svg>
                  <div className="grid grid-cols-3 gap-2 w-full">
                    {complianceScore.modules.map((m) => (
                      <div key={m.module} className="bg-white/70 rounded-xl px-2 py-2 text-center">
                        <p className="text-[10px] text-slate-500 truncate">{nomeCurto(m.module)}</p>
                        {m.total === 0
                          ? <p className="text-xs font-medium text-slate-400">sem dados</p>
                          : <p className={`text-sm font-bold ${scoreColor(Math.round(m.score))}`}>{Math.round(m.score)}%</p>}
                      </div>
                    ))}
                  </div>
                </div>
              );
            })()}
          </div>

          {/* Painel de alertas críticos */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-slate-200 p-5">
            <div className="flex items-center justify-between mb-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-500" />
                <p className="text-sm font-bold text-slate-700">Alertas Críticos</p>
              </div>
              <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${
                (complianceScore.alerts ?? []).length === 0
                  ? 'bg-emerald-100 text-emerald-700'
                  : 'bg-amber-100 text-amber-700'
              }`}>
                {(complianceScore.alerts ?? []).length} item(s)
              </span>
            </div>
            {(complianceScore.alerts ?? []).length === 0 ? (
              <div className="flex flex-col items-center justify-center py-8 text-center">
                <CheckCircle2 className="w-9 h-9 text-emerald-400 mb-2" />
                <p className="text-sm text-slate-400">Nenhum alerta crítico</p>
              </div>
            ) : (
              <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                {(complianceScore.alerts ?? []).slice(0, 8).map((alert) => (
                  <div key={alert.id} className="flex items-start gap-2.5 p-2.5 rounded-lg bg-slate-50 border border-slate-100">
                    {alert.severity === 'expired'
                      ? <XCircle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                      : alert.severity === 'critical'
                      ? <AlertTriangle className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                      : <Clock className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
                    }
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wide">{alert.module}</span>
                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${
                          alert.severity === 'expired' ? 'bg-red-100 text-red-600' :
                          alert.severity === 'critical' ? 'bg-orange-100 text-orange-600' :
                          'bg-amber-100 text-amber-600'
                        }`}>
                          {alert.daysUntilExpiry < 0 ? `${Math.abs(alert.daysUntilExpiry)}d vencido` : `${alert.daysUntilExpiry}d restantes`}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600 truncate mt-0.5">{alert.label}</p>
                    </div>
                  </div>
                ))}
                {(complianceScore.alerts ?? []).length > 8 && (
                  <p className="text-xs text-slate-400 text-center pt-1">+ {(complianceScore.alerts ?? []).length - 8} alertas adicionais</p>
                )}
              </div>
            )}
          </div>
        </div>

        {/* ── Summary KPIs ── */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard
            icon={<FileText className="w-3.5 h-3.5" />}
            label="Documentos Vigentes"
            value={`${docStats.vigentes}/${docStats.total}`}
            sub={`${docStats.score}% conformidade`}
          />
          <StatCard
            icon={<Scale className="w-3.5 h-3.5" />}
            label="Condicionantes Vigentes"
            value={`${oblStats.vigentes}/${oblStats.total}`}
            sub={`${oblStats.score}% conformidade`}
          />
          <StatCard
            icon={<GraduationCap className="w-3.5 h-3.5" />}
            label="Treinamentos OK"
            value={`${trainStats.certificados}/${trainStats.total}`}
            sub={`${trainStats.score}% conformidade`}
          />
          <StatCard
            icon={<AlertTriangle className="w-3.5 h-3.5" />}
            label="NC/CAPA em Aberto"
            value={ncStats.abertas + ncStats.emAndamento}
            sub={ncStats.criticas > 0 ? `${ncStats.criticas} crítica(s)` : `${ncStats.total} total`}
            accent={ncStats.criticas > 0}
          />
        </div>

        {/* ── Gráficos ── */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">

          {/* Score por Módulo */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <SectionHeader
              icon={<BarChart3 className="w-4 h-4 text-blue-500" />}
              title="Score por Módulo"
            />
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={moduleChartData} margin={{ top: 4, right: 8, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748b' }} unit="%" />
                <Tooltip
                  // eslint-disable-next-line @typescript-eslint/no-explicit-any
                  formatter={(value: unknown, _n: unknown, props: any) => [
                    `${value}%`,
                    (props?.payload?.fullName as string | undefined) ?? 'Score',
                  ]}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
                />
                <Bar dataKey="score" radius={[4, 4, 0, 0]}>
                  {moduleChartData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.score >= 80 ? '#10b981' : entry.score >= 60 ? '#f59e0b' : '#ef4444'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="text-xs text-slate-400 text-center mt-1">% de conformidade por módulo do SGI</p>
          </div>

          {/* Vencimentos próximas 4 semanas */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5">
            <SectionHeader
              icon={<Clock className="w-4 h-4 text-amber-500" />}
              title="Vencimentos — Próximas 4 Semanas"
            />
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={expiryChartData} margin={{ top: 4, right: 8, left: -16, bottom: 4 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="label" tick={{ fontSize: 10, fill: '#64748b' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <Tooltip contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }} />
                <Legend wrapperStyle={{ fontSize: 11 }} />
                <Bar dataKey="Documentos" fill="#3b82f6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Condicionantes" fill="#8b5cf6" radius={[3, 3, 0, 0]} />
                <Bar dataKey="Treinamentos" fill="#10b981" radius={[3, 3, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
            <p className="text-xs text-slate-400 text-center mt-1">Itens com vencimento nos próximos 30 dias</p>
          </div>

          {/* Pipeline NC */}
          <div className="bg-white border border-slate-200 rounded-2xl p-5 lg:col-span-2">
            <SectionHeader
              icon={<AlertTriangle className="w-4 h-4 text-amber-500" />}
              title="Pipeline Não Conformidade — Status Atual"
            />
            <ResponsiveContainer width="100%" height={120}>
              <BarChart
                data={ncStatusData}
                layout="vertical"
                margin={{ top: 4, right: 40, left: 8, bottom: 4 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" horizontal={false} />
                <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748b' }} />
                <YAxis type="category" dataKey="name" tick={{ fontSize: 12, fill: '#475569' }} width={100} />
                <Tooltip
                  formatter={(value: unknown) => [`${value} NC(s)`, 'Quantidade']}
                  contentStyle={{ fontSize: 12, borderRadius: 8, border: '1px solid #e2e8f0' }}
                />
                <Bar dataKey="value" radius={[0, 4, 4, 0]}>
                  {ncStatusData.map((entry, index) => (
                    <Cell key={`nc-cell-${index}`} fill={entry.fill} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <p className="text-xs text-slate-400 text-center mt-1">Distribuição das não conformidades por status</p>
          </div>
        </div>

        {/* ── Documentos ── */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <SectionHeader
            icon={<FileText className="w-4 h-4 text-blue-500" />}
            title="Controle Documental"
            score={docStats.score}
          />
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[
              { label: 'Vigentes', value: docStats.vigentes, cls: 'text-emerald-700', bg: 'bg-emerald-50' },
              { label: 'Para Renovar', value: docStats.renovar, cls: 'text-amber-700', bg: 'bg-amber-50' },
              { label: 'Vencidos', value: docStats.vencidos, cls: 'text-red-700', bg: 'bg-red-50' },
            ].map((s) => (
              <div key={s.label} className={`${s.bg} rounded-xl p-3 text-center`}>
                <p className="text-xs text-slate-500">{s.label}</p>
                <p className={`text-xl font-bold ${s.cls}`}>{s.value}</p>
              </div>
            ))}
          </div>
          {criticalDocs.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-red-600 mb-2">Documentos Vencidos (ação imediata)</p>
              <div className="space-y-1.5">
                {criticalDocs.map((d) => (
                  <div key={d.id} className="flex items-center justify-between px-3 py-2 bg-red-50 rounded-lg border border-red-100 text-xs">
                    <span className="font-medium text-slate-700">{d.name}</span>
                    <span className="text-red-600 font-semibold">{d.code}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Condicionantes ── */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <SectionHeader
            icon={<Scale className="w-4 h-4 text-purple-500" />}
            title="Condicionantes"
            score={oblStats.score}
          />
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[
              { label: 'Vigentes', value: oblStats.vigentes, cls: 'text-emerald-700', bg: 'bg-emerald-50' },
              { label: 'Próximas', value: oblStats.proximas, cls: 'text-amber-700', bg: 'bg-amber-50' },
              { label: 'Vencidas', value: oblStats.vencidas, cls: 'text-red-700', bg: 'bg-red-50' },
            ].map((s) => (
              <div key={s.label} className={`${s.bg} rounded-xl p-3 text-center`}>
                <p className="text-xs text-slate-500">{s.label}</p>
                <p className={`text-xl font-bold ${s.cls}`}>{s.value}</p>
              </div>
            ))}
          </div>
          {criticalObls.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-red-600 mb-2">Condicionantes Vencidas</p>
              <div className="space-y-1.5">
                {criticalObls.map((o) => (
                  <div key={o.id} className="flex items-center justify-between px-3 py-2 bg-red-50 rounded-lg border border-red-100 text-xs">
                    <span className="font-medium text-slate-700">{o.title}</span>
                    {o.nextDueDate && (
                      <span className="text-red-600">{new Date(o.nextDueDate).toLocaleDateString('pt-BR')}</span>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── Treinamentos ── */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <SectionHeader
            icon={<GraduationCap className="w-4 h-4 text-emerald-500" />}
            title="Treinamentos & Certificações"
            score={trainStats.score}
          />
          <div className="grid grid-cols-3 gap-3 mb-4">
            {[
              { label: 'Certificados', value: trainStats.certificados, cls: 'text-emerald-700', bg: 'bg-emerald-50' },
              { label: 'Para Reciclar', value: trainStats.reciclar, cls: 'text-amber-700', bg: 'bg-amber-50' },
              { label: 'Vencidos', value: trainStats.vencidos, cls: 'text-red-700', bg: 'bg-red-50' },
            ].map((s) => (
              <div key={s.label} className={`${s.bg} rounded-xl p-3 text-center`}>
                <p className="text-xs text-slate-500">{s.label}</p>
                <p className={`text-xl font-bold ${s.cls}`}>{s.value}</p>
              </div>
            ))}
          </div>
          {criticalTraining.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-red-600 mb-2">Certificações Vencidas</p>
              <div className="space-y-1.5">
                {criticalTraining.map((r) => (
                  <div key={r.id} className="flex items-center justify-between px-3 py-2 bg-red-50 rounded-lg border border-red-100 text-xs">
                    <span className="font-medium text-slate-700">{r.employeeName}</span>
                    <span className="text-slate-500">{r.procedureName}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* ── NC / CAPA ── */}
        <div className="bg-white border border-slate-200 rounded-2xl p-5">
          <SectionHeader
            icon={<AlertTriangle className="w-4 h-4 text-amber-500" />}
            title="Não Conformidade"
          />
          <div className="grid grid-cols-4 gap-3">
            {[
              { label: 'Total', value: ncStats.total, cls: 'text-slate-700', bg: 'bg-slate-50' },
              { label: 'Em Aberto', value: ncStats.abertas, cls: 'text-red-700', bg: 'bg-red-50' },
              { label: 'Em Andamento', value: ncStats.emAndamento, cls: 'text-amber-700', bg: 'bg-amber-50' },
              { label: 'Concluídas', value: ncStats.concluidas, cls: 'text-emerald-700', bg: 'bg-emerald-50' },
            ].map((s) => (
              <div key={s.label} className={`${s.bg} rounded-xl p-3 text-center border border-slate-100`}>
                <p className="text-xs text-slate-500">{s.label}</p>
                <p className={`text-xl font-bold ${s.cls}`}>{s.value}</p>
              </div>
            ))}
          </div>
          {ncStats.criticas > 0 && (
            <div className="mt-4 flex items-center gap-2 px-3 py-2.5 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700">
              <XCircle className="w-4 h-4 shrink-0" />
              <span><strong>{ncStats.criticas}</strong> NC crítica{ncStats.criticas > 1 ? 's' : ''} em aberto — requer atenção imediata da gestão.</span>
            </div>
          )}
          {ncStats.criticas === 0 && nonConformities.length > 0 && (
            <div className="mt-4 flex items-center gap-2 px-3 py-2.5 bg-emerald-50 border border-emerald-200 rounded-xl text-xs text-emerald-700">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>Nenhuma NC crítica em aberto.</span>
            </div>
          )}
        </div>

        {/* ── Recomendações ── */}
        {(docStats.vencidos > 0 || oblStats.vencidas > 0 || trainStats.vencidos > 0 || ncStats.criticas > 0) && (
          <div className="bg-white border border-amber-200 rounded-2xl p-5">
            <h3 className="text-sm font-bold text-slate-700 mb-4 flex items-center gap-2">
              <Clock className="w-4 h-4 text-amber-500" />
              Recomendações Prioritárias
            </h3>
            <div className="space-y-2.5">
              {docStats.vencidos > 0 && (
                <div className="flex items-start gap-2.5 p-3 bg-amber-50 rounded-xl border border-amber-100 text-xs">
                  <FileText className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-slate-700">
                    <strong className="text-amber-700">{docStats.vencidos} documento(s) vencido(s)</strong> —
                    Iniciar processo de renovação imediatamente para manter conformidade documental.
                  </p>
                </div>
              )}
              {oblStats.vencidas > 0 && (
                <div className="flex items-start gap-2.5 p-3 bg-amber-50 rounded-xl border border-amber-100 text-xs">
                  <Scale className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-slate-700">
                    <strong className="text-amber-700">{oblStats.vencidas} condicionante(s) vencida(s)</strong> —
                    Regularizar pendências legais para evitar autuações ou não-conformidades de auditoria.
                  </p>
                </div>
              )}
              {trainStats.vencidos > 0 && (
                <div className="flex items-start gap-2.5 p-3 bg-amber-50 rounded-xl border border-amber-100 text-xs">
                  <GraduationCap className="w-3.5 h-3.5 text-amber-600 shrink-0 mt-0.5" />
                  <p className="text-slate-700">
                    <strong className="text-amber-700">{trainStats.vencidos} certificação(ões) vencida(s)</strong> —
                    Agendar reciclagem de treinamentos para colaboradores com certificação expirada.
                  </p>
                </div>
              )}
              {ncStats.criticas > 0 && (
                <div className="flex items-start gap-2.5 p-3 bg-red-50 rounded-xl border border-red-100 text-xs">
                  <AlertTriangle className="w-3.5 h-3.5 text-red-600 shrink-0 mt-0.5" />
                  <p className="text-slate-700">
                    <strong className="text-red-700">{ncStats.criticas} NC crítica(s) em aberto</strong> —
                    Prioridade máxima: elaborar e implementar CAPA imediatamente.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ── Detalhamento do Score (antiga tela Score de Conformidade) ── */}
        <ScoreDetalhamento modules={complianceScore.modules} />

        {/* Footer */}
        <div className="flex items-center justify-between text-xs text-slate-400 pt-2 border-t border-slate-100">
          <span>Tiger Rentank — QSMS Portal</span>
          <span className="flex items-center gap-1">
            <Download className="w-3 h-3" />
            Gerado em {today}
          </span>
        </div>
      </div>
    </div>
  );
}
