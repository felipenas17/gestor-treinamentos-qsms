// Modo claro / escuro do SGI (as cores ficam em app/tema.css, gerado por scripts/gerar-tema-css.mjs).
// O <html> ganha a classe "dark" no modo escuro. A escolha fica salva neste aparelho; sem escolha, vale o tema do aparelho.

export const CHAVE_TEMA = 'sgi-tema';
export type Tema = 'claro' | 'escuro';

/** Roda no <head>, antes da primeira pintura (evita piscar claro → escuro). */
export const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem('${CHAVE_TEMA}');var d=t?t==='escuro':window.matchMedia('(prefers-color-scheme: dark)').matches;if(d)document.documentElement.classList.add('dark')}catch(e){}})()`;

/** Telas feitas escuras (o resto do sistema foi feito claro). Em cada modo todas ficam no mesmo tema. */
export const TELAS_ESCURAS = new Set([
  'nc-roi', 'auditoria-plano', 'auditoria-relatorio', 'incidentes-registro', 'alertas-sms', 'pt-pet', 'sesmt',
  'indicadores-ambientais', 'residuos-ete', 'gestao-mudancas', 'mapeamento-processos', 'riscos-oportunidades',
  'objetivos-metas', 'partes-interessadas', 'requisitos-legais-grl', 'plano-anual',
]);

export const temaAtual = (): Tema =>
  typeof document !== 'undefined' && document.documentElement.classList.contains('dark') ? 'escuro' : 'claro';

export function definirTema(t: Tema) {
  document.documentElement.classList.toggle('dark', t === 'escuro');
  try { localStorage.setItem(CHAVE_TEMA, t); } catch { /* sem armazenamento: vale só nesta sessão */ }
  window.dispatchEvent(new Event('sgi-tema'));
}

/**
 * Roda `fn` com o tema claro (impressão e PDF saem sempre claros) e devolve o tema como estava.
 * Espera 2 quadros para o navegador reaplicar as cores antes de `fn` ler/capturar a tela.
 */
export async function comTemaClaro<T>(fn: () => Promise<T> | T): Promise<T> {
  const html = document.documentElement;
  const estavaEscuro = html.classList.contains('dark');
  if (estavaEscuro) {
    html.classList.remove('dark');
    await new Promise<void>((r) => requestAnimationFrame(() => requestAnimationFrame(() => r())));
  }
  try { return await fn(); }
  finally { if (estavaEscuro) html.classList.add('dark'); }
}

/** A impressão do navegador (Ctrl+P / window.print) sai sempre clara. Chamar uma vez no cliente. */
export function protegerImpressao(): () => void {
  let estavaEscuro = false;
  const antes = () => { estavaEscuro = document.documentElement.classList.contains('dark'); document.documentElement.classList.remove('dark'); };
  const depois = () => { if (estavaEscuro) document.documentElement.classList.add('dark'); };
  window.addEventListener('beforeprint', antes);
  window.addEventListener('afterprint', depois);
  return () => { window.removeEventListener('beforeprint', antes); window.removeEventListener('afterprint', depois); };
}
