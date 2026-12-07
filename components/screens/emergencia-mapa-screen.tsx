'use client';

import React, { useMemo, useRef, useState } from 'react';
import { Plus, Printer, Pencil, Maximize2, ChevronLeft, ChevronRight, Map as IconeMapa, Upload } from 'lucide-react';
import { supabase } from '@/lib/supabase';
import {
  UNIDADES, BUCKET_EMERGENCIA, TIPOS_ARQUIVO_EMERGENCIA, extensaoArquivo, validarArquivo, tamanhoLegivel, slugArquivo, montarMapasHtml,
  type Unidade, type Mapa,
} from '@/lib/emergencia';
import { useCarga, buscarTodas, normalizarMapa, msgErro } from './emergencia-dados';
import {
  INPUT, BTN_PRIMARIO, BTN_SECUNDARIO, BTN_ICONE, Rotulo, Vazio, Carregando, FalhaCarga, BotaoAtualizar, CabecalhoTela, Pills, Modal, BotaoExcluir, type PropsTela,
} from './emergencia-ui';
import { ImagemArquivo } from '@/components/arquivos';
import { urlParaAbrir } from '@/lib/arquivos';

// SMS › Gestão de Emergência › Mapa de Incêndio: plantas com a rota de fuga, saídas de emergência, extintores e hidrantes de cada unidade.
// As plantas de Macaé vieram do arquivo Mapa de Incêndio.pptm; as de Rio das Ostras entram assim que forem enviadas.

async function ler(db: NonNullable<typeof supabase>) {
  return (await buscarTodas(db, 'emerg_mapas', 'unidade', 'ordem')).map(normalizarMapa);
}

const LEGENDA = [
  'Saída de emergência', 'Extintor de água pressurizada', 'Extintor de CO₂', 'Extintor de pó químico seco (PQS)', 'Hidrante', 'Elevador',
];

interface FormMapa { unidade: Unidade; nome: string; ordem: string; observacoes: string; arquivo: File | null }

