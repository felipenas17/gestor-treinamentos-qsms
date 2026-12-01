// Gestão de Incidentes e Alertas de SMS — tipos, listas e regras compartilhadas entre
//   · components/screens/incidentes-screen.tsx    (Incidentes)
//   · components/screens/alertas-sms-screen.tsx   (Alertas de SMS)
//   · components/screens/sms-anexos-panel.tsx     (arquivos de cada incidente/alerta)
//   · components/screens/accident-indicators-screen.tsx (sugestão do REM)
// Tabelas: supabase/migrations/20261130_incidentes_alertas.sql

import { hojeLocal, fmtDate, fmtSize, safeFileName, msgErro } from '@/lib/auditoria-interna';

export { hojeLocal, fmtDate, fmtSize, safeFileName, msgErro };

// ── Tipos (linhas do banco) ──────────────────────────────────────────────────
export interface Incidente {
  id: string;
  numero: string;
  data_ocorrencia: string;
  hora_ocorrencia: string | null;
  descricao: string;
  origem: string;
  tipo: string;
  agente_lesao: string | null;
  parte_afetada: string | null;
  lateralidade: string | null;
  dias_afastamento: number;
  colaborador_nome: string | null;
  empregador: string | null;
  site: string;
  setor: string | null;
  local_acidente: string | null;
  sexo: string | null;
  turno: string | null;
  cat_emitida: boolean;
  cat_data_registro: string | null;
  cat_numero: string | null;
  acao_corretiva: string | null;
  responsavel_acao: string | null;
  prazo_acao: string | null;
  data_eficacia: string | null;
  status_eficacia: string;
  status: string;
  ciia_data: string | null;
  ciia_horario: string | null;
  ciia_participantes: string | null;
  ciia_resumo: string | null;
  observacoes: string | null;
}

export interface AlertaSms {
  id: string;
  numero: string;
  data_emissao: string;
  titulo: string;
  tipo: string;
  incidente_id: string | null;
  descricao: string | null;
  causas_imediatas: string | null;
  recomendacoes: string | null;
  recomendacoes_adicionais: string | null;
  impactos_riscos: string | null;
  emissor: string;
  formulario: string;
  observacoes: string | null;
}

export interface SmsAnexo {
  id: string;
  incidente_id: string | null;
  alerta_id: string | null;
  categoria: string;
  nome: string;
  storage_path: string;
  mime: string | null;
  tamanho_bytes: number | null;
  created_at: string;
}

// ── Listas ───────────────────────────────────────────────────────────────────
// Mesmas bases (sites) do REM — lá "CS" é o Cleaning Services.
export const SITES = ['Macaé', 'RDO', 'CS', 'DCX'] as const;
export const SITE_NOME: Record<string, string> = {
  'Macaé': 'Macaé',
  'RDO': 'Rio das Ostras',
  'CS': 'Cleaning Services',
  'DCX': 'Duque de Caxias',
};
export const ORIGENS = ['Próprio', 'Terceiro', 'Cliente'];
export const TIPOS = ['Pessoal', 'Material', 'Ambiental', 'Trajeto'];
export const TURNOS = ['Manhã', 'Tarde', 'Noite'];
export const LATERALIDADES = ['Direita', 'Esquerda'];
export const STATUS_INCIDENTE = ['Em tratamento', 'Concluído'];
export const STATUS_EFICACIA = ['Pendente', 'Eficaz', 'Não eficaz'];
export const TIPOS_ALERTA = ['Incidente interno', 'Incidente externo', 'Preventivo'];
export const EMISSOR_PADRAO = 'QSMS / CIPA';

// Sugestões dos campos de texto livre (listas da aba VALIDAÇÃO da planilha + o que já foi usado)
export const AGENTES_SUGERIDOS = [
  'Empilhadeira', 'Escada', 'Espaço Confinado', 'Ferramenta Manual', 'Produto Químico', 'Veículo',
  'Trabalho Altura', 'Prego', 'Cilindro Hidráulico', 'Janela', 'Jato de Alta Pressão', 'Tanque',
];
export const PARTES_SUGERIDAS = [
  'Cabeça', 'Rosto/Face', 'Olhos', 'Tórax', 'Coluna', 'Braço', 'Mãos', 'Dedos', 'Pernas', 'Pé', 'Equipamento', 'Outros',
];
export const SETORES_SUGERIDOS = [
  'Administrativo', 'Almoxarifado', 'Assistência', 'Cleaning', 'Descontaminação', 'Eslingas', 'ETE', 'Expedição',
  'Inspeção', 'Logística', 'Manutenção', 'Pintura', 'Teste de Estanqueidade', 'Transbordo', 'Terceiro',
];

export const CATEGORIAS_ANEXO = [
  'CAT', 'Formulário CAT', 'Atestado', 'Liberação médica', 'CIIA', 'Lista de presença',
  'Relatório de investigação', 'Foto', 'Alerta', 'Outro',
];

