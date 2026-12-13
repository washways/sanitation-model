import React, { useMemo } from 'react';
import { DoseResponse, ModelInputs } from '../types';
import { runBenefitCost, runBenefitCostScenarios, SCENARIO_KEYS } from '../utils/benefitCost';
import { calculateProgrammeOutputs, formatCurrency, formatNumber } from '../utils/calculations';
import { COVERAGE_SPREAD_LABELS, DELIVERY_LABELS, DOSE_RESPONSE_LABELS, SCENARIO_LABELS, isSafelyManaged } from '../utils/programme';
import { SensitivityMetric } from '../utils/uncertainty';
import { SensitivityPanel } from './SensitivityPanel';

const Stat = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
  <div className="rounded-lg border border-line p-3">
    <p className="text-[10px] font-bold uppercase text-slate-500">{label}</p>
    <p className="font-bold text-brand-dark text-lg">{value}</p>
    {sub && <p className="text-[11px] text-slate-400">{sub}</p>}
  </div>
);

const bcrMetric: SensitivityMetric = (i) => runBenefitCost(i).ratio;
const ratio = (v: number) => `${v.toFixed(2)} : 1`;
const pct = (v: number) => `${formatNumber(v * 100)}%`;
const DOSES: DoseResponse[] = ['threshold', 'sigmoid', 'linear', 'concave'];

