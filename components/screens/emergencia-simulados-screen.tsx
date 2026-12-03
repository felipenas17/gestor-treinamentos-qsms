'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Printer, Pencil, ShieldCheck, ListChecks, Trash2, Save, Loader2, Paperclip, Timer } from 'lucide-react';
import { supabase, hojeSP } from '@/lib/supabase';
import {
  UNIDADES, UNIDADES_SIMULADO, STATUS_SIMULADO, TEMAS_SIMULADO, PADRAO_SIMULADO, anosComEventos, anoDe, dataBR, nomeDiaSemana, dataDoSimulado, calcularCobertura,
  tempoTotalSimulado, formatarMinutos, horaValida, partesAcao, montarRelatorioSimuladoHtml, ehImagem, somarAnos, ANOS_COBERTURA,
  type Unidade, type UnidadeSimulado, type Simulado, type StatusSimulado, type ItemCronologia, type Acao, type SituacaoCobertura,
} from '@/lib/emergencia';
import {
  useCarga, lerSimulados, lerCenarios, lerBrigadistas, lerPresencas, lerAnexos, buscarTodas, normalizarAcao, normalizarSimulado, salvarPresencasEvento, msgErro,
} from './emergencia-dados';
import {
  INPUT, BTN_PRIMARIO, BTN_SECUNDARIO, BTN_ICONE, Tile, TILE_NEUTRO, TILE_VERDE, TILE_ALERTA, TILE_PERIGO, Selo, SeloUnidade, Rotulo, Vazio, Carregando, FalhaCarga,
  BotaoAtualizar, CabecalhoTela, Pills, Modal, BotaoExcluir, PainelPresencaEvento, PainelAnexos, COR_EVENTO, type PropsTela,
} from './emergencia-ui';

// SMS › Gestão de Emergência › Simulados: calendário dos simulados, relatório no modelo da Brigada (objetivo, exercício com horários,
// fotos, observações, ações e conclusão), presença das equipes e cobertura dos cenários do PECIP (treinar cada um em até 3 anos).

async function ler(db: NonNullable<typeof supabase>) {
  const [simulados, cenarios, brigadistas, presencas, anexos, acoes] = await Promise.all([
    lerSimulados(db), lerCenarios(db), lerBrigadistas(db), lerPresencas(db), lerAnexos(db),
    buscarTodas(db, 'emerg_acoes', 'simulado_id', 'ordem').then(l => l.map(normalizarAcao)),
  ]);
  return { simulados, cenarios, brigadistas, presencas, anexos, acoes };
}
const VAZIO = { simulados: [], cenarios: [], brigadistas: [], presencas: [], anexos: [], acoes: [] } as Awaited<ReturnType<typeof ler>>;

const COR_COBERTURA: Record<SituacaoCobertura, string> = {
  'Em dia': 'bg-emerald-100 text-emerald-700', 'Vence em breve': 'bg-amber-100 text-amber-700', Vencido: 'bg-red-100 text-red-700', 'Sem registro': 'bg-slate-100 text-slate-500',
};

interface FormSimulado {
  unidade: UnidadeSimulado; tema: string; titulo: string; data_prevista: string; data_realizada: string; status: StatusSimulado; local_evento: string;
  equipes_avaliadas: string; responsavel: string; cargo_responsavel: string; objetivos: string; cenario_ids: string[];
  cronologia: ItemCronologia[]; tempo_total: string; nota_tempo: string; observacoes: string; conclusao: string; notas: string;
}
const formVazio = (unidade: UnidadeSimulado): FormSimulado => ({
  unidade, tema: '', titulo: '', data_prevista: '', data_realizada: '', status: 'Planejado', local_evento: '', equipes_avaliadas: unidade,
  responsavel: PADRAO_SIMULADO.responsavel, cargo_responsavel: PADRAO_SIMULADO.cargo, objetivos: '', cenario_ids: [], cronologia: [], tempo_total: '',
  nota_tempo: '', observacoes: '', conclusao: '', notas: '',
});
const formDe = (s: Simulado): FormSimulado => ({
  unidade: s.unidade, tema: s.tema, titulo: s.titulo ?? '', data_prevista: s.data_prevista ?? '', data_realizada: s.data_realizada ?? '', status: s.status,
  local_evento: s.local_evento ?? '', equipes_avaliadas: s.equipes_avaliadas ?? '', responsavel: s.responsavel, cargo_responsavel: s.cargo_responsavel, objetivos: s.objetivos ?? '',
  cenario_ids: s.cenario_ids, cronologia: s.cronologia, tempo_total: s.tempo_total_min?.toString() ?? '', nota_tempo: s.nota_tempo ?? '',
  observacoes: s.observacoes ?? '', conclusao: s.conclusao ?? '', notas: s.notas ?? '',
});

