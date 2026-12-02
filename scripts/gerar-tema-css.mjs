// Gera app/tema.css — as paletas do modo claro/escuro.
// Uso:  node scripts/gerar-tema-css.mjs
//
// Como o tema funciona (resumo; detalhes no cabeçalho do CSS gerado):
//  • o app tem telas feitas CLARAS (classe .native-light) e telas feitas ESCURAS (classe .native-dark);
//  • o botão sol/lua põe/tira a classe "dark" no <html>;
//  • quando a tela é de um tema e o modo escolhido é o outro, a paleta do Tailwind (as variáveis --color-*) é
//    trocada só dentro daquela tela, e todas as classes (bg-slate-800, text-emerald-700, hover:bg-blue-50 ...)
//    passam a usar as cores do outro tema, sem mexer nas classes das telas.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const raiz = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const tema = readFileSync(resolve(raiz, 'node_modules/tailwindcss/theme.css'), 'utf8');

const NEUTRAS = ['slate', 'gray', 'zinc', 'neutral', 'stone'];
const CROMATICAS = ['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose'];
const PASSOS = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950];

const orig = {};
for (const m of tema.matchAll(/--color-([a-z]+)-(\d+):\s*([^;]+);/g)) orig[`${m[1]}-${m[2]}`] = m[3].trim();
const o = (p, s) => { const v = orig[`${p}-${s}`]; if (!v) throw new Error(`cor ${p}-${s} não encontrada`); return v; };
const mix = (a, pa, b) => `color-mix(in oklab, ${a} ${pa}%, ${b})`;

// ── neutras: claro → escuro  (telas feitas claras, vistas no modo escuro) ──
const escuroDoClaro = (p) => ({
  50: mix(o(p, 900), 55, o(p, 950)),   // fundo "rebaixado", um pouco mais escuro que o cartão
  100: o(p, 800),
  200: mix(o(p, 700), 40, o(p, 800)),  // bordas
  300: o(p, 700),
  400: o(p, 500),
  500: o(p, 400),
  600: o(p, 300),
  700: o(p, 200),
  800: o(p, 100),
  900: o(p, 50),
  950: '#fff',
});
// ── neutras: escuro → claro  (telas feitas escuras, vistas no modo claro) ──
// Texto escuro-sobre-claro precisa manter a leitura que o claro-sobre-escuro tinha: os tons "apagados" (400–700)
// são espaçados para que o mais apagado ainda apareça (≈ o mesmo contraste que tinha no tema escuro).
const claroDoEscuro = (p) => ({
  50: o(p, 950),
  100: o(p, 900),
  200: o(p, 800),
  300: o(p, 700),
  400: o(p, 600),
  500: o(p, 500),
  600: mix(o(p, 400), 50, o(p, 500)),
  700: o(p, 300),                       // bordas e controles; o texto 700 (aviso apagado) ganha ajuste à parte
  800: mix(o(p, 100), 45, o(p, 200)),   // cartões internos / bordas suaves
  900: '#fff',                          // cartões
  950: o(p, 50),                        // fundo da página
});
// ── cromáticas: inversão simétrica da escala (50↔950, 100↔900 ...) ──
const espelho = (s) => (s === 50 ? 950 : s === 950 ? 50 : 1000 - s);
const inverte = (p) => Object.fromEntries(PASSOS.map((s) => [s, o(p, espelho(s))]));
// escuro → claro: o texto de destaque que era claro (300/400) precisa ficar mais fundo (700/800) para ler sobre fundo claro
const ESCURO_PARA_CLARO = { 50: 950, 100: 900, 200: 800, 300: 800, 400: 700, 500: 600, 600: 400, 700: 300, 800: 200, 900: 100, 950: 50 };
const invertePraClaro = (p) => Object.fromEntries(PASSOS.map((s) => [s, o(p, ESCURO_PARA_CLARO[s])]));

const branco = o('slate', 900); // "branco" invertido: vira o tom escuro de texto/cartão

