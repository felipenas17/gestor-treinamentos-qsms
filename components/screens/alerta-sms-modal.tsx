'use client';

import { useState } from 'react';
import { createClient } from '@supabase/supabase-js';
import { Megaphone, X, Save, RefreshCw, Upload } from 'lucide-react';
import {
  AlertaSms, Incidente, TIPOS_ALERTA, EMISSOR_PADRAO, NUMERO_RE, ACCEPT_ANEXOS,
  hojeLocal, fmtDate, fmtSize, msgErro, anoDe, proximoNumero, pastaAlerta,
} from '@/lib/incidentes';
import SmsAnexosPanel, { enviarAnexo, validarAnexo } from '@/components/screens/sms-anexos-panel';

const SB_URL = process.env.NEXT_PUBLIC_SUPABASE_URL!;
const SB_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;

interface Props {
  /** null = alerta novo. */
  editing: AlertaSms | null;
  /** Alerta novo a partir de um incidente: já preenche vínculo, data e descrição. */
  incidenteBase?: Incidente | null;
  incidentes: Incidente[];
  alertas: AlertaSms[];
  onClose: () => void;
  /** Chamado depois de salvar (a tela recarrega os dados). `aviso` vem quando algo ficou pela metade. */
  onSaved: (mensagem: string, aviso?: string) => void;
}

interface FormState {
  numero: string;
  data_emissao: string;
  tipo: string;
  incidente_id: string;
  titulo: string;
  descricao: string;
  causas_imediatas: string;
  recomendacoes: string;
  recomendacoes_adicionais: string;
  impactos_riscos: string;
  emissor: string;
  observacoes: string;
}

const CAMPO = 'w-full bg-slate-800 border border-slate-700/60 rounded-lg px-3 py-2 text-sm text-slate-200 placeholder-slate-600';

