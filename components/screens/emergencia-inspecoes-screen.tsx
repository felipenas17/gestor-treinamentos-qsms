'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Printer, ArrowLeft, ClipboardCheck, Save, Loader2, Lock, Unlock, Pencil, CheckCheck } from 'lucide-react';
import { supabase, hojeSP } from '@/lib/supabase';
import {
  UNIDADES, CATEGORIAS_EQUIP, RESULTADOS_INSPECAO, PADRAO_SIMULADO, anoDe, dataBR, descricaoEquipamento, montarChecklistHtml,
  type Unidade, type Inspecao, type ItemInspecao, type Equipamento, type ResultadoInspecao,
} from '@/lib/emergencia';
import { useCarga, buscarTodas, normalizarInspecao, normalizarItemInspecao, normalizarEquipamento, msgErro } from './emergencia-dados';
import {
  INPUT, BTN_PRIMARIO, BTN_SECUNDARIO, BTN_ICONE, Tile, TILE_NEUTRO, TILE_VERDE, TILE_ALERTA, TILE_PERIGO, Selo, SeloUnidade, Rotulo, Vazio, Carregando, FalhaCarga,
  BotaoAtualizar, CabecalhoTela, Pills, Modal, BotaoExcluir, type PropsTela,
} from './emergencia-ui';


// SMS › Gestão de Emergência › Inspeções: a ronda periódica da Brigada. Cada inspeção nasce com um item por linha de equipamento em uso
// da unidade; a Brigada marca Conforme / Não conforme / N/A e, ao concluir, a situação dos equipamentos é atualizada.
// O checklist pode ser impresso em branco para a ronda em campo.

async function ler(db: NonNullable<typeof supabase>) {
  const [inspecoes, itens, equipamentos] = await Promise.all([
    buscarTodas(db, 'emerg_inspecoes', 'data').then(l => l.map(normalizarInspecao)),
    buscarTodas(db, 'emerg_inspecao_itens', 'inspecao_id', 'ordem').then(l => l.map(normalizarItemInspecao)),
    buscarTodas(db, 'emerg_equipamentos', 'unidade', 'categoria').then(l => l.map(normalizarEquipamento)),
  ]);
  return { inspecoes, itens, equipamentos };
}
const VAZIO = { inspecoes: [], itens: [], equipamentos: [] } as Awaited<ReturnType<typeof ler>>;

const SIGLA_RESULTADO: Record<ResultadoInspecao, { sigla: string; ativo: string }> = {
  Conforme: { sigla: 'C', ativo: 'bg-emerald-600 text-white border-emerald-600' },
  'Não conforme': { sigla: 'NC', ativo: 'bg-red-600 text-white border-red-600' },
  'Não se aplica': { sigla: 'N/A', ativo: 'bg-slate-500 text-white border-slate-500' },
};

interface Marca { resultado: ResultadoInspecao | null; observacao: string }

const categoriaDoItem = (i: ItemInspecao, equips: Map<string, Equipamento>): string =>
  (i.equipamento_id ? equips.get(i.equipamento_id)?.categoria : undefined) ?? CATEGORIAS_EQUIP.find(c => i.descricao.startsWith(c)) ?? 'Outros';

function contar(itens: ItemInspecao[]) {
  const respondidos = itens.filter(i => i.resultado).length;
  return { total: itens.length, respondidos, conformes: itens.filter(i => i.resultado === 'Conforme').length, naoConformes: itens.filter(i => i.resultado === 'Não conforme').length };
}

