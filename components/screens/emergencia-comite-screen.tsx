'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Pencil, Printer, Phone, ShieldAlert, Users } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  UNIDADES, CATEGORIAS_CONTATO, UNIDADES_CONTATO, montarContatosHtml,
  type Unidade, type MembroComite, type Contato, type CategoriaContato, type UnidadeContato,
} from '@/lib/emergencia';
import { useCarga, buscarTodas, normalizarMembroComite, normalizarContato, msgErro } from './emergencia-dados';
import {
  INPUT, BTN_PRIMARIO, BTN_SECUNDARIO, BTN_ICONE, Selo, SeloUnidade, Rotulo, Vazio, Carregando, FalhaCarga, BotaoAtualizar, CabecalhoTela, Pills, Modal, BotaoExcluir, type PropsTela,
} from './emergencia-ui';

// SMS › Gestão de Emergência › Comitê de Crises: quem integra o Comitê (papéis e contato) e a lista de contatos de emergência por unidade
// (equipe interna, órgãos externos, hospitais, apoio e resgate), pronta para imprimir e afixar.

async function ler(db: NonNullable<typeof supabase>) {
  const [membros, contatos] = await Promise.all([
    buscarTodas(db, 'emerg_comite_membros', 'ordem').then(l => l.map(normalizarMembroComite)),
    buscarTodas(db, 'emerg_contatos', 'categoria', 'ordem').then(l => l.map(normalizarContato)),
  ]);
  return { membros, contatos };
}
const VAZIO = { membros: [] as MembroComite[], contatos: [] as Contato[] };

type Aba = 'comite' | 'contatos';
interface FormMembro { nome: string; cargo: string; papel: string; contato: string; observacoes: string; ordem: string; ativo: boolean }
interface FormContato { categoria: CategoriaContato; unidade: UnidadeContato; nome: string; funcao: string; telefone: string; observacoes: string; ordem: string }

const TITULO_CATEGORIA: Record<CategoriaContato, string> = { 'Equipe interna': 'Equipe interna', 'Órgão externo': 'Órgãos externos', Hospital: 'Hospitais', 'Apoio e resgate': 'Apoio e resgate' };

