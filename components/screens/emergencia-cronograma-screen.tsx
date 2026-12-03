'use client';

import React, { useMemo, useState } from 'react';
import { Printer, CalendarPlus, ArrowUpRight, Loader2, Info } from 'lucide-react';
import { supabase, hojeSP } from '@/lib/supabase';
import {
  UNIDADES, MESES_PT, eventosDoAno, anosComEventos, resumirCronograma, montarCronogramaHtml, planoDeReunioes, planoDeSimulados, calcularCobertura,
  dataBR, diaMes, diaSemanaCurto, mesDe, ANOS_COBERTURA,
  type Unidade, type EventoCronograma,
} from '@/lib/emergencia';
import { useCarga, lerReunioes, lerSimulados, lerCenarios, lerAnexos, msgErro } from './emergencia-dados';
import {
  INPUT, BTN_PRIMARIO, BTN_SECUNDARIO, Tile, TILE_NEUTRO, TILE_VERDE, TILE_AZUL, TILE_ALERTA, Selo, SeloUnidade, Vazio, Carregando, FalhaCarga,
  BotaoAtualizar, CabecalhoTela, Pills, PainelAnexos, COR_EVENTO, type PropsTela,
} from './emergencia-ui';

// SMS › Gestão de Emergência › Cronograma: o calendário do ano (reuniões da Brigada e simulados, por unidade) num lugar só,
// com o que já foi feito, o que falta e o que está atrasado. O plano do ano seguinte nasce pelo mesmo padrão.

async function ler(db: NonNullable<typeof supabase>) {
  const [reunioes, simulados, cenarios, anexos] = await Promise.all([lerReunioes(db), lerSimulados(db), lerCenarios(db), lerAnexos(db)]);
  return { reunioes, simulados, cenarios, anexos };
}
const VAZIO = { reunioes: [], simulados: [], cenarios: [], anexos: [] } as Awaited<ReturnType<typeof ler>>;