// ─── lista de itens de uma inspeção (renasce pela key) ──────────────────────
function PainelInspecao({ inspecao, itens, equips, salvando, onSalvar, onConcluir, onReabrir, onImprimir }: {
  inspecao: Inspecao; itens: ItemInspecao[]; equips: Map<string, Equipamento>; salvando: boolean;
  onSalvar: (mudancas: Array<{ id: string; resultado: ResultadoInspecao | null; observacao: string | null }>) => void;
  onConcluir: () => void; onReabrir: () => void; onImprimir: (marcas: Record<string, Marca>) => void;
}) {
  const inicial = useMemo(() => Object.fromEntries(itens.map(i => [i.id, { resultado: i.resultado, observacao: i.observacao ?? '' }])) as Record<string, Marca>, [itens]);
  const [marcas, setMarcas] = useState<Record<string, Marca>>(inicial);
  const concluida = inspecao.status === 'Concluída';
  const mudou = itens.some(i => marcas[i.id]?.resultado !== inicial[i.id]?.resultado || (marcas[i.id]?.observacao ?? '') !== (inicial[i.id]?.observacao ?? ''));
  const respondidos = itens.filter(i => marcas[i.id]?.resultado).length;
  const grupos = useMemo(() => {
    const ordem = [...CATEGORIAS_EQUIP as readonly string[], 'Outros'];
    const m = new Map<string, ItemInspecao[]>();
    for (const i of itens) { const c = categoriaDoItem(i, equips); m.set(c, [...(m.get(c) ?? []), i]); }
    return [...m.entries()].sort((a, b) => ordem.indexOf(a[0]) - ordem.indexOf(b[0]));
  }, [itens, equips]);

  const marcar = (id: string, r: ResultadoInspecao) => setMarcas(p => ({ ...p, [id]: { ...p[id], resultado: p[id]?.resultado === r ? null : r } }));
  const obs = (id: string, v: string) => setMarcas(p => ({ ...p, [id]: { ...p[id], observacao: v } }));
  const pendentesConformes = () => setMarcas(p => { const n = { ...p }; for (const i of itens) if (!n[i.id]?.resultado) n[i.id] = { resultado: 'Conforme', observacao: n[i.id]?.observacao ?? '' }; return n; });

  const salvar = () => onSalvar(itens
    .filter(i => marcas[i.id]?.resultado !== inicial[i.id]?.resultado || (marcas[i.id]?.observacao ?? '') !== (inicial[i.id]?.observacao ?? ''))
    .map(i => ({ id: i.id, resultado: marcas[i.id]?.resultado ?? null, observacao: (marcas[i.id]?.observacao ?? '').trim() || null })));

  return (
    <div className="space-y-3" data-testid="painel-inspecao">
      <div className="flex flex-wrap items-center gap-2 bg-white border border-slate-200 rounded-xl px-4 py-3">
        <p className="text-xs text-slate-600" data-testid="progresso-inspecao"><b className="text-slate-800">{respondidos}</b> de <b className="text-slate-800">{itens.length}</b> itens respondidos</p>
        <div className="ml-auto flex flex-wrap gap-2">
          {!concluida && <button type="button" onClick={pendentesConformes} className={BTN_SECUNDARIO} data-testid="pendentes-conformes"><CheckCheck className="w-3.5 h-3.5" />Pendentes = Conforme</button>}
          <button type="button" onClick={() => onImprimir(marcas)} className={BTN_SECUNDARIO} data-testid="btn-imprimir-inspecao"><Printer className="w-3.5 h-3.5" />Imprimir</button>
          {!concluida && <button type="button" onClick={salvar} disabled={!mudou || salvando} className={BTN_SECUNDARIO} data-testid="salvar-respostas">{salvando ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}Salvar respostas</button>}
          {concluida
            ? <button type="button" onClick={onReabrir} disabled={salvando} className={BTN_SECUNDARIO} data-testid="btn-reabrir"><Unlock className="w-3.5 h-3.5" />Reabrir</button>
            : <button type="button" onClick={onConcluir} disabled={mudou || salvando || itens.length === 0} className={BTN_PRIMARIO} title={mudou ? 'Salve as respostas antes de concluir' : undefined} data-testid="btn-concluir"><Lock className="w-3.5 h-3.5" />Concluir inspeção</button>}
        </div>
      </div>
      {concluida && <p className="text-[11px] text-slate-500">Inspeção concluída: as respostas estão travadas e a situação dos equipamentos já foi atualizada. Use “Reabrir” para corrigir.</p>}
      {grupos.map(([cat, lista]) => (
        <section key={cat} className="bg-white border border-slate-200 rounded-xl" data-testid={`insp-grupo-${cat}`}>
          <div className="px-4 py-2.5 border-b border-slate-100 text-xs font-bold text-slate-700 uppercase tracking-wide">{cat} <span className="font-normal text-slate-400 normal-case">· {lista.length}</span></div>
          <ul className="divide-y divide-slate-100">
            {lista.map(i => (
              <li key={i.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2" data-testid={`item-${i.id}`}>
                <p className="flex-1 min-w-[220px] text-xs text-slate-700">{i.descricao}</p>
                <div className="flex gap-1" role="group" aria-label={`Resultado: ${i.descricao}`}>
                  {RESULTADOS_INSPECAO.map(r => {
                    const ativo = marcas[i.id]?.resultado === r;
                    return <button key={r} type="button" disabled={concluida} onClick={() => marcar(i.id, r)} aria-pressed={ativo} title={r} data-testid={`res-${i.id}-${SIGLA_RESULTADO[r].sigla}`}
                      className={`min-w-8 h-8 px-1.5 text-[11px] font-bold rounded-lg border disabled:opacity-60 ${ativo ? SIGLA_RESULTADO[r].ativo : 'bg-white text-slate-500 border-slate-200 hover:bg-slate-50'}`}>{SIGLA_RESULTADO[r].sigla}</button>;
                  })}
                </div>
                <input value={marcas[i.id]?.observacao ?? ''} onChange={e => obs(i.id, e.target.value)} disabled={concluida} placeholder="Observação" aria-label={`Observação: ${i.descricao}`} className={`${INPUT} w-full sm:w-56`} data-testid={`obs-${i.id}`} />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}

export default function EmergenciaInspecoesScreen({ onToast }: PropsTela) {
  const [hoje] = useState(() => hojeSP());
  const { dados, carregando, erro, versao, carregar } = useCarga(ler, VAZIO);
  const { inspecoes, itens, equipamentos } = dados;

  const [unidade, setUnidade] = useState<Unidade | 'todas'>('todas');
  const [anoSel, setAnoSel] = useState<number | null>(null);
  const [abertaId, setAbertaId] = useState<string | null>(null);
  const [novo, setNovo] = useState<{ unidade: Unidade; data: string; responsavel: string; observacoes: string } | null>(null);
  const [editando, setEditando] = useState<{ data: string; responsavel: string; observacoes: string } | null>(null);
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const equipMap = useMemo(() => new Map(equipamentos.map(e => [e.id, e] as const)), [equipamentos]);
  const anos = useMemo(() => [...new Set([Number(hoje.slice(0, 4)), ...inspecoes.map(i => anoDe(i.data))])].sort((a, b) => a - b), [inspecoes, hoje]);
  const ano = anoSel !== null && anos.includes(anoSel) ? anoSel : Number(hoje.slice(0, 4));
  const itensPor = useMemo(() => { const m = new Map<string, ItemInspecao[]>(); for (const i of itens) m.set(i.inspecao_id, [...(m.get(i.inspecao_id) ?? []), i]); for (const l of m.values()) l.sort((a, b) => a.ordem - b.ordem); return m; }, [itens]);
  const doAno = useMemo(() => inspecoes.filter(i => anoDe(i.data) === ano && (unidade === 'todas' || i.unidade === unidade)).sort((a, b) => b.data.localeCompare(a.data)), [inspecoes, ano, unidade]);
  const aberta = inspecoes.find(i => i.id === abertaId) ?? null;
  const itensAberta = aberta ? (itensPor.get(aberta.id) ?? []) : [];

  const resumo = useMemo(() => {
    const concluidas = doAno.filter(i => i.status === 'Concluída').length;
    const andamento = doAno.filter(i => i.status === 'Em andamento').length;
    const nc = doAno.reduce((n, i) => n + contar(itensPor.get(i.id) ?? []).naoConformes, 0);
    const ultima = inspecoes.filter(i => i.status === 'Concluída' && (unidade === 'todas' || i.unidade === unidade)).sort((a, b) => b.data.localeCompare(a.data))[0] ?? null;
    return { concluidas, andamento, nc, ultima };
  }, [doAno, itensPor, inspecoes, unidade]);

  const equipsDaUnidade = (u: Unidade) => equipamentos.filter(e => e.ativo && e.unidade === u).sort((a, b) => CATEGORIAS_EQUIP.indexOf(a.categoria) - CATEGORIAS_EQUIP.indexOf(b.categoria) || a.ordem - b.ordem);

  const imprimirChecklist = (entrada: Parameters<typeof montarChecklistHtml>[0]) => {
    const pw = window.open('', '_blank');
    if (!pw) { onToast?.('Permita pop-ups para imprimir o checklist.', 'error'); return; }
    pw.document.write(montarChecklistHtml(entrada, window.location.origin));
    pw.document.close();
  };
  const imprimirEmBranco = (u: Unidade) => imprimirChecklist({
    unidade: u, data: null, responsavel: null,
    itens: equipsDaUnidade(u).map(e => ({ categoria: e.categoria, descricao: descricaoEquipamento(e), resultado: null, observacao: null })),
  });
  const imprimirInspecao = (i: Inspecao, marcas?: Record<string, Marca>) => imprimirChecklist({
    unidade: i.unidade, data: i.data, responsavel: i.responsavel,
    itens: (itensPor.get(i.id) ?? []).map(it => ({ categoria: categoriaDoItem(it, equipMap), descricao: it.descricao, resultado: marcas ? (marcas[it.id]?.resultado ?? null) : it.resultado, observacao: marcas ? ((marcas[it.id]?.observacao ?? '').trim() || null) : it.observacao })),
  });

  const criar = async () => {
    if (!supabase || !novo) return;
    const equips = equipsDaUnidade(novo.unidade);
    if (equips.length === 0) { setErroModal('Não há equipamentos em uso nesta unidade. Cadastre-os em Equipamentos.'); return; }
    setSalvando(true); setErroModal(null);
    let criadaId: string | null = null;
    try {
      const { data, error } = await supabase.from('emerg_inspecoes').insert({ unidade: novo.unidade, data: novo.data, responsavel: novo.responsavel.trim() || null, observacoes: novo.observacoes.trim() || null }).select('id').single();
      if (error) throw error;
      criadaId = data.id as string;
      const linhas = equips.map((e, n) => ({ inspecao_id: criadaId, equipamento_id: e.id, descricao: descricaoEquipamento(e), ordem: n + 1 }));
      const r = await supabase.from('emerg_inspecao_itens').insert(linhas);
      if (r.error) throw r.error;
      await carregar();
      onToast?.(`Inspeção criada com ${linhas.length} itens.`, 'success');
      setNovo(null); setAbertaId(criadaId);
    } catch (e) {
      // uma inspeção sem itens não serve: desfaz o cabeçalho se os itens não entraram
      if (criadaId) await supabase.from('emerg_inspecoes').delete().eq('id', criadaId);
      await carregar();
      setErroModal(`Não foi possível criar a inspeção: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const salvarRespostas = async (mudancas: Array<{ id: string; resultado: ResultadoInspecao | null; observacao: string | null }>) => {
    if (!supabase || mudancas.length === 0) return;
    setSalvando(true);
    try {
      const resultados = await Promise.all(mudancas.map(m => supabase!.from('emerg_inspecao_itens').update({ resultado: m.resultado, observacao: m.observacao }).eq('id', m.id)));
      const falha = resultados.find(r => r.error);
      if (falha?.error) throw falha.error;
      await carregar();
      onToast?.(`${mudancas.length} ${mudancas.length === 1 ? 'resposta salva' : 'respostas salvas'}.`, 'success');
    } catch (e) {
      await carregar();
      onToast?.(`Não foi possível salvar: ${msgErro(e)}`, 'error');
    } finally {
      setSalvando(false);
    }
  };

  const concluir = async () => {
    if (!supabase || !aberta) return;
    const sem = itensAberta.filter(i => !i.resultado).length;
    const conformes = itensAberta.filter(i => i.resultado === 'Conforme' && i.equipamento_id).map(i => i.equipamento_id as string);
    const naoConformes = itensAberta.filter(i => i.resultado === 'Não conforme' && i.equipamento_id).map(i => i.equipamento_id as string);
    const msg = `Concluir a inspeção de ${aberta.unidade} (${dataBR(aberta.data)})?\n\n• ${conformes.length} equipamentos passam para Conforme\n• ${naoConformes.length} equipamentos passam para Não conforme\n• todos recebem “última conferência: ${dataBR(aberta.data)}”${sem ? `\n• ${sem} itens sem resposta ficam como estão` : ''}`;
    if (!window.confirm(msg)) return;
    setSalvando(true);
    try {
      if (conformes.length) { const r = await supabase.from('emerg_equipamentos').update({ situacao: 'Conforme', ultima_inspecao: aberta.data }).in('id', conformes); if (r.error) throw r.error; }
      if (naoConformes.length) { const r = await supabase.from('emerg_equipamentos').update({ situacao: 'Não conforme', ultima_inspecao: aberta.data }).in('id', naoConformes); if (r.error) throw r.error; }
      const r = await supabase.from('emerg_inspecoes').update({ status: 'Concluída' }).eq('id', aberta.id);
      if (r.error) throw r.error;
      await carregar();
      onToast?.('Inspeção concluída e equipamentos atualizados.', 'success');
    } catch (e) {
      await carregar();
      onToast?.(`Não foi possível concluir: ${msgErro(e)}`, 'error');
    } finally {
      setSalvando(false);
    }
  };
  const reabrir = async () => {
    if (!supabase || !aberta) return;
    if (!window.confirm('Reabrir a inspeção para corrigir as respostas? A situação já gravada nos equipamentos só muda quando você concluir de novo.')) return;
    setSalvando(true);
    try {
      const r = await supabase.from('emerg_inspecoes').update({ status: 'Em andamento' }).eq('id', aberta.id);
      if (r.error) throw r.error;
      await carregar();
    } catch (e) {
      onToast?.(`Não foi possível reabrir: ${msgErro(e)}`, 'error');
    } finally {
      setSalvando(false);
    }
  };

  const salvarDados = async () => {
    if (!supabase || !aberta || !editando) return;
    setSalvando(true); setErroModal(null);
    try {
      const r = await supabase.from('emerg_inspecoes').update({ data: editando.data, responsavel: editando.responsavel.trim() || null, observacoes: editando.observacoes.trim() || null }).eq('id', aberta.id);
      if (r.error) throw r.error;
      await carregar();
      onToast?.('Dados da inspeção salvos.', 'success');
      setEditando(null);
    } catch (e) {
      setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };
  const excluir = async () => {
    if (!supabase || !aberta) return;
    if (!window.confirm(`Excluir a inspeção de ${aberta.unidade} de ${dataBR(aberta.data)} e as ${itensAberta.length} respostas dela? Isso não dá para desfazer.`)) return;
    setSalvando(true); setErroModal(null);
    try {
      const r = await supabase.from('emerg_inspecoes').delete().eq('id', aberta.id);
      if (r.error) throw r.error;
      setEditando(null); setAbertaId(null);
      await carregar();
      onToast?.('Inspeção excluída.', 'success');
    } catch (e) {
      setErroModal(`Não foi possível excluir: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 space-y-4" data-testid="emerg-inspecoes-screen">
      <CabecalhoTela titulo="Inspeções dos Equipamentos de Emergência" sub="Ronda periódica da Brigada com checklist; ao concluir, a situação dos equipamentos é atualizada">
        {!aberta && anos.length > 1 && <select value={ano} onChange={e => setAnoSel(Number(e.target.value))} className={INPUT} aria-label="Ano" data-testid="sel-ano">{anos.map(a => <option key={a} value={a}>{a}</option>)}</select>}
        <BotaoAtualizar carregando={carregando} onClick={() => void carregar()} />
        <button type="button" onClick={() => { setErroModal(null); setNovo({ unidade: unidade === 'todas' ? 'Macaé' : unidade, data: hoje, responsavel: PADRAO_SIMULADO.responsavel, observacoes: '' }); }} className={BTN_PRIMARIO} data-testid="btn-nova-inspecao"><Plus className="w-3.5 h-3.5" />Nova inspeção</button>
      </CabecalhoTela>

      {carregando && inspecoes.length === 0 && equipamentos.length === 0 && !erro ? <Carregando texto="Carregando as inspeções…" />
        : erro && inspecoes.length === 0 && equipamentos.length === 0 ? <FalhaCarga erro={erro} />
        : aberta ? (
          <div className="space-y-3" data-testid="inspecao-aberta">
            <div className="flex flex-wrap items-center gap-2">
              <button type="button" onClick={() => setAbertaId(null)} className={BTN_SECUNDARIO} data-testid="btn-voltar"><ArrowLeft className="w-3.5 h-3.5" />Voltar</button>
              <SeloUnidade unidade={aberta.unidade} />
              <h3 className="text-sm font-bold text-slate-800">Inspeção de {dataBR(aberta.data)}</h3>
              <Selo classes={aberta.status === 'Concluída' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}>{aberta.status}</Selo>
              <span className="text-[11px] text-slate-500">Responsável: {aberta.responsavel ?? '—'}</span>
              <button type="button" onClick={() => { setErroModal(null); setEditando({ data: aberta.data, responsavel: aberta.responsavel ?? '', observacoes: aberta.observacoes ?? '' }); }} className={`${BTN_ICONE} ml-auto`} aria-label="Editar dados da inspeção" title="Editar dados" data-testid="btn-editar-inspecao"><Pencil className="w-4 h-4" /></button>
            </div>
            {aberta.observacoes && <p className="text-[11px] text-slate-500">{aberta.observacoes}</p>}
            <PainelInspecao key={`${aberta.id}-${versao}`} inspecao={aberta} itens={itensAberta} equips={equipMap} salvando={salvando}
              onSalvar={m => void salvarRespostas(m)} onConcluir={() => void concluir()} onReabrir={() => void reabrir()} onImprimir={marcas => imprimirInspecao(aberta, marcas)} />
          </div>
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Tile id="concluidas" rotulo={`Concluídas em ${ano}`} valor={resumo.concluidas} sub="com equipamentos atualizados" classes={TILE_VERDE} />
              <Tile id="andamento" rotulo="Em andamento" valor={resumo.andamento} sub={resumo.andamento ? 'faltam concluir' : 'nenhuma aberta'} classes={resumo.andamento ? TILE_ALERTA : TILE_NEUTRO} />
              <Tile id="nc" rotulo="Itens não conformes" valor={resumo.nc} sub={`nas inspeções de ${ano}`} classes={resumo.nc ? TILE_PERIGO : TILE_NEUTRO} />
              <Tile id="ultima" rotulo="Última inspeção" valor={resumo.ultima ? dataBR(resumo.ultima.data).slice(0, 5) : '—'} sub={resumo.ultima ? `${resumo.ultima.unidade} · ${dataBR(resumo.ultima.data)}` : 'nenhuma concluída'} classes={TILE_NEUTRO} />
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <Pills valor={unidade} onChange={setUnidade} rotulo="Filtrar por unidade" prefixo="un" opcoes={[{ valor: 'todas', rotulo: 'Todas as unidades' }, ...UNIDADES.map(u => ({ valor: u, rotulo: u }))]} />
              <div className="ml-auto flex flex-wrap gap-2">
                {UNIDADES.map(u => <button key={u} type="button" onClick={() => imprimirEmBranco(u)} disabled={equipsDaUnidade(u).length === 0} className={BTN_SECUNDARIO} data-testid={`branco-${u}`}><Printer className="w-3.5 h-3.5" />Checklist em branco — {u}</button>)}
              </div>
            </div>
            {doAno.length === 0 ? <Vazio testid="sem-inspecoes"><ClipboardCheck className="w-8 h-8 text-slate-300 mx-auto mb-2" />Nenhuma inspeção em {ano}. Use “Nova inspeção” para iniciar a ronda; o checklist nasce com os equipamentos da unidade.</Vazio> : (
              <ul className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100" data-testid="lista-inspecoes">
                {doAno.map(i => {
                  const c = contar(itensPor.get(i.id) ?? []);
                  return (
                    <li key={i.id} className="flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 hover:bg-slate-50" data-testid={`inspecao-${i.unidade}-${i.data}`}>
                      <p className="w-[78px] shrink-0 text-xs font-bold text-slate-800">{dataBR(i.data)}</p>
                      <SeloUnidade unidade={i.unidade} />
                      <div className="flex-1 min-w-[180px]">
                        <p className="text-xs font-semibold text-slate-700">{i.responsavel ?? 'Sem responsável'}</p>
                        <p className="text-[11px] text-slate-400">{c.respondidos}/{c.total} respondidos{c.naoConformes ? ` · ${c.naoConformes} não conf.` : ''}</p>
                      </div>
                      <Selo classes={i.status === 'Concluída' ? 'bg-emerald-100 text-emerald-700' : 'bg-blue-100 text-blue-700'}>{i.status}</Selo>
                      <div className="flex shrink-0">
                        <button type="button" onClick={() => imprimirInspecao(i)} className={BTN_ICONE} title="Imprimir" aria-label="Imprimir" data-testid={`imprimir-${i.unidade}-${i.data}`}><Printer className="w-4 h-4" /></button>
                        <button type="button" onClick={() => setAbertaId(i.id)} className={BTN_ICONE} title="Abrir" aria-label="Abrir" data-testid={`abrir-${i.unidade}-${i.data}`}><Pencil className="w-4 h-4" /></button>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="text-[11px] text-slate-400">O checklist usa as linhas de Equipamentos em uso. Quando a Brigada enviar o modelo oficial do checklist, ele entra aqui no lugar deste.</p>
          </div>
        )}

      {novo && (
        <Modal testid="modal-nova-inspecao" titulo="Nova inspeção" subtitulo="O checklist nasce com um item por linha de equipamento em uso da unidade." onClose={() => setNovo(null)} onSubmit={() => void criar()}
          podeSalvar={!!novo.data} salvando={salvando} erro={erroModal} rotuloSalvar="Criar inspeção" largura="max-w-lg">
          <div className="grid grid-cols-2 gap-3">
            <Rotulo texto="Unidade *"><select value={novo.unidade} onChange={e => setNovo({ ...novo, unidade: e.target.value as Unidade })} className={`${INPUT} w-full`} data-testid="n-unidade">{UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}</select></Rotulo>
            <Rotulo texto="Data *"><input type="date" value={novo.data} onChange={e => setNovo({ ...novo, data: e.target.value })} className={`${INPUT} w-full`} data-testid="n-data" /></Rotulo>
            <Rotulo texto="Responsável" className="col-span-2"><input value={novo.responsavel} onChange={e => setNovo({ ...novo, responsavel: e.target.value })} className={`${INPUT} w-full`} data-testid="n-responsavel" /></Rotulo>
            <Rotulo texto="Observações" className="col-span-2"><input value={novo.observacoes} onChange={e => setNovo({ ...novo, observacoes: e.target.value })} className={`${INPUT} w-full`} data-testid="n-obs" /></Rotulo>
          </div>
          <p className="text-[11px] text-slate-500" data-testid="n-resumo">{equipsDaUnidade(novo.unidade).length} itens serão criados para {novo.unidade}.</p>
        </Modal>
      )}

      {editando && aberta && (
        <Modal testid="modal-dados-inspecao" titulo="Dados da inspeção" subtitulo={`${aberta.unidade}`} onClose={() => setEditando(null)} onSubmit={() => void salvarDados()} podeSalvar={!!editando.data} salvando={salvando} erro={erroModal} largura="max-w-lg"
          rodapeEsquerda={<BotaoExcluir onClick={() => void excluir()} disabled={salvando} rotulo="Excluir inspeção" testid="btn-excluir-inspecao" />}>
          <div className="grid grid-cols-2 gap-3">
            <Rotulo texto="Data *"><input type="date" value={editando.data} onChange={e => setEditando({ ...editando, data: e.target.value })} className={`${INPUT} w-full`} data-testid="e-data" /></Rotulo>
            <Rotulo texto="Responsável"><input value={editando.responsavel} onChange={e => setEditando({ ...editando, responsavel: e.target.value })} className={`${INPUT} w-full`} data-testid="e-responsavel" /></Rotulo>
            <Rotulo texto="Observações" className="col-span-2"><input value={editando.observacoes} onChange={e => setEditando({ ...editando, observacoes: e.target.value })} className={`${INPUT} w-full`} data-testid="e-obs" /></Rotulo>
          </div>
        </Modal>
      )}
    </div>
  );
}
