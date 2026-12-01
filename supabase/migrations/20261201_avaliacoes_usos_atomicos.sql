-- Avaliações: contagem de usos do link com trava no banco (sem race condition).
-- Projeto Supabase: portal-qsms (dayvjhlaigacrtjnpguv).
-- O banco já tinha a versão correta de increment_assessment_uses (FOR UPDATE + checa o limite antes de somar),
-- mas a migração do repositório ainda trazia a versão antiga (retorno void, sem trava). Esta migração:
--   1) deixa o repositório igual ao banco, agora tolerante a uses_count/max_uses nulos e a link desativado;
--   2) cria release_assessment_use: devolve um uso quando a resposta não pôde ser gravada (a rota submit usa).
-- Idempotente.

CREATE OR REPLACE FUNCTION public.increment_assessment_uses(p_link_id uuid)
RETURNS TABLE(new_count integer, max_uses_val integer, is_active_val boolean, limit_reached boolean)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row assessment_links%ROWTYPE;
  v_uses integer;
  v_max integer;
BEGIN
  -- Trava a linha: duas provas enviadas ao mesmo tempo passam uma de cada vez
  SELECT * INTO v_row FROM assessment_links WHERE id = p_link_id FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT 0::integer, 0::integer, false::boolean, true::boolean;
    RETURN;
  END IF;

  v_uses := COALESCE(v_row.uses_count, 0);
  v_max  := COALESCE(v_row.max_uses, 2);

  -- Link desativado enquanto a prova era respondida
  IF v_row.is_active IS FALSE THEN
    RETURN QUERY SELECT v_uses, v_max, false::boolean, true::boolean;
    RETURN;
  END IF;

  -- Confere o limite ANTES de somar
  IF v_uses >= v_max THEN
    RETURN QUERY SELECT v_uses, v_max, COALESCE(v_row.is_active, true), true::boolean;
    RETURN;
  END IF;

  UPDATE assessment_links SET uses_count = v_uses + 1 WHERE id = p_link_id;

  RETURN QUERY SELECT v_uses + 1, v_max, COALESCE(v_row.is_active, true), false::boolean;
END;
$$;

CREATE OR REPLACE FUNCTION public.release_assessment_use(p_link_id uuid)
RETURNS integer
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uses integer;
BEGIN
  UPDATE assessment_links
     SET uses_count = GREATEST(COALESCE(uses_count, 0) - 1, 0)
   WHERE id = p_link_id
  RETURNING uses_count INTO v_uses;
  RETURN COALESCE(v_uses, 0);
END;
$$;
