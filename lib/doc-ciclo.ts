// Ciclo de renovação do Controle Documental: datas, fases e marcos.
//
// A regra de fase é a MESMA da função doc_control_calcular() do banco (migration 20261210_doc_control_ciclo_avisos).
// O banco é quem grava e atualiza a fase todo dia; aqui ela só é recalculada para mostrar a prévia na tela
// enquanto a pessoa preenche o formulário. Se mudar a regra, mude nos dois lugares.

import type { DocFase, DocStatus } from '@/types';

/** Sugestões rápidas de "avisar com X dias antes" */
export const AVISOS_SUGERIDOS = [270, 180, 150, 120, 90, 60, 30];
export const MAX_AVISOS = 6;
export const MAX_DIAS = 3650;
/** Janela usada quando o documento não tem avisos configurados (regra antiga) */
export const JANELA_PADRAO_DIAS = 90;

function lerISO(iso: string): Date {
  const [a, m, d] = iso.split('-').map(Number);
  return new Date(Date.UTC(a, m - 1, d));
}

function paraISO(dt: Date): string {
  return dt.toISOString().slice(0, 10);
}

export function somarDias(iso: string, dias: number): string {
  const d = lerISO(iso);
  d.setUTCDate(d.getUTCDate() + dias);
  return paraISO(d);
}

/** Soma meses sem estourar o fim do mês (31/01 + 1 mês = 28/02) */
export function somarMeses(iso: string, meses: number): string {
  const d = lerISO(iso);
  const dia = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() + meses);
  const ultimoDia = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(dia, ultimoDia));
  return paraISO(d);
}

/** Dias de A até B (positivo se B é depois de A) */
export function diasEntre(deISO: string, ateISO: string): number {
  return Math.round((lerISO(ateISO).getTime() - lerISO(deISO).getTime()) / 86400000);
}

/** Hoje no horário de Brasília (AAAA-MM-DD) — o mesmo "hoje" usado pelo banco */
export function hojeBrasilia(): string {
  return new Date().toLocaleDateString('en-CA', { timeZone: 'America/Sao_Paulo' });
}

export function formatarData(iso?: string | null): string {
  if (!iso) return '—';
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

/** Deixa só avisos válidos (inteiros de 1 a 3650), sem repetir, do mais cedo (maior nº de dias) ao mais tarde, até 6 */
export function normalizarAvisos(lista: number[]): number[] {
  const unicos = Array.from(new Set(lista.filter(n => Number.isInteger(n) && n >= 1 && n <= MAX_DIAS)));
  return unicos.sort((a, b) => b - a).slice(0, MAX_AVISOS);
}

export interface Calculo {
  status: DocStatus;
  fase: DocFase;
}

export function calcularFase(
  vencimento: string | null | undefined,
  entradaDias: number | null | undefined,
  avisos: number[] | null | undefined,
  etapaRenovacao: string | null | undefined,
  hoje: string = hojeBrasilia(),
): Calculo {
  if (!vencimento) return { status: 'Indefinido', fase: 'Indefinido' };
  if (vencimento < hoje) return { status: 'Vencido', fase: 'Vencido' };

  const lista = avisos ?? [];
  const configurado = entradaDias != null || lista.length > 0;
  const janela = configurado
    ? Math.max(entradaDias ?? 0, ...lista, 0)
    : JANELA_PADRAO_DIAS;

  if (diasEntre(hoje, vencimento) > janela) return { status: 'Vigente', fase: 'Vigente' };

  const emAndamento = etapaRenovacao === 'Em processo' || etapaRenovacao === 'Aguardando aprovação';
  if (emAndamento) return { status: 'Para Renovar', fase: 'Em renovação' };
  if (entradaDias != null && diasEntre(hoje, vencimento) <= entradaDias) {
    return { status: 'Para Renovar', fase: 'Dar entrada' };
  }
  return { status: 'Para Renovar', fase: 'Avisar' };
}

export interface Marco {
  tipo: 'aviso' | 'entrada' | 'vencimento';
  dias: number;
  data: string;
  rotulo: string;
}

/** Datas importantes do ciclo, em ordem cronológica (avisos → prazo de entrada → vencimento) */
export function montarMarcos(
  vencimento: string | null | undefined,
  entradaDias: number | null | undefined,
  avisos: number[] | null | undefined,
): Marco[] {
  if (!vencimento) return [];
  const marcos: Marco[] = [];
  for (const dias of normalizarAvisos(avisos ?? [])) {
    marcos.push({ tipo: 'aviso', dias, data: somarDias(vencimento, -dias), rotulo: `Aviso (${dias} dias antes)` });
  }
  if (entradaDias != null) {
    marcos.push({
      tipo: 'entrada', dias: entradaDias, data: somarDias(vencimento, -entradaDias),
      rotulo: entradaDias === 0 ? 'Prazo para dar entrada (no vencimento)' : `Prazo para dar entrada (${entradaDias} dias antes)`,
    });
  }
  marcos.push({ tipo: 'vencimento', dias: 0, data: vencimento, rotulo: 'Vencimento' });
  const ordem = { aviso: 0, entrada: 1, vencimento: 2 } as const;
  return marcos.sort((a, b) => (a.data < b.data ? -1 : a.data > b.data ? 1 : ordem[a.tipo] - ordem[b.tipo]));
}

/** Data limite para dar entrada na renovação (null se o documento não tem esse prazo) */
export function prazoEntrada(vencimento?: string | null, entradaDias?: number | null): string | null {
  if (!vencimento || entradaDias == null) return null;
  return somarDias(vencimento, -entradaDias);
}
