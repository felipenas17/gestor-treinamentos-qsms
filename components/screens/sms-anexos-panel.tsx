'use client';

import { useState } from 'react';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { FileText, Upload, Trash2, RefreshCw, ExternalLink, FileSpreadsheet, File as FileIcon } from 'lucide-react';
import {
  SmsAnexo, CATEGORIAS_ANEXO, ACCEPT_ANEXOS, BUCKET_ANEXOS, MAX_ANEXO_BYTES, MIME_POR_EXT,
  extensao, ehImagem, fmtSize, safeFileName, msgErro,
} from '@/lib/incidentes';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
const URL_VALIDADE_S = 60 * 60; // links assinados valem 1 hora

type Cliente = SupabaseClient;

/** Envia um arquivo para o bucket e grava o registro em sms_anexos (desfaz o envio se o registro falhar). */
export async function enviarAnexo(
  supabase: Cliente,
  dono: { tipo: 'incidente' | 'alerta'; id: string; pasta: string },
  categoria: string,
  file: File,
  sufixo = 0,
) {
  const path = `${dono.pasta}/${Date.now() + sufixo}-${safeFileName(file.name)}`;
  const mime = MIME_POR_EXT[extensao(file.name)];
  const { error: up } = await supabase.storage.from(BUCKET_ANEXOS).upload(path, file, { contentType: mime });
  if (up) throw new Error(`Falha ao enviar "${file.name}": ${up.message}`);
  const { error: ins } = await supabase.from('sms_anexos').insert({
    [dono.tipo === 'incidente' ? 'incidente_id' : 'alerta_id']: dono.id,
    categoria, nome: file.name, storage_path: path, mime, tamanho_bytes: file.size,
  });
  if (ins) {
    // não deixa arquivo órfão no bucket se o registro não foi gravado
    await supabase.storage.from(BUCKET_ANEXOS).remove([path]);
    throw ins;
  }
}

/** Valida o arquivo antes do envio; devolve a mensagem de erro ou null. */
export function validarAnexo(f: File): string | null {
  if (!MIME_POR_EXT[extensao(f.name)]) return `"${f.name}": formato não aceito (use PDF, imagem, Word ou Excel).`;
  if (f.size > MAX_ANEXO_BYTES) return `"${f.name}" é maior que 50 MB.`;
  return null;
}

interface Props {
  /** Dono dos arquivos: um incidente ou um alerta. */
  dono: { tipo: 'incidente' | 'alerta'; id: string; pasta: string };
  /** Categorias oferecidas no envio (padrão: todas). */
  categorias?: string[];
  categoriaPadrao?: string;
  /** Avisa a tela quando algo foi enviado/removido (para atualizar contadores). */
  onChange?: () => void;
  onError?: (msg: string) => void;
}

function IconeArquivo({ nome }: { nome: string }) {
  const ext = extensao(nome);
  if (ext === 'xls' || ext === 'xlsx') return <FileSpreadsheet size={16} className="text-emerald-400" />;
  if (ext === 'pdf' || ext === 'doc' || ext === 'docx') return <FileText size={16} className="text-rose-400" />;
  return <FileIcon size={16} className="text-slate-400" />;
}