/** Lifecycle benefit-cost of the programme as specified, under each evidence scenario. */
export const BenefitCostPanel: React.FC<{ inputs: ModelInputs }> = ({ inputs }) => {
  const sm = isSafelyManaged(inputs);
  const p = inputs.programme;
  const scenarios = useMemo(() => runBenefitCostScenarios(inputs), [inputs]);
  const r = scenarios[p.scenario];
  const prog = useMemo(() => calculateProgrammeOutputs(inputs), [inputs]);
  const byDose = useMemo(
    () => DOSES.map((d) => ({ d, bcr: runBenefitCost({ ...inputs, programme: { ...p, doseResponse: d } }).ratio })),
    [inputs, p]
  );
  const people = r.peopleUrban + r.peopleRural;
  const smPeople = r.safeManagementPeopleUrban + r.safeManagementPeopleRural;
  const what = sm
    ? `safely managed sanitation (${p.sewerShare >= 1 ? 'sewerage with treatment' : p.sewerShare <= 0 ? 'onsite, with emptying and sludge treatment' : `${formatNumber(p.sewerShare * 100)}% sewer, rest onsite`})`
    : DELIVERY_LABELS[p.delivery].toLowerCase();
  const costRows: [string, number][] = [
    ['Building (first round)', r.pvCapitalUSD],
    ['Renewals, less value left at the end', r.pvRenewalUSD],
    ['Upkeep and repairs', r.pvUpkeepUSD],
    ...(sm ? [['Emptying and treatment', r.pvEmptyingUSD] as [string, number]] : []),
  ];

  return (
    <div className="bg-white p-6 rounded-xl border border-line">
      <h3 className="font-bold text-brand-dark">Benefit-cost: {what}</h3>
      <p className="text-xs text-slate-500 mt-1 mb-4">
        Costs and benefits over {r.horizonYears} years, discounted at {formatNumber(inputs.macro.discountRate * 100)}%. Building is spread over {p.rolloutYears} years and benefits phase in as it is completed.
        {' '}{sm
          ? <>{formatNumber(smPeople / 1e6)} million people without safely managed sanitation need safe emptying and treatment or a sewer, and {formatNumber(people / 1e6)} million of them first need a toilet.</>
          : <>{formatNumber(people / 1e6)} million people reached ({formatNumber(r.peopleUrban / 1e6)}m urban, {formatNumber(r.peopleRural / 1e6)}m rural). Benefits follow the programme as set under Inputs → 1: reach {pct(p.uptake)}, improved {pct(p.improvedShare)}, use {pct(p.useRate)}, working {pct(p.functionality)}.</>}
      </p>

      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-[11px] uppercase text-slate-500 border-b border-line">
              <th className="py-2 pr-2 font-bold">Evidence scenario</th>
              <th className="py-2 px-2 font-bold text-right">Benefits (PV)</th>
              <th className="py-2 px-2 font-bold text-right">Costs (PV)</th>
              <th className="py-2 px-2 font-bold text-right">Net present value</th>
              <th className="py-2 pl-2 font-bold text-right">Benefit-cost</th>
            </tr>
          </thead>
          <tbody>
            {SCENARIO_KEYS.map((k) => {
              const s = scenarios[k];
              const active = k === p.scenario;
              return (
                <tr key={k} className={`border-b border-slate-100 ${active ? 'font-bold text-brand-dark' : 'text-slate-600'}`}>
                  <td className="py-2 pr-2">{SCENARIO_LABELS[k]}{active && <span className="ml-1 text-[10px] font-semibold text-brand-primary uppercase">selected</span>}</td>
                  <td className="py-2 px-2 text-right font-mono">{formatCurrency(s.pvBenefitUSD)}</td>
                  <td className="py-2 px-2 text-right font-mono">{formatCurrency(s.pvCostUSD)}</td>
                  <td className="py-2 px-2 text-right font-mono">{formatCurrency(s.npvUSD)}</td>
                  <td className="py-2 pl-2 text-right font-mono">{ratio(s.ratio)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="text-[11px] text-slate-400 mt-2 mb-4">
        Modelling scenarios, not pooled estimates. Conservative: diarrhoea −5%, no effect on deaths or growth. Reference: diarrhoea −14%, child deaths −10% and growth +0.10 SD at full community coverage. Higher impact: −24%, −21%, +0.18 SD. Coverage threshold: reference with growth +0.30 SD. Benefit per dollar invested = the benefit-cost ratio.
      </p>

      <div className="grid grid-cols-2 gap-3">
        <Stat label="Payback" value={r.paybackYears === null ? `Not within ${r.horizonYears} years` : `${formatNumber(r.paybackYears)} years`} sub="cumulative benefits cover costs, undiscounted" />
        <Stat label="Upfront investment" value={formatCurrency(r.upfrontUSD)} sub={inputs.programme.climateResilient ? 'including climate-resilient design' : 'first round of building'} />
        <Stat label="Benefit a year, once complete" value={formatCurrency(r.annualBenefitUSD)} />
        <Stat label="Equivalent cost a year" value={formatCurrency(r.annualCostUSD)} sub="all costs spread evenly over the period" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-6">
        <div>
          <h4 className="text-sm font-bold text-brand-dark mb-2">Costs over the life of the programme</h4>
          <table className="w-full text-xs">
            <tbody>
              {costRows.map(([label, v]) => (
                <tr key={label} className="border-b border-slate-100">
                  <td className="py-1.5 text-slate-600">{label}</td>
                  <td className="py-1.5 text-right font-mono text-slate-700">{formatCurrency(v)}</td>
                </tr>
              ))}
              <tr className="font-bold text-brand-dark">
                <td className="py-1.5">Total (present value)</td>
                <td className="py-1.5 text-right font-mono">{formatCurrency(r.pvCostUSD)}</td>
              </tr>
            </tbody>
          </table>
        </div>
        <div>
          <h4 className="text-sm font-bold text-brand-dark mb-2">Who gains (a year, once complete)</h4>
          <table className="w-full text-xs">
            <tbody>
              <tr className="border-b border-slate-100"><td className="py-1.5 text-slate-600">Households: treatment and funerals paid</td><td className="py-1.5 text-right font-mono text-slate-700">{formatCurrency(prog.perspectives.householdSavings)}</td></tr>
              <tr className="border-b border-slate-100"><td className="py-1.5 text-slate-600">Government: public health spending</td><td className="py-1.5 text-right font-mono text-slate-700">{formatCurrency(prog.perspectives.governmentSavings)}</td></tr>
              <tr className="border-b border-slate-100"><td className="py-1.5 text-slate-600">Economy (GDP): work, earnings, lives</td><td className="py-1.5 text-right font-mono text-slate-700">{formatCurrency(prog.perspectives.gdpProductivity)}</td></tr>
              <tr className="font-bold text-brand-dark"><td className="py-1.5">Welfare (all benefits)</td><td className="py-1.5 text-right font-mono">{formatCurrency(prog.perspectives.welfare)}</td></tr>
            </tbody>
          </table>
          <p className="text-[11px] text-slate-400 mt-1">These overlap; don't add them. Welfare also counts time saved, which is not market output.</p>
        </div>
      </div>

      <div className="mt-6 rounded-lg border border-line p-3">
        <h4 className="text-sm font-bold text-brand-dark mb-1">Community coverage</h4>
        <p className="text-xs text-slate-600 leading-relaxed">
          Coverage with improved facilities rises from {pct(prog.coverageBefore)} to {pct(prog.coverageAfter)}, which reaches {pct(prog.communityEffect)} of the full community effect ({DOSE_RESPONSE_LABELS[p.doseResponse].toLowerCase()} dose-response).
          {prog.childDeathsExtra > 0 && <> That avoids about {formatNumber(prog.childDeathsExtra)} child deaths a year from causes other than diarrhoea.</>}
          {prog.stuntingAfter < prog.stuntingBefore && <> Stunting falls from {pct(prog.stuntingBefore)} to {pct(prog.stuntingAfter)} (height-for-age +{prog.hazGain.toFixed(2)} SD).</>}
        </p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-3 text-center">
          {byDose.map(({ d, bcr }) => (
            <div key={d} className={`rounded border p-2 ${d === p.doseResponse ? 'border-brand-primary' : 'border-line'}`}>
              <p className="text-[10px] font-bold uppercase text-slate-500">{DOSE_RESPONSE_LABELS[d]}</p>
              <p className="font-mono text-sm text-brand-dark">{ratio(bcr)}</p>
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 mt-2">Benefit-cost under each dose-response shape, with coverage varying between communities ({COVERAGE_SPREAD_LABELS[p.coverageSpread].toLowerCase()}). The threshold (gain between 50% and 75% coverage) comes from one multi-country analysis and is not assumed to hold everywhere.</p>
      </div>

      <div className="mt-6">
        <SensitivityPanel
          bare
          inputs={inputs}
          metric={bcrMetric}
          format={ratio}
          rowsShown={8}
          title="What drives the benefit-cost ratio"
          description="The ratio when one input at a time is at the low or high end of its range."
        />
      </div>

      <p className="text-[11px] text-slate-400 mt-4">
        Default costs: World Bank estimates for this country (Hutton &amp; Varughese 2016), US${formatNumber(inputs.investment.capitalCostUrban)} per person in towns and US${formatNumber(inputs.investment.capitalCostRural)} in rural areas, including promotion and supervision; a slab upgrade (US${inputs.investment.upgradeCostPerPerson.toFixed(2)}) for people who already have an unimproved latrine.
        {sm
          ? ` Safely managed onsite sanitation adds US$${formatNumber(p.emptyingCostPerPerson)} per person a year for emptying and treatment (Dakar); its health benefit is a modelled share (${pct(p.onsiteSafeEffect)}) of a sewer's, as there is no direct estimate.`
          : ' The health benefit of basic sanitation without a sewer is uncertain: its 95% interval includes no effect (Wolf et al. 2022).'}
        {' '}The last, hardest-to-reach households often cost more.
      </p>
    </div>
  );
};
