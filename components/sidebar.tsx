'use client';

import React, { useState, useMemo } from 'react';
import {
  X,
  LayoutDashboard,
  FileText,
  CheckSquare,
  Users,
  Anchor,
  Award,
  GraduationCap,
  Shield,
  ClipboardCheck,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  AlertTriangle,
  BarChart3,
  Activity,
  FileCheck2,
  Layers,
  HardHat,
  Stethoscope,
  Leaf,
  Trash2,
  RefreshCw,
  GitBranch,
  ShieldAlert,
  Siren,
  Megaphone,
  Target,
  Handshake,
  Scale,
  CalendarDays,
  Table2,
  Gauge,
  Ruler,
  UserPlus,
  MessagesSquare,
  Flame,
  FireExtinguisher,
  Map as MapIcon,
  PhoneCall,
  UsersRound,
  CalendarRange,
  ClipboardList,
  UserCog,
} from 'lucide-react';

interface NavItem {
  id: string;
  label: string;
  sublabel: string;
  icon: React.ElementType;
}

interface SubGroup {
  id: string;
  label: string;
  icon: React.ElementType;
  items: NavItem[];
}

type ModuleChild = NavItem | SubGroup;

function isSubGroup(child: ModuleChild): child is SubGroup {
  return 'items' in child;
}

function getAllItemIds(mod: Module): string[] {
  const ids: string[] = [];
  mod.items?.forEach(item => ids.push(item.id));
  mod.groups?.forEach(g => g.items.forEach(item => ids.push(item.id)));
  mod.children?.forEach(child => {
    if (isSubGroup(child)) child.items.forEach(item => ids.push(item.id));
    else ids.push(child.id);
  });
  return ids;
}

interface Module {
  id: string;
  label: string;
  icon: React.ElementType;
  children?: ModuleChild[]; // ordered mix: NavItem | SubGroup
  items?: NavItem[];         // legacy flat list
  groups?: SubGroup[];       // legacy grouped list
}

interface SidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
  /** celular (< md): o menu vira uma gaveta que abre por cima da tela */
  mobileOpen?: boolean;
  onCloseMobile?: () => void;
  /** esconde do menu o que a pessoa não pode abrir (padrão: mostra tudo) */
  podeVerAba?: (aba: string) => boolean;
}

