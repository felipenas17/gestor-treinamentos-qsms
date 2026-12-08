// Captura um bloco da tela como imagem, para virar PDF (Painel Geral e Matriz).
// - html2canvas-pro (e não o html2canvas original) porque o Tailwind 4 pinta com oklch(), que o original não entende.
// - sempre no tema claro (o PDF sai igual mesmo com a tela no modo escuro).
// - se o bloco tem rolagem horizontal (tabela mais larga que a tela), captura a largura inteira em vez de cortar.
import html2canvas from 'html2canvas-pro';
import { comTemaClaro } from '@/lib/tema';

export async function capturarBloco(
  alvo: HTMLElement,
  opcoes: { scale: number; backgroundColor: string },
): Promise<HTMLCanvasElement> {
  return comTemaClaro(() => {
    const rolaveis = Array.from(alvo.querySelectorAll<HTMLElement>('.overflow-x-auto'));
    // quanto a tabela passa da largura visível (0 quando cabe na tela)
    const excesso = Math.max(0, ...rolaveis.map((e) => e.scrollWidth - e.clientWidth));
    const largura = alvo.clientWidth + excesso;
    return html2canvas(alvo, {
      ...opcoes,
      useCORS: true,
      logging: false,
      width: largura,
      windowWidth: document.documentElement.clientWidth + excesso, // a tela "ganha" a largura que faltava
      onclone: (doc) => {
        doc.querySelectorAll<HTMLElement>('.overflow-x-auto').forEach((e) => { e.style.overflow = 'visible'; });
      },
    });
  });
}
