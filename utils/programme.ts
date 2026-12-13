import { CoverageSpread, Delivery, DoseResponse, ModelInputs, ProgrammeInputs, ScenarioEffects, ScenarioKey } from '../types';

/**
 * Programme and coverage logic (v3.0.0). See EVIDENCE.md and ASSUMPTIONS.md.
 *
 * Two kinds of effect:
 * - Household effects (diarrhoea and its deaths): WHO 2026 burden × the share the benchmark removes, scaled by how much
 *   of the gap the programme closes (uptake × share improved × performance).
 * - Community effects (all-cause child deaths, child growth): depend on community coverage, through a dose-response
 *   curve f(coverage) with f(0) = 0 and f(1) = 1. Everyone in the community gains, including households that already
 *   had a toilet. Effect sizes are set by the evidence scenario at full (zero to universal) coverage.
 */

/**
 * Use and functioning typical of the trials behind the effect estimates. The relative risks already reflect
 * real-world use in those studies, so performance is measured against these: equal values change nothing.
 */
export const REFERENCE_USE = 0.85;
export const REFERENCE_FUNCTIONALITY = 0.9;
/** Share of basic facilities that are flush or pour-flush (Hutton & Varughese 2016 technology mix): need water. */
const FLUSH_SHARE_BASIC = 0.5;
/** Climate-resilient design: extra share of facilities still working after floods and droughts (exploratory). */
export const CLIMATE_FUNCTIONALITY_GAIN = 0.05;

export const isSafelyManaged = (inputs: ModelInputs) => inputs.macro.benchmark === 'safelyManaged';

/** Programme settings each delivery mode starts from (all editable). */
export const DELIVERY_PRESETS: Record<Delivery, Pick<ProgrammeInputs, 'uptake' | 'improvedShare' | 'useRate'>> = {
  household: { uptake: 0.5, improvedShare: 1, useRate: 0.8 },
  communityODF: { uptake: 0.9, improvedShare: 0.6, useRate: 0.85 },
  full: { uptake: 1, improvedShare: 1, useRate: REFERENCE_USE },
};

export const DELIVERY_LABELS: Record<Delivery, string> = {
  household: 'Household latrines',
  communityODF: 'Community-wide ODF',
  full: 'Improved basic for everyone',
};

export const SCENARIO_LABELS: Record<ScenarioKey, string> = {
  conservative: 'Conservative',
  reference: 'Reference',
  high: 'Higher impact',
  threshold: 'Coverage threshold',
};

export const DOSE_RESPONSE_LABELS: Record<DoseResponse, string> = {
  threshold: 'Threshold (gain between 50% and 75%)',
  sigmoid: 'S-curve (centred at 50%)',
  linear: 'Linear',
  concave: 'Concave (early gains largest)',
};

export const COVERAGE_SPREAD_LABELS: Record<CoverageSpread, string> = {
  none: 'Same in every community (national average)',
  moderate: 'Moderate variation between communities',
  wide: 'Wide variation (many communities near 0% or 100%)',
};
/** Beta distribution concentration (a + b) for each spread; lower = more variation. */
const SPREAD_CONCENTRATION: Record<Exclude<CoverageSpread, 'none'>, number> = { moderate: 6, wide: 2 };

/**
 * Threshold: no community effect below 50% coverage, rising linearly to the full effect at 75% (Cameron et al. 2022:
 * +0.26 SD at 50–74%, +0.22 at 75–100%, nothing below 50%). S-curve: logistic centred at 50%, rescaled to 0–1.
 */
const THRESHOLD_START = 0.5;
const THRESHOLD_END = 0.75;
const SIGMOID_MIDPOINT = 0.5;
const SIGMOID_STEEPNESS = 8;
const logistic = (x: number) => 1 / (1 + Math.exp(-SIGMOID_STEEPNESS * (x - SIGMOID_MIDPOINT)));

export const doseResponse = (shape: DoseResponse, coverage: number): number => {
  const c = Math.min(Math.max(coverage, 0), 1);
  if (shape === 'linear') return c;
  if (shape === 'concave') return 1 - (1 - c) * (1 - c);
  if (shape === 'threshold') return Math.min(1, Math.max(0, (c - THRESHOLD_START) / (THRESHOLD_END - THRESHOLD_START)));
  const lo = logistic(0);
  const hi = logistic(1);
  return (logistic(c) - lo) / (hi - lo);
};

