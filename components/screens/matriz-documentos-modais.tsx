'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { X, Save, AlertCircle, Loader2 } from 'lucide-react';
import {
  CATEGORIA_POR_ID, fmtData, fmtRev, hojeSP, proximaRevisao, diasEntre,
  type Categoria, type Grupo, type MatrizDoc, type MatrizRegistro, type MatrizRegra,
} from '@/lib/matriz-documentos';

const INPUT =
  'w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100 disabled:text-slate-500';

function Campo({ label, dica, children, className = '' }: { label: string; dica?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="block text-[11px] font-semibold text-slate-600 mb-1">{label}</span>
      {children}
      {dica && <span className="block text-[10px] text-slate-400 mt-1 leading-snug">{dica}</span>}
    </label>
  );
}

function Moldura({ titulo, subtitulo, onClose, children, rodape }: {
  titulo: string; subtitulo?: string; onClose: () => void; children: ReactNode; rodape: ReactNode;
}) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4" role="dialog" aria-modal="true" aria-label={titulo}>
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col">
        <div className="flex items-start justify-between gap-3 p-5 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900">{titulo}</h2>
            {subtitulo && <p className="text-xs text-slate-500 mt-0.5 break-words">{subtitulo}</p>}
          </div>
          <button type="button" onClick={onClose} className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100" aria-label="Fechar">
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto space-y-4">{children}</div>
        <div className="flex flex-wrap items-center justify-end gap-2 p-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl">{rodape}</div>
      </div>
    </div>
  );
}

function Erro({ msg }: { msg: string | null }) {
  if (!msg) return null;
  return (
    <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert" data-testid="modal-erro">
      <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
      <span>{msg}</span>
    </div>
  );
}