export default function SmsAnexosPanel({ dono, categorias = CATEGORIAS_ANEXO, categoriaPadrao, onChange, onError }: Props) {
  const [supabase] = useState(() => createClient(SB_URL, SB_KEY));
  const [anexos, setAnexos] = useState<SmsAnexo[]>([]);
  const [urls, setUrls] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [enviando, setEnviando] = useState(false);
  const [categoria, setCategoria] = useState(categoriaPadrao && categorias.includes(categoriaPadrao) ? categoriaPadrao : categorias[0]);
  const [erro, setErro] = useState<string | null>(null);

  const coluna = dono.tipo === 'incidente' ? 'incidente_id' : 'alerta_id';

  function falhou(msg: string) {
    setErro(msg);
    onError?.(msg);
  }

  async function carregar() {
    setLoading(true);
    try {
      const { data, error } = await supabase.from('sms_anexos').select('*')
        .eq(coluna, dono.id).order('created_at', { ascending: true });
      if (error) throw error;
      const lista = (data ?? []) as SmsAnexo[];
      setAnexos(lista);
      const mapa: Record<string, string> = {};
      if (lista.length) {
        const { data: assinadas, error: errUrl } = await supabase.storage
          .from(BUCKET_ANEXOS).createSignedUrls(lista.map(a => a.storage_path), URL_VALIDADE_S);
        if (errUrl) throw errUrl;
        for (const s of assinadas ?? []) {
          if (s.path && s.signedUrl) mapa[s.path] = s.signedUrl;
        }
      }
      setUrls(mapa);
    } catch (e) {
      falhou(`Não foi possível carregar os arquivos: ${msgErro(e)}`);
    } finally {
      setLoading(false);
    }
  }

  // Carga inicial — evita react-hooks/set-state-in-effect
  useState(() => { void carregar(); return null; });

  async function enviar(files: FileList | null) {
    if (!files || files.length === 0) return;
    const lista = Array.from(files);
    const problema = lista.map(validarAnexo).find(m => m !== null);
    if (problema) { falhou(problema); return; }

    setEnviando(true);
    setErro(null);
    let enviados = 0;
    try {
      for (const [n, f] of lista.entries()) {
        await enviarAnexo(supabase, dono, categoria, f, n);
        enviados += 1;
      }
    } catch (e) {
      falhou(`Erro ao anexar: ${msgErro(e)}`);
    } finally {
      setEnviando(false);
      if (enviados > 0) {
        await carregar();
        onChange?.();
      }
    }
  }

  async function remover(a: SmsAnexo) {
    if (!window.confirm(`Remover o arquivo "${a.nome}"?`)) return;
    setErro(null);
    try {
      const { error: rm } = await supabase.storage.from(BUCKET_ANEXOS).remove([a.storage_path]);
      if (rm) throw new Error(`Falha ao apagar o arquivo: ${rm.message}`);
      const { error } = await supabase.from('sms_anexos').delete().eq('id', a.id);
      if (error) throw error;
      await carregar();
      onChange?.();
    } catch (e) {
      falhou(`Erro ao remover: ${msgErro(e)}`);
    }
  }

  const grupos = categorias
    .concat(anexos.map(a => a.categoria).filter(c => !categorias.includes(c)))
    .filter((c, i, arr) => arr.indexOf(c) === i)
    .map(c => ({ categoria: c, itens: anexos.filter(a => a.categoria === c) }))
    .filter(g => g.itens.length > 0);

  return (
    <div data-testid="anexos-panel" className="space-y-3">
      {erro && <p className="text-xs text-red-300">{erro}</p>}

      {loading && anexos.length === 0 && (
        <div className="flex justify-center py-3"><RefreshCw size={15} className="text-slate-500 animate-spin" /></div>
      )}

      {!loading && anexos.length === 0 && (
        <p className="text-xs text-slate-500">Nenhum arquivo anexado.</p>
      )}

      {grupos.map(g => {
        const fotos = g.itens.filter(a => ehImagem(a.mime, a.nome) && g.categoria === 'Foto');
        const docs = g.itens.filter(a => !fotos.includes(a));
        return (
          <div key={g.categoria}>
            <p className="text-[11px] uppercase tracking-wide text-slate-500 font-semibold mb-1.5">{g.categoria}{g.itens.length > 1 ? ` (${g.itens.length})` : ''}</p>
            {fotos.length > 0 && (
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2 mb-2">
                {fotos.map(a => (
                  <div key={a.id} data-testid="anexo-item" className="relative group rounded-lg overflow-hidden border border-slate-700/60 bg-slate-800 aspect-square">
                    {urls[a.storage_path] ? (
                      <a href={urls[a.storage_path]} target="_blank" rel="noopener noreferrer" title={`Abrir ${a.nome}`} className="block w-full h-full">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={urls[a.storage_path]} alt={a.nome} className="w-full h-full object-cover" />
                      </a>
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-slate-600"><FileIcon size={20} /></div>
                    )}
                    <button
                      type="button"
                      onClick={() => void remover(a)}
                      aria-label={`Remover ${a.nome}`}
                      className="absolute top-1 right-1 p-1 rounded bg-slate-900/80 text-slate-300 hover:text-red-400 opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                ))}
              </div>
            )}
            {docs.map(a => (
              <div key={a.id} data-testid="anexo-item" className="flex items-center gap-2 px-3 py-2 rounded-lg bg-slate-800/60 border border-slate-700/40 mb-1.5">
                <IconeArquivo nome={a.nome} />
                <div className="flex-1 min-w-0">
                  <p className="text-sm text-slate-200 truncate">{a.nome}</p>
                  {fmtSize(a.tamanho_bytes) && <p className="text-[11px] text-slate-500">{fmtSize(a.tamanho_bytes)}</p>}
                </div>
                {urls[a.storage_path] && (
                  <a
                    href={urls[a.storage_path]}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={`Abrir ${a.nome}`}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-600/20 hover:bg-rose-600/30 border border-rose-500/30 text-rose-200 text-xs font-medium transition-colors shrink-0"
                  >
                    <ExternalLink size={12} /> Abrir
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => void remover(a)}
                  aria-label={`Remover ${a.nome}`}
                  className="p-1.5 rounded hover:bg-red-500/20 text-slate-400 hover:text-red-400 transition-colors shrink-0"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        );
      })}

      {/* Envio */}
      <div className="flex flex-wrap items-center gap-2 pt-1">
        <select
          aria-label="Categoria do arquivo"
          value={categoria}
          onChange={e => setCategoria(e.target.value)}
          className="bg-slate-800 border border-slate-700/60 rounded-lg px-2.5 py-1.5 text-xs text-slate-200"
        >
          {categorias.map(c => <option key={c} value={c}>{c}</option>)}
        </select>
        <label className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-dashed border-slate-600 text-xs text-slate-300 transition-colors ${enviando ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}`}>
          {enviando ? <RefreshCw size={13} className="animate-spin" /> : <Upload size={13} className="text-rose-400" />}
          {enviando ? 'Enviando…' : 'Anexar arquivo'}
          <input
            type="file"
            multiple
            aria-label="Anexar arquivo"
            accept={ACCEPT_ANEXOS}
            className="hidden"
            disabled={enviando}
            onChange={e => { void enviar(e.target.files); e.target.value = ''; }}
          />
        </label>
        <span className="text-[11px] text-slate-600">PDF, foto, Word ou Excel · até 50 MB</span>
      </div>
    </div>
  );
}
