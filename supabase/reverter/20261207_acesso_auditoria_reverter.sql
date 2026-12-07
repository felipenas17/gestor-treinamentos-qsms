-- DESFAZ o histórico de alterações (mantém a tabela auditoria_dados com o que já foi registrado).
do $rev$
declare t text;
begin
  for t in select c.relname from pg_trigger tr join pg_class c on c.oid = tr.tgrelid join pg_namespace n on n.oid = c.relnamespace
            where n.nspname = 'public' and tr.tgname = 'acesso_auditar' loop
    execute format('drop trigger acesso_auditar on public.%I', t);
  end loop;
end $rev$;
-- (a função acesso.proteger_tabela continua chamando acesso.auditar_ligar, que só recria os gatilhos quando
--  proteger_tabela é executada de novo; para não religar, esvazie acesso.auditar_ligar:)
create or replace function acesso.auditar_ligar(p_tabela text) returns void language plpgsql set search_path = '' as $$ begin null; end $$;
