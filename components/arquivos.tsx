'use client';

// Peças para abrir/mostrar arquivos que podem estar em pasta privada (ver lib/arquivos.ts).
// Use <LinkArquivo href={url}> no lugar de <a href={url} target="_blank">, e <ImagemArquivo src={url}> no lugar de <img src={url}>.
import React, { useEffect, useState } from 'react';
import { abrirArquivo, ehArquivoPrivado, urlParaAbrir } from '@/lib/arquivos';

type PropsLink = Omit<React.AnchorHTMLAttributes<HTMLAnchorElement>, 'href' | 'target' | 'rel'> & {
  href: string;
  /** o que fazer se não for possível abrir (padrão: aviso na tela) */
  aoFalhar?: (mensagem: string) => void;
};

/** Link que abre em outra aba. Se o arquivo está em pasta privada, gera o link temporário na hora do clique. */
export function LinkArquivo({ href, aoFalhar, onClick, onAuxClick, children, ...resto }: PropsLink) {
  const privado = ehArquivoPrivado(href);
  const falhou = aoFalhar ?? ((m: string) => window.alert(m));
  return (
    <a
      {...resto}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={(e) => {
        onClick?.(e);
        if (!privado || e.defaultPrevented) return;
        e.preventDefault();
        void abrirArquivo(href, falhou);
      }}
      onAuxClick={(e) => {
        onAuxClick?.(e);
        if (!privado || e.defaultPrevented || e.button !== 1) return; // botão do meio
        e.preventDefault();
        void abrirArquivo(href, falhou);
      }}
    >
      {children}
    </a>
  );
}

/**
 * Endereço pronto para usar em <img>/<iframe>:
 * string = pronto | undefined = ainda gerando (ou sem endereço) | null = não foi possível gerar.
 */
export function useUrlDoArquivo(url: string | null | undefined): string | null | undefined {
  const privado = ehArquivoPrivado(url);
  const [res, setRes] = useState<{ de: string; url: string | null } | null>(null);
  useEffect(() => {
    if (!url || !privado) return;
    let cancelado = false;
    void urlParaAbrir(url).then((u) => { if (!cancelado) setRes({ de: url, url: u }); });
    return () => { cancelado = true; };
  }, [url, privado]);
  if (!url) return undefined;
  if (!privado) return url;
  return res && res.de === url ? res.url : undefined;
}

type PropsImagem = Omit<React.ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src: string | null | undefined };

/** <img> que aceita arquivo de pasta privada (gera o link temporário sozinho). */
export function ImagemArquivo({ src, alt, className, ...resto }: PropsImagem) {
  const url = useUrlDoArquivo(src);
  if (!src) return null;
  if (url === null) {
    return <span role="img" aria-label={alt} className={`${className ?? ''} flex items-center justify-center text-xs text-slate-500 bg-slate-100`}>Imagem indisponível</span>;
  }
  if (url === undefined) {
    return <span aria-hidden="true" className={`${className ?? ''} block animate-pulse bg-slate-200/60`} />;
  }
  // eslint-disable-next-line @next/next/no-img-element
  return <img {...resto} src={url} alt={alt} className={className} />;
}