function Botoes({ saving, onClose, rotulo }: { saving: boolean; onClose: () => void; rotulo: string }) {
  return (
    <>
      <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50">
        Cancelar
      </button>
      <button type="submit" disabled={saving} data-testid="modal-salvar" className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg">
        {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
        {saving ? 'Salvando…' : rotulo}
      </button>
    </>
  );
}

// ─── Documento (uma cópia distribuída) ───────────────────────────────────────

export interface DocForm {
  codigo: string; titulo: string; modelo: string; origem: string; situacao: string; tipo: string;
  revisao: string; local_distribuicao: string; num_copia: string; rev_anterior: string; rev_atual: string;
  validade_dias: string; validade_data: string;
}

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const INTEIRO = /^\d+$/;

export function validarDoc(f: DocForm, categoria: Categoria): string | null {
  const info = CATEGORIA_POR_ID[categoria];
  if (!f.codigo.trim()) return 'Informe o código do documento.';
  if (!f.titulo.trim()) return 'Informe o título do documento.';
  if (info.temSituacao && !['Ativo', 'Obsoleto'].includes(f.situacao)) return 'Informe se o documento está Ativo ou Obsoleto.';
  if (f.revisao.trim() && !INTEIRO.test(f.revisao.trim())) return 'A revisão deve ser um número inteiro (0, 1, 2…).';
  if (f.num_copia.trim() && !INTEIRO.test(f.num_copia.trim())) return 'O número da cópia deve ser um número inteiro.';
  for (const [v, nome] of [[f.rev_anterior, 'Revisão anterior'], [f.rev_atual, info.rotuloRevAtual], [f.validade_data, 'Validade']] as const) {
    if (v && !ISO.test(v)) return `Data inválida em "${nome}".`;
  }
  if (f.rev_anterior && f.rev_atual && f.rev_anterior > f.rev_atual) return 'A revisão anterior não pode ser depois da revisão atual.';
  if (f.validade_dias.trim() && (!INTEIRO.test(f.validade_dias.trim()) || Number(f.validade_dias) < 1)) return 'O prazo de revisão deve ser um número de dias maior que zero.';
  if (categoria === 'PROGRAMA' && !f.validade_data) return 'Informe a data de validade do programa.';
  return null;
}

export function DocModal({
  modo, categoria, doc, grupo, regras, origensSugeridas, saving, erro, onSave, onClose,
}: {
  modo: 'novo' | 'editar' | 'novo-local';
  categoria: Categoria;
  doc?: MatrizDoc;
  grupo?: Grupo;
  regras: MatrizRegra[];
  origensSugeridas: string[];
  saving: boolean;
  erro: string | null;
  onSave: (f: DocForm) => void;
  onClose: () => void;
}) {
  const info = CATEGORIA_POR_ID[categoria];
  const [f, setF] = useState<DocForm>(() => {
    if (modo === 'editar' && doc) {
      return {
        codigo: doc.codigo, titulo: doc.titulo, modelo: doc.modelo ?? '', origem: doc.origem ?? '', situacao: doc.situacao ?? 'Ativo', tipo: doc.tipo ?? '',
        revisao: doc.revisao == null ? '' : String(doc.revisao), local_distribuicao: doc.local_distribuicao ?? '',
        num_copia: doc.num_copia == null ? '' : String(doc.num_copia), rev_anterior: doc.rev_anterior ?? '', rev_atual: doc.rev_atual ?? '',
        validade_dias: doc.validade_dias == null ? '' : String(doc.validade_dias), validade_data: doc.validade_data ?? '',
      };
    }
    if (modo === 'novo-local' && grupo) {
      // a nova cópia nasce com os dados da cópia mais recente do documento
      const base = [...grupo.linhas].sort((a, b) => (b.rev_atual ?? '').localeCompare(a.rev_atual ?? ''))[0];
      const prox = Math.max(-1, ...grupo.linhas.map(l => l.num_copia ?? -1)) + 1;
      return {
        codigo: grupo.codigo, titulo: grupo.titulo, modelo: grupo.modelo ?? '', origem: grupo.origem ?? '', situacao: grupo.situacao ?? 'Ativo', tipo: grupo.tipo ?? '',
        revisao: grupo.revisao == null ? '' : String(grupo.revisao), local_distribuicao: '', num_copia: String(prox),
        rev_anterior: base.rev_anterior ?? '', rev_atual: base.rev_atual ?? '',
        validade_dias: base.validade_dias == null ? '' : String(base.validade_dias), validade_data: base.validade_data ?? '',
      };
    }
    return {
      codigo: '', titulo: '', modelo: info.temSituacao ? 'Procedimento' : '', origem: '', situacao: 'Ativo', tipo: categoria === 'PROGRAMA' ? 'EXT' : 'INT',
      revisao: '0', local_distribuicao: '', num_copia: '', rev_anterior: '', rev_atual: '', validade_dias: '', validade_data: '',
    };
  });
  const [msg, setMsg] = useState<string | null>(null);
  const set = (k: keyof DocForm, v: string) => setF(p => ({ ...p, [k]: v }));
  const grupoTravado = modo === 'novo-local';

  // pré-visualização da próxima revisão com a mesma regra que a tela usa
  const previa = useMemo(() => {
    const rascunho: MatrizDoc = {
      id: 'x', categoria, ordem: 0, origem: null, modelo: f.modelo || null, codigo: f.codigo, titulo: f.titulo,
      situacao: null, tipo: (f.tipo || null) as MatrizDoc['tipo'], revisao: null, local_distribuicao: null,
      rev_anterior: null, rev_atual: ISO.test(f.rev_atual) ? f.rev_atual : null,
      validade_dias: INTEIRO.test(f.validade_dias.trim()) && Number(f.validade_dias) > 0 ? Number(f.validade_dias) : null,
      validade_data: ISO.test(f.validade_data) ? f.validade_data : null, num_copia: null,
    };
    const p = proximaRevisao(rascunho, regras);
    return p ? { data: p, dias: diasEntre(p, hojeSP()) } : null;
  }, [f.rev_atual, f.validade_dias, f.validade_data, f.modelo, f.tipo, f.codigo, f.titulo, categoria, regras]);

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    const v = validarDoc(f, categoria);
    setMsg(v);
    if (!v) onSave(f);
  };

  const titulo = modo === 'novo' ? `Novo documento — ${info.label}` : modo === 'novo-local' ? 'Adicionar local de distribuição' : 'Editar cópia do documento';

  return (
    <form onSubmit={submit} noValidate>
      <Moldura
        titulo={titulo}
        subtitulo={modo === 'editar' && doc ? `${doc.codigo} · ${doc.titulo}` : modo === 'novo-local' && grupo ? `${grupo.codigo} · ${grupo.titulo}` : info.descricao}
        onClose={onClose}
        rodape={<Botoes saving={saving} onClose={onClose} rotulo={modo === 'editar' ? 'Salvar alterações' : 'Adicionar'} />}
      >
        <Erro msg={msg ?? erro} />
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-2">Documento</h3>
          {modo === 'editar' && grupo && grupo.linhas.length > 1 && (
            <p className="text-[11px] text-indigo-700 bg-indigo-50 border border-indigo-100 rounded-lg px-3 py-2 mb-3">
              Código, título, modelo, origem, situação e tipo valem para as {grupo.linhas.length} cópias deste documento. Os campos de baixo (revisão, local, datas) valem só para esta cópia.
            </p>
          )}
          <div className="grid sm:grid-cols-2 gap-3">
            <Campo label="Código *"><input data-testid="f-codigo" className={INPUT} value={f.codigo} onChange={e => set('codigo', e.target.value)} disabled={grupoTravado} /></Campo>
            <Campo label="Título *"><input data-testid="f-titulo" className={INPUT} value={f.titulo} onChange={e => set('titulo', e.target.value)} disabled={grupoTravado} /></Campo>
            {info.temSituacao && (
              <Campo label="Modelo">
                <select className={INPUT} value={f.modelo} onChange={e => set('modelo', e.target.value)} disabled={grupoTravado}>
                  {['Manual', 'Política', 'Procedimento', 'Instrução'].map(m => <option key={m} value={m}>{m}</option>)}
                </select>
              </Campo>
            )}
            <Campo label={categoria === 'CONTROLE' || categoria === 'FORMULARIO' ? 'Origem (departamento)' : 'Origem'}>
              <input className={INPUT} list="matriz-origens" value={f.origem} onChange={e => set('origem', e.target.value)} disabled={grupoTravado} />
              <datalist id="matriz-origens">{origensSugeridas.map(o => <option key={o} value={o} />)}</datalist>
            </Campo>
            {info.temSituacao && (
              <Campo label="Situação *">
                <select data-testid="f-situacao" className={INPUT} value={f.situacao} onChange={e => set('situacao', e.target.value)} disabled={grupoTravado}>
                  <option value="Ativo">Ativo</option>
                  <option value="Obsoleto">Obsoleto</option>
                </select>
              </Campo>
            )}
            <Campo label="Tipo">
              <select className={INPUT} value={f.tipo} onChange={e => set('tipo', e.target.value)} disabled={grupoTravado}>
                <option value="">—</option>
                <option value="INT">INT (interno)</option>
                <option value="EXT">EXT (externo)</option>
              </select>
            </Campo>
          </div>
        </div>

        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-2">Cópia distribuída</h3>
          <div className="grid sm:grid-cols-2 gap-3">
            <Campo label="Local de distribuição" className="sm:col-span-2">
              <input data-testid="f-local" className={INPUT} value={f.local_distribuicao} onChange={e => set('local_distribuicao', e.target.value)} placeholder="Ex.: Rede: Procedimentos - QSMS, Mural ETE, Galpão Macaé…" />
            </Campo>
            <Campo label="Revisão (nº)"><input data-testid="f-revisao" className={INPUT} inputMode="numeric" value={f.revisao} onChange={e => set('revisao', e.target.value)} /></Campo>
            <Campo label="Nº da cópia"><input className={INPUT} inputMode="numeric" value={f.num_copia} onChange={e => set('num_copia', e.target.value)} /></Campo>
            <Campo label="Revisão anterior (data)"><input type="date" className={INPUT} value={f.rev_anterior} onChange={e => set('rev_anterior', e.target.value)} /></Campo>
            <Campo label={`${info.rotuloRevAtual} (data)`}><input data-testid="f-rev-atual" type="date" className={INPUT} value={f.rev_atual} onChange={e => set('rev_atual', e.target.value)} /></Campo>
            {categoria === 'PROGRAMA' ? (
              <Campo label="Validade (data) *"><input data-testid="f-validade-data" type="date" className={INPUT} value={f.validade_data} onChange={e => set('validade_data', e.target.value)} /></Campo>
            ) : (
              <Campo label="Prazo de revisão (dias)" dica="Deixe em branco para usar a metodologia (trienal = 1095 dias).">
                <input className={INPUT} inputMode="numeric" value={f.validade_dias} onChange={e => set('validade_dias', e.target.value)} placeholder="1095" />
              </Campo>
            )}
          </div>
          <p className="text-[11px] text-slate-500 mt-3" data-testid="previa-proxima">
            {previa
              ? <>Próxima revisão: <strong className="text-slate-800">{fmtData(previa.data)}</strong> · {previa.dias < 0 ? `vencida há ${-previa.dias} dias` : previa.dias === 0 ? 'vence hoje' : `em ${previa.dias} dias`}</>
              : 'Sem próxima revisão calculada (falta a data da revisão atual ou a metodologia não define prazo para este tipo).'}
          </p>
        </div>
      </Moldura>
    </form>
  );
}

