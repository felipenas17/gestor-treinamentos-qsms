import json
from regras import *
MODS=['visao_geral','nao_conformidade','auditoria','processos','documentos','requisitos_legais','mudancas','sgi_gestao','treinamentos','programas_sst','incidentes','gestao_riscos','emergencia','cipa','sesmt','ambiental']
for t,(r,w) in REGRAS.items():
    assert set(w)<=set(r), t
    assert set(r)<=set(MODS), t
def arr(l): return "array[%s]" % ", ".join("'%s'" % m for m in l) if l else "array[]::text[]"

# ── SQL de corte ─────────────────────────────────────────────────────────────
c=[]
c.append("""-- ============================================================================
-- ACESSO #3 — CORTE DO BANCO (RLS por módulo)  — gerado de regras.py
--
-- Troca a política "permite tudo" de cada tabela por política por módulo:
--   * quem VÊ     = pessoa logada, ativa, com "ver" ou "editar" em algum módulo da lista de leitura
--   * quem EDITA  = pessoa logada, ativa, com "editar" em algum módulo da lista de escrita
--   * visitante (sem login) = nada. Os links públicos (prova, votação) usam funções próprias.
-- Aplicar SOMENTE depois que o site novo (com login) estiver no ar.
-- Reverter: supabase/reverter/20261207_acesso_rls_reverter.sql (fora da pasta migrations de propósito)
-- ============================================================================
""")
for t in sorted(REGRAS):
    r,w=REGRAS[t]
    c.append("select acesso.proteger_tabela('%s', %s, %s);" % (t, arr(r), arr(w)))
c.append("""
-- Tabelas legadas com política "só o dono do registro": mantêm a política; só perdem o acesso público
""")
for t in LEGADAS_DONO: c.append("revoke all on public.%s from anon;" % t)
c.append("""
-- Segredos do agendamento: ninguém pela API (a função agendada usa chave de servidor)
revoke all on public.app_segredos from anon, authenticated;
do $$ begin
  create policy app_segredos_negar on public.app_segredos for all to anon, authenticated using (false) with check (false);
exception when duplicate_object then null; end $$;

-- Plano Geral Anual (view que junta ~25 tabelas): só logado, e cada pessoa vê só o que o seu acesso alcança
revoke all on public.plano_anual_auto from anon;
grant select on public.plano_anual_auto to authenticated;
revoke all on function public.plano_anual_safe_date(text) from public, anon;
grant execute on function public.plano_anual_safe_date(text) to authenticated;

-- Funções internas da prova: agora só são chamadas por dentro de prova_enviar
revoke all on function public.increment_assessment_uses(uuid), public.release_assessment_use(uuid) from public, anon, authenticated;

-- Snapshot / Score Global: só logado (o agendamento diário roda como dono do banco e não é afetado)
revoke all on function public.registrar_snapshot_conformidade() from public, anon;
grant execute on function public.registrar_snapshot_conformidade() to authenticated;
revoke all on function public.registrar_score_global(numeric) from public, anon;
grant execute on function public.registrar_score_global(numeric) to authenticated;

-- Score Global: só quem enxerga o portal inteiro grava (o número depende de todos os módulos)
create or replace function public.registrar_score_global(p_score numeric)
returns void language plpgsql security definer set search_path to 'public' as $fn$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  -- só quem vê TODOS os módulos e pode editar o Painel Geral grava o Score Global (histórico da empresa)
  if auth.uid() is not null and not (acesso.acesso_total() and acesso.pode_editar_algum(array['visao_geral'])) then
    raise exception 'Sem permissão para registrar o Score Global' using errcode = '42501';
  end if;
  if p_score is null or p_score < 0 or p_score > 100 then
    raise exception 'Score global fora de 0–100: %', p_score;
  end if;
  perform public.registrar_snapshot_conformidade();
  update compliance_snapshots set overall_score = round(p_score, 2) where snapshot_date = v_hoje;
end;
$fn$;
""")
open('../../supabase/migrations/20261207_acesso_rls_corte.sql','w').write("\n".join(c))

# ── SQL de reversão ──────────────────────────────────────────────────────────
v=[]
v.append("""-- ============================================================================
-- ACESSO #3 — REVERTER o corte (volta ao "permite tudo" de antes)  — gerado de regras.py
-- Só use em emergência: reabre o banco para qualquer pessoa com o endereço do projeto.
-- ============================================================================
""")
for t in sorted(REGRAS): v.append("select acesso.liberar_tabela('%s');" % t)
for t in LEGADAS_DONO: v.append("grant all on public.%s to anon;" % t)
v.append("""grant all on public.app_segredos to anon, authenticated;
grant select on public.plano_anual_auto to anon;
grant execute on function public.plano_anual_safe_date(text) to public, anon;
grant execute on function public.increment_assessment_uses(uuid), public.release_assessment_use(uuid) to anon, authenticated;
grant execute on function public.registrar_snapshot_conformidade() to public, anon;
grant execute on function public.registrar_score_global(numeric) to public, anon;
create or replace function public.registrar_score_global(p_score numeric)
returns void language plpgsql security definer set search_path to 'public' as $fn$
declare
  v_hoje date := (now() at time zone 'America/Sao_Paulo')::date;
begin
  if p_score is null or p_score < 0 or p_score > 100 then
    raise exception 'Score global fora de 0–100: %', p_score;
  end if;
  perform public.registrar_snapshot_conformidade();
  update compliance_snapshots set overall_score = round(p_score, 2) where snapshot_date = v_hoje;
end;
$fn$;
""")
open('../../supabase/reverter/20261207_acesso_rls_reverter.sql','w').write("\n".join(v))

# ── Mapa do front (guarda de escrita) ────────────────────────────────────────
ts=["// GERADO por scripts/acesso-regras/gera.py (não edite à mão) — tabela → módulos que podem EDITAR. Espelha as políticas do banco.",
    "// O banco é quem manda; isto só serve para avisar a pessoa (e não deixar um 'salvar' parecer que deu certo).",
    "import type { ModuloId } from '@/lib/acesso';","",
    "export const TABELA_ESCRITA: Record<string, ModuloId[]> = {"]
for t in sorted(REGRAS):
    r,w=REGRAS[t]
    ts.append("  %s: [%s]," % (t, ", ".join("'%s'" % m for m in w)))
ts.append("};")
open('../../lib/acesso-tabelas.ts','w').write("\n".join(ts)+"\n")
print(len(REGRAS),'tabelas com regra por módulo')
