-- CIPA: a identificação do eleitor passa a exigir NOME E SOBRENOME (antes aceitava uma palavra só que existisse no cadastro).
-- Regra: no mínimo 2 palavras diferentes; o PRIMEIRO nome tem que ser o do cadastro; todas as palavras digitadas têm que
-- existir no nome cadastrado. Continua tolerante a acento, maiúscula/minúscula e nomes do meio omitidos.
-- Menos de 2 palavras = aviso de preenchimento (400), não conta como tentativa errada. Nome que não confere = 401 e conta no limite.
-- Reverter: supabase/reverter/20261208_cipa_nome_completo_reverter.sql

create or replace function public.votacao_identificar(p_eleicao_id uuid, p_cpf text, p_nome text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  v_cpf text := regexp_replace(coalesce(p_cpf, ''), '\D', '', 'g');
  v_ei record; v_emp record; v_qtd int; v_el record; v_ch jsonb;
  v_inf text := acesso.norm_nome(p_nome); v_cad text;
  v_pal_inf text[]; v_pal_cad text[];
  k_ele text; k_cpf text; v_espera int;
begin
  if p_eleicao_id is null or coalesce(btrim(p_cpf), '') = '' or coalesce(btrim(p_nome), '') = '' then
    return acesso.erro('Campos obrigatórios: eleicao_id, cpf, nome', 400);
  end if;
  if length(p_nome) > 200 then return acesso.erro('Dados inválidos', 400); end if;
  if length(v_cpf) <> 11 then return acesso.erro('CPF inválido. Informe os 11 dígitos.', 400); end if;
  -- nome E sobrenome: no mínimo 2 palavras diferentes. Depende só do que a pessoa digitou (não revela nada do cadastro),
  -- por isso é só um aviso de preenchimento e não conta como tentativa errada.
  v_pal_inf := array_remove(string_to_array(v_inf, ' '), '');
  if (select count(distinct w) from unnest(v_pal_inf) w) < 2 then
    return acesso.erro('Informe nome e sobrenome.', 400);
  end if;

  select id, ano, data_eleicao, status, observacoes into v_ei from public.cipa_eleicoes where id = p_eleicao_id;
  if not found then return acesso.erro('Eleição não encontrada.', 404); end if;
  if v_ei.status is distinct from 'em_andamento' then
    return jsonb_build_object('erro', 'closed', 'eleicao', to_jsonb(v_ei), 'http', 403);
  end if;

  k_ele := acesso.limite_chave('cipa', p_eleicao_id::text);
  k_cpf := acesso.limite_chave('cipa-cpf', p_eleicao_id::text || ':' || v_cpf);
  v_espera := greatest(acesso.limite_espera(k_ele), acesso.limite_espera(k_cpf));
  if v_espera > 0 then
    return jsonb_build_object(
      'erro', 'Muitas tentativas incorretas. Aguarde ' || ceil(v_espera / 60.0)::int
              || ' minuto(s) e tente de novo, ou procure a CIPA.',
      'http', 429, 'espera_s', v_espera);
  end if;

  select count(*) into v_qtd from public.employees e where e.cpf_masked = v_cpf and e.status = 'Ativo';
  if v_qtd <> 1 then
    perform acesso.falha_votacao(v_ei.ano, k_ele, null, null);
    return acesso.erro('CPF não encontrado na lista de colaboradores ativos.', 404);
  end if;
  select e.id, e.name into v_emp from public.employees e where e.cpf_masked = v_cpf and e.status = 'Ativo';

  -- o primeiro nome tem que ser o do cadastro e todas as palavras digitadas têm que existir no nome cadastrado
  -- (sem diferença de acento/maiúscula; nomes do meio podem ficar de fora)
  v_cad := acesso.norm_nome(v_emp.name);
  v_pal_cad := string_to_array(v_cad, ' ');
  if v_pal_inf[1] is distinct from v_pal_cad[1]
     or exists (select 1 from unnest(v_pal_inf) w where w <> all (v_pal_cad)) then
    perform acesso.falha_votacao(v_ei.ano, k_ele, k_cpf, v_emp.name);
    return acesso.erro('Nome não confere com o cadastro. Verifique e tente novamente.', 401);
  end if;

  select id, nome, votou, token_voto into v_el from public.cipa_eleitores
   where eleicao_id = p_eleicao_id and employee_id = v_emp.id limit 1;
  if not found then
    select id, nome, votou, token_voto into v_el from public.cipa_eleitores
     where eleicao_id = p_eleicao_id and nome = v_emp.name limit 1;
  end if;
  if not found then
    perform acesso.falha_votacao(v_ei.ano, k_ele, k_cpf, v_emp.name);
    return acesso.erro('Você não está na lista de eleitores desta eleição.', 403);
  end if;

  perform acesso.limite_zerar(k_cpf);

  if v_el.votou then
    return jsonb_build_object('votou', true, 'eleitorNome', v_el.nome, 'eleicao', to_jsonb(v_ei));
  end if;

  select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'numero_chapa', c.numero_chapa, 'nome', c.nome,
           'candidato_titular', c.candidato_titular, 'candidato_suplente', c.candidato_suplente)
           order by c.numero_chapa), '[]'::jsonb)
    into v_ch from public.cipa_chapas c where c.eleicao_id = p_eleicao_id;

  return jsonb_build_object('token', v_el.token_voto, 'eleitorNome', v_el.nome,
                            'eleicao', to_jsonb(v_ei), 'chapas', v_ch);
end $$;
