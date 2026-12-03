'use client';

import React, { useMemo, useState } from 'react';
import { Plus, Search, Trash2, AlertTriangle, ChevronRight } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  SEVERIDADES, PROBABILIDADES, FAIXAS,
  faixaDoRisco, riscoDe, listaDe, normalizarBusca, validarPerigo, nomeSeveridade, nomeProbabilidade,
  type Analise, type Perigo, type ItemInventario, type Atribuicao, type FormPerigo, type Faixa, type TipoAtribuicao,
} from '@/lib/analise-risco';
import { msgErro } from './analise-risco-dados';
import { INPUT, BTN_SECUNDARIO, BTN_ICONE, Selo, Rotulo, Vazio, Pills, Modal, BotaoExcluir, ChipRisco, type PropsTela } from './analise-risco-ui';

// Abas de lista da análise: perigos (com os dois cenários), inventário de perigos e atividades / atribuições.
// Todas gravam direto no banco e pedem ao pai para recarregar; nada aqui toca em outras telas.

interface PropsAba<T> { analise: Analise; onAlterado: () => Promise<void>; onToast?: PropsTela['onToast']; itens: T[] }
const ouNulo = (s: string) => (s.trim() ? s.trim() : null);

// ─── perigos ────────────────────────────────────────────────────────────────

const formPerigoVazio = (): FormPerigo => ({ atividade: '', departamento: '', perigo: '', habitual: true, pessoal_exposto: '', efeito: '', severidade: '', probabilidade: '', medidas: '', sev_pos: '', prob_pos: '' });
const formPerigoDe = (p: Perigo): FormPerigo => ({
  atividade: p.atividade ?? '', departamento: p.departamento ?? '', perigo: p.perigo, habitual: p.habitual, pessoal_exposto: p.pessoal_exposto ?? '', efeito: p.efeito ?? '',
  severidade: String(p.severidade), probabilidade: String(p.probabilidade), medidas: p.medidas ?? '', sev_pos: p.sev_pos ? String(p.sev_pos) : '', prob_pos: p.prob_pos ? String(p.prob_pos) : '',
});

