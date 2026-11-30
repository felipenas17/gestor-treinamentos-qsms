// Auditoria Interna — tipos, listas e helpers compartilhados entre
//   · components/screens/auditoria-plano-screen.tsx      (Plano Anual da Auditoria)
//   · components/screens/auditoria-relatorio-screen.tsx  (Relatório da Auditoria)
// Tabelas: supabase/migrations/20261130_auditoria_interna.sql

export interface AuditoriaPlano {
  id: string;
  titulo: string;
  escopo: string | null;
  normas: string[];
  tipo: string;
  unidade: string | null;
  auditor_lider: string | null;
  equipe: string | null;
  data_inicio: string;
  data_fim: string | null;
  status: string;
  observacoes: string | null;
}

export interface AuditoriaRelatorio {
  id: string;
  plano_id: string | null;
  titulo: string;
  data_auditoria: string;
  data_fim: string | null;
  unidade: string | null;
  normas: string[];
  escopo: string | null;
  auditor_lider: string | null;
  equipe: string | null;
  conclusao: string | null;
  qtd_nc_maior: number;
  qtd_nc_menor: number;
  qtd_observacao: number;
  qtd_oportunidade: number;
  qtd_ponto_forte: number;
  arquivo_url: string | null;
  arquivo_nome: string | null;
  tamanho_bytes: number | null;
  observacoes: string | null;
}

export const NORMAS = ['ISO 9001', 'ISO 14001', 'ISO 45001', 'Requisitos Legais', 'Outra'];
// Normas que entram na "cobertura do programa" (as três certificações do SGI)
export const NORMAS_SGI = ['ISO 9001', 'ISO 14001', 'ISO 45001'];
export const TIPOS_AUDITORIA = ['Programada', 'Extraordinária', 'Acompanhamento'];
export const STATUS_PLANO = ['Planejada', 'Em andamento', 'Concluída', 'Cancelada'];
export const UNIDADES = ['Macaé', 'Rio das Ostras', 'Macaé e Rio das Ostras'];
export const AUDITOR_PADRAO = 'Luiz Felipe Nascimento';

export const MESES = [
  'Janeiro', 'Fevereiro', 'Março', 'Abril', 'Maio', 'Junho',
  'Julho', 'Agosto', 'Setembro', 'Outubro', 'Novembro', 'Dezembro',
];

// Classes completas (o Tailwind precisa enxergar as strings inteiras)
export const NORMA_STYLE: Record<string, string> = {
  'ISO 9001':          'bg-sky-500/15 text-sky-300 border border-sky-500/30',
  'ISO 14001':         'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  'ISO 45001':         'bg-amber-500/15 text-amber-300 border border-amber-500/30',
  'Requisitos Legais': 'bg-violet-500/15 text-violet-300 border border-violet-500/30',
  'Outra':             'bg-slate-500/15 text-slate-300 border border-slate-500/30',
};

// ── Datas ('YYYY-MM-DD', sem fuso) ────────────────────────────────────────────
const pad = (n: number) => String(n).padStart(2, '0');

export function hojeLocal() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

export function fmtDate(d: string | null) {
  if (!d) return '—';
  const [y, m, day] = d.split('-');
  return `${day}/${m}/${y}`;
}

export function fmtShort(d: string) {
  const [, m, day] = d.split('-');
  return `${day}/${m}`;
}

export function fmtPeriodo(inicio: string, fim: string | null) {
  return fim && fim !== inicio ? `${fmtShort(inicio)} a ${fmtShort(fim)}` : fmtShort(inicio);
}

export function fmtSize(bytes: number | null) {
  if (!bytes) return null;
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1).replace('.', ',')} MB`;
  return `${Math.round(bytes / 1024)} KB`;
}

export function safeFileName(name: string) {
  return name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-zA-Z0-9._-]/g, '_');
}

export function msgErro(e: unknown) {
  if (e && typeof e === 'object' && 'message' in e && typeof (e as { message: unknown }).message === 'string') {
    return (e as { message: string }).message;
  }
  return 'erro desconhecido';
}

/** Fim efetivo de uma auditoria do plano (data_fim, ou o próprio dia de início). */
export function fimEfetivo(p: Pick<AuditoriaPlano, 'data_inicio' | 'data_fim'>) {
  return p.data_fim ?? p.data_inicio;
}

/** Atrasada = ainda não concluída/cancelada e o período já terminou. */
export function planoAtrasado(p: AuditoriaPlano, hoje: string) {
  return (p.status === 'Planejada' || p.status === 'Em andamento') && fimEfetivo(p) < hoje;
}
