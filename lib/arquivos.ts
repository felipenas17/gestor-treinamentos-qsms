// Arquivos guardados em pastas PRIVADAS do Supabase Storage (só entra quem está logado e tem permissão no módulo).
//
// O banco continua guardando o endereço "normal" do arquivo (…/storage/v1/object/public/<pasta>/<arquivo>), como sempre foi.
// Quando a pasta é privada, esse endereço sozinho não abre mais: na hora de abrir, trocamos por um link temporário
// (assinado, vale 1 hora) gerado com o login da pessoa. Por isso nenhum arquivo é movido ou perdido, e os registros
// antigos continuam funcionando. Pastas públicas (procedimentos / documentos de procedimentos, que a prova do
// colaborador abre sem login) passam direto, como antes.
//
// Reverter: supabase/reverter/20261207_acesso_arquivos_privados_reverter.sql (volta as pastas a públicas).
import { supabase } from '@/lib/supabase';

/** Pastas que exigem login. Deve ser igual à lista da migration 20261207_acesso_arquivos_privados.sql. */
export const BUCKETS_PRIVADOS: ReadonlySet<string> = new Set([
  'analise-risco-docs',
  'auditoria-relatorios',
  'cipa-docs',
  'emergencia-docs',
  'grl-relatorios',
  'integracao-docs',
  'nc-attachments',
  'normative-certificates',
  'sst-documents',
]);

const VALIDADE_S = 3600;
const MARGEM_MS = 5 * 60_000;

const padrao = /\/storage\/v1\/object\/(?:public|sign|authenticated)\/([^/?#]+)\/([^?#]+)/;

/** Separa "pasta" e "caminho" de um endereço do storage deste projeto. Outros endereços (sites externos) → null. */
export function partesDoArquivo(url: string): { bucket: string; caminho: string } | null {
  try {
    const u = new URL(url);
    const base = process.env.NEXT_PUBLIC_SUPABASE_URL;
    if (!base || u.host !== new URL(base).host) return null;
    const m = padrao.exec(u.pathname);
    if (!m) return null;
    let caminho = m[2];
    try { caminho = decodeURIComponent(caminho); } catch { /* mantém como veio */ }
    return { bucket: decodeURIComponent(m[1]), caminho };
  } catch { return null; }
}

/** Esse endereço aponta para uma pasta privada? */
export function ehArquivoPrivado(url: string | null | undefined): boolean {
  if (!url) return false;
  const p = partesDoArquivo(url);
  return !!p && BUCKETS_PRIVADOS.has(p.bucket);
}

const cache = new Map<string, { url: string; ate: number }>();

/**
 * Devolve um endereço que abre agora: o próprio (pasta pública / site externo) ou um link temporário (pasta privada).
 * null = não foi possível (sem login, sem permissão no módulo ou arquivo inexistente).
 */
export async function urlParaAbrir(url: string): Promise<string | null> {
  const p = partesDoArquivo(url);
  if (!p || !BUCKETS_PRIVADOS.has(p.bucket)) return url;
  if (!supabase) return null;
  const chave = `${p.bucket}/${p.caminho}`;
  const guardado = cache.get(chave);
  if (guardado && guardado.ate - Date.now() > MARGEM_MS) return guardado.url;
  const { data, error } = await supabase.storage.from(p.bucket).createSignedUrl(p.caminho, VALIDADE_S);
  if (error || !data?.signedUrl) return null;
  cache.set(chave, { url: data.signedUrl, ate: Date.now() + VALIDADE_S * 1000 });
  return data.signedUrl;
}

/** Limpa os links temporários guardados (usado ao sair da conta). */
export function esquecerLinksTemporarios() { cache.clear(); }

/**
 * Abre o arquivo em outra aba. A aba é aberta NA HORA do clique (senão o navegador bloqueia) e depois recebe o link.
 * `aoFalhar` recebe a mensagem para mostrar à pessoa.
 */
export async function abrirArquivo(url: string, aoFalhar?: (mensagem: string) => void): Promise<void> {
  if (!ehArquivoPrivado(url)) { window.open(url, '_blank', 'noopener,noreferrer'); return; }
  const aba = window.open('', '_blank');
  if (aba) {
    try { aba.document.title = 'Abrindo arquivo…'; aba.document.body.textContent = 'Abrindo arquivo…'; } catch { /* sem acesso à aba: ignora */ }
  }
  const assinado = await urlParaAbrir(url);
  if (!assinado) {
    aba?.close();
    aoFalhar?.('Não foi possível abrir o arquivo. Confira se você ainda tem acesso a este módulo e tente de novo.');
    return;
  }
  if (aba) {
    try { aba.opener = null; } catch { /* já isolada */ }
    aba.location.href = assinado;
  } else {
    // navegador não deixou abrir outra aba: abre nesta mesma
    window.location.href = assinado;
  }
}
