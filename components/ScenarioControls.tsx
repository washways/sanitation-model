import React from 'react';
import { Benchmark, ModelInputs, ScenarioKey } from '../types';
import { SCENARIO_EFFECTS } from '../constants';
import { SCENARIO_KEYS } from '../utils/benefitCost';
import { SCENARIO_LABELS } from '../utils/programme';
import { formatCurrency, formatNumber } from '../utils/calculations';

/** Diarrhoea reduction (%) behind a scenario's multiplier (multiplier = reduction ÷ WHO's 21% for basic). */
const diarrhoeaCut = (k: ScenarioKey) => Math.round(SCENARIO_EFFECTS[k].diarrhoeaMorbidity * 21);
const deathCut = (k: ScenarioKey) => Math.round((1 - SCENARIO_EFFECTS[k].childMortalityOR) * 100);
const growth = (k: ScenarioKey) => SCENARIO_EFFECTS[k].hazGain.toFixed(2);

/** One plain sentence per scenario, numbers taken from SCENARIO_EFFECTS. */
const scenarioSentence = (k: ScenarioKey): string => {
  if (k === 'conservative') return `What household trials found: diarrhoea ${diarrhoeaCut(k)}% lower, no change in child deaths or growth.`;
  if (k === 'threshold') return `As Reference, but children grow more (+${growth(k)} SD) once most of a community has toilets.`;
  const lead = k === 'high' ? 'The upper end of the studies' : 'The middle of the evidence';
  return `${lead}: diarrhoea ${diarrhoeaCut(k)}% lower; where the whole community has toilets, child deaths ${deathCut(k)}% lower and children taller (+${growth(k)} SD).`;
};

interface Props {
  inputs: ModelInputs;
  onUpdate: (inputs: ModelInputs) => void;
  otherTotal: number;
  scenarioTotals: Record<ScenarioKey, number>;
  onOpenEvidence?: (anchor: string) => void;
}

/** Benchmark and evidence-scenario switches, shown right above the cost chart. */
export const ScenarioControls: React.FC<Props> = ({ inputs, onUpdate, otherTotal, scenarioTotals, onOpenEvidence }) => {
  const benchmark = inputs.macro.benchmark;
  const scenario = inputs.programme.scenario;
  const setBenchmark = (b: Benchmark) => onUpdate({ ...inputs, macro: { ...inputs.macro, benchmark: b } });
  const setScenario = (k: ScenarioKey) => onUpdate({ ...inputs, programme: { ...inputs.programme, scenario: k } });

  return (
    <div className="space-y-3 mb-4">
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="text-[11px] font-bold text-slate-500 uppercase">Compared with everyone having</p>
          <div className="flex rounded-lg border border-slate-300 overflow-hidden" role="group" aria-label="Benchmark">
            {(['basic', 'safelyManaged'] as Benchmark[]).map((b) => (
              <button
                key={b}
                onClick={() => setBenchmark(b)}
                aria-pressed={benchmark === b}
                className={`px-3 py-1.5 text-xs font-bold ${benchmark === b ? 'bg-brand-primary text-white' : 'text-slate-600 hover:bg-slate-50'}`}
              >
                {b === 'basic' ? 'Basic' : 'Safely managed'}
              </button>
            ))}
          </div>
        </div>
        <p className="text-[11px] text-slate-500 mt-1">
          {benchmark === 'basic'
            ? `A private improved toilet. Counts ${formatNumber(inputs.health.basicShareOfSanitationBurden * 100)}% of WHO's sanitation-related diarrhoea burden.`
            : 'Waste also safely emptied and treated. Counts all of WHO\'s sanitation-related diarrhoea burden.'}
          {' '}{benchmark === 'basic' ? 'Safely managed' : 'Basic'}: {formatCurrency(otherTotal)} a year.
        </p>
      </div>

      <div>
        <p className="text-[11px] font-bold text-slate-500 uppercase">How much do toilets improve health?</p>
        <p className="text-[11px] text-slate-500">Studies disagree, so pick a scenario.</p>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 mt-1.5" role="group" aria-label="Evidence scenario">
          {SCENARIO_KEYS.map((k) => (
            <button
              key={k}
              onClick={() => setScenario(k)}
              aria-pressed={scenario === k}
              className={`rounded-lg border px-2 py-1.5 text-left ${scenario === k ? 'border-brand-primary bg-brand-primary text-white' : 'border-slate-300 text-slate-700 hover:bg-slate-50'}`}
            >
              <span className="block text-[11px] font-bold leading-tight">{SCENARIO_LABELS[k]}</span>
              <span className="block font-mono text-xs">{formatCurrency(scenarioTotals[k])}</span>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-slate-600 mt-1.5">
          <span className="font-semibold">{SCENARIO_LABELS[scenario]}.</span> {scenarioSentence(scenario)}
          {onOpenEvidence && (
            <>
              {' '}
              <button onClick={() => onOpenEvidence('effects')} className="text-brand-primary font-semibold hover:underline">Evidence</button>
            </>
          )}
        </p>
      </div>
    </div>
  );
};
