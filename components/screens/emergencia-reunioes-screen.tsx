'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Printer, Pencil, FileText, Users, CalendarClock, Paperclip } from 'lucide-react';
import { supabase, hojeSP } from '@/lib/supabase';
import {
  UNIDADES, STATUS_REUNIAO, DADOS_UNIDADE, anosComEventos, anoDe, dataBR, nomeDiaSemana, diaMes, horaCurta, horaValida, dataDaReuniao,
  textoAta, tituloAta, montarAtasHtml, linhasDe,
  type Unidade, type Reuniao, type StatusReuniao, type EntradaAta,
} from '@/lib/emergencia';
import {
  useCarga, lerReunioes, lerBrigadistas, lerPresencas, lerAnexos, salvarPresencasEvento, normalizarReuniao, msgErro,
} from './emergencia-dados';
import {
  INPUT, BTN_PRIMARIO, BTN_SECUNDARIO, BTN_ICONE, Tile, TILE_NEUTRO, TILE_VERDE, TILE_AZUL, TILE_ALERTA, Selo, SeloUnidade, Rotulo, Vazio, Carregando, FalhaCarga,
  BotaoAtualizar, CabecalhoTela, Pills, Modal, BotaoExcluir, PainelPresencaEvento, PainelAnexos, COR_EVENTO, type PropsTela,
} from './emergencia-ui';
import { LinkArquivo } from '@/components/arquivos';

// SMS › Gestão de Emergência › Reuniões da Brigada: calendário das reuniões (previsto x realizado), pauta, ata no modelo da Brigada
// para imprimir, presença dos brigadistas e a ata assinada digitalizada. Plano próprio: não altera a Matriz nem o Score.

async function ler(db: NonNullable<typeof supabase>) {
  const [reunioes, brigadistas, presencas, anexos] = await Promise.all([lerReunioes(db), lerBrigadistas(db), lerPresencas(db), lerAnexos(db)]);
  return { reunioes, brigadistas, presencas, anexos };
}
const VAZIO = { reunioes: [] as Reuniao[], brigadistas: [], presencas: [], anexos: [] } as Awaited<ReturnType<typeof ler>>;

const NOME_STATUS: Record<StatusReuniao, 'Planejado' | 'Realizado' | 'Cancelado'> = { Planejada: 'Planejado', Realizada: 'Realizado', Cancelada: 'Cancelado' };

interface FormReuniao {
  unidade: Unidade; data_prevista: string; data_realizada: string; hora_inicio: string; hora_fim: string; local: string;
  numero_ata: string; ordem_plano: string; status: StatusReuniao; pauta: string; relato: string; observacoes: string;
}
const formVazio = (unidade: Unidade): FormReuniao => ({
  unidade, data_prevista: '', data_realizada: '', hora_inicio: '', hora_fim: '', local: `Site de ${DADOS_UNIDADE[unidade].cidade}`,
  numero_ata: '', ordem_plano: '', status: 'Planejada', pauta: '', relato: '', observacoes: '',
});
const formDe = (r: Reuniao): FormReuniao => ({
  unidade: r.unidade, data_prevista: r.data_prevista ?? '', data_realizada: r.data_realizada ?? '', hora_inicio: horaCurta(r.hora_inicio), hora_fim: horaCurta(r.hora_fim),
  local: r.local ?? '', numero_ata: r.numero_ata?.toString() ?? '', ordem_plano: r.ordem_plano?.toString() ?? '', status: r.status,
  pauta: r.pauta ?? '', relato: r.relato ?? '', observacoes: r.observacoes ?? '',
});

