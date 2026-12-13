import React from 'react';
import { EvidenceTier, ModelInputs, ModelOutputs, WiderInputs } from '../types';
import { formatCurrency } from '../utils/calculations';
import { TIER_LABELS, WIDER_ITEMS } from '../utils/wider';

const TIERS: EvidenceTier[] = ['evidence', 'illustrative', 'hypothetical'];

/**
 * One-tap switches for the optional wider benefits, grouped by evidence tier. Sits next to the cost chart
 * (top of the page on phones); the full panel with methods and reasons is further down the results.
 */
export const WiderToggles: React.FC<{
  inputs: ModelInputs;
  outputs: ModelOutputs;
  onUpdate: (inputs: ModelInputs) => void;
}> = ({ inputs, outputs, onUpdate }) => {
  const w = inputs.wider;
  const set = (patch: Partial<WiderInputs>) => onUpdate({ ...inputs, wider: { ...w, ...patch } });
  const value = Object.fromEntries(outputs.wider.map((r) => [r.key, r]));
  const anyOn = WIDER_ITEMS.some((m) => w[m.includeKey]);
  const includedTotal = outputs.wider.reduce((s, r) => s + (r.included ? r.valueUSD : 0), 0);

  return (
    <div className="border-t border-line pt-3 mt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-bold text-slate-500 uppercase">Add wider benefits (optional)</p>
        <div className="flex items-baseline gap-3 text-xs">
          {anyOn && <span className="text-slate-500">Adding <span className="font-mono font-bold text-brand-dark">{formatCurrency(includedTotal)}</span></span>}
          {anyOn && (
            <button
              type="button"
              className="font-semibold text-brand-primary hover:underline"
              onClick={() => set(Object.fromEntries(WIDER_ITEMS.map((m) => [m.includeKey, false])) as Partial<WiderInputs>)}
            >
              Clear
            </button>
          )}
        </div>
      </div>
      <div className="mt-2 space-y-2">
        {TIERS.map((tier) => {
          const items = WIDER_ITEMS.filter((m) => m.tier === tier);
          const allOn = items.every((m) => w[m.includeKey]);
          return (
            <div key={tier}>
              <button
                type="button"
                onClick={() => set(Object.fromEntries(items.map((m) => [m.includeKey, !allOn])) as Partial<WiderInputs>)}
                className="text-[10px] font-bold uppercase tracking-wide text-slate-500 hover:text-brand-primary mb-1"
              >
                {TIER_LABELS[tier]} <span className="normal-case font-semibold text-brand-primary">· {allOn ? 'remove all' : 'add all'}</span>
              </button>
              <div className="flex flex-wrap items-center gap-1.5">
              {items.map((m) => {
                const on = !!w[m.includeKey];
                const r = value[m.key];
                const replaced = !!r?.replacedBy;
                return (
                  <button
                    key={m.key}
                    type="button"
                    aria-pressed={on}
                    onClick={() => set({ [m.includeKey]: !on } as Partial<WiderInputs>)}
                    title={`${m.label}: ${formatCurrency(r?.valueUSD ?? 0)} a year${replaced ? ' (not added: replaced by the quality-of-life index)' : ''}`}
                    className={`text-xs px-2.5 py-1 rounded-full border ${on
                      ? `bg-brand-primary border-brand-primary text-white ${replaced ? 'opacity-60' : ''}`
                      : 'border-slate-300 text-slate-700 hover:border-brand-primary hover:text-brand-primary'}`}
                  >
                    {on ? '✓ ' : '+ '}{m.label.replace(/ \(.*\)$/, '')}
                  </button>
                );
              })}
              </div>
            </div>
          );
        })}
      </div>
      <p className="text-[11px] text-slate-400 mt-2">Tap to add or remove. Methods, reasons and evidence for each are in "Wider and intangible benefits" below; values under Inputs → 10.</p>
    </div>
  );
};
