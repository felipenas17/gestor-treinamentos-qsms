'use client';

// Leitura e gravação comuns às telas da Gestão de Emergência: o banco devolve tipos soltos, então cada registro
// passa por uma função "normalizar" antes de chegar à tela. Nada aqui altera outras partes do sistema.

import { useCallback, useState } from 'react';
import { supabase } from '@/lib/supabase';
import {
  UNIDADES, UNIDADES_SIMULADO, STATUS_REUNIAO, STATUS_SIMULADO, SITUACOES_PRESENCA, CATEGORIAS_EQUIP, SITUACOES_EQUIP,
  CATEGORIAS_CONTATO, UNIDADES_CONTATO, TIPOS_ANEXO, PADRAO_SIMULADO,
  type Unidade, type UnidadeSimulado, type Brigadista, type Cenario, type Reuniao, type Simulado, type ItemCronologia,
  type PresencaEmerg, type SituacaoPresenca, type Acao, type Equipamento, type CategoriaEquip, type SituacaoEquip,
  type Inspecao, type ItemInspecao, type ResultadoInspecao, type Mapa, type MembroComite, type Contato, type CategoriaContato,
  type UnidadeContato, type Anexo, type TipoAnexo, type StatusReuniao, type StatusSimulado, type StatusAcao, type StatusInspecao,
} from '@/lib/emergencia';

export type Db = NonNullable<typeof supabase>;

const PAGINA_BANCO = 1000;

export const msgErro = (e: unknown) =>
  (e instanceof Error ? e.message : typeof e === 'object' && e && 'message' in e ? String((e as { message: unknown }).message) : String(e));

export const texto = (v: unknown) => (typeof v === 'string' ? v : '');
export const textoOuNulo = (v: unknown) => (typeof v === 'string' && v.trim() ? v : null);
const dataOuNula = (v: unknown) => (typeof v === 'string' && v.length >= 10 ? v.slice(0, 10) : null);
const inteiroOuNulo = (v: unknown) => (v === null || v === undefined || v === '' || !Number.isFinite(Number(v)) ? null : Math.round(Number(v)));
const dentro = <T extends string>(lista: readonly T[], v: unknown, padrao: T): T => ((lista as readonly string[]).includes(texto(v)) ? (v as T) : padrao);

