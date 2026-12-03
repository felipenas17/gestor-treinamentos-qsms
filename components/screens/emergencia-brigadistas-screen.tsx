'use client';

import React, { useMemo, useState } from 'react';
import { UserPlus, Trash2, ChevronUp, ChevronDown, Loader2, Search, Users } from 'lucide-react';
import { supabase, hojeSP } from '@/lib/supabase';
import {
  UNIDADES, anoDe, anosComEventos, calcularAssiduidadeBrigada, mapaPresencas, dataDaReuniao, dataDoSimulado,
  type Unidade, type Brigadista,
} from '@/lib/emergencia';
import { useCarga, lerBrigadistas, lerPresencas, lerReunioes, lerSimulados, lerColaboradores, msgErro } from './emergencia-dados';
import {
  INPUT, BTN_PRIMARIO, BTN_SECUNDARIO, Tile, TILE_NEUTRO, TILE_VERDE, TILE_ALERTA, Selo, Rotulo, Vazio, Carregando, FalhaCarga, BotaoAtualizar, CabecalhoTela, Pills, type PropsTela,
} from './emergencia-ui';

// SMS › Gestão de Emergência › Brigadistas: a equipe de emergência de cada unidade (do cadastro de colaboradores ou nome digitado),
// com a assiduidade nas reuniões e nos simulados já realizados. Quem sai fica inativo e o histórico de presença é guardado.

async function ler(db: NonNullable<typeof supabase>) {
  const [brigadistas, presencas, reunioes, simulados, colaboradores] = await Promise.all([lerBrigadistas(db), lerPresencas(db), lerReunioes(db), lerSimulados(db), lerColaboradores(db)]);
  return { brigadistas, presencas, reunioes, simulados, colaboradores };
}
const VAZIO = { brigadistas: [], presencas: [], reunioes: [], simulados: [], colaboradores: [] } as Awaited<ReturnType<typeof ler>>;

function LinhaBrigadista({ b, indice, total, ocupado, resumo, onMudar, onMover, onExcluir }: {
  b: Brigadista; indice: number; total: number; ocupado: boolean; resumo: { texto: string; percentual: number | null };
  onMudar: (patch: Partial<Pick<Brigadista, 'nome' | 'funcao' | 'setor' | 'ativo'>>) => void; onMover: (dir: -1 | 1) => void; onExcluir: () => void;
}) {
  const [nome, setNome] = useState(b.nome);
  const [funcao, setFuncao] = useState(b.funcao);
  const [setor, setSetor] = useState(b.setor ?? '');
  const gravaNome = () => { const n = nome.trim(); if (!n) { setNome(b.nome); return; } if (n !== b.nome) onMudar({ nome: n }); };
  const gravaFuncao = () => { const n = funcao.trim(); if (!n) { setFuncao(b.funcao); return; } if (n !== b.funcao) onMudar({ funcao: n }); };
  const gravaSetor = () => { const s = setor.trim(); if (s !== (b.setor ?? '')) onMudar({ setor: s || null }); };
  const cor = resumo.percentual === null ? 'text-slate-400' : resumo.percentual >= 80 ? 'text-emerald-700' : resumo.percentual >= 50 ? 'text-amber-700' : 'text-red-600';
  return (
    <li className={`flex flex-wrap items-center gap-2 px-3 py-2 ${b.ativo ? '' : 'bg-slate-50'}`} data-testid={`brigadista-${b.id}`}>
      <div className="flex flex-col">
        <button type="button" onClick={() => onMover(-1)} disabled={ocupado || indice === 0} className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-30" aria-label={`Subir ${b.nome}`}><ChevronUp className="w-3.5 h-3.5" /></button>
        <button type="button" onClick={() => onMover(1)} disabled={ocupado || indice === total - 1} className="p-0.5 text-slate-400 hover:text-slate-700 disabled:opacity-30" aria-label={`Descer ${b.nome}`}><ChevronDown className="w-3.5 h-3.5" /></button>
      </div>
      <input value={nome} onChange={e => setNome(e.target.value)} onBlur={gravaNome} disabled={ocupado} aria-label="Nome" className={`${INPUT} flex-1 min-w-[170px]`} />
      <input value={funcao} onChange={e => setFuncao(e.target.value)} onBlur={gravaFuncao} disabled={ocupado} aria-label="Função na Brigada" className={`${INPUT} w-36`} />
      <input value={setor} onChange={e => setSetor(e.target.value)} onBlur={gravaSetor} disabled={ocupado} aria-label="Setor" placeholder="Setor" className={`${INPUT} w-36`} />
      {!b.employee_id && <Selo classes="bg-slate-100 text-slate-500">fora do cadastro</Selo>}
      <span className={`text-[11px] font-semibold w-[96px] ${cor}`} title="Presença nas reuniões e simulados realizados (férias e justificado não contam)" data-testid={`assid-${b.id}`}>{resumo.texto}</span>
      <label className="flex items-center gap-1.5 text-[11px] text-slate-500 shrink-0" title="Quem saiu fica inativo: some da ata e da presença, e o histórico fica guardado">
        <input type="checkbox" checked={b.ativo} disabled={ocupado} onChange={e => onMudar({ ativo: e.target.checked })} className="accent-emerald-600" data-testid={`ativo-${b.id}`} /> Ativo
      </label>
      <button type="button" onClick={onExcluir} disabled={ocupado} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 disabled:opacity-50" aria-label={`Excluir ${b.nome}`}><Trash2 className="w-3.5 h-3.5" /></button>
    </li>
  );
}

