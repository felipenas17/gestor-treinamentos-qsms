'use client';

import React, { useRef, useState } from 'react';
import { X, Shield, Paperclip, FileText, Plus, CalendarClock } from 'lucide-react';
import type { DocControl } from '@/types';
import {
  AVISOS_SUGERIDOS, MAX_AVISOS, MAX_DIAS,
  calcularFase, formatarData, montarMarcos, normalizarAvisos, somarMeses, hojeBrasilia,
} from '@/lib/doc-ciclo';

const BASES = [
  'Base Macaé',
  'Base Rio das Ostras',
  'Base Duque de Caxias',
  'Base Bahia',
];

const DOC_TYPES = [
  'Licença Polícia Federal',
  'Licença Exército (SIGMA)',
  'Alvará de Funcionamento',
  'Licença Ambiental (IBAMA/INEA)',
  'Certificado de Registro DPC',
  'Licença Sanitária (ANVISA)',
  'Certificado INMETRO',
  'Certificado de Empresa',
  'Certificado de Aprovação (Corpo de Bombeiros)',
  'Certificado de Aprovação (INMETRO)',
  'Autorização de Funcionamento (Anvisa)',
  'Autorização Especial',
  'Certificado de Conformidade',
  'Laudo Técnico',
  'Habilitação Técnica',
  'Portaria de Autorização',
];

const RENEWAL_OPTIONS = [
  { value: 6,  label: '6 meses' },
  { value: 12, label: '1 ano'   },
  { value: 24, label: '2 anos'  },
  { value: 36, label: '3 anos'  },
  { value: 60, label: '5 anos'  },
];

interface FormData {
  code: string;
  name: string;
  docType: string;
  issuingBody: string;
  issueDate: string;
  expiryDate: string;
  renewalMonths: string;
  responsible: string;
  notes: string;
  file: File | null;
  base: string;
  /** "Dar entrada com X dias antes" — texto do campo; vazio = sem prazo de entrada */
  entryLeadDays: string;
  /** "Avisar com X dias antes" */
  alertDays: number[];
}

interface NewDocModalProps {
  /** Se informado, o formulário abre para EDITAR esse documento */
  doc?: DocControl;
  onSaved: (data: FormData) => void | Promise<void>;
  onClose: () => void;
}

