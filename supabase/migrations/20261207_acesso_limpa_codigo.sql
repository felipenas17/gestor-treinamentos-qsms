-- ACESSO #1b — o código do convite nunca fica gravado no cadastro.
-- (O GoTrue regrava o user_metadata depois do INSERT; este trigger remove a
--  chave 'codigo_convite' em qualquer UPDATE.)
-- ROLLBACK: drop trigger if exists acesso_auth_limpa on auth.users;
--           drop function if exists acesso.trg_auth_limpa_codigo();

create or replace function acesso.trg_auth_limpa_codigo() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.raw_user_meta_data ? 'codigo_convite' then
    new.raw_user_meta_data := new.raw_user_meta_data - 'codigo_convite';
  end if;
  return new;
end $$;

revoke execute on function acesso.trg_auth_limpa_codigo() from public, anon, authenticated;
grant execute on function acesso.trg_auth_limpa_codigo() to supabase_auth_admin;

do $$ begin
  if not exists (select 1 from pg_trigger where tgname='acesso_auth_limpa' and tgrelid='auth.users'::regclass) then
    create trigger acesso_auth_limpa before update on auth.users
      for each row execute function acesso.trg_auth_limpa_codigo();
  end if;
end $$;

update auth.users set raw_user_meta_data = raw_user_meta_data - 'codigo_convite'
 where raw_user_meta_data ? 'codigo_convite';
