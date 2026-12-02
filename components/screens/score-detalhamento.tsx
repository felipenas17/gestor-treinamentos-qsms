'use client';

import React from 'react';
import {
  ShieldCheck, FileText, Scale, GraduationCap, ClipboardList, Table2, HardHat,
  TrendingUp, TrendingDown, Minus, Info,
} from 'lucide-react';
import { ModuleScore, BreakdownItem } from '@/types';

// Detalhamento do Score Global: card por módulo (conformes/total + situação) e a regra de cálculo.
// Aparece no Painel Geral (a antiga tela "Score de Conformidade" foi incorporada lá).

// ─── Breakdown pill ────────────────────────────────────────────────────────────

const PILL_COLORS: Record<BreakdownItem['variant'], string> = {
  green: 'bg-emerald-100 text-emerald-700',
  yellow: 'bg-amber-100 text-amber-700',
  red: 'bg-red-100 text-red-700',
  gray: 'bg-slate-100 text-slate-500',
};

const DOT_COLORS: Record<BreakdownItem['variant'], string> = {
  green: 'bg-emerald-500',
  yellow: 'bg-amber-500',
  red: 'bg-red-500',
  gray: 'bg-slate-400',
};

function BreakdownPill({ item }: { item: BreakdownItem }) {
  if (item.count === 0) return null;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium ${PILL_COLORS[item.variant]}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${DOT_COLORS[item.variant]}`} />
      {item.count} {item.label}
    </span>
  );
}

// ─── Score badge ──────────────────────────────────────────────────────────────

function ScoreBadge({ score }: { score: number }) {
  if (score >= 90) return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-100 text-emerald-700 border border-emerald-200">
      <ShieldCheck className="w-3 h-3" /> Excelente
    </span>
  );
  if (score >= 80) return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700 border border-blue-200">
      <TrendingUp className="w-3 h-3" /> Bom
    </span>
  );
  if (score >= 60) return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-100 text-amber-700 border border-amber-200">
      <Minus className="w-3 h-3" /> Atenção
    </span>
  );
  return (
    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-semibold bg-red-100 text-red-700 border border-red-200">
      <TrendingDown className="w-3 h-3" /> Crítico
    </span>
  );
}

// ─── Module icon ──────────────────────────────────────────────────────────────

function ModuleIcon({ name, size = 'sm' }: { name: string; size?: 'sm' | 'md' }) {
  const cls = size === 'md' ? 'w-5 h-5' : 'w-4 h-4';
  if (name.includes('Matriz'))    return <Table2 className={`${cls} text-indigo-500`} />;
  if (name.includes('SST'))       return <HardHat className={`${cls} text-cyan-600`} />;
  if (name.includes('Documento')) return <FileText className={`${cls} text-blue-500`} />;
  if (name.includes('Legal'))     return <Scale className={`${cls} text-purple-500`} />;
  if (name.includes('Treinamento')) return <GraduationCap className={`${cls} text-emerald-500`} />;
  if (name.includes('Conformidade') || name.includes('NC')) return <ClipboardList className={`${cls} text-orange-500`} />;
  return <ShieldCheck className={`${cls} text-slate-400`} />;
}

// ─── Module card ──────────────────────────────────────────────────────────────

function ModuleCard({ mod }: { mod: ModuleScore }) {
  const { score, compliant, total, module, breakdown } = mod;
  // Módulo sem registros: não é "0% crítico", é "sem dados" (fica fora da média)
  const semDados = total === 0;
  const barColor =
    score >= 80 ? 'bg-emerald-500' :
    score >= 60 ? 'bg-amber-500' :
    'bg-red-500';
  const textColor =
    score >= 80 ? 'text-emerald-600' :
    score >= 60 ? 'text-amber-600' :
    'text-red-600';
  const borderColor = semDados ? 'border-slate-200' :
    score >= 80 ? 'border-emerald-100' :
    score >= 60 ? 'border-amber-100' :
    'border-red-100';

  return (
    <div className={`bg-white border ${borderColor} rounded-xl p-4 shadow-sm`}>
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <ModuleIcon name={module} size="md" />
          <span className="text-sm font-semibold text-slate-700">{module}</span>
        </div>
        <div className="flex items-center gap-1.5">
          {semDados ? (
            <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-xs font-medium rounded-full">Sem dados</span>
          ) : (
            <>
              <span className={`text-lg font-bold ${textColor}`}>{Math.round(score)}%</span>
              <ScoreBadge score={score} />
            </>
          )}
        </div>
      </div>

      {/* Bar */}
      {total === 0 ? (
        <p className="text-xs text-slate-400 italic">Nenhum registro — fora da média do Score Global</p>
      ) : (
        <>
          <div className="flex items-center gap-2 mb-2">
            <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${barColor}`}
                style={{ width: `${score}%` }}
              />
            </div>
            <span className="text-xs text-slate-500 shrink-0">{compliant}/{total}</span>
          </div>

          {/* Breakdown pills */}
          {breakdown && (
            <div className="flex flex-wrap gap-1.5 mt-2.5">
              {breakdown.map((b) => <BreakdownPill key={b.label} item={b} />)}
            </div>
          )}
        </>
      )}
    </div>
  );
}

