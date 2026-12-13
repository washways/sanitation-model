import { ModelInputs, ScenarioKey } from '../types';
import { calculateProgrammeOutputs } from './calculations';
import { isSafelyManaged, withScenario } from './programme';

/**
 * Lifecycle benefit-cost of the programme (v3.0.0).
 * - Building is spread evenly over the rollout years; each year's facilities start giving benefits the year after.
 * - Facilities are renewed at the end of their life within the appraisal period; what is left of their life at the
 *   end is credited (residual value).
 * - Yearly upkeep (operation and capital maintenance) on everything built; pit or tank emptying, transport and
 *   treatment for people on safely managed onsite sanitation.
 * - Benefits are the programme's yearly benefits once fully rolled out (calculateProgrammeOutputs), phased in.
 * Everything is discounted to today at the discount rate. Basic: a latrine (or a slab upgrade) for the people the
 * programme reaches. Safely managed: the same for everyone without basic, plus a sewer connection or emptying and
 * treatment for everyone without safely managed sanitation.
 */
export interface BenefitCostResult {
  peopleUrban: number; // reached with a latrine or upgrade
  peopleRural: number;
  safeManagementPeopleUrban: number; // reached with safe management; 0 at the basic benchmark
  safeManagementPeopleRural: number;
  latrineUpfrontUSD: number; // first-round building cost
  safeManagementUpfrontUSD: number;
  upfrontUSD: number;
  pvCapitalUSD: number; // first round, discounted
  pvRenewalUSD: number; // renewals at end of life, less residual value
  pvUpkeepUSD: number;
  pvEmptyingUSD: number;
  pvCostUSD: number;
  pvBenefitUSD: number;
  npvUSD: number;
  ratio: number; // pvBenefit ÷ pvCost
  annualCostUSD: number; // equivalent yearly cost over the period
  annualUpkeepUSD: number; // once fully built
  annualBenefitUSD: number; // once fully rolled out
  paybackYears: number | null; // first year cumulative (undiscounted) benefits cover cumulative costs; null if not within the period
  horizonYears: number;
  averageLifespan: number; // weighted by upfront cost
  paybackWithinLife: boolean; // within the appraisal period
}

/**
 * Extra building cost for climate-resilient design (raised, lined or sealed pits, flood-proof superstructures).
 * WHO's 2026 climate and health appraisal treats climate-proofing as about a tenth of basic sanitation costs
 * (secondary reporting; the report's tables were not read). Exploratory.
 */
export const CLIMATE_COST_UPLIFT = 0.1;

interface Asset {
  capital: number; // first-round cost, spread over the rollout
  life: number;
  upkeepShare: number;
}

const discount = (rate: number, year: number) => 1 / Math.pow(1 + rate, year);

