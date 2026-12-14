import React, { useMemo } from 'react';
import { Benchmark, CountryComparisonResult } from '../types';
import { calculateModelOutputs, formatCurrency } from '../utils/calculations';
import { SCENARIO_LABELS } from '../utils/programme';

const compact = (n: number) =>
  n >= 1e9 ? `${(n / 1e9).toFixed(1)} billion` : n >= 1e6 ? `${(n / 1e6).toFixed(0)} million` : Math.round(n).toLocaleString('en-US');
const money = (n: number) =>
  Math.abs(n) >= 1e9 ? `US$${(n / 1e9).toFixed(1)}bn` : Math.abs(n) >= 1e6 ? `US$${(n / 1e6).toFixed(0)}m` : formatCurrency(n);

/** Headline totals across every country in the comparison, at the chosen benchmark and benefit switches. */
export const ComparisonTotals: React.FC<{ results: CountryComparisonResult[]; benchmark: Benchmark; ranging: boolean }> = ({ results, benchmark, ranging }) => {
  const t = useMemo(() => {
    let loss = 0, gdp = 0, people = 0, deaths = 0;
    const pv = { conservative: [0, 0], reference: [0, 0], high: [0, 0] } as Record<'conservative' | 'reference' | 'high', [number, number]>;
    let above = 0;
    for (const r of results) {
      const i = r.inputs;
      const b = r.byBenchmark[benchmark];
      const pop = i.health.population;
      loss += b.stats.mean;
      gdp += pop * i.macro.gdpPerCapita;
      const u = i.access.urbanShare;
      const without = benchmark === 'basic'
        ? u * i.investment.withoutBasicUrban + (1 - u) * i.investment.withoutBasicRural
        : u * i.investment.withoutSafelyManagedUrban + (1 - u) * i.investment.withoutSafelyManagedRural;
      people += pop * without;
      const o = calculateModelOutputs({ ...i, macro: { ...i.macro, benchmark } });
      deaths += o.attributableDeaths + Math.max(0, o.childDeathsExtra);
      for (const k of ['conservative', 'reference', 'high'] as const) {
        pv[k][0] += b.byScenario[k].pvBenefitUSD;
        pv[k][1] += b.byScenario[k].pvCostUSD;
      }
      if (b.byScenario.reference.bcr >= 1) above++;
    }
    const ratio = (k: keyof typeof pv) => pv[k][0] / Math.max(1, pv[k][1]);
    return { loss, gdp, people, deaths, above, pvCost: pv.reference[1], pvBenefit: pv.reference[0], ref: ratio('reference'), low: ratio('conservative'), high: ratio('high') };
  }, [results, benchmark]);

  const level = benchmark === 'basic' ? 'at least basic' : 'safely managed';
  const card = 'bg-white rounded-xl border border-line p-4';
  const label = 'text-[11px] font-bold text-slate-500 uppercase';

  return (
    <div>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className={card}>
          <p className={label}>Lost every year</p>
          <p className="text-2xl font-black text-brand-dark leading-tight">{money(t.loss)}</p>
          <p className="text-xs text-slate-500">{(t.loss / t.gdp * 100).toFixed(2)}% of their combined GDP</p>
        </div>
        <div className={card}>
          <p className={label}>People without {level} sanitation</p>
          <p className="text-2xl font-black text-brand-dark leading-tight">{compact(t.people)}</p>
          <p className="text-xs text-slate-500">JMP coverage, latest year</p>
        </div>
        <div className={card}>
          <p className={label}>Deaths a year it would prevent</p>
          <p className="text-2xl font-black text-brand-dark leading-tight">{compact(t.deaths)}</p>
          <p className="text-xs text-slate-500">Diarrhoea, plus other child deaths through community coverage</p>
        </div>
        <div className={card}>
          <p className={label}>Benefit-cost ratio</p>
          <p className="text-2xl font-black text-brand-dark leading-tight">{t.ref.toFixed(2)}</p>
          <p className="text-xs text-slate-500">
            {SCENARIO_LABELS.reference} scenario ({SCENARIO_LABELS.conservative.toLowerCase()} {t.low.toFixed(2)} to {SCENARIO_LABELS.high.toLowerCase()} {t.high.toFixed(2)}). {t.above} of {results.length} countries above 1.
          </p>
        </div>
      </div>
      <p className="text-[11px] text-slate-500 mt-2">
        All {results.length} countries, {level} benchmark, with the benefits selected below. Cost of {level} sanitation for everyone: {money(t.pvCost)} in present value over 20 years, against {money(t.pvBenefit)} of benefits.
        {' '}Losses are {ranging ? 'central estimates (90% ranges still calculating)' : 'Monte Carlo means'}, in each country's analysis-year US$.
      </p>
    </div>
  );
};