// ─── Seção do Painel Geral ────────────────────────────────────────────────────

const REGRAS = [
  { icon: <FileText className="w-3.5 h-3.5 text-blue-500" />, label: 'Documentos', rule: 'Status = "Vigente" → conforme' },
  { icon: <Table2 className="w-3.5 h-3.5 text-indigo-500" />, label: 'Matriz de Documentos', rule: 'Conta cada documento (não cada cópia) e cada registro externo com prazo; não vencido → conforme. Ficam de fora obsoletos, itens sem prazo (ex.: formulários), o que já está no Controle Documental e os programas já cadastrados em Programas SST' },
  { icon: <HardHat className="w-3.5 h-3.5 text-cyan-600" />, label: 'Programas SST', rule: 'Conta cada programa cadastrado com data de validade (PGR, PCMSO, PPR, laudos...); só o vigente é conforme; quem vence em até 60 dias (ou já venceu) não conta como conforme e gera alerta. Sem validade fica de fora. Vale no lugar do item igual da aba Programas SST da Matriz' },
  { icon: <Scale className="w-3.5 h-3.5 text-purple-500" />, label: 'Condicionantes', rule: 'Status = "Vigente" → conforme' },
  { icon: <GraduationCap className="w-3.5 h-3.5 text-emerald-500" />, label: 'Treinamentos', rule: 'Status = "Certificado" → conforme' },
  { icon: <ClipboardList className="w-3.5 h-3.5 text-orange-500" />, label: 'Não Conformidades', rule: 'Status = "Encerrada" → conforme' },
];

export function ScoreDetalhamento({ modules }: { modules: ModuleScore[] }) {
  return (
    <div className="bg-white border border-slate-200 rounded-2xl p-5">
      <div className="flex items-center gap-2 mb-4">
        <ShieldCheck className="w-4 h-4 text-blue-500" />
        <h3 className="text-sm font-bold text-slate-700 uppercase tracking-wide">Detalhamento do Score por Módulo</h3>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {modules.map((mod) => <ModuleCard key={mod.module} mod={mod} />)}
      </div>

      <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 mt-4">
        <h4 className="text-sm font-semibold text-slate-700 mb-3 flex items-center gap-1.5">
          <Info className="w-4 h-4 text-slate-400" />
          Como o Score é calculado
        </h4>
        <div className="text-xs text-slate-600 space-y-2">
          <p>
            O Score Global é a <strong>média simples</strong> dos scores de cada módulo ativo.
            Módulos sem registros são excluídos da média.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3 mt-3">
            {REGRAS.map((item) => (
              <div key={item.label} className="bg-white border border-slate-200 rounded-xl p-3">
                <div className="flex items-center gap-1.5 mb-1.5">
                  {item.icon}
                  <span className="font-semibold text-slate-700">{item.label}</span>
                </div>
                <p className="text-slate-500">{item.rule}</p>
              </div>
            ))}
          </div>
          <p className="mt-2 text-slate-500">
            Fórmula por módulo:{' '}
            <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 font-mono">
              Score = (conformes / total) × 100
            </code>
          </p>
        </div>
      </div>
    </div>
  );
}
