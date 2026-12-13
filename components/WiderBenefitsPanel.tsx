import React, { useState } from 'react';
import { EvidenceTier, ModelInputs, ModelOutputs, WiderInputs } from '../types';
import { formatCurrency } from '../utils/calculations';
import { TIER_DESCRIPTIONS, TIER_LABELS, WIDER_BY_KEY, WIDER_ITEMS, widerWarnings } from '../utils/wider';
import { REPO, sourceLinks } from '../utils/costInfo';

const TIER_ORDER: EvidenceTier[] = ['evidence', 'illustrative', 'hypothetical'];

/** Neutral text badge: tier is read from the word, not from a colour. */
const TierBadge = ({ tier }: { tier: EvidenceTier }) => (
  <span className="inline-block text-[10px] font-bold uppercase tracking-wide text-slate-600 border border-line rounded px-1.5 py-0.5 whitespace-nowrap">
    {TIER_LABELS[tier]}
  </span>
);

/**
 * Wider and intangible benefits (v3.1.0): every item valued, each one off by default and switchable into the total.
 * Values are the loss view (everyone gains the benchmark sanitation), as in the cost table above.
 */
export const WiderBenefitsPanel: React.FC<{
  inputs: ModelInputs;
  outputs: ModelOutputs;
  onUpdate: (inputs: ModelInputs) => void;
}> = ({ inputs, outputs, onUpdate }) => {
  const [open, setOpen] = useState<string | null>(null);
  const w = inputs.wider;
  const setWider = (patch: Partial<WiderInputs>) => onUpdate({ ...inputs, wider: { ...w, ...patch } });
  const selectTiers = (tiers: EvidenceTier[]) =>
    setWider(Object.fromEntries(WIDER_ITEMS.map((m) => [m.includeKey, tiers.includes(m.tier)])) as Partial<WiderInputs>);

  const includedTotal = outputs.wider.reduce((s, r) => s + (r.included ? r.valueUSD : 0), 0);
  const warnings = widerWarnings(w);
  const rows = [...outputs.wider].sort(
    (a, b) => TIER_ORDER.indexOf(WIDER_BY_KEY[a.key].tier) - TIER_ORDER.indexOf(WIDER_BY_KEY[b.key].tier) || b.valueUSD - a.valueUSD,
  );

  return (
    <div className="bg-white p-6 rounded-xl border border-line">
      <div className="flex flex-wrap justify-between items-baseline gap-2">
        <h3 className="font-bold text-brand-dark">Wider and intangible benefits</h3>
        <span className="text-xs text-slate-500">
          In the total: <span className="font-mono font-bold text-brand-dark">{formatCurrency(includedTotal)}</span>
        </span>
      </div>
      <p className="text-xs text-slate-500 mt-1 leading-relaxed">
        Benefits that are usually left out because they are hard to price. Each one has a money value here, with the method, the reasoning and the research that would firm it up. None is in the total unless you switch it on. The tier tells you how much weight a number can bear:
      </p>
      <ul className="text-xs text-slate-500 mt-2 space-y-0.5">
        {TIER_ORDER.map((t) => (
          <li key={t}><span className="font-bold text-slate-700">{TIER_LABELS[t]}:</span> {TIER_DESCRIPTIONS[t]}</li>
        ))}
      </ul>

      <div className="flex flex-wrap gap-2 mt-4" role="group" aria-label="Quick selection">
        {[
          { label: 'None', tiers: [] as EvidenceTier[] },
          { label: 'Evidence-based', tiers: ['evidence'] as EvidenceTier[] },
          { label: '+ Illustrative', tiers: ['evidence', 'illustrative'] as EvidenceTier[] },
          { label: 'All, including hypothetical', tiers: TIER_ORDER },
        ].map((b) => (
          <button
            key={b.label}
            type="button"
            onClick={() => selectTiers(b.tiers)}
            className="text-xs font-semibold px-3 py-1.5 rounded border border-line text-slate-700 hover:border-brand-primary hover:text-brand-primary"
          >
            {b.label}
          </button>
        ))}
      </div>

      <div className="mt-4 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="border-b border-line">
            <tr>
              <th className="py-2 pr-2 text-left font-bold text-slate-500 w-10">In total</th>
              <th className="py-2 px-2 text-left font-bold text-slate-500">Benefit</th>
              <th className="py-2 px-2 text-left font-bold text-slate-500">Tier</th>
              <th className="py-2 pl-2 text-right font-bold text-slate-500">USD / year</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {rows.map((r) => {
              const m = WIDER_BY_KEY[r.key];
              const isOpen = open === r.key;
              const on = !!w[m.includeKey];
              return (
                <React.Fragment key={r.key}>
                  <tr className={r.replacedBy ? 'text-slate-400' : ''}>
                    <td className="py-2 pr-2 align-top">
                      <input
                        type="checkbox"
                        className="h-4 w-4 accent-[#0B6E80]"
                        checked={on}
                        onChange={(e) => setWider({ [m.includeKey]: e.target.checked } as Partial<WiderInputs>)}
                        aria-label={`Include ${m.label} in the total`}
                      />
                    </td>
                    <td className="py-2 px-2 align-top">
                      <button
                        type="button"
                        onClick={() => setOpen(isOpen ? null : r.key)}
                        className="text-left font-medium text-slate-700 hover:text-brand-primary"
                        aria-expanded={isOpen}
                      >
                        {m.label} <span className="text-slate-400 text-xs">{isOpen ? '▲' : '▼'}</span>
                      </button>
                      {r.replacedBy && (
                        <p className="text-[11px] text-slate-500">Not added: replaced by {WIDER_BY_KEY[r.replacedBy].label.toLowerCase()} (two methods for the same benefit).</p>
                      )}
                      {r.key === 'waterTreatment' && inputs.macro.benchmark !== 'safelyManaged' && (
                        <p className="text-[11px] text-slate-500">Zero at the basic benchmark: pit latrines can contaminate shallow wells.</p>
                      )}
                    </td>
                    <td className="py-2 px-2 align-top"><TierBadge tier={m.tier} /></td>
                    <td className="py-2 pl-2 align-top text-right font-mono text-slate-600">{formatCurrency(r.valueUSD)}</td>
                  </tr>
                  {isOpen && (
                    <tr>
                      <td />
                      <td colSpan={3} className="pb-3 px-2 text-xs text-slate-600 leading-relaxed space-y-1.5">
                        <p><span className="font-bold text-slate-700">Method.</span> {m.method}</p>
                        <p><span className="font-bold text-slate-700">Why.</span> {m.rationale}</p>
                        <p><span className="font-bold text-slate-700">Double counting.</span> {m.overlap}</p>
                        <p><span className="font-bold text-slate-700">What varies by country.</span> {m.drivers}</p>
                        <p><span className="font-bold text-slate-700">Research that would settle it.</span> {m.research}</p>
                        {m.sources.length > 0 && (
                          <p><span className="font-bold text-slate-700">Evidence.</span>{' '}
                            {sourceLinks(m.sources).map((s, i) => (
                              <React.Fragment key={s.id}>{i > 0 && '; '}<a href={s.link} target="_blank" rel="noreferrer" className="text-brand-primary underline">{s.short}</a></React.Fragment>
                            ))}
                          </p>
                        )}
                        <p className="text-slate-500">Parameters: Inputs, section 10. Full write-up: <a href={`${REPO}WIDER_BENEFITS.md`} target="_blank" rel="noreferrer" className="text-brand-primary underline">WIDER_BENEFITS.md</a> and the Evidence tab.</p>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>

      {warnings.length > 0 && (
        <div className="mt-3 border border-line rounded p-3">
          <p className="text-xs font-bold text-slate-700">Possible double counting</p>
          <ul className="list-disc pl-4 text-xs text-slate-600 mt-1 space-y-0.5">
            {warnings.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      )}
      <p className="text-[11px] text-slate-500 mt-3">
        Values if everyone gained {inputs.macro.benchmark === 'basic' ? 'at least basic' : 'safely managed'} sanitation, on the evidence scenario chosen. Items switched on also count in the benefit-cost ratio, for the programme as specified.
      </p>
    </div>
  );
};
