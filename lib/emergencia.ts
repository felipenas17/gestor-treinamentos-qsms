// Gestão de Emergência (SMS): tipos, datas, cobertura de cenários, assiduidade da Brigada e os documentos para imprimir
// (ata de reunião, relatório de simulado, cronograma, checklist de inspeção, mapas e contatos).
// Tabelas: emerg_* (supabase/migrations/20261202_emergencia.sql). Não altera a Matriz de Treinamentos nem o Score;
// os eventos entram no Plano Geral Anual pela view plano_anual_auto (20261202_plano_anual_emergencia.sql).

import { dataBR, esc, slugArquivo, MESES_PT, diaDaSemana, nomeDiaSemana, diaSemanaCurto, diaMes, anoDe, mesDe } from '@/lib/dss';

export { dataBR, esc, slugArquivo, MESES_PT, diaDaSemana, nomeDiaSemana, diaSemanaCurto, diaMes, anoDe, mesDe };

// ─── unidades ───────────────────────────────────────────────────────────────

export type Unidade = 'Macaé' | 'Rio das Ostras';
export type UnidadeSimulado = Unidade | 'Macaé e Rio das Ostras';
export const UNIDADES: Unidade[] = ['Macaé', 'Rio das Ostras'];
export const UNIDADES_SIMULADO: UnidadeSimulado[] = ['Macaé', 'Rio das Ostras', 'Macaé e Rio das Ostras'];
export const SIGLA_UNIDADE: Record<UnidadeSimulado, string> = { 'Macaé': 'MC', 'Rio das Ostras': 'RDO', 'Macaé e Rio das Ostras': 'MC + RDO' };

/** Endereço que sai no papel timbrado de cada unidade (modelo de ata da Brigada). */
export const DADOS_UNIDADE: Record<Unidade, { cidade: string; endereco: string[] }> = {
  'Macaé': { cidade: 'Macaé', endereco: ['Rodovia do Petróleo – RJ 168 – 12500', 'Km 10 - Virgem Santa – Macaé', 'RJ - Brasil – CEP: 27948-010'] },
  'Rio das Ostras': { cidade: 'Rio das Ostras', endereco: ['Rua do Sondador – S/N – Lote 4A – Quadra H', 'Mar do Norte – Zona ZEN – Rio das Ostras', 'RJ - Brasil – CEP: 28899-010'] },
};
export const RAZAO_SOCIAL = ['Tiger Rentank do Brasil Equipamentos', 'Industriais Ltda.'];
export const TELEFONE_EMPRESA = 'Tel.: +55 (22) 2771 2271';
export const SITE_EMPRESA = 'www.tiger-rentank.com.br';

/** Quem comanda os simulados e assina o relatório, e a unidade que vem preenchida. */
export const PADRAO_SIMULADO = { responsavel: 'José Hugo Corrêa', cargo: 'Técnico de Segurança do Trabalho' } as const;

/** Regra do PECIP: cada cenário precisa ser treinado em, no máximo, 3 anos. */
export const ANOS_COBERTURA = 3;
/** a cobertura de um cenário avisa quando faltam até 90 dias para vencer */
export const ALERTA_COBERTURA_DIAS = 90;
/** recarga, teste e inspeção avisam quando faltam até 60 dias */
export const ALERTA_VALIDADE_DIAS = 60;
/** linhas de assinatura do modelo de ata (no mínimo) */
export const LINHAS_ASSINATURA_ATA = 10;

// ─── tipos ──────────────────────────────────────────────────────────────────

export type SituacaoPresenca = 'Presente' | 'Ausente' | 'Férias' | 'Justificado';
export const SITUACOES_PRESENCA: SituacaoPresenca[] = ['Presente', 'Ausente', 'Férias', 'Justificado'];

export type StatusReuniao = 'Planejada' | 'Realizada' | 'Cancelada';
export const STATUS_REUNIAO: StatusReuniao[] = ['Planejada', 'Realizada', 'Cancelada'];
export type StatusSimulado = 'Planejado' | 'Realizado' | 'Cancelado';
export const STATUS_SIMULADO: StatusSimulado[] = ['Planejado', 'Realizado', 'Cancelado'];

export const TEMAS_SIMULADO = ['NR 33', 'NR 35', 'Manipulação de Químicos', 'Incêndio / Explosão'] as const;

export interface Brigadista {
  id: string; unidade: Unidade; employee_id: string | null; nome: string; funcao: string; setor: string | null;
  ativo: boolean; ordem: number; observacoes: string | null;
}
export interface Cenario { id: string; unidade: Unidade; nome: string; ordem: number; ativo: boolean }

export interface Reuniao {
  id: string; unidade: Unidade; ordem_plano: number | null; numero_ata: number | null;
  data_prevista: string | null; data_realizada: string | null; hora_inicio: string | null; hora_fim: string | null;
  local: string | null; pauta: string | null; relato: string | null; status: StatusReuniao; observacoes: string | null;
}
export interface ItemCronologia { hora: string; texto: string }
export interface Simulado {
  id: string; unidade: UnidadeSimulado; tema: string; titulo: string | null; cenario_ids: string[];
  data_prevista: string | null; data_realizada: string | null; local_evento: string | null;
  responsavel: string; cargo_responsavel: string; equipes_avaliadas: string | null; objetivos: string | null;
  cronologia: ItemCronologia[]; tempo_total_min: number | null; nota_tempo: string | null;
  observacoes: string | null; conclusao: string | null; status: StatusSimulado; notas: string | null;
}
export interface PresencaEmerg { id: string; reuniao_id: string | null; simulado_id: string | null; brigadista_id: string; situacao: SituacaoPresenca }
export type StatusAcao = 'Aberta' | 'Concluída';
export interface Acao {
  id: string; simulado_id: string; descricao: string; responsavel: string | null; prazo: string | null;
  status: StatusAcao; concluida_em: string | null; ordem: number;
}

export const CATEGORIAS_EQUIP = [
  'Extintor', 'Hidrante', 'Ponto de mangueira', 'Canhão monitor (LGE)', 'Kit ambiental', 'Casa de bombas (CMI)', 'Alarme / sirene', 'Contenção',
] as const;
export type CategoriaEquip = typeof CATEGORIAS_EQUIP[number];
export type SituacaoEquip = 'A conferir' | 'Conforme' | 'Não conforme' | 'Em manutenção';
export const SITUACOES_EQUIP: SituacaoEquip[] = ['A conferir', 'Conforme', 'Não conforme', 'Em manutenção'];
export const AGENTES_EXTINTOR = ['CO₂', 'PQS', 'Água pressurizada', 'Pó ABC', 'Espuma'];