export default function EmergenciaCronogramaScreen({ onToast, onNavigate }: PropsTela) {
  const [hoje] = useState(() => hojeSP());
  const { dados, carregando, erro, carregar } = useCarga(ler, VAZIO);
  const { reunioes, simulados, cenarios, anexos } = dados;

  const [anoSel, setAnoSel] = useState<number | null>(null);
  const [unidade, setUnidade] = useState<Unidade | 'todas'>('todas');
  const [gerando, setGerando] = useState(false);

  const anos = useMemo(() => anosComEventos(reunioes, simulados, hoje), [reunioes, simulados, hoje]);
  const ano = anoSel !== null && anos.includes(anoSel) ? anoSel : (anos.includes(Number(hoje.slice(0, 4))) ? Number(hoje.slice(0, 4)) : anos[anos.length - 1]);
  const eventosAno = useMemo(() => eventosDoAno(reunioes, simulados, ano, hoje), [reunioes, simulados, ano, hoje]);
  const eventos = useMemo(() => eventosAno.filter(e => unidade === 'todas' || e.unidade === unidade || e.unidade === 'Macaé e Rio das Ostras'), [eventosAno, unidade]);
  const resumo = useMemo(() => resumirCronograma(eventos, hoje), [eventos, hoje]);
  const porMes = useMemo(() => {
    const m = new Map<number, EventoCronograma[]>();
    for (const e of eventos) m.set(mesDe(e.data), [...(m.get(mesDe(e.data)) ?? []), e]);
    return [...m.entries()].sort((a, b) => a[0] - b[0]);
  }, [eventos]);
  const cobertura = useMemo(() => calcularCobertura(cenarios, simulados, hoje), [cenarios, simulados, hoje]);
  const cenariosEmDia = cobertura.filter(c => c.situacao === 'Em dia' || c.situacao === 'Vence em breve').length;
  const documentos = anexos.filter(a => !a.reuniao_id && !a.simulado_id);

  // plano do ano seguinte ao último com eventos
  const anoAlvo = Math.max(...anos) + 1;
  const planoReunioes = useMemo(() => planoDeReunioes(anoAlvo), [anoAlvo]);
  const planoSimulados = useMemo(() => planoDeSimulados(simulados, anoAlvo), [simulados, anoAlvo]);

  const gerarPlano = async () => {
    if (!supabase) return;
    if (eventosDoAno(reunioes, simulados, anoAlvo, hoje).length > 0) { onToast?.(`${anoAlvo} já tem eventos no calendário.`, 'error'); return; }
    const aviso = `Gerar o plano de ${anoAlvo}?\n\n• ${planoReunioes.length} reuniões (${planoReunioes.length / 2} por unidade: Macaé na 2ª quarta-feira do mês e Rio das Ostras no dia seguinte)\n• ${planoSimulados.length} simulados (as datas previstas de ${anoAlvo - 1}, 52 semanas depois — mesmo dia da semana)\n\nDepois você ajusta qualquer data em Reuniões e Simulados.`;
    if (!window.confirm(aviso)) return;
    setGerando(true);
    try {
      const r = await supabase.from('emerg_reunioes').insert(planoReunioes.map(p => ({ unidade: p.unidade, ordem_plano: p.ordem_plano, data_prevista: p.data_prevista, local: p.local, status: 'Planejada' })));
      if (r.error) throw r.error;
      if (planoSimulados.length) {
        const s = await supabase.from('emerg_simulados').insert(planoSimulados.map(p => ({ unidade: p.unidade, tema: p.tema, data_prevista: p.data_prevista, status: 'Planejado' })));
        if (s.error) throw s.error;
      }
      await carregar();
      setAnoSel(anoAlvo);
      onToast?.(`Plano de ${anoAlvo} criado.`, 'success');
    } catch (e) {
      await carregar();
      onToast?.(`Não foi possível gerar o plano: ${msgErro(e)}`, 'error');
    } finally {
      setGerando(false);
    }
  };

  const imprimir = () => {
    const pw = window.open('', '_blank');
    if (!pw) { onToast?.('Permita pop-ups para imprimir o cronograma.', 'error'); return; }
    pw.document.write(montarCronogramaHtml(ano, eventos, unidade === 'todas' ? 'Macaé e Rio das Ostras' : unidade, window.location.origin));
    pw.document.close();
  };

  const abrirEvento = (e: EventoCronograma) => onNavigate?.(e.tipo === 'reuniao' ? 'emerg-reunioes' : 'emerg-simulados');

  return (
    <div className="p-4 sm:p-6 space-y-4" data-testid="emerg-cronograma-screen">
      <CabecalhoTela titulo="Cronograma de Emergência" sub={`Reuniões da Brigada e simulados de ${ano}, por unidade`}>
        {anos.length > 1 && (
          <select value={ano} onChange={e => setAnoSel(Number(e.target.value))} className={INPUT} aria-label="Ano" data-testid="sel-ano">{anos.map(a => <option key={a} value={a}>{a}</option>)}</select>
        )}
        <BotaoAtualizar carregando={carregando} onClick={() => void carregar()} />
        <button type="button" onClick={imprimir} disabled={eventos.length === 0} className={BTN_SECUNDARIO} data-testid="btn-imprimir-cronograma"><Printer className="w-3.5 h-3.5" />Imprimir</button>
        <button type="button" onClick={() => void gerarPlano()} disabled={gerando || carregando || eventosDoAno(reunioes, simulados, anoAlvo, hoje).length > 0} className={BTN_PRIMARIO} data-testid="btn-gerar-plano">
          {gerando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CalendarPlus className="w-3.5 h-3.5" />}Gerar plano de {anoAlvo}
        </button>
      </CabecalhoTela>

      {carregando && reunioes.length === 0 && simulados.length === 0 && !erro ? <Carregando texto="Carregando o cronograma…" />
        : erro && reunioes.length === 0 && simulados.length === 0 ? <FalhaCarga erro={erro} />
        : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
              <Tile id="reunioes" rotulo="Reuniões feitas" valor={resumo.reunioesFeitas} sub={`${resumo.reunioesAFazer} a realizar`} classes={TILE_VERDE} />
              <Tile id="simulados" rotulo="Simulados feitos" valor={resumo.simuladosFeitos} sub={`${resumo.simuladosAFazer} a realizar`} classes={TILE_VERDE} />
              <Tile id="proximo" rotulo="Próximo evento" valor={resumo.proximo ? diaMes(resumo.proximo.data) : '—'} sub={resumo.proximo ? `${resumo.proximo.titulo} · ${resumo.proximo.unidade}` : 'nenhum planejado'} classes={TILE_AZUL} />
              <Tile id="atrasados" rotulo="Atrasados" valor={resumo.atrasados} sub={resumo.atrasados ? 'planejados com data já passada' : 'nenhum atrasado'} classes={resumo.atrasados ? TILE_ALERTA : TILE_NEUTRO} />
              <Tile id="cenarios" rotulo="Cenários em dia" valor={`${cenariosEmDia}/${cobertura.length}`} sub={`treinados em até ${ANOS_COBERTURA} anos`} classes={TILE_NEUTRO} />
            </div>

            <Pills valor={unidade} onChange={setUnidade} rotulo="Filtrar por unidade" prefixo="un" opcoes={[{ valor: 'todas', rotulo: 'Todas as unidades' }, ...UNIDADES.map(u => ({ valor: u, rotulo: u }))]} />

            {eventos.length === 0 ? (
              <Vazio testid="sem-eventos">Nenhuma reunião ou simulado em {ano}.{anos.includes(ano) && ano === anoAlvo - 1 ? ` Use “Gerar plano de ${anoAlvo}” para criar o próximo ano.` : ''}</Vazio>
            ) : porMes.map(([mes, lista]) => (
              <section key={mes} className="bg-white border border-slate-200 rounded-xl" data-testid={`mes-${mes}`}>
                <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100">
                  <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">{MESES_PT[mes - 1]}</h3>
                  <span className="text-[11px] text-slate-400">{lista.length} {lista.length === 1 ? 'evento' : 'eventos'}</span>
                </div>
                <ul className="divide-y divide-slate-100">
                  {lista.map(e => (
                    <li key={e.chave} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 hover:bg-slate-50" data-testid={`evento-${e.tipo}-${e.unidade}-${e.data}`}>
                      <div className="w-[74px] shrink-0">
                        <p className="text-xs font-bold text-slate-800">{diaMes(e.data)}</p>
                        <p className="text-[11px] text-slate-400">{diaSemanaCurto(e.data)}</p>
                      </div>
                      <SeloUnidade unidade={e.unidade} />
                      <div className="flex-1 min-w-[180px]">
                        <p className="text-xs font-semibold text-slate-700">{e.titulo}{e.detalhe && <span className="font-normal text-slate-400"> · {e.detalhe}</span>}</p>
                        {e.dataPrevista && e.dataPrevista !== e.data && <p className="text-[10px] text-slate-400">previsto para {dataBR(e.dataPrevista)}</p>}
                      </div>
                      <Selo classes={e.atrasado ? 'bg-amber-100 text-amber-700' : COR_EVENTO[e.status]}>{e.atrasado ? 'Atrasado' : e.status}</Selo>
                      {onNavigate && <button type="button" onClick={() => abrirEvento(e)} className="flex items-center gap-1 px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:text-emerald-700 hover:bg-emerald-50 rounded-lg" data-testid={`abrir-${e.tipo}-${e.unidade}-${e.data}`}>Abrir<ArrowUpRight className="w-3 h-3" /></button>}
                    </li>
                  ))}
                </ul>
              </section>
            ))}

            <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3">
              <PainelAnexos titulo="Documentos de referência" anexos={documentos} tipos={['Documento']} vinculo={{ reuniao_id: null, simulado_id: null }} pasta="referencia" onAlterado={carregar} onToast={onToast}
                ajuda="Cronograma do ano em planilha, modelo de ata, procedimentos e outros documentos da Gestão de Emergência." />
            </section>

            <div className="flex items-start gap-2 text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-3">
              <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-slate-400" />
              <p>Regras do PECIP: os calendários de reuniões e de simulados são definidos todo ano; cada cenário de emergência é treinado em, no máximo, {ANOS_COBERTURA} anos; Macaé faz a reunião na 2ª quarta-feira do mês e Rio das Ostras no dia seguinte. A data usada no calendário é a de realização quando o evento já aconteceu; antes disso, a prevista.</p>
            </div>
          </>
        )}
    </div>
  );
}
