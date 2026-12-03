'use client';

import React from 'react';
import { Menu } from 'lucide-react';
import { ThemeToggle } from '@/components/theme-toggle';

interface HeaderProps {
  currentTab: string;
  onOpenSchemaModal?: () => void;
  onOpenImagesModal?: () => void;
  isSupabaseConnected?: boolean;
  /** celular (< md): botão que abre o menu lateral */
  onOpenMenu?: () => void;
}

export function Header({
  currentTab,
  isSupabaseConnected = false,
  onOpenMenu,
}: HeaderProps) {
  const getTabTitle = () => {
    switch (currentTab) {
      // Visão Geral
      case 'relatorio':          return 'Painel Geral de Conformidade Operacional';
      case 'plano-anual':        return 'Plano Geral Anual — Agenda do QSMS';
      // SGI
      case 'nc-capa':            return 'RNC — Registro de Não Conformidade';
      case 'nc-roi':             return 'ROI — Registro de Ocorrência Interna';
      case 'nc-dashboard':       return 'Dashboard de Não Conformidades';
      case 'auditoria-plano':    return 'Plano Anual da Auditoria';
      case 'auditoria-relatorio': return 'Relatório da Auditoria';
      case 'auditoria-interna':  return 'Auditoria — Diagnóstico Automático do SGI';
      case 'mapeamento-processos': return 'Mapeamento de Processos — Fluxos Operacionais';
      case 'procedimentos':      return 'Procedimentos & POPs — Biblioteca Documental';
      case 'matriz-documentos': return 'Matriz de Documentos — Distribuição, Registros e Metodologia';
      case 'indicadores-qsms':   return 'Indicadores do QSMS — Resultado por Trimestre e Tendência';
      case 'monitoramento-medicao': return 'Monitoramento e Medição — Plano de Monitoramento, Análise e Avaliação';
      case 'requisitos-legais-grl': return 'Requisitos Legais (GRL) — Relatórios Anuais de Revisão';
      case 'gestao-mudancas':    return 'Gestão de Mudanças — PG-TR-SMS-013 · FAM/GIM';
      case 'riscos-oportunidades': return 'Riscos e Oportunidades — Matriz SWOT & Análise de Riscos';
      case 'objetivos-metas':    return 'Objetivos e Metas — Planejamento e Monitoramento do SGI';
      case 'partes-interessadas': return 'Partes Interessadas — Necessidades, Requisitos e Riscos';
      case 'doc-controle':       return 'Controle Documental — Licenças e Autorizações';
      case 'obrigacoes-legais':  return 'Condicionantes — Cumprimento e Prazos';
      // SMS / Treinamentos
      case 'dashboard':          return 'Dashboard de Treinamentos — Painel Geral';
      case 'provas':             return 'Gestão de Provas & Links de Avaliação';
      case 'certificados':       return 'Certificados — Internos e Normativos';
      case 'matriz':             return 'Matriz de Treinamentos & Colaboradores';
      case 'integracao':         return 'Integração de Novos Colaboradores — Turmas, Lista de Presença e Material';
      case 'dss':                return 'DSS — Diálogo Semanal de Segurança: Plano, Listas de Presença e Assiduidade';
      // SMS / Gestão de Emergência
      case 'emerg-cronograma':   return 'Gestão de Emergência — Cronograma de Reuniões e Simulados';
      case 'emerg-reunioes':     return 'Gestão de Emergência — Reuniões da Brigada: Atas e Presença';
      case 'emerg-simulados':    return 'Gestão de Emergência — Simulados: Cenários, Relatórios e Cobertura';
      case 'emerg-equipamentos': return 'Gestão de Emergência — Equipamentos de Combate a Incêndio';
      case 'emerg-inspecoes':    return 'Gestão de Emergência — Inspeções de Equipamentos';
      case 'emerg-mapa':         return 'Gestão de Emergência — Mapa de Incêndio e Plantas';
      case 'emerg-comite':       return 'Gestão de Emergência — Comitê de Crises e Contatos';
      case 'emerg-brigadistas':  return 'Gestão de Emergência — Brigadistas e Assiduidade';
      // SMS / Programas SST
      case 'programas-sst':      return 'Programas SST — Documentos e Laudos';
      case 'incidentes-registro': return 'Gestão de Incidentes — Registro e Investigação';
      case 'alertas-sms':        return 'Alertas de SMS — Alertas Emitidos';
      case 'acidentes-indicadores': return 'TFCA / TFSA — Indicadores de Acidentes';
      case 'acidentes-rem':      return 'REM — Resumo Estatístico Mensal';
      case 'pt-pet':             return 'PT / PET — Permissões de Trabalho';
      case 'epi-epc':            return 'EPI / EPC — Gestão de Equipamentos';
      // SMS / Gestão de Riscos
      case 'laaipr':             return 'LAAIPR — Aspectos, Impactos e Riscos';
      case 'analise-risco':      return 'Análise de Risco — PGR / PGRO: Perigos, Medidas e Revisões';
      case 'cipa':               return 'CIPA — Comissão Interna de Prevenção';
      case 'sesmt':              return 'SESMT — Dimensionamento (NR-4)';
      // SMS / Gestão Ambiental
      case 'indicadores-ambientais': return 'Indicadores Ambientais — ISO 14001';
      case 'residuos-ete':       return 'Resíduos / ETE — NBR 10004 · CONAMA';
      default:                   return 'SGI — Sistema de Gestão Integrado';
    }
  };

  const getBreadcrumb = () => {
    switch (currentTab) {
      // Visão Geral
      case 'relatorio':          return 'SGI / Visão Geral';
      case 'plano-anual':        return 'SGI / Visão Geral / Plano Geral Anual';
      // SGI
      case 'nc-capa':            return 'SGI / Não Conformidade / RNC';
      case 'nc-roi':             return 'SGI / Não Conformidade / ROI';
      case 'nc-dashboard':       return 'SGI / Não Conformidade / Dashboard';
      case 'auditoria-plano':    return 'SGI / Auditoria / Plano Anual';
      case 'auditoria-relatorio': return 'SGI / Auditoria / Relatório';
      case 'auditoria-interna':  return 'SGI / Auditoria / Diagnóstico Automático';
      case 'mapeamento-processos': return 'SGI / Gestão de Processos / Mapeamento';
      case 'procedimentos':      return 'SGI / Gestão de Processos / Procedimentos & POPs';
      case 'matriz-documentos': return 'SGI / Gestão de Documentos / Matriz de Documentos';
      case 'indicadores-qsms':   return 'SGI / Indicadores do QSMS';
      case 'monitoramento-medicao': return 'SGI / Monitoramento e Medição';
      case 'requisitos-legais-grl': return 'SGI / Requisitos Legais (GRL)';
      case 'gestao-mudancas':    return 'SGI / Gestão de Mudanças';
      case 'riscos-oportunidades': return 'SGI / Riscos e Oportunidades';
      case 'objetivos-metas':    return 'SGI / Objetivos e Metas';
      case 'partes-interessadas': return 'SGI / Partes Interessadas';
      case 'obrigacoes-legais':  return 'SGI / Gestão de Documentos / Condicionantes';
      case 'doc-controle':       return 'SGI / Gestão de Documentos / Controle Documental';
      // SMS / Treinamentos
      case 'dashboard':          return 'SMS / Treinamentos / Dashboard';
      case 'provas':             return 'SMS / Treinamentos / Provas & Links';
      case 'certificados':       return 'SMS / Treinamentos / Certificados';
      case 'matriz':             return 'SMS / Treinamentos / Matriz & Colaboradores';
      case 'integracao':         return 'SMS / Treinamentos / Integração';
      case 'dss':                return 'SMS / Treinamentos / DSS';
      // SMS / Gestão de Emergência
      case 'emerg-cronograma':   return 'SMS / Gestão de Emergência / Cronograma';
      case 'emerg-reunioes':     return 'SMS / Gestão de Emergência / Reuniões';
      case 'emerg-simulados':    return 'SMS / Gestão de Emergência / Simulados';
      case 'emerg-equipamentos': return 'SMS / Gestão de Emergência / Equipamentos';
      case 'emerg-inspecoes':    return 'SMS / Gestão de Emergência / Inspeções';
      case 'emerg-mapa':         return 'SMS / Gestão de Emergência / Mapa de Incêndio';
      case 'emerg-comite':       return 'SMS / Gestão de Emergência / Comitê de Crises';
      case 'emerg-brigadistas':  return 'SMS / Gestão de Emergência / Brigadistas';
      // SMS / Programas SST
      case 'programas-sst':      return 'SMS / Programas SST';
      case 'incidentes-registro': return 'SMS / Incidentes / Desvios / Incidentes';
      case 'alertas-sms':        return 'SMS / Incidentes / Desvios / Alertas de SMS';
      case 'acidentes-indicadores': return 'SMS / Incidentes / Desvios / TFCA·TFSA';
      case 'acidentes-rem':      return 'SMS / Incidentes / Desvios / REM';
      case 'pt-pet':             return 'SMS / Programas SST / PT·PET';
      case 'epi-epc':            return 'SMS / Programas SST / EPI·EPC';
      // SMS / Gestão de Riscos
      case 'laaipr':             return 'SMS / Gestão de Riscos / LAAIPR';
      case 'analise-risco':      return 'SMS / Gestão de Riscos / Análise de Risco';
      case 'cipa':               return 'SMS / CIPA';
      case 'sesmt':              return 'SMS / SESMT';
      // SMS / Gestão Ambiental
      case 'indicadores-ambientais': return 'SMS / Gestão Ambiental / Indicadores';
      case 'residuos-ete':       return 'SMS / Gestão Ambiental / Resíduos · ETE';
      default:                   return 'Tiger Rentank / QSMS';
    }
  };

  return (
    <header className="h-16 px-4 md:px-6 bg-white border-b border-slate-200 flex items-center justify-between sticky top-0 z-20">
      {onOpenMenu && (
        <button
          type="button"
          onClick={onOpenMenu}
          className="md:hidden shrink-0 mr-2 p-2 -ml-2 rounded-lg text-slate-600 hover:bg-slate-100"
          aria-label="Abrir menu"
        >
          <Menu className="w-5 h-5" />
        </button>
      )}
      {/* Zone 1: Breadcrumb and Title */}
      <div className="flex flex-col min-w-0 flex-1 pr-4">
        <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider truncate">
          {getBreadcrumb()}
        </span>
        <h1 className="text-base sm:text-lg font-bold text-slate-900 tracking-tight truncate">
          {getTabTitle()}
        </h1>
      </div>

      {/* Zone 3: Status + Perfil */}
      <div className="flex items-center gap-3 shrink-0">
        {/* Supabase status */}
        <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-100 border border-slate-200">
          <span className={`w-2 h-2 rounded-full shrink-0 ${isSupabaseConnected ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'}`} />
          <span className="text-[11px] font-medium text-slate-600">
            {isSupabaseConnected ? 'Supabase conectado' : 'Offline'}
          </span>
        </div>

        <ThemeToggle />

        {/* Perfil */}
        <div className="flex items-center gap-2.5 pl-2 border-l border-slate-200">
          <div className="w-8 h-8 rounded-full overflow-hidden bg-slate-200 border border-slate-300 shrink-0">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/images/avatar_engineer.svg"
              alt="Luiz Felipe"
              className="w-full h-full object-cover"
              onError={(e) => { (e.target as HTMLElement).style.display = 'none'; }}
            />
          </div>
          <div className="hidden md:block min-w-0">
            <p className="text-xs font-semibold text-slate-800 truncate leading-tight">Luiz Felipe</p>
            <p className="text-[11px] text-slate-500 truncate leading-tight">Analista QSMS</p>
          </div>
        </div>
      </div>
    </header>
  );
}