export function AbaPerigos({ analise, perigos, onAlterado, onToast }: Omit<PropsAba<Perigo>, 'itens'> & { perigos: Perigo[] }) {
  const processos = analise.categoria === 'Processos';
  const [grupo, setGrupo] = useState('');
  const [faixa, setFaixa] = useState<Faixa | 'todas'>('todas');
  const [soConferir, setSoConferir] = useState(false);
  const [busca, setBusca] = useState('');
  const [modal, setModal] = useState<{ perigo: Perigo | null } | null>(null);
  const [f, setF] = useState<FormPerigo>(formPerigoVazio());
  const [conferido, setConferido] = useState(false);
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const grupoDe = (p: Perigo) => (processos ? p.departamento ?? p.atividade : p.atividade) ?? 'Sem atividade';
  const grupos = useMemo(() => Array.from(new Set(perigos.map(grupoDe))), [perigos, processos]); // eslint-disable-line react-hooks/exhaustive-deps
  const atividades = useMemo(() => Array.from(new Set(perigos.map(p => p.atividade).filter((x): x is string => !!x))), [perigos]);
  const contagemFaixa = (fx: Faixa) => perigos.filter(p => faixaDoRisco(p.risco) === fx).length;
  const filtrados = useMemo(() => {
    const b = normalizarBusca(busca.trim());
    return perigos.filter(p =>
      (!grupo || grupoDe(p) === grupo) && (faixa === 'todas' || faixaDoRisco(p.risco) === faixa) && (!soConferir || !!p.conferir)
      && (!b || normalizarBusca(`${p.perigo} ${p.efeito ?? ''} ${p.atividade ?? ''} ${p.departamento ?? ''} ${p.medidas ?? ''}`).includes(b)));
  }, [perigos, grupo, faixa, soConferir, busca]); // eslint-disable-line react-hooks/exhaustive-deps
  const porGrupo = useMemo(() => {
    const m = new Map<string, Perigo[]>();
    for (const p of filtrados) { const k = grupoDe(p); const l = m.get(k); if (l) l.push(p); else m.set(k, [p]); }
    return Array.from(m.entries());
  }, [filtrados]); // eslint-disable-line react-hooks/exhaustive-deps
  const paraConferir = perigos.filter(p => p.conferir).length;

  const abrir = (p: Perigo | null) => { setErro(null); setConferido(false); setF(p ? formPerigoDe(p) : formPerigoVazio()); setModal({ perigo: p }); };
  const fechar = () => { setModal(null); setErro(null); };
  const set = <K extends keyof FormPerigo>(k: K, v: FormPerigo[K]) => setF(p => ({ ...p, [k]: v }));
  const problema = modal ? validarPerigo(f) : null;
  const riscoAntes = riscoDe(Number(f.severidade) || null, Number(f.probabilidade) || null);
  const riscoDepois = riscoDe(Number(f.sev_pos) || null, Number(f.prob_pos) || null);

  const salvar = async () => {
    if (!supabase || !modal || problema) return;
    setSalvando(true); setErro(null);
    const payload = {
      departamento: processos ? ouNulo(f.departamento) : null, atividade: ouNulo(f.atividade), perigo: f.perigo.trim(), habitual: f.habitual,
      pessoal_exposto: ouNulo(f.pessoal_exposto), efeito: ouNulo(f.efeito), severidade: Number(f.severidade), probabilidade: Number(f.probabilidade),
      medidas: ouNulo(f.medidas), sev_pos: f.sev_pos ? Number(f.sev_pos) : null, prob_pos: f.prob_pos ? Number(f.prob_pos) : null,
    };
    try {
      if (modal.perigo) {
        const { error } = await supabase.from('risco_analise_perigos').update({ ...payload, ...(conferido ? { conferir: null } : {}) }).eq('id', modal.perigo.id);
        if (error) throw error;
      } else {
        const numero = perigos.length ? Math.max(...perigos.map(p => p.numero)) + 1 : 1;
        const { error } = await supabase.from('risco_analise_perigos').insert({ ...payload, analise_id: analise.id, numero });
        if (error) throw error;
      }
      await onAlterado();
      fechar();
      onToast?.(modal.perigo ? 'Perigo salvo.' : 'Perigo cadastrado.', 'success');
    } catch (e) {
      setErro(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };
  const excluir = async () => {
    if (!supabase || !modal?.perigo) return;
    if (!window.confirm(`Excluir o perigo nº ${modal.perigo.numero} (${modal.perigo.perigo})? Não dá para desfazer.`)) return;
    setSalvando(true); setErro(null);
    try {
      const { error } = await supabase.from('risco_analise_perigos').delete().eq('id', modal.perigo.id);
      if (error) throw error;
      await onAlterado();
      fechar();
      onToast?.('Perigo excluído.', 'success');
    } catch (e) {
      setErro(`Não foi possível excluir: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const rotuloEfeito = processos ? 'Risco / oportunidade' : 'Efeito do perigo / risco';
  const rotuloExposto = processos ? 'Quem é afetado' : 'Pessoal exposto';
  const apresentaPiora = riscoAntes !== null && riscoDepois !== null && riscoDepois > riscoAntes;

  return (
    <section className="space-y-3" data-testid="painel-perigos">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar perigo, efeito ou medida" className={`${INPUT} w-full pl-8`} data-testid="busca-perigos" aria-label="Buscar perigo" />
        </div>
        {grupos.length > 1 && (
          <select value={grupo} onChange={e => setGrupo(e.target.value)} className={`${INPUT} max-w-[260px]`} aria-label={processos ? 'Departamento' : 'Atividade'} data-testid="filtro-grupo">
            <option value="">{processos ? 'Todos os departamentos' : 'Todas as atividades'}</option>
            {grupos.map(g => <option key={g} value={g}>{g}</option>)}
          </select>
        )}
        <button type="button" onClick={() => abrir(null)} className={`${BTN_SECUNDARIO} ml-auto`} data-testid="btn-novo-perigo"><Plus className="w-3.5 h-3.5" />Novo perigo</button>
      </div>
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
        <Pills<Faixa | 'todas'> valor={faixa} onChange={setFaixa} rotulo="Risco hoje" prefixo="faixa"
          opcoes={[{ valor: 'todas', rotulo: 'Todos' }, { valor: 'inaceitavel', rotulo: 'Inaceitável', n: contagemFaixa('inaceitavel') }, { valor: 'moderado', rotulo: 'Moderado', n: contagemFaixa('moderado') }, { valor: 'aceitavel', rotulo: 'Aceitável', n: contagemFaixa('aceitavel') }]} />
        {paraConferir > 0 && (
          <button type="button" onClick={() => setSoConferir(v => !v)} aria-pressed={soConferir} data-testid="so-conferir"
            className={`flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-semibold rounded-full border ${soConferir ? 'bg-amber-500 text-white border-amber-500' : 'bg-white text-amber-700 border-amber-300 hover:bg-amber-50'}`}>
            <AlertTriangle className="w-3 h-3" />Para conferir <span className="opacity-80">{paraConferir}</span>
          </button>
        )}
      </div>

      {perigos.length === 0 ? <Vazio testid="sem-perigos">Nenhum perigo cadastrado nesta análise.</Vazio>
        : filtrados.length === 0 ? <Vazio testid="sem-perigos-filtro">Nenhum perigo com esses filtros.</Vazio> : (
        <div className="space-y-4" data-testid="lista-perigos">
          {porGrupo.map(([nome, lista]) => (
            <div key={nome} className="space-y-1.5" data-testid={`grupo-${nome}`}>
              <h3 className="text-[11px] font-bold text-slate-500 uppercase tracking-wide px-1">{nome} <span className="font-normal text-slate-400 normal-case">· {lista.length}</span></h3>
              <ul className="space-y-1.5">
                {lista.map(p => {
                  const medidas = listaDe(p.medidas);
                  return (
                    <li key={p.id} className="bg-white border border-slate-200 rounded-xl" data-testid={`perigo-${p.numero}`}>
                      <button type="button" onClick={() => abrir(p)} className="w-full text-left p-3 flex flex-wrap items-start gap-x-3 gap-y-2 hover:bg-slate-50 rounded-xl" data-testid={`abrir-perigo-${p.numero}`}>
                        <span className="text-[11px] font-bold text-slate-400 w-6 shrink-0 pt-0.5">{p.numero}</span>
                        <div className="flex-1 min-w-[200px] space-y-0.5">
                          <p className="text-xs font-bold text-slate-800">{p.perigo}</p>
                          {processos && p.atividade && <p className="text-[11px] text-slate-500">{p.atividade}</p>}
                          {p.efeito && <p className="text-[11px] text-slate-500">{p.efeito}</p>}
                          <div className="flex flex-wrap gap-1.5 pt-0.5">
                            {!p.habitual && <Selo classes="bg-slate-100 text-slate-600">Não habitual</Selo>}
                            {p.conferir && <Selo classes="bg-amber-100 text-amber-800" title={p.conferir} testid={`conferir-${p.numero}`}>Conferir</Selo>}
                          </div>
                        </div>
                        <div className="flex items-start gap-3 shrink-0">
                          <div className="space-y-0.5" data-testid={`antes-${p.numero}`}>
                            <p className="text-[10px] font-semibold text-slate-400 uppercase">Hoje</p>
                            <ChipRisco risco={p.risco} /><p className="text-[10px] text-slate-400">S{p.severidade} × P{p.probabilidade}</p>
                          </div>
                          <ChevronRight className="w-3.5 h-3.5 text-slate-300 mt-5" />
                          <div className="space-y-0.5" data-testid={`depois-${p.numero}`}>
                            <p className="text-[10px] font-semibold text-slate-400 uppercase">Após ações</p>
                            <ChipRisco risco={p.risco_pos} />{p.sev_pos && p.prob_pos ? <p className="text-[10px] text-slate-400">S{p.sev_pos} × P{p.prob_pos}</p> : <p className="text-[10px] text-slate-400">sem cenário</p>}
                          </div>
                        </div>
                      </button>
                      {medidas.length > 0 && (
                        <details className="px-3 pb-3 -mt-1">
                          <summary className="text-[11px] font-semibold text-emerald-700 cursor-pointer select-none">Medidas de redução de risco ({medidas.length})</summary>
                          <ul className="mt-1.5 ml-4 list-disc space-y-0.5 text-[11px] text-slate-600">{medidas.map((m, i) => <li key={i}>{m}</li>)}</ul>
                        </details>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      )}

      {modal && (
        <Modal titulo={modal.perigo ? `Perigo nº ${modal.perigo.numero}` : 'Novo perigo'} subtitulo={`${analise.sigla} — ${analise.titulo}`} largura="max-w-3xl"
          onClose={fechar} onSubmit={() => void salvar()} podeSalvar={!problema} salvando={salvando} erro={erro} testid="modal-perigo"
          rodapeEsquerda={modal.perigo ? <BotaoExcluir onClick={() => void excluir()} disabled={salvando} rotulo="Excluir" testid="btn-excluir-perigo" icone={<Trash2 className="w-3.5 h-3.5" />} /> : undefined}>
          {modal.perigo?.conferir && (
            <div className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2.5 space-y-1.5" data-testid="aviso-conferir">
              <p className="flex items-start gap-1.5 font-semibold"><AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" />Divergência na planilha de origem</p>
              <p>{modal.perigo.conferir}</p>
              <label className="flex items-center gap-2 font-semibold"><input type="checkbox" checked={conferido} onChange={e => setConferido(e.target.checked)} data-testid="f-conferido" />Já conferi — tirar o aviso ao salvar</label>
            </div>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {processos && <Rotulo texto="Departamento"><input value={f.departamento} onChange={e => set('departamento', e.target.value)} className={`${INPUT} w-full`} data-testid="f-departamento" /></Rotulo>}
            <Rotulo texto="Atividade">
              <input value={f.atividade} onChange={e => set('atividade', e.target.value)} list="atividades-da-analise" className={`${INPUT} w-full`} data-testid="f-atividade" />
              <datalist id="atividades-da-analise">{atividades.map(a => <option key={a} value={a} />)}</datalist>
            </Rotulo>
            <Rotulo texto="Perigo" className={processos ? 'sm:col-span-2' : ''}><input value={f.perigo} onChange={e => set('perigo', e.target.value)} className={`${INPUT} w-full`} data-testid="f-perigo" /></Rotulo>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Rotulo texto={rotuloEfeito}><textarea value={f.efeito} onChange={e => set('efeito', e.target.value)} rows={2} className={`${INPUT} w-full`} data-testid="f-efeito" /></Rotulo>
            <Rotulo texto={rotuloExposto}><textarea value={f.pessoal_exposto} onChange={e => set('pessoal_exposto', e.target.value)} rows={2} className={`${INPUT} w-full`} data-testid="f-exposto" /></Rotulo>
          </div>
          <label className="flex items-center gap-2 text-xs text-slate-700"><input type="checkbox" checked={f.habitual} onChange={e => set('habitual', e.target.checked)} data-testid="f-habitual" />Exposição habitual (acontece na rotina)</label>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <fieldset className="border border-slate-200 rounded-xl p-3 space-y-2.5" data-testid="cenario-atual">
              <legend className="px-1 text-[11px] font-bold text-slate-600 uppercase tracking-wide">Hoje (controles atuais)</legend>
              <Rotulo texto="Severidade"><select value={f.severidade} onChange={e => set('severidade', e.target.value)} className={`${INPUT} w-full`} data-testid="f-sev"><option value="">Escolha…</option>{SEVERIDADES.map(s => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}</select></Rotulo>
              <Rotulo texto="Probabilidade"><select value={f.probabilidade} onChange={e => set('probabilidade', e.target.value)} className={`${INPUT} w-full`} data-testid="f-prob"><option value="">Escolha…</option>{PROBABILIDADES.map(p => <option key={p.valor} value={p.valor}>{p.rotulo}</option>)}</select></Rotulo>
              <p className="text-[11px] text-slate-500 flex items-center gap-2">Risco: <ChipRisco risco={riscoAntes} testid="risco-antes" /></p>
            </fieldset>
            <fieldset className="border border-slate-200 rounded-xl p-3 space-y-2.5" data-testid="cenario-apos">
              <legend className="px-1 text-[11px] font-bold text-slate-600 uppercase tracking-wide">Após as ações</legend>
              <Rotulo texto="Severidade"><select value={f.sev_pos} onChange={e => set('sev_pos', e.target.value)} className={`${INPUT} w-full`} data-testid="f-sev-pos"><option value="">Sem cenário</option>{SEVERIDADES.map(s => <option key={s.valor} value={s.valor}>{s.rotulo}</option>)}</select></Rotulo>
              <Rotulo texto="Probabilidade"><select value={f.prob_pos} onChange={e => set('prob_pos', e.target.value)} className={`${INPUT} w-full`} data-testid="f-prob-pos"><option value="">Sem cenário</option>{PROBABILIDADES.map(p => <option key={p.valor} value={p.valor}>{p.rotulo}</option>)}</select></Rotulo>
              <p className="text-[11px] text-slate-500 flex items-center gap-2">Risco: <ChipRisco risco={riscoDepois} testid="risco-depois" /></p>
            </fieldset>
          </div>
          {riscoAntes !== null && (
            <p className="text-[11px] text-slate-500" data-testid="guia-faixa">{FAIXAS[faixaDoRisco(riscoAntes) as Faixa].guia}
              {f.severidade && f.probabilidade && <> · {nomeSeveridade(Number(f.severidade))} × {nomeProbabilidade(Number(f.probabilidade))}</>}</p>
          )}
          {apresentaPiora && <p className="text-[11px] text-amber-700" data-testid="aviso-piora">O risco depois das ações ({riscoDepois}) ficou maior que o de hoje ({riscoAntes}). Confira os valores.</p>}
          <Rotulo texto="Medidas de redução de risco (uma por linha ou separadas por ;)"><textarea value={f.medidas} onChange={e => set('medidas', e.target.value)} rows={4} className={`${INPUT} w-full`} data-testid="f-medidas" /></Rotulo>
          {problema && <p className="text-[11px] text-amber-700" data-testid="problema-perigo">{problema}</p>}
        </Modal>
      )}
    </section>
  );
}

// ─── inventário de perigos / fatores de risco ───────────────────────────────

interface FormInventario { perigo: string; riscos_agravos: string; causas_fonte: string; controles_existentes: string; populacao_exposta: string; exposicao: string; monitoramento: string }
const formInvVazio = (): FormInventario => ({ perigo: '', riscos_agravos: '', causas_fonte: '', controles_existentes: '', populacao_exposta: '', exposicao: '', monitoramento: '' });
const CAMPOS_INV: Array<{ k: keyof FormInventario; rotulo: string; linhas?: number }> = [
  { k: 'riscos_agravos', rotulo: 'Riscos / agravos', linhas: 2 }, { k: 'causas_fonte', rotulo: 'Causas / fonte', linhas: 2 },
  { k: 'controles_existentes', rotulo: 'Controles existentes (separados por ;)', linhas: 3 }, { k: 'populacao_exposta', rotulo: 'População exposta' },
  { k: 'exposicao', rotulo: 'Exposição (rotineira, ocasional…)' }, { k: 'monitoramento', rotulo: 'Monitoramento' },
];

export function AbaInventario({ analise, itens, onAlterado, onToast }: PropsAba<ItemInventario>) {
  const [busca, setBusca] = useState('');
  const [modal, setModal] = useState<{ item: ItemInventario | null } | null>(null);
  const [f, setF] = useState<FormInventario>(formInvVazio());
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const filtrados = useMemo(() => {
    const b = normalizarBusca(busca.trim());
    return itens.filter(i => !b || normalizarBusca(`${i.perigo} ${i.riscos_agravos ?? ''} ${i.causas_fonte ?? ''} ${i.controles_existentes ?? ''}`).includes(b));
  }, [itens, busca]);

  const abrir = (i: ItemInventario | null) => {
    setErro(null);
    setF(i ? { perigo: i.perigo, riscos_agravos: i.riscos_agravos ?? '', causas_fonte: i.causas_fonte ?? '', controles_existentes: i.controles_existentes ?? '', populacao_exposta: i.populacao_exposta ?? '', exposicao: i.exposicao ?? '', monitoramento: i.monitoramento ?? '' } : formInvVazio());
    setModal({ item: i });
  };
  const fechar = () => { setModal(null); setErro(null); };
  const salvar = async () => {
    if (!supabase || !modal || !f.perigo.trim()) return;
    setSalvando(true); setErro(null);
    const payload = { perigo: f.perigo.trim(), riscos_agravos: ouNulo(f.riscos_agravos), causas_fonte: ouNulo(f.causas_fonte), controles_existentes: ouNulo(f.controles_existentes), populacao_exposta: ouNulo(f.populacao_exposta), exposicao: ouNulo(f.exposicao), monitoramento: ouNulo(f.monitoramento) };
    try {
      const { error } = modal.item
        ? await supabase.from('risco_analise_inventario').update(payload).eq('id', modal.item.id)
        : await supabase.from('risco_analise_inventario').insert({ ...payload, analise_id: analise.id, ordem: itens.length ? Math.max(...itens.map(i => i.ordem)) + 1 : 1 });
      if (error) throw error;
      await onAlterado();
      fechar();
      onToast?.(modal.item ? 'Item do inventário salvo.' : 'Item cadastrado no inventário.', 'success');
    } catch (e) {
      setErro(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };
  const excluir = async () => {
    if (!supabase || !modal?.item) return;
    if (!window.confirm(`Excluir “${modal.item.perigo}” do inventário?`)) return;
    setSalvando(true); setErro(null);
    try {
      const { error } = await supabase.from('risco_analise_inventario').delete().eq('id', modal.item.id);
      if (error) throw error;
      await onAlterado();
      fechar();
      onToast?.('Item excluído.', 'success');
    } catch (e) {
      setErro(`Não foi possível excluir: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  return (
    <section className="space-y-3" data-testid="painel-inventario">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[180px] max-w-sm">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={busca} onChange={e => setBusca(e.target.value)} placeholder="Buscar no inventário" className={`${INPUT} w-full pl-8`} data-testid="busca-inventario" aria-label="Buscar no inventário" />
        </div>
        <button type="button" onClick={() => abrir(null)} className={`${BTN_SECUNDARIO} ml-auto`} data-testid="btn-novo-inventario"><Plus className="w-3.5 h-3.5" />Novo item</button>
      </div>
      {itens.length === 0 ? <Vazio testid="sem-inventario">Esta análise não tem inventário de perigos (a planilha original não trazia essa aba). Cadastre pelo botão “Novo item”.</Vazio>
        : filtrados.length === 0 ? <Vazio testid="sem-inventario-filtro">Nada encontrado.</Vazio> : (
        <ul className="grid grid-cols-1 xl:grid-cols-2 gap-3" data-testid="lista-inventario">
          {filtrados.map(i => {
            const controles = listaDe(i.controles_existentes);
            return (
              <li key={i.id} className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-2" data-testid={`inventario-${i.ordem}`}>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="text-xs font-bold text-slate-800">{i.perigo}</h3>
                  <button type="button" onClick={() => abrir(i)} className={BTN_ICONE} aria-label={`Editar ${i.perigo}`} data-testid={`editar-inventario-${i.ordem}`}><ChevronRight className="w-3.5 h-3.5" /></button>
                </div>
                <dl className="text-[11px] text-slate-600 space-y-1">
                  {i.riscos_agravos && <div><dt className="inline font-semibold text-slate-500">Riscos / agravos: </dt><dd className="inline">{i.riscos_agravos}</dd></div>}
                  {i.causas_fonte && <div><dt className="inline font-semibold text-slate-500">Causas / fonte: </dt><dd className="inline">{i.causas_fonte}</dd></div>}
                  {controles.length > 0 && <div><dt className="font-semibold text-slate-500">Controles existentes</dt><dd><ul className="ml-4 list-disc">{controles.map((c, k) => <li key={k}>{c}</li>)}</ul></dd></div>}
                  {i.populacao_exposta && <div><dt className="inline font-semibold text-slate-500">Exposta: </dt><dd className="inline">{i.populacao_exposta}</dd></div>}
                </dl>
                <div className="flex flex-wrap gap-1.5">
                  {i.exposicao && <Selo classes="bg-slate-100 text-slate-600">{i.exposicao}</Selo>}
                  {i.monitoramento && <Selo classes="bg-emerald-50 text-emerald-700">{i.monitoramento}</Selo>}
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {modal && (
        <Modal titulo={modal.item ? 'Item do inventário' : 'Novo item do inventário'} subtitulo={`${analise.sigla} — ${analise.titulo}`} onClose={fechar} onSubmit={() => void salvar()}
          podeSalvar={!!f.perigo.trim()} salvando={salvando} erro={erro} testid="modal-inventario"
          rodapeEsquerda={modal.item ? <BotaoExcluir onClick={() => void excluir()} disabled={salvando} rotulo="Excluir" testid="btn-excluir-inventario" icone={<Trash2 className="w-3.5 h-3.5" />} /> : undefined}>
          <Rotulo texto="Perigo / fator de risco"><input value={f.perigo} onChange={e => setF(p => ({ ...p, perigo: e.target.value }))} className={`${INPUT} w-full`} data-testid="f-inv-perigo" /></Rotulo>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {CAMPOS_INV.map(c => (
              <Rotulo key={c.k} texto={c.rotulo} className={c.linhas ? 'sm:col-span-2' : ''}>
                {c.linhas
                  ? <textarea value={f[c.k]} onChange={e => setF(p => ({ ...p, [c.k]: e.target.value }))} rows={c.linhas} className={`${INPUT} w-full`} data-testid={`f-inv-${c.k}`} />
                  : <input value={f[c.k]} onChange={e => setF(p => ({ ...p, [c.k]: e.target.value }))} className={`${INPUT} w-full`} data-testid={`f-inv-${c.k}`} />}
              </Rotulo>
            ))}
          </div>
        </Modal>
      )}
    </section>
  );
}

// ─── atividades e atribuições ───────────────────────────────────────────────

interface FormAtividade { tipo: TipoAtribuicao; setor: string; funcao: string; atividade: string; descricao: string }
const formAtvVazio = (tipo: TipoAtribuicao): FormAtividade => ({ tipo, setor: '', funcao: '', atividade: '', descricao: '' });

export function AbaAtividades({ analise, itens, onAlterado, onToast }: PropsAba<Atribuicao>) {
  const [modal, setModal] = useState<{ item: Atribuicao | null } | null>(null);
  const [f, setF] = useState<FormAtividade>(formAtvVazio('atribuicao'));
  const [salvando, setSalvando] = useState(false);
  const [erro, setErro] = useState<string | null>(null);
  const atribuicoes = itens.filter(i => i.tipo === 'atribuicao');
  const atividades = itens.filter(i => i.tipo === 'atividade');

  const abrir = (i: Atribuicao | null, tipo: TipoAtribuicao = 'atribuicao') => {
    setErro(null);
    setF(i ? { tipo: i.tipo, setor: i.setor ?? '', funcao: i.funcao ?? '', atividade: i.atividade ?? '', descricao: i.descricao ?? '' } : formAtvVazio(tipo));
    setModal({ item: i });
  };
  const fechar = () => { setModal(null); setErro(null); };
  const valido = !!(f.setor.trim() || f.atividade.trim() || f.funcao.trim());
  const salvar = async () => {
    if (!supabase || !modal || !valido) return;
    setSalvando(true); setErro(null);
    const payload = { tipo: f.tipo, setor: ouNulo(f.setor), funcao: f.tipo === 'atribuicao' ? ouNulo(f.funcao) : null, atividade: ouNulo(f.atividade), descricao: f.tipo === 'atividade' ? ouNulo(f.descricao) : null };
    try {
      const { error } = modal.item
        ? await supabase.from('risco_analise_atribuicoes').update(payload).eq('id', modal.item.id)
        : await supabase.from('risco_analise_atribuicoes').insert({ ...payload, analise_id: analise.id, ordem: itens.length ? Math.max(...itens.map(i => i.ordem)) + 1 : 1 });
      if (error) throw error;
      await onAlterado();
      fechar();
      onToast?.('Salvo.', 'success');
    } catch (e) {
      setErro(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };
  const excluir = async () => {
    if (!supabase || !modal?.item) return;
    if (!window.confirm('Excluir esta linha?')) return;
    setSalvando(true); setErro(null);
    try {
      const { error } = await supabase.from('risco_analise_atribuicoes').delete().eq('id', modal.item.id);
      if (error) throw error;
      await onAlterado();
      fechar();
      onToast?.('Linha excluída.', 'success');
    } catch (e) {
      setErro(`Não foi possível excluir: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const Bloco = ({ titulo, lista, tipo, id }: { titulo: string; lista: Atribuicao[]; tipo: TipoAtribuicao; id: string }) => (
    <div className="space-y-2" data-testid={id}>
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">{titulo} <span className="font-normal text-slate-400 normal-case">· {lista.length}</span></h3>
        <button type="button" onClick={() => abrir(null, tipo)} className={BTN_SECUNDARIO} data-testid={`btn-novo-${tipo}`}><Plus className="w-3.5 h-3.5" />Adicionar</button>
      </div>
      {lista.length === 0 ? <Vazio>Nada cadastrado.</Vazio> : (
        <ul className="divide-y divide-slate-100 bg-white border border-slate-200 rounded-xl">
          {lista.map(i => (
            <li key={i.id} className="flex items-start gap-3 px-3.5 py-2.5" data-testid={`atv-${i.ordem}`}>
              <div className="flex-1 min-w-0 text-xs space-y-0.5">
                <p className="font-semibold text-slate-800">{[i.setor, i.funcao].filter(Boolean).join(' · ') || i.atividade}</p>
                {([i.setor || i.funcao ? i.atividade : null, i.descricao !== i.atividade ? i.descricao : null].filter(Boolean) as string[]).map((t, k) => <p key={k} className="text-[11px] text-slate-500">{t}</p>)}
              </div>
              <button type="button" onClick={() => abrir(i)} className={BTN_ICONE} aria-label="Editar linha" data-testid={`editar-atv-${i.ordem}`}><ChevronRight className="w-3.5 h-3.5" /></button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );

  return (
    <section className="grid grid-cols-1 xl:grid-cols-2 gap-5" data-testid="painel-atividades">
      {Bloco({ titulo: 'Atribuições (setor · função)', lista: atribuicoes, tipo: 'atribuicao', id: 'bloco-atribuicoes' })}
      {Bloco({ titulo: 'Atividades (operação)', lista: atividades, tipo: 'atividade', id: 'bloco-atividades' })}
      {modal && (
        <Modal titulo={modal.item ? 'Editar linha' : f.tipo === 'atribuicao' ? 'Nova atribuição' : 'Nova atividade'} subtitulo={`${analise.sigla} — ${analise.titulo}`} largura="max-w-lg"
          onClose={fechar} onSubmit={() => void salvar()} podeSalvar={valido} salvando={salvando} erro={erro} testid="modal-atividade"
          rodapeEsquerda={modal.item ? <BotaoExcluir onClick={() => void excluir()} disabled={salvando} rotulo="Excluir" testid="btn-excluir-atv" icone={<Trash2 className="w-3.5 h-3.5" />} /> : undefined}>
          <Rotulo texto={f.tipo === 'atribuicao' ? 'Setor' : 'Operação'}><input value={f.setor} onChange={e => setF(p => ({ ...p, setor: e.target.value }))} className={`${INPUT} w-full`} data-testid="f-atv-setor" /></Rotulo>
          {f.tipo === 'atribuicao' && <Rotulo texto="Função"><input value={f.funcao} onChange={e => setF(p => ({ ...p, funcao: e.target.value }))} className={`${INPUT} w-full`} data-testid="f-atv-funcao" /></Rotulo>}
          <Rotulo texto="Atividade"><textarea value={f.atividade} onChange={e => setF(p => ({ ...p, atividade: e.target.value }))} rows={2} className={`${INPUT} w-full`} data-testid="f-atv-atividade" /></Rotulo>
          {f.tipo === 'atividade' && <Rotulo texto="Descrição da atividade"><textarea value={f.descricao} onChange={e => setF(p => ({ ...p, descricao: e.target.value }))} rows={2} className={`${INPUT} w-full`} data-testid="f-atv-descricao" /></Rotulo>}
        </Modal>
      )}
    </section>
  );
}
