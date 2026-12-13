import React, { useEffect, useMemo, useRef, useState } from 'react';
import registry from '../data/evidenceRegistry.json';
import { ModelInputs } from '../types';
import { calculateModelOutputs, formatCurrency, formatNumber } from '../utils/calculations';
import { runBenefitCost } from '../utils/benefitCost';
import { SCENARIO_LABELS } from '../utils/programme';
import { RESEARCH, RESEARCH_CROSS_CUTTING, TIER_LABELS, WIDER_ITEMS } from '../utils/wider';
import { REPO, sourceLinks } from '../utils/costInfo';

type Study = (typeof registry.studies)[number];
type Use = 'used' | 'considered' | 'null-retained' | 'unmonetised' | 'benchmark';

const USE_LABELS: Record<Use, string> = {
  used: 'Used for a parameter',
  'null-retained': 'Null or unfavourable, kept',
  considered: 'Checked, not used directly',
  unmonetised: 'Unmonetised benefit',
  benchmark: 'Benchmark only',
};

/** Source names linked to the documents themselves (journal, DOI or report page). */
const Sources = ({ ids, className = '' }: { ids: string[]; className?: string }) => (
  <span className={className}>
    {sourceLinks(ids).map((s, i) => (
      <React.Fragment key={s.id}>
        {i > 0 && '; '}
        <a href={s.link} target="_blank" rel="noreferrer" className="text-brand-primary underline decoration-slate-300 hover:decoration-brand-primary">{s.short}</a>
      </React.Fragment>
    ))}
  </span>
);

const Card = ({ title, children, id }: { title: string; children: React.ReactNode; id?: string }) => (
  <section id={id} className="bg-white rounded-xl border border-line p-6">
    <h2 className="font-bold text-brand-dark text-lg mb-3">{title}</h2>
    {children}
  </section>
);

const Box = ({ title, children, strong = false }: { title: string; children: React.ReactNode; strong?: boolean }) => (
  <div className={`rounded-lg border p-3 ${strong ? 'border-brand-primary' : 'border-line'}`}>
    <p className="text-xs font-bold text-brand-dark mb-1">{title}</p>
    <div className="text-[11px] text-slate-600 leading-relaxed">{children}</div>
  </div>
);

const Arrow = () => (
  <div className="flex items-center justify-center text-slate-400 py-1 md:py-0" aria-hidden="true">
    <svg className="w-5 h-5 rotate-90 md:rotate-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5-5 5M6 12h12" /></svg>
  </div>
);

/** Causal framework: from the programme to valued benefits, with the household and community routes. */
const CausalFramework = () => (
  <div className="grid grid-cols-1 md:grid-cols-[1fr_auto_1fr_auto_1.3fr_auto_1fr] gap-2 items-stretch">
    <div className="space-y-2">
      <Box title="Programme" strong>Household latrines, community-wide ODF, improved basic for all, safely managed onsite, sewerage with treatment; optional climate-resilient design.</Box>
      <Box title="Costs">Building, renewals, upkeep, emptying and treatment, over the appraisal period.</Box>
    </div>
    <Arrow />
    <div className="space-y-2">
      <Box title="What is achieved">People reached, share improved, consistent use, working facilities and services, water for flush systems, containment and treatment.</Box>
      <Box title="Community coverage">Share of the community with an improved facility, before and after. Unimproved latrines don't count.</Box>
    </div>
    <Arrow />
    <div className="space-y-2">
      <Box title="Household route" strong>Diarrhoea illness and deaths among people reached (WHO 2026 burden × share removed). Evidence: Wolf 2022, Cochrane 2023.</Box>
      <Box title="Community route" strong>All-cause child deaths and child growth, through coverage (threshold, linear or concave). Reaches households that already had a toilet. Evidence: Sharma Waddington 2023, Cameron 2022.</Box>
      <Box title="Time">Walking to open defecation sites and queuing at shared toilets.</Box>
      <Box title="Optional wider benefits">Worms, anaemia, cognition, antibiotic resistance, dignity, menstrual health, safety, girls' schooling, community protection, water treatment. Off by default, tiered by evidence.</Box>
    </div>
    <Arrow />
    <div className="space-y-2">
      <Box title="Valuation">Health care, days lost, lives (human capital, VSL or DALYs), lifetime earnings of children no longer stunted, time, cholera and funerals.</Box>
      <Box title="Who gains">Households, government, the economy (GDP), welfare. These overlap and are not added.</Box>
      <Box title="Results">Benefit-cost ratio, net present value and payback under three evidence scenarios, with uncertainty.</Box>
    </div>
  </div>
);

