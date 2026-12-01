'use client';

import { useMemo, useState, type ReactNode } from 'react';
import { X, Save, AlertCircle, Loader2, Plus, Trash2 } from 'lucide-react';
import {
  MESES, STATUS_ACAO, calcularValor, fmtNum, mesesDoTrimestre, paraInput, parseNumero, prazoEnvio, fmtData, rotuloTri,
  type Acao, type Analise, type Indicador, type Resultado, type StatusAcao,
} from '@/lib/indicadores-qsms';

const INPUT =
  'w-full px-3 py-2 text-xs border border-slate-300 rounded-lg bg-white text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-500 disabled:bg-slate-100 disabled:text-slate-500';

function Field({ label, dica, children, className = '' }: { label: string; dica?: string; children: ReactNode; className?: string }) {
  return (
    <label className={`block min-w-0 ${className}`}>
      <span className="block text-[11px] font-semibold text-slate-600 mb-1">{label}</span>
      {children}
      {dica && <span className="block text-[10px] text-slate-400 mt-1 leading-snug">{dica}</span>}
    </label>
  );
}

// ─── Envio do trimestre ──────────────────────────────────────────────────────

export interface MesForm {
  mes: number; // 1-12 · 0 = resultado do ano
  valor: string;
  meta_periodo: string;
  campos: Record<string, string>;
  observacao: string;
}

export interface AcaoForm { id?: string; acao: string; prazo: string; responsavel: string; status: StatusAcao }

export interface EnvioForm {
  meses: MesForm[];
  analise: string;
  causas: string;
  tendencia: string;
  sem_medicao: boolean;
  enviado_por: string;
  acoes: AcaoForm[];
}

export function formInicial(ind: Indicador, ano: number, tri: number, res: Resultado[], an: Analise | undefined, acoes: Acao[], enviadoPor: string): EnvioForm {
  const meses = (ind.periodicidade === 'anual' ? [0] : mesesDoTrimestre(tri)).map(mes => {
    const r = res.find(x => x.ano === ano && x.mes === mes);
    const campos: Record<string, string> = {};
    for (const c of ind.campos) campos[c.chave] = paraInput(r?.detalhe?.[c.chave]);
    return { mes, valor: paraInput(r?.valor), meta_periodo: paraInput(r?.meta_periodo), campos, observacao: r?.observacao ?? '' };
  });
  return {
    meses,
    analise: an?.analise ?? '', causas: an?.causas ?? '', tendencia: an?.tendencia ?? '', sem_medicao: an?.sem_medicao ?? false,
    enviado_por: enviadoPor,
    acoes: acoes.map(a => ({ id: a.id, acao: a.acao, prazo: a.prazo ?? '', responsavel: a.responsavel ?? '', status: a.status })),
  };
}

const nomeMes = (mes: number, ano: number) => (mes === 0 ? `Resultado de ${ano}` : MESES[mes - 1]);

/** Converte os campos digitados de um mês: devolve o número principal, o detalhe e quais textos são inválidos. */
export function lerMes(ind: Indicador, m: MesForm): { valor: number | null; meta_periodo: number | null; detalhe: Record<string, number>; erro: string | null } {
  const detalhe: Record<string, number> = {};
  for (const c of ind.campos) {
    const v = parseNumero(m.campos[c.chave] ?? '', ind.casas_decimais);
    if (v === undefined) return { valor: null, meta_periodo: null, detalhe, erro: `"${c.rotulo}" não é um número válido.` };
    if (v !== null) detalhe[c.chave] = v;
  }
  let valor: number | null;
  if (ind.calculo) {
    valor = calcularValor(ind, detalhe);
  } else {
    const v = parseNumero(m.valor, ind.casas_decimais);
    if (v === undefined) return { valor: null, meta_periodo: null, detalhe, erro: `"${ind.valor_rotulo ?? 'Resultado'}" não é um número válido.` };
    valor = v;
  }
  const mp = parseNumero(m.meta_periodo, ind.casas_decimais);
  if (mp === undefined) return { valor, meta_periodo: null, detalhe, erro: '"Meta do mês" não é um número válido.' };
  return { valor, meta_periodo: mp, detalhe, erro: null };
}

