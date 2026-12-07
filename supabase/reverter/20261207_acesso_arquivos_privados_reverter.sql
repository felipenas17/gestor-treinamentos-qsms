-- Desfaz 20261207_acesso_arquivos_privados.sql: volta as pastas a públicas (endereços antigos voltam a abrir sem login).
update storage.buckets
   set public = true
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