function validarSimulado(f: FormSimulado): string | null {
  if (!f.tema.trim()) return 'Informe o tema do simulado (ex.: NR 35).';
  if (!f.data_prevista && !f.data_realizada) return 'Informe a data prevista ou a data em que o simulado aconteceu.';
  if (f.status === 'Realizado' && !f.data_realizada) return 'Para marcar como Realizado, informe a data em que o simulado aconteceu.';
  if (!f.responsavel.trim()) return 'Informe o responsável pelo simulado.';
  if (f.tempo_total && !(Number.isInteger(Number(f.tempo_total)) && Number(f.tempo_total) >= 0 && Number(f.tempo_total) <= 1440)) return 'O tempo total vai de 0 a 1440 minutos.';
  for (const [i, c] of f.cronologia.entries()) {
    if (!c.hora.trim() && !c.texto.trim()) continue;
    if (!horaValida(c.hora.trim())) return `Exercício, linha ${i + 1}: informe a hora no formato HH:MM.`;
    if (!c.texto.trim()) return `Exercício, linha ${i + 1}: descreva o que aconteceu.`;
  }
  return null;
}

type AbaModal = 'dados' | 'exercicio' | 'texto' | 'acoes' | 'presenca' | 'arquivos';
type AbaTela = 'simulados' | 'cobertura';

// ─── ações do simulado (cada linha grava ao salvar a linha) ─────────────────
function LinhaAcao({ acao, ocupado, onSalvar, onExcluir }: {
  acao: Acao; ocupado: boolean; onSalvar: (patch: Pick<Acao, 'descricao' | 'responsavel' | 'prazo' | 'status'>) => void; onExcluir: () => void;
}) {
  const [descricao, setDescricao] = useState(acao.descricao);
  const [responsavel, setResponsavel] = useState(acao.responsavel ?? '');
  const [prazo, setPrazo] = useState(acao.prazo ?? '');
  const [status, setStatus] = useState(acao.status);
  const mudou = descricao !== acao.descricao || responsavel !== (acao.responsavel ?? '') || prazo !== (acao.prazo ?? '') || status !== acao.status;
  return (
    <li className="p-3 space-y-2" data-testid={`acao-${acao.id}`}>
      <textarea value={descricao} onChange={e => setDescricao(e.target.value)} rows={3} className={`${INPUT} w-full`} aria-label="Ação (primeira linha = a ação; linhas seguintes viram itens)" data-testid={`acao-desc-${acao.id}`} />
      <div className="flex flex-wrap items-center gap-2">
        <input value={responsavel} onChange={e => setResponsavel(e.target.value)} placeholder="Responsável" aria-label="Responsável" className={`${INPUT} w-44`} />
        <input type="date" value={prazo} onChange={e => setPrazo(e.target.value)} aria-label="Prazo" className={INPUT} />
        <select value={status} onChange={e => setStatus(e.target.value as Acao['status'])} aria-label="Situação" className={INPUT} data-testid={`acao-status-${acao.id}`}><option value="Aberta">Aberta</option><option value="Concluída">Concluída</option></select>
        <div className="ml-auto flex gap-2">
          <button type="button" onClick={() => onExcluir()} disabled={ocupado} className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-50" aria-label="Excluir ação"><Trash2 className="w-3.5 h-3.5" /></button>
          <button type="button" onClick={() => onSalvar({ descricao: descricao.trim(), responsavel: responsavel.trim() || null, prazo: prazo || null, status })} disabled={!mudou || ocupado || !descricao.trim()} className={BTN_PRIMARIO} data-testid={`acao-salvar-${acao.id}`}>
            {ocupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}Salvar ação
          </button>
        </div>
      </div>
    </li>
  );
}