export function NewDocModal({ doc, onSaved, onClose }: NewDocModalProps) {
  const editando = Boolean(doc);
  const [form, setForm] = useState<FormData>({
    code: doc?.code ?? '',
    name: doc?.name ?? '',
    docType: doc?.docType ?? '',
    issuingBody: doc?.issuingBody ?? '',
    issueDate: doc?.issueDate ?? '',
    expiryDate: doc?.expiryDate ?? '',
    renewalMonths: String(doc?.renewalMonths ?? 12),
    responsible: doc?.responsible ?? '',
    notes: doc?.notes ?? '',
    file: null,
    base: doc?.base ?? '',
    entryLeadDays: doc?.entryLeadDays != null ? String(doc.entryLeadDays) : '',
    alertDays: normalizarAvisos(doc?.alertDays ?? []),
  });
  // Vencimento: enquanto a pessoa não digitar, ele acompanha "emissão + ciclo". Ao editar, vale o que já está gravado.
  const [vencimentoManual, setVencimentoManual] = useState<string | undefined>(doc ? (doc.expiryDate ?? '') : undefined);
  const [avisoPersonalizado, setAvisoPersonalizado] = useState('');
  const [saving, setSaving] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const set = (field: keyof Omit<FormData, 'file' | 'alertDays'>, value: string) =>
    setForm(prev => ({ ...prev, [field]: value }));

  const handleFile = (f: File | null) => setForm(prev => ({ ...prev, file: f }));

  const vencimentoSugerido = form.issueDate ? somarMeses(form.issueDate, Number(form.renewalMonths) || 12) : '';
  const vencimento = vencimentoManual !== undefined ? vencimentoManual : vencimentoSugerido;

  // Prazo de entrada: vazio = não definido; senão, inteiro de 0 a 3650
  const entradaTexto = form.entryLeadDays.trim();
  const entradaNum = entradaTexto === '' ? null : Number(entradaTexto);
  const entradaInvalida = entradaNum !== null && !(Number.isInteger(entradaNum) && entradaNum >= 0 && entradaNum <= MAX_DIAS);
  const entradaDias = entradaNum !== null && !entradaInvalida ? entradaNum : null;

  const alternarAviso = (dias: number) =>
    setForm(prev => {
      const tem = prev.alertDays.includes(dias);
      if (!tem && prev.alertDays.length >= MAX_AVISOS) return prev;
      return { ...prev, alertDays: normalizarAvisos(tem ? prev.alertDays.filter(d => d !== dias) : [...prev.alertDays, dias]) };
    });

  const personalizadoNum = Number(avisoPersonalizado);
  const personalizadoValido = avisoPersonalizado.trim() !== '' && Number.isInteger(personalizadoNum) && personalizadoNum >= 1 && personalizadoNum <= MAX_DIAS;
  const adicionarPersonalizado = () => {
    if (!personalizadoValido) return;
    setForm(prev => (
      prev.alertDays.includes(personalizadoNum) || prev.alertDays.length >= MAX_AVISOS
        ? prev
        : { ...prev, alertDays: normalizarAvisos([...prev.alertDays, personalizadoNum]) }
    ));
    setAvisoPersonalizado('');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.code.trim() || !form.name.trim() || entradaInvalida) return;
    setSaving(true);
    await onSaved({ ...form, expiryDate: vencimento, entryLeadDays: entradaDias === null ? '' : String(entradaDias) });
    setSaving(false);
    onClose();
  };

  // Datas do ciclo (prévia) e fase que o documento teria hoje
  const marcos = montarMarcos(vencimento || null, entradaDias, form.alertDays);
  const configurado = entradaDias !== null || form.alertDays.length > 0;
  const faseHoje = vencimento ? calcularFase(vencimento, entradaDias, form.alertDays, doc?.renewalStatus ?? null) : null;
  const hoje = hojeBrasilia();
  const entradaMaiorQueAvisos = entradaDias !== null && form.alertDays.length > 0 && entradaDias > Math.max(...form.alertDays);
  const opcoesCiclo = RENEWAL_OPTIONS.some(o => String(o.value) === form.renewalMonths)
    ? RENEWAL_OPTIONS
    : [...RENEWAL_OPTIONS, { value: Number(form.renewalMonths), label: `${form.renewalMonths} meses` }];
  const basesLista = form.base && !BASES.includes(form.base) ? [...BASES, form.base] : BASES;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between p-5 border-b border-slate-100">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-600 flex items-center justify-center">
              <Shield className="w-4.5 h-4.5 text-white" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">{editando ? 'Editar Documento / Licença' : 'Novo Documento / Licença'}</h2>
              <p className="text-xs text-slate-400">{editando ? doc?.code : 'Controle documental institucional'}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700">
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-5">
          {/* Identificação */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Identificação</h3>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Código *</label>
                <input
                  type="text"
                  placeholder="Ex: LIC-PF-001"
                  value={form.code}
                  onChange={e => set('code', e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Tipo de Documento *</label>
                <input
                  type="text"
                  list="doc-types-list"
                  placeholder="Digite ou selecione…"
                  value={form.docType}
                  onChange={e => set('docType', e.target.value)}
                  required
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <datalist id="doc-types-list">
                  {DOC_TYPES.map(t => <option key={t} value={t} />)}
                </datalist>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Nome / Descrição *</label>
              <input
                type="text"
                placeholder="Ex: Licença para Transporte de Produto Controlado — Tiger Rentank"
                value={form.name}
                onChange={e => set('name', e.target.value)}
                required
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Órgão Emissor</label>
                <input
                  type="text"
                  placeholder="Ex: Polícia Federal — SR/RJ"
                  value={form.issuingBody}
                  onChange={e => set('issuingBody', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Base</label>
                <select
                  value={form.base}
                  onChange={e => set('base', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  <option value="">— Selecionar base —</option>
                  {basesLista.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </div>
            </div>
          </section>

          {/* Datas e Validade */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Datas e Validade</h3>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Data de Emissão</label>
                <input
                  type="date"
                  value={form.issueDate}
                  onChange={e => set('issueDate', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Ciclo de Renovação</label>
                <select
                  value={form.renewalMonths}
                  onChange={e => set('renewalMonths', e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                >
                  {opcoesCiclo.map(o => (
                    <option key={o.value} value={o.value}>{o.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Data de Vencimento</label>
                <input
                  type="date"
                  value={vencimento}
                  onChange={e => setVencimentoManual(e.target.value)}
                  className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            {vencimentoSugerido && vencimento !== vencimentoSugerido && (
              <p className="text-[11px] text-slate-500">
                Emissão + ciclo daria {formatarData(vencimentoSugerido)}. O vencimento informado é o que vale.{' '}
                <button type="button" onClick={() => setVencimentoManual(undefined)} className="font-semibold text-blue-600 hover:text-blue-700 underline">
                  Usar {formatarData(vencimentoSugerido)}
                </button>
              </p>
            )}
            {vencimentoManual === undefined && vencimentoSugerido && (
              <p className="text-[11px] text-slate-400">O vencimento foi calculado como emissão + ciclo. Pode ajustar se o documento traz outra data.</p>
            )}
          </section>

          {/* Renovação e avisos */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Renovação e avisos</h3>
            <p className="text-[11px] text-slate-400 -mt-1">
              Tudo é contado em dias antes do vencimento. Sem nada preenchido, vale a regra padrão: aviso a 90 dias do vencimento.
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Dar entrada na renovação com (dias antes do vencimento)</label>
              <input
                type="number"
                inputMode="numeric"
                min={0}
                max={MAX_DIAS}
                placeholder="Ex: 120"
                value={form.entryLeadDays}
                onChange={e => set('entryLeadDays', e.target.value)}
                className={`w-full sm:w-40 px-3 py-2 text-xs border rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 ${entradaInvalida ? 'border-red-400' : 'border-slate-300'}`}
              />
              {entradaInvalida && <p className="text-[11px] text-red-600 mt-1">Use um número inteiro de 0 a {MAX_DIAS}.</p>}
              <p className="text-[11px] text-slate-400 mt-1">Prazo que o órgão exige para protocolar a renovação (deixe em branco se não houver).</p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Avisar com (dias antes do vencimento)</label>
              <div className="flex flex-wrap gap-1.5">
                {AVISOS_SUGERIDOS.map(d => {
                  const ativo = form.alertDays.includes(d);
                  const cheio = !ativo && form.alertDays.length >= MAX_AVISOS;
                  return (
                    <button
                      key={d}
                      type="button"
                      disabled={cheio}
                      onClick={() => alternarAviso(d)}
                      className={`px-2.5 py-1 text-xs font-semibold rounded-full border transition-colors ${
                        ativo
                          ? 'bg-blue-600 text-white border-blue-600'
                          : 'bg-white text-slate-600 border-slate-300 hover:border-blue-400 disabled:opacity-40 disabled:cursor-not-allowed'
                      }`}
                    >
                      {d} dias
                    </button>
                  );
                })}
                {form.alertDays.filter(d => !AVISOS_SUGERIDOS.includes(d)).map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => alternarAviso(d)}
                    title="Remover este aviso"
                    className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold rounded-full border bg-blue-600 text-white border-blue-600"
                  >
                    {d} dias <X className="w-3 h-3" />
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-2 mt-2">
                <input
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={MAX_DIAS}
                  placeholder="Outro valor (dias)"
                  value={avisoPersonalizado}
                  onChange={e => setAvisoPersonalizado(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); adicionarPersonalizado(); } }}
                  className="w-40 px-3 py-1.5 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={adicionarPersonalizado}
                  disabled={!personalizadoValido || form.alertDays.length >= MAX_AVISOS}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-lg disabled:opacity-40"
                >
                  <Plus className="w-3 h-3" /> Adicionar
                </button>
                <span className="text-[11px] text-slate-400">{form.alertDays.length}/{MAX_AVISOS}</span>
              </div>
              <p className="text-[11px] text-slate-400 mt-1">O primeiro aviso marca a entrada do documento em &quot;Para Renovar&quot;; os e-mails saem em cada data escolhida.</p>
            </div>

            {entradaMaiorQueAvisos && (
              <p className="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2">
                O prazo de entrada ({entradaDias} dias) vem antes do primeiro aviso. Confira se não é para avisar mais cedo.
              </p>
            )}

            {vencimento ? (
              <div className="rounded-xl border border-blue-200 bg-blue-50/60 px-3 py-3">
                <div className="flex items-center gap-2 text-xs font-semibold text-blue-800 mb-2">
                  <CalendarClock className="w-3.5 h-3.5" />
                  Linha do tempo
                  {faseHoje && (
                    <span className="ml-auto text-[11px] font-semibold text-blue-700">
                      Hoje: {faseHoje.fase}
                    </span>
                  )}
                </div>
                <ol className="space-y-1.5">
                  {marcos.map((m, i) => {
                    const passou = m.data < hoje;
                    const cor = m.tipo === 'vencimento' ? 'bg-red-500' : m.tipo === 'entrada' ? 'bg-amber-500' : 'bg-blue-500';
                    return (
                      <li key={`${m.tipo}-${m.dias}-${i}`} className={`flex items-center gap-2 text-xs ${passou ? 'text-slate-400' : 'text-slate-700'}`}>
                        <span className={`w-2 h-2 rounded-full shrink-0 ${passou ? 'bg-slate-300' : cor}`} />
                        <span className="font-mono font-semibold w-[78px] shrink-0">{formatarData(m.data)}</span>
                        <span className="min-w-0">{m.rotulo}</span>
                      </li>
                    );
                  })}
                </ol>
                {!configurado && (
                  <p className="text-[11px] text-slate-500 mt-2">Sem avisos configurados: vale a regra padrão (90 dias antes do vencimento).</p>
                )}
              </div>
            ) : (
              <p className="text-[11px] text-slate-400">Informe a emissão (ou o vencimento) para ver a linha do tempo dos avisos.</p>
            )}
          </section>

          {/* Responsável e Observações */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Responsável e Observações</h3>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Responsável pela Renovação</label>
              <input
                type="text"
                placeholder="Ex: Felipe Nascimento"
                value={form.responsible}
                onChange={e => set('responsible', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Observações</label>
              <textarea
                rows={2}
                placeholder="Número do processo, condições, restrições…"
                value={form.notes}
                onChange={e => set('notes', e.target.value)}
                className="w-full px-3 py-2 text-xs border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
              />
            </div>
          </section>

          {/* Arquivo do Documento */}
          <section className="space-y-3">
            <h3 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Arquivo do Documento</h3>
            {editando && doc?.fileUrl && !form.file && (
              <p className="text-[11px] text-slate-500">
                Arquivo atual mantido.{' '}
                <a href={doc.fileUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-blue-600 hover:text-blue-700 underline">Abrir</a>
                {' '}· escolha outro abaixo para substituir.
              </p>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,.jpg,.jpeg,.png"
              className="hidden"
              onChange={e => handleFile(e.target.files?.[0] ?? null)}
            />
            {form.file ? (
              <div className="flex items-center gap-3 px-3 py-2.5 rounded-lg border border-blue-200 bg-blue-50">
                <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                <span className="text-xs text-blue-700 font-medium truncate flex-1">{form.file.name}</span>
                <button
                  type="button"
                  onClick={() => handleFile(null)}
                  className="text-slate-400 hover:text-red-500 transition-colors"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={e => { e.preventDefault(); setDragOver(true); }}
                onDragLeave={() => setDragOver(false)}
                onDrop={e => {
                  e.preventDefault();
                  setDragOver(false);
                  handleFile(e.dataTransfer.files?.[0] ?? null);
                }}
                className={`w-full flex flex-col items-center gap-2 py-4 rounded-lg border-2 border-dashed transition-colors cursor-pointer ${
                  dragOver ? 'border-blue-400 bg-blue-50' : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
                }`}
              >
                <Paperclip className="w-4 h-4 text-slate-400" />
                <span className="text-xs text-slate-500">Clique ou arraste o arquivo aqui</span>
                <span className="text-[10px] text-slate-400">PDF, Word, JPG, PNG</span>
              </button>
            )}
          </section>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button type="button" onClick={onClose}
              className="px-4 py-2 text-xs font-semibold text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg">
              Cancelar
            </button>
            <button type="submit" disabled={saving || !form.code.trim() || !form.name.trim() || entradaInvalida}
              className="px-5 py-2 text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 disabled:opacity-50 rounded-lg">
              {saving ? 'Salvando…' : editando ? 'Salvar alterações' : 'Salvar Documento'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
