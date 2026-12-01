'use client';

import { useMemo, type ReactNode } from 'react';
import {
  ArrowLeft, TrendingUp, TrendingDown, Minus, ExternalLink, Edit2, Target, CalendarClock, ChevronDown, UserRound, CalendarDays,
} from 'lucide-react';
import {
  ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell,
} from 'recharts';
import {
  ENVIO_INFO, MESES, MESES_CURTOS, STATUS_META_INFO, TENDENCIA_INFO,
  acaoAtrasada, calcularTendencia, fmtCompacto, fmtData, fmtMedia, fmtMeta, fmtNum, fmtValor, mesesDoTrimestre, pontosDoIndicador,
  prazoEnvio, resumir, rotuloTri, rotuloTriCurto, statusEnvio, statusMeta, temTexto, textoTendencia, trimestresDoAno, variacaoBoa,
  JANELA_TENDENCIA_ANUAL, JANELA_TENDENCIA_MENSAL,
  type Acao, type Analise, type Direcao, type Indicador, type Resultado, type StatusEnvio, type StatusMeta,
} from '@/lib/indicadores-qsms';

// ── Pílulas ──────────────────────────────────────────────────────────────────
export function PilulaStatus({ status, rotulo }: { status: StatusMeta; rotulo?: string }) {
  const i = STATUS_META_INFO[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap ${i.classes}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${i.ponto}`} />
      {rotulo ?? i.rotulo}
    </span>
  );
}

export function PilulaTendencia({ direcao }: { direcao: Direcao }) {
  const i = TENDENCIA_INFO[direcao];
  const Icone = direcao === 'melhorando' ? TrendingUp : direcao === 'piorando' ? TrendingDown : Minus;
  return (
    <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap ${i.classes}`} data-testid="pilula-tendencia">
      <Icone className="w-3 h-3" /> {i.rotulo}
    </span>
  );
}

export function PilulaEnvio({ status, rotulo }: { status: StatusEnvio; rotulo?: string }) {
  const i = ENVIO_INFO[status];
  return (
    <span className={`inline-flex items-center justify-center px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap ${i.classes}`}>
      {rotulo ?? i.rotulo}
    </span>
  );
}

export function VariacaoTri({ sentido, pct, contra }: { sentido: Indicador['sentido']; pct: number | null; contra?: string }) {
  if (pct === null) return <span className="text-[11px] text-slate-400">sem comparação</span>;
  const boa = variacaoBoa(sentido, pct);
  const cor = boa === null ? 'text-slate-500' : boa ? 'text-emerald-600' : 'text-red-600';
  const sinal = pct > 0 ? '▲' : pct < 0 ? '▼' : '■';
  return (
    <span className={`text-[11px] font-semibold tabular-nums ${cor}`}>
      {sinal} {fmtNum(Math.abs(pct), 1)}%{contra ? <span className="font-normal text-slate-400"> vs {contra}</span> : null}
    </span>
  );
}

// ── Gráfico ──────────────────────────────────────────────────────────────────
export const COR_STATUS: Record<StatusMeta, string> = {
  ok: '#10b981', atencao: '#f59e0b', fora: '#f87171', 'sem-meta': '#818cf8', 'sem-dados': '#cbd5e1', 'sem-base': '#818cf8',
};

interface Barra { rotulo: string; valor: number | null; meta: number | null; reta: number | null; cor: string; ano?: number }

