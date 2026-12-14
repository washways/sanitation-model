
import React, { useEffect, useRef, useState } from 'react';
import { fetchAllLDCData } from '../services/worldBank';
import { estimateInputs } from '../utils/estimators';
import { runSimulation } from '../utils/monteCarlo';
import { runBenefitCostScenarios, SCENARIO_KEYS } from '../utils/benefitCost';
import { BenefitCostComparison } from './BenefitCostComparison';
import { ComparisonTotals } from './ComparisonTotals';
import { BenefitChips, DEFAULT_SEPARATE, SeparateFlags } from './WiderToggles';
import { SUPPORTED_COUNTRIES, COLOR_PALETTE, DEFAULT_WIDER } from '../constants';
import { Benchmark, ComparisonBenchmarkResult, CostBreakdown, CountryComparisonResult, ModelInputs, SimulationStats, WiderInputs } from '../types';
import { calculateModelOutputs, formatCurrency, formatNumber } from '../utils/calculations';
import { WIDER_ITEMS } from '../utils/wider';
import { costInfo } from '../utils/costInfo';
import { useMediaQuery } from '../utils/useMediaQuery';
import { CostInfoBlock, InfoDrawer } from './InfoDrawer';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ErrorBar } from 'recharts';

type Base = { code: string; name: string; inputs: ModelInputs };
type Flags = { wider: WiderInputs; separate: SeparateFlags };

/** Central estimate in the shape of Monte Carlo stats (no range yet), so the chart can draw before the simulation. */
const centralStats = (inputs: ModelInputs): SimulationStats => {
  const o = calculateModelOutputs(inputs);
  return { mean: o.totalCostUSD, meanBreakdown: o.costsUSD, median: o.totalCostUSD, p5: o.totalCostUSD, p95: o.totalCostUSD, stdDev: 0, iterations: 0, distribution: [] };
};

/** Applies the benefit switches to a country's own inputs (its country-specific parameters are kept). */
const withFlags = (inputs: ModelInputs, { wider, separate }: Flags): ModelInputs => ({
  ...inputs,
  wider: { ...inputs.wider, ...Object.fromEntries(WIDER_ITEMS.map((m) => [m.includeKey, wider[m.includeKey]])) },
  nutrition: { ...inputs.nutrition, includeInTotal: separate.growth },
  other: { ...inputs.other, includeTourismInTotal: separate.tourism },
  carbon: { ...inputs.carbon, includeInTotal: separate.carbon },
});

/** Stacked segments, in order. Optional ones are drawn only when switched on. */
const SERIES: { key: keyof CostBreakdown; name: string; optional?: keyof SeparateFlags | 'wider' }[] = [
  { key: 'healthCare', name: 'Health care' },
  { key: 'productivity', name: 'Days lost to illness' },
  { key: 'accessTime', name: 'Access time' },
  { key: 'choleraAndFunerals', name: 'Cholera & funerals' },
  { key: 'nutrition', name: 'Child growth', optional: 'growth' },
  { key: 'childDeaths', name: 'Child deaths (other causes)' },
  { key: 'mortality', name: 'Diarrhoea deaths' },
  { key: 'wider', name: 'Wider benefits (selected)', optional: 'wider' },
  { key: 'tourism', name: 'Tourism', optional: 'tourism' },
  { key: 'carbon', name: 'Carbon', optional: 'carbon' },
];

type Row = { name: string; code: string; totalMean: number; p5: number; p95: number; error: number[] } & Record<keyof CostBreakdown, number>;
type Series = (typeof SERIES)[number];

/**
 * Phone chart: one HTML row per country (name and total on one line, a full-width stacked bar below, the P5–P95
 * range as a line). An SVG chart squeezed to 360 px left no room for the bars beside the country names.
 */
