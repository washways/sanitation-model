import React from 'react';
import { EvidenceTier, ModelInputs, ModelOutputs, WiderInputs, WiderKey } from '../types';
import { formatCurrency } from '../utils/calculations';
import { TIER_LABELS, WIDER_ITEMS } from '../utils/wider';

const TIERS: EvidenceTier[] = ['evidence', 'illustrative', 'hypothetical'];

/** Benefits normally shown separately from the total (not wider benefits, but switchable the same way). */
export interface SeparateFlags {
  tourism: boolean;
  carbon: boolean;
}

const chipClass = (on: boolean, dim = false) => `text-xs px-2.5 py-1 rounded-full border ${on
  ? `bg-brand-primary border-brand-primary text-white ${dim ? 'opacity-60' : ''}`
  : 'border-slate-300 text-slate-700 hover:border-brand-primary hover:text-brand-primary'}`;

/**
 * One-tap chips for the optional wider benefits, grouped by evidence tier, optionally with tourism and carbon.
 * Used next to the single-country chart and on the Global Comparison tab.
 */
export const BenefitChips: React.FC<{
  wider: WiderInputs;
  onWider: (patch: Partial<WiderInputs>) => void;
  values?: Partial<Record<WiderKey, { valueUSD: number; replacedBy?: WiderKey }>>; // single country only
  addingUSD?: number;
  separate?: SeparateFlags;
  onSeparate?: (patch: Partial<SeparateFlags>) => void;
  hint: string;
}> = ({ wider: w, onWider, values, addingUSD, separate, onSeparate, hint }) => {
  const anyOn = WIDER_ITEMS.some((m) => w[m.includeKey]) || !!(separate && (separate.tourism || separate.carbon));
  const allWiderOn = WIDER_ITEMS.every((m) => w[m.includeKey]);
  const setAllWider = (on: boolean) =>
    onWider(Object.fromEntries(WIDER_ITEMS.map((m) => [m.includeKey, on])) as Partial<WiderInputs>);
  const clear = () => {
    setAllWider(false);
    onSeparate?.({ tourism: false, carbon: false });
  };

  return (
    <div className="border-t border-line pt-3 mt-3">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <p className="text-xs font-bold text-slate-500 uppercase">Add wider benefits (optional)</p>
        <div className="flex items-baseline gap-3 text-xs">
          {anyOn && addingUSD !== undefined && (
            <span className="text-slate-500">Adding <span className="font-mono font-bold text-brand-dark">{formatCurrency(addingUSD)}</span></span>
          )}
          {anyOn && <button type="button" className="font-semibold text-brand-primary hover:underline" onClick={clear}>Clear</button>}
        </div>
      </div>
      <button
        type="button"
        aria-pressed={allWiderOn}
        onClick={() => setAllWider(!allWiderOn)}
        className={`mt-2 w-full sm:w-auto text-sm font-semibold px-4 py-1.5 rounded border ${allWiderOn
          ? 'bg-brand-primary border-brand-primary text-white hover:opacity-90'
          : 'border-brand-primary text-brand-primary hover:bg-brand-primary hover:text-white'}`}
      >
        {allWiderOn ? `✓ All ${WIDER_ITEMS.length} wider benefits added · remove all` : `+ Add all ${WIDER_ITEMS.length} wider benefits`}
      </button>
      <div className="mt-2 space-y-2">
        {TIERS.map((tier) => {
          const items = WIDER_ITEMS.filter((m) => m.tier === tier);
          const allOn = items.every((m) => w[m.includeKey]);
          return (
            <div key={tier}>
              <button
                type="button"
                onClick={() => onWider(Object.fromEntries(items.map((m) => [m.includeKey, !allOn])) as Partial<WiderInputs>)}
                className="text-[10px] font-bold uppercase tracking-wide text-slate-500 hover:text-brand-primary mb-1"
              >
                {TIER_LABELS[tier]} <span className="normal-case font-semibold text-brand-primary">· {allOn ? 'remove all' : 'add all'}</span>
              </button>
              <div className="flex flex-wrap items-center gap-1.5">
                {items.map((m) => {
                  const on = !!w[m.includeKey];
                  const r = values?.[m.key];
                  const replaced = !!r?.replacedBy;
                  return (
                    <button
                      key={m.key}
                      type="button"
                      aria-pressed={on}
                      onClick={() => onWider({ [m.includeKey]: !on } as Partial<WiderInputs>)}
                      title={r
                        ? `${m.label}: ${formatCurrency(r.valueUSD)} a year${replaced ? ' (not added: replaced by the quality-of-life index)' : ''}`
                        : `${m.label}${m.key === 'privacyWtp' ? ' (not added when the quality-of-life index is on)' : ''}`}
                      className={chipClass(on, replaced)}
                    >
                      {on ? '✓ ' : '+ '}{m.label.replace(/ \(.*\)$/, '')}
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })}
        {separate && onSeparate && (
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">Usually shown separately</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" aria-pressed={separate.tourism} onClick={() => onSeparate({ tourism: !separate.tourism })} className={chipClass(separate.tourism)}
                title="Tourism losses: an assumed share of tourism receipts; no published estimate.">
                {separate.tourism ? '✓ ' : '+ '}Tourism
              </button>
              <button type="button" aria-pressed={separate.carbon} onClick={() => onSeparate({ carbon: !separate.carbon })} className={chipClass(separate.carbon)}
                title="Carbon: a cost at the basic benchmark (pit latrines emit more methane than open defecation), zero at safely managed.">
                {separate.carbon ? '✓ ' : '+ '}Carbon (a cost at basic)
              </button>
            </div>
          </div>
        )}
      </div>
      <p className="text-[11px] text-slate-400 mt-2">{hint}</p>
    </div>
  );
};

/** Chips for the single-country view, wired to the current inputs and outputs. */
export const WiderToggles: React.FC<{
  inputs: ModelInputs;
  outputs: ModelOutputs;
  onUpdate: (inputs: ModelInputs) => void;
}> = ({ inputs, outputs, onUpdate }) => (
  <BenefitChips
    wider={inputs.wider}
    onWider={(patch) => onUpdate({ ...inputs, wider: { ...inputs.wider, ...patch } })}
    values={Object.fromEntries(outputs.wider.map((r) => [r.key, r]))}
    addingUSD={outputs.wider.reduce((s, r) => s + (r.included ? r.valueUSD : 0), 0)}
    hint='Tap to add or remove. Methods, reasons and evidence for each are in "Wider and intangible benefits" below; values under Inputs → 10.'
  />
);