/** For the selected country: how much each part of the revision adds (reference scenario, everyone reached). */
const Decomposition = ({ inputs, countryName }: { inputs: ModelInputs; countryName: string }) => {
  const rows = useMemo(() => {
    const ref = inputs.effects.reference;
    const base = { ...inputs, programme: { ...inputs.programme, scenario: 'reference' as const } };
    const make = (e: Partial<typeof ref>) => ({ ...base, effects: { ...inputs.effects, reference: { ...ref, ...e } } });
    const steps: [string, ModelInputs][] = [
      ['Diarrhoea and time only (as in v2)', make({ childMortalityOR: 1, hazGain: 0 })],
      ['+ child deaths from other causes', make({ hazGain: 0 })],
      ['+ child growth (reference scenario)', base],
    ];
    return steps.map(([label, i]) => ({ label, loss: calculateModelOutputs(i).totalCostUSD, bcr: runBenefitCost(i).ratio }));
  }, [inputs]);
  return (
    <>
      <table className="w-full text-sm">
        <thead>
          <tr className="text-left text-[11px] uppercase text-slate-500 border-b border-line">
            <th className="py-2 pr-2 font-bold">{countryName}, basic benchmark</th>
            <th className="py-2 px-2 font-bold text-right">Loss a year</th>
            <th className="py-2 pl-2 font-bold text-right">Benefit-cost</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-slate-100">
              <td className="py-2 pr-2 text-slate-700">{r.label}</td>
              <td className="py-2 px-2 text-right font-mono">{formatCurrency(r.loss)}</td>
              <td className="py-2 pl-2 text-right font-mono">{r.bcr.toFixed(2)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="text-[11px] text-slate-400 mt-2">Uses the inputs as set on the Single Analysis tab (benchmark: {inputs.macro.benchmark === 'basic' ? 'basic' : 'safely managed'}). Losses compare with everyone having the benchmark; the benefit-cost follows the programme as specified, costed over its life.</p>
    </>
  );
};

export const EvidenceView: React.FC<{ inputs: ModelInputs; countryName: string; anchor?: { id: string; at: number } | null }> = ({ inputs, countryName, anchor }) => {
  const [filter, setFilter] = useState<Use | 'all'>('all');
  const studies = registry.studies.filter((s) => filter === 'all' || s.use === filter);
  const scroller = useRef<HTMLDivElement>(null);

  // Opened from a chart: scroll to the item and outline it briefly.
  useEffect(() => {
    if (!anchor) return;
    setFilter('all');
    const t = window.setTimeout(() => {
      const el = document.getElementById(anchor.id);
      if (!el) return;
      // Scroll only the nearest container that really scrolls (scrollIntoView would also move the page under the
      // top bar).
      let box: HTMLElement | null = scroller.current;
      while (box && box.scrollHeight <= box.clientHeight + 1) box = box.parentElement;
      if (!box) return;
      if (box === document.documentElement || box === document.body) {
        // The page itself scrolls (the top bar stays pinned): leave room for the bar.
        const bar = document.querySelector('header')?.getBoundingClientRect().height ?? 0;
        window.scrollTo({ top: window.scrollY + el.getBoundingClientRect().top - bar - 16 });
      } else {
        box.scrollTo({ top: box.scrollTop + el.getBoundingClientRect().top - box.getBoundingClientRect().top - 16 });
      }
      el.classList.add('ring-2', 'ring-brand-primary');
      window.setTimeout(() => el.classList.remove('ring-2', 'ring-brand-primary'), 2500);
    }, 80);
    return () => window.clearTimeout(t);
  }, [anchor]);

  return (
    <div ref={scroller} className="h-full overflow-y-auto custom-scrollbar">
      <div className="max-w-6xl mx-auto p-4 lg:p-8 space-y-6 pb-[calc(2rem+var(--bottom-inset,0px))]">
        <div>
          <h1 className="text-2xl font-extrabold text-brand-dark">Evidence behind the model</h1>
          <p className="text-sm text-slate-600 mt-2 max-w-4xl leading-relaxed">
            Version 3 rebuilt the causal framework around the scientific evidence. Household trials that found no effect on child growth are kept, but they are not taken to rule out effects of community-wide coverage, sewerage or safely managed sanitation, which they did not test. Each effect is applied through the route the evidence supports: diarrhoea through the households reached, child deaths and growth through community coverage. Three evidence scenarios are always reported. The aim is a defensible estimate, not the largest one. Registry version {registry.version}, studies checked {registry.checked}. Full documents, including results for every LDC: <a className="text-brand-primary underline" href={`${REPO}EVIDENCE.md`} target="_blank" rel="noreferrer">EVIDENCE.md</a>, <a className="text-brand-primary underline" href={`${REPO}results/LDC_RESULTS.md`} target="_blank" rel="noreferrer">LDC_RESULTS.md</a>, <a className="text-brand-primary underline" href={`${REPO}ASSUMPTIONS.md`} target="_blank" rel="noreferrer">ASSUMPTIONS.md</a>.
          </p>
        </div>

        <Card title="Causal framework" id="causal">
          <CausalFramework />
          <div className="overflow-x-auto mt-5">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[11px] uppercase text-slate-500 border-b border-line">
                  <th className="py-2 pr-2 font-bold">Pathway</th>
                  <th className="py-2 px-2 font-bold">Level</th>
                  <th className="py-2 px-2 font-bold">Driven by</th>
                  <th className="py-2 px-2 font-bold">Valued as</th>
                  <th className="py-2 pl-2 font-bold">Overlap handled by</th>
                </tr>
              </thead>
              <tbody>
                {registry.pathways.map((p) => (
                  <tr key={p.name} className="border-b border-slate-100 align-top">
                    <td className="py-2 pr-2 font-semibold text-slate-700">{p.name}<p className="font-normal text-slate-500">{p.mechanism}</p></td>
                    <td className="py-2 px-2 text-slate-600">{p.level}</td>
                    <td className="py-2 px-2 text-slate-600">{p.driver}</td>
                    <td className="py-2 px-2 text-slate-600">{p.monetised}</td>
                    <td className="py-2 pl-2 text-slate-600">{p.overlap}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Effect sizes by scenario" id="effects">
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[11px] uppercase text-slate-500 border-b border-line">
                  <th className="py-2 pr-2 font-bold">Parameter</th>
                  <th className="py-2 px-2 font-bold">{SCENARIO_LABELS.conservative}</th>
                  <th className="py-2 px-2 font-bold">{SCENARIO_LABELS.reference}</th>
                  <th className="py-2 px-2 font-bold">{SCENARIO_LABELS.high}</th>
                  <th className="py-2 px-2 font-bold">{SCENARIO_LABELS.threshold}</th>
                  <th className="py-2 pl-2 font-bold">Sources</th>
                </tr>
              </thead>
              <tbody>
                {registry.parameters.map((p) => (
                  <tr key={p.name} className="border-b border-slate-100 align-top">
                    <td className="py-2 pr-2 text-slate-700">{p.name}<p className="text-slate-400">{p.unit}</p></td>
                    <td className="py-2 px-2 font-mono">{p.conservative}</td>
                    <td className="py-2 px-2 font-mono">{p.reference}</td>
                    <td className="py-2 px-2 font-mono">{p.high}</td>
                    <td className="py-2 px-2 font-mono">{p.threshold}</td>
                    <td className="py-2 pl-2 text-slate-600"><Sources ids={p.sources} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <p className="text-[11px] text-slate-400 mt-2">
            These are modelling scenarios, not pooled causal estimates. The conservative scenario keeps zero effects on mortality and growth, as the household trials found. Effect sizes can be changed under Inputs → 1. Programme and Evidence. The probabilistic analysis draws effect sizes from published confidence intervals, including slight harm where the intervals allow it, and correlates them because the studies overlap.
          </p>
        </Card>

        <Card title="Intervention types">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[11px] uppercase text-slate-500 border-b border-line">
                <th className="py-2 pr-2 font-bold">Intervention</th>
                <th className="py-2 px-2 font-bold">How it is modelled</th>
                <th className="py-2 pl-2 font-bold">Evidence</th>
              </tr>
            </thead>
            <tbody>
              {registry.interventions.map((v) => (
                <tr key={v.name} className="border-b border-slate-100 align-top">
                  <td className="py-2 pr-2 font-semibold text-slate-700">{v.name}</td>
                  <td className="py-2 px-2 text-slate-600">{v.modelled}</td>
                  <td className="py-2 pl-2 text-slate-600">{v.evidence}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-[11px] text-slate-400 mt-2">Effect estimates are not carried from one intervention type to another: household trials set the household diarrhoea effect; community-wide trials set the community effects; sewer estimates apply only to sewer connections.</p>
        </Card>

        <Card title={`What the revision changes: ${countryName}`}>
          <Decomposition inputs={inputs} countryName={countryName} />
        </Card>

        <Card title="Evidence registry">
          <div className="flex flex-wrap gap-2 mb-4" role="group" aria-label="Filter studies">
            {(['all', ...Object.keys(USE_LABELS)] as (Use | 'all')[]).map((u) => (
              <button
                key={u}
                onClick={() => setFilter(u)}
                aria-pressed={filter === u}
                className={`px-2.5 py-1 rounded border text-xs font-semibold ${filter === u ? 'bg-brand-primary text-white border-brand-primary' : 'border-slate-300 text-slate-600 hover:bg-slate-50'}`}
              >
                {u === 'all' ? `All (${registry.studies.length})` : USE_LABELS[u]}
              </button>
            ))}
          </div>
          <div className="space-y-3">
            {studies.map((s: Study) => (
              <article key={s.id} id={`study-${s.id}`} className="border border-line rounded-lg p-4 scroll-mt-4">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="font-bold text-brand-dark text-sm">
                    <a href={s.link} target="_blank" rel="noreferrer" className="hover:underline">{s.short}</a>
                  </h3>
                  <a href={s.link} target="_blank" rel="noreferrer" className="text-[11px] text-brand-primary underline">Open the document ↗</a>
                  <span className="text-[10px] font-bold uppercase text-slate-500">{s.evidenceType} · {USE_LABELS[s.use as Use]}</span>
                </div>
                <p className="text-[11px] text-slate-500 mt-1">{s.citation}</p>
                <dl className="grid grid-cols-1 md:grid-cols-[8rem_1fr] gap-x-3 gap-y-1 mt-2 text-xs">
                  <dt className="font-semibold text-slate-500">Design</dt><dd className="text-slate-700">{s.design}; {s.setting}</dd>
                  <dt className="font-semibold text-slate-500">Intervention</dt><dd className="text-slate-700">{s.intervention}</dd>
                  <dt className="font-semibold text-slate-500">Result</dt><dd className="text-slate-700">{s.estimate}</dd>
                  <dt className="font-semibold text-slate-500">In the model</dt><dd className="text-slate-700">{s.usedFor}</dd>
                  <dt className="font-semibold text-slate-500">Caveats</dt><dd className="text-slate-700">{s.caveats}</dd>
                </dl>
              </article>
            ))}
          </div>
        </Card>

        <Card title="Wider and intangible benefits (optional)" id="wider">
          <p className="text-sm text-slate-600 mb-3 max-w-4xl leading-relaxed">
            Every one of these has a money value in the tool, but none is in the total unless the user switches it on (Single Analysis, below the benefit-cost). Each carries a tier: <strong>evidence-based</strong> (effect and value both published), <strong>illustrative</strong> (one of them transferred from another setting or outcome) or <strong>hypothetical</strong> (assumption-driven, shown to indicate what the benefit could be worth and what research would settle it). Full write-up: <a className="text-brand-primary underline" href={`${REPO}WIDER_BENEFITS.md`} target="_blank" rel="noreferrer">WIDER_BENEFITS.md</a>.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[11px] uppercase text-slate-500 border-b border-line">
                  <th className="py-2 pr-2 font-bold">Benefit</th>
                  <th className="py-2 px-2 font-bold">Method and reasoning</th>
                  <th className="py-2 px-2 font-bold">Double counting</th>
                  <th className="py-2 pl-2 font-bold">Research that would settle it</th>
                </tr>
              </thead>
              <tbody>
                {WIDER_ITEMS.map((m) => (
                  <tr key={m.key} id={`wider-${m.key}`} className="border-b border-slate-100 align-top scroll-mt-4">
                    <td className="py-2 pr-2 font-semibold text-slate-700">
                      {m.label}
                      <p className="font-normal text-[10px] uppercase tracking-wide text-slate-500 mt-0.5">{TIER_LABELS[m.tier]}</p>
                      <p className="font-normal mt-0.5"><Sources ids={m.sources} /></p>
                    </td>
                    <td className="py-2 px-2 text-slate-600"><p className="text-slate-700">{m.method}</p><p className="mt-1">{m.rationale}</p><p className="mt-1"><span className="font-semibold text-slate-700">Varies by country: </span>{m.drivers}</p></td>
                    <td className="py-2 px-2 text-slate-600">{m.overlap}</td>
                    <td className="py-2 pl-2 text-slate-600">{m.research}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        <Card title="Research to turn illustrative and hypothetical benefits into evidence" id="research">
          <p className="text-sm text-slate-600 mb-3 max-w-4xl leading-relaxed">
            Ten of the twelve wider benefits are illustrative or hypothetical. Each line below is a study that would let it be moved up a tier. Priority reflects how much the item could move the results across the LDCs and how cheaply it could be measured; several could be answered by adding a short module to sanitation trials that are already running.
          </p>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="text-left text-[11px] uppercase text-slate-500 border-b border-line">
                  <th className="py-2 pr-2 font-bold">Benefit</th>
                  <th className="py-2 px-2 font-bold">Question and study</th>
                  <th className="py-2 px-2 font-bold">Measure</th>
                  <th className="py-2 pl-2 font-bold">Result that would upgrade it</th>
                </tr>
              </thead>
              <tbody>
                {WIDER_ITEMS.filter((m) => RESEARCH[m.key]).map((m) => {
                  const r = RESEARCH[m.key]!;
                  return (
                    <tr key={m.key} className="border-b border-slate-100 align-top">
                      <td className="py-2 pr-2 font-semibold text-slate-700">
                        {m.label}
                        <p className="font-normal text-[10px] uppercase tracking-wide text-slate-500 mt-0.5">{TIER_LABELS[m.tier]}</p>
                        <p className="font-normal mt-1"><span className="font-semibold">{r.priority} priority.</span> <span className="text-slate-500">{r.why}</span></p>
                      </td>
                      <td className="py-2 px-2 text-slate-600"><p className="text-slate-700 font-semibold">{r.question}</p><p className="mt-1">{r.design}</p></td>
                      <td className="py-2 px-2 text-slate-600">{r.measure}</td>
                      <td className="py-2 pl-2 text-slate-600">{r.upgrade}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <h3 className="font-bold text-brand-dark text-sm mt-5 mb-2">Studies that would move several items at once</h3>
          <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
            {RESEARCH_CROSS_CUTTING.map((c) => <li key={c}>{c}</li>)}
          </ul>
        </Card>

        <Card title="Not valued in money" id="unvalued">
          <table className="w-full text-xs">
            <thead>
              <tr className="text-left text-[11px] uppercase text-slate-500 border-b border-line">
                <th className="py-2 pr-2 font-bold">Benefit</th>
                <th className="py-2 px-2 font-bold">Evidence</th>
                <th className="py-2 pl-2 font-bold">Why not valued</th>
              </tr>
            </thead>
            <tbody>
              {registry.unmonetised.map((u) => (
                <tr key={u.item} className="border-b border-slate-100 align-top">
                  <td className="py-2 pr-2 text-slate-700">{u.item}</td>
                  <td className="py-2 px-2 text-slate-600">{u.status}{u.sources.length > 0 && <span> (<Sources ids={u.sources} />)</span>}</td>
                  <td className="py-2 pl-2 text-slate-600">{u.why}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card title="Data gaps">
          <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
            {registry.gaps.map((g) => <li key={g}>{g}</li>)}
          </ul>
          <p className="text-[11px] text-slate-400 mt-3">
            Results are national: there are no district data on coverage, use or functioning. {formatNumber(registry.studies.length)} studies are in the registry.
          </p>
        </Card>
      </div>
    </div>
  );
};