function GraficoPrincipal({ ind, barras, usarLinha }: { ind: Indicador; barras: Barra[]; usarLinha: boolean }) {
  const valores = barras.flatMap(b => [b.valor, b.meta]).filter((v): v is number => v !== null);
  const min = Math.min(...valores), max = Math.max(...valores);
  const folga = (max - min) * 0.25 || Math.abs(max) * 0.05 || 1;
  const dominio: [number | string, number | string] = usarLinha ? [Math.floor((min - folga) * 100) / 100, Math.ceil((max + folga) * 100) / 100] : [0, 'auto'];
  const temMeta = barras.some(b => b.meta !== null);
  const temReta = barras.some(b => b.reta !== null);
  return (
    <div className="w-full" style={{ height: 280 }} data-testid="grafico-principal">
      <ResponsiveContainer width="100%" height="100%" minWidth={0}>
        <ComposedChart data={barras} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
          <XAxis dataKey="rotulo" tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={{ stroke: '#e2e8f0' }} />
          <YAxis
            tick={{ fontSize: 11, fill: '#64748b' }} tickLine={false} axisLine={false} width={52} domain={dominio}
            tickFormatter={(v: number) => fmtCompacto(v)} allowDataOverflow={usarLinha}
          />
          <Tooltip
            cursor={{ fill: 'rgba(99,102,241,0.06)' }}
            content={({ active, payload }) => {
              if (!active || !payload || payload.length === 0) return null;
              const b = payload[0].payload as Barra;
              const st = statusMeta(ind, b.valor, b.meta);
              return (
                <div className="bg-white border border-slate-200 rounded-lg shadow-lg px-3 py-2 text-xs space-y-0.5">
                  <p className="font-semibold text-slate-800">{b.rotulo}</p>
                  <p className="text-slate-600">Resultado: <strong className="text-slate-900">{fmtValor(ind, b.valor)}</strong></p>
                  {b.meta !== null && <p className="text-slate-600">Meta: <strong className="text-slate-900">{fmtValor(ind, b.meta)}</strong></p>}
                  {b.valor !== null && b.meta !== null && <PilulaStatus status={st} />}
                </div>
              );
            }}
          />
          {usarLinha ? (
            <Line
              type="monotone" dataKey="valor" stroke="#4f46e5" strokeWidth={2.5} connectNulls={false} isAnimationActive={false}
              dot={(p: { cx?: number; cy?: number; index?: number }) => {
                const b = barras[p.index ?? 0];
                return b && b.valor !== null && p.cx !== undefined && p.cy !== undefined
                  ? <circle key={`d${p.index}`} cx={p.cx} cy={p.cy} r={4.5} fill={b.cor} stroke="#fff" strokeWidth={1.5} />
                  : <g key={`d${p.index}`} />;
              }}
            />
          ) : (
            <Bar dataKey="valor" radius={[4, 4, 0, 0]} maxBarSize={44} isAnimationActive={false}>
              {barras.map((b, i) => <Cell key={i} fill={b.cor} />)}
            </Bar>
          )}
          {temMeta && (
            <Line type="stepAfter" dataKey="meta" stroke="#334155" strokeWidth={1.75} strokeDasharray="6 4" dot={false} connectNulls isAnimationActive={false} />
          )}
          {temReta && (
            <Line type="linear" dataKey="reta" stroke="#7c3aed" strokeWidth={2} strokeDasharray="2 3" dot={false} connectNulls={false} isAnimationActive={false} />
          )}
        </ComposedChart>
      </ResponsiveContainer>
    </div>
  );
}

function Legenda({ temMeta, temReta, janela }: { temMeta: boolean; temReta: boolean; janela: string }) {
  return (
    <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[10px] text-slate-500">
      <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> dentro da meta</span>
      <span className="inline-flex items-center gap-1"><i className="w-2.5 h-2.5 rounded-sm bg-red-400" /> fora da meta</span>
      {temMeta && <span className="inline-flex items-center gap-1"><i className="w-4 border-t-2 border-dashed border-slate-700" /> meta</span>}
      {temReta && <span className="inline-flex items-center gap-1"><i className="w-4 border-t-2 border-dotted border-violet-600" /> tendência ({janela})</span>}
    </div>
  );
}

// ── Blocos ───────────────────────────────────────────────────────────────────
function Cartao({ titulo, subtitulo, direita, children, className = '' }: { titulo: string; subtitulo?: string; direita?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={`bg-white border border-slate-200 rounded-xl shadow-sm ${className}`}>
      <div className="flex items-start justify-between gap-3 px-4 pt-3.5 pb-2">
        <div className="min-w-0">
          <h2 className="text-sm font-bold text-slate-800">{titulo}</h2>
          {subtitulo && <p className="text-[11px] text-slate-400 mt-0.5">{subtitulo}</p>}
        </div>
        {direita}
      </div>
      <div className="px-4 pb-4">{children}</div>
    </section>
  );
}

