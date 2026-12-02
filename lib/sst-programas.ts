// Programas SST (PGR, PCMSO, PPR, laudos...) — situação, Score Global e alertas.
// A tela Programas SST é a fonte: o que está cadastrado lá entra no Score como o módulo "Programas SST".
// Regras (visíveis no Painel Geral, em "Detalhamento do Score por Módulo"):
//  • conta cada programa com data de validade; conforme = só o Vigente (o que vence em até 60 dias e o vencido não contam
//    como conforme e geram alerta — mesma regra de Documentos e Condicionantes);
//  • programa sem validade informada fica de fora da conta;
//  • o programa cadastrado aqui vale no lugar do item igual da aba "Programas SST" da Matriz de Documentos
//    (ver calcularScoreMatriz), para o mesmo documento não pesar duas vezes.

import type { AlertItem, SstProgram, SstProgramStatus } from '@/types';
import { chavePrograma, diasEntre } from '@/lib/matriz-documentos';

/** a partir de quantos dias para vencer o programa passa a "Vencendo" */
export const LIMITE_VENCENDO_DIAS = 60;

export function situacaoPrograma(
  validityEnd: string | null | undefined, hoje: string,
): { status: SstProgramStatus; dias: number | undefined } {
  if (!validityEnd) return { status: 'Indefinido', dias: undefined };
  // dias de calendário entre a data de hoje (São Paulo) e o fim da validade; vencer "hoje" ainda é vigente
  const dias = diasEntre(validityEnd.slice(0, 10), hoje);
  const status: SstProgramStatus = dias < 0 ? 'Vencido' : dias <= LIMITE_VENCENDO_DIAS ? 'Vencendo' : 'Vigente';
  return { status, dias };
}

/** chave para casar o programa com o item igual da Matriz: sigla + unidade ("PGR" + "Duque de Caxias") */
export const chaveProgramaSst = (p: Pick<SstProgram, 'name' | 'client'>) =>
  chavePrograma(`${p.name}-${p.client ?? ''}`);

export interface ItemScoreSst {
  id: string;
  rotulo: string;
  status: Exclude<SstProgramStatus, 'Indefinido'>;
  /** dias até o fim da validade (negativo = vencido) */
  dias: number;
}

export interface ScoreSst {
  itens: ItemScoreSst[];
  total: number;
  conformes: number;
  porSituacao: Record<Exclude<SstProgramStatus, 'Indefinido'>, number>;
  /** programas cadastrados sem data de validade (ficam fora da conta) */
  semValidade: number;
}

export function calcularScoreSst(programas: SstProgram[], hoje: string): ScoreSst {
  const itens: ItemScoreSst[] = [];
  let semValidade = 0;
  for (const p of programas) {
    const s = situacaoPrograma(p.validity_end, hoje);
    if (s.status === 'Indefinido' || s.dias == null) { semValidade++; continue; }
    itens.push({
      id: p.id,
      rotulo: p.client ? `${p.name} — ${p.client}` : p.name,
      status: s.status,
      dias: s.dias,
    });
  }
  const porSituacao = { Vigente: 0, Vencendo: 0, Vencido: 0 };
  for (const i of itens) porSituacao[i.status]++;
  return { itens, total: itens.length, conformes: porSituacao.Vigente, porSituacao, semValidade };
}

/** Um alerta por programa vencido ou que vence em até `limiteDias` (a mesma gravidade dos demais módulos). */
export function alertasSst(score: ScoreSst, limiteDias = LIMITE_VENCENDO_DIAS): AlertItem[] {
  return score.itens
    .filter((i) => i.dias <= limiteDias)
    .map((i) => ({
      id: `sst-${i.id}`,
      module: 'Programas SST',
      label: i.rotulo,
      daysUntilExpiry: i.dias,
      severity: (i.dias < 0 ? 'expired' : i.dias <= 30 ? 'critical' : 'warning') as AlertItem['severity'],
    }));
}