/** Mensagem do primeiro problema do formulário; null se estiver tudo certo. */
function validarReuniao(f: FormReuniao): string | null {
  if (!f.data_prevista && !f.data_realizada) return 'Informe a data prevista ou a data em que a reunião aconteceu.';
  if (f.status === 'Realizada' && !f.data_realizada) return 'Para marcar como Realizada, informe a data em que a reunião aconteceu.';
  if (f.hora_inicio && !horaValida(f.hora_inicio)) return 'Hora de início inválida (use HH:MM).';
  if (f.hora_fim && !horaValida(f.hora_fim)) return 'Hora de término inválida (use HH:MM).';
  if (f.hora_inicio && f.hora_fim && f.hora_fim <= f.hora_inicio) return 'A hora de término precisa ser depois da hora de início.';
  if (f.numero_ata && !(Number.isInteger(Number(f.numero_ata)) && Number(f.numero_ata) >= 1 && Number(f.numero_ata) <= 999)) return 'O número da ata vai de 1 a 999.';
  if (f.ordem_plano && !(Number.isInteger(Number(f.ordem_plano)) && Number(f.ordem_plano) >= 1 && Number(f.ordem_plano) <= 60)) return 'O número no plano vai de 1 a 60.';
  return null;
}

type AbaModal = 'dados' | 'presenca' | 'arquivos';

