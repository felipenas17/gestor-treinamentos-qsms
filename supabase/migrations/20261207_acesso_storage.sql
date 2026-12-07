-- Arquivos (Storage): tira o acesso anônimo e passa a exigir login + permissão por módulo.
-- Buckets públicos continuam servindo os links já gravados (leitura direta por URL),
-- mas ninguém sem login consegue listar, enviar, trocar ou apagar arquivos.
do $mig$
declare r record; b record;
begin
  for r in select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects' loop
    execute format('drop policy %I on storage.objects', r.policyname);
  end loop;

  for b in
    select * from (values
      ('analise-risco-docs',     array['gestao_riscos'],                                   array['gestao_riscos']),
      ('auditoria-relatorios',   array['auditoria'],                                       array['auditoria']),
      ('cipa-docs',              array['cipa'],                                            array['cipa']),
      ('emergencia-docs',        array['emergencia'],                                      array['emergencia']),
      ('grl-relatorios',         array['requisitos_legais'],                               array['requisitos_legais']),
      ('incidentes-anexos',      array['incidentes'],                                      array['incidentes']),
      ('integracao-docs',        array['treinamentos'],                                    array['treinamentos']),
      ('nc-attachments',         array['nao_conformidade', 'auditoria'],                   array['nao_conformidade']),
      ('normative-certificates', array['treinamentos', 'auditoria'],                       array['treinamentos']),
      ('procedure-docs',         array['processos', 'treinamentos', 'documentos', 'auditoria', 'visao_geral'], array['processos', 'documentos']),
      ('procedures',             array['processos', 'treinamentos'],                       array['processos']),
      ('sesmt-evidencias',       array['sesmt'],                                           array['sesmt']),
      ('sst-documents',          array['programas_sst', 'documentos', 'visao_geral'],      array['programas_sst'])
    ) as t(bucket, ler, editar)
  loop
    execute format($p$create policy %I on storage.objects for select to authenticated
      using (bucket_id = %L and (select acesso.pode_ver_algum(%L::text[])))$p$,
      'acesso_ler_' || b.bucket, b.bucket, b.ler);
    execute format($p$create policy %I on storage.objects for insert to authenticated
      with check (bucket_id = %L and (select acesso.pode_editar_algum(%L::text[])))$p$,
      'acesso_inserir_' || b.bucket, b.bucket, b.editar);
    execute format($p$create policy %I on storage.objects for update to authenticated
      using (bucket_id = %L and (select acesso.pode_editar_algum(%L::text[])))
      with check (bucket_id = %L and (select acesso.pode_editar_algum(%L::text[])))$p$,
      'acesso_alterar_' || b.bucket, b.bucket, b.editar, b.bucket, b.editar);
    execute format($p$create policy %I on storage.objects for delete to authenticated
      using (bucket_id = %L and (select acesso.pode_editar_algum(%L::text[])))$p$,
      'acesso_apagar_' || b.bucket, b.bucket, b.editar);
  end loop;
end
$mig$;

-- Limites nos buckets que não tinham (tamanho e tipos de arquivo aceitos).
update storage.buckets
   set file_size_limit = 52428800,
       allowed_mime_types = array[
         'application/pdf', 'image/jpeg', 'image/png', 'image/webp',
         'application/msword', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
         'application/vnd.ms-excel', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
         'application/vnd.ms-powerpoint', 'application/vnd.openxmlformats-officedocument.presentationml.presentation'
       ]
 where id in ('nc-attachments', 'normative-certificates', 'procedure-docs')
   and file_size_limit is null;
