-- O menu "Auditoria Interna" passou a se chamar apenas "Auditoria".
-- O calendário (view plano_anual_auto) gerava o título dos eventos como "Auditoria interna: <título>";
-- agora gera "Auditoria: <título>". Só o texto muda: colunas, linhas e permissões ficam iguais.
--
-- A view é redefinida a partir da própria definição (troca só o prefixo) e mantém security_invoker = true
-- (CREATE OR REPLACE VIEW zera as opções da view se não forem repetidas). Idempotente.
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv)

DO $$
DECLARE
  def text;
BEGIN
  def := pg_get_viewdef('public.plano_anual_auto'::regclass);
  IF position('Auditoria interna: ' IN def) = 0 THEN
    RAISE NOTICE 'plano_anual_auto já usa "Auditoria: " — nada a fazer';
    RETURN;
  END IF;
  def := replace(def, 'Auditoria interna: ', 'Auditoria: ');
  EXECUTE 'CREATE OR REPLACE VIEW public.plano_anual_auto WITH (security_invoker = true) AS ' || def;
END $$;
