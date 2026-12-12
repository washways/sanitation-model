import { ModelInputs } from '../types';
import { calculateModelOutputs } from './calculations';

/**
 * Benefit-cost comparison: the yearly cost of bringing everyone up to the benchmark (capital spread over the
 * facility's life at the discount rate, plus programme delivery and upkeep) against the yearly losses avoided
 * (the headline total). Steady state: assumes everyone has been reached and all losses in the total are avoided.
 * - Basic: a latrine (or a slab upgrade) for everyone without at least basic sanitation.
 * - Safely managed: the same, plus safe emptying, transport and treatment or a sewer connection for everyone
 *   without safely managed sanitation.
 */
export interface BenefitCostResult {
  peopleUrban: number; // without at least basic (need a latrine)
  peopleRural: number;
  safeManagementPeopleUrban: number; // without safely managed (need safe management); 0 at the basic benchmark
  safeManagementPeopleRural: number;
  latrineUpfrontUSD: number;
  safeManagementUpfrontUSD: number;
  upfrontUSD: number; // capital + programme delivery, paid once
  annualCostUSD: number; // annualised capital + yearly upkeep
  annualUpkeepUSD: number;
  annualBenefitUSD: number;
  ratio: number; // benefit ÷ cost
  paybackYears: number | null; // upfront ÷ (benefit − upkeep); null if benefits never cover upkeep
  averageLifespan: number; // weighted by upfront cost
  paybackWithinLife: boolean;
}

/** Capital recovery factor: turns an upfront cost into an equal yearly amount over its life. */
const capitalRecovery = (rate: number, years: number) =>
  rate === 0 ? 1 / years : rate / (1 - Math.pow(1 + rate, -years));

export const runBenefitCost = (inputs: ModelInputs): BenefitCostResult => {
  const { investment: inv, health, access, macro } = inputs;
  const peopleUrban = health.population * access.urbanShare * inv.withoutBasicUrban;
  const peopleRural = health.population * (1 - access.urbanShare) * inv.withoutBasicRural;

  // People with an unimproved latrine need only an upgrade (a slab); the rest need a new latrine.
  const unitUrban = (1 - inv.upgradeShareUrban) * inv.capitalCostUrban + inv.upgradeShareUrban * inv.upgradeCostPerPerson;
  const unitRural = (1 - inv.upgradeShareRural) * inv.capitalCostRural + inv.upgradeShareRural * inv.upgradeCostPerPerson;
  const upfrontUrban = peopleUrban * unitUrban * (1 + inv.programmeShare);
  const upfrontRural = peopleRural * unitRural * (1 + inv.programmeShare);
  const latrineUpkeepUSD = (peopleUrban * unitUrban + peopleRural * unitRural) * inv.upkeepShare;
  const latrineAnnualUSD =
    upfrontUrban * capitalRecovery(macro.discountRate, Math.max(1, inv.lifespanUrban)) +
    upfrontRural * capitalRecovery(macro.discountRate, Math.max(1, inv.lifespanRural)) +
    latrineUpkeepUSD;

  // Safe management on top of the latrine, for everyone without safely managed sanitation.
  const safelyManaged = macro.benchmark === 'safelyManaged';
  const safeManagementPeopleUrban = safelyManaged ? health.population * access.urbanShare * inv.withoutSafelyManagedUrban : 0;
  const safeManagementPeopleRural = safelyManaged ? health.population * (1 - access.urbanShare) * inv.withoutSafelyManagedRural : 0;
  const safeManagementCapital =
    safeManagementPeopleUrban * inv.safeManagementCostUrban + safeManagementPeopleRural * inv.safeManagementCostRural;
  const safeManagementUpfrontUSD = safeManagementCapital * (1 + inv.programmeShare);
  const safeManagementUpkeepUSD = safeManagementCapital * inv.safeManagementUpkeepShare;
  const safeManagementAnnualUSD =
    safeManagementUpfrontUSD * capitalRecovery(macro.discountRate, Math.max(1, inv.safeManagementLifespan)) +
    safeManagementUpkeepUSD;

  const annualUpkeepUSD = latrineUpkeepUSD + safeManagementUpkeepUSD;
  const annualCostUSD = latrineAnnualUSD + safeManagementAnnualUSD;
  const annualBenefitUSD = calculateModelOutputs(inputs).totalCostUSD;
  const latrineUpfrontUSD = upfrontUrban + upfrontRural;
  const upfrontUSD = latrineUpfrontUSD + safeManagementUpfrontUSD;
  const net = annualBenefitUSD - annualUpkeepUSD;
  const paybackYears = net > 0 ? upfrontUSD / net : null;
  // Average life weighted by the money spent on each part.
  const lifeWeighted =
    upfrontUrban * inv.lifespanUrban + upfrontRural * inv.lifespanRural + safeManagementUpfrontUSD * inv.safeManagementLifespan;
  const averageLifespan = upfrontUSD > 0 ? lifeWeighted / upfrontUSD : inv.lifespanRural;

  return {
    peopleUrban,
    peopleRural,
    safeManagementPeopleUrban,
    safeManagementPeopleRural,
    latrineUpfrontUSD,
    safeManagementUpfrontUSD,
    upfrontUSD,
    annualCostUSD,
    annualUpkeepUSD,
    annualBenefitUSD,
    ratio: annualCostUSD > 0 ? annualBenefitUSD / annualCostUSD : 0,
    paybackYears,
    averageLifespan,
    paybackWithinLife: paybackYears !== null && paybackYears <= averageLifespan,
  };
};
