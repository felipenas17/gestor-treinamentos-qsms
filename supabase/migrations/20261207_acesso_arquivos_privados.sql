-- Arquivos sensíveis em pastas PRIVADAS do Storage.
-- Nenhum arquivo é movido ou apagado: só muda quem consegue abrir. O site gera um link temporário (1 h) para quem está
-- logado e tem permissão no módulo (as políticas de storage.objects já existentes decidem). Ver lib/arquivos.ts.
-- ATENÇÃO: aplicar SOMENTE depois que o site com LinkArquivo/ImagemArquivo estiver publicado e conferido.
-- Ficam públicas de propósito: procedures e procedure-docs (a prova do colaborador abre o POP sem login).
-- Reverter: supabase/reverter/20261207_acesso_arquivos_privados_reverter.sql
update storage.buckets
   set public = false
 where id in (
   'analise-risco-docs',
   'auditoria-relatorios',
   'cipa-docs',
   'emergencia-docs',
   'grl-relatorios',
   'integracao-docs',
   'nc-attachments',
   'normative-certificates',
   'sst-documents'
 );
