/**
 * Saída automática por inatividade e aviso de "sessão encerrada".
 * A última atividade fica no localStorage para valer para todas as abas abertas do mesmo navegador
 * (mexer em uma aba mantém as outras conectadas). Sem localStorage (janela anônima restrita) cai para a memória da aba.
 */
export const LIMITE_INATIVIDADE_MS = 30 * 60_000; // 30 minutos sem mexer
export const AVISO_ANTES_MS = 60_000; // avisa no último minuto

const CHAVE_ATIVIDADE = 'tiger-ultima-atividade';
const CHAVE_MOTIVO = 'tiger-motivo-saida';

export type MotivoSaida = 'inatividade' | 'encerrada';

let ultimaEmMemoria = 0;

export function registrarAtividade(agora: number = Date.now()): void {
  ultimaEmMemoria = agora;
  try { localStorage.setItem(CHAVE_ATIVIDADE, String(agora)); } catch { /* sem armazenamento */ }
}

/** Momento da última atividade em qualquer aba (ou da memória desta aba). */
export function ultimaAtividade(): number {
  let doArmazenamento = 0;
  try { doArmazenamento = Number(localStorage.getItem(CHAVE_ATIVIDADE)) || 0; } catch { /* sem armazenamento */ }
  return Math.max(doArmazenamento, ultimaEmMemoria);
}

export function marcarMotivoSaida(m: MotivoSaida): void {
  try { localStorage.setItem(CHAVE_MOTIVO, m); } catch { /* sem armazenamento */ }
}

/** Lê e apaga o motivo da última saída automática (a tela de login mostra uma vez). */
export function consumirMotivoSaida(): MotivoSaida | null {
  try {
    const v = localStorage.getItem(CHAVE_MOTIVO);
    localStorage.removeItem(CHAVE_MOTIVO);
    return v === 'inatividade' || v === 'encerrada' ? v : null;
  } catch {
    return null;
  }
}