export const runBenefitCost = (inputs: ModelInputs): BenefitCostResult => {
  const { investment: inv, health, access, macro, programme: prog } = inputs;
  const sm = isSafelyManaged(inputs);
  const r = macro.discountRate;
  const H = Math.max(1, Math.round(prog.horizonYears));
  const R = Math.min(H, Math.max(1, Math.round(prog.rolloutYears)));
  const reach = sm ? 1 : Math.min(Math.max(prog.uptake, 0), 1);
  const climate = prog.climateResilient ? 1 + CLIMATE_COST_UPLIFT : 1;

  const peopleUrban = health.population * access.urbanShare * inv.withoutBasicUrban * reach;
  const peopleRural = health.population * (1 - access.urbanShare) * inv.withoutBasicRural * reach;
  // People with an unimproved latrine need only an upgrade (a slab); the rest need a new latrine.
  const unitUrban = (1 - inv.upgradeShareUrban) * inv.capitalCostUrban + inv.upgradeShareUrban * inv.upgradeCostPerPerson;
  const unitRural = (1 - inv.upgradeShareRural) * inv.capitalCostRural + inv.upgradeShareRural * inv.upgradeCostPerPerson;
  const delivery = 1 + inv.programmeShare;
  const latrineUrban = peopleUrban * unitUrban * delivery * climate;
  const latrineRural = peopleRural * unitRural * delivery * climate;

  const smUrban = sm ? health.population * access.urbanShare * inv.withoutSafelyManagedUrban : 0;
  const smRural = sm ? health.population * (1 - access.urbanShare) * inv.withoutSafelyManagedRural : 0;
  const s = prog.sewerShare;
  const smCostUrban = s * inv.sewerCostUrban + (1 - s) * inv.onsiteCostUrban;
  const smCostRural = s * inv.sewerCostRural + (1 - s) * inv.onsiteCostRural;
  const safeManagementUpfrontUSD = (smUrban * smCostUrban + smRural * smCostRural) * delivery * climate;

  const assets: Asset[] = [
    { capital: latrineUrban, life: inv.lifespanUrban, upkeepShare: inv.upkeepShare },
    { capital: latrineRural, life: inv.lifespanRural, upkeepShare: inv.upkeepShare },
    { capital: safeManagementUpfrontUSD, life: inv.safeManagementLifespan, upkeepShare: inv.safeManagementUpkeepShare },
  ].filter((a) => a.capital > 0);

  const annualBenefitUSD = calculateProgrammeOutputs(inputs).totalCostUSD;
  const emptyingPerYear = sm ? (smUrban + smRural) * (1 - s) * prog.emptyingCostPerPerson : 0;
  const annualUpkeepUSD = assets.reduce((sum, a) => sum + a.capital * a.upkeepShare, 0) + emptyingPerYear;

  // Year-by-year flows (year 0 = first building year). Undiscounted totals give the payback year.
  let pvCapitalUSD = 0, pvRenewalUSD = 0, pvUpkeepUSD = 0, pvEmptyingUSD = 0, pvBenefitUSD = 0;
  let cumBenefit = 0, cumCost = 0;
  let paybackYears: number | null = null;
  for (let t = 0; t <= H; t++) {
    const d = discount(r, t);
    let cost = 0;
    for (const a of assets) {
      const tranche = a.capital / R;
      const life = Math.max(1, Math.round(a.life));
      for (let k = 0; k < R; k++) {
        if (t === k) { pvCapitalUSD += tranche * d; cost += tranche; }
        else if (t > k && (t - k) % life === 0 && t < H) { pvRenewalUSD += tranche * d; cost += tranche; }
      }
      if (t >= 1) {
        const builtShare = Math.min(1, t / R);
        const upkeep = a.capital * a.upkeepShare * builtShare;
        pvUpkeepUSD += upkeep * d;
        cost += upkeep;
      }
    }
    if (t >= 1) {
      const servedShare = Math.min(1, t / R);
      const emptying = emptyingPerYear * servedShare;
      pvEmptyingUSD += emptying * d;
      const benefit = annualBenefitUSD * servedShare;
      pvBenefitUSD += benefit * d;
      cost += emptying;
      cumBenefit += benefit;
    }
    cumCost += cost;
    if (paybackYears === null && t >= 1 && cumBenefit >= cumCost) paybackYears = t;
  }
  // Residual value: the unused part of each tranche's current life at the end of the period.
  let residual = 0;
  for (const a of assets) {
    const life = Math.max(1, Math.round(a.life));
    for (let k = 0; k < R; k++) {
      // age 0 means the life ended exactly at the end of the period (no renewal then): nothing left.
      const age = (H - k) % life;
      if (age > 0) residual += (a.capital / R) * (1 - age / life);
    }
  }
  pvRenewalUSD -= residual * discount(r, H);

  const pvCostUSD = pvCapitalUSD + pvRenewalUSD + pvUpkeepUSD + pvEmptyingUSD;
  const crf = r === 0 ? 1 / H : r / (1 - Math.pow(1 + r, -H));
  const latrineUpfrontUSD = latrineUrban + latrineRural;
  const upfrontUSD = latrineUpfrontUSD + safeManagementUpfrontUSD;
  const lifeWeighted = assets.reduce((sum, a) => sum + a.capital * a.life, 0);

  return {
    peopleUrban,
    peopleRural,
    safeManagementPeopleUrban: smUrban,
    safeManagementPeopleRural: smRural,
    latrineUpfrontUSD,
    safeManagementUpfrontUSD,
    upfrontUSD,
    pvCapitalUSD,
    pvRenewalUSD,
    pvUpkeepUSD,
    pvEmptyingUSD,
    pvCostUSD,
    pvBenefitUSD,
    npvUSD: pvBenefitUSD - pvCostUSD,
    ratio: pvCostUSD > 0 ? pvBenefitUSD / pvCostUSD : 0,
    annualCostUSD: pvCostUSD * crf,
    annualUpkeepUSD,
    annualBenefitUSD,
    paybackYears,
    horizonYears: H,
    averageLifespan: upfrontUSD > 0 ? lifeWeighted / upfrontUSD : inv.lifespanRural,
    paybackWithinLife: paybackYears !== null,
  };
};

export const SCENARIO_KEYS: ScenarioKey[] = ['conservative', 'reference', 'high', 'threshold'];

/** The benefit-cost under each evidence scenario. */
export const runBenefitCostScenarios = (inputs: ModelInputs): Record<ScenarioKey, BenefitCostResult> =>
  Object.fromEntries(SCENARIO_KEYS.map((k) => [k, runBenefitCost(withScenario(inputs, k))])) as Record<ScenarioKey, BenefitCostResult>;
