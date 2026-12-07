import type { NextConfig } from 'next';

// Endereço do Supabase deste projeto (o navegador só pode falar com ele e com o próprio site).
function hostSupabase(): string | null {
  try { return new URL(process.env.NEXT_PUBLIC_SUPABASE_URL || '').host || null; } catch { return null; }
}

function cabecalhosDeSeguranca() {
  const sb = hostSupabase();
  const supa = sb ? `https://${sb}` : 'https://*.supabase.co';
  const supaWs = sb ? `wss://${sb}` : 'wss://*.supabase.co';
  const dev = process.env.NODE_ENV !== 'production';
  const csp = [
    "default-src 'self'",
    // O Next.js injeta pequenos scripts/estilos embutidos; sem 'unsafe-inline' a página não abre.
    `script-src 'self' 'unsafe-inline'${dev ? " 'unsafe-eval'" : ''}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    `connect-src 'self' ${supa} ${supaWs}${dev ? ' ws: http:' : ''}`,
    `frame-src 'self' ${supa} blob: data:`,
    `media-src 'self' blob: data: ${supa}`,
    "worker-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
  ].join('; ');

  return [
    { key: 'Content-Security-Policy', value: csp },
    { key: 'X-Frame-Options', value: 'DENY' },
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), clipboard-write=(self)' },
  ];
}

const nextConfig: NextConfig = {
  typescript: { ignoreBuildErrors: false },
  poweredByHeader: false,
  webpack: (config) => {
    config.watchOptions = { ignored: ['**/supabase/**'] };
    return config;
  },
  async headers() {
    return [
      { source: '/:path*', headers: cabecalhosDeSeguranca() },
      // Respostas da API nunca ficam guardadas em cache (podem conter dados da empresa).
      { source: '/api/:path*', headers: [{ key: 'Cache-Control', value: 'no-store' }] },
    ];
  },
};
export default nextConfig;