const MODULES: Module[] = [
  {
    id: 'visao-geral',
    label: 'Visão Geral',
    icon: BarChart3,
    items: [
      { id: 'relatorio', label: 'Painel Geral', sublabel: 'Visão Consolidada', icon: BarChart3 },
      { id: 'plano-anual', label: 'Plano Geral Anual', sublabel: 'Calendário do QSMS', icon: CalendarDays },
    ],
  },
  {
    id: 'sgi',
    label: 'SGI',
    icon: ShieldCheck,
    children: [
      {
        id: 'nao-conformidade',
        label: 'Não Conformidade',
        icon: AlertTriangle,
        items: [
          { id: 'nc-capa',      label: 'RNC',       sublabel: 'Registro de Não Conformidade',  icon: AlertTriangle },
          { id: 'nc-roi',       label: 'ROI',       sublabel: 'Registro de Ocorrência Interna', icon: FileText     },
          { id: 'nc-dashboard', label: 'Dashboard', sublabel: 'RNC × ROI — Indicadores',        icon: BarChart3    },
        ],
      },
      {
        id: 'grupo-auditoria',
        label: 'Auditoria',
        icon: ClipboardCheck,
        items: [
          { id: 'auditoria-plano',     label: 'Plano Anual',            sublabel: 'Programa de Auditorias',    icon: CalendarDays   },
          { id: 'auditoria-relatorio', label: 'Relatório',              sublabel: 'Resultados e Constatações', icon: FileText       },
          { id: 'auditoria-interna',   label: 'Diagnóstico Automático', sublabel: 'Checklist do SGI',          icon: ClipboardCheck },
        ],
      },
      {
        id: 'gestao-processos',
        label: 'Gestão de Processos',
        icon: GitBranch,
        items: [
          { id: 'mapeamento-processos', label: 'Mapeamento',           sublabel: 'Fluxos e Processos Operacionais', icon: GitBranch },
          { id: 'procedimentos',        label: 'Procedimentos & POPs', sublabel: 'Revisões e Vigência',             icon: FileText  },
        ],
      },
      {
        id: 'gestao-documentos',
        label: 'Gestão de Documentos',
        icon: FileCheck2,
        items: [
          { id: 'matriz-documentos', label: 'Matriz de Documentos', sublabel: 'FOR-TR-SMS-005-01',      icon: Table2         },
          { id: 'obrigacoes-legais', label: 'Condicionantes',      sublabel: 'Cumprimento e Prazos',    icon: ClipboardCheck },
          { id: 'doc-controle',      label: 'Controle Documental', sublabel: 'Licenças e Autorizações', icon: Shield         },
        ],
      },
      { id: 'requisitos-legais-grl', label: 'Requisitos Legais (GRL)', sublabel: 'Relatórios Anuais de Revisão', icon: Scale },
      { id: 'gestao-mudancas',      label: 'Gestão de Mudanças',      sublabel: 'PG-TR-SMS-013 · FAM/GIM',         icon: RefreshCw  },
      { id: 'riscos-oportunidades',   label: 'Riscos e Oportunidades',     sublabel: 'Matriz SWOT & Análise de Riscos',    icon: ShieldAlert  },
      { id: 'objetivos-metas',         label: 'Objetivos e Metas',          sublabel: 'Planejamento e Monitoramento do SGI', icon: Target       },
      { id: 'indicadores-qsms',        label: 'Indicadores do QSMS',        sublabel: 'FOR-TR-SMS-005-02 · Resultado por trimestre', icon: Gauge  },
      { id: 'monitoramento-medicao',   label: 'Monitoramento e Medição',    sublabel: 'ISO 9.1 · Plano de monitoramento e análise',  icon: Ruler  },
      { id: 'partes-interessadas',     label: 'Partes Interessadas',        sublabel: 'Necessidades, Requisitos e Riscos',   icon: Handshake    },
    ],
  },
  {
    id: 'sms',
    label: 'SMS',
    icon: Shield,
    children: [
      {
        id: 'treinamentos',
        label: 'Treinamentos',
        icon: GraduationCap,
        items: [
          { id: 'dashboard',    label: 'Dashboard',              sublabel: 'Painel Geral',            icon: LayoutDashboard },
          { id: 'provas',       label: 'Provas & Links',         sublabel: 'Avaliações de Eficácia',  icon: CheckSquare     },
          { id: 'certificados', label: 'Certificados',           sublabel: 'Internos e Normativos',   icon: Award           },
          { id: 'matriz',       label: 'Matriz & Colaboradores', sublabel: 'Conformidade de Equipes', icon: Users           },
          { id: 'integracao',   label: 'Integração',             sublabel: 'Novos Colaboradores',  icon: UserPlus },
          { id: 'dss',          label: 'DSS',                    sublabel: 'Diálogo Semanal de Segurança', icon: MessagesSquare },
        ],
      },
      {
        id: 'programas-sst',
        label: 'Programas SST',
        icon: ShieldCheck,
        items: [
          { id: 'programas-sst', label: 'Programas SST', sublabel: 'Documentos e Laudos', icon: FileText },
          { id: 'pt-pet',  label: 'PT / PET',   sublabel: 'Permissões de Trabalho',  icon: FileCheck2 },
          { id: 'epi-epc', label: 'EPI / EPC',  sublabel: 'Gestão de Equipamentos',  icon: Shield     },
        ],
      },
      {
        id: 'incidentes',
        label: 'Incidentes / Desvios',
        icon: Activity,
        items: [
          { id: 'incidentes-registro',   label: 'Incidentes',  sublabel: 'Registro, CAT e Investigação', icon: Siren },
          { id: 'alertas-sms',           label: 'Alertas de SMS', sublabel: 'Alertas emitidos',          icon: Megaphone },
          { id: 'acidentes-indicadores', label: 'TFCA / TFSA', sublabel: 'Indicadores de Acidentes', icon: Activity },
          { id: 'acidentes-rem',         label: 'REM',         sublabel: 'Resumo Estatístico Mensal', icon: BarChart3 },
        ],
      },
      {
        id: 'gestao-riscos',
        label: 'Gestão de Riscos',
        icon: AlertTriangle,
        items: [
          { id: 'laaipr', label: 'LAAIPR', sublabel: 'Aspectos, Impactos e Riscos', icon: Layers },
          { id: 'analise-risco', label: 'Análise de Risco', sublabel: 'PGR / PGRO · Perigos', icon: ClipboardList },
        ],
      },
      {
        id: 'gestao-emergencia',
        label: 'Gestão de Emergência',
        icon: Flame,
        items: [
          { id: 'emerg-cronograma',    label: 'Cronograma',          sublabel: 'Reuniões e simulados do ano',     icon: CalendarRange },
          { id: 'emerg-reunioes',      label: 'Reuniões',            sublabel: 'Atas e presença da Brigada',      icon: Users },
          { id: 'emerg-simulados',     label: 'Simulados',           sublabel: 'PAE · cenários e relatórios',     icon: Siren },
          { id: 'emerg-equipamentos',  label: 'Equipamentos',        sublabel: 'Combate a incêndio · validades',  icon: FireExtinguisher },
          { id: 'emerg-inspecoes',     label: 'Inspeções',           sublabel: 'Checklist dos equipamentos',      icon: ClipboardCheck },
          { id: 'emerg-mapa',          label: 'Mapa de Incêndio',    sublabel: 'Plantas e rotas de fuga',         icon: MapIcon },
          { id: 'emerg-comite',        label: 'Comitê de Crises',    sublabel: 'Membros e contatos',              icon: PhoneCall },
          { id: 'emerg-brigadistas',   label: 'Brigadistas',         sublabel: 'Equipe e assiduidade',            icon: UsersRound },
        ],
      },
      { id: 'cipa', label: 'CIPA', sublabel: 'Comissão Interna de Prevenção', icon: HardHat },
      { id: 'sesmt', label: 'SESMT', sublabel: 'Dimensionamento · NR-4', icon: Stethoscope },
      {
        id: 'gestao-ambiental',
        label: 'Gestão Ambiental',
        icon: Leaf,
        items: [
          { id: 'indicadores-ambientais', label: 'Indicadores Ambientais', sublabel: 'ISO 14001 · Monitoramento', icon: Leaf },
          { id: 'residuos-ete', label: 'Resíduos / ETE', sublabel: 'NBR 10004 · Efluentes', icon: Trash2 },
        ],
      },
    ],
  },
  {
    id: 'administracao',
    label: 'Administração',
    icon: UserCog,
    items: [
      { id: 'usuarios', label: 'Usuários e Acessos', sublabel: 'Convites, perfis e registro', icon: UserCog },
    ],
  },
];