export default function EmergenciaMapaScreen({ onToast }: PropsTela) {
  const { dados: mapas, carregando, erro, carregar } = useCarga(ler, [] as Mapa[]);
  const [unidade, setUnidade] = useState<Unidade>('Macaé');
  const [visualizando, setVisualizando] = useState<number | null>(null);
  const [modal, setModal] = useState<{ mapa: Mapa | null } | null>(null);
  const [f, setF] = useState<FormMapa>({ unidade: 'Macaé', nome: '', ordem: '', observacoes: '', arquivo: null });
  const [salvando, setSalvando] = useState(false);
  const [erroModal, setErroModal] = useState<string | null>(null);
  const campo = useRef<HTMLInputElement>(null);

  const daUnidade = useMemo(() => mapas.filter(m => m.unidade === unidade).sort((a, b) => a.ordem - b.ordem), [mapas, unidade]);
  const visto = visualizando !== null ? daUnidade[visualizando] : null;

  const abrir = (m: Mapa | null) => {
    setErroModal(null);
    setF(m ? { unidade: m.unidade, nome: m.nome, ordem: String(m.ordem), observacoes: m.observacoes ?? '', arquivo: null } : { unidade, nome: '', ordem: '', observacoes: '', arquivo: null });
    setModal({ mapa: m });
  };
  const fechar = () => { setModal(null); setErroModal(null); };
  const escolherArquivo = (lista: FileList | null) => {
    const a = lista?.[0] ?? null;
    if (!a) return;
    const problema = validarArquivo(a, true);
    if (problema) { setErroModal(problema); if (campo.current) campo.current.value = ''; return; }
    setErroModal(null);
    setF(p => ({ ...p, arquivo: a, nome: p.nome || a.name.replace(/\.[^.]+$/, '') }));
  };

  const ordemInvalida = !!f.ordem && !(Number.isInteger(Number(f.ordem)) && Number(f.ordem) >= 0);
  const podeSalvar = f.nome.trim().length > 0 && !ordemInvalida && (!!modal?.mapa || !!f.arquivo);

  const salvar = async () => {
    if (!supabase || !modal || !podeSalvar) return;
    setSalvando(true); setErroModal(null);
    try {
      const existente = modal.mapa;
      let imagem_url = existente?.imagem_url ?? '';
      let arquivo_nome = existente?.arquivo_nome ?? null;
      if (f.arquivo) {
        const ext = extensaoArquivo(f.arquivo.name);
        const caminho = `mapas/${slugArquivo(f.unidade)}/${Date.now()}-${slugArquivo(f.nome)}.${ext}`;
        const up = await supabase.storage.from(BUCKET_EMERGENCIA).upload(caminho, f.arquivo, { upsert: true, contentType: TIPOS_ARQUIVO_EMERGENCIA[ext] });
        if (up.error) throw up.error;
        imagem_url = supabase.storage.from(BUCKET_EMERGENCIA).getPublicUrl(caminho).data.publicUrl;
        arquivo_nome = f.arquivo.name;
      }
      const ordemAuto = mapas.filter(m => m.unidade === f.unidade).reduce((n, m) => Math.max(n, m.ordem), 0) + 1;
      const payload = { unidade: f.unidade, nome: f.nome.trim(), ordem: f.ordem ? Number(f.ordem) : (existente?.ordem ?? ordemAuto), imagem_url, arquivo_nome, observacoes: f.observacoes.trim() || null };
      const { error } = existente
        ? await supabase.from('emerg_mapas').update(payload).eq('id', existente.id)
        : await supabase.from('emerg_mapas').insert(payload);
      if (error) throw error;
      await carregar();
      setUnidade(f.unidade);
      onToast?.(existente ? 'Planta atualizada.' : 'Planta incluída.', 'success');
      fechar();
    } catch (e) {
      setErroModal(`Não foi possível salvar: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const excluir = async () => {
    const m = modal?.mapa;
    if (!m || !supabase) return;
    if (!window.confirm(`Tirar a planta “${m.nome}” (${m.unidade}) do Mapa de Incêndio?`)) return;
    setSalvando(true); setErroModal(null);
    try {
      const { error } = await supabase.from('emerg_mapas').delete().eq('id', m.id);
      if (error) throw error;
      await carregar();
      onToast?.('Planta removida.', 'success');
      fechar();
    } catch (e) {
      setErroModal(`Não foi possível remover: ${msgErro(e)}`);
    } finally {
      setSalvando(false);
    }
  };

  const imprimir = async () => {
    if (daUnidade.length === 0) return;
    const pw = window.open('', '_blank');
    if (!pw) { onToast?.('Permita pop-ups para imprimir os mapas.', 'error'); return; }
    // as plantas ficam em pasta privada: cada uma precisa do link temporário antes de montar a página
    const links = await Promise.all(daUnidade.map(m => urlParaAbrir(m.imagem_url)));
    if (links.some(l => !l)) { pw.close(); onToast?.('Não foi possível carregar as plantas para imprimir. Tente de novo.', 'error'); return; }
    pw.document.write(montarMapasHtml(unidade, daUnidade.map((m, i) => ({ ...m, imagem_url: links[i] as string }))));
    pw.document.close();
  };

  return (
    <div className="p-4 sm:p-6 space-y-4" data-testid="emerg-mapa-screen">
      <CabecalhoTela titulo="Mapa de Incêndio e Rota de Fuga" sub="Plantas por unidade com saídas de emergência, extintores e hidrantes">
        <BotaoAtualizar carregando={carregando} onClick={() => void carregar()} />
        <button type="button" onClick={() => void imprimir()} disabled={daUnidade.length === 0} className={BTN_SECUNDARIO} data-testid="btn-imprimir-mapas"><Printer className="w-3.5 h-3.5" />Imprimir mapas</button>
        <button type="button" onClick={() => abrir(null)} className={BTN_PRIMARIO} data-testid="btn-nova-planta"><Plus className="w-3.5 h-3.5" />Adicionar planta</button>
      </CabecalhoTela>

      {carregando && mapas.length === 0 && !erro ? <Carregando texto="Carregando as plantas…" />
        : erro && mapas.length === 0 ? <FalhaCarga erro={erro} />
        : (
          <>
            <Pills valor={unidade} onChange={u => { setUnidade(u); setVisualizando(null); }} rotulo="Unidade" prefixo="un" opcoes={UNIDADES.map(u => ({ valor: u, rotulo: u, n: mapas.filter(m => m.unidade === u).length }))} />

            {daUnidade.length === 0 ? (
              <Vazio testid="sem-plantas"><IconeMapa className="w-8 h-8 text-slate-300 mx-auto mb-2" />Ainda não há plantas de {unidade}. Use “Adicionar planta” e envie a imagem (JPG, PNG ou WebP).</Vazio>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3" data-testid="galeria-plantas">
                {daUnidade.map((m, i) => (
                  <div key={m.id} className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col" data-testid={`planta-${m.ordem}`}>
                    <button type="button" onClick={() => setVisualizando(i)} className="relative block bg-slate-50 aspect-video group" aria-label={`Ver a planta ${m.nome}`} data-testid={`ver-${m.ordem}`}>
                      <ImagemArquivo src={m.imagem_url} alt={m.nome} loading="lazy" className="w-full h-full object-contain" />
                      <span className="absolute right-2 top-2 p-1.5 rounded-lg bg-white/90 text-slate-600 opacity-0 group-hover:opacity-100 focus:opacity-100"><Maximize2 className="w-3.5 h-3.5" /></span>
                    </button>
                    <div className="flex items-center gap-2 px-3 py-2.5">
                      <div className="flex-1 min-w-0">
                        <p className="text-xs font-semibold text-slate-700 truncate" title={m.nome}>{m.ordem}. {m.nome}</p>
                        {m.observacoes && <p className="text-[11px] text-slate-400 truncate" title={m.observacoes}>{m.observacoes}</p>}
                      </div>
                      <button type="button" onClick={() => abrir(m)} className={BTN_ICONE} title="Editar" aria-label={`Editar ${m.nome}`} data-testid={`editar-${m.ordem}`}><Pencil className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <section className="bg-white border border-slate-200 rounded-xl px-4 py-3" data-testid="legenda">
              <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-600 mb-1.5">Legenda das plantas</h3>
              <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-4 gap-y-0.5 text-[11px] text-slate-600">{LEGENDA.map(l => <li key={l}>• {l}</li>)}</ul>
            </section>
          </>
        )}

      {visto && (
        <Modal testid="modal-visualizar-planta" titulo={`${visto.ordem}. ${visto.nome}`} subtitulo={`${visto.unidade} · planta ${(visualizando ?? 0) + 1} de ${daUnidade.length}`} onClose={() => setVisualizando(null)} semSalvar largura="max-w-6xl"
          rodapeEsquerda={
            <div className="flex gap-1">
              <button type="button" onClick={() => setVisualizando(v => (v === null ? v : Math.max(0, v - 1)))} disabled={(visualizando ?? 0) === 0} className={BTN_SECUNDARIO} data-testid="planta-anterior"><ChevronLeft className="w-3.5 h-3.5" />Anterior</button>
              <button type="button" onClick={() => setVisualizando(v => (v === null ? v : Math.min(daUnidade.length - 1, v + 1)))} disabled={(visualizando ?? 0) >= daUnidade.length - 1} className={BTN_SECUNDARIO} data-testid="planta-proxima">Próxima<ChevronRight className="w-3.5 h-3.5" /></button>
            </div>
          }>
          <ImagemArquivo src={visto.imagem_url} alt={visto.nome} className="w-full max-h-[68vh] min-h-40 object-contain bg-slate-50 rounded-lg" data-testid="planta-grande" />
          {visto.observacoes && <p className="text-xs text-slate-600">{visto.observacoes}</p>}
        </Modal>
      )}

      {modal && (
        <Modal testid="modal-planta" titulo={modal.mapa ? 'Editar planta' : 'Adicionar planta'} subtitulo={modal.mapa?.arquivo_nome ?? 'Imagem da planta (JPG, PNG ou WebP, até 50 MB).'} onClose={fechar} onSubmit={() => void salvar()} podeSalvar={podeSalvar} salvando={salvando} erro={erroModal} largura="max-w-lg"
          rodapeEsquerda={modal.mapa ? <BotaoExcluir onClick={() => void excluir()} disabled={salvando} rotulo="Remover planta" testid="btn-excluir-planta" /> : undefined}>
          <div className="grid grid-cols-2 gap-3">
            <Rotulo texto="Unidade *"><select value={f.unidade} onChange={e => setF({ ...f, unidade: e.target.value as Unidade })} className={`${INPUT} w-full`} data-testid="f-unidade">{UNIDADES.map(u => <option key={u} value={u}>{u}</option>)}</select></Rotulo>
            <Rotulo texto="Ordem"><input value={f.ordem} onChange={e => setF({ ...f, ordem: e.target.value })} inputMode="numeric" className={`${INPUT} w-full ${ordemInvalida ? 'border-red-400' : ''}`} placeholder="automática" data-testid="f-ordem" /></Rotulo>
            <Rotulo texto="Nome da planta *" className="col-span-2"><input value={f.nome} onChange={e => setF({ ...f, nome: e.target.value })} className={`${INPUT} w-full`} placeholder="Galpão Operacional…" data-testid="f-nome" /></Rotulo>
            <Rotulo texto="Observações" className="col-span-2"><input value={f.observacoes} onChange={e => setF({ ...f, observacoes: e.target.value })} className={`${INPUT} w-full`} data-testid="f-obs" /></Rotulo>
            <div className="col-span-2 space-y-1.5">
              <input ref={campo} type="file" accept=".jpg,.jpeg,.png,.webp" onChange={e => escolherArquivo(e.target.files)} className="hidden" data-testid="f-arquivo" />
              <button type="button" onClick={() => campo.current?.click()} className={BTN_SECUNDARIO} data-testid="btn-escolher-imagem"><Upload className="w-3.5 h-3.5" />{modal.mapa ? 'Trocar a imagem' : 'Escolher a imagem *'}</button>
              {f.arquivo && <p className="text-[11px] text-slate-500" data-testid="arquivo-escolhido">{f.arquivo.name} · {tamanhoLegivel(f.arquivo.size)}</p>}
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