const PhoneRows: React.FC<{
  rows: Row[];
  series: Series[];
  domain: [number, number];
  ticks: number[];
  tickLabel: (v: number) => string;
  fmt: (v: number) => string;
  onSelect: (code: string) => void;
}> = ({ rows, series, domain, ticks, tickLabel, fmt, onSelect }) => {
  const span = domain[1] - domain[0] || 1;
  const pct = (v: number) => `${((v - domain[0]) / span) * 100}%`;
  const width = (v: number) => `${(Math.abs(v) / span) * 100}%`;
  return (
    <div>
      {/* Scale */}
      <div className="relative h-4 text-[10px] text-slate-400 font-medium mb-1">
        {ticks.map((t, i) => (
          <span key={t} className="absolute top-0 whitespace-nowrap" style={{
            left: pct(t),
            transform: i === 0 && t === domain[0] ? 'none' : t >= domain[1] ? 'translateX(-100%)' : 'translateX(-50%)',
          }}>{tickLabel(t)}</span>
        ))}
      </div>
      <ol>
        {rows.map((r, i) => {
          let posAt = 0;
          let negAt = 0;
          return (
            <li key={r.code}>
              <button type="button" onClick={() => onSelect(r.code)} className="w-full text-left py-1.5 border-b border-slate-100 active:bg-slate-50">
                <span className="flex items-baseline justify-between gap-2 text-xs">
                  <span className="font-semibold text-slate-700 truncate">{i + 1}. {r.name}</span>
                  <span className="font-mono text-slate-800 shrink-0">{fmt(r.totalMean)}
                    <span className="text-slate-400 text-[10px]"> ({fmt(r.p5)}–{fmt(r.p95)})</span></span>
                </span>
                <span className="relative block h-3 mt-1" aria-hidden="true">
                  {ticks.map((t) => <span key={t} className="absolute -top-0.5 -bottom-0.5 w-px bg-slate-100" style={{ left: pct(t) }} />)}
                  {series.map((s) => {
                    const v = r[s.key];
                    if (!v) return null;
                    const start = v > 0 ? posAt : negAt + v;
                    if (v > 0) posAt += v; else negAt += v;
                    return <span key={s.key} className="absolute top-0 h-3" style={{ left: pct(start), width: width(v), backgroundColor: COLOR_PALETTE[s.key] }} />;
                  })}
                  {domain[0] < 0 && <span className="absolute -top-1 -bottom-1 w-px bg-slate-500" style={{ left: pct(0) }} />}
                  <span className="absolute top-1/2 h-px bg-slate-900" style={{ left: pct(r.p5), width: width(r.p95 - r.p5) }} />
                  <span className="absolute top-0.5 bottom-0.5 w-px bg-slate-900" style={{ left: pct(r.p5) }} />
                  <span className="absolute top-0.5 bottom-0.5 w-px bg-slate-900" style={{ left: pct(r.p95) }} />
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
};

export const ComparisonView: React.FC<{ onOpenEvidence?: (anchor: string) => void }> = ({ onOpenEvidence }) => {
  const [selected, setSelected] = useState<string | null>(null); // country code whose details are open
  const [bases, setBases] = useState<Base[]>([]);
  const [results, setResults] = useState<CountryComparisonResult[]>([]);
  const [progress, setProgress] = useState(0);
  const [hasRun, setHasRun] = useState(false);
  const [sortBy, setSortBy] = useState<'total' | 'gdp'>('gdp');
  const [benchmark, setBenchmark] = useState<Benchmark>('basic');
  const [flags, setFlags] = useState<Flags>({ wider: DEFAULT_WIDER, separate: DEFAULT_SEPARATE });
  const runId = useRef(0);
  const wide = useMediaQuery('(min-width: 640px)');

  /**
   * Benefit-cost and the yearly loss for every country at both benchmarks. With `mc` false the loss is the central
   * estimate (fast, so the chart shows at once); with `mc` true a Monte Carlo adds the 90% ranges. Later calls cancel
   * earlier ones.
   */
  const compute = async (list: Base[], f: Flags, onProgress: (p: number) => void, mc: boolean) => {
    const id = ++runId.current;
    const out: CountryComparisonResult[] = [];
    for (let i = 0; i < list.length; i++) {
      const { code, name, inputs: raw } = list[i];
      const inputs = withFlags(raw, f);
      const totalNationalGDP = inputs.health.population * inputs.macro.gdpPerCapita;
      const run = (b: Benchmark): ComparisonBenchmarkResult => {
        const at: ModelInputs = { ...inputs, macro: { ...inputs.macro, benchmark: b } };
        const stats = mc ? runSimulation(at, 1000) : centralStats(at);
        const sc = runBenefitCostScenarios(at);
        return {
          stats,
          percentGDP_Mean: totalNationalGDP > 0 ? (stats.mean / totalNationalGDP) * 100 : 0,
          byScenario: Object.fromEntries(SCENARIO_KEYS.map((k) => [k, { bcr: sc[k].ratio, pvBenefitUSD: sc[k].pvBenefitUSD, pvCostUSD: sc[k].pvCostUSD }])) as ComparisonBenchmarkResult['byScenario'],
        };
      };
      out.push({ code, name, inputs, byBenchmark: { basic: run('basic'), safelyManaged: run('safelyManaged') } });
      onProgress(Math.round(((i + 1) / list.length) * 100));
      if (i % (mc ? 3 : 15) === 0) {
        await new Promise((r) => setTimeout(r, 0));
        if (id !== runId.current) return null; // superseded by a newer switch
      }
    }
    return id === runId.current ? out : null;
  };

  // Central estimates first (chart appears at once), then the Monte Carlo ranges in the background.
  const [ranging, setRanging] = useState(false);
  const runBoth = async (list: Base[], f: Flags) => {
    const central = await compute(list, f, () => {}, false);
    if (!central) return false;
    setResults(central);
    setHasRun(true);
    setRanging(true);
    const withRanges = await compute(list, f, () => {}, true);
    if (withRanges) {
      setResults(withRanges);
      setRanging(false);
    }
    return true;
  };

  // Runs as soon as the tab is opened: no button.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      setProgress(0);
      try {
        const allWBData = await fetchAllLDCData((p) => setProgress(Math.round(p * 0.9)));
        if (cancelled) return;
        const list: Base[] = SUPPORTED_COUNTRIES.map((c) => ({
          code: c.code,
          name: c.name,
          inputs: estimateInputs(allWBData[c.code], c.code, c.currency).inputs,
        }));
        setBases(list);
        await runBoth(list, flags);
      } catch (error) {
        console.error('Comparison failed', error);
      }
    })();
    return () => { cancelled = true; runId.current++; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Re-run when a benefit is switched on or off (results stay on screen meanwhile).
  const [updating, setUpdating] = useState(false);
  const firstFlags = useRef(true);
  useEffect(() => {
    if (firstFlags.current) { firstFlags.current = false; return; }
    if (!bases.length) return;
    setUpdating(true);
    const t = setTimeout(async () => {
      const central = await compute(bases, flags, () => {}, false);
      if (!central) return;
      setResults(central);
      setUpdating(false);
      setRanging(true);
      const withRanges = await compute(bases, flags, () => {}, true);
      if (withRanges) {
        setResults(withRanges);
        setRanging(false);
      }
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [flags]);

  const [chipsOpen, setChipsOpen] = useState(false); // phones: the chips fold away so the chart comes first
  const selectedCount = WIDER_ITEMS.filter((m) => flags.wider[m.includeKey]).length
    + (flags.separate.tourism ? 1 : 0) + (flags.separate.carbon ? 1 : 0) + (flags.separate.growth ? 0 : 1);

  const visibleSeries = SERIES.filter((s) => !s.optional
    || (s.optional === 'wider' ? WIDER_ITEMS.some((m) => flags.wider[m.includeKey]) : flags.separate[s.optional]));

  const sortedResults = results.map((r) => ({ ...r, ...r.byBenchmark[benchmark] })).sort((a, b) => {
      if (sortBy === 'gdp') return b.percentGDP_Mean - a.percentGDP_Mean;
      return b.stats.mean - a.stats.mean;
  });

  const chartData = sortedResults.map(r => {
      const gdp = (r.inputs.health.population * r.inputs.macro.gdpPerCapita) || 1;
      const scale = sortBy === 'gdp' ? (100 / gdp) : 1;

      // The error bar hangs off the end of the positive segments; its offsets are measured from there so the
      // whisker spans P5 to P95 of the total even when carbon (negative at basic) is drawn to the left.
      const anchor = visibleSeries.filter((s) => s.key !== 'carbon').reduce((sum, s) => sum + r.stats.meanBreakdown[s.key], 0);
      const errorNegative = (anchor - r.stats.p5) * scale;
      const errorPositive = (r.stats.p95 - anchor) * scale;

      return {
          name: r.name,
          code: r.code,
          totalMean: r.stats.mean * scale,
          p5: r.stats.p5 * scale,
          p95: r.stats.p95 * scale,
          ...Object.fromEntries(SERIES.map((s) => [s.key, r.stats.meanBreakdown[s.key] * scale])),
          error: [errorNegative, errorPositive]
      } as Row;
  });

  // Axis range covers the stacked bars and the P5-P95 whiskers (Recharts leaves the whiskers out).
  const neg = (d: (typeof chartData)[number]) => visibleSeries.reduce((s, x) => s + Math.min(0, d[x.key]), 0);
  const pos = (d: (typeof chartData)[number]) => visibleSeries.reduce((s, x) => s + Math.max(0, d[x.key]), 0);
  const anchorOf = (d: (typeof chartData)[number]) => visibleSeries.filter((s) => s.key !== 'carbon').reduce((s, x) => s + d[x.key], 0);
  const lo = Math.min(0, ...chartData.map((d) => Math.min(neg(d), anchorOf(d) - d.error[0])));
  const hi = Math.max(0, ...chartData.map((d) => Math.max(pos(d), anchorOf(d) + d.error[1])));
  // Round outwards to a tidy step (1, 2 or 5 × a power of ten) so the ticks land on round numbers.
  const rawStep = (hi - lo) / (wide ? 6 : 3) || 1;
  const mag = 10 ** Math.floor(Math.log10(rawStep));
  const step = [1, 2, 5, 10].map((m) => m * mag).find((s) => s >= rawStep) ?? 10 * mag;
  // Below zero, extend only as far as the data needs (a whole step can waste a third of a phone screen).
  const xDomain: [number, number] = [lo < 0 ? lo - (hi - lo) * 0.02 : 0, Math.ceil(hi / step) * step];
  const firstTick = Math.ceil(xDomain[0] / step) * step;
  const xTicks = Array.from({ length: Math.round((xDomain[1] - firstTick) / step) + 1 }, (_, i) => firstTick + i * step);

  const rowHeight = wide ? 40 : 26;
  const chartHeight = Math.max(wide ? 500 : 300, chartData.length * rowHeight + 40);
  // % of GDP: two significant figures below 1%, so small parts don't all read "0%".
  const fmt = (v: number) => (sortBy === 'gdp'
      ? `${Math.abs(v) < 1 ? Number(v.toPrecision(2)) : formatNumber(v)}%`
      : formatCurrency(v));
  const tickLabel = (val: number) => sortBy === 'gdp'
      ? `${Number(val.toPrecision(2))}%`
      : `$${Number((val / 1e9).toPrecision(2))}B`;
  // The error bar sits on the last positive segment drawn.
  const lastKey = visibleSeries.filter((s) => s.key !== 'carbon').slice(-1)[0].key;

  // Details for a clicked country: each segment with its method and sources; wider items listed one by one.
  const sel = selected ? sortedResults.find((r) => r.code === selected) : undefined;
  const selRow = sel ? chartData.find((d) => d.code === sel.code) : undefined;
  const selWider = sel
      ? calculateModelOutputs({ ...sel.inputs, macro: { ...sel.inputs.macro, benchmark } }).wider.filter((w) => w.included)
      : [];
  const openEvidence = onOpenEvidence ? (a: string) => { setSelected(null); onOpenEvidence(a); } : undefined;

  return (
    <div className="w-full h-full bg-white rounded-xl border border-line flex flex-col overflow-hidden font-sans">
      {/* Header */}
      <div className="p-4 sm:p-6 border-b border-line flex flex-col md:flex-row justify-between items-start md:items-center gap-4 bg-slate-50 shrink-0">
        <div>
            <h2 className="text-xl font-bold text-brand-dark">Global LDC Comparison</h2>
            <p className="text-sm text-slate-500">Losses and benefit-cost across {SUPPORTED_COUNTRIES.length} countries{ranging ? ' · calculating 90% ranges…' : ''}.</p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-4 w-full md:w-auto">
             {!hasRun && (
                 <div className="w-full md:w-64">
                    <div className="flex justify-between text-xs font-bold text-slate-500 mb-1">
                        <span>Loading {SUPPORTED_COUNTRIES.length} countries…</span>
                        <span>{progress}%</span>
                    </div>
                    <div className="w-full bg-slate-200 rounded-full h-2.5">
                        <div className="bg-brand-primary h-2.5 rounded-full transition-all duration-300" style={{ width: `${progress}%` }}></div>
                    </div>
                 </div>
             )}

             {hasRun && (
                 <div className="flex bg-white rounded-lg border border-slate-300 overflow-hidden" title="Service level the losses are measured against">
                     <button
                        onClick={() => setBenchmark('basic')}
                        className={`px-4 py-2 text-sm font-bold ${benchmark === 'basic' ? 'bg-brand-primary text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                     >
                        Basic
                     </button>
                     <button
                        onClick={() => setBenchmark('safelyManaged')}
                        className={`px-4 py-2 text-sm font-bold ${benchmark === 'safelyManaged' ? 'bg-brand-primary text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                     >
                        Safely managed
                     </button>
                 </div>
             )}

             {hasRun && (
                 <div className="flex bg-white rounded-lg border border-slate-300 overflow-hidden">
                     <button
                        onClick={() => setSortBy('gdp')}
                        className={`px-4 py-2 text-sm font-bold ${sortBy === 'gdp' ? 'bg-brand-primary text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                     >
                        % of GDP
                     </button>
                     <button 
                        onClick={() => setSortBy('total')}
                        className={`px-4 py-2 text-sm font-bold ${sortBy === 'total' ? 'bg-brand-primary text-white' : 'text-slate-600 hover:bg-slate-50'}`}
                     >
                        Total Cost ($)
                     </button>
                 </div>
             )}
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-y-auto bg-slate-50/50 custom-scrollbar">
        {hasRun && (
            <div className="flex flex-col gap-6 sm:gap-8 p-3 sm:p-6">
                <ComparisonTotals results={results} benchmark={benchmark} ranging={ranging} />
                {/* Benefit switches: apply to every country, chart and benefit-cost ratios */}
                <div className="bg-white px-4 sm:px-6 pb-4 rounded-xl border border-line">
                    {!wide && (
                        <button
                            type="button"
                            onClick={() => setChipsOpen((o) => !o)}
                            aria-expanded={chipsOpen}
                            className="w-full flex items-center justify-between pt-3 text-xs font-bold text-slate-600 uppercase"
                        >
                            <span>Wider benefits{selectedCount > 0 ? ` · ${selectedCount} added` : ' (optional)'}{updating ? ' · updating…' : ''}</span>
                            <span className="text-brand-primary normal-case">{chipsOpen ? 'Hide ▲' : 'Choose ▼'}</span>
                        </button>
                    )}
                    {(wide || chipsOpen) && <BenefitChips
                        wider={flags.wider}
                        onWider={(patch) => setFlags((f) => ({ ...f, wider: { ...f.wider, ...patch } }))}
                        separate={flags.separate}
                        onSeparate={(patch) => setFlags((f) => ({ ...f, separate: { ...f.separate, ...patch } }))}
                        hint={updating
                            ? `Updating ${SUPPORTED_COUNTRIES.length} countries…`
                            : 'Applies to every country, the chart and the benefit-cost ratios. Each country uses its own data for each benefit; methods are in the Evidence tab.'}
                    />}
                </div>

                {/* Chart */}
                <div className="bg-white p-3 sm:p-6 rounded-xl border border-line">
                    <h3 className="font-bold text-slate-700 ml-2">Estimated Impact ({sortBy === 'gdp' ? '% GDP' : 'USD'}) Breakdown</h3>
                    <p className="text-xs text-slate-500 mb-3 ml-2">
                        {benchmark === 'basic'
                            ? 'Losses from people not having at least basic sanitation.'
                            : 'Losses from people not having safely managed sanitation: all of WHO\'s sanitation-related diarrhoea burden.'}
                        {visibleSeries.length > 7 && ' Includes the optional benefits you selected above.'}
                    </p>
                    {/* HTML legend: wraps on narrow screens instead of overlapping the chart */}
                    <ul className="flex flex-wrap gap-x-3 gap-y-1 mb-3 ml-2 text-[11px] text-slate-600" aria-label="Chart legend">
                        {visibleSeries.map((s) => (
                            <li key={s.key} className="flex items-center gap-1">
                                <span className="inline-block w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: COLOR_PALETTE[s.key] }} />
                                {s.name}
                            </li>
                        ))}
                        <li className="flex items-center gap-1"><span className="inline-block w-3 border-t-2 border-slate-900" /> 90% range of the total</li>
                    </ul>
                    <p className="text-[11px] text-slate-400 mb-2 ml-2">{wide ? 'Click a bar' : 'Tap a country'} for its breakdown, how each part is calculated and links to the evidence.</p>
                    {!wide ? (
                      <div className={`transition-opacity ${updating ? 'opacity-50' : ''}`}>
                        <PhoneRows rows={chartData} series={visibleSeries} domain={xDomain} ticks={xTicks} tickLabel={tickLabel} fmt={fmt} onSelect={setSelected} />
                      </div>
                    ) : (
                    <div style={{ height: chartHeight }} className={`w-full transition-opacity ${updating ? 'opacity-50' : ''}`}>
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart
                                layout="vertical"
                                data={chartData}
                                margin={wide ? { top: 5, right: 30, left: 20, bottom: 5 } : { top: 5, right: 12, left: 0, bottom: 5 }}
                                barSize={wide ? 24 : 15}
                                stackOffset="sign"
                            >
                                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                                <XAxis
                                    type="number"
                                    domain={xDomain}
                                    ticks={xTicks}
                                    tickFormatter={tickLabel}
                                    fontSize={wide ? 12 : 10}
                                    stroke="#94a3b8"
                                    orientation="top"
                                    fontWeight={500}
                                />
                                <YAxis
                                    type="category"
                                    dataKey="name"
                                    fontSize={wide ? 12 : 10}
                                    width={wide ? 130 : 92}
                                    stroke="#475569"
                                    fontWeight={600}
                                    interval={0}
                                    tickFormatter={(v: string) => (!wide && v.length > 16 ? `${v.slice(0, 15)}…` : v)}
                                />
                                <Tooltip
                                    cursor={{fill: '#f8fafc'}}
                                    content={({active, payload}) => {
                                        if(active && payload && payload.length) {
                                            const d = payload[0].payload as (typeof chartData)[number];
                                            return (
                                                <div className="bg-slate-800 p-3 shadow-xl rounded z-50 text-white min-w-[200px] max-w-[260px]">
                                                    <p className="font-bold text-white mb-2 border-b border-slate-600 pb-1">{d.name}</p>
                                                    <div className="text-xs space-y-1 mb-2">
                                                        {visibleSeries.map((s) => (
                                                            <div key={s.key} className="flex justify-between gap-3"><span>{s.name}:</span> <span className="font-mono text-slate-300">{fmt(d[s.key])}</span></div>
                                                        ))}
                                                    </div>
                                                    <div className="border-t border-slate-600 pt-1 mt-1">
                                                        <p className="text-brand-primary font-bold text-sm flex justify-between">
                                                            <span>Total mean:</span>
                                                            <span>{fmt(d.totalMean)}</span>
                                                        </p>
                                                        <p className="text-[11px] text-slate-400 mt-1">Click for methods and evidence links.</p>
                                                    </div>
                                                </div>
                                            );
                                        }
                                        return null;
                                    }}
                                />
                                {visibleSeries.map((s) => (
                                    <Bar key={s.key} dataKey={s.key} name={s.name} stackId="a" fill={COLOR_PALETTE[s.key]} isAnimationActive={false}
                                        cursor="pointer" onClick={(d: unknown) => {
                                            const code = (d as { payload?: Row }).payload?.code ?? (d as Row).code;
                                            if (code) setSelected(code);
                                        }}>
                                        {s.key === lastKey && <ErrorBar dataKey="error" width={4} strokeWidth={2} stroke="black" />}
                                    </Bar>
                                ))}
                            </BarChart>
                        </ResponsiveContainer>
                    </div>
                    )}
                </div>

                {sel && selRow && (
                    <InfoDrawer
                        title={sel.name}
                        subtitle={`${fmt(selRow.totalMean)} a year (90% range ${fmt(selRow.p5)} to ${fmt(selRow.p95)}), ${benchmark === 'basic' ? 'basic' : 'safely managed'} benchmark`}
                        onClose={() => setSelected(null)}
                    >
                        <p className="text-xs text-slate-500">Mean of the Monte Carlo runs for each part. Open a line for how it is calculated and the evidence behind it.</p>
                        {visibleSeries.filter((s) => s.key !== 'wider').map((s) => (
                            <CostInfoBlock key={s.key} info={costInfo(s.key as Exclude<keyof CostBreakdown, 'wider'>)} value={fmt(selRow[s.key])}
                                collapsible defaultOpen={false} onOpenEvidence={openEvidence} />
                        ))}
                        {selWider.length > 0 && (
                            <div>
                                <p className="text-xs font-bold text-slate-500 uppercase mb-2">Wider benefits added · {fmt(selRow.wider)}</p>
                                {selWider.map((w) => (
                                    <CostInfoBlock key={w.key} info={costInfo(w.key)}
                                        value={w.replacedBy ? 'replaced' : fmt(sortBy === 'gdp' ? (w.valueUSD / ((sel.inputs.health.population * sel.inputs.macro.gdpPerCapita) || 1)) * 100 : w.valueUSD)}
                                        collapsible defaultOpen={false} onOpenEvidence={openEvidence} />
                                ))}
                                <p className="text-[11px] text-slate-400">Wider benefit values are the central estimate for this country (not a Monte Carlo mean).</p>
                            </div>
                        )}
                    </InfoDrawer>
                )}

                <BenefitCostComparison results={results} benchmark={benchmark} />

                {/* Methodology Footer for Comparison Tab */}
                <div className="bg-slate-900 text-slate-300 p-5 sm:p-8 rounded-xl">
                    <h3 className="text-white font-bold text-lg mb-6 flex items-center gap-2">
                        <svg className="w-6 h-6 text-brand-primary" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
                        Methodology & Interpretation
                    </h3>
                    <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 text-sm leading-relaxed mb-6">
                        <div>
                            <p className="mb-4">
                                <strong className="text-white uppercase tracking-wider text-xs block mb-1">Batch Simulation</strong>
                                For each country, the model uses the latest <strong className="text-white">World Bank</strong> data, WHO's 2026 country estimates of the diarrhoea burden from unsafe sanitation (2023 data), JMP coverage, WHO cholera reports and WHO-CHOICE unit costs. Where a country has no WHO estimate (Tuvalu), global figures are used. At the basic benchmark only the part of WHO's burden that basic sanitation would remove is counted.
                            </p>
                            <p>
                                <strong className="text-white uppercase tracking-wider text-xs block mb-1">Uncertainty Analysis</strong>
                                A Monte Carlo simulation per country draws each uncertain input from its range (WHO and WHO-CHOICE 95% intervals and published confidence intervals for effect sizes, which are drawn correlated) to give the error bars. The reference evidence scenario is used. By default tourism, carbon and the wider benefits are not included, as in the single-country headline total; switch them on above. Totals are in each country's analysis-year US$; results/LDC_RESULTS.md in the repository gives the same results in constant dollars.
                            </p>
                        </div>
                        <div>
                            <p className="mb-4">
                                <strong className="text-white uppercase tracking-wider text-xs block mb-1">Reading the Chart</strong>
                                The stacked bars represent the breakdown of the <strong>Mean</strong> cost by category. The black error lines extend from the <strong>5th percentile (P5)</strong> to the <strong>95th percentile (P95)</strong> of the <em>Total Cost</em> distribution.
                            </p>
                            <p>
                                <strong className="text-white uppercase tracking-wider text-xs block mb-1">Ranking Insight</strong>
                                Countries are ranked by their mean impact. High % GDP impact typically indicates low income combined with high prevalence of poor sanitation and related disease.
                            </p>
                        </div>
                    </div>

                    <div className="border-t border-slate-800 pt-6">
                        <h4 className="text-white font-bold mb-4 uppercase tracking-widest text-xs">Primary Data Sources (World Bank Open Data)</h4>
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                            <a href="https://data.worldbank.org/indicator/NY.GDP.PCAP.CD" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-brand-primary transition-colors text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary"></span> GDP per Capita
                            </a>
                            <a href="https://data.worldbank.org/indicator/SP.POP.TOTL" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-brand-primary transition-colors text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary"></span> Population
                            </a>
                            <a href="https://data.worldbank.org/indicator/SH.STA.WASH.P5" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-brand-primary transition-colors text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary"></span> WASH Mortality
                            </a>
                            <a href="https://data.worldbank.org/indicator/SH.STA.ODFC.ZS" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-brand-primary transition-colors text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary"></span> Open Defecation
                            </a>
                            <a href="https://data.worldbank.org/indicator/SH.XPD.CHEX.PC.CD" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-brand-primary transition-colors text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary"></span> Health Exp.
                            </a>
                            <a href="https://data.worldbank.org/indicator/SH.STA.STNT.ZS" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-brand-primary transition-colors text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary"></span> Stunting
                            </a>
                            <a href="https://data.worldbank.org/indicator/ST.INT.RCPT.CD" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-brand-primary transition-colors text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary"></span> Tourism
                            </a>
                            <a href="https://www.who.int/publications/m/item/burden-of-disease-from-unsafe-drinking-water--sanitation-and-hygiene--levels-and-trends-2000-2023" target="_blank" rel="noreferrer" className="flex items-center gap-2 hover:text-brand-primary transition-colors text-slate-400">
                                <span className="w-1.5 h-1.5 rounded-full bg-brand-primary"></span> WHO diarrhoea burden (2026)
                            </a>
                        </div>
                    </div>
                </div>
            </div>
        )}
      </div>
    </div>
  );
};
