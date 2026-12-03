'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Pencil, CheckCircle2, Search, Flame } from 'lucide-react';
import { supabase, hojeSP } from '@/lib/supabase';
import {
  UNIDADES, CATEGORIAS_EQUIP, SITUACOES_EQUIP, AGENTES_EXTINTOR, ALERTA_VALIDADE_DIAS, dataBR, estadoValidade, resumirEquipamentos,
  type Unidade, type Equipamento, type CategoriaEquip, type SituacaoEquip, type EstadoValidade,
} from '@/lib/emergencia';
import { useCarga, buscarTodas, normalizarEquipamento, msgErro } from './emergencia-dados';
import {
  INPUT, BTN_PRIMARIO, BTN_ICONE, Tile, TILE_NEUTRO, TILE_VERDE, TILE_ALERTA, TILE_PERIGO, Selo, SeloUnidade, Rotulo, Vazio, Carregando, FalhaCarga,
  BotaoAtualizar, CabecalhoTela, Pills, Modal, BotaoExcluir, type PropsTela,
} from './emergencia-ui';

// SMS › Gestão de Emergência › Equipamentos: extintores, hidrantes, pontos de mangueira, canhões de espuma (LGE), kits ambientais,
// casas de bombas (CMI), alarmes e contenções de cada unidade. A carga inicial vem dos planos IT-PECIP-001 e IT-PECIP-002 e entra
// como “A conferir”: a Brigada confere em campo e atualiza situação, recarga e testes.

async function ler(db: NonNullable<typeof supabase>) {
  return (await buscarTodas(db, 'emerg_equipamentos', 'unidade', 'categoria')).map(normalizarEquipamento);
}

const COR_SITUACAO: Record<SituacaoEquip, string> = {
  'A conferir': 'bg-slate-100 text-slate-600', Conforme: 'bg-emerald-100 text-emerald-700', 'Não conforme': 'bg-red-100 text-red-700', 'Em manutenção': 'bg-amber-100 text-amber-700',
};
const TEXTO_VALIDADE: Record<EstadoValidade, string> = { vencida: ' · vencida', 'vence-logo': ' · vence logo', 'em-dia': '', 'sem-data': '' };
const COR_VALIDADE: Record<EstadoValidade, string> = { vencida: 'text-red-600 font-semibold', 'vence-logo': 'text-amber-600 font-semibold', 'em-dia': 'text-slate-500', 'sem-data': 'text-slate-300' };

interface FormEquip {
  unidade: Unidade; categoria: CategoriaEquip; local: string; tipo: string; capacidade: string; quantidade: string; detalhe: string; identificacao: string;
  situacao: SituacaoEquip; ultima_inspecao: string; validade_recarga: string; validade_teste: string; fonte: string; observacoes: string; ativo: boolean; ordem: string;
}
const formVazio = (unidade: Unidade, categoria: CategoriaEquip): FormEquip => ({
  unidade, categoria, local: '', tipo: '', capacidade: '', quantidade: '1', detalhe: '', identificacao: '', situacao: 'A conferir',
  ultima_inspecao: '', validade_recarga: '', validade_teste: '', fonte: '', observacoes: '', ativo: true, ordem: '',
});
const formDe = (e: Equipamento): FormEquip => ({
  unidade: e.unidade, categoria: e.categoria, local: e.local, tipo: e.tipo ?? '', capacidade: e.capacidade ?? '', quantidade: String(e.quantidade), detalhe: e.detalhe ?? '',
  identificacao: e.identificacao ?? '', situacao: e.situacao, ultima_inspecao: e.ultima_inspecao ?? '', validade_recarga: e.validade_recarga ?? '', validade_teste: e.validade_teste ?? '',
  fonte: e.fonte ?? '', observacoes: e.observacoes ?? '', ativo: e.ativo, ordem: String(e.ordem),
});

function validarEquip(f: FormEquip): string | null {
  if (!f.local.trim()) return 'Informe o local do equipamento.';
  const q = Number(f.quantidade);
  if (!Number.isInteger(q) || q < 1 || q > 9999) return 'A quantidade vai de 1 a 9999.';
  if (f.ordem && !Number.isInteger(Number(f.ordem))) return 'A ordem precisa ser um número inteiro.';
  return null;
}