// ─── Nova revisão do documento (todas ou algumas cópias) ─────────────────────

export function NovaRevisaoModal({ grupo, saving, erro, onSave, onClose }: {
  grupo: Grupo;
  saving: boolean;
  erro: string | null;
  onSave: (v: { numero: number; data: string; ids: string[]; validade_data: string | null }) => void;
  onClose: () => void;
}) {
  const info = CATEGORIA_POR_ID[grupo.categoria];
  const [numero, setNumero] = useState(String((grupo.revisao ?? -1) + 1));
  const [data, setData] = useState(hojeSP());
  const [validade, setValidade] = useState('');
  const [sel, setSel] = useState<Set<string>>(() => new Set(grupo.linhas.map(l => l.id)));
  const [msg, setMsg] = useState<string | null>(null);

  const alterna = (id: string) => setSel(prev => {
    const n = new Set(prev);
    if (n.has(id)) n.delete(id); else n.add(id);
    return n;
  });

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!INTEIRO.test(numero.trim())) return setMsg('A revisão deve ser um número inteiro.');
    if (!ISO.test(data)) return setMsg('Informe a data da revisão.');
    if (sel.size === 0) return setMsg('Marque pelo menos uma cópia.');
    if (grupo.categoria === 'PROGRAMA' && !ISO.test(validade)) return setMsg('Informe a nova data de validade do programa.');
    setMsg(null);
    onSave({ numero: Number(numero), data, ids: [...sel], validade_data: grupo.categoria === 'PROGRAMA' ? validade : null });
  };

  return (
    <form onSubmit={submit} noValidate>
      <Moldura
        titulo="Registrar nova revisão"
        subtitulo={`${grupo.codigo} · ${grupo.titulo} — hoje em ${fmtRev(grupo.revisao)}`}
        onClose={onClose}
        rodape={<Botoes saving={saving} onClose={onClose} rotulo="Registrar revisão" />}
      >
        <Erro msg={msg ?? erro} />
        <div className="grid sm:grid-cols-3 gap-3">
          <Campo label="Nova revisão (nº) *"><input data-testid="nr-numero" className={INPUT} inputMode="numeric" value={numero} onChange={e => setNumero(e.target.value)} /></Campo>
          <Campo label={`${info.rotuloRevAtual} (data) *`}><input data-testid="nr-data" type="date" className={INPUT} value={data} onChange={e => setData(e.target.value)} /></Campo>
          {grupo.categoria === 'PROGRAMA' && (
            <Campo label="Nova validade (data) *"><input type="date" className={INPUT} value={validade} onChange={e => setValidade(e.target.value)} /></Campo>
          )}
        </div>
        <div>
          <h3 className="text-[11px] font-bold uppercase tracking-wide text-slate-500 mb-1">Cópias que já estão na nova revisão</h3>
          <p className="text-[11px] text-slate-500 mb-2">A data atual de cada cópia marcada passa para &quot;revisão anterior&quot;. Desmarque as cópias que ainda não foram trocadas.</p>
          <div className="border border-slate-200 rounded-lg divide-y divide-slate-100 max-h-56 overflow-y-auto">
            {grupo.linhas.map(l => (
              <label key={l.id} className="flex items-center gap-3 px-3 py-2 text-xs cursor-pointer hover:bg-slate-50">
                <input type="checkbox" checked={sel.has(l.id)} onChange={() => alterna(l.id)} className="rounded border-slate-300" />
                <span className="flex-1 min-w-0 text-slate-700 break-words">{l.local_distribuicao ?? '—'}</span>
                <span className="text-slate-400 shrink-0">{fmtRev(l.revisao)} · {fmtData(l.rev_atual)}</span>
              </label>
            ))}
          </div>
        </div>
      </Moldura>
    </form>
  );
}

