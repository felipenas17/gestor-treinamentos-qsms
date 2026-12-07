// Perfis e permissões por módulo do portal.
// A regra de verdade fica no banco (RLS + funções em supabase/migrations/20261207_acesso_*.sql);
// aqui só espelhamos para montar menu, avisos e telas. Os ids dos módulos devem ser iguais aos de
// public.acesso_modulos.

export type Perfil = 'admin' | 'editor' | 'visualizador';
export type Nivel = 'nenhum' | 'ver' | 'editar';

export const MODULOS = [
  { id: 'visao_geral',       nome: 'Visão Geral',            descricao: 'Painel Geral e Plano Geral Anual' },
  { id: 'nao_conformidade',  nome: 'Não Conformidade',       descricao: 'RNC, ROI e dashboard' },
  { id: 'auditoria',         nome: 'Auditoria',              descricao: 'Plano anual, relatórios e diagnóstico' },
  { id: 'processos',         nome: 'Gestão de Processos',    descricao: 'Mapeamento, procedimentos e POPs' },
  { id: 'documentos',        nome: 'Gestão de Documentos',   descricao: 'Matriz de documentos, condicionantes, licenças' },
  { id: 'requisitos_legais', nome: 'Requisitos Legais (GRL)', descricao: 'Relatórios anuais de revisão' },
  { id: 'mudancas',          nome: 'Gestão de Mudanças',     descricao: 'FAM / GIM' },
  { id: 'sgi_gestao',        nome: 'Gestão do SGI',          descricao: 'Riscos e oportunidades, objetivos, indicadores, monitoramento, partes interessadas' },
  { id: 'treinamentos',      nome: 'Treinamentos',           descricao: 'Dashboard, provas, certificados, matriz, integração, DSS' },
  { id: 'programas_sst',     nome: 'Programas SST',          descricao: 'Programas, PT/PET, EPI/EPC' },
  { id: 'incidentes',        nome: 'Incidentes / Desvios',   descricao: 'Incidentes, CAT, alertas, TFCA/TFSA, REM' },
  { id: 'gestao_riscos',     nome: 'Gestão de Riscos',       descricao: 'LAAIPR e Análise de Risco (PGR/PGRO)' },
  { id: 'emergencia',        nome: 'Gestão de Emergência',   descricao: 'Cronograma, simulados, equipamentos, brigada' },
  { id: 'cipa',              nome: 'CIPA',                   descricao: 'Comissão Interna de Prevenção de Acidentes' },
  { id: 'sesmt',             nome: 'SESMT',                  descricao: 'Dimensionamento NR-4' },
  { id: 'ambiental',         nome: 'Gestão Ambiental',       descricao: 'Indicadores ambientais, resíduos e ETE' },
] as const;

export type ModuloId = (typeof MODULOS)[number]['id'];

export const PERFIS: Record<Perfil, { rotulo: string; descricao: string }> = {
  admin:        { rotulo: 'Administrador', descricao: 'Vê e edita tudo e gerencia os usuários' },
  editor:       { rotulo: 'Editor',        descricao: 'Vê e edita todos os módulos' },
  visualizador: { rotulo: 'Visualizador',  descricao: 'Só vê, não altera nada' },
};

export const NIVEIS: Record<Nivel, string> = {
  nenhum: 'Sem acesso',
  ver:    'Só ver',
  editar: 'Ver e editar',
};

/** Nível que o perfil dá quando não há ajuste por módulo. */
export function nivelDoPerfil(perfil: Perfil): Nivel {
  return perfil === 'visualizador' ? 'ver' : 'editar';
}

