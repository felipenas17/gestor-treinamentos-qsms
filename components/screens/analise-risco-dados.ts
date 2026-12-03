'use client';

// Leitura dos dados da tela Análise de Risco. O banco devolve tipos soltos: cada registro passa por uma função
// "normalizar" antes de chegar à tela. Nada aqui altera outras partes do sistema.

import { useCallback, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  SIGLAS, CATEGORIAS,
  type Analise, type Revisao, type Perigo, type ItemInventario, type Atribuicao, type Sigla, type Categoria, type TipoAtribuicao,
} from '@/lib/analise-risco';

export type Db = NonNullable<typeof supabase>;

const PAGINA_BANCO = 1000;

export const msgErro = (e: unknown) =>
  (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e));

const texto = (v: unknown) => (typeof v === 'string' ? v : '');
const textoOuNulo = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null);
const inteiro = (v: unknown, padrao = 0) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? padrao : Math.round(Number(v)));
const inteiroOuNulo = (v: unknown) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Math.round(Number(v)));
const dentro = <T extends string>(lista: readonly T[], v: unknown, padrao: T): T => ((lista as readonly string[]).includes(texto(v)) ? (v as T) : padrao);

export const normalizarAnalise = (r: Record<string, unknown>): Analise => ({
  id: texto(r.id), sigla: dentro(SIGLAS, r.sigla, 'PGRO' as Sigla), titulo: texto(r.titulo), categoria: dentro(CATEGORIAS, r.categoria, 'SST' as Categoria),
  local_analise: textoOuNulo(r.local_analise), site: textoOuNulo(r.site), contexto: textoOuNulo(r.contexto), responsaveis: textoOuNulo(r.responsaveis),
  aprovador: textoOuNulo(r.aprovador), arquivo_url: textoOuNulo(r.arquivo_url), arquivo_nome: textoOuNulo(r.arquivo_nome), observacoes: textoOuNulo(r.observacoes),
});
export const normalizarRevisao = (r: Record<string, unknown>): Revisao => ({
  id: texto(r.id), analise_id: texto(r.analise_id), revisao: inteiro(r.revisao), data: texto(r.data).slice(0, 10),
  descricao: textoOuNulo(r.descricao), participantes: textoOuNulo(r.participantes),
});
export const normalizarPerigo = (r: Record<string, unknown>): Perigo => ({
  id: texto(r.id), analise_id: texto(r.analise_id), numero: inteiro(r.numero), departamento: textoOuNulo(r.departamento), atividade: textoOuNulo(r.atividade),
  perigo: texto(r.perigo), habitual: r.habitual !== false, pessoal_exposto: textoOuNulo(r.pessoal_exposto), efeito: textoOuNulo(r.efeito),
  severidade: inteiro(r.severidade, 1), probabilidade: inteiro(r.probabilidade, 1), risco: inteiro(r.risco, inteiro(r.severidade, 1) * inteiro(r.probabilidade, 1)),
  medidas: textoOuNulo(r.medidas), sev_pos: inteiroOuNulo(r.sev_pos), prob_pos: inteiroOuNulo(r.prob_pos), risco_pos: inteiroOuNulo(r.risco_pos), conferir: textoOuNulo(r.conferir),
});
export const normalizarInventario = (r: Record<string, unknown>): ItemInventario => ({
  id: texto(r.id), analise_id: texto(r.analise_id), ordem: inteiro(r.ordem), perigo: texto(r.perigo), riscos_agravos: textoOuNulo(r.riscos_agravos),
  causas_fonte: textoOuNulo(r.causas_fonte), controles_existentes: textoOuNulo(r.controles_existentes), populacao_exposta: textoOuNulo(r.populacao_exposta),
  exposicao: textoOuNulo(r.exposicao), monitoramento: textoOuNulo(r.monitoramento),
});
export const normalizarAtribuicao = (r: Record<string, unknown>): Atribuicao => ({
  id: texto(r.id), analise_id: texto(r.analise_id), ordem: inteiro(r.ordem), tipo: dentro(['atribuicao', 'atividade'] as const, r.tipo, 'atribuicao' as TipoAtribuicao),
  setor: textoOuNulo(r.setor), funcao: textoOuNulo(r.funcao), atividade: textoOuNulo(r.atividade), descricao: textoOuNulo(r.descricao),
});

/** Lê tudo o que a tela precisa. O PostgREST devolve no máximo 1000 linhas por consulta, então as tabelas grandes vêm em páginas. */
async function lerTabela(db: Db, tabela: string, ordem: string[]): Promise<Record<string, unknown>[]> {
  const linhas: Record<string, unknown>[] = [];
  for (let de = 0; ; de += PAGINA_BANCO) {
    let q = db.from(tabela).select('*');
    for (const o of ordem) q = q.order(o, { ascending: true });
    const { data, error } = await q.range(de, de + PAGINA_BANCO - 1);
    if (error) throw error;
    linhas.push(...((data ?? []) as Record<string, unknown>[]));
    if (!data || data.length < PAGINA_BANCO) break;
  }
  return linhas;
}

export async function lerTudo(db: Db) {
  const [analises, revisoes, perigos, inventario, atribuicoes] = await Promise.all([
    lerTabela(db, 'risco_analises', ['sigla', 'titulo', 'id']),
    lerTabela(db, 'risco_analise_revisoes', ['analise_id', 'revisao', 'id']),
    lerTabela(db, 'risco_analise_perigos', ['analise_id', 'numero', 'id']),
    lerTabela(db, 'risco_analise_inventario', ['analise_id', 'ordem', 'id']),
    lerTabela(db, 'risco_analise_atribuicoes', ['analise_id', 'ordem', 'id']),
  ]);
  return {
    analises: analises.map(normalizarAnalise),
    revisoes: revisoes.map(normalizarRevisao),
    perigos: perigos.map(normalizarPerigo),
    inventario: inventario.map(normalizarInventario),
    atribuicoes: atribuicoes.map(normalizarAtribuicao),
  };
}
export type DadosAnaliseRisco = Awaited<ReturnType<typeof lerTudo>>;
export const DADOS_VAZIOS: DadosAnaliseRisco = { analises: [], revisoes: [], perigos: [], inventario: [], atribuicoes: [] };

/** Carrega ao abrir a tela e de novo quando `carregar()` é chamado (sem efeito: o primeiro carregamento vem do estado inicial). */
export function useCarga<T>(ler: (db: Db) => Promise<T>, vazio: T) {
  const [dados, setDados] = useState<T>(vazio);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const buscar = useCallback(async () => {
    if (!supabase) { setErro('O banco de dados não está configurado neste ambiente.'); setCarregando(false); return; }
    try {
      setDados(await ler(supabase));
      setErro(null);
    } catch (e) {
      setErro(msgErro(e));
    } finally {
      setCarregando(false);
    }
  }, [ler]);
  useState(() => { void buscar(); return null; });
  /** Recarrega depois de uma gravação (mostra o giro no botão Atualizar). */
  const carregar = useCallback(async () => { setCarregando(true); await buscar(); }, [buscar]);
  return { dados, carregando, erro, carregar };
}