export const normalizarBrigadista = (r: Record<string, unknown>): Brigadista => ({
  id: texto(r.id), unidade: dentro(UNIDADES, r.unidade, 'Macaé'), employee_id: textoOuNulo(r.employee_id), nome: texto(r.nome),
  funcao: texto(r.funcao) || 'Brigadista', setor: textoOuNulo(r.setor), ativo: r.ativo !== false, ordem: Number(r.ordem) || 0, observacoes: textoOuNulo(r.observacoes),
});
export const normalizarCenario = (r: Record<string, unknown>): Cenario => ({
  id: texto(r.id), unidade: dentro(UNIDADES, r.unidade, 'Macaé'), nome: texto(r.nome), ordem: Number(r.ordem) || 0, ativo: r.ativo !== false,
});
export const normalizarReuniao = (r: Record<string, unknown>): Reuniao => ({
  id: texto(r.id), unidade: dentro(UNIDADES, r.unidade, 'Macaé'), ordem_plano: inteiroOuNulo(r.ordem_plano), numero_ata: inteiroOuNulo(r.numero_ata),
  data_prevista: dataOuNula(r.data_prevista), data_realizada: dataOuNula(r.data_realizada),
  hora_inicio: textoOuNulo(r.hora_inicio), hora_fim: textoOuNulo(r.hora_fim), local: textoOuNulo(r.local), pauta: textoOuNulo(r.pauta), relato: textoOuNulo(r.relato),
  status: dentro(STATUS_REUNIAO, r.status, 'Planejada' as StatusReuniao), observacoes: textoOuNulo(r.observacoes),
});
function lerCronologia(v: unknown): ItemCronologia[] {
  if (!Array.isArray(v)) return [];
  return v.map(i => ({ hora: texto((i as Record<string, unknown>)?.hora), texto: texto((i as Record<string, unknown>)?.texto) })).filter(i => i.hora || i.texto);
}
export const normalizarSimulado = (r: Record<string, unknown>): Simulado => ({
  id: texto(r.id), unidade: dentro(UNIDADES_SIMULADO, r.unidade, 'Macaé' as UnidadeSimulado), tema: texto(r.tema), titulo: textoOuNulo(r.titulo),
  cenario_ids: Array.isArray(r.cenario_ids) ? r.cenario_ids.filter((x): x is string => typeof x === 'string') : [],
  data_prevista: dataOuNula(r.data_prevista), data_realizada: dataOuNula(r.data_realizada), local_evento: textoOuNulo(r.local_evento),
  responsavel: texto(r.responsavel) || PADRAO_SIMULADO.responsavel, cargo_responsavel: texto(r.cargo_responsavel) || PADRAO_SIMULADO.cargo,
  equipes_avaliadas: textoOuNulo(r.equipes_avaliadas), objetivos: textoOuNulo(r.objetivos), cronologia: lerCronologia(r.cronologia),
  tempo_total_min: inteiroOuNulo(r.tempo_total_min), nota_tempo: textoOuNulo(r.nota_tempo), observacoes: textoOuNulo(r.observacoes), conclusao: textoOuNulo(r.conclusao),
  status: dentro(STATUS_SIMULADO, r.status, 'Planejado' as StatusSimulado), notas: textoOuNulo(r.notas),
});
export function normalizarPresenca(r: Record<string, unknown>): PresencaEmerg | null {
  const situacao = texto(r.situacao);
  if (!(SITUACOES_PRESENCA as string[]).includes(situacao)) return null;
  return { id: texto(r.id), reuniao_id: textoOuNulo(r.reuniao_id), simulado_id: textoOuNulo(r.simulado_id), brigadista_id: texto(r.brigadista_id), situacao: situacao as SituacaoPresenca };
}
export const normalizarAcao = (r: Record<string, unknown>): Acao => ({
  id: texto(r.id), simulado_id: texto(r.simulado_id), descricao: texto(r.descricao), responsavel: textoOuNulo(r.responsavel), prazo: dataOuNula(r.prazo),
  status: r.status === 'Concluída' ? 'Concluída' as StatusAcao : 'Aberta', concluida_em: dataOuNula(r.concluida_em), ordem: Number(r.ordem) || 0,
});
export const normalizarEquipamento = (r: Record<string, unknown>): Equipamento => ({
  id: texto(r.id), unidade: dentro(UNIDADES, r.unidade, 'Macaé'), categoria: dentro(CATEGORIAS_EQUIP, r.categoria, 'Extintor' as CategoriaEquip), local: texto(r.local),
  tipo: textoOuNulo(r.tipo), capacidade: textoOuNulo(r.capacidade), quantidade: Math.max(1, Number(r.quantidade) || 1), detalhe: textoOuNulo(r.detalhe),
  identificacao: textoOuNulo(r.identificacao), situacao: dentro(SITUACOES_EQUIP, r.situacao, 'A conferir' as SituacaoEquip),
  ultima_inspecao: dataOuNula(r.ultima_inspecao), validade_recarga: dataOuNula(r.validade_recarga), validade_teste: dataOuNula(r.validade_teste),
  fonte: textoOuNulo(r.fonte), observacoes: textoOuNulo(r.observacoes), ordem: Number(r.ordem) || 0, ativo: r.ativo !== false,
});
export const normalizarInspecao = (r: Record<string, unknown>): Inspecao => ({
  id: texto(r.id), unidade: dentro(UNIDADES, r.unidade, 'Macaé'), data: texto(r.data).slice(0, 10), responsavel: textoOuNulo(r.responsavel),
  status: r.status === 'Concluída' ? 'Concluída' as StatusInspecao : 'Em andamento', observacoes: textoOuNulo(r.observacoes),
});
export const normalizarItemInspecao = (r: Record<string, unknown>): ItemInspecao => ({
  id: texto(r.id), inspecao_id: texto(r.inspecao_id), equipamento_id: textoOuNulo(r.equipamento_id), descricao: texto(r.descricao),
  resultado: (['Conforme', 'Não conforme', 'Não se aplica'] as string[]).includes(texto(r.resultado)) ? (r.resultado as ResultadoInspecao) : null,
  observacao: textoOuNulo(r.observacao), ordem: Number(r.ordem) || 0,
});
export const normalizarMapa = (r: Record<string, unknown>): Mapa => ({
  id: texto(r.id), unidade: dentro(UNIDADES, r.unidade, 'Macaé'), nome: texto(r.nome), ordem: Number(r.ordem) || 0, imagem_url: texto(r.imagem_url),
  arquivo_nome: textoOuNulo(r.arquivo_nome), observacoes: textoOuNulo(r.observacoes),
});
export const normalizarMembroComite = (r: Record<string, unknown>): MembroComite => ({
  id: texto(r.id), nome: texto(r.nome), cargo: textoOuNulo(r.cargo), papel: textoOuNulo(r.papel), contato: textoOuNulo(r.contato),
  ordem: Number(r.ordem) || 0, ativo: r.ativo !== false, observacoes: textoOuNulo(r.observacoes),
});
export const normalizarContato = (r: Record<string, unknown>): Contato => ({
  id: texto(r.id), categoria: dentro(CATEGORIAS_CONTATO, r.categoria, 'Equipe interna' as CategoriaContato), unidade: dentro(UNIDADES_CONTATO, r.unidade, 'Todas' as UnidadeContato),
  nome: texto(r.nome), funcao: textoOuNulo(r.funcao), telefone: textoOuNulo(r.telefone), observacoes: textoOuNulo(r.observacoes), ordem: Number(r.ordem) || 0,
});
export const normalizarAnexo = (r: Record<string, unknown>): Anexo => ({
  id: texto(r.id), reuniao_id: textoOuNulo(r.reuniao_id), simulado_id: textoOuNulo(r.simulado_id), tipo: dentro(TIPOS_ANEXO, r.tipo, 'Documento' as TipoAnexo),
  nome: texto(r.nome), url: texto(r.url), tamanho_bytes: r.tamanho_bytes === null || r.tamanho_bytes === undefined ? null : Number(r.tamanho_bytes), criado_em: texto(r.created_at),
});

