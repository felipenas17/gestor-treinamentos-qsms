-- Fixa o search_path das 16 funcoes de trigger (SECURITY INVOKER; usam apenas built-ins e tabelas public.*).
-- Resolve o aviso "function_search_path_mutable" do Supabase sem alterar o comportamento dos triggers.
ALTER FUNCTION public.update_epis_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.update_work_permits_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_training_validity() SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_doc_control_status() SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_obligation_status() SET search_path = public, pg_temp;
ALTER FUNCTION public.sync_obligation_last_done() SET search_path = public, pg_temp;
ALTER FUNCTION public.calculate_doc_revision_status() SET search_path = public, pg_temp;
ALTER FUNCTION public.laaipr_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.update_gestao_mudancas_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.update_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.partes_interessadas_set_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.grl_relatorios_set_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.plano_anual_eventos_set_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.auditoria_interna_set_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.accident_rem_set_updated_at() SET search_path = public, pg_temp;
ALTER FUNCTION public.incidentes_set_updated_at() SET search_path = public, pg_temp;