// ─── Registro externo ───────────────────────────────────────────────────────

export interface RegistroForm {
  codigo: string; titulo: string; orgao_emissor: string; indexacao: string; distribuicao: string;
  validade_data: string; validade_texto: string; retencao_texto: string; local_rede: string; disposicao: string;
}

/** "05 Anos" / "3 Anos" / "01 Ano" → 5 / 3 / 1; qualquer outro texto fica só como texto */
export function anosDaRetencao(t: string): number | null {
  const m = /^\s*0*(\d+)\s*anos?\s*$/i.exec(t);
  return m && Number(m[1]) > 0 ? Number(m[1]) : null;
}

export function RegistroModal({ registro, saving, erro, onSave, onClose }: {
  registro?: MatrizRegistro;
  saving: boolean;
  erro: string | null;
  onSave: (f: RegistroForm) => void;
  onClose: () => void;
}) {
  const [f, setF] = useState<RegistroForm>(() => ({
    codigo: registro?.codigo ?? '', titulo: registro?.titulo ?? '', orgao_emissor: registro?.orgao_emissor ?? '',
    indexacao: registro?.indexacao ?? '', distribuicao: registro?.distribuicao ?? '', validade_data: registro?.validade_data ?? '',
    validade_texto: registro?.validade_texto ?? '', retencao_texto: registro?.retencao_texto ?? '',
    local_rede: registro?.local_rede ?? '', disposicao: registro?.disposicao ?? '',
  }));
  const [msg, setMsg] = useState<string | null>(null);
  const set = (k: keyof RegistroForm, v: string) => setF(p => ({ ...p, [k]: v }));

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!f.titulo.trim()) return setMsg('Informe o título do registro.');
    if (f.validade_data && !ISO.test(f.validade_data)) return setMsg('Data de validade inválida.');
    setMsg(null);
    onSave(f);
  };

  return (
    <form onSubmit={submit} noValidate>
      <Moldura
        titulo={registro ? 'Editar registro externo' : 'Novo registro externo'}
        subtitulo="Controle de registros gerados externamente (certificados, licenças, laudos, normas e métodos de clientes)"
        onClose={onClose}
        rodape={<Botoes saving={saving} onClose={onClose} rotulo={registro ? 'Salvar alterações' : 'Adicionar'} />}
      >
        <Erro msg={msg ?? erro} />
        <div className="grid sm:grid-cols-2 gap-3">
          <Campo label="Título *" className="sm:col-span-2"><input data-testid="r-titulo" className={INPUT} value={f.titulo} onChange={e => set('titulo', e.target.value)} /></Campo>
          <Campo label="Código / nº do documento"><input className={INPUT} value={f.codigo} onChange={e => set('codigo', e.target.value)} /></Campo>
          <Campo label="Órgão emissor"><input className={INPUT} value={f.orgao_emissor} onChange={e => set('orgao_emissor', e.target.value)} /></Campo>
          <Campo label="Indexação" dica="Como o registro é arquivado: Por Data, Por Funcionário, Por Produto…"><input className={INPUT} value={f.indexacao} onChange={e => set('indexacao', e.target.value)} /></Campo>
          <Campo label="Distribuição"><input className={INPUT} value={f.distribuicao} onChange={e => set('distribuicao', e.target.value)} /></Campo>
          <Campo label="Validade (data)"><input type="date" className={INPUT} value={f.validade_data} onChange={e => set('validade_data', e.target.value)} /></Campo>
          <Campo label="Validade (quando não há data)" dica='Ex.: "Por atualização".'><input className={INPUT} value={f.validade_texto} onChange={e => set('validade_texto', e.target.value)} disabled={!!f.validade_data} /></Campo>
          <Campo label="Tempo de retenção" dica='Ex.: "05 Anos".'><input className={INPUT} value={f.retencao_texto} onChange={e => set('retencao_texto', e.target.value)} /></Campo>
          <Campo label="Disposição" dica="O que fazer ao fim da retenção."><input className={INPUT} value={f.disposicao} onChange={e => set('disposicao', e.target.value)} /></Campo>
          <Campo label="Local na rede / endereço" className="sm:col-span-2"><input className={INPUT} value={f.local_rede} onChange={e => set('local_rede', e.target.value)} /></Campo>
        </div>
      </Moldura>
    </form>
  );
}