/** O banco devolve no máximo 1000 linhas por consulta: lê em páginas para não perder registros. */
export async function buscarTodas(db: Db, tabela: string, ordem: string, ordem2?: string): Promise<Record<string, unknown>[]> {
  const linhas: Record<string, unknown>[] = [];
  for (let de = 0; ; de += PAGINA_BANCO) {
    let q = db.from(tabela).select('*').order(ordem);
    if (ordem2) q = q.order(ordem2);
    const { data, error } = await q.range(de, de + PAGINA_BANCO - 1);
    if (error) throw error;
    linhas.push(...((data ?? []) as Record<string, unknown>[]));
    if (!data || data.length < PAGINA_BANCO) break;
  }
  return linhas;
}

export const lerBrigadistas = async (db: Db) => (await buscarTodas(db, 'emerg_brigadistas', 'unidade', 'ordem')).map(normalizarBrigadista);
export const lerCenarios = async (db: Db) => (await buscarTodas(db, 'emerg_cenarios', 'unidade', 'ordem')).map(normalizarCenario);
export const lerReunioes = async (db: Db) => (await buscarTodas(db, 'emerg_reunioes', 'id')).map(normalizarReuniao);
export const lerSimulados = async (db: Db) => (await buscarTodas(db, 'emerg_simulados', 'id')).map(normalizarSimulado);
export const lerPresencas = async (db: Db) => (await buscarTodas(db, 'emerg_presencas', 'id')).map(normalizarPresenca).filter((x): x is PresencaEmerg => !!x);
export const lerAnexos = async (db: Db) => (await buscarTodas(db, 'emerg_anexos', 'created_at')).map(normalizarAnexo);

/** Colaboradores do cadastro, só para escolher nomes: se falhar, a tela continua sem a lista. */
export interface Colaborador { id: string; name: string; sector: string | null }
export async function lerColaboradores(db: Db): Promise<Colaborador[]> {
  const { data, error } = await db.from('employees').select('id, name, sector').order('name');
  if (error) return [];
  return (data ?? []).map(r => ({ id: texto(r.id), name: texto(r.name), sector: textoOuNulo(r.sector) }));
}

/**
 * Carrega os dados da tela uma vez ao abrir e de novo a cada `carregar()`.
 * `ler` precisa ser uma função de módulo (estável), não declarada dentro do componente.
 */
export function useCarga<T>(ler: (db: Db) => Promise<T>, vazio: T) {
  const [dados, setDados] = useState<T>(vazio);
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [versao, setVersao] = useState(0);
  const carregar = useCallback(async () => {
    if (!supabase) { setErro('O banco de dados não está configurado neste ambiente.'); setCarregando(false); return; }
    try {
      setDados(await ler(supabase));
      setErro(null);
      setVersao(v => v + 1);
    } catch (e) {
      setErro(msgErro(e));
    } finally {
      setCarregando(false);
    }
  }, [ler]);
  useState(() => { void carregar(); return null; });
  return { dados, carregando, erro, versao, carregar };
}

/** Grava as marcações de presença de uma reunião ou de um simulado (cria, troca e apaga o que mudou). */
export async function salvarPresencasEvento(
  db: Db, evento: { tipo: 'reuniao' | 'simulado'; id: string }, brigadistaIds: Set<string>,
  antes: PresencaEmerg[], marcacoes: Record<string, SituacaoPresenca | ''>,
): Promise<void> {
  const anterior = new Map(antes.map(p => [p.brigadista_id, p] as const));
  const gravar: Array<Record<string, string>> = [];
  const apagar: string[] = [];
  const chaveEvento = evento.tipo === 'reuniao' ? 'reuniao_id' : 'simulado_id';
  for (const [brigadistaId, v] of Object.entries(marcacoes)) {
    if (!brigadistaIds.has(brigadistaId)) continue;
    const ant = anterior.get(brigadistaId);
    if (v === '') { if (ant) apagar.push(ant.id); continue; }
    if (!ant || ant.situacao !== v) gravar.push({ [chaveEvento]: evento.id, brigadista_id: brigadistaId, situacao: v });
  }
  if (gravar.length) {
    const { error } = await db.from('emerg_presencas').upsert(gravar, { onConflict: `${chaveEvento},brigadista_id` });
    if (error) throw error;
  }
  if (apagar.length) {
    const { error } = await db.from('emerg_presencas').delete().in('id', apagar);
    if (error) throw error;
  }
}