export function validarEnvio(ind: Indicador, ano: number, f: EnvioForm): string | null {
  for (const m of f.meses) {
    const l = lerMes(ind, m);
    if (l.erro) return `${nomeMes(m.mes, ano)}: ${l.erro}`;
  }
  for (const [i, a] of f.acoes.entries()) {
    if (!a.acao.trim() && (a.prazo || a.responsavel.trim())) return `Ação ${i + 1}: descreva a ação (ou remova a linha).`;
  }
  return null;
}

export function EnvioModal({
  ind, ano, tri, resultados, analise, acoes, indicadores, saving, erro, enviadoPorInicial, onTrocar, onSave, onClose,
}: {
  ind: Indicador;
  ano: number;
  tri: number;
  resultados: Resultado[];
  analise?: Analise;
  acoes: Acao[];
  indicadores: Indicador[];
  saving: boolean;
  erro: string | null;
  enviadoPorInicial: string;
  onTrocar: (indicadorId: string, tri: number) => void;
  onSave: (f: EnvioForm) => void;
  onClose: () => void;
}) {
  const [f, setF] = useState<EnvioForm>(() => formInicial(ind, ano, tri, resultados, analise, acoes, analise?.enviado_por ?? enviadoPorInicial));
  const [aviso, setAviso] = useState<string | null>(null);
  const anual = ind.periodicidade === 'anual';
  const unidade = ind.unidade && !['nota', 'índice', 'ICS', 'TFCA', 'TFSA'].includes(ind.unidade) ? ind.unidade : '';

  const set = <K extends keyof EnvioForm>(k: K, v: EnvioForm[K]) => setF(s => ({ ...s, [k]: v }));
  const setMes = (i: number, patch: Partial<MesForm>) => setF(s => ({ ...s, meses: s.meses.map((m, j) => (j === i ? { ...m, ...patch } : m)) }));
  const setCampo = (i: number, chave: string, v: string) => setF(s => ({
    ...s, meses: s.meses.map((m, j) => (j === i ? { ...m, campos: { ...m.campos, [chave]: v } } : m)),
  }));
  const setAcao = (i: number, patch: Partial<AcaoForm>) => setF(s => ({ ...s, acoes: s.acoes.map((a, j) => (j === i ? { ...a, ...patch } : a)) }));

  const calculados = useMemo(() => f.meses.map(m => lerMes(ind, m)), [f.meses, ind]);

  const enviar = (e: React.FormEvent) => {
    e.preventDefault();
    const msg = validarEnvio(ind, ano, f);
    setAviso(msg);
    if (!msg) onSave(f);
  };

  const titulo = anual ? `${ind.nome} — resultado de ${ano}` : `${ind.nome} — ${rotuloTri(ano, tri)}`;
  const triOpcoes = anual ? [4] : [1, 2, 3, 4];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-3 sm:p-4" role="dialog" aria-modal="true" aria-label="Enviar indicador">
      <form onSubmit={enviar} className="bg-white rounded-2xl shadow-2xl w-full max-w-3xl max-h-[94vh] flex flex-col" data-testid="envio-modal">
        <div className="flex items-start justify-between gap-3 p-4 sm:p-5 border-b border-slate-100">
          <div className="min-w-0">
            <h2 className="text-base font-bold text-slate-900 break-words">{titulo}</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Responsável: {ind.responsavel ?? ind.area} · Prazo de envio: {fmtData(prazoEnvio(ano, tri))}
            </p>
          </div>
          <button type="button" onClick={onClose} className="shrink-0 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100" aria-label="Fechar">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-4 sm:p-5 overflow-y-auto space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-[1fr_auto] gap-3">
            <Field label="Indicador">
              <select value={ind.id} onChange={e => onTrocar(e.target.value, tri)} className={INPUT} aria-label="Indicador" data-testid="envio-indicador">
                {indicadores.map(i => <option key={i.id} value={i.id}>{i.ordem}. {i.nome}</option>)}
              </select>
            </Field>
            {!anual && (
              <Field label="Trimestre">
                <select value={tri} onChange={e => onTrocar(ind.id, Number(e.target.value))} className={INPUT} aria-label="Trimestre" data-testid="envio-trimestre">
                  {triOpcoes.map(t => <option key={t} value={t}>{rotuloTri(ano, t)}</option>)}
                </select>
              </Field>
            )}
          </div>

          <p className="text-[11px] text-slate-500 leading-snug bg-slate-50 border border-slate-200 rounded-lg px-3 py-2">
            <strong className="text-slate-700">Meta:</strong> {ind.meta_texto ?? 'não informada'}
            {ind.observacao && <><br /><span className="text-slate-400">{ind.observacao}</span></>}
          </p>

          {/* números */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">{anual ? 'Resultado do ano' : 'Números do trimestre'}</h3>
            {f.meses.map((m, i) => (
              <div key={m.mes} className="border border-slate-200 rounded-xl p-3 space-y-2.5" data-testid={`envio-mes-${m.mes}`}>
                <p className="text-xs font-semibold text-slate-800">{nomeMes(m.mes, ano)}</p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {ind.campos.map(c => (
                    <Field key={c.chave} label={`${c.rotulo}${c.unidade ? ` (${c.unidade})` : ''}`}>
                      <input
                        value={m.campos[c.chave] ?? ''} onChange={e => setCampo(i, c.chave, e.target.value)}
                        inputMode="decimal" className={INPUT} aria-label={`${nomeMes(m.mes, ano)} — ${c.rotulo}`} data-testid={`campo-${m.mes}-${c.chave}`}
                      />
                    </Field>
                  ))}
                  {ind.calculo ? (
                    <div className="sm:col-span-2 flex items-center justify-between gap-2 rounded-lg bg-indigo-50 border border-indigo-100 px-3 py-2">
                      <span className="text-[11px] font-semibold text-indigo-700">{ind.valor_rotulo ?? 'Resultado'} (calculado)</span>
                      <span className="text-sm font-bold text-indigo-900 tabular-nums" data-testid={`calculado-${m.mes}`}>
                        {calculados[i].valor === null ? '—' : `${fmtNum(calculados[i].valor, ind.casas_decimais)}${unidade ? ` ${unidade}` : ''}`}
                      </span>
                    </div>
                  ) : (
                    <Field label={`${ind.valor_rotulo ?? 'Resultado'}${unidade ? ` (${unidade})` : ''}`}>
                      <input
                        value={m.valor} onChange={e => setMes(i, { valor: e.target.value })}
                        inputMode="decimal" className={INPUT} aria-label={`${nomeMes(m.mes, ano)} — ${ind.valor_rotulo ?? 'Resultado'}`} data-testid={`valor-${m.mes}`}
                      />
                    </Field>
                  )}
                  {ind.meta_variavel && (
                    <Field label={`Meta do mês${unidade ? ` (${unidade})` : ''}`} dica="Valor orçado para este mês">
                      <input
                        value={m.meta_periodo} onChange={e => setMes(i, { meta_periodo: e.target.value })}
                        inputMode="decimal" className={INPUT} aria-label={`${nomeMes(m.mes, ano)} — meta do mês`} data-testid={`meta-${m.mes}`}
                      />
                    </Field>
                  )}
                </div>
                <Field label="Observação do mês (opcional)">
                  <input value={m.observacao} onChange={e => setMes(i, { observacao: e.target.value })} className={INPUT} maxLength={300} />
                </Field>
              </div>
            ))}
            <p className="text-[10px] text-slate-400">Deixe em branco o que ainda não existe. Para apagar um número já lançado, limpe o campo e salve.</p>
          </div>

          {/* análise */}
          <div className="space-y-3">
            <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Análise do gestor</h3>
            <Field label="Análise" dica="Ex.: Meta alcançada · Fora da meta determinada">
              <textarea value={f.analise} onChange={e => set('analise', e.target.value)} rows={2} className={INPUT} data-testid="envio-analise" />
            </Field>
            <Field label="Causas">
              <textarea value={f.causas} onChange={e => set('causas', e.target.value)} rows={2} className={INPUT} data-testid="envio-causas" />
            </Field>
            <Field label="Avaliação de tendência" dica="O que o gestor espera para os próximos períodos (a tela também calcula a tendência pelos números).">
              <textarea value={f.tendencia} onChange={e => set('tendencia', e.target.value)} rows={2} className={INPUT} data-testid="envio-tendencia" />
            </Field>
            {!anual && (
              <label className="flex items-start gap-2 text-xs text-slate-600 cursor-pointer">
                <input type="checkbox" checked={f.sem_medicao} onChange={e => set('sem_medicao', e.target.checked)} className="mt-0.5 accent-indigo-600" data-testid="envio-sem-medicao" />
                <span>Sem medição neste trimestre (ex.: sem contrato ou atividade) — o envio conta como completo mesmo sem números.</span>
              </label>
            )}
          </div>

          {/* ações */}
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Ações definidas</h3>
              <button
                type="button" onClick={() => set('acoes', [...f.acoes, { acao: '', prazo: '', responsavel: '', status: 'Pendente' }])}
                className="flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800" data-testid="envio-add-acao"
              >
                <Plus className="w-3 h-3" /> Adicionar ação
              </button>
            </div>
            {f.acoes.length === 0 && <p className="text-[11px] text-slate-400">Nenhuma ação neste trimestre.</p>}
            {f.acoes.map((a, i) => (
              <div key={a.id ?? `n${i}`} className="border border-slate-200 rounded-xl p-3 space-y-2" data-testid="envio-acao">
                <div className="flex items-start gap-2">
                  <textarea
                    value={a.acao} onChange={e => setAcao(i, { acao: e.target.value })} rows={2} placeholder="O que será feito"
                    className={`${INPUT} flex-1`} aria-label={`Ação ${i + 1}`}
                  />
                  <button
                    type="button" onClick={() => set('acoes', f.acoes.filter((_, j) => j !== i))}
                    className="shrink-0 p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50" aria-label={`Remover ação ${i + 1}`}
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                  <Field label="Responsável">
                    <input value={a.responsavel} onChange={e => setAcao(i, { responsavel: e.target.value })} className={INPUT} aria-label={`Responsável da ação ${i + 1}`} />
                  </Field>
                  <Field label="Prazo">
                    <input type="date" value={a.prazo} onChange={e => setAcao(i, { prazo: e.target.value })} className={INPUT} aria-label={`Prazo da ação ${i + 1}`} />
                  </Field>
                  <Field label="Status">
                    <select value={a.status} onChange={e => setAcao(i, { status: e.target.value as StatusAcao })} className={INPUT} aria-label={`Status da ação ${i + 1}`}>
                      {STATUS_ACAO.map(s => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </Field>
                </div>
              </div>
            ))}
          </div>

          <Field label="Enviado por (opcional)" dica="Quem mandou estes números — fica registrado no envio.">
            <input value={f.enviado_por} onChange={e => set('enviado_por', e.target.value)} placeholder={ind.responsavel ?? ind.area} className={INPUT} maxLength={120} data-testid="envio-enviado-por" />
          </Field>

          {(aviso || erro) && (
            <div className="flex items-start gap-2 text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg px-3 py-2" role="alert" data-testid="modal-erro">
              <AlertCircle className="w-3.5 h-3.5 mt-0.5 shrink-0" />
              <span>{aviso ?? erro}</span>
            </div>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-end gap-2 p-4 border-t border-slate-100 bg-slate-50 rounded-b-2xl">
          <button type="button" onClick={onClose} disabled={saving} className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-lg disabled:opacity-50">
            Cancelar
          </button>
          <button type="submit" disabled={saving} data-testid="modal-salvar" className="flex items-center gap-2 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white text-xs font-semibold rounded-lg">
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
            {saving ? 'Salvando…' : 'Salvar envio'}
          </button>
        </div>
      </form>
    </div>
  );
}
