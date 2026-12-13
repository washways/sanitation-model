import React, { useMemo } from 'react';
import { ModelInputs } from '../types';
import { runSensitivity, SensitivityMetric, totalMetric } from '../utils/uncertainty';
import { formatCurrency } from '../utils/calculations';

interface Props {
  inputs: ModelInputs;
  metric?: SensitivityMetric;
  format?: (v: number) => string;
  title?: string;
  description?: React.ReactNode;
  rowsShown?: number;
  bare?: boolean; // no card (when nested in another panel)
}

/**
 * One-way sensitivity ("tornado"): the metric with each uncertain input at the low and high end of its range,
 * largest effect first, plus all-low and all-high bounds. The metric is the headline total unless given.
 */
export const SensitivityPanel: React.FC<Props> = ({
  inputs,
  metric = totalMetric,
  format = formatCurrency,
  title = 'What drives the estimate',
  description = <>The total when one input at a time is set to the low or high end of its plausible range. Ranges are WHO's and WHO-CHOICE's 95% intervals, and the trial evidence for effect sizes, where available; hover a row for the basis.</>,
  rowsShown = 10,
  bare = false,
}) => {
  const result = useMemo(() => runSensitivity(inputs, metric), [inputs, metric]);
  const rows = result.rows.slice(0, rowsShown);
  const min = Math.min(result.conservative, ...rows.map((r) => Math.min(r.lowTotal, r.highTotal)));
  const max = Math.max(result.upper, ...rows.map((r) => Math.max(r.lowTotal, r.highTotal)));
  const span = Math.max(max - min, 1e-9);
  const pos = (v: number) => `${((v - min) / span) * 100}%`;

  return (
    <div className={bare ? '' : 'bg-white p-6 rounded-xl border border-line'}>
      <h3 className={bare ? 'text-sm font-bold text-brand-dark' : 'font-bold text-brand-dark'}>{title}</h3>
      <p className="text-xs text-slate-500 mt-1 mb-4">{description}</p>

      <div className="grid grid-cols-3 gap-3 mb-5 text-center">
        <div className="rounded-lg border border-line p-3">
          <p className="text-[10px] font-bold uppercase text-slate-500">All inputs low</p>
          <p className="font-bold text-brand-dark">{format(result.conservative)}</p>
        </div>
        <div className="rounded-lg border border-line p-3">
          <p className="text-[10px] font-bold uppercase text-slate-500">Central</p>
          <p className="font-bold text-brand-dark">{format(result.baseTotal)}</p>
        </div>
        <div className="rounded-lg border border-line p-3">
          <p className="text-[10px] font-bold uppercase text-slate-500">All inputs high</p>
          <p className="font-bold text-brand-dark">{format(result.upper)}</p>
        </div>
      </div>

      <div className="space-y-2.5">
        {rows.map((r) => {
          const lo = Math.min(r.lowTotal, r.highTotal);
          const hi = Math.max(r.lowTotal, r.highTotal);
          return (
            <div key={r.key} title={`Range: ${r.basis}`} className="grid grid-cols-[minmax(0,10rem)_1fr] sm:grid-cols-[minmax(0,13rem)_1fr] items-center gap-3">
              <span className="text-xs text-slate-700 truncate">{r.label}</span>
              <div>
                <div className="relative h-3 bg-page rounded">
                  <div className="absolute top-0 h-3 rounded bg-brand-primary/70" style={{ left: pos(lo), width: `calc(${pos(hi)} - ${pos(lo)})` }} />
                  <div className="absolute -top-0.5 h-4 w-px bg-brand-dark" style={{ left: pos(result.baseTotal) }} />
                </div>
                <div className="flex justify-between text-[10px] text-slate-400 font-mono mt-0.5">
                  <span>{format(lo)}</span>
                  <span>{format(hi)}</span>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-slate-400 mt-4">
        "All inputs low" and "all inputs high" put every input at the end of its range that lowers or raises the result at the same time, so they are wider than any likely outcome. They are not the evidence scenarios.
      </p>
    </div>
  );
};
