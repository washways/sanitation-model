import { ModelInputs, SimulationStats, CostBreakdown, UncertaintyKey } from '../types';
import { normalCdf } from './stats';
import { calculateModelOutputs } from './calculations';
import { runBenefitCost } from './benefitCost';
import { activeParams, copyInputs, drawFactor } from './uncertainty';

const emptyBreakdown = (): CostBreakdown => ({
  healthCare: 0,
  productivity: 0,
  mortality: 0,
  childDeaths: 0,
  nutrition: 0,
  accessTime: 0,
  carbon: 0,
  choleraAndFunerals: 0,
  tourism: 0,
  wider: 0,
});

/**
 * Effect sizes are drawn with correlation: the diarrhoea, child-death and growth effects come from overlapping
 * studies and share mechanisms, so a world where one is large tends to have the others large too.
 * Gaussian copula with this correlation between each pair.
 */
export const EFFECT_CORRELATION = 0.5;
const CORRELATED_KEYS = new Set<UncertaintyKey>(['diarrhoeaEffect', 'hazGain', 'childMortalityReduction']);
const standardNormal = () => {
  const u = 1 - Math.random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * Math.random());
};

/**
 * Monte Carlo simulation. Each uncertain input is drawn from a triangular distribution over its range
 * (inputs.ranges), peaking at the current value; effect sizes are correlated (above), other inputs independent.
 * Ranges are WHO / WHO-CHOICE 95% intervals and published confidence intervals where available.
 * @param baseInputs The baseline model inputs
 * @param iterations Number of runs (default 500)
 */
export const runSimulation = (baseInputs: ModelInputs, iterations: number = 500, withBcr = false): SimulationStats => {
  const results: number[] = [];
  const ratios: number[] = [];
  const acc = emptyBreakdown();
  const params = activeParams(baseInputs);

  for (let i = 0; i < iterations; i++) {
    const sim = copyInputs(baseInputs);
    const shared = standardNormal();
    for (const p of params) {
      const range = baseInputs.ranges[p.key];
      const u = CORRELATED_KEYS.has(p.key)
        ? normalCdf(EFFECT_CORRELATION ** 0.5 * shared + (1 - EFFECT_CORRELATION) ** 0.5 * standardNormal())
        : Math.random();
      p.apply(sim, drawFactor(range.low, range.high, u));
    }
    const outputs = calculateModelOutputs(sim);
    results.push(outputs.totalCostUSD);
    for (const key of Object.keys(acc) as (keyof CostBreakdown)[]) {
      acc[key] += outputs.costsUSD[key];
    }
    if (withBcr) ratios.push(runBenefitCost(sim).ratio);
  }
  ratios.sort((a, b) => a - b);
  const bcr = withBcr && ratios.length
    ? {
        p5: ratios[Math.floor(ratios.length * 0.05)],
        median: ratios[Math.floor(ratios.length / 2)],
        p95: ratios[Math.floor(ratios.length * 0.95)],
        probabilityAbove1: ratios.filter((r) => r > 1).length / ratios.length,
      }
    : undefined;

  results.sort((a, b) => a - b);
  const mean = results.reduce((a, b) => a + b, 0) / results.length;
  const variance = results.reduce((a, b) => a + Math.pow(b - mean, 2), 0) / results.length;
  const meanBreakdown = Object.fromEntries(
    Object.entries(acc).map(([k, v]) => [k, v / iterations])
  ) as unknown as CostBreakdown;

  return {
    mean,
    meanBreakdown,
    median: results[Math.floor(results.length / 2)],
    p5: results[Math.floor(results.length * 0.05)],
    p95: results[Math.floor(results.length * 0.95)],
    stdDev: Math.sqrt(variance),
    iterations,
    distribution: results,
    bcr,
  };
};