export default function AlertaSmsModal({ editing, incidenteBase, incidentes, alertas, onClose, onSaved }: Props) {
  const [supabase] = useState(() => createClient(SB_URL, SB_KEY));
  const [hoje] = useState(hojeLocal);

  const numeros = alertas.map(a => a.numero);
  const [numeroManual, setNumeroManual] = useState(!!editing);
  const [form, setForm] = useState<FormState>(() => {
    if (editing) {
      return {
        numero: editing.numero,
        data_emissao: editing.data_emissao,
        tipo: editing.tipo,
        incidente_id: editing.incidente_id ?? '',
        titulo: editing.titulo,
        descricao: editing.descricao ?? '',
        causas_imediatas: editing.causas_imediatas ?? '',
        recomendacoes: editing.recomendacoes ?? '',
        recomendacoes_adicionais: editing.recomendacoes_adicionais ?? '',
        impactos_riscos: editing.impactos_riscos ?? '',
        emissor: editing.emissor,
        observacoes: editing.observacoes ?? '',
      };
    }
    return {
      numero: proximoNumero(numeros, anoDe(hoje)),
      data_emissao: hoje,
      tipo: 'Incidente interno',
      incidente_id: incidenteBase?.id ?? '',
      titulo: '',
      descricao: incidenteBase?.descricao ?? '',
      causas_imediatas: '',
      recomendacoes: '',
      recomendacoes_adicionais: '',
      impactos_riscos: '',
      emissor: EMISSOR_PADRAO,
      observacoes: '',
    };
  });
  const [file, setFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function set<K extends keyof FormState>(k: K, v: FormState[K]) {
    setForm(f => ({ ...f, [k]: v }));
  }

  function changeData(v: string) {
    setForm(f => ({
      ...f,
      data_emissao: v,
      numero: !numeroManual && v ? proximoNumero(numeros, anoDe(v)) : f.numero,
    }));
  }

  function changeIncidente(id: string) {
    const inc = incidentes.find(i => i.id === id);
    setForm(f => ({
      ...f,
      incidente_id: id,
      // alerta novo: ao escolher o incidente, aproveita a descrição dele se ainda estiver vazia
      descricao: !editing && inc && !f.descricao.trim() ? inc.descricao : f.descricao,
    }));
  }

  function pickFile(f: File | null) {
    if (!f) { setFile(null); return; }
    const problema = validarAnexo(f);
    if (problema) { setError(problema); return; }
    setError(null);
    setFile(f);
  }

  const numeroValido = NUMERO_RE.test(form.numero);
  const numeroRepetido = numeros.some(n => n === form.numero && n !== editing?.numero);
  const podeSalvar = numeroValido && !numeroRepetido && !!form.titulo.trim() && !!form.data_emissao;

  async function salvar() {
    if (!podeSalvar) return;
    setSaving(true);
    setError(null);
    try {
      const payload = {
        numero: form.numero,
        data_emissao: form.data_emissao,
        tipo: form.tipo,
        incidente_id: form.incidente_id || null,
        titulo: form.titulo.trim(),
        descricao: form.descricao.trim() || null,
        causas_imediatas: form.causas_imediatas.trim() || null,
        recomendacoes: form.recomendacoes.trim() || null,
        recomendacoes_adicionais: form.recomendacoes_adicionais.trim() || null,
        impactos_riscos: form.impactos_riscos.trim() || null,
        emissor: form.emissor.trim() || EMISSOR_PADRAO,
        observacoes: form.observacoes.trim() || null,
      };

      if (editing) {
        const { error: err } = await supabase.from('alertas_sms').update(payload).eq('id', editing.id);
        if (err) throw err;
        onSaved(`Alerta ${form.numero} atualizado`);
        return;
      }

      const { data, error: err } = await supabase.from('alertas_sms').insert(payload).select('id').single();
      if (err) throw err;

      let aviso: string | undefined;
      if (file && data) {
        try {
          await enviarAnexo(supabase, { tipo: 'alerta', id: data.id as string, pasta: pastaAlerta(form.numero) }, 'Alerta', file);
        } catch (e) {
          aviso = `Alerta salvo, mas o arquivo não foi anexado (${msgErro(e)}). Abra o alerta e anexe de novo.`;
        }
      }
      onSaved(`Alerta ${form.numero} salvo`, aviso);
    } catch (e) {
      const code = e && typeof e === 'object' && 'code' in e ? (e as { code?: string }).code : undefined;
      setError(code === '23505' ? 'Já existe um alerta com esse número.' : `Erro ao salvar: ${msgErro(e)}`);
    } finally {
      setSaving(false);
    }
  }

  const incidenteSel = incidentes.find(i => i.id === form.incidente_id);
  const incidentesOrdenados = [...incidentes].sort((a, b) => b.data_ocorrencia.localeCompare(a.data_ocorrencia) || b.numero.localeCompare(a.numero));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
      <div role="dialog" aria-label="Alerta de SMS" className="bg-slate-900 border border-slate-700/60 rounded-2xl w-full max-w-2xl shadow-2xl max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-800/60">
          <div className="flex items-center gap-2">
            <Megaphone size={18} className="text-amber-400" />
            <h2 className="text-base font-semibold text-slate-100">{editing ? `Alerta de SMS ${editing.numero}` : 'Novo Alerta de SMS'}</h2>
          </div>
          <button onClick={() => { if (!saving) onClose(); }} className="text-slate-400 hover:text-slate-200" aria-label="Fechar">
            <X size={18} />
          </button>
        </div>

        <div className="overflow-y-auto px-6 py-5 space-y-4 flex-1">
          {error && <p className="text-sm text-red-300 bg-red-500/10 border border-red-500/30 rounded-lg px-3 py-2">{error}</p>}

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="al-numero" className="block text-xs text-slate-400 mb-1">Nº do alerta <span className="text-red-400">*</span></label>
              <input
                id="al-numero"
                type="text"
                value={form.numero}
                placeholder="001/2026"
                onChange={e => { setNumeroManual(true); set('numero', e.target.value.trim()); }}
                className={CAMPO}
              />
              {!numeroValido && <p className="text-[11px] text-red-300 mt-1">Use o formato 001/2026.</p>}
              {numeroValido && numeroRepetido && <p className="text-[11px] text-red-300 mt-1">Já existe um alerta com esse número.</p>}
            </div>
            <div>
              <label htmlFor="al-data" className="block text-xs text-slate-400 mb-1">Data de emissão <span className="text-red-400">*</span></label>
              <input id="al-data" type="date" value={form.data_emissao} onChange={e => changeData(e.target.value)} className={CAMPO} />
            </div>
            <div>
              <label htmlFor="al-tipo" className="block text-xs text-slate-400 mb-1">Tipo</label>
              <select id="al-tipo" value={form.tipo} onChange={e => set('tipo', e.target.value)} className={CAMPO}>
                {TIPOS_ALERTA.map(t => <option key={t} value={t}>{t}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label htmlFor="al-titulo" className="block text-xs text-slate-400 mb-1">Título <span className="text-red-400">*</span></label>
            <input id="al-titulo" type="text" value={form.titulo} onChange={e => set('titulo', e.target.value)} className={CAMPO} />
          </div>

          <div>
            <label htmlFor="al-inc" className="block text-xs text-slate-400 mb-1">Incidente de origem</label>
            <select id="al-inc" value={form.incidente_id} onChange={e => changeIncidente(e.target.value)} className={CAMPO}>
              <option value="">Sem incidente vinculado (alerta externo ou preventivo)</option>
              {incidentesOrdenados.map(i => (
                <option key={i.id} value={i.id}>{i.numero} · {fmtDate(i.data_ocorrencia)} · {i.tipo}{i.colaborador_nome && i.colaborador_nome !== 'Terceiro' ? ` · ${i.colaborador_nome}` : ''}</option>
              ))}
            </select>
            {incidenteSel && (
              <p className="text-[11px] text-slate-500 mt-1">{incidenteSel.site} · {incidenteSel.setor ?? 'sem setor'} · {incidenteSel.agente_lesao ?? 'sem agente'}</p>
            )}
          </div>

          <div>
            <label htmlFor="al-desc" className="block text-xs text-slate-400 mb-1">Descrição do evento</label>
            <textarea id="al-desc" rows={4} value={form.descricao} onChange={e => set('descricao', e.target.value)} className={`${CAMPO} resize-none`} />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="al-causas" className="block text-xs text-slate-400 mb-1">Causas imediatas <span className="text-slate-600">(uma por linha)</span></label>
              <textarea id="al-causas" rows={4} value={form.causas_imediatas} onChange={e => set('causas_imediatas', e.target.value)} className={`${CAMPO} resize-none`} />
            </div>
            <div>
              <label htmlFor="al-rec" className="block text-xs text-slate-400 mb-1">Recomendações de QSMS <span className="text-slate-600">(uma por linha)</span></label>
              <textarea id="al-rec" rows={4} value={form.recomendacoes} onChange={e => set('recomendacoes', e.target.value)} className={`${CAMPO} resize-none`} />
            </div>
            <div>
              <label htmlFor="al-rec2" className="block text-xs text-slate-400 mb-1">Recomendações adicionais <span className="text-slate-600">(uma por linha)</span></label>
              <textarea id="al-rec2" rows={3} value={form.recomendacoes_adicionais} onChange={e => set('recomendacoes_adicionais', e.target.value)} className={`${CAMPO} resize-none`} />
            </div>
            <div>
              <label htmlFor="al-imp" className="block text-xs text-slate-400 mb-1">Impactos e riscos <span className="text-slate-600">(uma por linha)</span></label>
              <textarea id="al-imp" rows={3} value={form.impactos_riscos} onChange={e => set('impactos_riscos', e.target.value)} className={`${CAMPO} resize-none`} />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="al-emissor" className="block text-xs text-slate-400 mb-1">Emissão</label>
              <input id="al-emissor" type="text" value={form.emissor} onChange={e => set('emissor', e.target.value)} className={CAMPO} />
            </div>
            <div>
              <label htmlFor="al-obs" className="block text-xs text-slate-400 mb-1">Observações</label>
              <input id="al-obs" type="text" value={form.observacoes} onChange={e => set('observacoes', e.target.value)} className={CAMPO} />
            </div>
          </div>

          {/* Documento do alerta */}
          <div>
            <span className="block text-xs text-slate-400 mb-1.5">Documento do alerta (PDF, Word ou imagem)</span>
            {editing ? (
              <SmsAnexosPanel
                dono={{ tipo: 'alerta', id: editing.id, pasta: pastaAlerta(editing.numero) }}
                categorias={['Alerta', 'Foto', 'Outro']}
                categoriaPadrao="Alerta"
                onError={setError}
              />
            ) : (
              <label className="flex items-center gap-3 w-full cursor-pointer bg-slate-800 border border-dashed border-slate-600 hover:border-amber-500/60 rounded-lg px-3 py-3 text-sm text-slate-300 transition-colors">
                <Upload size={16} className="text-amber-400 shrink-0" />
                <span className="flex-1 min-w-0 truncate">
                  {file ? `${file.name} (${fmtSize(file.size)})` : 'Selecionar arquivo (opcional, até 50 MB)'}
                </span>
                <input
                  type="file"
                  aria-label="Documento do alerta"
                  accept={ACCEPT_ANEXOS}
                  className="hidden"
                  onChange={e => pickFile(e.target.files?.[0] ?? null)}
                />
              </label>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-2 px-6 py-4 border-t border-slate-800/60">
          <button onClick={onClose} disabled={saving} className="px-4 py-2 rounded-lg text-sm text-slate-400 hover:text-slate-200 hover:bg-slate-800 transition-colors disabled:opacity-40">
            {editing ? 'Fechar' : 'Cancelar'}
          </button>
          <button
            onClick={() => void salvar()}
            disabled={saving || !podeSalvar}
            className="flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium bg-amber-600 hover:bg-amber-500 disabled:opacity-40 text-white transition-colors"
          >
            {saving ? <><RefreshCw size={14} className="animate-spin" /> Salvando...</> : <><Save size={14} /> {editing ? 'Salvar Alterações' : 'Salvar Alerta'}</>}
          </button>
        </div>
      </div>
    </div>
  );
}