function bloco(mapaNeutras, comBranco, mapaCromaticas = inverte) {
  const linhas = [];
  for (const p of NEUTRAS) for (const s of PASSOS) linhas.push(`  --color-${p}-${s}: ${mapaNeutras(p)[s]};`);
  for (const p of CROMATICAS) for (const s of PASSOS) linhas.push(`  --color-${p}-${s}: ${mapaCromaticas(p)[s]};`);
  if (comBranco) linhas.push(`  --color-white: ${branco};`);
  return linhas.join('\n');
}
function blocoOriginal() {
  const linhas = [];
  for (const p of [...NEUTRAS, ...CROMATICAS]) for (const s of PASSOS) linhas.push(`  --color-${p}-${s}: ${o(p, s)};`);
  linhas.push('  --color-white: #fff;');
  return linhas.join('\n');
}

const css = `/* ARQUIVO GERADO por scripts/gerar-tema-css.mjs — não edite à mão (rode o script de novo).
 *
 * Modo claro / escuro do SGI.
 *  - <html class="dark"> = modo escuro (botão sol/lua no topo; escolha salva no aparelho).
 *  - Telas feitas CLARAS levam a classe .native-light; telas feitas ESCURAS levam .native-dark.
 *  - Tela e modo iguais  → cores originais.   Tela e modo diferentes → paleta trocada só dentro da tela.
 *  - .keep-dark → área que fica escura nos dois modos (menu lateral).
 *  Tudo é feito trocando as variáveis --color-* do Tailwind, então qualquer classe de cor
 *  (bg-*, text-*, border-*, ring-*, from-*, hover:*, /opacidade...) acompanha sozinha.
 *  --color-black não muda (fundos que escurecem a tela por trás de janelas continuam escuros nos dois modos).
 */

/* ── cores originais (tela e modo iguais; também restaura dentro de áreas aninhadas) ── */
html:not(.dark) .native-light,
html.dark .native-dark,
.keep-dark {
${blocoOriginal()}
}
html:not(.dark) .native-light { color-scheme: light; }
html.dark .native-dark, .keep-dark { color-scheme: dark; }

/* ── tela feita clara, vista no modo escuro ── */
html.dark .native-light {
${bloco(escuroDoClaro, true)}
  color-scheme: dark;
}

/* ── tela feita escura, vista no modo claro ── */
html:not(.dark) .native-dark {
${bloco(claroDoEscuro, true, invertePraClaro)}
  color-scheme: light;
}

/* texto "apagado" (700) das telas feitas escuras: no modo claro fica no cinza médio, para continuar legível */
html:not(.dark) .native-dark :is(${NEUTRAS.map((p) => `.text-${p}-700`).join(', ')}) { color: ${o("slate", 400)}; }

/* texto escuro sobre botão colorido claro (ex.: amarelo) nas telas feitas escuras: continua escuro nos dois modos */
html:not(.dark) .native-dark :is(${['slate', 'gray', 'zinc'].flatMap((p) => [`.text-${p}-900`, `.text-${p}-950`]).join(', ')}) { color: ${o('slate', 950)}; }

/* gráficos (recharts) têm cores fixas no código: ajusta grade, legenda e dica para cada modo */
html:not(.dark) .native-dark .recharts-cartesian-grid line { stroke: ${o('slate', 200)}; }
html:not(.dark) .native-dark .recharts-legend-item-text { color: ${o('slate', 600)} !important; }
html.dark .native-light .recharts-cartesian-grid line { stroke: ${o('slate', 800)}; }
html.dark .native-light .recharts-default-tooltip { background-color: ${o('slate', 900)} !important; border-color: ${o('slate', 700)} !important; }
html.dark .native-light .recharts-tooltip-label { color: ${o('slate', 200)} !important; }

html.dark { color-scheme: dark; }
`;
writeFileSync(resolve(raiz, 'app/tema.css'), css);
console.log('app/tema.css gerado:', css.length, 'bytes');