export default function EmergenciaEquipamentosScreen({ onToast }: PropsTela) {
  const [hoje] = useState(() => hojeSP());
  const { dados: equips, carregando, erro, carregar } = useCarga(ler, [] as Equipamento[]);

  const [unidade, setUnidade] = useState<Unidade | 'todas'>('todas');
  const [categoria, setCategoria] = useState<CategoriaEquip | 'todas'>('todas');
  const [situacao, setSituacao] = useState<SituacaoEquip | 'todas'>('todas');
  const [busca, setBusca] = useState('');

  const [modal, setModal] = useState<{ equip: Equipamento | null } | null>(null);
  const [f, setF] = useState<FormEquip>(formVazio('Macaé', 'Extintor'));
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState<string | null>(null);

  const daUnidade = useMemo(() => equips.filter(e => unidade === 'todas' || e.unidade === unidade), [equips, unidade]);
  const resumo = useMemo(() => resumirEquipamentos(daUnidade, hoje), [daUnidade, hoje]);
  const filtrados = useMemo(() => {
    const q = busca.trim().toLowerCase();
    return daUnidade.filter(e =>
      (categoria === 'todas' || e.categoria === categoria) && (situacao === 'todas' || e.situacao === situacao)
      && (!q || [e.local, e.tipo, e.capacidade, e.detalhe, e.identificacao].some(t => (t ?? '').toLowerCase().includes(q))));
  }, [daUnidade, categoria, situacao, busca]);
  const grupos = useMemo(() => CATEGORIAS_EQUIP.map(c => ({
    categoria: c,
    linhas: filtrados.filter(e => e.categoria === c).sort((a, b) => a.unidade.localeCompare(b.unidade) || a.ordem - b.ordem || a.local.localeCompare(b.local)),
  })).filter(g => g.linhas.length > 0), [filtrados]);
  const porCategoria = useMemo(() => CATEGORIAS_EQUIP.map(c => ({
    categoria: c,
    por: Object.fromEntries(UNIDADES.map(u => [u, equips.filter(e => e.ativo && e.categoria === c && e.unidade === u).reduce((n, e) => n + e.quantidade, 0)])) as Record<Unidade, number>,
  })).filter(c => UNIDADES.some(u => c.por[u] > 0)), [equips]);

  const abrir = (e: Equipamento | null) => {
    setErroModal(null);
    setF(e ? formDe(e) : formVazio(unidade === 'todas' ? 'Macaé' : unidade, categoria === 'todas' ? 'Extintor' : categoria));
    setModal({ equip: e });
  };
  const fechar = () => { setModal(null); setErroModal(null); };
  const set = <K extends keyof FormEquip>(k: K, v: FormEquip[K]) => setF(p => ({ ...p, [k]: v }));
  const problema = validarEquip(f);

  const salvar = async () => {
    if (!supabase || !modal || problema) return;
    setSalvando(true); setErroModal(null);
    try {
      const existente = modal.equip;
      const ordemAuto = equips.filter(e => e.unidade === f.unidade && e.categoria === f.categoria).reduce((n, e) => Math.max(n, e.ordem), 0) + 1;
      const payload = {
        unidade: f.unidade, categoria: f.categoria, local: f.local.trim(), tipo: f.tipo.trim() || null, capacidade: f.capacidade.trim() || null,
        quantidade: Number(f.quantidade), detalhe: f.detalhe.trim() || null, identificacao: f.identificacao.trim() || null, situacao: f.situacao,
        ultima_inspecao: f.ultima_inspecao || null, validade_recarga: f.validade_recarga || null, validade_teste: f.validade_teste || null,
        fonte: f.fonte.trim() || null, observacoes: f.observacoes.trim() || null, ativo: f.ativo, ordem: f.ordem ? Number(f.ordem) : (existente?.ordem ?? ordemAuto),
      };
      const { error } = existente
        ? await supabase.from('emerg_equipamentos').update(payload).eq('id', existente.id)
        : await supabase.from('emerg_equipamentos').insert(payload);
      if (error) throw error;
      await carregar();
      onToast?.(existente ? 'Equipamento atualizado.' : 'Equipamento incluído.', 'success');
      fechar();
    } catch (e) {
      setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    const e = modal?.equip;
    if (!e || !supabase) return;
    if (!window.confirm(`Excluir “${e.categoria} — ${e.local}”? As inspeções antigas guardam o retrato do equipamento e continuam. Se ele só saiu de uso, prefira desmarcar “Em uso”.`)) return;
    setSalvando(true); setErroModal(null);
    try {
      const { error } = await supabase.from('emerg_equipamentos').delete().eq('id', e.id);
      if (error) throw error;
      await carregar();
      onToast?.('Equipamento excluído.', 'success');
      fechar();
    } catch (err) {
      setErroModal(`Não foi possível excluir: ${msgErro(err)}`);
    } finally {
      setSalvando(false);
    }
  };

  const conferido = async (e: Equipamento) => {
    if (!supabase) return;
    setOcupado(e.id);
    try {
      const { error } = await supabase.from('emerg_equipamentos').update({ situacao: 'Conforme', ultima_inspecao: hoje }).eq('id', e.id);
      if (error) throw error;
      await carregar();
      onToast?.('Marcado como conforme, conferido hoje.', 'success');
    } catch (err) {
      onToast?.(`Não foi possível salvar: ${msgErro(err)}`, 'error');
    } finally {
      setOcupado(null);
    }
  };

  const nUnidades = (lista: Equipamento[], cat: CategoriaEquip) => lista.filter(e => e.ativo && e.categoria === cat).reduce((n, e) => n + e.quantidade, 0);

  return (
    <div className="p-4 sm:p-6 space-y-4" data-testid="emerg-equipamentos-screen">
      <CabecalhoTela titulo="Equipamentos de Combate a Incêndio e Emergência" sub="Inventário por unidade, situação e validades (recarga e teste)">
        <BotaoAtualizar carregando={carregando} onClick={() => void carregar()} />
        <button type="button" onClick={() => abrir(null)} className={BTN_PRIMARIO} data-testid="btn-novo-equipamento"><Plus className="w-3.5 h-3.5" />Novo equipamento</button>
      </CabecalhoTela>

      {carregando && equips.length === 0 && !erro ? <Carregando texto="Carregando os equipamentos…" />
        : erro && equips.length === 0 ? <FalhaCarga erro={erro} />
        : (
          <>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Tile id="extintores" rotulo="Extintores" valor={resumo.extintores} sub={unidade === 'todas' ? 'unidades nas duas bases' : `unidades em ${unidade}`} classes={TILE_NEUTRO} />
              <Tile id="aconferir" rotulo="A conferir em campo" valor={resumo.aConferir} sub="linhas ainda não conferidas" classes={resumo.aConferir ? TILE_ALERTA : TILE_VERDE} />
              <Tile id="validades" rotulo="Validade vencida" valor={resumo.vencidos} sub={`${resumo.vencemLogo} vencem em ${ALERTA_VALIDADE_DIAS} dias`} classes={resumo.vencidos ? TILE_PERIGO : resumo.vencemLogo ? TILE_ALERTA : TILE_NEUTRO} />
              <Tile id="problemas" rotulo="Não conformes / manutenção" valor={resumo.naoConformes + resumo.emManutencao} sub={`${resumo.naoConformes} não conf. · ${resumo.emManutencao} em manutenção`} classes={resumo.naoConformes ? TILE_PERIGO : resumo.emManutencao ? TILE_ALERTA : TILE_NEUTRO} />
            </div>

            <section className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
              <table className="w-full text-xs" data-testid="resumo-categorias">
                <thead><tr className="text-left text-[10px] uppercase tracking-wide text-slate-500 border-b border-slate-100">
                  <th className="px-4 py-2.5 font-bold">Resumo por tipo (unidades)</th>{UNIDADES.map(u => <th key={u} className="px-3 py-2.5 font-bold text-right">{u}</th>)}
                </tr></thead>
                <tbody className="divide-y divide-slate-100">
                  {porCategoria.map(c => (
                    <tr key={c.categoria} className="hover:bg-slate-50 cursor-pointer" onClick={() => setCategoria(categoria === c.categoria ? 'todas' : c.categoria)} data-testid={`resumo-${c.categoria}`}>
                      <td className={`px-4 py-1.5 font-medium ${categoria === c.categoria ? 'text-emerald-700' : 'text-slate-700'}`}>{c.categoria}</td>
                      {UNIDADES.map(u => <td key={u} className="px-3 py-1.5 text-right text-slate-600 tabular-nums" data-testid={`resumo-${c.categoria}-${u}`}>{c.por[u] || '—'}</td>)}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>

            <div className="flex flex-wrap items-center gap-2">
              <Pills valor={unidade} onChange={setUnidade} rotulo="Filtrar por unidade" prefixo="un" opcoes={[{ valor: 'todas', rotulo: 'Todas as unidades' }, ...UNIDADES.map(u => ({ valor: u, rotulo: u }))]} />
              <select value={situacao} onChange={e => setSituacao(e.target.value as SituacaoEquip | 'todas')} className={INPUT} aria-label="Situação" data-testid="f-filtro-situacao">
                <option value="todas">Todas as situações</option>{SITUACOES_EQUIP.map(s => <option key={s} value={s}>{s}</option>)}
              </select>
              <div className="relative">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" />
                <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar local, tipo…" aria-label="Buscar" className={`${INPUT} pl-8 w-52`} data-testid="f-busca" />
              </div>
              {categoria !== 'todas' && <button type="button" onClick={() => setCategoria('todas')} className="text-[11px] font-semibold text-emerald-700 hover:underline" data-testid="limpar-categoria">Tipo: {categoria} ✕</button>}
            </div>

            {equips.length === 0 ? <Vazio testid="sem-equipamentos"><Flame className="w-8 h-8 text-slate-300 mx-auto mb-2" />Nenhum equipamento cadastrado. Use “Novo equipamento”.</Vazio>
              : grupos.length === 0 ? <Vazio testid="sem-resultado">Nenhum equipamento neste filtro.</Vazio>
              : grupos.map(g => (
                <section key={g.categoria} className="bg-white border border-slate-200 rounded-xl" data-testid={`grupo-${g.categoria}`}>
                  <div className="flex items-center justify-between px-4 py-2.5 border-b border-slate-100">
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">{g.categoria}</h3>
                    <span className="text-[11px] text-slate-400" data-testid={`total-${g.categoria}`}>{nUnidades(g.linhas, g.categoria)} {nUnidades(g.linhas, g.categoria) === 1 ? 'unidade' : 'unidades'} · {g.linhas.length} {g.linhas.length === 1 ? 'linha' : 'linhas'}</span>
                  </div>
                  <ul className="divide-y divide-slate-100">
                    {g.linhas.map(e => {
                      const vr = estadoValidade(e.validade_recarga, hoje), vt = estadoValidade(e.validade_teste, hoje);
                      return (
                        <li key={e.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2 hover:bg-slate-50 ${e.ativo ? '' : 'opacity-50'}`} data-testid={`equip-${e.id}`}>
                          {unidade === 'todas' && <SeloUnidade unidade={e.unidade} />}
                          <div className="flex-1 min-w-[200px]">
                            <p className="text-xs font-semibold text-slate-700">{e.local}{!e.ativo && <span className="ml-1.5 text-[10px] font-normal text-slate-400">(fora de uso)</span>}</p>
                            <p className="text-[11px] text-slate-400">{[e.tipo, e.capacidade, e.identificacao ? `nº ${e.identificacao}` : '', e.detalhe].filter(Boolean).join(' · ') || '—'}</p>
                            {e.observacoes && <p className="text-[10px] text-amber-700">{e.observacoes}</p>}
                          </div>
                          <span className="text-xs font-bold text-slate-700 w-10 text-right tabular-nums" title="Quantidade">×{e.quantidade}</span>
                          <div className="text-[10px] w-[132px] leading-snug">
                            <p className={COR_VALIDADE[vr]} title="Validade da recarga / teste das mangueiras">Recarga: {e.validade_recarga ? dataBR(e.validade_recarga) : '—'}{TEXTO_VALIDADE[vr]}</p>
                            <p className={COR_VALIDADE[vt]} title="Teste hidrostático">Teste: {e.validade_teste ? dataBR(e.validade_teste) : '—'}{TEXTO_VALIDADE[vt]}</p>
                          </div>
                          <Selo classes={COR_SITUACAO[e.situacao]} title={e.ultima_inspecao ? `Conferido em ${dataBR(e.ultima_inspecao)}` : undefined}>{e.situacao}</Selo>
                          <div className="flex shrink-0">
                            <button type="button" onClick={() => void conferido(e)} disabled={ocupado === e.id || (e.situacao === 'Conforme' && e.ultima_inspecao === hoje)} className={BTN_ICONE} title="Marcar como conforme (conferido hoje)" aria-label="Marcar como conforme" data-testid={`conferir-${e.id}`}><CheckCircle2 className="w-4 h-4" /></button>
                            <button type="button" onClick={() => abrir(e)} className={BTN_ICONE} title="Editar" aria-label="Editar" data-testid={`editar-${e.id}`}><Pencil className="w-4 h-4" /></button>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            <p className="text-[11px] text-slate-400">Carga inicial: quantidades dos planos IT-PECIP-001 (Macaé) e IT-PECIP-002 (Rio das Ostras), rev. R00 de 24/04/2024 — todas como “A conferir” até a Brigada confirmar em campo. Validades de recarga e de teste dependem das etiquetas dos equipamentos.</p>
          </>
        )}

      {modal && (
        <Modal testid="modal-equipamento" titulo={modal.equip ? 'Editar equipamento' : 'Novo equipamento'} subtitulo={modal.equip?.fonte ?? undefined}
          onClose={fechar} onSubmit={() => void salvar()} podeSalvar={!problema} salvando={salvando} erro={erroModal} largura="max-w-3xl"
          rodapeEsquerda={modal.equip ? <BotaoExcluir onClick={() => void excluir()} disabled={salvando} rotulo="Excluir" testid="btn-excluir-equipamento" /> : undefined}>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <Rotulo texto="Unidade *"><select value={f.unidade} onChange={e => set('unidade', e.target.value as Unidade)} className={`${INPUT} w-full`} data-testid="f-unidade">{UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}</select></Rotulo>
            <Rotulo texto="Tipo de equipamento *" className="col-span-2"><select value={f.categoria} onChange={e => set('categoria', e.target.value as CategoriaEquip)} className={`${INPUT} w-full`} data-testid="f-categoria">{CATEGORIAS_EQUIP.map(c => <option key={c} value={c}>{c}</option>)}</select></Rotulo>
            <Rotulo texto="Quantidade *"><input value={f.quantidade} onChange={e => set('quantidade', e.target.value)} inputMode="numeric" className={`${INPUT} w-full`} data-testid="f-quantidade" /></Rotulo>
            <Rotulo texto="Local *" className="col-span-2 sm:col-span-4"><input value={f.local} onChange={e => set('local', e.target.value)} className={`${INPUT} w-full`} data-testid="f-local" placeholder="Galpão Operacional, Portaria…" /></Rotulo>
            <Rotulo texto={f.categoria === 'Extintor' ? 'Agente extintor' : 'Tipo'} className="col-span-2">
              <input value={f.tipo} onChange={e => set('tipo', e.target.value)} list="agentes-extintor" className={`${INPUT} w-full`} data-testid="f-tipo" />
              <datalist id="agentes-extintor">{AGENTES_EXTINTOR.map(a => <option key={a} value={a} />)}</datalist>
            </Rotulo>
            <Rotulo texto="Capacidade" className="col-span-1"><input value={f.capacidade} onChange={e => set('capacidade', e.target.value)} className={`${INPUT} w-full`} data-testid="f-capacidade" placeholder="6 kg, 10 L…" /></Rotulo>
            <Rotulo texto="Nº / selo / patrimônio" className="col-span-1"><input value={f.identificacao} onChange={e => set('identificacao', e.target.value)} className={`${INPUT} w-full`} data-testid="f-identificacao" /></Rotulo>
            <Rotulo texto="Detalhe (mangueiras, bombas, conteúdo do kit…)" className="col-span-2 sm:col-span-4"><input value={f.detalhe} onChange={e => set('detalhe', e.target.value)} className={`${INPUT} w-full`} data-testid="f-detalhe" /></Rotulo>
            <Rotulo texto="Situação"><select value={f.situacao} onChange={e => set('situacao', e.target.value as SituacaoEquip)} className={`${INPUT} w-full`} data-testid="f-situacao">{SITUACOES_EQUIP.map(s => <option key={s} value={s}>{s}</option>)}</select></Rotulo>
            <Rotulo texto="Última conferência"><input type="date" value={f.ultima_inspecao} onChange={e => set('ultima_inspecao', e.target.value)} className={`${INPUT} w-full`} data-testid="f-ultima" /></Rotulo>
            <Rotulo texto="Validade da recarga"><input type="date" value={f.validade_recarga} onChange={e => set('validade_recarga', e.target.value)} className={`${INPUT} w-full`} data-testid="f-recarga" /></Rotulo>
            <Rotulo texto="Validade do teste"><input type="date" value={f.validade_teste} onChange={e => set('validade_teste', e.target.value)} className={`${INPUT} w-full`} data-testid="f-teste" /></Rotulo>
            <Rotulo texto="Observações" className="col-span-2 sm:col-span-3"><input value={f.observacoes} onChange={e => set('observacoes', e.target.value)} className={`${INPUT} w-full`} data-testid="f-obs" /></Rotulo>
            <Rotulo texto="Ordem na lista"><input value={f.ordem} onChange={e => set('ordem', e.target.value)} inputMode="numeric" className={`${INPUT} w-full`} placeholder="automática" /></Rotulo>
            <label className="col-span-2 flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" checked={f.ativo} onChange={e => set('ativo', e.target.checked)} className="accent-emerald-600" data-testid="f-ativo" /> Em uso (desmarque quando o equipamento sair de operação)</label>
          </div>
          {f.identificacao.trim() && Number(f.quantidade) > 1 && <p className="text-[11px] text-amber-700">Com nº/selo informado, use uma linha por equipamento (quantidade 1).</p>}
          {problema && <p className="text-[11px] text-amber-700" data-testid="aviso-validacao">{problema}</p>}
        </Modal>
      )}
    </div>
  );
}