export interface Equipamento {
  id: string; unidade: Unidade; categoria: CategoriaEquip; local: string; tipo: string | null; capacidade: string | null;
  quantidade: number; detalhe: string | null; identificacao: string | null; situacao: SituacaoEquip;
  ultima_inspecao: string | null; validade_recarga: string | null; validade_teste: string | null;
  fonte: string | null; observacoes: string | null; ordem: number; ativo: boolean;
}

export type StatusInspecao = 'Em andamento' | 'Concluída';
export type ResultadoInspecao = 'Conforme' | 'Não conforme' | 'Não se aplica';
export const RESULTADOS_INSPECAO: ResultadoInspecao[] = ['Conforme', 'Não conforme', 'Não se aplica'];
export interface Inspecao { id: string; unidade: Unidade; data: string; responsavel: string | null; status: StatusInspecao; observacoes: string | null }
export interface ItemInspecao {
  id: string; inspecao_id: string; equipamento_id: string | null; descricao: string; resultado: ResultadoInspecao | null; observacao: string | null; ordem: number;
}

export interface Mapa { id: string; unidade: Unidade; nome: string; ordem: number; imagem_url: string; arquivo_nome: string | null; observacoes: string | null }
export interface MembroComite { id: string; nome: string; cargo: string | null; papel: string | null; contato: string | null; ordem: number; ativo: boolean; observacoes: string | null }

export const CATEGORIAS_CONTATO = ['Equipe interna', 'Órgão externo', 'Hospital', 'Apoio e resgate'] as const;
export type CategoriaContato = typeof CATEGORIAS_CONTATO[number];
export type UnidadeContato = Unidade | 'Todas';
export const UNIDADES_CONTATO: UnidadeContato[] = ['Macaé', 'Rio das Ostras', 'Todas'];
export interface Contato {
  id: string; categoria: CategoriaContato; unidade: UnidadeContato; nome: string; funcao: string | null; telefone: string | null; observacoes: string | null; ordem: number;
}

export const TIPOS_ANEXO = ['Ata assinada', 'Relatório', 'Foto', 'Documento'] as const;
export type TipoAnexo = typeof TIPOS_ANEXO[number];
export interface Anexo {
  id: string; reuniao_id: string | null; simulado_id: string | null; tipo: TipoAnexo; nome: string; url: string; tamanho_bytes: number | null; criado_em: string;
}

export const BUCKET_EMERGENCIA = 'emergencia-docs';
export const LIMITE_ARQUIVO_EMERGENCIA = 50 * 1024 * 1024;
export const TIPOS_ARQUIVO_EMERGENCIA: Record<string, string> = {
  pdf: 'application/pdf',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  ppt: 'application/vnd.ms-powerpoint',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  xls: 'application/vnd.ms-excel',
  jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
};
export const EXTENSOES_IMAGEM = ['jpg', 'jpeg', 'png', 'webp'];

export function extensaoArquivo(nome: string): string {
  const i = nome.lastIndexOf('.');
  return i < 0 ? '' : nome.slice(i + 1).toLowerCase();
}
export const ehImagem = (nome: string) => EXTENSOES_IMAGEM.includes(extensaoArquivo(nome));

