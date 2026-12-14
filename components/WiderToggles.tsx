import React from 'react';
import { EvidenceTier, ModelInputs, ModelOutputs, WiderInputs, WiderKey } from '../types';
import { formatCurrency } from '../utils/calculations';
import { TIER_LABELS, WIDER_ITEMS } from '../utils/wider';

const TIERS: EvidenceTier[] = ['evidence', 'illustrative', 'hypothetical'];

/** Other optional parts of the total (not wider benefits, but switchable the same way). Growth is on by default. */
export interface SeparateFlags {
  growth: boolean;
  tourism: boolean;
  carbon: boolean;
}
export const DEFAULT_SEPARATE: SeparateFlags = { growth: true, tourism: false, carbon: false };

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
  separateValues?: Partial<Record<keyof SeparateFlags, number>>; // single country only
  // Applies a wider patch and a separate patch in one update (needed where updates aren't functional).
  onBoth?: (wider: Partial<WiderInputs>, separate: Partial<SeparateFlags>) => void;
  hint: string;
}> = ({ wider: w, onWider, values, addingUSD, separate, onSeparate, separateValues, onBoth, hint }) => {
  const changed = !!separate && (separate.tourism || separate.carbon || !separate.growth);
  const anyOn = WIDER_ITEMS.some((m) => w[m.includeKey]) || changed;
  const allWiderOn = WIDER_ITEMS.every((m) => w[m.includeKey]);
  const allOn = allWiderOn && (!separate || (separate.growth && separate.tourism && separate.carbon));
  // "Add all" switches on every wider benefit plus tourism and carbon; "remove all" goes back to the defaults.
  const setAll = (on: boolean) => {
    const widerPatch = Object.fromEntries(WIDER_ITEMS.map((m) => [m.includeKey, on])) as Partial<WiderInputs>;
    const sepPatch = on ? { growth: true, tourism: true, carbon: true } : DEFAULT_SEPARATE;
    if (onBoth && separate) { onBoth(widerPatch, sepPatch); return; }
    onWider(widerPatch);
    onSeparate?.(sepPatch);
  };
  const clear = () => setAll(false);
  const carbonValue = separateValues?.carbon;
  const money = (k: keyof SeparateFlags) => (separateValues?.[k] !== undefined ? `: ${formatCurrency(separateValues[k]!)} a year` : '');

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
        aria-pressed={allOn}
        onClick={() => setAll(!allOn)}
        className={`mt-2 w-full sm:w-auto text-sm font-semibold px-4 py-1.5 rounded border ${allOn
          ? 'bg-brand-primary border-brand-primary text-white hover:opacity-90'
          : 'border-brand-primary text-brand-primary hover:bg-brand-primary hover:text-white'}`}
      >
        {separate
          ? (allOn ? `✓ All added (${WIDER_ITEMS.length} wider benefits, tourism, carbon) · remove all` : `+ Add all: ${WIDER_ITEMS.length} wider benefits, tourism and carbon`)
          : (allOn ? `✓ All ${WIDER_ITEMS.length} wider benefits added · remove all` : `+ Add all ${WIDER_ITEMS.length} wider benefits`)}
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
            <p className="text-[10px] font-bold uppercase tracking-wide text-slate-500 mb-1">Other parts of the total</p>
            <div className="flex flex-wrap items-center gap-1.5">
              <button type="button" aria-pressed={separate.growth} onClick={() => onSeparate({ growth: !separate.growth })} className={chipClass(separate.growth)}
                title={`Child growth${money('growth')}: future earnings lost by children stunted for lack of community sanitation. In the total by default.`}>
                {separate.growth ? '✓ ' : '+ '}Child growth
              </button>
              <button type="button" aria-pressed={separate.tourism} onClick={() => onSeparate({ tourism: !separate.tourism })} className={chipClass(separate.tourism)}
                title={`Tourism${money('tourism')}: an assumed share of tourism receipts; no published estimate.`}>
                {separate.tourism ? '✓ ' : '+ '}Tourism
              </button>
              <button type="button" aria-pressed={separate.carbon} onClick={() => onSeparate({ carbon: !separate.carbon })} className={chipClass(separate.carbon)}
                title={`Greenhouse gas emissions${money('carbon')}. A cost at the basic benchmark (pit latrines emit more methane than open defecation). At safely managed, a well-run service cuts methane from existing pits, so it can be a benefit where most people already have a toilet.`}>
                {separate.carbon ? '✓ ' : '+ '}Carbon (GHG){carbonValue !== undefined && carbonValue !== 0 ? (carbonValue < 0 ? ', a cost' : ', a benefit') : ''}
              </button>
            </div>
          </div>
        )}
      </div>
      <p className="text-[11px] text-slate-400 mt-2">{hint}</p>
    </div>
  );
};

const applySeparate = (inputs: ModelInputs, s: SeparateFlags): ModelInputs => ({
  ...inputs,
  nutrition: { ...inputs.nutrition, includeInTotal: s.growth },
  other: { ...inputs.other, includeTourismInTotal: s.tourism },
  carbon: { ...inputs.carbon, includeInTotal: s.carbon },
});

/** Chips for the single-country view, wired to the current inputs and outputs. */
export const WiderToggles: React.FC<{
  inputs: ModelInputs;
  outputs: ModelOutputs;
  onUpdate: (inputs: ModelInputs) => void;
}> = ({ inputs, outputs, onUpdate }) => {
  const separate: SeparateFlags = {
    growth: !!inputs.nutrition.includeInTotal,
    tourism: !!inputs.other.includeTourismInTotal,
    carbon: !!inputs.carbon.includeInTotal,
  };
  // Wider benefits, tourism and carbon switched on (child growth is part of the default total, so not "added").
  const addingUSD = outputs.wider.reduce((s, r) => s + (r.included ? r.valueUSD : 0), 0)
    + outputs.costsUSD.tourism + outputs.costsUSD.carbon;
  return (
    <BenefitChips
      wider={inputs.wider}
      onWider={(patch) => onUpdate({ ...inputs, wider: { ...inputs.wider, ...patch } })}
      values={Object.fromEntries(outputs.wider.map((r) => [r.key, r]))}
      addingUSD={addingUSD}
      separate={separate}
      onSeparate={(patch) => onUpdate(applySeparate(inputs, { ...separate, ...patch }))}
      onBoth={(widerPatch, sepPatch) =>
        onUpdate(applySeparate({ ...inputs, wider: { ...inputs.wider, ...widerPatch } }, { ...separate, ...sepPatch }))}
      separateValues={{ growth: outputs.allCostsUSD.nutrition, tourism: outputs.allCostsUSD.tourism, carbon: outputs.allCostsUSD.carbon }}
      hint='Tap to add or remove. Methods, reasons and evidence for each are in "Wider and intangible benefits" below; values under Inputs → 9 and 10.'
    />
  );
};