// Classes completas (o Tailwind precisa enxergar as strings inteiras)
export const TIPO_STYLE: Record<string, string> = {
  'Pessoal':   'bg-red-500/15 text-red-300 border border-red-500/30',
  'Material':  'bg-amber-500/15 text-amber-300 border border-amber-500/30',
  'Ambiental': 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  'Trajeto':   'bg-violet-500/15 text-violet-300 border border-violet-500/30',
};
export const TIPO_COR: Record<string, string> = {
  'Pessoal': '#f87171', 'Material': '#fbbf24', 'Ambiental': '#34d399', 'Trajeto': '#a78bfa',
};
export const ALERTA_TIPO_STYLE: Record<string, string> = {
  'Incidente interno': 'bg-red-500/15 text-red-300 border border-red-500/30',
  'Incidente externo': 'bg-orange-500/15 text-orange-300 border border-orange-500/30',
  'Preventivo':        'bg-sky-500/15 text-sky-300 border border-sky-500/30',
};

// ── Arquivos ─────────────────────────────────────────────────────────────────
export const BUCKET_ANEXOS = 'incidentes-anexos';
export const MAX_ANEXO_BYTES = 50 * 1024 * 1024; // limite do bucket

export const MIME_POR_EXT: Record<string, string> = {
  pdf:  'application/pdf',
  jpg:  'image/jpeg',
  jpeg: 'image/jpeg',
  png:  'image/png',
  webp: 'image/webp',
  heic: 'image/heic',
  doc:  'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls:  'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
};
export const ACCEPT_ANEXOS = '.pdf,.jpg,.jpeg,.png,.webp,.heic,.doc,.docx,.xls,.xlsx';

export function extensao(nome: string) {
  const i = nome.lastIndexOf('.');
  return i >= 0 ? nome.slice(i + 1).toLowerCase() : '';
}

export function ehImagem(mime: string | null, nome: string) {
  return (mime ?? '').startsWith('image/') || ['jpg', 'jpeg', 'png', 'webp'].includes(extensao(nome));
}

/** Pasta do incidente no bucket: "incidentes/2026-003" (a barra do número vira hífen). */
export function pastaIncidente(numero: string) {
  return `incidentes/${numero.slice(4)}-${numero.slice(0, 3)}`;
}
export function pastaAlerta(numero: string) {
  return `alertas/${numero.slice(4)}-${numero.slice(0, 3)}`;
}

// ── Datas e números ──────────────────────────────────────────────────────────
function utc(d: string) {
  const [y, m, day] = d.split('-').map(Number);
  return Date.UTC(y, m - 1, day);
}

/** Dias corridos de a até b ('YYYY-MM-DD'). */
export function diasEntre(a: string, b: string) {
  return Math.round((utc(b) - utc(a)) / 86_400_000);
}

export function anoDe(d: string) {
  return Number(d.slice(0, 4));
}

export function mesDe(d: string) {
  return Number(d.slice(5, 7));
}

export function fmtHora(h: string | null) {
  return h ? h.slice(0, 5) : null;
}

/** Próximo número livre do ano: "004/2026". Numeração reinicia a cada ano. */
export function proximoNumero(numeros: string[], ano: number) {
  const sufixo = `/${ano}`;
  const maior = numeros
    .filter(n => n.endsWith(sufixo))
    .reduce((m, n) => Math.max(m, parseInt(n.slice(0, 3), 10) || 0), 0);
  return `${String(maior + 1).padStart(3, '0')}${sufixo}`;
}

export const NUMERO_RE = /^\d{3}\/\d{4}$/;

// ── Regras de contagem ───────────────────────────────────────────────────────
export function grupoOrigem(origem: string): 'Próprios' | 'Terceiros' {
  return origem === 'Próprio' ? 'Próprios' : 'Terceiros';
}

/** Com afastamento = ao menos um dia de afastamento registrado. */
export function comAfastamento(i: Pick<Incidente, 'dias_afastamento'>) {
  return i.dias_afastamento > 0;
}

// Sites sem nenhum incidente registrado contam a partir desta data (valor da planilha de controle).
export const INICIO_CONTAGEM: Record<string, string> = { DCX: '2018-01-16' };

export interface DiasSemAcidente {
  site: string;
  grupo: 'Próprios' | 'Terceiros';
  ultimo: string | null;      // data do último incidente (ou início da contagem)
  numero: string | null;      // número do último incidente (null = início da contagem)
  dias: number | null;
}

/** "Dias sem acidentes" por base, separando colaboradores próprios de terceiros/clientes.
 *  Conta qualquer tipo de incidente (pessoal, material, ambiental, trajeto) — igual à planilha de controle. */