function Texto({ rotulo, valor }: { rotulo: string; valor: string | null | undefined }) {
  if (!valor || !valor.trim()) return null;
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{rotulo}</p>
      <p className="text-xs text-slate-700 whitespace-pre-wrap mt-0.5 break-words">{valor}</p>
    </div>
  );
}

const STATUS_ACAO_COR: Record<string, string> = {
  'Pendente': 'bg-slate-50 text-slate-600 border-slate-200',
  'Em andamento': 'bg-sky-50 text-sky-700 border-sky-200',
  'Concluída': 'bg-emerald-50 text-emerald-700 border-emerald-200',
  'Cancelada': 'bg-slate-50 text-slate-400 border-slate-200 line-through',
};
export function PilulaAcao({ status, atrasada }: { status: string; atrasada?: boolean }) {
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full border text-[10px] font-semibold whitespace-nowrap ${atrasada ? 'bg-red-50 text-red-700 border-red-200' : STATUS_ACAO_COR[status] ?? STATUS_ACAO_COR['Pendente']}`}>
      {atrasada ? `Atrasada · ${status}` : status}
    </span>
  );
}

export interface DetalheProps {
  ind: Indicador;
  resultados: Resultado[];   // só deste indicador
  analises: Analise[];       // só deste indicador
  acoes: Acao[];             // só deste indicador
  ano: number;
  hoje: string;
  onVoltar: () => void;
  onEnviar: (tri: number) => void;
  /** trimestre sugerido quando o indicador ainda não tem números (o que os gestores devem agora) */
  triPadrao?: number;
  onNavigate?: (tab: string) => void;
}

export function DetalheIndicador({ ind, resultados, analises, acoes, ano, hoje, onVoltar, onEnviar, triPadrao, onNavigate }: DetalheProps) {
  const anual = ind.periodicidade === 'anual';
  const resumo = useMemo(() => resumir(ind, resultados, ano), [ind, resultados, ano]);
  const tris = useMemo(() => (anual ? [] : trimestresDoAno(ind, resultados, ano)), [ind, resultados, ano, anual]);
  const janela = anual ? JANELA_TENDENCIA_ANUAL : JANELA_TENDENCIA_MENSAL;

  // dados do gráfico
  const { barras, usarLinha } = useMemo(() => {
    const pts = pontosDoIndicador(ind, resultados, ano);
    const ultimos = pts.slice(-janela);
    const trend = calcularTendencia(ind.sentido, ultimos.map(p => p.valor));
    const reta = (ano_: number, mes: number): number | null => {
      if (!trend.reta) return null;
      const i = ultimos.findIndex(p => p.ano === ano_ && p.mes === mes);
      return i < 0 ? null : trend.reta.a + trend.reta.b * i;
    };
    let lista: Barra[];
    if (anual) {
      lista = pts.slice(-6).map(p => ({
        rotulo: String(p.ano), valor: p.valor, meta: p.meta, reta: reta(p.ano, 0), cor: COR_STATUS[statusMeta(ind, p.valor, p.meta)],
      }));
    } else {
      lista = MESES_CURTOS.map((rotulo, i) => {
        const r = resultados.find(x => x.ano === ano && x.mes === i + 1);
        const valor = r && r.valor !== null ? r.valor : null;
        const meta = ind.meta_variavel ? (r && r.meta_periodo !== null ? r.meta_periodo : null) : ind.meta;
        return { rotulo, valor, meta, reta: reta(ano, i + 1), cor: COR_STATUS[valor === null ? 'sem-dados' : statusMeta(ind, valor, meta)] };
      });
    }
    const temValor = lista.some(b => b.valor !== null);
    const linha = ind.unidade === '%' && ind.meta !== null && ind.meta >= 90;
    return { barras: temValor ? lista : [], usarLinha: linha };
  }, [ind, resultados, ano, anual, janela]);

  const meses12 = useMemo(() => MESES.map((nome, i) => ({ nome, r: resultados.find(x => x.ano === ano && x.mes === i + 1) })), [resultados, ano]);
  const acum = resultados.find(r => r.ano === ano && r.mes === 0);
  const anosAnuais = useMemo(() => resultados.filter(r => r.mes === 0).sort((a, b) => b.ano - a.ano), [resultados]);
  const triFoco = anual ? 4 : [...tris].reverse().find(t => t.valor !== null)?.tri ?? triPadrao ?? 1;
  const metaTxt = ind.meta_texto ?? fmtMeta(ind);

  // situação de cada mês contra a meta dele (meta fixa ou orçado do mês); NC compara por trimestre, então não entra
  const temMetaMes = !anual && ind.meta_reducao_pct === null && (ind.meta !== null || ind.meta_variavel);
  const situacaoMes = (r?: Resultado): StatusMeta | null => {
    if (!r || r.valor === null) return null;
    const meta = ind.meta_variavel ? r.meta_periodo : ind.meta;
    return meta === null ? null : statusMeta(ind, r.valor, meta);
  };
  const mesesNaMeta = (t: number) => {
    const sts = mesesDoTrimestre(t).map(m => situacaoMes(resultados.find(x => x.ano === ano && x.mes === m))).filter((x): x is StatusMeta => x !== null);
    return sts.length === 0 ? null : { ok: sts.filter(x => x === 'ok').length, de: sts.length };
  };

  const acaoPorTri = (t: number) => acoes.filter(a => a.ano === ano && a.trimestre === t);
  const analisePorTri = (t: number) => analises.find(a => a.ano === ano && a.trimestre === t);

  return (
    <div className="space-y-4" data-testid="detalhe-indicador">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <button type="button" onClick={onVoltar} className="flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800 mb-2" data-testid="detalhe-voltar">
            <ArrowLeft className="w-3.5 h-3.5" /> Todos os indicadores
          </button>
          <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{ind.area}{ind.objetivo ? ` · ${ind.objetivo}` : ''}</p>
          <h2 className="text-lg font-bold text-slate-900 break-words" data-testid="detalhe-nome">{ind.nome}</h2>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 text-[11px] text-slate-500">
            <span className="inline-flex items-center gap-1"><Target className="w-3 h-3" /> Meta: {metaTxt}</span>
            <span className="inline-flex items-center gap-1"><CalendarDays className="w-3 h-3" /> {anual ? 'Anual' : 'Mensal'}{ind.data_monitoramento ? ` · ${ind.data_monitoramento}` : ''}</span>
            {ind.responsavel && <span className="inline-flex items-center gap-1"><UserRound className="w-3 h-3" /> {ind.responsavel}</span>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {ind.link_tela && onNavigate && (
            <button type="button" onClick={() => onNavigate(ind.link_tela!)} className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-slate-600 border border-slate-200 rounded-lg hover:bg-slate-50">
              <ExternalLink className="w-3.5 h-3.5" /> Tela de origem
            </button>
          )}
          <button type="button" onClick={() => onEnviar(triFoco)} className="flex items-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg" data-testid="detalhe-enviar">
            <Edit2 className="w-3.5 h-3.5" /> {anual ? 'Lançar resultado' : 'Enviar trimestre'}
          </button>
        </div>
      </div>

      {ind.observacao && (
        <p className="text-[11px] text-slate-500 bg-amber-50 border border-amber-100 rounded-lg px-3 py-2">{ind.observacao}</p>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <Cartao
          titulo={anual ? 'Resultado por ano' : `Resultado mês a mês — ${ano}`}
          subtitulo={barras.length ? undefined : 'Ainda não há números lançados neste período.'}
          className="lg:col-span-2"
        >
          {barras.length > 0 ? (
            <div className="space-y-2">
              <GraficoPrincipal ind={ind} barras={barras} usarLinha={usarLinha} />
              <Legenda temMeta={barras.some(b => b.meta !== null)} temReta={barras.some(b => b.reta !== null)} janela={anual ? `${janela} anos` : `últimos ${janela} meses`} />
            </div>
          ) : (
            <div className="h-40 flex items-center justify-center text-xs text-slate-400">Sem dados para o gráfico</div>
          )}
        </Cartao>

        <Cartao titulo="Situação e tendência">
          <div className="space-y-3">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">{resumo.rotulo}{resumo.parcial ? ' · parcial' : ''}</p>
              <p className="text-3xl font-bold text-slate-900 tabular-nums leading-tight" data-testid="detalhe-valor">{fmtMedia(ind, resumo.valor)}</p>
              <div className="flex flex-wrap items-center gap-2 mt-1.5">
                <PilulaStatus status={resumo.status} />
                <VariacaoTri sentido={ind.sentido} pct={resumo.variacaoPct} contra={anual ? 'ano anterior' : 'tri anterior'} />
              </div>
            </div>
            <div className="border-t border-slate-100 pt-3 space-y-2">
              <PilulaTendencia direcao={resumo.tendencia.direcao} />
              <p className="text-xs text-slate-600 leading-snug">{textoTendencia(ind, resumo.tendencia)}</p>
            </div>
            {(() => {
              const a = analisePorTri(triFoco);
              return a?.tendencia ? (
                <div className="border-t border-slate-100 pt-3">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Avaliação do gestor · {rotuloTriCurto(ano, triFoco)}</p>
                  <p className="text-xs text-slate-700 mt-0.5 whitespace-pre-wrap break-words">{a.tendencia}</p>
                </div>
              ) : null;
            })()}
          </div>
        </Cartao>
      </div>

      {/* trimestres */}
      {!anual && (
        <Cartao titulo={`Trimestres de ${ano}`} subtitulo="Resultado do trimestre = média dos meses com número">
          <div className="overflow-x-auto -mx-1 px-1">
            <table className="w-full text-xs min-w-[520px]" data-testid="tabela-trimestres">
              <thead>
                <tr className="text-left text-[10px] uppercase tracking-wide text-slate-400">
                  <th className="py-1.5 pr-3 font-semibold w-36" />
                  {[1, 2, 3, 4].map(t => <th key={t} className="py-1.5 px-2 font-semibold">{t}º tri</th>)}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr>
                  <td className="py-2 pr-3 text-slate-500">Resultado</td>
                  {tris.map(t => <td key={t.tri} className="py-2 px-2 font-semibold text-slate-800 tabular-nums">{t.valor === null ? '—' : fmtMedia(ind, t.valor)}</td>)}
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-slate-500">Meta</td>
                  {tris.map(t => <td key={t.tri} className="py-2 px-2 text-slate-600 tabular-nums">{ind.meta_reducao_pct !== null ? (t.anterior !== null ? fmtMedia(ind, t.anterior * (1 - ind.meta_reducao_pct / 100)) : '—') : t.meta === null ? '—' : fmtMedia(ind, t.meta)}</td>)}
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-slate-500">Situação</td>
                  {tris.map(t => <td key={t.tri} className="py-2 px-2">{t.valor === null ? <span className="text-slate-300">—</span> : <PilulaStatus status={t.status} />}</td>)}
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-slate-500">Variação vs tri anterior</td>
                  {tris.map(t => (
                    <td key={t.tri} className="py-2 px-2">
                      {t.valor !== null && t.anterior !== null && t.anterior !== 0
                        ? <VariacaoTri sentido={ind.sentido} pct={((t.valor - t.anterior) / Math.abs(t.anterior)) * 100} />
                        : <span className="text-slate-300">—</span>}
                    </td>
                  ))}
                </tr>
                {temMetaMes && (
                  <tr>
                    <td className="py-2 pr-3 text-slate-500">Meses dentro da meta</td>
                    {[1, 2, 3, 4].map(t => {
                      const m = mesesNaMeta(t);
                      return (
                        <td key={t} className="py-2 px-2 tabular-nums text-slate-600" data-testid={`meses-na-meta-${t}`}>
                          {m === null ? <span className="text-slate-300">—</span> : <span className={m.ok === m.de ? 'text-emerald-700 font-semibold' : m.ok === 0 ? 'text-red-600 font-semibold' : 'text-amber-700 font-semibold'}>{m.ok} de {m.de}</span>}
                        </td>
                      );
                    })}
                  </tr>
                )}
                <tr>
                  <td className="py-2 pr-3 text-slate-500">Meses com número</td>
                  {tris.map(t => <td key={t.tri} className="py-2 px-2 text-slate-600 tabular-nums">{t.n} de 3</td>)}
                </tr>
                <tr>
                  <td className="py-2 pr-3 text-slate-500">Envio</td>
                  {tris.map(t => {
                    const e = statusEnvio(ind, resultados, analisePorTri(t.tri), ano, t.tri, hoje);
                    return (
                      <td key={t.tri} className="py-2 px-2">
                        <button type="button" onClick={() => onEnviar(t.tri)} title={e.faltam.length ? `Falta: ${e.faltam.join(', ')}` : `Prazo: ${fmtData(e.prazo)}`} data-testid={`det-envio-${t.tri}`}>
                          <PilulaEnvio status={e.status} />
                        </button>
                      </td>
                    );
                  })}
                </tr>
              </tbody>
            </table>
          </div>
        </Cartao>
      )}

      {/* números lançados */}
      <Cartao titulo={anual ? 'Resultados lançados' : `Números lançados — ${ano}`}>
        <div className="overflow-x-auto -mx-1 px-1">
          <table className="w-full text-xs min-w-[480px]" data-testid="tabela-numeros">
            <thead>
              <tr className="text-left text-[10px] uppercase tracking-wide text-slate-400">
                <th className="py-1.5 pr-3 font-semibold">{anual ? 'Ano' : 'Mês'}</th>
                <th className="py-1.5 px-2 font-semibold">{ind.valor_rotulo ?? 'Resultado'}</th>
                {ind.meta_variavel && <th className="py-1.5 px-2 font-semibold">Meta do mês</th>}
                {temMetaMes && <th className="py-1.5 px-2 font-semibold">Situação</th>}
                {ind.campos.map(c => <th key={c.chave} className="py-1.5 px-2 font-semibold">{c.rotulo}</th>)}
                <th className="py-1.5 px-2 font-semibold">Obs.</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {(anual ? anosAnuais.map(r => ({ nome: String(r.ano), r })) : meses12).map(({ nome, r }) => (
                <tr key={nome} className={r ? '' : 'text-slate-300'}>
                  <td className="py-1.5 pr-3 text-slate-600">{nome}</td>
                  <td className="py-1.5 px-2 font-semibold text-slate-800 tabular-nums">{r && r.valor !== null ? fmtValor(ind, r.valor) : '—'}</td>
                  {ind.meta_variavel && <td className="py-1.5 px-2 tabular-nums text-slate-600">{r && r.meta_periodo !== null ? fmtValor(ind, r.meta_periodo) : '—'}</td>}
                  {temMetaMes && (
                    <td className="py-1.5 px-2" data-testid="situacao-mes">
                      {(() => { const st = situacaoMes(r); return st ? <PilulaStatus status={st} /> : <span className="text-slate-300">—</span>; })()}
                    </td>
                  )}
                  {ind.campos.map(c => (
                    <td key={c.chave} className="py-1.5 px-2 tabular-nums text-slate-600">
                      {r && r.detalhe?.[c.chave] !== null && r.detalhe?.[c.chave] !== undefined ? fmtNum(r.detalhe[c.chave], Number.isInteger(r.detalhe[c.chave]) ? 0 : 2) : '—'}
                    </td>
                  ))}
                  <td className="py-1.5 px-2 text-slate-500 max-w-[220px] truncate" title={r?.observacao ?? ''}>{r?.observacao ?? ''}</td>
                </tr>
              ))}
              {!anual && acum && (
                <tr className="bg-slate-50">
                  <td className="py-1.5 pr-3 text-slate-600 font-semibold">Acumulado {ano}</td>
                  <td className="py-1.5 px-2 font-semibold text-slate-800 tabular-nums">{acum.valor !== null ? fmtValor(ind, acum.valor) : '—'}</td>
                  {ind.meta_variavel && <td />}
                  {temMetaMes && <td />}
                  {ind.campos.map(c => <td key={c.chave} className="py-1.5 px-2 tabular-nums text-slate-600">{acum.detalhe?.[c.chave] != null ? fmtNum(acum.detalhe[c.chave], 0) : '—'}</td>)}
                  <td className="py-1.5 px-2 text-slate-500 max-w-[220px] truncate" title={acum.observacao ?? ''}>{acum.observacao ?? ''}</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </Cartao>

      {/* análise e ações por trimestre */}
      {!anual && (
        <Cartao titulo={`Análise e ações — ${ano}`} subtitulo="O que o gestor enviou em cada trimestre">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {[1, 2, 3, 4].map(t => {
              const a = analisePorTri(t);
              const lista = acaoPorTri(t);
              const e = statusEnvio(ind, resultados, a, ano, t, hoje);
              const vazio = !temTexto(a) && lista.length === 0 && !a?.sem_medicao;
              return (
                <div key={t} className="border border-slate-200 rounded-xl p-3 space-y-2.5" data-testid={`analise-${t}`}>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-800">{rotuloTri(ano, t)}</p>
                    <div className="flex items-center gap-2">
                      <PilulaEnvio status={e.status} />
                      <button type="button" onClick={() => onEnviar(t)} className="p-1 rounded text-slate-400 hover:text-indigo-600 hover:bg-indigo-50" aria-label={`Editar ${rotuloTri(ano, t)}`}>
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                  {vazio && <p className="text-[11px] text-slate-400">Nada enviado para este trimestre{e.status === 'atrasado' || e.status === 'pendente' ? ` (prazo ${fmtData(prazoEnvio(ano, t))})` : ''}.</p>}
                  {a?.sem_medicao && <p className="text-[11px] text-slate-500 bg-slate-50 rounded px-2 py-1">Sem medição neste trimestre.</p>}
                  <Texto rotulo="Análise" valor={a?.analise} />
                  <Texto rotulo="Causas" valor={a?.causas} />
                  <Texto rotulo="Avaliação de tendência" valor={a?.tendencia} />
                  {lista.length > 0 && (
                    <div className="space-y-1.5">
                      <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Ações</p>
                      {lista.map(x => (
                        <div key={x.id} className="text-xs text-slate-700 bg-slate-50 rounded-lg px-2.5 py-2 space-y-1">
                          <p className="break-words">{x.acao}</p>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] text-slate-500">
                            <PilulaAcao status={x.status} atrasada={acaoAtrasada(x, hoje)} />
                            {x.responsavel && <span>{x.responsavel}</span>}
                            {x.prazo && <span className="inline-flex items-center gap-1"><CalendarClock className="w-3 h-3" />{fmtData(x.prazo)}</span>}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                  {a?.enviado_por && <p className="text-[10px] text-slate-400">Enviado por {a.enviado_por}</p>}
                </div>
              );
            })}
          </div>
        </Cartao>
      )}

      {/* ficha */}
      <details className="group bg-white border border-slate-200 rounded-xl shadow-sm" data-testid="ficha">
        <summary className="flex items-center justify-between gap-3 px-4 py-3 cursor-pointer list-none">
          <span className="text-sm font-bold text-slate-800">Ficha do indicador</span>
          <ChevronDown className="w-4 h-4 text-slate-400 transition-transform group-open:rotate-180" />
        </summary>
        <div className="px-4 pb-4 space-y-3 border-t border-slate-100 pt-3">
          <Texto rotulo="Sobre o indicador" valor={ind.sobre} />
          <Texto rotulo="Metodologia" valor={ind.metodologia} />
          <Texto rotulo="Meta" valor={ind.meta_texto} />
          <Texto rotulo="Data de monitoramento" valor={ind.data_monitoramento} />
          <Texto rotulo="Responsável pelo monitoramento" valor={ind.responsavel} />
          <Texto rotulo="Principais ações para evolução" valor={ind.principais_acoes} />
        </div>
      </details>
    </div>
  );
}