export default function EmergenciaSimuladosScreen({ onToast }: PropsTela) {
  const [hoje] = useState(() => hojeSP());
  const { dados, carregando, erro, versao, carregar } = useCarga(ler, VAZIO);
  const { simulados, cenarios, brigadistas, presencas, anexos, acoes } = dados;

  const [abaTela, setAbaTela] = useState<AbaTela>('simulados');
  const [anoSel, setAnoSel] = useState<number | null>(null);
  const [unidade, setUnidade] = useState<UnidadeSimulado | 'todas'>('todas');
  const [filtroStatus, setFiltroStatus] = useState<StatusSimulado | 'todos'>('todos');
  const [unidadeCob, setUnidadeCob] = useState<Unidade>('Macaé');

  const [modal, setModal] = useState<{ simulado: Simulado | null } | null>(null);
  const [aba, setAba] = useState<AbaModal>('dados');
  const [f, setF] = useState<FormSimulado>(formVazio('Macaé'));
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);
  const [salvandoPresenca, setSalvandoPresenca] = useState(false);
  const [ocupadoAcao, setOcupadoAcao] = useState<string | null>(null);

  const anos = useMemo(() => anosComEventos([], simulados, hoje), [simulados, hoje]);
  const ano = anoSel !== null && anos.includes(anoSel) ? anoSel : (anos.includes(Number(hoje.slice(0, 4))) ? Number(hoje.slice(0, 4)) : anos[anos.length - 1]);
  const doAno = useMemo(() => simulados.filter(s => { const d = dataDoSimulado(s); return d && anoDe(d) === ano; }).sort((a, b) => dataDoSimulado(a).localeCompare(dataDoSimulado(b)) || a.unidade.localeCompare(b.unidade)), [simulados, ano]);
  const filtrados = useMemo(() => doAno.filter(s => (unidade === 'todas' || s.unidade === unidade || (s.unidade === 'Macaé e Rio das Ostras' && unidade !== 'Macaé e Rio das Ostras')) && (filtroStatus === 'todos' || s.status === filtroStatus)), [doAno, unidade, filtroStatus]);

  const acoesPor = useMemo(() => { const m = new Map<string, Acao[]>(); for (const a of acoes) m.set(a.simulado_id, [...(m.get(a.simulado_id) ?? []), a]); return m; }, [acoes]);
  const anexosDe = (id: string) => anexos.filter(a => a.simulado_id === id);
  const cobertura = useMemo(() => calcularCobertura(cenarios, simulados, hoje), [cenarios, simulados, hoje]);
  const resumoCob = useMemo(() => {
    const c: Record<SituacaoCobertura, number> = { 'Em dia': 0, 'Vence em breve': 0, Vencido: 0, 'Sem registro': 0 };
    for (const x of cobertura) c[x.situacao]++;
    return c;
  }, [cobertura]);

  const resumo = useMemo(() => {
    const validos = doAno.filter(s => s.status !== 'Cancelado');
    return {
      feitos: validos.filter(s => s.status === 'Realizado').length,
      aFazer: validos.filter(s => s.status === 'Planejado').length,
      acoesAbertas: simulados.reduce((n, s) => n + (acoesPor.get(s.id) ?? []).filter(a => a.status === 'Aberta').length, 0),
    };
  }, [doAno, simulados, acoesPor]);

  const simuladoAberto = modal?.simulado ? (simulados.find(s => s.id === modal.simulado?.id) ?? modal.simulado) : null;
  const abrir = (s: Simulado | null) => {
    setErroModal(null); setAba('dados');
    setF(s ? formDe(s) : formVazio(unidade === 'todas' ? 'Macaé' : unidade));
    setModal({ simulado: s });
  };
  const fechar = () => { setModal(null); setErroModal(null); };
  const set = <K extends keyof FormSimulado>(k: K, v: FormSimulado[K]) => setF(p => ({ ...p, [k]: v }));
  const mudarStatus = (s: StatusSimulado) => setF(p => ({ ...p, status: s, data_realizada: s === 'Realizado' && !p.data_realizada ? (p.data_prevista || hoje) : p.data_realizada }));
  const unidadesDoForm: Unidade[] = f.unidade === 'Macaé e Rio das Ostras' ? UNIDADES : [f.unidade];
  const cenariosDoForm = cenarios.filter(c => c.ativo && unidadesDoForm.includes(c.unidade));
  const alternarCenario = (id: string) => setF(p => ({ ...p, cenario_ids: p.cenario_ids.includes(id) ? p.cenario_ids.filter(x => x !== id) : [...p.cenario_ids, id] }));
  const mudarCron = (i: number, patch: Partial<ItemCronologia>) => setF(p => ({ ...p, cronologia: p.cronologia.map((c, j) => (j === i ? { ...c, ...patch } : c)) }));

  const problema = validarSimulado(f);
  const tempoCalculado = tempoTotalSimulado(f.cronologia.filter(c => horaValida(c.hora.trim())).map(c => ({ hora: c.hora.trim(), texto: c.texto })), null);

  const salvar = async () => {
    if (!supabase || !modal || problema) return;
    setSalvando(true); setErroModal(null);
    try {
      const idsValidos = new Set(cenarios.filter(c => unidadesDoForm.includes(c.unidade)).map(c => c.id));
      const payload = {
        unidade: f.unidade, tema: f.tema.trim(), titulo: f.titulo.trim() || null, cenario_ids: f.cenario_ids.filter(id => idsValidos.has(id)),
        data_prevista: f.data_prevista || null, data_realizada: f.data_realizada || null, local_evento: f.local_evento.trim() || null,
        responsavel: f.responsavel.trim(), cargo_responsavel: f.cargo_responsavel.trim() || PADRAO_SIMULADO.cargo, equipes_avaliadas: f.equipes_avaliadas.trim() || null,
        objetivos: f.objetivos.trim() || null,
        cronologia: f.cronologia.filter(c => c.hora.trim() && c.texto.trim()).map(c => ({ hora: c.hora.trim(), texto: c.texto.trim() })),
        tempo_total_min: f.tempo_total ? Number(f.tempo_total) : null, nota_tempo: f.nota_tempo.trim() || null,
        observacoes: f.observacoes.trim() || null, conclusao: f.conclusao.trim() || null, status: f.status, notas: f.notas.trim() || null,
      };
      const existente = modal.simulado;
      const { data, error } = existente
        ? await supabase.from('emerg_simulados').update(payload).eq('id', existente.id).select('*').single()
        : await supabase.from('emerg_simulados').insert(payload).select('*').single();
      if (error) throw error;
      await carregar();
      onToast?.(existente ? 'Simulado atualizado.' : 'Simulado criado.', 'success');
      if (!existente && data) setModal({ simulado: normalizarSimulado(data as Record<string, unknown>) });
    } catch (e) {
      setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    const s = modal?.simulado;
    if (!s || !supabase) return;
    const extra = [(acoesPor.get(s.id) ?? []).length ? `${(acoesPor.get(s.id) ?? []).length} ações` : '', anexosDe(s.id).length ? `${anexosDe(s.id).length} arquivos` : '', presencas.some(p => p.simulado_id === s.id) ? 'as presenças' : ''].filter(Boolean).join(', ');
    if (!window.confirm(`Excluir o simulado ${s.tema} de ${dataBR(dataDoSimulado(s))} (${s.unidade})${extra ? ` junto com ${extra}` : ''}? Isso não dá para desfazer. Se ele não aconteceu, prefira marcá-lo como Cancelado.`)) return;
    setSalvando(true); setErroModal(null);
    try {
      const { error } = await supabase.from('emerg_simulados').delete().eq('id', s.id);
      if (error) throw error;
      await carregar();
      onToast?.('Simulado excluído.', 'success');
      fechar();
    } catch (e) {
      setErroModal(`Não foi possível excluir: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const executarAcao = async (chave: string, fn: () => PromiseLike<{ error: { message: string } | null }>, ok?: string) => {
    setOcupadoAcao(chave);
    try {
      const { error } = await fn();
      if (error) throw error;
      await carregar();
      if (ok) onToast?.(ok, 'success');
    } catch (e) {
      await carregar();
      onToast?.(`Não foi possível salvar: ${msgErro(e)}`, 'error');
    } finally {
      setOcupadoAcao(null);
    }
  };
  const novaAcao = () => {
    const s = simuladoAberto;
    if (!supabase || !s) return;
    const ordem = (acoesPor.get(s.id) ?? []).reduce((n, a) => Math.max(n, a.ordem), 0) + 1;
    void executarAcao('nova', () => supabase!.from('emerg_acoes').insert({ simulado_id: s.id, descricao: 'Nova ação — descreva aqui', ordem }), 'Ação incluída: descreva e salve.');
  };
  const salvarAcao = (a: Acao, patch: Pick<Acao, 'descricao' | 'responsavel' | 'prazo' | 'status'>) => {
    if (!supabase) return;
    const concluida_em = patch.status === 'Concluída' ? (a.concluida_em ?? hoje) : null;
    void executarAcao(a.id, () => supabase!.from('emerg_acoes').update({ ...patch, concluida_em }).eq('id', a.id), 'Ação salva.');
  };
  const excluirAcao = (a: Acao) => {
    if (!supabase || !window.confirm(`Excluir a ação “${partesAcao(a.descricao).titulo.slice(0, 60)}”?`)) return;
    void executarAcao(a.id, () => supabase!.from('emerg_acoes').delete().eq('id', a.id), 'Ação excluída.');
  };

  const salvarPresenca = async (marc: Record<string, '' | 'Presente' | 'Ausente' | 'Férias' | 'Justificado'>) => {
    const s = simuladoAberto;
    if (!supabase || !s) return;
    setSalvandoPresenca(true);
    try {
      const unidades = s.unidade === 'Macaé e Rio das Ostras' ? UNIDADES : [s.unidade];
      const daUnidade = brigadistas.filter(b => unidades.includes(b.unidade));
      await salvarPresencasEvento(supabase, { tipo: 'simulado', id: s.id }, new Set(daUnidade.map(b => b.id)), presencas.filter(p => p.simulado_id === s.id), marc);
      await carregar();
      onToast?.('Presença salva.', 'success');
    } catch (e) {
      await carregar();
      onToast?.(`Não foi possível salvar a presença: ${msgErro(e)}`, 'error');
    } finally {
      setSalvandoPresenca(false);
    }
  };

  const imprimirRelatorio = (s: Simulado) => {
    const pw = window.open('', '_blank');
    if (!pw) { onToast?.('Permita pop-ups para imprimir o relatório.', 'error'); return; }
    const fotos = anexosDe(s.id).filter(a => a.tipo === 'Foto' && ehImagem(a.nome)).map(a => ({ url: a.url, nome: a.nome }));
    pw.document.write(montarRelatorioSimuladoHtml({ simulado: s, acoes: acoesPor.get(s.id) ?? [], fotos, origem: window.location.origin }));
    pw.document.close();
  };

  const cobDaUnidade = cobertura.filter(c => c.cenario.unidade === unidadeCob);
  const tempoInformado = f.tempo_total ? Number(f.tempo_total) : null;

  return (
    <div className="p-4 sm:p-6 space-y-4" data-testid="emerg-simulados-screen">
      <CabecalhoTela titulo="Simulados de Emergência" sub={`Calendário, relatório no modelo da Brigada e cobertura dos cenários do PECIP · ${ano}`}>
        {abaTela === 'simulados' && anos.length > 1 && (
          <select value={ano} onChange={e => setAnoSel(Number(e.target.value))} className={INPUT} aria-label="Ano" data-testid="sel-ano">{anos.map(a => <option key={a} value={a}>{a}</option>)}</select>
        )}
        <BotaoAtualizar carregando={carregando} onClick={() => void carregar()} />
        <button type="button" onClick={() => abrir(null)} className={BTN_PRIMARIO} data-testid="btn-novo-simulado"><Plus className="w-3.5 h-3.5" />Novo simulado</button>
      </CabecalhoTela>

      <div className="flex gap-1 border-b border-slate-200 overflow-x-auto" role="tablist">
        {([['simulados', 'Simulados', ListChecks, doAno.length], ['cobertura', 'Cobertura de cenários', ShieldCheck, cobertura.length]] as const).map(([id, rotulo, Icone, n]) => (
          <button key={id} type="button" role="tab" aria-selected={abaTela === id} data-testid={`aba-${id}`} onClick={() => setAbaTela(id)}
            className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px whitespace-nowrap ${abaTela === id ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            <Icone className="w-3.5 h-3.5" />{rotulo}<span className={`px-1.5 py-0.5 rounded-full text-[10px] ${abaTela === id ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{n}</span>
          </button>
        ))}
      </div>

      {carregando && simulados.length === 0 && !erro ? <Carregando texto="Carregando os simulados…" />
        : erro && simulados.length === 0 ? <FalhaCarga erro={erro} />
        : abaTela === 'simulados' ? (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Tile id="feitos" rotulo={`Realizados em ${ano}`} valor={resumo.feitos} sub="com relatório ou data de realização" classes={TILE_VERDE} />
              <Tile id="afazer" rotulo="A realizar" valor={resumo.aFazer} sub={resumo.aFazer ? 'planejados no calendário' : 'nada planejado'} classes={TILE_NEUTRO} />
              <Tile id="acoes" rotulo="Ações abertas" valor={resumo.acoesAbertas} sub="melhorias que saíram dos simulados" classes={resumo.acoesAbertas ? TILE_ALERTA : TILE_NEUTRO} />
              <Tile id="cenarios" rotulo="Cenários em dia" valor={`${resumoCob['Em dia'] + resumoCob['Vence em breve']}/${cobertura.length}`} sub={`treinados nos últimos ${ANOS_COBERTURA} anos`} classes={TILE_NEUTRO} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Pills valor={unidade} onChange={setUnidade} rotulo="Filtrar por unidade" prefixo="un" opcoes={[{ valor: 'todas', rotulo: 'Todas as unidades' }, ...UNIDADES_SIMULADO.map(u => ({ valor: u, rotulo: u }))]} />
              <Pills valor={filtroStatus} onChange={setFiltroStatus} rotulo="Filtrar por situação" prefixo="st" escuro opcoes={[{ valor: 'todos', rotulo: 'Todos' }, ...STATUS_SIMULADO.map(s => ({ valor: s, rotulo: s }))]} />
            </div>
            {doAno.length === 0 ? <Vazio testid="sem-simulados">Nenhum simulado em {ano}. Use “Novo simulado” ou gere o plano do ano em Cronograma.</Vazio>
              : filtrados.length === 0 ? <Vazio testid="sem-resultado">Nenhum simulado neste filtro.</Vazio> : (
                <ul className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100" data-testid="lista-simulados">
                  {filtrados.map(s => {
                    const d = dataDoSimulado(s);
                    const total = tempoTotalSimulado(s.cronologia, s.tempo_total_min);
                    const abertas = (acoesPor.get(s.id) ?? []).filter(a => a.status === 'Aberta').length;
                    const atrasado = s.status === 'Planejado' && d < hoje;
                    return (
                      <li key={s.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 hover:bg-slate-50" data-testid={`simulado-${s.tema}-${d}`}>
                        <div className="w-[78px] shrink-0">
                          <p className="text-xs font-bold text-slate-800">{dataBR(d).slice(0, 5)}<span className="text-slate-400 font-normal">/{dataBR(d).slice(8)}</span></p>
                          <p className="text-[11px] text-slate-400">{nomeDiaSemana(d).replace('-feira', '')}</p>
                        </div>
                        <SeloUnidade unidade={s.unidade} />
                        <div className="flex-1 min-w-[200px]">
                          <p className="text-xs font-semibold text-slate-700">{s.tema}</p>
                          <p className="text-[11px] text-slate-400 truncate" title={s.titulo ?? ''}>{s.titulo ?? 'Sem descrição do evento'}</p>
                          {s.data_realizada && s.data_prevista && s.data_realizada !== s.data_prevista && <p className="text-[10px] text-slate-400">previsto para {dataBR(s.data_prevista)}</p>}
                        </div>
                        {total !== null && <span className="text-[11px] text-slate-500 whitespace-nowrap flex items-center gap-1" title="Tempo total do exercício"><Timer className="w-3 h-3" />{total} min</span>}
                        <span className="text-[11px] text-slate-500 whitespace-nowrap flex items-center gap-1" title="Arquivos guardados"><Paperclip className="w-3 h-3" />{anexosDe(s.id).length}</span>
                        {abertas > 0 && <Selo classes="bg-amber-100 text-amber-700" title="Ações abertas">{abertas} {abertas === 1 ? 'ação' : 'ações'}</Selo>}
                        <Selo classes={atrasado ? 'bg-amber-100 text-amber-700' : COR_EVENTO[s.status]}>{atrasado ? 'Atrasado' : s.status}</Selo>
                        <div className="flex shrink-0">
                          <button type="button" onClick={() => imprimirRelatorio(s)} className={BTN_ICONE} title="Imprimir o relatório" aria-label="Imprimir o relatório" data-testid={`imprimir-${s.tema}-${d}`}><Printer className="w-4 h-4" /></button>
                          <button type="button" onClick={() => abrir(s)} className={BTN_ICONE} title="Abrir o simulado" aria-label="Abrir o simulado" data-testid={`editar-${s.tema}-${d}`}><Pencil className="w-4 h-4" /></button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              )}
          </div>
        ) : (
          <div className="space-y-4" data-testid="painel-cobertura">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Tile id="cob-emdia" rotulo="Em dia" valor={resumoCob['Em dia']} sub={`treinados há menos de ${ANOS_COBERTURA} anos`} classes={TILE_VERDE} />
              <Tile id="cob-breve" rotulo="Vencem em 90 dias" valor={resumoCob['Vence em breve']} sub="programar o simulado" classes={resumoCob['Vence em breve'] ? TILE_ALERTA : TILE_NEUTRO} />
              <Tile id="cob-vencido" rotulo="Vencidos" valor={resumoCob.Vencido} sub={`mais de ${ANOS_COBERTURA} anos sem treino`} classes={resumoCob.Vencido ? TILE_PERIGO : TILE_NEUTRO} />
              <Tile id="cob-sem" rotulo="Sem registro" valor={resumoCob['Sem registro']} sub="nenhum simulado ligado ao cenário" classes={TILE_NEUTRO} />
            </div>
            <p className="text-[11px] text-slate-500">Regra do PECIP: cada cenário precisa ser treinado em, no máximo, {ANOS_COBERTURA} anos. Cada simulado indica, na aba “Dados”, quais cenários ele exercita. Simulados de antes de 2026 ainda não estão no sistema: cenários treinados antes aparecem como “Sem registro” até serem lançados.</p>
            <Pills valor={unidadeCob} onChange={setUnidadeCob} rotulo="Unidade" prefixo="cob-un" opcoes={UNIDADES.map(u => ({ valor: u, rotulo: u, n: cobertura.filter(c => c.cenario.unidade === u).length }))} />
            <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs" data-testid="tabela-cobertura">
                <thead><tr className="text-left text-[10px] uppercase tracking-wide text-slate-500 border-b border-slate-100">
                  <th className="px-4 py-2.5 font-bold">Cenário</th><th className="px-3 py-2.5 font-bold">Último treino</th><th className="px-3 py-2.5 font-bold">Vence em</th><th className="px-3 py-2.5 font-bold">Próximo planejado</th><th className="px-3 py-2.5 font-bold">Situação</th>
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {cobDaUnidade.map(c => (
                    <tr key={c.cenario.id} data-testid={`cenario-${c.cenario.ordem}`}>
                      <td className="px-4 py-2 text-slate-700 font-medium">{c.cenario.nome}</td>
                      <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{c.ultimo ? dataBR(c.ultimo) : '—'}</td>
                      <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{c.vence ? dataBR(c.vence) : '—'}</td>
                      <td className="px-3 py-2 text-slate-600 whitespace-nowrap">{c.proximo ? dataBR(c.proximo) : '—'}</td>
                      <td className="px-3 py-2"><Selo classes={COR_COBERTURA[c.situacao]}>{c.situacao}</Selo></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {hoje && <p className="text-[10px] text-slate-400">Vencimento = data do último simulado realizado + {ANOS_COBERTURA} anos (ex.: {dataBR('2026-03-27')} → {dataBR(somarAnos('2026-03-27', ANOS_COBERTURA))}).</p>}
          </div>
        )}

      {modal && (
        <Modal key={`${simuladoAberto?.id ?? 'novo'}`} testid="modal-simulado" titulo={simuladoAberto ? `Simulado — ${simuladoAberto.tema}` : 'Novo simulado'}
          subtitulo={simuladoAberto ? `${simuladoAberto.unidade} · ${dataBR(dataDoSimulado(simuladoAberto))} · ${nomeDiaSemana(dataDoSimulado(simuladoAberto))}` : 'Preencha o tema e a data; depois da criação você completa o exercício, as ações, a presença e os arquivos.'}
          onClose={fechar} onSubmit={() => void salvar()} podeSalvar={!problema} salvando={salvando} erro={erroModal} largura="max-w-4xl" semSalvar={aba === 'acoes' || aba === 'presenca' || aba === 'arquivos'}
          rodapeEsquerda={simuladoAberto && (aba === 'dados' || aba === 'exercicio' || aba === 'texto') ? <BotaoExcluir onClick={() => void excluir()} disabled={salvando} rotulo="Excluir simulado" testid="btn-excluir-simulado" /> : undefined}>
          {simuladoAberto && (
            <div className="flex gap-1 border-b border-slate-200 -mt-1 overflow-x-auto" role="tablist">
              {([['dados', 'Dados'], ['exercicio', 'Exercício'], ['texto', 'Observações e conclusão'], ['acoes', `Ações (${(acoesPor.get(simuladoAberto.id) ?? []).length})`], ['presenca', 'Presença'], ['arquivos', `Relatório e fotos (${anexosDe(simuladoAberto.id).length})`]] as Array<[AbaModal, string]>).map(([id, rotulo]) => (
                <button key={id} type="button" role="tab" aria-selected={aba === id} data-testid={`aba-modal-${id}`} onClick={() => setAba(id)}
                  className={`shrink-0 px-3.5 py-2 text-xs font-semibold border-b-2 -mb-px whitespace-nowrap ${aba === id ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>{rotulo}</button>
              ))}
            </div>
          )}
          {!simuladoAberto && (
            <div className="flex gap-1 border-b border-slate-200 -mt-1" role="tablist">
              {([['dados', 'Dados'], ['exercicio', 'Exercício'], ['texto', 'Observações e conclusão']] as Array<[AbaModal, string]>).map(([id, rotulo]) => (
                <button key={id} type="button" role="tab" aria-selected={aba === id} data-testid={`aba-modal-${id}`} onClick={() => setAba(id)}
                  className={`px-3.5 py-2 text-xs font-semibold border-b-2 -mb-px ${aba === id ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>{rotulo}</button>
              ))}
            </div>
          )}

          {aba === 'dados' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Rotulo texto="Unidade *">
                  <select value={f.unidade} onChange={e => set('unidade', e.target.value as UnidadeSimulado)} className={`${INPUT} w-full`} data-testid="f-unidade">{UNIDADES_SIMULADO.map(u => <option key={u} value={u}>{u}</option>)}</select>
                </Rotulo>
                <Rotulo texto="Tema *">
                  <input value={f.tema} onChange={e => set('tema', e.target.value)} list="temas-simulado" className={`${INPUT} w-full`} data-testid="f-tema" placeholder="NR 35, Incêndio…" />
                  <datalist id="temas-simulado">{TEMAS_SIMULADO.map(t => <option key={t} value={t} />)}</datalist>
                </Rotulo>
                <Rotulo texto="Data prevista"><input type="date" value={f.data_prevista} onChange={e => set('data_prevista', e.target.value)} className={`${INPUT} w-full`} data-testid="f-prevista" /></Rotulo>
                <Rotulo texto="Data realizada"><input type="date" value={f.data_realizada} onChange={e => set('data_realizada', e.target.value)} className={`${INPUT} w-full`} data-testid="f-realizada" /></Rotulo>
                <Rotulo texto="Situação">
                  <select value={f.status} onChange={e => mudarStatus(e.target.value as StatusSimulado)} className={`${INPUT} w-full`} data-testid="f-status">{STATUS_SIMULADO.map(s => <option key={s} value={s}>{s}</option>)}</select>
                </Rotulo>
                <Rotulo texto="Local do evento" className="col-span-2"><input value={f.local_evento} onChange={e => set('local_evento', e.target.value)} className={`${INPUT} w-full`} data-testid="f-local" placeholder="Área de Fracionamento…" /></Rotulo>
                <Rotulo texto="Equipes avaliadas"><input value={f.equipes_avaliadas} onChange={e => set('equipes_avaliadas', e.target.value)} className={`${INPUT} w-full`} data-testid="f-equipes" /></Rotulo>
                <Rotulo texto="Evento simulado (primeira frase do relatório)" className="col-span-2 sm:col-span-4"><input value={f.titulo} onChange={e => set('titulo', e.target.value)} className={`${INPUT} w-full`} data-testid="f-titulo" placeholder="Queda do colaborador durante…" /></Rotulo>
                <Rotulo texto="Responsável *" className="col-span-2"><input value={f.responsavel} onChange={e => set('responsavel', e.target.value)} className={`${INPUT} w-full`} data-testid="f-responsavel" /></Rotulo>
                <Rotulo texto="Cargo" className="col-span-2"><input value={f.cargo_responsavel} onChange={e => set('cargo_responsavel', e.target.value)} className={`${INPUT} w-full`} data-testid="f-cargo" /></Rotulo>
                <Rotulo texto="Objetivos (um por linha)" className="col-span-2 sm:col-span-4"><textarea value={f.objetivos} onChange={e => set('objetivos', e.target.value)} rows={3} className={`${INPUT} w-full`} data-testid="f-objetivos" /></Rotulo>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-600">Cenários do PECIP que este simulado exercita <span className="font-normal text-slate-400">({f.cenario_ids.filter(id => cenariosDoForm.some(c => c.id === id)).length} marcados)</span></p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-1 border border-slate-200 rounded-xl p-3 max-h-56 overflow-y-auto" data-testid="f-cenarios">
                  {unidadesDoForm.map(u => (
                    <div key={u} className="space-y-1 min-w-0">
                      {unidadesDoForm.length > 1 && <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 pt-1">{u}</p>}
                      {cenariosDoForm.filter(c => c.unidade === u).map(c => (
                        <label key={c.id} className="flex items-start gap-2 text-[11px] text-slate-700 cursor-pointer">
                          <input type="checkbox" checked={f.cenario_ids.includes(c.id)} onChange={() => alternarCenario(c.id)} className="mt-0.5 accent-emerald-600" data-testid={`f-cenario-${c.unidade}-${c.ordem}`} />
                          <span>{c.nome}</span>
                        </label>
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <Rotulo texto="Anotações internas (não saem no relatório)"><input value={f.notas} onChange={e => set('notas', e.target.value)} className={`${INPUT} w-full`} data-testid="f-notas" /></Rotulo>
              {problema && <p className="text-[11px] text-amber-700" data-testid="aviso-validacao">{problema}</p>}
              {simuladoAberto && <button type="button" onClick={() => imprimirRelatorio(simuladoAberto)} className={BTN_SECUNDARIO} data-testid="btn-imprimir-relatorio"><Printer className="w-3.5 h-3.5" />Imprimir o relatório (dados já salvos)</button>}
            </div>
          )}

          {aba === 'exercicio' && (
            <div className="space-y-3" data-testid="aba-exercicio">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-slate-500">Hora e o que aconteceu, na ordem do exercício (formato HH:MM).</p>
                <button type="button" onClick={() => setF(p => ({ ...p, cronologia: [...p.cronologia, { hora: '', texto: '' }] }))} className={BTN_SECUNDARIO} data-testid="cron-add"><Plus className="w-3.5 h-3.5" />Incluir linha</button>
              </div>
              {f.cronologia.length === 0 ? <p className="text-[11px] text-slate-400 border border-dashed border-slate-200 rounded-lg px-3 py-4 text-center">Nenhuma linha ainda.</p> : (
                <ul className="space-y-1.5" data-testid="cron-lista">
                  {f.cronologia.map((c, i) => (
                    <li key={i} className="flex items-start gap-2">
                      <input value={c.hora} onChange={e => mudarCron(i, { hora: e.target.value })} placeholder="14:00" inputMode="numeric" maxLength={5} aria-label={`Hora da linha ${i + 1}`} className={`${INPUT} w-[72px] text-center ${c.hora && !horaValida(c.hora.trim()) ? 'border-red-400' : ''}`} data-testid={`cron-hora-${i}`} />
                      <textarea value={c.texto} onChange={e => mudarCron(i, { texto: e.target.value })} rows={1} aria-label={`Descrição da linha ${i + 1}`} className={`${INPUT} flex-1 min-w-0`} data-testid={`cron-texto-${i}`} />
                      <button type="button" onClick={() => setF(p => ({ ...p, cronologia: p.cronologia.filter((_, j) => j !== i) }))} className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" aria-label={`Remover a linha ${i + 1}`}><Trash2 className="w-3.5 h-3.5" /></button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-[180px_1fr] gap-3">
                <Rotulo texto="Tempo total (min)">
                  <input value={f.tempo_total} onChange={e => set('tempo_total', e.target.value)} inputMode="numeric" className={`${INPUT} w-full`} data-testid="f-tempo" placeholder={tempoCalculado !== null ? String(tempoCalculado) : 'automático'} />
                  <span className="block text-[10px] text-slate-400 mt-0.5" data-testid="tempo-resumo">{tempoInformado !== null ? formatarMinutos(tempoInformado) : tempoCalculado !== null ? `${formatarMinutos(tempoCalculado)} (da primeira à última hora)` : 'precisa de ao menos 2 horários'}</span>
                </Rotulo>
                <Rotulo texto="Nota abaixo do tempo (ambulância, contrato…)"><textarea value={f.nota_tempo} onChange={e => set('nota_tempo', e.target.value)} rows={2} className={`${INPUT} w-full`} data-testid="f-nota-tempo" /></Rotulo>
              </div>
              {problema && <p className="text-[11px] text-amber-700">{problema}</p>}
            </div>
          )}

          {aba === 'texto' && (
            <div className="space-y-3">
              <Rotulo texto="Observações — “## Título” abre um bloco e cada linha seguinte é um ponto">
                <textarea value={f.observacoes} onChange={e => set('observacoes', e.target.value)} rows={10} className={`${INPUT} w-full font-mono`} data-testid="f-observacoes" placeholder={'## Acionamento da Equipe de Emergência\n- O colaborador realizou o acionamento correto.'} />
              </Rotulo>
              <Rotulo texto="Conclusão (um parágrafo por linha)"><textarea value={f.conclusao} onChange={e => set('conclusao', e.target.value)} rows={5} className={`${INPUT} w-full`} data-testid="f-conclusao" /></Rotulo>
              {problema && <p className="text-[11px] text-amber-700">{problema}</p>}
            </div>
          )}

          {aba === 'acoes' && simuladoAberto && (
            <div className="space-y-3" data-testid="aba-acoes">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[11px] text-slate-500">Melhorias que saíram do simulado. A primeira linha é a ação; as linhas seguintes viram uma lista no relatório.</p>
                <button type="button" onClick={novaAcao} disabled={ocupadoAcao !== null} className={BTN_SECUNDARIO} data-testid="acao-nova"><Plus className="w-3.5 h-3.5" />Nova ação</button>
              </div>
              {(acoesPor.get(simuladoAberto.id) ?? []).length === 0 ? <p className="text-[11px] text-slate-400 border border-dashed border-slate-200 rounded-lg px-3 py-4 text-center">Nenhuma ação registrada.</p> : (
                <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
                  {(acoesPor.get(simuladoAberto.id) ?? []).map(a => <LinhaAcao key={`${a.id}-${versao}`} acao={a} ocupado={ocupadoAcao === a.id} onSalvar={p => salvarAcao(a, p)} onExcluir={() => excluirAcao(a)} />)}
                </ul>
              )}
            </div>
          )}

          {aba === 'presenca' && simuladoAberto && (
            <PainelPresencaEvento key={`${simuladoAberto.id}-${versao}`}
              brigadistas={brigadistas.filter(b => (simuladoAberto.unidade === 'Macaé e Rio das Ostras' ? true : b.unidade === simuladoAberto.unidade))}
              presencas={presencas.filter(p => p.simulado_id === simuladoAberto.id)} salvando={salvandoPresenca} bloqueado={simuladoAberto.status === 'Cancelado'} onSalvar={m => void salvarPresenca(m)} />
          )}

          {aba === 'arquivos' && simuladoAberto && (
            <PainelAnexos titulo="Relatório do simulado, fotos e documentos" anexos={anexosDe(simuladoAberto.id)} tipos={['Relatório', 'Foto', 'Documento']} tipoPadrao="Relatório"
              vinculo={{ reuniao_id: null, simulado_id: simuladoAberto.id }} pasta="simulados" onAlterado={carregar} onToast={onToast}
              ajuda="O relatório em PowerPoint/PDF e as fotos do exercício (as imagens do tipo Foto saem no “Registro do Simulado” do relatório impresso)." />
          )}
        </Modal>
      )}
    </div>
  );
}
