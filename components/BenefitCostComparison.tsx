import React, { useMemo, useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import { Benchmark, CountryComparisonResult, ScenarioKey } from '../types';
import { formatCurrency } from '../utils/calculations';
import { SCENARIO_KEYS } from '../utils/benefitCost';
import { SCENARIO_LABELS } from '../utils/programme';
import ldcList from '../data/ldcList.json';
import { SUPPORTED_COUNTRIES } from '../constants';
import { useMediaQuery } from '../utils/useMediaQuery';

const TEAL = '#0B6E80';
const INK_MUTED = '#64748b';
const GRID = '#e2e8f0';
type LdcEntry = { region: string; ldc: boolean };
const ldcMeta = (code: string): LdcEntry | undefined => {
  const iso3 = SUPPORTED_COUNTRIES.find((c) => c.code === code)?.iso3;
  return iso3 ? (ldcList.countries as Record<string, LdcEntry>)[iso3] : undefined;
};

/** Lifecycle benefit-cost ratio of the default programme, one bar per country, plus LDC and regional totals. */
export const BenefitCostComparison: React.FC<{ results: CountryComparisonResult[]; benchmark: Benchmark }> = ({ results, benchmark }) => {
  const [scenario, setScenario] = useState<ScenarioKey>('reference');
  const [showTable, setShowTable] = useState(false);
  const wide = useMediaQuery('(min-width: 640px)');
  const level = benchmark === 'basic' ? 'basic' : 'safely managed';

  const data = useMemo(
    () => results
      .map((r) => {
        const s = r.byBenchmark[benchmark].byScenario;
        return { name: r.name, code: r.code, ratio: s[scenario].bcr, all: s, pvBenefit: s[scenario].pvBenefitUSD, pvCost: s[scenario].pvCostUSD };
      })
      .sort((a, b) => b.ratio - a.ratio),
    [results, scenario, benchmark]
  );
  // Group ratios = total discounted benefits ÷ total discounted costs (not the average of country ratios).
  const groups = useMemo(() => {
    const rows = data.filter((d) => ldcMeta(d.code)?.ldc);
    const make = (name: string, list: typeof rows) => {
      const total = (k: ScenarioKey, f: 'pvBenefitUSD' | 'pvCostUSD') => list.reduce((s, d) => s + d.all[k][f], 0);
      return { name, n: list.length, ratios: Object.fromEntries(SCENARIO_KEYS.map((k) => [k, total(k, 'pvBenefitUSD') / Math.max(1, total(k, 'pvCostUSD'))])) as Record<ScenarioKey, number> };
    };
    return [make('All LDCs', rows), ...ldcList.regions.map((g) => make(g, rows.filter((d) => ldcMeta(d.code)?.region === g)))].filter((g) => g.n > 0);
  }, [data]);
  const above = data.filter((d) => d.ratio >= 1).length;

  return (
    <div className="bg-white p-3 sm:p-6 rounded-xl border border-line">
      <div className="flex flex-col md:flex-row md:items-start md:justify-between gap-3 mb-2">
        <div>
          <h3 className="font-bold text-slate-700">Benefit-cost ratio of {level} sanitation for everyone</h3>
          <p className="text-xs text-slate-500 mt-1 max-w-2xl">
            Discounted benefits ÷ discounted costs over 20 years (building over 5 years, renewals, upkeep{benchmark === 'safelyManaged' ? ', emptying and treatment' : ''}; World Bank unit costs, Hutton &amp; Varughese 2016). Above 1, benefits exceed costs. {above} of {data.length} countries are above 1 in the {SCENARIO_LABELS[scenario].toLowerCase()} scenario.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <div className="flex bg-white rounded-lg border border-slate-300 overflow-hidden" role="group" aria-label="Evidence scenario">
            {SCENARIO_KEYS.map((k) => (
              <button key={k} onClick={() => setScenario(k)} aria-pressed={scenario === k}
                className={`px-2.5 py-1.5 text-xs font-bold ${scenario === k ? 'bg-brand-primary text-white' : 'text-slate-600 hover:bg-slate-50'}`}>
                {SCENARIO_LABELS[k]}
              </button>
            ))}
          </div>
          <button onClick={() => setShowTable((v) => !v)} className="px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-300 text-slate-600 hover:bg-slate-50">
            {showTable ? 'Chart' : 'Table'}
          </button>
        </div>
      </div>

      <div className="overflow-x-auto my-4">
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-slate-500 border-b border-line">
              <th className="py-2 pr-3">Group (UN LDC list {ldcList.version})</th>
              <th className="py-2 pr-3 text-right">Countries</th>
              {SCENARIO_KEYS.map((k) => <th key={k} className="py-2 pr-3 text-right">{SCENARIO_LABELS[k]}</th>)}
            </tr>
          </thead>
          <tbody>
            {groups.map((g) => (
              <tr key={g.name} className={`border-b border-line/60 ${g.name === 'All LDCs' ? 'font-bold text-brand-dark' : 'text-slate-700'}`}>
                <td className="py-1.5 pr-3">{g.name}</td>
                <td className="py-1.5 pr-3 text-right">{g.n}</td>
                {SCENARIO_KEYS.map((k) => <td key={k} className="py-1.5 pr-3 text-right font-mono">{g.ratios[k].toFixed(2)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[11px] text-slate-400 mt-1">Group ratios are total discounted benefits ÷ total discounted costs, not averages of country ratios. Zimbabwe is not an LDC and is left out of the totals.</p>
      </div>

      {showTable ? (
        <div className="overflow-x-auto">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-slate-500 border-b border-line">
                <th className="py-2 pr-3">Country</th>
                {SCENARIO_KEYS.map((k) => <th key={k} className="py-2 pr-3 text-right">{SCENARIO_LABELS[k]}</th>)}
                <th className="py-2 pr-3 text-right">PV costs</th>
                <th className="py-2 text-right">PV benefits ({SCENARIO_LABELS[scenario].toLowerCase()})</th>
              </tr>
            </thead>
            <tbody>
              {data.map((d) => (
                <tr key={d.name} className="border-b border-line/60">
                  <td className="py-1.5 pr-3 font-semibold text-slate-700">{d.name}</td>
                  {SCENARIO_KEYS.map((k) => <td key={k} className="py-1.5 pr-3 text-right font-mono">{d.all[k].bcr.toFixed(2)}</td>)}
                  <td className="py-1.5 pr-3 text-right font-mono">{formatCurrency(d.pvCost)}</td>
                  <td className="py-1.5 text-right font-mono">{formatCurrency(d.pvBenefit)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : !wide ? (
        // Phone: HTML rows, name and ratio on one line and a full-width bar below, so names are never clipped.
        (() => {
          const max = Math.max(2, Math.ceil(Math.max(...data.map((d) => d.ratio))));
          const pct = (v: number) => `${(Math.max(0, Math.min(v, max)) / max) * 100}%`;
          return (
            <div>
              <div className="relative h-4 text-[10px] text-slate-500 font-medium mb-1">
                <span className="absolute left-0">0</span>
                <span className="absolute -translate-x-1/2 font-bold text-slate-700" style={{ left: pct(1) }}>1 = break-even</span>
                <span className="absolute right-0">{max}</span>
              </div>
              <ol>
                {data.map((d, i) => (
                  <li key={d.code} className="py-1.5 border-b border-slate-100">
                    <span className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700 truncate">{i + 1}. {d.name}</span>
                      <span className="font-mono text-slate-800 shrink-0">{d.ratio.toFixed(2)}</span>
                    </span>
                    <span className="relative block h-2.5 mt-1 bg-slate-50" aria-hidden="true">
                      <span className="absolute inset-y-0 left-0 rounded-r" style={{ width: pct(d.ratio), backgroundColor: TEAL }} />
                      <span className="absolute -top-1 -bottom-1 border-l border-dashed border-slate-700" style={{ left: pct(1) }} />
                    </span>
                  </li>
                ))}
              </ol>
            </div>
          );
        })()
      ) : (
        <div style={{ height: Math.max(400, data.length * 24) }} className="w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart layout="vertical" data={data} margin={wide ? { top: 20, right: 30, left: 10, bottom: 5 } : { top: 20, right: 12, left: 0, bottom: 5 }} barSize={wide ? 14 : 12}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke={GRID} />
              <XAxis type="number" orientation="top" fontSize={wide ? 11 : 10} stroke={INK_MUTED} tickFormatter={(v) => `${v}`} />
              <YAxis type="category" dataKey="name" fontSize={wide ? 11 : 10} width={wide ? 150 : 92} stroke="#475569" interval={0}
                tickFormatter={(v: string) => (!wide && v.length > 16 ? `${v.slice(0, 15)}…` : v)} />
              <Tooltip
                cursor={{ fill: '#f1f5f9' }}
                content={({ active, payload }) => {
                  if (!active || !payload?.length) return null;
                  const d = payload[0].payload as (typeof data)[number];
                  return (
                    <div className="bg-slate-800 text-white p-3 rounded text-xs min-w-[220px]">
                      <p className="font-bold mb-1">{d.name}</p>
                      {SCENARIO_KEYS.map((k) => (
                        <div key={k} className="flex justify-between"><span>{SCENARIO_LABELS[k]}</span><span className="font-mono">{d.all[k].bcr.toFixed(2)}</span></div>
                      ))}
                      <div className="flex justify-between mt-1 text-slate-300"><span>PV costs</span><span className="font-mono">{formatCurrency(d.pvCost)}</span></div>
                    </div>
                  );
                }}
              />
              <ReferenceLine x={1} stroke="#334155" strokeDasharray="4 3" label={{ value: 'Break-even', position: 'top', fontSize: 10, fill: '#334155' }} />
              <Bar dataKey="ratio" name="Benefit-cost ratio" fill={TEAL} radius={[0, 4, 4, 0]} isAnimationActive={false} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
};
