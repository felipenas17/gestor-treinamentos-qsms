import type {Metadata} from 'next';
import './globals.css'; // Global styles
import { SCRIPT_TEMA } from '@/lib/tema';

export const metadata: Metadata = {
  title: 'SGI — Sistema de Gestão Integrado | Tiger Rentank',
  description: 'Portal SGI Tiger Rentank — Qualidade, Segurança e Meio Ambiente. ISO 9001 · ISO 45001 · ISO 14001.',
  openGraph: {
    title: 'SGI — Sistema de Gestão Integrado | Tiger Rentank',
    description: 'Portal SGI Tiger Rentank — Qualidade, Segurança e Meio Ambiente. ISO 9001 · ISO 45001 · ISO 14001.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SGI — Sistema de Gestão Integrado | Tiger Rentank',
    description: 'Portal SGI Tiger Rentank — Qualidade, Segurança e Meio Ambiente. ISO 9001 · ISO 45001 · ISO 14001.',
  },
};

export default function RootLayout({children}: {children: React.ReactNode}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* aplica o tema salvo (ou o do aparelho) antes de pintar a tela, para não piscar claro → escuro */}
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
      </head>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