export default function EmergenciaReunioesScreen({ onToast }: PropsTela) {
  const [hoje] = useState(() => hojeSP());
  const { dados, carregando, erro, versao, carregar } = useCarga(ler, VAZIO);
  const { reunioes, brigadistas, presencas, anexos } = dados;

  const [anoSel, setAnoSel] = useState<number | null>(null);
  const [unidade, setUnidade] = useState<Unidade | 'todas'>('todas');
  const [filtroStatus, setFiltroStatus] = useState<StatusReuniao | 'todas'>('todas');

  const [modal, setModal] = useState<{ reuniao: Reuniao | null } | null>(null);
  const [aba, setAba] = useState<AbaModal>('dados');
  const [f, setF] = useState<FormReuniao>(formVazio('Macaé'));
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);
  const [salvandoPresenca, setSalvandoPresenca] = useState(false);

  const anos = useMemo(() => anosComEventos(reunioes, [], hoje), [reunioes, hoje]);
  const ano = anoSel !== null && anos.includes(anoSel) ? anoSel : (anos.includes(Number(hoje.slice(0, 4))) ? Number(hoje.slice(0, 4)) : anos[anos.length - 1]);
  const doAno = useMemo(() => reunioes.filter(r => { const d = dataDaReuniao(r); return d && anoDe(d) === ano; }).sort((a, b) => dataDaReuniao(a).localeCompare(dataDaReuniao(b)) || a.unidade.localeCompare(b.unidade)), [reunioes, ano]);
  const filtradas = useMemo(() => doAno.filter(r => (unidade === 'todas' || r.unidade === unidade) && (filtroStatus === 'todas' || r.status === filtroStatus)), [doAno, unidade, filtroStatus]);

  const resumo = useMemo(() => {
    const base = doAno.filter(r => (unidade === 'todas' || r.unidade === unidade) && r.status !== 'Cancelada');
    const feitas = base.filter(r => r.status === 'Realizada').length;
    const aFazer = base.filter(r => r.status === 'Planejada').length;
    const atrasadas = base.filter(r => r.status === 'Planejada' && dataDaReuniao(r) < hoje).length;
    const proxima = base.filter(r => r.status === 'Planejada' && dataDaReuniao(r) >= hoje).sort((a, b) => dataDaReuniao(a).localeCompare(dataDaReuniao(b)))[0] ?? null;
    return { feitas, aFazer, atrasadas, proxima };
  }, [doAno, unidade, hoje]);

  const presencasPorReuniao = useMemo(() => {
    const m = new Map<string, { presentes: number; total: number }>();
    for (const p of presencas) {
      if (!p.reuniao_id) continue;
      const c = m.get(p.reuniao_id) ?? { presentes: 0, total: 0 };
      c.total++; if (p.situacao === 'Presente') c.presentes++;
      m.set(p.reuniao_id, c);
    }
    return m;
  }, [presencas]);
  const anexosDe = (id: string) => anexos.filter(a => a.reuniao_id === id);
  const reuniaoAberta = modal?.reuniao ? (reunioes.find(r => r.id === modal.reuniao?.id) ?? modal.reuniao) : null;

  const abrir = (r: Reuniao | null) => {
    setErroModal(null); setAba('dados');
    setF(r ? formDe(r) : { ...formVazio(unidade === 'todas' ? 'Macaé' : unidade), data_prevista: '' });
    setModal({ reuniao: r });
  };
  const fechar = () => { setModal(null); setErroModal(null); };
  const set = <K extends keyof FormReuniao>(k: K, v: FormReuniao[K]) => setF(p => ({ ...p, [k]: v }));
  const mudarStatus = (s: StatusReuniao) => setF(p => ({ ...p, status: s, data_realizada: s === 'Realizada' && !p.data_realizada ? (p.data_prevista || hoje) : p.data_realizada }));
  const mudarUnidade = (u: Unidade) => setF(p => ({ ...p, unidade: u, local: !p.local || p.local === `Site de ${DADOS_UNIDADE[p.unidade].cidade}` ? `Site de ${DADOS_UNIDADE[u].cidade}` : p.local }));

  const problema = validarReuniao(f);

  const salvar = async () => {
    if (!supabase || !modal || problema) return;
    setSalvando(true); setErroModal(null);
    try {
      const payload = {
        unidade: f.unidade, data_prevista: f.data_prevista || null, data_realizada: f.data_realizada || null,
        hora_inicio: f.hora_inicio || null, hora_fim: f.hora_fim || null, local: f.local.trim() || null,
        numero_ata: f.numero_ata ? Number(f.numero_ata) : null, ordem_plano: f.ordem_plano ? Number(f.ordem_plano) : null,
        status: f.status, pauta: f.pauta.trim() || null, relato: f.relato.trim() || null, observacoes: f.observacoes.trim() || null,
      };
      const existente = modal.reuniao;
      const { data, error } = existente
        ? await supabase.from('emerg_reunioes').update(payload).eq('id', existente.id).select('id').single()
        : await supabase.from('emerg_reunioes').insert(payload).select('id').single();
      if (error) throw error;
      await carregar();
      onToast?.(existente ? 'Reunião atualizada.' : 'Reunião criada.', 'success');
      if (existente) fechar();
      else {
        // depois de criar, a mesma janela segue aberta para registrar presença e guardar a ata assinada
        const nova = (await supabase.from('emerg_reunioes').select('*').eq('id', data.id).single()).data as Record<string, unknown> | null;
        if (nova) setModal({ reuniao: normalizarReuniao(nova) }); else fechar();
      }
    } catch (e) {
      setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    const r = modal?.reuniao;
    if (!r || !supabase) return;
    const np = presencasPorReuniao.get(r.id)?.total ?? 0, na = anexosDe(r.id).length;
    const extra = [np ? `${np} presenças registradas` : '', na ? `${na} arquivos` : ''].filter(Boolean).join(' e ');
    if (!window.confirm(`Excluir a reunião de ${dataBR(dataDaReuniao(r))} (${r.unidade})${extra ? ` junto com ${extra}` : ''}? Isso não dá para desfazer. Se ela não aconteceu, prefira marcá-la como Cancelada.`)) return;
    setSalvando(true); setErroModal(null);
    try {
      const { error } = await supabase.from('emerg_reunioes').delete().eq('id', r.id);
      if (error) throw error;
      await carregar();
      onToast?.('Reunião excluída.', 'success');
      fechar();
    } catch (e) {
      setErroModal(`Não foi possível excluir: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const salvarPresenca = async (marc: Record<string, '' | 'Presente' | 'Ausente' | 'Férias' | 'Justificado'>) => {
    const r = reuniaoAberta;
    if (!supabase || !r) return;
    setSalvandoPresenca(true);
    try {
      const daUnidade = brigadistas.filter(b => b.unidade === r.unidade);
      await salvarPresencasEvento(supabase, { tipo: 'reuniao', id: r.id }, new Set(daUnidade.map(b => b.id)), presencas.filter(p => p.reuniao_id === r.id), marc);
      await carregar();
      onToast?.('Presença salva.', 'success');
    } catch (e) {
      await carregar();
      onToast?.(`Não foi possível salvar a presença: ${msgErro(e)}`, 'error');
    } finally {
      setSalvandoPresenca(false);
    }
  };

  /** nomes que saem na ata: quem foi marcado Presente; sem presença registrada, a equipe ativa da unidade */
  const nomesDaAta = (r: Reuniao): string[] => {
    const daUnidade = brigadistas.filter(b => b.unidade === r.unidade).sort((a, b) => a.ordem - b.ordem);
    const presentes = new Set(presencas.filter(p => p.reuniao_id === r.id && p.situacao === 'Presente').map(p => p.brigadista_id));
    return (presentes.size ? daUnidade.filter(b => presentes.has(b.id)) : daUnidade.filter(b => b.ativo)).map(b => b.nome);
  };
  const entradaAta = (r: Reuniao): EntradaAta => ({
    unidade: r.unidade, numero: r.numero_ata, data: dataDaReuniao(r), hora_inicio: r.hora_inicio, hora_fim: r.hora_fim,
    local: r.local, pauta: r.pauta, relato: r.relato, nomes: nomesDaAta(r),
  });
  const imprimirAta = (r: Reuniao) => {
    const pw = window.open('', '_blank');
    if (!pw) { onToast?.('Permita pop-ups para imprimir a ata.', 'error'); return; }
    pw.document.write(montarAtasHtml([entradaAta(r)], window.location.origin));
    pw.document.close();
  };

  const dataTexto = f.data_realizada || f.data_prevista;
  const previaAta = dataTexto ? textoAta({ unidade: f.unidade, numero: f.numero_ata ? Number(f.numero_ata) : null, data: dataTexto, hora_inicio: f.hora_inicio, hora_fim: f.hora_fim, local: f.local, pauta: f.pauta, relato: null }) : '';

  return (
    <div className="p-4 sm:p-6 space-y-4" data-testid="emerg-reunioes-screen">
      <CabecalhoTela titulo="Reuniões da Brigada de Emergência" sub={`Calendário, ata no modelo da Brigada, presença e ata assinada · ${ano}`}>
        {anos.length > 1 && (
          <select value={ano} onChange={e => setAnoSel(Number(e.target.value))} className={INPUT} aria-label="Ano" data-testid="sel-ano">
            {anos.map(a => <option key={a} value={a}>{a}</option>)}
          </select>
        )}
        <BotaoAtualizar carregando={carregando} onClick={() => void carregar()} />
        <button type="button" onClick={() => abrir(null)} className={BTN_PRIMARIO} data-testid="btn-nova-reuniao"><Plus className="w-3.5 h-3.5" />Nova reunião</button>
      </CabecalhoTela>

      {carregando && reunioes.length === 0 && !erro ? <Carregando texto="Carregando as reuniões…" />
        : erro && reunioes.length === 0 ? <FalhaCarga erro={erro} />
        : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Tile id="feitas" rotulo={`Realizadas em ${ano}`} valor={resumo.feitas} sub="com data de realização" classes={TILE_VERDE} />
              <Tile id="afazer" rotulo="A realizar" valor={resumo.aFazer} sub={resumo.aFazer ? 'planejadas no calendário' : 'nada planejado'} classes={TILE_NEUTRO} />
              <Tile id="proxima" rotulo="Próxima reunião" valor={resumo.proxima ? diaMes(dataDaReuniao(resumo.proxima)) : '—'} sub={resumo.proxima ? `${resumo.proxima.unidade} · ${nomeDiaSemana(dataDaReuniao(resumo.proxima))}` : 'nenhuma planejada'} classes={TILE_AZUL} />
              <Tile id="atrasadas" rotulo="Atrasadas" valor={resumo.atrasadas} sub={resumo.atrasadas ? 'planejadas com data já passada' : 'nenhuma atrasada'} classes={resumo.atrasadas ? TILE_ALERTA : TILE_NEUTRO} />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <Pills valor={unidade} onChange={setUnidade} rotulo="Filtrar por unidade" prefixo="un" opcoes={[{ valor: 'todas', rotulo: 'Todas as unidades' }, ...UNIDADES.map(u => ({ valor: u, rotulo: u }))]} />
              <Pills valor={filtroStatus} onChange={setFiltroStatus} rotulo="Filtrar por situação" prefixo="st" escuro opcoes={[{ valor: 'todas', rotulo: 'Todas' }, ...STATUS_REUNIAO.map(s => ({ valor: s, rotulo: s }))]} />
            </div>

            {doAno.length === 0 ? (
              <Vazio testid="sem-reunioes"><CalendarClock className="w-8 h-8 text-slate-300 mx-auto mb-2" />Nenhuma reunião em {ano}. Use “Nova reunião” ou gere o plano do ano em Cronograma.</Vazio>
            ) : filtradas.length === 0 ? <Vazio testid="sem-resultado">Nenhuma reunião neste filtro.</Vazio> : (
              <ul className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100" data-testid="lista-reunioes">
                {filtradas.map(r => {
                  const d = dataDaReuniao(r);
                  const pres = presencasPorReuniao.get(r.id);
                  const arqs = anexosDe(r.id);
                  const ata = arqs.find(a => a.tipo === 'Ata assinada');
                  const atrasada = r.status === 'Planejada' && d < hoje;
                  return (
                    <li key={r.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 hover:bg-slate-50" data-testid={`reuniao-${r.unidade}-${d}`}>
                      <div className="w-[78px] shrink-0">
                        <p className="text-xs font-bold text-slate-800">{dataBR(d).slice(0, 5)}<span className="text-slate-400 font-normal">/{dataBR(d).slice(8)}</span></p>
                        <p className="text-[11px] text-slate-400">{nomeDiaSemana(d).replace('-feira', '')}</p>
                      </div>
                      <SeloUnidade unidade={r.unidade} />
                      <div className="flex-1 min-w-[200px]">
                        <p className="text-xs font-semibold text-slate-700">{tituloAta(r.numero_ata).replace(' da Brigada de Emergência', '')}{r.ordem_plano ? <span className="font-normal text-slate-400"> · {r.ordem_plano}ª do plano</span> : null}</p>
                        <p className="text-[11px] text-slate-400 truncate" title={r.pauta ?? ''}>{linhasDe(r.pauta)[0] ?? 'Sem pauta registrada'}{linhasDe(r.pauta).length > 1 ? ` (+${linhasDe(r.pauta).length - 1})` : ''}</p>
                        {r.data_realizada && r.data_prevista && r.data_realizada !== r.data_prevista && <p className="text-[10px] text-slate-400">previsto para {dataBR(r.data_prevista)}</p>}
                      </div>
                      <span className="text-[11px] text-slate-500 whitespace-nowrap flex items-center gap-1" title="Presentes registrados"><Users className="w-3 h-3" />{pres ? `${pres.presentes}/${pres.total}` : '—'}</span>
                      <span className="text-[11px] text-slate-500 whitespace-nowrap flex items-center gap-1" title="Arquivos guardados"><Paperclip className="w-3 h-3" />{arqs.length}</span>
                      <Selo classes={atrasada ? 'bg-amber-100 text-amber-700' : COR_EVENTO[NOME_STATUS[r.status]]}>{atrasada ? 'Atrasada' : r.status}</Selo>
                      <div className="flex shrink-0">
                        {ata && <LinkArquivo href={ata.url} className={BTN_ICONE} title="Abrir a ata assinada" aria-label="Abrir a ata assinada" data-testid={`ata-${r.unidade}-${d}`}><FileText className="w-4 h-4" /></LinkArquivo>}
                        <button type="button" onClick={() => imprimirAta(r)} className={BTN_ICONE} title="Imprimir a ata" aria-label="Imprimir a ata" data-testid={`imprimir-${r.unidade}-${d}`}><Printer className="w-4 h-4" /></button>
                        <button type="button" onClick={() => abrir(r)} className={BTN_ICONE} title="Abrir a reunião" aria-label="Abrir a reunião" data-testid={`editar-${r.unidade}-${d}`}><Pencil className="w-4 h-4" /></button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}

      {modal && (
        <Modal key={`${reuniaoAberta?.id ?? 'nova'}`} testid="modal-reuniao" titulo={reuniaoAberta ? 'Reunião da Brigada' : 'Nova reunião da Brigada'}
          subtitulo={reuniaoAberta ? `${reuniaoAberta.unidade} · ${dataBR(dataDaReuniao(reuniaoAberta))} · ${nomeDiaSemana(dataDaReuniao(reuniaoAberta))}` : 'Preencha a data e a pauta; depois da criação você registra presença e guarda a ata assinada.'}
          onClose={fechar} onSubmit={() => void salvar()} podeSalvar={!problema} salvando={salvando} erro={erroModal} largura="max-w-3xl" semSalvar={aba !== 'dados'}
          rodapeEsquerda={reuniaoAberta && aba === 'dados' ? <BotaoExcluir onClick={() => void excluir()} disabled={salvando} rotulo="Excluir reunião" testid="btn-excluir-reuniao" /> : undefined}>
          {reuniaoAberta && (
            <div className="flex gap-1 border-b border-slate-200 -mt-1" role="tablist">
              {([['dados', 'Dados e ata'], ['presenca', 'Presença'], ['arquivos', 'Ata assinada e arquivos']] as Array<[AbaModal, string]>).map(([id, rotulo]) => (
                <button key={id} type="button" role="tab" aria-selected={aba === id} data-testid={`aba-modal-${id}`} onClick={() => setAba(id)}
                  className={`px-3.5 py-2 text-xs font-semibold border-b-2 -mb-px ${aba === id ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>{rotulo}</button>
              ))}
            </div>
          )}

          {aba === 'dados' && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <Rotulo texto="Unidade *">
                  <select value={f.unidade} onChange={e => mudarUnidade(e.target.value as Unidade)} className={`${INPUT} w-full`} data-testid="f-unidade">{UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}</select>
                </Rotulo>
                <Rotulo texto="Data prevista"><input type="date" value={f.data_prevista} onChange={e => set('data_prevista', e.target.value)} className={`${INPUT} w-full`} data-testid="f-prevista" /></Rotulo>
                <Rotulo texto="Data realizada"><input type="date" value={f.data_realizada} onChange={e => set('data_realizada', e.target.value)} className={`${INPUT} w-full`} data-testid="f-realizada" /></Rotulo>
                <Rotulo texto="Situação">
                  <select value={f.status} onChange={e => mudarStatus(e.target.value as StatusReuniao)} className={`${INPUT} w-full`} data-testid="f-status">{STATUS_REUNIAO.map(s => <option key={s} value={s}>{s}</option>)}</select>
                </Rotulo>
                <Rotulo texto="Início"><input type="time" value={f.hora_inicio} onChange={e => set('hora_inicio', e.target.value)} className={`${INPUT} w-full`} data-testid="f-inicio" /></Rotulo>
                <Rotulo texto="Término"><input type="time" value={f.hora_fim} onChange={e => set('hora_fim', e.target.value)} className={`${INPUT} w-full`} data-testid="f-fim" /></Rotulo>
                <Rotulo texto="Nº da ata"><input value={f.numero_ata} onChange={e => set('numero_ata', e.target.value)} inputMode="numeric" className={`${INPUT} w-full`} data-testid="f-numero" placeholder="sai no título" /></Rotulo>
                <Rotulo texto="Nº no plano do ano"><input value={f.ordem_plano} onChange={e => set('ordem_plano', e.target.value)} inputMode="numeric" className={`${INPUT} w-full`} data-testid="f-ordem" placeholder="1 a 12" /></Rotulo>
                <Rotulo texto="Local" className="col-span-2 sm:col-span-4"><input value={f.local} onChange={e => set('local', e.target.value)} className={`${INPUT} w-full`} data-testid="f-local" /></Rotulo>
                <Rotulo texto="Pauta (um assunto por linha)" className="col-span-2 sm:col-span-4"><textarea value={f.pauta} onChange={e => set('pauta', e.target.value)} rows={4} className={`${INPUT} w-full`} data-testid="f-pauta" /></Rotulo>
              </div>
              <div className="space-y-1.5">
                <p className="text-[11px] font-semibold text-slate-600">Texto da ata</p>
                {previaAta ? <p className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200 rounded-lg px-3 py-2.5 leading-relaxed" data-testid="previa-ata">{f.relato.trim() || previaAta}</p> : <p className="text-[11px] text-slate-400">Informe a data para ver o texto.</p>}
                <Rotulo texto="Texto próprio da ata (opcional — vazio = a ata usa o texto montado acima)">
                  <textarea value={f.relato} onChange={e => set('relato', e.target.value)} rows={3} className={`${INPUT} w-full`} data-testid="f-relato" />
                </Rotulo>
              </div>
              <Rotulo texto="Observações internas (não saem na ata)"><input value={f.observacoes} onChange={e => set('observacoes', e.target.value)} className={`${INPUT} w-full`} data-testid="f-obs" /></Rotulo>
              {problema && <p className="text-[11px] text-amber-700" data-testid="aviso-validacao">{problema}</p>}
              {reuniaoAberta && (
                <div className="flex flex-wrap gap-2">
                  <button type="button" onClick={() => imprimirAta(reuniaoAberta)} className={BTN_SECUNDARIO} data-testid="btn-imprimir-ata"><Printer className="w-3.5 h-3.5" />Imprimir a ata (dados já salvos)</button>
                </div>
              )}
              <p className="text-[11px] text-slate-400">A ata sai com os nomes de quem foi marcado Presente; se a presença ainda não foi registrada, sai com a equipe ativa da unidade, com as linhas de assinatura em branco.</p>
            </div>
          )}

          {aba === 'presenca' && reuniaoAberta && (
            <PainelPresencaEvento key={`${reuniaoAberta.id}-${versao}`} brigadistas={brigadistas.filter(b => b.unidade === reuniaoAberta.unidade)} presencas={presencas.filter(p => p.reuniao_id === reuniaoAberta.id)}
              salvando={salvandoPresenca} bloqueado={reuniaoAberta.status === 'Cancelada'} onSalvar={m => void salvarPresenca(m)} />
          )}

          {aba === 'arquivos' && reuniaoAberta && (
            <PainelAnexos titulo="Ata assinada e arquivos" anexos={anexosDe(reuniaoAberta.id)} tipos={['Ata assinada', 'Foto', 'Documento']} tipoPadrao="Ata assinada"
              vinculo={{ reuniao_id: reuniaoAberta.id, simulado_id: null }} pasta="atas" onAlterado={carregar} onToast={onToast}
              ajuda="PDF da ata escaneada com as assinaturas, fotos da reunião ou outros documentos (até 50 MB cada)." />
          )}
        </Modal>
      )}
    </div>
  );
}
