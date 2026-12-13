import React, { useMemo } from 'react';
import { ModelInputs } from '../types';
import { beyondMoney, UNPRICED_IMPACTS } from '../utils/beyondMoney';

const millions = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)} million` : Math.round(n).toLocaleString('en-US');

const Stat = ({ label, value }: { label: string; value: string }) => (
  <div className="rounded-lg border border-line p-3">
    <p className="font-bold text-brand-dark text-lg">{value}</p>
    <p className="text-[11px] text-slate-500 leading-snug">{label}</p>
  </div>
);

/** Impacts that are not priced, shown as counts and short explanations. */
export const BeyondMoneyPanel: React.FC<{ inputs: ModelInputs }> = ({ inputs }) => {
  const b = useMemo(() => beyondMoney(inputs), [inputs]);
  return (
    <div className="bg-white p-6 rounded-xl border border-line">
      <h3 className="font-bold text-brand-dark">Beyond the money</h3>
      <p className="text-xs text-slate-500 mt-1 mb-4">
        Some of the most important effects of poor sanitation are hard to price fairly, so they are not in the default total (you can add money values for most of them above, labelled by evidence strength). These figures show who is affected.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <Stat value={millions(b.womenAndGirls)} label="women and girls without a private, decent toilet (about half of everyone without basic sanitation)" />
        <Stat value={millions(b.schoolAgeChildren)} label="children aged 5–14 without basic sanitation at home" />
        <Stat value={millions(b.sharing)} label="people sharing a toilet with other households" />
        <Stat value={millions(b.openDefecation)} label="people defecating in the open" />
        <Stat value={millions(b.withoutSafelyManaged)} label="people whose excreta are not safely managed" />
        <Stat value={`${Math.round(b.basicCoverage * 100)}%`} label="of people have at least basic sanitation" />
      </div>
      <div className="mt-5 space-y-3">
        {UNPRICED_IMPACTS.map((item) => (
          <div key={item.title}>
            <p className="text-xs font-bold text-slate-700">{item.title}</p>
            <p className="text-xs text-slate-500 leading-relaxed">{item.text}</p>
          </div>
        ))}
      </div>
    </div>
  );
};
