'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown, ChevronRight, Loader2, RefreshCw } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import { TABELA_ESCRITA } from '@/lib/acesso-tabelas';
import { MODULOS } from '@/lib/acesso';

// Histórico de alterações dos dados (quem criou, editou ou apagou o quê). Só o Administrador chega aqui
// (o banco também só entrega estas linhas ao Administrador).

interface Alteracao { de?: string | null; para?: string | null; omitido?: boolean }
interface Linha {
  id: number; quando: string; user_id: string | null; email: string | null; tabela: string;
  operacao: 'INSERT' | 'UPDATE' | 'DELETE'; registro_id: string | null; resumo: string | null;
  alteracoes: Record<string, Alteracao> | null;
}

const POR_PAGINA = 50;

const ROTULO_TABELA: Record<string, string> = {
  employees: 'Colaborador', trainings: 'Treinamento', normative_certs: 'Certificado normativo', procedures: 'Procedimento',
  assessments: 'Avaliação', assessment_questions: 'Pergunta de avaliação', sector_procedure_matrix: 'Matriz setor × procedimento',
  non_conformities: 'Não conformidade', nc_attachments: 'Anexo de NC', roi_records: 'Registro de ROI',
  doc_control: 'Controle de documento', doc_control_renewals: 'Renovação de documento', legal_obligations: 'Condicionante / obrigação legal',
  obligation_realizations: 'Cumprimento de condicionante', matriz_documentos: 'Matriz de documentos', matriz_revisoes: 'Revisão da matriz',
  sst_programs: 'Programa SST', sst_program_history: 'Histórico de programa SST', epis: 'EPI', work_permits: 'Permissão de trabalho',
  incidentes: 'Incidente', accident_rem: 'REM de acidente', alertas_sms: 'Alerta SMS', sms_anexos: 'Anexo SMS',
  cipa_mandatos: 'Mandato da CIPA', cipa_membros: 'Membro da CIPA', cipa_reunioes: 'Reunião da CIPA', cipa_eleicoes: 'Eleição da CIPA',
  cipa_chapas: 'Chapa da CIPA', cipa_sipat: 'SIPAT', cipa_informativos: 'Informativo da CIPA', cipa_mapa_risco: 'Mapa de risco',
  sesmt_dimensionamento: 'Dimensionamento do SESMT', sesmt_evidencias: 'Evidência do SESMT',
  emerg_simulados: 'Simulado de emergência', emerg_reunioes: 'Reunião de emergência', emerg_equipamentos: 'Equipamento de emergência',
  emerg_inspecoes: 'Inspeção de emergência', emerg_brigadistas: 'Brigadista', emerg_mapas: 'Planta / mapa de emergência',
  emerg_contatos: 'Contato de emergência', emerg_cenarios: 'Cenário de emergência', emerg_acoes: 'Ação de emergência',
  dss_sessoes: 'DSS (sessão)', dss_listas: 'DSS (lista)', dss_presencas: 'DSS (presença)', dss_membros: 'DSS (equipe)',
  integracao_turmas: 'Turma de integração', integracao_participantes: 'Participante de integração', integracao_materiais: 'Material de integração',
  indicadores: 'Indicador', indicadores_resultados: 'Resultado de indicador', objetivos_metas: 'Objetivo / meta',
  partes_interessadas: 'Parte interessada', riscos_analise: 'Risco / oportunidade', riscos_swot: 'SWOT',
  laaipr_records: 'LAAIPR', risco_analises: 'Análise de risco', risco_analise_perigos: 'Perigo da análise de risco',
  gestao_mudancas: 'Gestão de mudança', auditoria_plano: 'Plano de auditoria', auditoria_relatorios: 'Relatório de auditoria',
  grl_relatorios: 'Relatório de requisitos legais', plano_anual_eventos: 'Evento do Plano Anual',
  monitoramento_medicao: 'Monitoramento e medição', residuos_registros: 'Resíduo', ete_monitoramento: 'Monitoramento da ETE',
  indicadores_ambientais: 'Indicador ambiental', mapeamento_processos: 'Mapeamento de processo',
};
const rotuloTabela = (t: string) => ROTULO_TABELA[t] ?? t.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase());
const moduloDaTabela = (t: string) => {
  const id = TABELA_ESCRITA[t]?.[0];
  return MODULOS.find((m) => m.id === id)?.nome ?? '—';
};
const VERBO = { INSERT: 'criou', UPDATE: 'editou', DELETE: 'apagou' } as const;
const COR = { INSERT: 'bg-emerald-50 text-emerald-700 border-emerald-200', UPDATE: 'bg-blue-50 text-blue-700 border-blue-200', DELETE: 'bg-red-50 text-red-700 border-red-200' } as const;

