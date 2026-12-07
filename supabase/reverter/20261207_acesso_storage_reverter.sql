-- DESFAZ 20261207_acesso_storage.sql: volta às regras antigas de Storage (acesso anônimo).
-- Só usar em emergência (ex.: o login quebrou e é preciso reabrir o sistema).
do $rev$
declare r record; b text;
begin
  for r in select policyname from pg_policies where schemaname = 'storage' and tablename = 'objects' loop
    execute format('drop policy %I on storage.objects', r.policyname);
  end loop;

  create policy "Allow public read on procedures bucket" on storage.objects for select to public using (bucket_id = 'procedures');
  create policy "Allow service upload on procedures bucket" on storage.objects for insert to public with check (bucket_id = 'procedures');
  create policy "Anon delete incidentes-anexos" on storage.objects for delete to public using (bucket_id = 'incidentes-anexos');
  create policy "Anon delete sesmt-evidencias" on storage.objects for delete to public using (bucket_id = 'sesmt-evidencias');
  create policy "Anon read incidentes-anexos" on storage.objects for select to public using (bucket_id = 'incidentes-anexos');
  create policy "Anon read sesmt-evidencias" on storage.objects for select to public using (bucket_id = 'sesmt-evidencias');
  create policy "cipa-docs anon insert" on storage.objects for insert to public with check (bucket_id = 'cipa-docs');
  create policy "cipa-docs anon update" on storage.objects for update to public using (bucket_id = 'cipa-docs');
  create policy "cipa-docs public read" on storage.objects for select to public using (bucket_id = 'cipa-docs');

  foreach b in array array['analise-risco-docs','auditoria-relatorios','emergencia-docs','grl-relatorios','incidentes-anexos',
                           'integracao-docs','nc-attachments','normative-certificates','procedure-docs','sesmt-evidencias','sst-documents'] loop
    execute format('create policy %I on storage.objects for insert to public with check (bucket_id = %L)', 'Anon insert ' || b, b);
  end loop;
  foreach b in array array['analise-risco-docs','emergencia-docs','integracao-docs','sst-documents'] loop
    execute format('create policy %I on storage.objects for update to public using (bucket_id = %L)', 'Anon update ' || b, b);
  end loop;
  foreach b in array array['analise-risco-docs','auditoria-relatorios','emergencia-docs','grl-relatorios','integracao-docs',
                           'nc-attachments','normative-certificates','procedure-docs','sst-documents'] loop
    execute format('create policy %I on storage.objects for select to public using (bucket_id = %L)', 'Public read ' || b, b);
  end loop;
end
$rev$;