/**
 * Community coverage levels around a national mean, with weights (beta distribution on a 100-point grid).
 * Communities keep their rank: each community's gain is worked out from its own starting coverage.
 */
const GRID = 100;
export const coverageDistribution = (mean: number, spread: CoverageSpread): { c: number; w: number }[] => {
  const m = Math.min(Math.max(mean, 0.001), 0.999);
  if (spread === 'none') return [{ c: m, w: 1 }];
  const k = SPREAD_CONCENTRATION[spread];
  const a = m * k;
  const b = (1 - m) * k;
  const points = Array.from({ length: GRID }, (_, i) => {
    const c = (i + 0.5) / GRID;
    return { c, w: Math.exp((a - 1) * Math.log(c) + (b - 1) * Math.log(1 - c)) };
  });
  const total = points.reduce((s, p) => s + p.w, 0);
  // Rescale coverage so the weighted mean is exactly the national mean (the grid shifts it slightly).
  const gridMean = points.reduce((s, p) => s + p.c * p.w, 0) / total;
  return points.map((p) => ({ c: Math.min(1, p.c * (m / gridMean)), w: p.w / total }));
};

/** Functioning share, with the climate-resilient gain. */
const functioning = (p: ProgrammeInputs) =>
  Math.min(1, p.functionality + (p.climateResilient ? CLIMATE_FUNCTIONALITY_GAIN : 0));

/** Share of facilities that need water: pour-flush and septic (basic), sewer connections (safely managed). */
const flushShare = (inputs: ModelInputs) =>
  isSafelyManaged(inputs)
    ? inputs.programme.sewerShare + (1 - inputs.programme.sewerShare) * FLUSH_SHARE_BASIC
    : FLUSH_SHARE_BASIC;

/**
 * Performance relative to the trials: use × functioning × water reliability for flush systems, against the
 * reference use and functioning. Capped at 1: better than trial conditions is not assumed to add benefit.
 */
export const performance = (inputs: ModelInputs): number => {
  const p = inputs.programme;
  const water = 1 - flushShare(inputs) * (1 - p.waterReliability);
  return Math.min(1, (p.useRate * functioning(p) * water) / (REFERENCE_USE * REFERENCE_FUNCTIONALITY));
};

export interface ProgrammeEffect {
  household: number; // 0-1 of the benchmark's household (diarrhoea) gain achieved
  coverageBefore: number;
  coverageAfter: number;
  community: number; // 0-1 of the full community effect achieved
  timeShare: number; // 0-1 of open-defecation and sharing time saved
}

/**
 * What the programme achieves. `asLoss` = the full counterfactual (everyone reached, trial-level performance),
 * used for the cost of poor sanitation; otherwise the programme as specified, used for the benefit-cost.
 */
export const programmeEffect = (inputs: ModelInputs, asLoss: boolean): ProgrammeEffect => {
  const p = inputs.programme;
  const sm = isSafelyManaged(inputs);
  // Safely managed: everyone without it is served; delivery applies only to basic programmes.
  const uptake = asLoss || sm ? 1 : Math.min(Math.max(p.uptake, 0), 1);
  const improved = asLoss || sm ? 1 : Math.min(Math.max(p.improvedShare, 0), 1);
  const perf = asLoss ? 1 : performance(inputs);
  const c0 = Math.min(Math.max(p.baselineCoverage, 0), 1);
  // Community coverage counts improved facilities (basic or shared): unimproved pits and open defecation keep
  // contaminating the surroundings (WHO's burden model also treats unimproved facilities as unsafe).
  // Each community moves from its own coverage; the programme reaches the same share of the uncovered everywhere.
  const gain = uptake * improved;
  const community = coverageDistribution(c0, p.coverageSpread ?? 'moderate').reduce((sum, { c, w }) => {
    const after = c + (1 - c) * gain;
    return sum + w * Math.max(0, doseResponse(p.doseResponse, after * perf) - doseResponse(p.doseResponse, c * perf));
  }, 0);
  return {
    household: gain * perf,
    coverageBefore: c0 * perf,
    coverageAfter: (c0 + (1 - c0) * gain) * perf,
    community,
    timeShare: uptake * perf,
  };
};

export const scenarioEffects = (inputs: ModelInputs, key: ScenarioKey = inputs.programme.scenario): ScenarioEffects =>
  inputs.effects[key];

/** The same inputs under another evidence scenario. */
export const withScenario = (inputs: ModelInputs, key: ScenarioKey): ModelInputs => ({
  ...inputs,
  programme: { ...inputs.programme, scenario: key },
});