export default function EmergenciaBrigadistasScreen({ onToast }: PropsTela) {
  const [hoje] = useState(() => hojeSP());
  const { dados, carregando, erro, carregar } = useCarga(ler, VAZIO);
  const { brigadistas, presencas, reunioes, simulados, colaboradores } = dados;

  const [unidade, setUnidade] = useState<Unidade>('Macaé');
  const [anoSel, setAnoSel] = useState<number | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [buscaColab, setBuscaColab] = useState('');
  const [colabSel, setColabSel] = useState('');
  const [novoNome, setNovoNome] = useState('');
  const [novaFuncao, setNovaFuncao] = useState('Brigadista');
  const [novoSetor, setNovoSetor] = useState('');

  const anos = useMemo(() => anosComEventos(reunioes, simulados, hoje), [reunioes, simulados, hoje]);
  const ano = anoSel !== null && anos.includes(anoSel) ? anoSel : Number(hoje.slice(0, 4));
  const equipe = useMemo(() => brigadistas.filter(b => b.unidade === unidade).sort((a, b) => a.ordem - b.ordem || a.nome.localeCompare(b.nome)), [brigadistas, unidade]);
  const situacaoPor = useMemo(() => mapaPresencas(presencas), [presencas]);
  // eventos já realizados no ano que dizem respeito à unidade
  const eventosRealizados = useMemo(() => [
    ...reunioes.filter(r => r.unidade === unidade && r.status === 'Realizada' && anoDe(dataDaReuniao(r)) === ano).map(r => r.id),
    ...simulados.filter(s => (s.unidade === unidade || s.unidade === 'Macaé e Rio das Ostras') && s.status === 'Realizado' && anoDe(dataDoSimulado(s)) === ano).map(s => s.id),
  ], [reunioes, simulados, unidade, ano]);
  const assid = useMemo(() => new Map(equipe.map(b => [b.id, calcularAssiduidadeBrigada(b.id, eventosRealizados, situacaoPor)] as const)), [equipe, eventosRealizados, situacaoPor]);
  const resumo = useMemo(() => {
    const ativos = equipe.filter(b => b.ativo);
    const lista = ativos.map(b => assid.get(b.id)).filter((x): x is NonNullable<typeof x> => !!x);
    const pres = lista.reduce((n, a) => n + a.presentes, 0), base = lista.reduce((n, a) => n + a.base, 0);
    return { ativos: ativos.length, inativos: equipe.length - ativos.length, pct: base === 0 ? null : Math.round((pres / base) * 100), comFalta: lista.filter(a => a.ausentes > 0).length };
  }, [equipe, assid]);

  const candidatos = useMemo(() => {
    const jaNaEquipe = new Set(equipe.map(b => b.employee_id).filter(Boolean));
    const q = buscaColab.trim().toLowerCase();
    return colaboradores.filter(c => !jaNaEquipe.has(c.id) && (!q || c.name.toLowerCase().includes(q))).slice(0, 60);
  }, [colaboradores, equipe, buscaColab]);

  const executar = async (acao: () => PromiseLike<{ error: { message: string } | null }>, ok?: string): Promise<boolean> => {
    setOcupado(true);
    try {
      const { error } = await acao();
      if (error) throw error;
      await carregar();
      if (ok) onToast?.(ok, 'success');
      return true;
    } catch (e) {
      await carregar();
      onToast?.(`Não foi possível salvar: ${msgErro(e)}`, 'error');
      return false;
    } finally {
      setOcupado(false);
    }
  };
  const proximaOrdem = () => equipe.reduce((n, b) => Math.max(n, b.ordem), 0) + 1;

  const incluirDoCadastro = async () => {
    const c = colaboradores.find(x => x.id === colabSel);
    if (!c || !supabase) return;
    setColabSel(''); setBuscaColab('');
    const gravou = await executar(() => supabase!.from('emerg_brigadistas').insert({ unidade, employee_id: c.id, nome: c.name, setor: c.sector, funcao: novaFuncao.trim() || 'Brigadista', ordem: proximaOrdem() }), `${c.name} incluído(a) na Brigada de ${unidade}.`);
    if (!gravou) setColabSel(c.id);
  };
  const incluirAvulso = async () => {
    const n = novoNome.trim();
    if (!n || !supabase) return;
    if (equipe.some(b => b.nome.toLowerCase() === n.toLowerCase())) { onToast?.('Já existe um brigadista com esse nome nesta unidade.', 'error'); return; }
    const setorDigitado = novoSetor;
    setNovoNome(''); setNovoSetor('');
    const gravou = await executar(() => supabase!.from('emerg_brigadistas').insert({ unidade, employee_id: null, nome: n, setor: setorDigitado.trim() || null, funcao: novaFuncao.trim() || 'Brigadista', ordem: proximaOrdem() }), `${n} incluído(a) na Brigada de ${unidade}.`);
    if (!gravou) { setNovoNome(n); setNovoSetor(setorDigitado); }
  };
  const mudar = (b: Brigadista, patch: Partial<Pick<Brigadista, 'nome' | 'funcao' | 'setor' | 'ativo'>>) => {
    if (!supabase) return;
    void executar(() => supabase!.from('emerg_brigadistas').update(patch).eq('id', b.id));
  };
  const mover = (b: Brigadista, dir: -1 | 1) => {
    if (!supabase) return;
    const i = equipe.findIndex(x => x.id === b.id);
    const vizinho = equipe[i + dir];
    if (!vizinho) return;
    const nova = equipe.slice(); nova[i] = vizinho; nova[i + dir] = b;
    void executar(async () => {
      // só as linhas cuja posição mudou, em paralelo (a lista só é relida depois das duas gravações)
      const mudancas = nova.map((x, pos) => ({ x, ordem: pos + 1 })).filter(m => m.x.ordem !== m.ordem);
      const respostas = await Promise.all(mudancas.map(m => supabase!.from('emerg_brigadistas').update({ ordem: m.ordem }).eq('id', m.x.id)));
      const falha = respostas.find(r => r.error);
      return { error: falha?.error ?? null };
    });
  };
  const excluir = (b: Brigadista) => {
    if (!supabase) return;
    const n = presencas.filter(p => p.brigadista_id === b.id).length;
    const aviso = n ? `${b.nome} tem ${n} presenças registradas, que serão apagadas junto. Para guardar o histórico, desmarque “Ativo” em vez de excluir.\n\nExcluir mesmo assim?` : `Excluir ${b.nome} da Brigada de ${unidade}?`;
    if (!window.confirm(aviso)) return;
    void executar(() => supabase!.from('emerg_brigadistas').delete().eq('id', b.id), `${b.nome} excluído(a).`);
  };

  const textoAssid = (id: string) => {
    const a = assid.get(id);
    if (!a || a.base === 0) return { texto: a && (a.ferias || a.justificados) ? 'sem faltas' : '—', percentual: null };
    return { texto: `${a.percentual}% (${a.presentes}/${a.base})`, percentual: a.percentual };
  };

  return (
    <div className="p-4 sm:p-6 space-y-4" data-testid="emerg-brigadistas-screen">
      <CabecalhoTela titulo="Brigadistas" sub={`Equipe de emergência por unidade e assiduidade em ${ano}`}>
        {anos.length > 1 && <select value={ano} onChange={e => setAnoSel(Number(e.target.value))} className={INPUT} aria-label="Ano" data-testid="sel-ano">{anos.map(a => <option key={a} value={a}>{a}</option>)}</select>}
        <BotaoAtualizar carregando={carregando} onClick={() => void carregar()} />
      </CabecalhoTela>

      {carregando && brigadistas.length === 0 && !erro ? <Carregando texto="Carregando a Brigada…" />
        : erro && brigadistas.length === 0 ? <FalhaCarga erro={erro} />
        : (
          <>
            <Pills valor={unidade} onChange={setUnidade} rotulo="Unidade" prefixo="un" opcoes={UNIDADES.map(u => ({ valor: u, rotulo: u, n: brigadistas.filter(b => b.unidade === u && b.ativo).length }))} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <Tile id="ativos" rotulo="Brigadistas ativos" valor={resumo.ativos} sub={`${resumo.inativos} inativos · ${unidade}`} classes={TILE_VERDE} />
              <Tile id="eventos" rotulo={`Eventos realizados em ${ano}`} valor={eventosRealizados.length} sub="reuniões e simulados da unidade" classes={TILE_NEUTRO} />
              <Tile id="pct" rotulo="Presença da equipe" valor={resumo.pct === null ? '—' : `${resumo.pct}%`} sub="presentes ÷ (presentes + ausentes)" classes={TILE_NEUTRO} />
              <Tile id="faltas" rotulo="Com falta" valor={resumo.comFalta} sub={`em ${ano}`} classes={resumo.comFalta ? TILE_ALERTA : TILE_NEUTRO} />
            </div>

            <section className="bg-white border border-slate-200 rounded-xl p-4 space-y-3" data-testid="painel-incluir">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Incluir na Brigada de {unidade}</h3>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="space-y-2 min-w-0">
                  <p className="text-[11px] font-semibold text-slate-600">Do cadastro de colaboradores</p>
                  <div className="relative"><Search className="w-3.5 h-3.5 absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400" /><input value={buscaColab} onChange={e => setBuscaColab(e.target.value)} placeholder="Buscar pelo nome…" aria-label="Buscar colaborador" className={`${INPUT} pl-8 w-full`} data-testid="busca-colab" /></div>
                  <div className="flex gap-2">
                    <select value={colabSel} onChange={e => setColabSel(e.target.value)} className={`${INPUT} flex-1 min-w-0`} aria-label="Colaborador" data-testid="sel-colab">
                      <option value="">{candidatos.length ? 'Escolha o colaborador…' : 'Nenhum colaborador encontrado'}</option>
                      {candidatos.map(c => <option key={c.id} value={c.id}>{c.name}{c.sector ? ` — ${c.sector}` : ''}</option>)}
                    </select>
                    <button type="button" onClick={() => void incluirDoCadastro()} disabled={!colabSel || ocupado} className={BTN_PRIMARIO} data-testid="btn-incluir-colab">{ocupado ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <UserPlus className="w-3.5 h-3.5" />}Incluir</button>
                  </div>
                </div>
                <div className="space-y-2 min-w-0">
                  <p className="text-[11px] font-semibold text-slate-600">Nome digitado (fora do cadastro)</p>
                  <div className="flex flex-wrap gap-2">
                    <input value={novoNome} onChange={e => setNovoNome(e.target.value)} placeholder="Nome completo" aria-label="Nome" className={`${INPUT} flex-1 min-w-[160px]`} data-testid="novo-nome" />
                    <input value={novoSetor} onChange={e => setNovoSetor(e.target.value)} placeholder="Setor" aria-label="Setor" className={`${INPUT} w-32`} data-testid="novo-setor" />
                    <button type="button" onClick={() => void incluirAvulso()} disabled={!novoNome.trim() || ocupado} className={BTN_SECUNDARIO} data-testid="btn-incluir-avulso"><UserPlus className="w-3.5 h-3.5" />Incluir</button>
                  </div>
                </div>
              </div>
              <Rotulo texto="Função de quem for incluído"><input value={novaFuncao} onChange={e => setNovaFuncao(e.target.value)} className={`${INPUT} w-56`} data-testid="nova-funcao" placeholder="Brigadista, Líder de brigada…" /></Rotulo>
            </section>

            {equipe.length === 0 ? (
              <Vazio testid="sem-brigadistas"><Users className="w-8 h-8 text-slate-300 mx-auto mb-2" />Ainda não há brigadistas cadastrados em {unidade}. Inclua pelo cadastro de colaboradores ou digitando o nome; ou envie a lista da Brigada para eu lançar.</Vazio>
            ) : (
              <ul className="bg-white border border-slate-200 rounded-xl divide-y divide-slate-100" data-testid="lista-brigadistas">
                {equipe.map((b, i) => <LinhaBrigadista key={`${b.id}-${b.nome}-${b.funcao}-${b.setor ?? ''}`} b={b} indice={i} total={equipe.length} ocupado={ocupado} resumo={textoAssid(b.id)} onMudar={p => mudar(b, p)} onMover={d => mover(b, d)} onExcluir={() => excluir(b)} />)}
              </ul>
            )}
            <p className="text-[11px] text-slate-400">Os nomes ativos saem na ata da reunião e na lista de presença dos simulados. A presença é registrada dentro de cada reunião e de cada simulado.</p>
          </>
        )}
    </div>
  );
}