/** Mensagem de erro se o arquivo não puder ser enviado; null se estiver tudo certo. */
export function validarArquivo(arquivo: { name: string; size: number }, apenasImagem = false): string | null {
  const ext = extensaoArquivo(arquivo.name);
  if (!TIPOS_ARQUIVO_EMERGENCIA[ext]) return `Tipo de arquivo não aceito (.${ext || '?'}). Use PDF, PowerPoint, Word, Excel ou imagem (JPG, PNG, WebP).`;
  if (apenasImagem && !EXTENSOES_IMAGEM.includes(ext)) return 'Envie uma imagem (JPG, PNG ou WebP).';
  if (arquivo.size > LIMITE_ARQUIVO_EMERGENCIA) return `O arquivo passa de 50 MB (${(arquivo.size / 1048576).toFixed(1).replace('.', ',')} MB).`;
  if (arquivo.size === 0) return 'O arquivo está vazio.';
  return null;
}
export function tamanhoLegivel(bytes: number | null): string {
  if (bytes === null || bytes === undefined) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1048576) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / 1048576).toFixed(1).replace('.', ',')} MB`;
}

// ─── datas e números ────────────────────────────────────────────────────────

export const DIAS_PT_EXT = ['domingo', 'segunda-feira', 'terça-feira', 'quarta-feira', 'quinta-feira', 'sexta-feira', 'sábado'];

/** "yyyy-mm-dd" ± n dias (calendário, sem fuso) */
export function somarDias(iso: string, dias: number): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const dt = new Date(Date.UTC(y, (m || 1) - 1, d || 1, 12));
  dt.setUTCDate(dt.getUTCDate() + dias);
  return dt.toISOString().slice(0, 10);
}
/** "yyyy-mm-dd" + n anos; 29/02 cai em 28/02 nos anos sem bissexto */
export function somarAnos(iso: string, anos: number): string {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const alvo = y + anos;
  const ultimo = new Date(Date.UTC(alvo, m, 0)).getUTCDate();
  return `${String(alvo).padStart(4, '0')}-${String(m).padStart(2, '0')}-${String(Math.min(d, ultimo)).padStart(2, '0')}`;
}
/** dias de `de` até `ate` (negativo = já passou) */
export function diasEntre(de: string, ate: string): number {
  const f = (s: string) => { const [y, m, d] = s.slice(0, 10).split('-').map(Number); return Date.UTC(y, (m || 1) - 1, d || 1); };
  return Math.round((f(ate) - f(de)) / 86400000);
}

/** "15:00:00" → "15:00"; vazio → "" */
export const horaCurta = (v: string | null | undefined) => (v ? v.slice(0, 5) : '');
export const horaValida = (v: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(v);
export function minutosDoDia(hora: string): number | null {
  const m = /^(\d{1,2}):(\d{2})/.exec(hora.trim());
  if (!m) return null;
  const h = Number(m[1]), min = Number(m[2]);
  return h > 23 || min > 59 ? null : h * 60 + min;
}

const UNIDADES_ORD = ['', 'primeiro', 'segundo', 'terceiro', 'quarto', 'quinto', 'sexto', 'sétimo', 'oitavo', 'nono'];
const DEZENAS_ORD = ['', 'décimo', 'vigésimo', 'trigésimo', 'quadragésimo', 'quinquagésimo', 'sexagésimo', 'septuagésimo', 'octogésimo', 'nonagésimo'];

/** 8 → "oitavo" (m) / "oitava" (f) · 21 → "vigésimo primeiro" · de 1 a 99 */
export function ordinalExtenso(n: number, genero: 'm' | 'f' = 'm'): string {
  const v = Math.trunc(n);
  if (!Number.isFinite(v) || v < 1 || v > 99) return String(n);
  const partes = [DEZENAS_ORD[Math.floor(v / 10)], UNIDADES_ORD[v % 10]].filter(Boolean);
  const texto = partes.join(' ');
  return genero === 'f' ? texto.replace(/o\b/g, 'a') : texto;
}

export const minusculaInicial = (s: string) => (s ? s.charAt(0).toLowerCase() + s.slice(1) : s);

/** 14 → "14 minutos" · 1 → "1 minuto" */
export const formatarMinutos = (n: number) => `${n} ${n === 1 ? 'minuto' : 'minutos'}`;

/** Tempo total do simulado: o informado; sem ele, da primeira à última hora da cronologia. */
export function tempoTotalSimulado(cronologia: ItemCronologia[], informado: number | null): number | null {
  if (informado !== null && informado !== undefined) return informado;
  const horas = cronologia.map(c => minutosDoDia(c.hora)).filter((x): x is number => x !== null);
  if (horas.length < 2) return null;
  return Math.max(...horas) - Math.min(...horas);
}

// ─── textos em blocos (observações, ações) ──────────────────────────────────

export interface BlocoTexto { titulo: string | null; itens: string[] }

/** "## Título" abre um bloco; "- item" (ou uma linha comum) é um ponto dentro dele. */
export function blocosObservacao(texto: string | null | undefined): BlocoTexto[] {
  const blocos: BlocoTexto[] = [];
  let atual: BlocoTexto | null = null;
  for (const bruta of (texto ?? '').split('\n')) {
    const l = bruta.trim();
    if (!l) continue;
    if (l.startsWith('##')) { atual = { titulo: l.replace(/^#+\s*/, ''), itens: [] }; blocos.push(atual); continue; }
    if (!atual) { atual = { titulo: null, itens: [] }; blocos.push(atual); }
    atual.itens.push(l.replace(/^[-–•]\s*/, ''));
  }
  return blocos;
}

/** Primeira linha = a ação; as linhas seguintes viram a lista de itens. */
export function partesAcao(descricao: string): { titulo: string; itens: string[] } {
  const linhas = descricao.split('\n').map(l => l.trim()).filter(Boolean);
  return { titulo: linhas[0] ?? '', itens: linhas.slice(1).map(l => l.replace(/^[-–•]\s*/, '')) };
}
export const linhasDe = (t: string | null | undefined) => (t ?? '').split('\n').map(l => l.trim()).filter(Boolean);

// ─── cronograma ─────────────────────────────────────────────────────────────

export type StatusEvento = 'Planejado' | 'Realizado' | 'Cancelado';
export interface EventoCronograma {
  chave: string; tipo: 'reuniao' | 'simulado'; id: string; unidade: UnidadeSimulado; data: string; dataPrevista: string | null;
  titulo: string; detalhe: string; status: StatusEvento; atrasado: boolean;
}
const STATUS_REUNIAO_PARA_EVENTO: Record<StatusReuniao, StatusEvento> = { Planejada: 'Planejado', Realizada: 'Realizado', Cancelada: 'Cancelado' };

export const dataDaReuniao = (r: Pick<Reuniao, 'data_prevista' | 'data_realizada'>) => (r.data_realizada ?? r.data_prevista) as string;
export const dataDoSimulado = (s: Pick<Simulado, 'data_prevista' | 'data_realizada'>) => (s.data_realizada ?? s.data_prevista) as string;

/** Reuniões e simulados do ano, numa lista só, por data. Realizado vale a data em que aconteceu; o resto, a data prevista. */
export function eventosDoAno(reunioes: Reuniao[], simulados: Simulado[], ano: number, hoje: string): EventoCronograma[] {
  const eventos: EventoCronograma[] = [];
  for (const r of reunioes) {
    const data = dataDaReuniao(r);
    if (!data || anoDe(data) !== ano) continue;
    const status = STATUS_REUNIAO_PARA_EVENTO[r.status];
    eventos.push({
      chave: `r-${r.id}`, tipo: 'reuniao', id: r.id, unidade: r.unidade, data, dataPrevista: r.data_prevista,
      titulo: 'Reunião da Brigada', detalhe: r.numero_ata ? `ata nº ${r.numero_ata}` : r.ordem_plano ? `${r.ordem_plano}ª do plano` : '',
      status, atrasado: status === 'Planejado' && data < hoje,
    });
  }
  for (const s of simulados) {
    const data = dataDoSimulado(s);
    if (!data || anoDe(data) !== ano) continue;
    eventos.push({
      chave: `s-${s.id}`, tipo: 'simulado', id: s.id, unidade: s.unidade, data, dataPrevista: s.data_prevista,
      titulo: `Simulado — ${s.tema}`, detalhe: s.titulo ?? '', status: s.status, atrasado: s.status === 'Planejado' && data < hoje,
    });
  }
  return eventos.sort((a, b) => a.data.localeCompare(b.data) || a.unidade.localeCompare(b.unidade) || a.tipo.localeCompare(b.tipo));
}

/** Anos que têm algum evento; o ano de hoje sempre entra. */
export function anosComEventos(reunioes: Reuniao[], simulados: Simulado[], hoje: string): number[] {
  const anos = new Set<number>([Number(hoje.slice(0, 4))]);
  for (const r of reunioes) { const d = dataDaReuniao(r); if (d) anos.add(anoDe(d)); }
  for (const s of simulados) { const d = dataDoSimulado(s); if (d) anos.add(anoDe(d)); }
  return [...anos].sort((a, b) => a - b);
}

export interface ResumoCronograma { reunioesFeitas: number; reunioesAFazer: number; simuladosFeitos: number; simuladosAFazer: number; atrasados: number; proximo: EventoCronograma | null }
export function resumirCronograma(eventos: EventoCronograma[], hoje: string): ResumoCronograma {
  const ativos = eventos.filter(e => e.status !== 'Cancelado');
  const proximo = ativos.filter(e => e.status === 'Planejado' && e.data >= hoje).sort((a, b) => a.data.localeCompare(b.data))[0] ?? null;
  return {
    reunioesFeitas: ativos.filter(e => e.tipo === 'reuniao' && e.status === 'Realizado').length,
    reunioesAFazer: ativos.filter(e => e.tipo === 'reuniao' && e.status === 'Planejado').length,
    simuladosFeitos: ativos.filter(e => e.tipo === 'simulado' && e.status === 'Realizado').length,
    simuladosAFazer: ativos.filter(e => e.tipo === 'simulado' && e.status === 'Planejado').length,
    atrasados: ativos.filter(e => e.atrasado).length,
    proximo,
  };
}

// ─── plano do ano seguinte (mesmo padrão do cronograma 2026) ───────────────

/** 2ª quarta-feira do mês, no formato yyyy-mm-dd */
export function segundaQuartaDoMes(ano: number, mes: number): string {
  const primeiro = `${ano}-${String(mes).padStart(2, '0')}-01`;
  const dow = diaDaSemana(primeiro);
  return somarDias(primeiro, ((3 - dow + 7) % 7) + 7);
}

export interface ReuniaoPlanejada { unidade: Unidade; ordem_plano: number; data_prevista: string; local: string }
/** 12 reuniões por unidade: Macaé na 2ª quarta-feira do mês e Rio das Ostras no dia seguinte. */
export function planoDeReunioes(ano: number): ReuniaoPlanejada[] {
  const plano: ReuniaoPlanejada[] = [];
  for (let mes = 1; mes <= 12; mes++) {
    const quarta = segundaQuartaDoMes(ano, mes);
    plano.push({ unidade: 'Macaé', ordem_plano: mes, data_prevista: quarta, local: 'Site de Macaé' });
    plano.push({ unidade: 'Rio das Ostras', ordem_plano: mes, data_prevista: somarDias(quarta, 1), local: 'Site de Rio das Ostras' });
  }
  return plano;
}
/** Simulados do ano seguinte: as datas previstas do ano anterior, 52 semanas depois (cai no mesmo dia da semana). */
export function planoDeSimulados(anteriores: Simulado[], ano: number): Array<{ unidade: UnidadeSimulado; tema: string; data_prevista: string }> {
  return anteriores
    .filter(s => s.status !== 'Cancelado' && s.data_prevista && anoDe(s.data_prevista) === ano - 1)
    .map(s => ({ unidade: s.unidade, tema: s.tema, data_prevista: somarDias(s.data_prevista as string, 364) }))
    .filter(s => anoDe(s.data_prevista) === ano);
}

// ─── cobertura de cenários (PECIP: treinar cada cenário em até 3 anos) ──────

export type SituacaoCobertura = 'Em dia' | 'Vence em breve' | 'Vencido' | 'Sem registro';
export interface CoberturaCenario {
  cenario: Cenario; ultimo: string | null; vence: string | null; situacao: SituacaoCobertura; proximo: string | null; simulados: number;
}

export function calcularCobertura(cenarios: Cenario[], simulados: Simulado[], hoje: string): CoberturaCenario[] {
  return cenarios.filter(c => c.ativo).map(cenario => {
    const doCenario = simulados.filter(s => s.cenario_ids.includes(cenario.id));
    const feitos = doCenario.filter(s => s.status === 'Realizado' && s.data_realizada).map(s => s.data_realizada as string).sort();
    const ultimo = feitos.length ? feitos[feitos.length - 1] : null;
    const proximos = doCenario.filter(s => s.status === 'Planejado' && s.data_prevista && s.data_prevista >= hoje).map(s => s.data_prevista as string).sort();
    let vence: string | null = null;
    let situacao: SituacaoCobertura = 'Sem registro';
    if (ultimo) {
      vence = somarAnos(ultimo, ANOS_COBERTURA);
      const dias = diasEntre(hoje, vence);
      situacao = dias < 0 ? 'Vencido' : dias <= ALERTA_COBERTURA_DIAS ? 'Vence em breve' : 'Em dia';
    }
    return { cenario, ultimo, vence, situacao, proximo: proximos[0] ?? null, simulados: feitos.length };
  }).sort((a, b) => a.cenario.unidade.localeCompare(b.cenario.unidade) || a.cenario.ordem - b.cenario.ordem);
}

// ─── equipamentos ───────────────────────────────────────────────────────────

export type EstadoValidade = 'vencida' | 'vence-logo' | 'em-dia' | 'sem-data';
export function estadoValidade(iso: string | null, hoje: string): EstadoValidade {
  if (!iso) return 'sem-data';
  const d = diasEntre(hoje, iso);
  return d < 0 ? 'vencida' : d <= ALERTA_VALIDADE_DIAS ? 'vence-logo' : 'em-dia';
}

/** Rótulo curto de uma linha de equipamento: "Extintor CO₂ 6 kg × 3 — Administração". */
export function descricaoEquipamento(e: Pick<Equipamento, 'categoria' | 'tipo' | 'capacidade' | 'quantidade' | 'local' | 'identificacao'>): string {
  const base = [e.categoria, e.tipo, e.capacidade].filter(Boolean).join(' ');
  const qtd = e.quantidade > 1 ? ` × ${e.quantidade}` : '';
  const id = e.identificacao ? ` (${e.identificacao})` : '';
  return `${base}${qtd}${id} — ${e.local}`;
}

export interface ResumoEquipamentos {
  porCategoria: Array<{ categoria: CategoriaEquip; linhas: number; unidades: number }>;
  extintores: number; aConferir: number; naoConformes: number; emManutencao: number; vencidos: number; vencemLogo: number;
}
export function resumirEquipamentos(equips: Equipamento[], hoje: string): ResumoEquipamentos {
  const ativos = equips.filter(e => e.ativo);
  const porCategoria = CATEGORIAS_EQUIP.map(categoria => {
    const doTipo = ativos.filter(e => e.categoria === categoria);
    return { categoria, linhas: doTipo.length, unidades: doTipo.reduce((n, e) => n + e.quantidade, 0) };
  }).filter(c => c.linhas > 0);
  const validades = (e: Equipamento) => [estadoValidade(e.validade_recarga, hoje), estadoValidade(e.validade_teste, hoje)];
  return {
    porCategoria,
    extintores: ativos.filter(e => e.categoria === 'Extintor').reduce((n, e) => n + e.quantidade, 0),
    aConferir: ativos.filter(e => e.situacao === 'A conferir').length,
    naoConformes: ativos.filter(e => e.situacao === 'Não conforme').length,
    emManutencao: ativos.filter(e => e.situacao === 'Em manutenção').length,
    vencidos: ativos.filter(e => validades(e).includes('vencida')).length,
    vencemLogo: ativos.filter(e => !validades(e).includes('vencida') && validades(e).includes('vence-logo')).length,
  };
}

// ─── brigadistas: presença em reuniões e simulados ──────────────────────────

export interface AssiduidadeBrigada {
  presentes: number; ausentes: number; ferias: number; justificados: number; base: number; percentual: number | null;
}
/** Férias e Justificado não entram na porcentagem (não é falta); evento sem registro para o brigadista também não conta. */
export function calcularAssiduidadeBrigada(brigadistaId: string, eventosRealizados: string[], situacaoPor: Map<string, SituacaoPresenca>): AssiduidadeBrigada {
  let presentes = 0, ausentes = 0, ferias = 0, justificados = 0;
  for (const ev of eventosRealizados) {
    const s = situacaoPor.get(`${ev}|${brigadistaId}`);
    if (s === 'Presente') presentes++;
    else if (s === 'Ausente') ausentes++;
    else if (s === 'Férias') ferias++;
    else if (s === 'Justificado') justificados++;
  }
  const base = presentes + ausentes;
  return { presentes, ausentes, ferias, justificados, base, percentual: base === 0 ? null : Math.round((presentes / base) * 100) };
}
export function mapaPresencas(presencas: PresencaEmerg[]): Map<string, SituacaoPresenca> {
  const m = new Map<string, SituacaoPresenca>();
  for (const p of presencas) {
    const ev = p.reuniao_id ?? p.simulado_id;
    if (ev) m.set(`${ev}|${p.brigadista_id}`, p.situacao);
  }
  return m;
}

// ─── ata da reunião da Brigada ──────────────────────────────────────────────

export interface EntradaAta {
  unidade: Unidade; numero: number | null; data: string; hora_inicio: string | null; hora_fim: string | null;
  local: string | null; pauta: string | null; relato: string | null; nomes: string[];
}

export const tituloAta = (numero: number | null) => (numero ? `${numero}ª Reunião da Brigada de Emergência` : 'Reunião da Brigada de Emergência');

function juntarPauta(itens: string[]): string {
  const limpos = itens.map(i => i.replace(/[.;\s]+$/, '').trim()).filter(Boolean);
  if (limpos.length === 0) return '';
  const lista = limpos.length === 1 ? limpos[0] : `${limpos.slice(0, -1).join('; ')} e ${limpos[limpos.length - 1]}`;
  return ` Nesta reunião foram tratados os seguintes assuntos: ${lista}.`;
}

/** Texto da ata no modelo da Brigada. Com texto próprio (relato), ele substitui o parágrafo inteiro. */
export function textoAta(e: Pick<EntradaAta, 'unidade' | 'numero' | 'data' | 'hora_inicio' | 'hora_fim' | 'local' | 'pauta' | 'relato'>): string {
  const relato = (e.relato ?? '').trim();
  if (relato) return relato;
  const [ano, mes, dia] = e.data.slice(0, 10).split('-').map(Number);
  const hi = horaCurta(e.hora_inicio), hf = horaCurta(e.hora_fim);
  const local = e.local?.trim() ? minusculaInicial(e.local.trim()) : `site de ${DADOS_UNIDADE[e.unidade].cidade}`;
  const reuniao = e.numero ? `a ${ordinalExtenso(e.numero, 'f')} reunião` : 'a reunião';
  const abertura = `Ao ${ordinalExtenso(dia, 'm')} dia do mês de ${MESES_PT[mes - 1].toLowerCase()} de ${ano}${hi ? `, às ${hi} horas` : ''}, no ${local}, realizou-se ${reuniao} da brigada de emergência com a presença da equipe de brigadistas da unidade, conforme presença abaixo.`;
  const fim = hf ? ` A reunião se deu por encerrada às ${hf} horas.` : '';
  return `${abertura}${juntarPauta(linhasDe(e.pauta))}${fim}`;
}

export const dataPorExtensoAta = (cidade: string, iso: string) => {
  const [ano, mes, dia] = iso.slice(0, 10).split('-').map(Number);
  return `${cidade}, ${String(dia).padStart(2, '0')} de ${MESES_PT[mes - 1].toLowerCase()} de ${ano}.`;
};

// ─── impressão (janela própria + window.print) ──────────────────────────────

const CSS_BASE = `
  @page { size: A4; margin: 10mm 14mm 18mm; }
  * { box-sizing: border-box; }
  body { font-family: Arial, Helvetica, sans-serif; color: #111; background: #fff; margin: 0; font-size: 12px; line-height: 1.45; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
  .doc + .doc { page-break-before: always; }
  table.pg { width: 100%; border-collapse: collapse; }
  table.pg > tbody > tr > td, table.pg > tfoot > tr > td { padding: 0; vertical-align: top; }
  .reserva-rodape { height: 9mm; } /* a tfoot se repete em cada folha e reserva o espaço do rodapé fixo, para o texto não encostar nele */
  .topo { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; padding-bottom: 8px; border-bottom: 2px solid #d9a400; }
  .topo img.logo { height: 60px; }
  .topo .empresa { text-align: left; font-size: 9.5px; line-height: 1.35; min-width: 210px; }
  .topo .empresa b { font-size: 10px; }
  .topo .empresa p { margin: 0 0 5px; }
  h1.titulo { font-size: 14px; text-align: center; text-decoration: underline; margin: 26px 0 18px; }
  .texto { text-align: justify; margin: 0 0 6px; font-size: 13px; }
  .data-ata { text-align: right; margin: 0 0 18px; font-size: 13px; }
  .assina { display: flex; gap: 8px; align-items: flex-end; margin: 0 0 22px; font-size: 13px; }
  .assina .campo { flex: 1; border-bottom: 1px solid #111; min-height: 17px; padding: 0 3px; }
  .rodape { position: fixed; left: 0; right: 0; bottom: 0; padding-top: 5px; border-top: 2px solid #e8d9a0; font-size: 10px; font-weight: bold; font-style: italic; }
  .selo-brigada { float: right; width: 64px; height: 64px; margin: -6px 0 6px 12px; }
`;

const SCRIPT_IMPRIMIR = `<script>window.addEventListener('load', function () { setTimeout(function () { window.print(); }, 500); });<\/script>`;

/** Texto com quebras de linha para HTML (já escapado) */
const par = (t: string) => esc(t).replace(/\n/g, '<br>');

function cabecalhoTiger(origem: string, unidade: Unidade | null): string {
  const u = unidade ? DADOS_UNIDADE[unidade] : null;
  return `<div class="topo">
  <img class="logo" src="${esc(origem)}/images/tiger-rentank-logo.png" alt="Tiger Rentank" />
  <div class="empresa">
    <p><b>${RAZAO_SOCIAL.map(esc).join('<br>')}</b></p>
    ${u ? `<p>${u.endereco.map(esc).join('<br>')}</p>` : ''}
    <p>${esc(TELEFONE_EMPRESA)}<br>${esc(SITE_EMPRESA)}</p>
  </div>
</div>`;
}

const RODAPE_TIGER = `<div class="rodape">Make it happen.</div>`;

function paginaHtml(titulo: string, css: string, corpo: string): string {
  return `<!doctype html><html lang="pt-BR"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<style>${CSS_BASE}${css}</style></head><body>
<table class="pg"><tbody><tr><td>${corpo}</td></tr></tbody><tfoot><tr><td><div class="reserva-rodape"></div></td></tr></tfoot></table>
${RODAPE_TIGER}
${SCRIPT_IMPRIMIR}
</body></html>`;
}

/** Uma ata por reunião (A4), no modelo da Brigada: papel timbrado, título, texto, data e linhas de nome/assinatura. */
export function montarAtasHtml(atas: EntradaAta[], origem: string): string {
  const paginas = atas.map(a => {
    const linhas = [...a.nomes];
    while (linhas.length < LINHAS_ASSINATURA_ATA) linhas.push('');
    const cidade = DADOS_UNIDADE[a.unidade].cidade;
    return `<section class="doc">
${cabecalhoTiger(origem, a.unidade)}
<img class="selo-brigada" src="${esc(origem)}/images/brigada-emergencia.png" alt="Brigada de Emergência" />
<h1 class="titulo">${esc(tituloAta(a.numero))}</h1>
<p class="texto">${par(textoAta(a))}</p>
<p class="data-ata">${esc(dataPorExtensoAta(cidade, a.data))}</p>
${linhas.map(n => `<div class="assina"><span>Nome:</span><span class="campo">${esc(n)}</span><span>Ass:</span><span class="campo"></span></div>`).join('')}
</section>`;
  });
  const titulo = atas.length === 1 ? `${tituloAta(atas[0].numero)} — ${dataBR(atas[0].data)}` : `Atas da Brigada de Emergência — ${atas.length} reuniões`;
  return paginaHtml(titulo, '', paginas.join(''));
}

export interface EntradaRelatorioSimulado {
  simulado: Simulado; acoes: Acao[]; fotos: Array<{ url: string; nome: string }>; origem: string;
}

const CSS_RELATORIO = `
  h1.rel { font-size: 18px; margin: 14px 0 2px; color: #111; }
  .sub { color: #555; font-size: 11px; margin: 0 0 10px; }
  table.info { width: 100%; border-collapse: collapse; margin: 6px 0 4px; }
  table.info td { border: 1px solid #bbb; padding: 4px 8px; font-size: 11.5px; vertical-align: top; }
  table.info td.k { width: 22%; background: #f3f0e4; font-weight: bold; font-size: 10px; text-transform: uppercase; letter-spacing: .03em; }
  h2.sec { font-size: 13px; margin: 16px 0 6px; padding-left: 8px; border-left: 4px solid #d9a400; page-break-after: avoid; }
  ul.lista { margin: 0; padding-left: 20px; }
  ul.lista li { margin: 2px 0; }
  table.cron { width: 100%; border-collapse: collapse; }
  table.cron td { padding: 2px 6px; border-bottom: 1px dotted #ccc; font-size: 11.5px; vertical-align: top; }
  table.cron td.h { width: 54px; font-weight: bold; white-space: nowrap; }
  .tempo { margin: 8px 0 2px; font-size: 12px; }
  .nota { margin: 2px 0 0; font-size: 11px; color: #444; }
  .bloco { margin: 0 0 8px; page-break-inside: avoid; }
  .bloco h3 { font-size: 11.5px; margin: 6px 0 2px; }
  .fotos { display: flex; flex-wrap: wrap; gap: 6px; }
  .fotos img { max-width: 48%; max-height: 62mm; object-fit: contain; border: 1px solid #ddd; }
  ol.acoes { margin: 0; padding-left: 20px; }
  ol.acoes li { margin: 0 0 6px; }
  ol.acoes ul { margin: 2px 0 0; padding-left: 16px; }
  .meta { font-size: 10.5px; color: #555; }
  .assin-resp { margin-top: 34px; text-align: center; font-size: 11.5px; }
  .assin-resp .traco { width: 70mm; border-top: 1px solid #111; margin: 0 auto 3px; }
`;

/** Relatório do simulado (A4), nas seções do modelo da Brigada: Objetivo, Exercício, Registro, Observação, Ações e Conclusão. */
export function montarRelatorioSimuladoHtml(e: EntradaRelatorioSimulado): string {
  const s = e.simulado;
  const data = s.data_realizada ?? s.data_prevista;
  const total = tempoTotalSimulado(s.cronologia, s.tempo_total_min);
  const objetivos = linhasDe(s.objetivos);
  const blocos = blocosObservacao(s.observacoes);
  const conclusao = linhasDe(s.conclusao);
  const acoes = [...e.acoes].sort((a, b) => a.ordem - b.ordem);
  const unidadeCab = s.unidade === 'Macaé e Rio das Ostras' ? null : s.unidade;
  const corpo = `<section class="doc">
${cabecalhoTiger(e.origem, unidadeCab)}
<h1 class="rel">Relatório de Simulado de Emergência</h1>
<p class="sub">${esc(s.status === 'Realizado' ? 'Simulado realizado' : 'Simulado ' + s.status.toLowerCase())} em ${esc(dataBR(data))}</p>
<table class="info">
  <tr><td class="k">Tema de estudo</td><td>${esc(s.tema)}</td><td class="k">Unidade</td><td>${esc(s.unidade)}</td></tr>
  <tr><td class="k">Evento simulado</td><td colspan="3">${esc(s.titulo ?? '—')}</td></tr>
  <tr><td class="k">Local</td><td>${esc(s.local_evento ?? '—')}</td><td class="k">Equipes avaliadas</td><td>${esc(s.equipes_avaliadas ?? '—')}</td></tr>
  <tr><td class="k">Responsável</td><td colspan="3">${esc(s.responsavel)} — ${esc(s.cargo_responsavel)}</td></tr>
</table>
${objetivos.length ? `<h2 class="sec">Objetivo</h2><ul class="lista">${objetivos.map(o => `<li>${esc(o)}</li>`).join('')}</ul>` : ''}
${s.cronologia.length ? `<h2 class="sec">Exercício</h2>
<table class="cron">${s.cronologia.map(c => `<tr><td class="h">${esc(c.hora)}</td><td>${esc(c.texto)}</td></tr>`).join('')}</table>
${total !== null ? `<p class="tempo"><b>Tempo total gasto no treinamento:</b> ${esc(formatarMinutos(total))}.</p>` : ''}
${s.nota_tempo ? `<p class="nota">${par(s.nota_tempo)}</p>` : ''}` : ''}
${e.fotos.length ? `<h2 class="sec">Registro do Simulado</h2><div class="fotos">${e.fotos.map(f => `<img src="${esc(f.url)}" alt="${esc(f.nome)}" />`).join('')}</div>` : ''}
${blocos.length ? `<h2 class="sec">Observação</h2>${blocos.map(b => `<div class="bloco">${b.titulo ? `<h3>${esc(b.titulo)}</h3>` : ''}<ul class="lista">${b.itens.map(i => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}` : ''}
${acoes.length ? `<h2 class="sec">Ações / Melhorias</h2><ol class="acoes">${acoes.map(a => {
    const p = partesAcao(a.descricao);
    const meta = [a.responsavel ? `Responsável: ${a.responsavel}` : '', a.prazo ? `Prazo: ${dataBR(a.prazo)}` : '', a.status === 'Concluída' ? `Concluída${a.concluida_em ? ' em ' + dataBR(a.concluida_em) : ''}` : ''].filter(Boolean).join(' · ');
    return `<li>${esc(p.titulo)}${p.itens.length ? `<ul>${p.itens.map(i => `<li>${esc(i)}</li>`).join('')}</ul>` : ''}${meta ? `<div class="meta">${esc(meta)}</div>` : ''}</li>`;
  }).join('')}</ol>` : ''}
${conclusao.length ? `<h2 class="sec">Conclusão</h2>${conclusao.map(c => `<p class="texto">${esc(c)}</p>`).join('')}` : ''}
<div class="assin-resp"><div class="traco"></div><b>${esc(s.responsavel)}</b><br>${esc(s.cargo_responsavel)}<br>${esc(dataBR(data))}</div>
</section>`;
  return paginaHtml(`Relatório de Simulado — ${s.tema} — ${dataBR(data)}`, CSS_RELATORIO, corpo);
}

const CSS_CRONOGRAMA = `
  h1.rel { font-size: 17px; margin: 12px 0 2px; }
  .sub { color: #555; font-size: 11px; margin: 0 0 10px; }
  table.cr { width: 100%; border-collapse: collapse; }
  table.cr th { background: #f3f0e4; border: 1px solid #bbb; padding: 4px 6px; font-size: 10px; text-align: left; text-transform: uppercase; letter-spacing: .03em; }
  table.cr td { border: 1px solid #ccc; padding: 4px 6px; font-size: 11.5px; vertical-align: top; }
  table.cr tr.mes td { background: #111; color: #fff; font-weight: bold; font-size: 11px; letter-spacing: .04em; text-transform: uppercase; }
  table.cr td.st { white-space: nowrap; }
  tr { page-break-inside: avoid; }
`;

/** Cronograma do ano para imprimir: por mês, cada reunião e simulado com unidade e situação. */
export function montarCronogramaHtml(ano: number, eventos: EventoCronograma[], filtro: string, origem: string): string {
  const porMes = new Map<number, EventoCronograma[]>();
  for (const ev of eventos) porMes.set(mesDe(ev.data), [...(porMes.get(mesDe(ev.data)) ?? []), ev]);
  const linhas = [...porMes.entries()].sort((a, b) => a[0] - b[0]).map(([mes, lista]) => `
<tr class="mes"><td colspan="5">${esc(MESES_PT[mes - 1])}</td></tr>
${lista.map(ev => `<tr>
  <td>${esc(diaMes(ev.data))} <span style="color:#666">${esc(diaSemanaCurto(ev.data))}</span></td>
  <td>${esc(SIGLA_UNIDADE[ev.unidade])}</td>
  <td><b>${esc(ev.titulo)}</b>${ev.detalhe ? `<br><span style="color:#555">${esc(ev.detalhe)}</span>` : ''}${ev.dataPrevista && ev.dataPrevista !== ev.data ? `<br><span style="color:#777;font-size:10px">previsto para ${esc(dataBR(ev.dataPrevista))}</span>` : ''}</td>
  <td class="st">${esc(ev.status)}${ev.atrasado ? ' (atrasado)' : ''}</td>
  <td style="width:22%"></td>
</tr>`).join('')}`).join('');
  const corpo = `<section class="doc">
${cabecalhoTiger(origem, null)}
<h1 class="rel">Cronograma de Emergência ${ano}</h1>
<p class="sub">Reuniões da Brigada e simulados · ${esc(filtro)}</p>
<table class="cr"><tr><th style="width:12%">Data</th><th style="width:8%">Unid.</th><th>Evento</th><th style="width:15%">Situação</th><th>Observação</th></tr>${linhas || '<tr><td colspan="5">Nenhum evento neste ano.</td></tr>'}</table>
</section>`;
  return paginaHtml(`Cronograma de Emergência ${ano}`, CSS_CRONOGRAMA, corpo);
}

const CSS_INSPECAO = `
  h1.rel { font-size: 16px; margin: 12px 0 2px; }
  .sub { color: #555; font-size: 11px; margin: 0 0 8px; }
  table.ck { width: 100%; border-collapse: collapse; margin-bottom: 8px; }
  table.ck th { background: #f3f0e4; border: 1px solid #bbb; padding: 3px 5px; font-size: 9.5px; text-align: left; text-transform: uppercase; }
  table.ck td { border: 1px solid #ccc; padding: 4px 5px; font-size: 11px; vertical-align: middle; }
  table.ck td.c { text-align: center; width: 34px; font-size: 13px; }
  table.ck tr.cat td { background: #111; color: #fff; font-weight: bold; font-size: 10.5px; text-transform: uppercase; letter-spacing: .04em; }
  table.ck tr.cat { break-after: avoid; page-break-after: avoid; }
  tr { page-break-inside: avoid; }
  .assin-resp { margin-top: 28px; display: flex; gap: 40px; font-size: 11px; }
  .assin-resp div { flex: 1; border-top: 1px solid #111; padding-top: 3px; text-align: center; }
`;

export interface EntradaChecklist {
  unidade: Unidade; data: string | null; responsavel: string | null;
  itens: Array<{ categoria: string; descricao: string; resultado: ResultadoInspecao | null; observacao: string | null }>;
}

/** Checklist de inspeção dos equipamentos (A4), em branco para a ronda em campo ou já preenchido. */
export function montarChecklistHtml(e: EntradaChecklist, origem: string): string {
  const porCategoria = new Map<string, EntradaChecklist['itens']>();
  for (const i of e.itens) porCategoria.set(i.categoria, [...(porCategoria.get(i.categoria) ?? []), i]);
  const ordem = [...CATEGORIAS_EQUIP as readonly string[]];
  const pos = (c: string) => { const i = ordem.indexOf(c); return i < 0 ? 999 : i; };
  const cats = [...porCategoria.keys()].sort((a, b) => pos(a) - pos(b));
  const marca = (r: ResultadoInspecao | null, alvo: ResultadoInspecao) => (r === alvo ? '☒' : '☐');
  const linhas = cats.map(cat => `<tr class="cat"><td colspan="5">${esc(cat)}</td></tr>
${(porCategoria.get(cat) ?? []).map(i => `<tr>
  <td>${esc(i.descricao)}${i.observacao ? `<br><span style="color:#555;font-size:10px">${esc(i.observacao)}</span>` : ''}</td>
  <td class="c">${marca(i.resultado, 'Conforme')}</td><td class="c">${marca(i.resultado, 'Não conforme')}</td><td class="c">${marca(i.resultado, 'Não se aplica')}</td>
  <td style="width:20%">${i.observacao ? '' : '&nbsp;'}</td>
</tr>`).join('')}`).join('');
  const corpo = `<section class="doc">
${cabecalhoTiger(origem, e.unidade)}
<h1 class="rel">Checklist de Inspeção — Equipamentos de Emergência</h1>
<p class="sub">Unidade ${esc(e.unidade)} · Data: ${esc(e.data ? dataBR(e.data) : '____ / ____ / ________')} · Responsável: ${esc(e.responsavel ?? '________________________')}</p>
<table class="ck"><tr><th>Equipamento / local</th><th>C</th><th>NC</th><th>N/A</th><th>Observação</th></tr>${linhas}</table>
<p class="sub">C = conforme · NC = não conforme · N/A = não se aplica</p>
<div class="assin-resp"><div>Responsável pela inspeção</div><div>Coordenação de QSMS</div></div>
</section>`;
  return paginaHtml(`Checklist de inspeção — ${e.unidade}`, CSS_INSPECAO, corpo);
}

const CSS_MAPAS = `
  @page { size: A4 landscape; margin: 8mm 10mm 14mm; }
  .doc.mapa { text-align: center; }
  .doc.mapa h1 { font-size: 13px; margin: 0 0 4px; text-align: left; }
  .doc.mapa img.planta { display: block; max-width: 100%; max-height: 168mm; margin: 0 auto; object-fit: contain; border: 1px solid #ddd; }
  .doc.mapa p { text-align: left; font-size: 11px; color: #555; margin: 4px 0 0; }
`;

/** Plantas do Mapa de Incêndio e Rota de Fuga: uma por página (A4 paisagem). A imagem já traz o logo e a legenda, então só leva uma linha de título. */
export function montarMapasHtml(unidade: Unidade, mapas: Array<Pick<Mapa, 'nome' | 'imagem_url' | 'observacoes'>>): string {
  const corpo = mapas.map((m, i) => `<section class="doc mapa">
<h1>Mapa de Incêndio e Rota de Fuga — ${esc(unidade)} · ${esc(m.nome)} <span style="font-weight:normal;color:#666;font-size:11px">(${i + 1}/${mapas.length})</span></h1>
<img class="planta" src="${esc(m.imagem_url)}" alt="${esc(m.nome)}" />
${m.observacoes ? `<p>${par(m.observacoes)}</p>` : ''}
</section>`).join('');
  return paginaHtml(`Mapa de Incêndio — ${unidade}`, CSS_MAPAS, corpo);
}

const CSS_CONTATOS = `
  .grupo { break-inside: avoid; page-break-inside: avoid; }
  h1.rel { font-size: 17px; margin: 12px 0 2px; }
  h2.sec { font-size: 12.5px; margin: 14px 0 5px; padding-left: 8px; border-left: 4px solid #d9a400; page-break-after: avoid; }
  .sub { color: #555; font-size: 11px; margin: 0 0 8px; }
  table.ct { width: 100%; border-collapse: collapse; }
  table.ct th { background: #f3f0e4; border: 1px solid #bbb; padding: 3px 6px; font-size: 9.5px; text-align: left; text-transform: uppercase; }
  table.ct td { border: 1px solid #ccc; padding: 4px 6px; font-size: 11.5px; vertical-align: top; }
  tr { page-break-inside: avoid; }
`;

/** Lista de contatos de emergência (e o Comitê de Crises, se houver) de uma unidade, para afixar. */
export function montarContatosHtml(unidade: Unidade, contatos: Contato[], comite: MembroComite[], origem: string): string {
  const doCorpo = contatos.filter(c => c.unidade === unidade || c.unidade === 'Todas');
  const secoes = CATEGORIAS_CONTATO.map(cat => {
    const lista = doCorpo.filter(c => c.categoria === cat).sort((a, b) => a.ordem - b.ordem);
    if (!lista.length) return '';
    return `<div class="grupo"><h2 class="sec">${esc(cat === 'Órgão externo' ? 'Órgãos externos' : cat === 'Hospital' ? 'Hospitais' : cat)}</h2>
<table class="ct"><tr><th style="width:34%">Nome</th><th style="width:26%">Função</th><th style="width:22%">Telefone</th><th>Observação</th></tr>
${lista.map(c => `<tr><td><b>${esc(c.nome)}</b></td><td>${esc(c.funcao ?? '')}</td><td>${esc(c.telefone ?? '—')}</td><td>${esc(c.observacoes ?? '')}</td></tr>`).join('')}</table></div>`;
  }).join('');
  const membros = comite.filter(m => m.ativo).sort((a, b) => a.ordem - b.ordem);
  const comiteHtml = membros.length ? `<div class="grupo"><h2 class="sec">Comitê de Crises</h2>
<table class="ct"><tr><th style="width:30%">Nome</th><th style="width:26%">Cargo</th><th style="width:22%">Papel</th><th>Contato</th></tr>
${membros.map(m => `<tr><td><b>${esc(m.nome)}</b></td><td>${esc(m.cargo ?? '')}</td><td>${esc(m.papel ?? '')}</td><td>${esc(m.contato ?? '—')}</td></tr>`).join('')}</table></div>` : '';
  const corpo = `<section class="doc">
${cabecalhoTiger(origem, unidade)}
<h1 class="rel">Contatos de Emergência — ${esc(unidade)}</h1>
<p class="sub">Em emergência, acione primeiro o Corpo de Bombeiros (193) e a ambulância (192).</p>
${comiteHtml}${secoes}
</section>`;
  return paginaHtml(`Contatos de Emergência — ${unidade}`, CSS_CONTATOS, corpo);
}
