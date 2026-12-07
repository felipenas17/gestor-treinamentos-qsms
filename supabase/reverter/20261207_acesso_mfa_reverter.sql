-- DESFAZ a exigência de 2ª etapa no banco (as pessoas continuam com o app configurado, mas o banco deixa de exigir).
create or replace function acesso.mfa_ok() returns boolean language sql stable security definer set search_path = '' as $$ select true $$;