export function diasSemAcidentes(lista: Incidente[], hoje: string): DiasSemAcidente[] {
  const out: DiasSemAcidente[] = [];
  for (const site of SITES) {
    for (const grupo of ['Próprios', 'Terceiros'] as const) {
      const ult = lista
        .filter(i => i.site === site && grupoOrigem(i.origem) === grupo)
        .sort((a, b) => b.data_ocorrencia.localeCompare(a.data_ocorrencia) || b.numero.localeCompare(a.numero))[0];
      if (ult) {
        out.push({ site, grupo, ultimo: ult.data_ocorrencia, numero: ult.numero, dias: Math.max(0, diasEntre(ult.data_ocorrencia, hoje)) });
      } else if (grupo === 'Próprios' && INICIO_CONTAGEM[site]) {
        out.push({ site, grupo, ultimo: INICIO_CONTAGEM[site], numero: null, dias: Math.max(0, diasEntre(INICIO_CONTAGEM[site], hoje)) });
      } else {
        out.push({ site, grupo, ultimo: null, numero: null, dias: null });
      }
    }
  }
  return out;
}

export interface Resumo {
  total: number;
  porTipo: Record<string, number>;
  comAfastamento: number;
  diasPerdidos: number;
}

export function resumir(lista: Incidente[]): Resumo {
  const porTipo: Record<string, number> = { Pessoal: 0, Material: 0, Ambiental: 0, Trajeto: 0 };
  let comAf = 0;
  let dias = 0;
  for (const i of lista) {
    porTipo[i.tipo] = (porTipo[i.tipo] ?? 0) + 1;
    if (comAfastamento(i)) comAf += 1;
    dias += i.dias_afastamento;
  }
  return { total: lista.length, porTipo, comAfastamento: comAf, diasPerdidos: dias };
}

// ── Situação da ação corretiva ───────────────────────────────────────────────
export type Situacao = 'concluido' | 'acao-atrasada' | 'eficacia-atrasada' | 'em-tratamento';

/** Concluído, ou o que está pendente: ação com prazo vencido, eficácia a verificar, ou em dia. */
export function situacao(i: Incidente, hoje: string): Situacao {
  if (i.status === 'Concluído') return 'concluido';
  if (i.prazo_acao && i.prazo_acao < hoje) return 'acao-atrasada';
  if (i.data_eficacia && i.data_eficacia < hoje && i.status_eficacia === 'Pendente') return 'eficacia-atrasada';
  return 'em-tratamento';
}

export const SITUACAO_LABEL: Record<Situacao, string> = {
  'concluido': 'Concluído',
  'acao-atrasada': 'Ação atrasada',
  'eficacia-atrasada': 'Eficácia a verificar',
  'em-tratamento': 'Em tratamento',
};
export const SITUACAO_STYLE: Record<Situacao, string> = {
  'concluido': 'bg-emerald-500/15 text-emerald-300 border border-emerald-500/30',
  'acao-atrasada': 'bg-red-500/15 text-red-300 border border-red-500/30',
  'eficacia-atrasada': 'bg-orange-500/15 text-orange-300 border border-orange-500/30',
  'em-tratamento': 'bg-amber-500/15 text-amber-300 border border-amber-500/30',
};

// ── Sugestão para o REM (Resumo Estatístico Mensal) ──────────────────────────
export interface SugestaoRem {
  acidentes_tr: number;
  acidentes_terceiros: number;
  sem_afastamento: number;
  impacto_ambiental: number;
  perda_material: number;
  dias_perdidos: number;
  trajeto: number;   // não entra no REM; só informado
  total: number;     // incidentes do site no mês
}

/** Conta, a partir dos incidentes registrados, os números do REM de uma base em um mês.
 *  Pessoal com afastamento → acidentes (próprios / terceiros); pessoal sem afastamento → "sem afastamento";
 *  Ambiental → impacto ambiental; Material → perda de material. Trajeto não é contado no REM. */
export function sugestaoRem(
  lista: Pick<Incidente, 'site' | 'data_ocorrencia' | 'tipo' | 'origem' | 'dias_afastamento'>[],
  site: string, ano: number, mes: number,
): SugestaoRem {
  const s: SugestaoRem = {
    acidentes_tr: 0, acidentes_terceiros: 0, sem_afastamento: 0,
    impacto_ambiental: 0, perda_material: 0, dias_perdidos: 0, trajeto: 0, total: 0,
  };
  for (const i of lista) {
    if (i.site !== site || anoDe(i.data_ocorrencia) !== ano || mesDe(i.data_ocorrencia) !== mes) continue;
    s.total += 1;
    if (i.tipo === 'Pessoal') {
      if (comAfastamento(i)) {
        if (grupoOrigem(i.origem) === 'Próprios') s.acidentes_tr += 1;
        else s.acidentes_terceiros += 1;
        s.dias_perdidos += i.dias_afastamento;
      } else {
        s.sem_afastamento += 1;
      }
    } else if (i.tipo === 'Ambiental') {
      s.impacto_ambiental += 1;
    } else if (i.tipo === 'Material') {
      s.perda_material += 1;
    } else if (i.tipo === 'Trajeto') {
      s.trajeto += 1;
    }
  }
  return s;
}