const dataHora = (iso: string) =>
  new Date(iso).toLocaleString('pt-BR', { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit', timeZone: 'America/Sao_Paulo' });

const INPUT = 'px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-blue-500/60 focus:border-blue-500';

export default function HistoricoAlteracoes({ emails }: { emails: string[] }) {
  const [linhas, setLinhas] = useState<Linha[]>([]);
  const [carregando, setCarregando] = useState(true);
  const [temMais, setTemMais] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const [aberta, setAberta] = useState<number | null>(null);
  const [fQuem, setFQuem] = useState('');
  const [fOp, setFOp] = useState('');
  const [fTabela, setFTabela] = useState('');
  const [fPeriodo, setFPeriodo] = useState('7');

  // só vale a resposta da busca mais recente (trocar filtros rápido não mistura resultados)
  const ultimaBusca = useRef(0);

  const tabelas = useMemo(() => Object.keys(TABELA_ESCRITA).sort((a, b) => rotuloTabela(a).localeCompare(rotuloTabela(b), 'pt-BR')), []);

  const buscar = useCallback(async (aPartirDe: number | null) => {
    if (!supabase) return;
    const minha = ++ultimaBusca.current;
    setCarregando(true); setErro(null);
    let q = supabase.from('auditoria_dados').select('*').order('id', { ascending: false }).limit(POR_PAGINA + 1);
    if (aPartirDe !== null) q = q.lt('id', aPartirDe);
    if (fQuem) q = q.eq('email', fQuem);
    if (fOp) q = q.eq('operacao', fOp);
    if (fTabela) q = q.eq('tabela', fTabela);
    if (fPeriodo !== 'tudo') q = q.gte('quando', new Date(Date.now() - Number(fPeriodo) * 86_400_000).toISOString());
    const { data, error } = await q;
    if (minha !== ultimaBusca.current) return;
    setCarregando(false);
    if (error) { setErro(error.message); return; }
    const lista = (data ?? []) as Linha[];
    setTemMais(lista.length > POR_PAGINA);
    const pagina = lista.slice(0, POR_PAGINA);
    setLinhas((atual) => (aPartirDe === null ? pagina : [...atual, ...pagina]));
  }, [fQuem, fOp, fTabela, fPeriodo]);

  // pequena espera: troca de filtros em sequência vira uma busca só
  useEffect(() => {
    const t = setTimeout(() => { void buscar(null); }, 0);
    return () => clearTimeout(t);
  }, [buscar]);

  return (
    <div data-testid="tela-alteracoes">
      <p className="text-sm text-slate-600 mb-3 max-w-3xl">
        Aqui aparece quem <strong>criou, editou ou apagou</strong> dados no portal. Para proteger informações pessoais, CPF, CID, e-mail,
        telefone e assinaturas aparecem só como “campo alterado”, sem o valor. Votos da CIPA não entram no histórico (voto secreto).
      </p>
      <div className="flex flex-wrap gap-2 mb-3">
        <select value={fPeriodo} onChange={(e) => setFPeriodo(e.target.value)} className={INPUT} aria-label="Período">
          <option value="1">Últimas 24 horas</option><option value="7">Últimos 7 dias</option>
          <option value="30">Últimos 30 dias</option><option value="tudo">Tudo</option>
        </select>
        <select value={fQuem} onChange={(e) => setFQuem(e.target.value)} className={`${INPUT} sm:w-60`} aria-label="Pessoa">
          <option value="">Todas as pessoas</option>
          {emails.map((m) => <option key={m} value={m}>{m}</option>)}
        </select>
        <select value={fOp} onChange={(e) => setFOp(e.target.value)} className={INPUT} aria-label="Ação">
          <option value="">Criou / editou / apagou</option><option value="INSERT">Só criações</option>
          <option value="UPDATE">Só edições</option><option value="DELETE">Só exclusões</option>
        </select>
        <select value={fTabela} onChange={(e) => setFTabela(e.target.value)} className={`${INPUT} sm:w-64`} aria-label="Tipo de dado">
          <option value="">Todos os tipos de dado</option>
          {tabelas.map((t) => <option key={t} value={t}>{rotuloTabela(t)}</option>)}
        </select>
        <button type="button" onClick={() => void buscar(null)} disabled={carregando}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 disabled:opacity-50">
          <RefreshCw className={`w-3.5 h-3.5 ${carregando ? 'animate-spin' : ''}`} /> Atualizar
        </button>
      </div>

      {erro && <p role="alert" className="mb-3 text-sm text-red-600">Não consegui carregar: {erro}</p>}

      <div className="rounded-xl border border-slate-200 bg-white divide-y divide-slate-100" data-testid="lista-alteracoes">
        {!carregando && linhas.length === 0 && !erro && <p className="text-sm text-slate-500 py-8 text-center">Nenhuma alteração encontrada com esse filtro.</p>}
        {linhas.map((l) => {
          const campos = l.alteracoes ? Object.entries(l.alteracoes) : [];
          const expandivel = campos.length > 0;
          return (
            <div key={l.id} data-testid={`alteracao-${l.id}`}>
              <button type="button" disabled={!expandivel} onClick={() => setAberta(aberta === l.id ? null : l.id)}
                className="w-full text-left px-4 py-2.5 flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3 hover:bg-slate-50 disabled:hover:bg-transparent disabled:cursor-default">
                <span className="text-xs text-slate-500 tabular-nums whitespace-nowrap sm:w-32">{dataHora(l.quando)}</span>
                <span className={`self-start text-[11px] font-semibold px-2 py-0.5 rounded-full border ${COR[l.operacao]}`}>{VERBO[l.operacao]}</span>
                <span className="text-sm text-slate-800 flex-1 min-w-0">
                  <strong className="font-semibold">{l.email ?? 'Pessoa removida'}</strong>{' '}
                  <span className="text-slate-600">{VERBO[l.operacao]} {rotuloTabela(l.tabela).toLowerCase()}</span>
                  {l.resumo && <span className="text-slate-800"> “{l.resumo}”</span>}
                  <span className="text-xs text-slate-500"> · {moduloDaTabela(l.tabela)}</span>
                </span>
                {expandivel && (aberta === l.id ? <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />)}
              </button>
              {aberta === l.id && expandivel && (
                <ul className="px-4 pb-3 sm:pl-[10.5rem] space-y-1 text-xs text-slate-700">
                  {campos.map(([campo, v]) => (
                    <li key={campo} className="break-words">
                      <span className="font-semibold">{campo}</span>:{' '}
                      {v.omitido ? <span className="italic text-slate-500">alterado (valor não registrado por privacidade)</span>
                        : <><span className="line-through text-slate-500">{v.de ?? '(vazio)'}</span> → <span>{v.para ?? '(vazio)'}</span></>}
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
        {carregando && <div className="flex items-center gap-2 text-sm text-slate-500 py-4 justify-center"><Loader2 className="w-4 h-4 animate-spin" /> Carregando…</div>}
      </div>
      {temMais && !carregando && (
        <div className="mt-3 text-center">
          <button type="button" onClick={() => void buscar(linhas[linhas.length - 1]?.id ?? null)}
            className="px-4 py-2 text-xs font-semibold rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50">Carregar mais</button>
        </div>
      )}
    </div>
  );
}