export default function EmergenciaComiteScreen({ onToast }: PropsTela) {
  const { dados, carregando, erro, carregar } = useCarga(ler, VAZIO);
  const { membros, contatos } = dados;

  const [aba, setAba] = useState<Aba>('comite');
  const [unidade, setUnidade] = useState<Unidade>('Macaé');
  const [modalMembro, setModalMembro] = useState<{ membro: MembroComite | null } | null>(null);
  const [fm, setFm] = useState<FormMembro>({ nome: '', cargo: '', papel: '', contato: '', observacoes: '', ordem: '', ativo: true });
  const [modalContato, setModalContato] = useState<{ contato: Contato | null } | null>(null);
  const [fc, setFc] = useState<FormContato>({ categoria: 'Equipe interna', unidade: 'Macaé', nome: '', funcao: '', telefone: '', observacoes: '', ordem: '' });
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);

  const contatosDaUnidade = useMemo(() => contatos.filter(c => c.unidade === unidade || c.unidade === 'Todas'), [contatos, unidade]);
  const membrosOrdenados = useMemo(() => [...membros].sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome)), [membros]);

  // ─── comitê ───────────────────────────────────────────────────────────────
  const abrirMembro = (m: MembroComite | null) => {
    setErroModal(null);
    setFm(m ? { nome: m.nome, cargo: m.cargo ?? '', papel: m.papel ?? '', contato: m.contato ?? '', observacoes: m.observacoes ?? '', ordem: String(m.ordem), ativo: m.ativo } : { nome: '', cargo: '', papel: '', contato: '', observacoes: '', ordem: '', ativo: true });
    setModalMembro({ membro: m });
  };
  const ordemMembroInvalida = !!fm.ordem && !Number.isInteger(Number(fm.ordem));
  const salvarMembro = async () => {
    if (!supabase || !modalMembro || !fm.nome.trim() || ordemMembroInvalida) return;
    setSalvando(true); setErroModal(null);
    try {
      const existente = modalMembro.membro;
      const ordemAuto = membros.reduce((n, m) => Math.max(n, m.ordem), 0) + 1;
      const payload = { nome: fm.nome.trim(), cargo: fm.cargo.trim() || null, papel: fm.papel.trim() || null, contato: fm.contato.trim() || null, observacoes: fm.observacoes.trim() || null, ativo: fm.ativo, ordem: fm.ordem ? Number(fm.ordem) : (existente?.ordem ?? ordemAuto) };
      const { error } = existente ? await supabase.from('emerg_comite_membros').update(payload).eq('id', existente.id) : await supabase.from('emerg_comite_membros').insert(payload);
      if (error) throw error;
      await carregar();
      onToast?.(existente ? 'Membro atualizado.' : 'Membro incluído no Comitê.', 'success');
      setModalMembro(null);
    } catch (e) {
      setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };
  const excluirMembro = async () => {
    const m = modalMembro?.membro;
    if (!m || !supabase) return;
    if (!window.confirm(`Tirar ${m.nome} do Comitê de Crises? Se ele só saiu do Comitê, prefira desmarcar “Ativo”.`)) return;
    setSalvando(true); setErroModal(null);
    try {
      const { error } = await supabase.from('emerg_comite_membros').delete().eq('id', m.id);
      if (error) throw error;
      await carregar();
      onToast?.('Membro removido.', 'success');
      setModalMembro(null);
    } catch (e) {
      setErroModal(`Não foi possível remover: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  // ─── contatos ─────────────────────────────────────────────────────────────
  const abrirContato = (c: Contato | null) => {
    setErroModal(null);
    setFc(c ? { categoria: c.categoria, unidade: c.unidade, nome: c.nome, funcao: c.funcao ?? '', telefone: c.telefone ?? '', observacoes: c.observacoes ?? '', ordem: String(c.ordem) } : { categoria: 'Equipe interna', unidade, nome: '', funcao: '', telefone: '', observacoes: '', ordem: '' });
    setModalContato({ contato: c });
  };
  const ordemContatoInvalida = !!fc.ordem && !Number.isInteger(Number(fc.ordem));
  const salvarContato = async () => {
    if (!supabase || !modalContato || !fc.nome.trim() || ordemContatoInvalida) return;
    setSalvando(true); setErroModal(null);
    try {
      const existente = modalContato.contato;
      const ordemAuto = contatos.reduce((n, c) => Math.max(n, c.ordem), 0) + 1;
      const payload = { categoria: fc.categoria, unidade: fc.unidade, nome: fc.nome.trim(), funcao: fc.funcao.trim() || null, telefone: fc.telefone.trim() || null, observacoes: fc.observacoes.trim() || null, ordem: fc.ordem ? Number(fc.ordem) : (existente?.ordem ?? ordemAuto) };
      const { error } = existente ? await supabase.from('emerg_contatos').update(payload).eq('id', existente.id) : await supabase.from('emerg_contatos').insert(payload);
      if (error) throw error;
      await carregar();
      onToast?.(existente ? 'Contato atualizado.' : 'Contato incluído.', 'success');
      setModalContato(null);
    } catch (e) {
      setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };
  const excluirContato = async () => {
    const c = modalContato?.contato;
    if (!c || !supabase) return;
    if (!window.confirm(`Excluir o contato “${c.nome}”?`)) return;
    setSalvando(true); setErroModal(null);
    try {
      const { error } = await supabase.from('emerg_contatos').delete().eq('id', c.id);
      if (error) throw error;
      await carregar();
      onToast?.('Contato excluído.', 'success');
      setModalContato(null);
    } catch (e) {
      setErroModal(`Não foi possível excluir: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const imprimir = () => {
    const pw = window.open('', '_blank');
    if (!pw) { onToast?.('Permita pop-ups para imprimir os contatos.', 'error'); return; }
    pw.document.write(montarContatosHtml(unidade, contatos, membros, window.location.origin));
    pw.document.close();
  };

  const abas: Array<{ id: Aba; rotulo: string; icone: React.ReactNode; n: number }> = [
    { id: 'comite', rotulo: 'Comitê de Crises', icone: <Users className="w-3.5 h-3.5" />, n: membros.filter(m => m.ativo).length },
    { id: 'contatos', rotulo: 'Contatos de emergência', icone: <Phone className="w-3.5 h-3.5" />, n: contatos.length },
  ];

  return (
    <div className="p-4 sm:p-6 space-y-4" data-testid="emerg-comite-screen">
      <CabecalhoTela titulo="Comitê de Crises e Contatos de Emergência" sub="Quem decide numa crise e a quem ligar em cada unidade">
        <BotaoAtualizar carregando={carregando} onClick={() => void carregar()} />
        {aba === 'comite'
          ? <button type="button" onClick={() => abrirMembro(null)} className={BTN_PRIMARIO} data-testid="btn-novo-membro"><Plus className="w-3.5 h-3.5" />Novo membro</button>
          : <>
              <button type="button" onClick={imprimir} className={BTN_SECUNDARIO} data-testid="btn-imprimir-contatos"><Printer className="w-3.5 h-3.5" />Imprimir — {unidade}</button>
              <button type="button" onClick={() => abrirContato(null)} className={BTN_PRIMARIO} data-testid="btn-novo-contato"><Plus className="w-3.5 h-3.5" />Novo contato</button>
            </>}
      </CabecalhoTela>

      <div className="flex gap-1 border-b border-slate-200 overflow-x-auto" role="tablist">
        {abas.map(a => (
          <button key={a.id} type="button" role="tab" aria-selected={aba === a.id} data-testid={`aba-${a.id}`} onClick={() => setAba(a.id)}
            className={`shrink-0 flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-semibold border-b-2 -mb-px whitespace-nowrap ${aba === a.id ? 'border-emerald-600 text-emerald-700' : 'border-transparent text-slate-500 hover:text-slate-800'}`}>
            {a.icone}{a.rotulo}<span className={`px-1.5 py-0.5 rounded-full text-[10px] ${aba === a.id ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>{a.n}</span>
          </button>
        ))}
      </div>

      {carregando && membros.length === 0 && contatos.length === 0 && !erro ? <Carregando texto="Carregando…" />
        : erro && membros.length === 0 && contatos.length === 0 ? <FalhaCarga erro={erro} />
        : aba === 'comite' ? (
          membros.length === 0 ? (
            <Vazio testid="sem-comite"><ShieldAlert className="w-8 h-8 text-slate-300 mx-auto mb-2" />O Comitê de Crises ainda não foi cadastrado. Use “Novo membro” com nome, cargo e papel (coordenação, comunicação, jurídico…), ou envie a composição para eu lançar.</Vazio>
          ) : (
            <ul className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100" data-testid="lista-comite">
              {membrosOrdenados.map(m => (
                <li key={m.id} className={`flex flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 hover:bg-slate-50 ${m.ativo ? '' : 'opacity-50'}`} data-testid={`membro-${m.id}`}>
                  <div className="flex-1 min-w-[200px]">
                    <p className="text-xs font-semibold text-slate-700">{m.nome}{!m.ativo && <span className="ml-1.5 text-[10px] font-normal text-slate-400">(inativo)</span>}</p>
                    <p className="text-[11px] text-slate-400">{[m.cargo, m.contato].filter(Boolean).join(' · ') || '—'}</p>
                  </div>
                  {m.papel && <Selo classes="bg-violet-100 text-violet-700">{m.papel}</Selo>}
                  <button type="button" onClick={() => abrirMembro(m)} className={BTN_ICONE} title="Editar" aria-label={`Editar ${m.nome}`} data-testid={`editar-membro-${m.id}`}><Pencil className="w-4 h-4" /></button>
                </li>
              ))}
            </ul>
          )
        ) : (
          <div className="space-y-4" data-testid="painel-contatos">
            <Pills valor={unidade} onChange={setUnidade} rotulo="Unidade" prefixo="un" opcoes={UNIDADES.map(u => ({ valor: u, rotulo: u, n: contatos.filter(c => c.unidade === u || c.unidade === 'Todas').length }))} />
            {contatosDaUnidade.length === 0 ? <Vazio testid="sem-contatos">Nenhum contato para {unidade}.</Vazio> : CATEGORIAS_CONTATO.map(cat => {
              const lista = contatosDaUnidade.filter(c => c.categoria === cat).sort((a, b) => a.ordem - b.ordem);
              if (lista.length === 0) return null;
              return (
                <section key={cat} className="bg-white border border-slate-200 rounded-xl" data-testid={`contatos-${cat}`}>
                  <div className="px-4 py-2.5 border-b border-slate-100 text-xs font-bold text-slate-700 uppercase tracking-wide">{TITULO_CATEGORIA[cat]} <span className="font-normal text-slate-400 normal-case">· {lista.length}</span></div>
                  <ul className="divide-y divide-slate-100">
                    {lista.map(c => (
                      <li key={c.id} className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2 hover:bg-slate-50" data-testid={`contato-${c.id}`}>
                        <div className="flex-1 min-w-[200px]">
                          <p className="text-xs font-semibold text-slate-700">{c.nome}{c.funcao && <span className="font-normal text-slate-400"> · {c.funcao}</span>}</p>
                          {c.observacoes && <p className="text-[11px] text-amber-700">{c.observacoes}</p>}
                        </div>
                        {c.unidade === 'Todas' && <SeloUnidade unidade="Todas" />}
                        <span className={`text-xs tabular-nums ${c.telefone ? 'text-slate-700 font-medium' : 'text-slate-300'}`}>{c.telefone ?? 'sem telefone'}</span>
                        <button type="button" onClick={() => abrirContato(c)} className={BTN_ICONE} title="Editar" aria-label={`Editar ${c.nome}`} data-testid={`editar-contato-${c.id}`}><Pencil className="w-4 h-4" /></button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
            <p className="text-[11px] text-slate-400">Contatos marcados “Todas” valem para Macaé e Rio das Ostras. Fonte: planos IT-PECIP-001 e IT-PECIP-002 (rev. R00 de 24/04/2024) e relatórios de simulado. Confira os telefones antes de afixar.</p>
          </div>
        )}

      {modalMembro && (
        <Modal testid="modal-membro" titulo={modalMembro.membro ? 'Editar membro do Comitê' : 'Novo membro do Comitê'} onClose={() => setModalMembro(null)} onSubmit={() => void salvarMembro()} podeSalvar={fm.nome.trim().length > 0 && !ordemMembroInvalida} salvando={salvando} erro={erroModal} largura="max-w-lg"
          rodapeEsquerda={modalMembro.membro ? <BotaoExcluir onClick={() => void excluirMembro()} disabled={salvando} rotulo="Remover" testid="btn-excluir-membro" /> : undefined}>
          <div className="grid grid-cols-2 gap-3">
            <Rotulo texto="Nome *" className="col-span-2"><input value={fm.nome} onChange={e => setFm({ ...fm, nome: e.target.value })} className={`${INPUT} w-full`} data-testid="m-nome" /></Rotulo>
            <Rotulo texto="Cargo"><input value={fm.cargo} onChange={e => setFm({ ...fm, cargo: e.target.value })} className={`${INPUT} w-full`} data-testid="m-cargo" /></Rotulo>
            <Rotulo texto="Papel no Comitê"><input value={fm.papel} onChange={e => setFm({ ...fm, papel: e.target.value })} className={`${INPUT} w-full`} placeholder="Coordenação, comunicação…" data-testid="m-papel" /></Rotulo>
            <Rotulo texto="Contato (telefone / e-mail)" className="col-span-2"><input value={fm.contato} onChange={e => setFm({ ...fm, contato: e.target.value })} className={`${INPUT} w-full`} data-testid="m-contato" /></Rotulo>
            <Rotulo texto="Observações" className="col-span-2"><input value={fm.observacoes} onChange={e => setFm({ ...fm, observacoes: e.target.value })} className={`${INPUT} w-full`} data-testid="m-obs" /></Rotulo>
            <Rotulo texto="Ordem"><input value={fm.ordem} onChange={e => setFm({ ...fm, ordem: e.target.value })} inputMode="numeric" className={`${INPUT} w-full ${ordemMembroInvalida ? 'border-red-400' : ''}`} placeholder="automática" data-testid="m-ordem" /></Rotulo>
            <label className="flex items-center gap-2 text-xs text-slate-700 self-end pb-2"><input type="checkbox" checked={fm.ativo} onChange={e => setFm({ ...fm, ativo: e.target.checked })} className="accent-emerald-600" data-testid="m-ativo" /> Ativo</label>
          </div>
        </Modal>
      )}

      {modalContato && (
        <Modal testid="modal-contato" titulo={modalContato.contato ? 'Editar contato' : 'Novo contato'} onClose={() => setModalContato(null)} onSubmit={() => void salvarContato()} podeSalvar={fc.nome.trim().length > 0 && !ordemContatoInvalida} salvando={salvando} erro={erroModal} largura="max-w-lg"
          rodapeEsquerda={modalContato.contato ? <BotaoExcluir onClick={() => void excluirContato()} disabled={salvando} rotulo="Excluir" testid="btn-excluir-contato" /> : undefined}>
          <div className="grid grid-cols-2 gap-3">
            <Rotulo texto="Tipo *"><select value={fc.categoria} onChange={e => setFc({ ...fc, categoria: e.target.value as CategoriaContato })} className={`${INPUT} w-full`} data-testid="c-categoria">{CATEGORIAS_CONTATO.map(c => <option key={c} value={c}>{TITULO_CATEGORIA[c]}</option>)}</select></Rotulo>
            <Rotulo texto="Vale para *"><select value={fc.unidade} onChange={e => setFc({ ...fc, unidade: e.target.value as UnidadeContato })} className={`${INPUT} w-full`} data-testid="c-unidade">{UNIDADES_CONTATO.map(u => <option key={u} value={u}>{u}</option>)}</select></Rotulo>
            <Rotulo texto="Nome *" className="col-span-2"><input value={fc.nome} onChange={e => setFc({ ...fc, nome: e.target.value })} className={`${INPUT} w-full`} data-testid="c-nome" /></Rotulo>
            <Rotulo texto="Função"><input value={fc.funcao} onChange={e => setFc({ ...fc, funcao: e.target.value })} className={`${INPUT} w-full`} data-testid="c-funcao" /></Rotulo>
            <Rotulo texto="Telefone"><input value={fc.telefone} onChange={e => setFc({ ...fc, telefone: e.target.value })} className={`${INPUT} w-full`} data-testid="c-telefone" /></Rotulo>
            <Rotulo texto="Observações" className="col-span-2"><input value={fc.observacoes} onChange={e => setFc({ ...fc, observacoes: e.target.value })} className={`${INPUT} w-full`} data-testid="c-obs" /></Rotulo>
            <Rotulo texto="Ordem"><input value={fc.ordem} onChange={e => setFc({ ...fc, ordem: e.target.value })} inputMode="numeric" className={`${INPUT} w-full ${ordemContatoInvalida ? 'border-red-400' : ''}`} placeholder="automática" data-testid="c-ordem" /></Rotulo>
          </div>
        </Modal>
      )}
    </div>
  );
}
