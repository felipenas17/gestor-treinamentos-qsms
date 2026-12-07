'use client';
import React, { useState, useRef, useCallback } from 'react';
import { X, FileText, Check, Upload, Loader2, Sparkles, Paperclip, ClipboardList } from 'lucide-react';
import { fetchAutenticado } from '@/lib/supabase';

const SETORES = ['Operacional','Brascabo','Operacional RDO','Transbordo MC','CS','QSMS','Suprimentos','Terceiros'];

const DOC_TYPES = [
  'Procedimento',
  'POP (Proc. Operacional Padrão)',
  'Instrução de Trabalho',
  'Licença / Autorização',
  'Certificado de Empresa',
  'Manual',
  'Plano',
  'Outro',
];

export interface ProcedureFormData {
  code: string; revision: string; name: string; description: string;
  hours: string; validityMonths: string;
  criticality: 'Alta' | 'Média' | 'Baixa'; sectors: string[];
  file?: File;
  // Controle documental
  docType: string;
  docLastRevisionDate: string;
  docRevisionMonths: string;
  docResponsible: string;
}

interface NewProcedureModalProps {
  onSaved: (data: ProcedureFormData) => void;
  onClose: () => void;
}

export function NewProcedureModal({ onSaved, onClose }: NewProcedureModalProps) {
  const [f, setF] = useState<ProcedureFormData>({
    code: '', revision: 'R00', name: '', description: '', hours: '',
    validityMonths: '12', criticality: 'Média', sectors: [],
    docType: 'Procedimento', docLastRevisionDate: '', docRevisionMonths: '36', docResponsible: '',
  });
  const [dragging, setDragging] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [attachedFile, setAttachedFile] = useState<string | null>(null);   // sempre que um arquivo é selecionado
  const [extractionOk, setExtractionOk] = useState(false);                 // true só quando Gemini retornou dados
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const set = (k: keyof ProcedureFormData, v: string | string[]) =>
    setF(p => ({ ...p, [k]: v }));

  const toggleSector = (s: string) =>
    setF(p => ({
      ...p,
      sectors: p.sectors.includes(s) ? p.sectors.filter(x => x !== s) : [...p.sectors, s]
    }));

  const extractFromFile = useCallback(async (file: File) => {
    setSelectedFile(file);
    setExtracting(true);
    setAttachedFile(file.name);
    setExtractionOk(false);

    const doExtract = () => new Promise<void>((resolve) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        try {
          const base64 = (reader.result as string).split(',')[1];
          const mimeType = file.type || 'application/pdf';
          const res = await fetchAutenticado('/api/gemini/generate-procedure', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ fileData: base64, mimeType, fileName: file.name })
          });
          if (res.ok) {
            const data = await res.json();
            const hasContent = data.code || data.name || data.description;
            if (hasContent) {
              setF(p => ({
                ...p,
                code: data.code || p.code,
                name: data.name || p.name,
                description: data.description || p.description,
                hours: data.hours || p.hours,
                validityMonths: data.validityMonths || p.validityMonths,
                criticality: data.criticality || p.criticality,
              }));
              setExtractionOk(true);
            }
          }
        } catch {
          // arquivo anexado mas extração falhou — mantém attachedFile visível
        } finally {
          resolve();
        }
      };
      reader.onerror = () => { resolve(); };
    });

    try {
      await doExtract();
    } finally {
      setExtracting(false);
    }
  }, []);

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) { extractFromFile(file); }
  };

  const save = () => {
    if (!f.name || !f.code) return;
    onSaved({ ...f, file: selectedFile ?? undefined });
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black/60 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2">
            <FileText className="w-4 h-4 text-blue-600"/>
            <span className="font-semibold text-slate-800">Novo procedimento</span>
          </div>
          <button onClick={onClose}><X className="w-4 h-4 text-slate-400"/></button>
        </div>

        <div className="p-5 space-y-4">
          {/* Drop zone */}
          <div
            onDragOver={e => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            onClick={() => fileRef.current?.click()}
            className={`relative border-2 border-dashed rounded-xl p-5 text-center cursor-pointer transition-colors ${
              dragging ? 'border-blue-400 bg-blue-50' : 'border-slate-200 hover:border-blue-300 hover:bg-slate-50'
            }`}
          >
            <input ref={fileRef} type="file" className="hidden"
              accept=".pdf,.doc,.docx,.txt"
              onChange={e => { if (e.target.files?.[0]) { extractFromFile(e.target.files[0]); } }}/>
            {extracting ? (
              <div className="flex flex-col items-center gap-2 py-1">
                <Loader2 className="w-6 h-6 text-blue-500 animate-spin"/>
                <p className="text-sm text-blue-600 font-medium">Analisando {attachedFile}...</p>
                <p className="text-xs text-slate-400">O Gemini está extraindo os dados do procedimento</p>
              </div>
            ) : attachedFile && extractionOk ? (
              <div className="flex flex-col items-center gap-2 py-1">
                <div className="w-7 h-7 rounded-full bg-emerald-100 flex items-center justify-center">
                  <Sparkles className="w-4 h-4 text-emerald-600"/>
                </div>
                <p className="text-sm text-emerald-700 font-medium">Dados extraídos de <span className="font-mono text-xs">{attachedFile}</span></p>
                <p className="text-xs text-slate-400">Clique para trocar o arquivo</p>
              </div>
            ) : attachedFile ? (
              <div className="flex flex-col items-center gap-2 py-1">
                <div className="w-7 h-7 rounded-full bg-slate-100 flex items-center justify-center">
                  <Paperclip className="w-4 h-4 text-slate-500"/>
                </div>
                <p className="text-sm text-slate-700 font-medium"><span className="font-mono text-xs">{attachedFile}</span> anexado</p>
                <p className="text-xs text-slate-400">Preencha os campos manualmente · clique para trocar o arquivo</p>
              </div>
            ) : (
              <div className="flex flex-col items-center gap-2 py-1">
                <Upload className="w-6 h-6 text-slate-300"/>
                <p className="text-sm font-medium text-slate-600">Arraste o PDF ou DOCX do procedimento</p>
                <p className="text-xs text-slate-400">O Gemini preenche os campos automaticamente · ou preencha manualmente abaixo</p>
              </div>
            )}
          </div>

          {/* Code + Revision + Hours */}
          <div className="grid grid-cols-3 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Código</label>
              <input value={f.code} onChange={e => set('code', e.target.value)}
                placeholder="POP-001"
                className="h-9 px-3 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-400"/>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Revisão</label>
              <input value={f.revision} onChange={e => set('revision', e.target.value)}
                placeholder="R00"
                className="h-9 px-3 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-400"/>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Carga horária (h)</label>
              <input value={f.hours} onChange={e => set('hours', e.target.value)}
                placeholder="8"
                className="h-9 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"/>
            </div>
          </div>

          {/* Name */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-600">Nome do procedimento</label>
            <input value={f.name} onChange={e => set('name', e.target.value)}
              placeholder="Ex: Operação segura de empilhadeira"
              className="h-9 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"/>
          </div>

          {/* Description */}
          <div className="flex flex-col gap-1">
            <label className="text-xs font-medium text-slate-600">Descrição / Escopo</label>
            <textarea value={f.description} onChange={e => set('description', e.target.value)}
              rows={3} placeholder="Descreva o objetivo e escopo do procedimento..."
              className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400 resize-none"/>
          </div>

          {/* Validity + Criticality */}
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Validade</label>
              <select value={f.validityMonths} onChange={e => set('validityMonths', e.target.value)}
                className="h-9 px-3 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-400">
                <option value="6">6 meses</option>
                <option value="12">12 meses</option>
                <option value="24">24 meses</option>
                <option value="36">36 meses</option>
                <option value="60">60 meses</option>
              </select>
            </div>
            <div className="flex flex-col gap-1">
              <label className="text-xs font-medium text-slate-600">Criticidade</label>
              <div className="flex gap-1">
                {(['Alta','Média','Baixa'] as const).map(c => (
                  <button key={c} onClick={() => set('criticality', c)}
                    className={`flex-1 h-9 text-xs font-medium rounded-lg border transition-colors ${
                      f.criticality === c
                        ? c === 'Alta' ? 'bg-red-600 text-white border-red-600'
                          : c === 'Média' ? 'bg-amber-500 text-white border-amber-500'
                          : 'bg-emerald-600 text-white border-emerald-600'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}>{c}</button>
                ))}
              </div>
            </div>
          </div>

          {/* ── Controle de Revisão Documental ── */}
          <div className="pt-1">
            <div className="flex items-center gap-2 mb-3">
              <ClipboardList className="w-3.5 h-3.5 text-blue-500"/>
              <span className="text-xs font-semibold text-slate-700 uppercase tracking-wide">Controle de Revisão Documental</span>
            </div>

            {/* Tipo + Ciclo */}
            <div className="grid grid-cols-2 gap-3 mb-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600">Tipo de documento</label>
                <select value={f.docType} onChange={e => set('docType', e.target.value)}
                  className="h-9 px-3 border border-slate-200 rounded-lg text-xs bg-white focus:outline-none focus:ring-2 focus:ring-blue-400">
                  {DOC_TYPES.map(t => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600">Ciclo de revisão</label>
                <select value={f.docRevisionMonths} onChange={e => set('docRevisionMonths', e.target.value)}
                  className="h-9 px-3 border border-slate-200 rounded-lg text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-400">
                  <option value="12">12 meses</option>
                  <option value="24">24 meses</option>
                  <option value="36">36 meses</option>
                  <option value="48">48 meses</option>
                  <option value="60">60 meses</option>
                </select>
              </div>
            </div>

            {/* Última revisão + Responsável */}
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600">Última revisão do doc.</label>
                <input type="date" value={f.docLastRevisionDate} onChange={e => set('docLastRevisionDate', e.target.value)}
                  className="h-9 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"/>
              </div>
              <div className="flex flex-col gap-1">
                <label className="text-xs font-medium text-slate-600">Responsável pela revisão</label>
                <input value={f.docResponsible} onChange={e => set('docResponsible', e.target.value)}
                  placeholder="Ex: Luiz Felipe"
                  className="h-9 px-3 border border-slate-200 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-400"/>
              </div>
            </div>

            {f.docLastRevisionDate && (
              <p className="mt-2 text-[11px] text-blue-600 bg-blue-50 border border-blue-100 rounded-lg px-3 py-2">
                Próxima revisão será calculada automaticamente: {
                  (() => {
                    const d = new Date(f.docLastRevisionDate + 'T00:00:00');
                    d.setMonth(d.getMonth() + parseInt(f.docRevisionMonths || '36'));
                    return d.toLocaleDateString('pt-BR');
                  })()
                }
              </p>
            )}
          </div>

          {/* Sectors */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center justify-between">
              <label className="text-xs font-medium text-slate-600">Setores que utilizam este procedimento</label>
              <button type="button" onClick={() =>
                setF(p => ({ ...p, sectors: p.sectors.length === SETORES.length ? [] : [...SETORES] }))
              } className="text-xs text-blue-600 hover:underline">
                {f.sectors.length === SETORES.length ? 'Desmarcar todos' : 'Selecionar todos'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              {SETORES.map(s => {
                const selected = f.sectors.includes(s);
                return (
                  <button key={s} onClick={() => toggleSector(s)}
                    className={`flex items-center gap-2 px-3 py-2 rounded-lg border text-sm text-left transition-colors ${
                      selected ? 'bg-blue-50 border-blue-300 text-blue-700' : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}>
                    <div className={`w-4 h-4 rounded flex items-center justify-center flex-shrink-0 ${
                      selected ? 'bg-blue-600' : 'border border-slate-300'
                    }`}>
                      {selected && <Check className="w-3 h-3 text-white"/>}
                    </div>
                    {s}
                  </button>
                );
              })}
            </div>
            {f.sectors.length > 0 && (
              <div className="bg-blue-50 border border-blue-100 rounded-lg px-3 py-2 text-xs text-blue-700">
                Ao cadastrar um colaborador nesses setores, este procedimento será adicionado automaticamente à matriz dele.
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end gap-2 px-5 pb-4 pt-2 sticky bottom-0 bg-white border-t border-slate-100">
          <button onClick={onClose}
            className="px-4 py-2 text-sm border border-slate-200 rounded-lg text-slate-600 hover:bg-slate-50">
            Cancelar
          </button>
          <button onClick={save} disabled={!f.name || !f.code}
            className="px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium disabled:opacity-40 disabled:cursor-not-allowed">
            Salvar procedimento
          </button>
        </div>
      </div>
    </div>
  );
}