/** Aba (id do menu) → módulo de permissão. Aba fora desta lista só o Administrador abre. */
export const ABA_MODULO: Record<string, ModuloId> = {
  'relatorio': 'visao_geral',
  'plano-anual': 'visao_geral',

  'nc-capa': 'nao_conformidade',
  'nc-rnc': 'nao_conformidade',
  'nc-roi': 'nao_conformidade',
  'nc-dashboard': 'nao_conformidade',

  'auditoria-plano': 'auditoria',
  'auditoria-relatorio': 'auditoria',
  'auditoria-interna': 'auditoria',

  'mapeamento-processos': 'processos',
  'procedimentos': 'processos',

  'matriz-documentos': 'documentos',
  'obrigacoes-legais': 'documentos',
  'doc-controle': 'documentos',

  'requisitos-legais-grl': 'requisitos_legais',
  'gestao-mudancas': 'mudancas',

  'riscos-oportunidades': 'sgi_gestao',
  'objetivos-metas': 'sgi_gestao',
  'indicadores-qsms': 'sgi_gestao',
  'monitoramento-medicao': 'sgi_gestao',
  'partes-interessadas': 'sgi_gestao',

  'dashboard': 'treinamentos',
  'provas': 'treinamentos',
  'certificados': 'treinamentos',
  'matriz': 'treinamentos',
  'colaboradores': 'treinamentos',
  'integracao': 'treinamentos',
  'dss': 'treinamentos',

  'programas-sst': 'programas_sst',
  'pt-pet': 'programas_sst',
  'epi-epc': 'programas_sst',

  'incidentes-registro': 'incidentes',
  'alertas-sms': 'incidentes',
  'acidentes-indicadores': 'incidentes',
  'acidentes-rem': 'incidentes',

  'laaipr': 'gestao_riscos',
  'analise-risco': 'gestao_riscos',

  'emerg-cronograma': 'emergencia',
  'emerg-reunioes': 'emergencia',
  'emerg-simulados': 'emergencia',
  'emerg-equipamentos': 'emergencia',
  'emerg-inspecoes': 'emergencia',
  'emerg-mapa': 'emergencia',
  'emerg-comite': 'emergencia',
  'emerg-brigadistas': 'emergencia',

  'cipa': 'cipa',
  'sesmt': 'sesmt',

  'indicadores-ambientais': 'ambiental',
  'residuos-ete': 'ambiental',
};

/** Aba só do Administrador (cadastro de pessoas e acessos). */
export const ABA_USUARIOS = 'usuarios';

export interface Acesso {
  user_id: string;
  email: string;
  nome: string | null;
  perfil: Perfil;
  ativo: boolean;
  modulos: Record<string, Nivel>;
}

export function moduloDaAba(aba: string): ModuloId | null {
  return ABA_MODULO[aba] ?? null;
}

export function nivelNoModulo(acesso: Acesso, modulo: string): Nivel {
  if (!acesso.ativo) return 'nenhum';
  if (acesso.perfil === 'admin') return 'editar';
  return acesso.modulos[modulo] ?? nivelDoPerfil(acesso.perfil);
}

export function nivelNaAba(acesso: Acesso, aba: string): Nivel {
  if (!acesso.ativo) return 'nenhum';
  if (aba === ABA_USUARIOS) return acesso.perfil === 'admin' ? 'editar' : 'nenhum';
  const modulo = moduloDaAba(aba);
  if (!modulo) return acesso.perfil === 'admin' ? 'editar' : 'nenhum';
  return nivelNoModulo(acesso, modulo);
}

/** Primeira aba que a pessoa pode abrir (a do Painel Geral, se tiver acesso). */
export function primeiraAbaPermitida(acesso: Acesso): string {
  if (nivelNaAba(acesso, 'relatorio') !== 'nenhum') return 'relatorio';
  const achada = Object.keys(ABA_MODULO).find((aba) => nivelNaAba(acesso, aba) !== 'nenhum');
  if (achada) return achada;
  return acesso.perfil === 'admin' ? ABA_USUARIOS : 'relatorio';
}

/** Módulos que a pessoa não pode ver (para avisar no Painel Geral, que soma dados de vários módulos). */
export function modulosBloqueados(acesso: Acesso): string[] {
  return MODULOS.filter((m) => nivelNoModulo(acesso, m.id) === 'nenhum').map((m) => m.nome);
}

export function nomeCurto(acesso: Pick<Acesso, 'nome' | 'email'>): string {
  const nome = (acesso.nome ?? '').trim();
  return nome || acesso.email.split('@')[0];
}

export function iniciais(acesso: Pick<Acesso, 'nome' | 'email'>): string {
  const partes = nomeCurto(acesso).split(/[\s._-]+/).filter(Boolean);
  const ini = (partes[0]?.[0] ?? '?') + (partes.length > 1 ? partes[partes.length - 1][0] : '');
  return ini.toUpperCase();
}