/** Cópia do módulo só com o que a pessoa pode abrir (null se não sobrar nada). */
function filtrarModulo(mod: Module, pode: (aba: string) => boolean): Module | null {
  const items = mod.items?.filter((i) => pode(i.id));
  const groups = mod.groups
    ?.map((g) => ({ ...g, items: g.items.filter((i) => pode(i.id)) }))
    .filter((g) => g.items.length > 0);
  const children = mod.children
    ?.map((c): ModuleChild => (isSubGroup(c) ? { ...c, items: c.items.filter((i) => pode(i.id)) } : c))
    .filter((c) => (isSubGroup(c) ? c.items.length > 0 : pode(c.id)));
  if (!items?.length && !groups?.length && !children?.length) return null;
  return { ...mod, items, groups, children };
}

export function Sidebar({ currentTab, onSelectTab, mobileOpen = false, onCloseMobile, podeVerAba }: SidebarProps) {
  const modulosVisiveis = useMemo(
    () => (podeVerAba
      ? MODULES.map((m) => filtrarModulo(m, podeVerAba)).filter((m): m is Module => m !== null)
      : MODULES),
    [podeVerAba],
  );
  const activeModuleId = useMemo(() => {
    for (const mod of MODULES) {
      if (getAllItemIds(mod).includes(currentTab)) return mod.id;
    }
    return MODULES[0].id;
  }, [currentTab]);

  const activeGroupId = useMemo(() => {
    for (const mod of MODULES) {
      for (const g of mod.groups ?? []) {
        if (g.items.some(item => item.id === currentTab)) return g.id;
      }
      for (const child of mod.children ?? []) {
        if (isSubGroup(child) && child.items.some(item => item.id === currentTab)) return child.id;
      }
    }
    return null;
  }, [currentTab]);

  const [openGroups, setOpenGroups] = useState<Set<string>>(
    () => new Set(activeGroupId ? [activeGroupId] : [])
  );

  const toggleGroup = (groupId: string) => {
    setOpenGroups(prev => {
      const next = new Set(prev);
      if (next.has(groupId)) next.delete(groupId); else next.add(groupId);
      return next;
    });
  };

  const [openModules, setOpenModules] = useState<Set<string>>(
    () => new Set([activeModuleId])
  );

  const toggleModule = (moduleId: string) => {
    setOpenModules(prev => {
      const next = new Set(prev);
      if (next.has(moduleId)) next.delete(moduleId); else next.add(moduleId);
      return next;
    });
  };

  // Quando a aba muda por fora do menu (ex.: botão "Abrir ..." do Plano Geral Anual),
  // abre o módulo e o grupo dela. Só abre; nunca fecha o que o usuário deixou aberto.
  const [tabAnterior, setTabAnterior] = useState(currentTab);
  if (tabAnterior !== currentTab) {
    setTabAnterior(currentTab);
    if (!openModules.has(activeModuleId)) {
      setOpenModules(prev => new Set(prev).add(activeModuleId));
    }
    if (activeGroupId && !openGroups.has(activeGroupId)) {
      setOpenGroups(prev => new Set(prev).add(activeGroupId));
    }
  }

  const handleSelectTab = (tabId: string, moduleId: string) => {
    setOpenModules(prev => {
      const next = new Set(prev);
      next.add(moduleId);
      return next;
    });
    onSelectTab(tabId);
  };

  const renderNavItem = (item: NavItem, moduleId: string) => {
    const Icon = item.icon;
    const isActive = currentTab === item.id;
    return (
      <button
        key={item.id}
        onClick={() => handleSelectTab(item.id, moduleId)}
        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-all text-left group ${
          isActive
            ? 'bg-blue-600 text-white shadow-lg shadow-blue-600/20'
            : 'text-slate-300 hover:text-white hover:bg-slate-800/60'
        }`}
      >
        <Icon className={`w-4 h-4 shrink-0 transition-colors ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-blue-400'}`} />
        <div className="flex-1 truncate">
          <div className="truncate leading-tight font-medium">{item.label}</div>
          <div className={`text-[11px] truncate ${isActive ? 'text-blue-100' : 'text-slate-500'}`}>{item.sublabel}</div>
        </div>
      </button>
    );
  };

  const renderSubGroup = (group: SubGroup, moduleId: string) => {
    const GIcon = group.icon;
    const isGroupOpen = openGroups.has(group.id);
    const groupHasActive = group.items.some(item => item.id === currentTab);
    return (
      <div key={group.id}>
        <button
          onClick={() => toggleGroup(group.id)}
          className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all text-left group ${
            groupHasActive
              ? 'text-blue-300 bg-blue-950/40'
              : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/40'
          }`}
        >
          <GIcon className={`w-4 h-4 shrink-0 ${groupHasActive ? 'text-blue-400' : 'text-slate-500 group-hover:text-slate-300'}`} />
          <span className="flex-1 truncate text-[12px] font-semibold">{group.label}</span>
          {isGroupOpen
            ? <ChevronDown className="w-3 h-3 shrink-0 text-slate-600" />
            : <ChevronRight className="w-3 h-3 shrink-0 text-slate-600" />
          }
        </button>
        {isGroupOpen && (
          <div className="ml-2 pl-3 border-l border-slate-800/50 space-y-0.5 mt-0.5 mb-1">
            {group.items.map(item => renderNavItem(item, moduleId))}
          </div>
        )}
      </div>
    );
  };

  return (
    <>
    {/* Celular: fundo escuro atrás da gaveta; toque fora fecha o menu */}
    {mobileOpen && (
      <div className="md:hidden fixed inset-0 z-40 bg-black/50" onClick={onCloseMobile} aria-hidden="true" />
    )}
    <aside
      className={`keep-dark w-72 max-w-[85vw] bg-[#0c1222] border-r border-slate-800 text-slate-300 flex flex-col shrink-0 h-full overflow-y-auto select-none
        fixed inset-y-0 left-0 z-50 transition-[transform,visibility] duration-200 md:static md:z-auto md:translate-x-0 md:visible
        ${mobileOpen ? 'translate-x-0' : '-translate-x-full invisible'}`}
      aria-label="Menu principal"
    >

      {/* Brand Header */}
      <div className="p-5 border-b border-slate-800/80 bg-[#090e1a]">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-700 flex items-center justify-center text-white shadow-md shadow-blue-900/30 border border-blue-400/30">
            <Anchor className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="font-bold text-white text-base tracking-tight truncate">
                Gestor QSMS
              </span>
              <span className="inline-flex items-center px-1.5 py-0.2 text-[10px] font-semibold text-blue-300 bg-blue-900/50 rounded border border-blue-700/50">
                PRO
              </span>
            </div>
            <p className="text-xs text-slate-400 truncate">
              Tiger Rentank — Offshore
            </p>
          </div>
          <button
            type="button"
            onClick={onCloseMobile}
            className="md:hidden shrink-0 p-2 -mr-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800/60"
            aria-label="Fechar menu"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
      </div>

      {/* Modules Navigation */}
      <div className="flex-1 px-3 py-4 space-y-1 overflow-y-auto">
        {modulosVisiveis.map((mod) => {
          const ModIcon = mod.icon;
          const isOpen = openModules.has(mod.id);
          const hasActive = getAllItemIds(mod).includes(currentTab);

          return (
            <div key={mod.id}>
              {/* Module Header */}
              <button
                onClick={() => toggleModule(mod.id)}
                className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all text-left mb-0.5 group ${
                  hasActive
                    ? 'text-blue-300 bg-blue-950/60'
                    : 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/40'
                }`}
              >
                <ModIcon className={`w-3.5 h-3.5 shrink-0 ${hasActive ? 'text-blue-400' : 'text-slate-600 group-hover:text-slate-400'}`} />
                <span className="flex-1 truncate text-[11px] font-semibold uppercase tracking-widest">
                  {mod.label}
                </span>
                {isOpen
                  ? <ChevronDown className="w-3 h-3 shrink-0 text-slate-600" />
                  : <ChevronRight className="w-3 h-3 shrink-0 text-slate-600" />
                }
              </button>

              {/* Module Content */}
              {isOpen && (
                <div className="ml-2 pl-3 border-l border-slate-800/70 space-y-0.5 mb-2">

                  {/* Ordered children (NavItem | SubGroup mixed) */}
                  {mod.children?.map(child =>
                    isSubGroup(child)
                      ? renderSubGroup(child, mod.id)
                      : renderNavItem(child, mod.id)
                  )}

                  {/* Legacy: direct items */}
                  {mod.items?.map(item => renderNavItem(item, mod.id))}

                  {/* Legacy: sub-groups */}
                  {mod.groups?.map(group => renderSubGroup(group, mod.id))}

                </div>
              )}
            </div>
          );
        })}
      </div>

    </aside>
    </>
  );
}
