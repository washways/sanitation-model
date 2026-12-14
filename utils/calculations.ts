import { ModelInputs, ModelOutputs, CostBreakdown, ExtendedCostKey } from '../types';
import { programmeEffect, scenarioEffects } from './programme';
import { oddsToRiskRatio, stuntingAfterShift } from './stats';
import { computeWider } from './wider';
import { OD_EMISSIONS } from '../constants';

/**
 * Counterfactual: the costs are what the country loses each year because people do not have at least basic
 * sanitation (benchmark 'basic', the default) or safely managed sanitation (benchmark 'safelyManaged').
 * Health losses start from WHO's country estimates (WHO 2026), which measure the sanitation burden against basic
 * sanitation connected to a sewer. At the basic benchmark only the part of that burden that moving everyone up to
 * basic would remove is counted (basicShareOfSanitationBurden); at the safely managed benchmark, the basic part plus
 * the extra part a sewer removes (all of it for sewerage, `onsiteSafeEffect` of it for safely managed onsite).
 * v3.0.0 adds community pathways (all-cause child deaths, child growth) through a coverage dose-response, and the
 * evidence scenario. See ASSUMPTIONS.md and EVIDENCE.md.
 */

/** Share of all diarrhoea counted as avoidable at the chosen benchmark. */
export const sanitationShare = (inputs: ModelInputs): number => {
  const { health, programme } = inputs;
  if (inputs.macro.benchmark !== 'safelyManaged') return health.attributionToSanitation * health.basicShareOfSanitationBurden;
  const beyondBasic = programme.sewerShare + (1 - programme.sewerShare) * programme.onsiteSafeEffect;
  const basic = health.basicShareOfSanitationBurden;
  return health.attributionToSanitation * (basic + (1 - basic) * beyondBasic);
};

/** WHO standard life expectancy at birth used for years of life lost (about 92). */
export const STANDARD_LIFE_EXPECTANCY = 92;

// Working life used for lost earnings.
const WORK_START_AGE = 15;
const WORK_END_AGE = 65; // exclusive: last working year is 64
// Most under-5 diarrhoea deaths happen in the first two years of life.
export const AGE_AT_DEATH_UNDER5 = 1;
// Admissions for diarrhoea or cholera: share of treated cases admitted.
const SHARE_ADMITTED = 0.1;
const DAYS_LOST_PER_EPISODE = 2;

/**
 * Present value, at the age of death, of the GDP per person a person would have produced over the rest of
 * their working life (ages 15-64). Human capital approach, valued by age at death.
 */
export const humanCapitalPerDeath = (gdpPerCapita: number, discountRate: number, ageAtDeath: number): number => {
  let value = 0;
  for (let age = Math.max(WORK_START_AGE, Math.ceil(ageAtDeath)); age < WORK_END_AGE; age++) {
    value += gdpPerCapita / Math.pow(1 + discountRate, age - ageAtDeath);
  }
  return value;
};

/**
 * Value of a statistical life, Robinson, Hammitt & O'Keeffe (2019) reference case: the US VSL (160 × US income)
 * transferred with an income elasticity (1.5), never below 20 × income per person.
 */
export const valueOfStatisticalLife = (gdpPerCapita: number, usGdpPerCapita: number, elasticity: number): number => {
  const transferred = 160 * usGdpPerCapita * Math.pow(gdpPerCapita / usGdpPerCapita, elasticity);
  return Math.max(20 * gdpPerCapita, transferred);
};

/**
 * Present value of the future earnings lost by one stunted child (incidence-based human capital approach).
 * Earnings start at 15 and last 40 years, grow in real terms, and are discounted to today.
 */
const stuntingLossPerChild = (annualWage: number, wageLossPercent: number, discountRate: number, wageGrowth: number): number => {
  const annualLoss = annualWage * wageLossPercent;
  let npv = 0;
  for (let t = WORK_START_AGE; t < WORK_START_AGE + 40; t++) {
    npv += (annualLoss * Math.pow(1 + wageGrowth, t)) / Math.pow(1 + discountRate, t);
  }
  return npv;
};

/**
 * The cost of poor sanitation: what is lost each year against the benchmark, with everyone reached at trial-level
 * performance. Under the selected evidence scenario.
 */
export const calculateModelOutputs = (inputs: ModelInputs): ModelOutputs => computeOutputs(inputs, true);

/** The yearly benefits of the programme as specified (delivery, uptake, use, functioning), once fully rolled out. */
export const calculateProgrammeOutputs = (inputs: ModelInputs): ModelOutputs => computeOutputs(inputs, false);

const computeOutputs = (inputs: ModelInputs, asLoss: boolean): ModelOutputs => {
  const { macro, health, nutrition, access, carbon, other } = inputs;
  const dailyWage = macro.hourlyWage * 8;
  const effects = scenarioEffects(inputs);
  const prog = programmeEffect(inputs, asLoss);
  const share = sanitationShare(inputs);
  // Household (diarrhoea) pathway: share of all diarrhoea avoided.
  const caseShare = share * prog.household * effects.diarrhoeaMorbidity;
  const deathShare = share * prog.household * effects.diarrhoeaMortality;

  // --- 1. Health care ---
  const populationUnder5 = health.population * health.under5Share;
  const totalDiarrheaCases =
    (health.diarrheaIncidenceUnder5 * populationUnder5) +
    (health.diarrheaIncidenceOver5 * (health.population - populationUnder5));
  const attributableCases = totalDiarrheaCases * caseShare;
  const treatedCases = attributableCases * health.treatmentSeekingRate;
  const averageTreatmentCost = (health.costOutpatient * (1 - SHARE_ADMITTED)) + (health.costInpatient * SHARE_ADMITTED);
  const healthCareCostUSD = treatedCases * averageTreatmentCost;

  // --- 2. Days lost to illness (the sick person, or a carer for a child), adult time at 50% of the wage ---
  const productivityCostUSD = attributableCases * DAYS_LOST_PER_EPISODE * dailyWage * access.valueOfTimeAdult;

  // --- 3. Diarrhoea deaths (household pathway) ---
  const deathsUnder5 = health.diarrheaDeathsUnder5 * deathShare;
  const deathsOver5 = health.diarrheaDeathsOver5 * deathShare;
  const attributableDeaths = deathsUnder5 + deathsOver5;
  const hcUnder5 = humanCapitalPerDeath(macro.gdpPerCapita, macro.discountRate, AGE_AT_DEATH_UNDER5);
  const vslPerDeathUSD = valueOfStatisticalLife(macro.gdpPerCapita, macro.usGdpPerCapita, macro.vslIncomeElasticity);
  const mortalityHumanCapitalUSD =
    deathsUnder5 * hcUnder5 +
    deathsOver5 * humanCapitalPerDeath(macro.gdpPerCapita, macro.discountRate, health.ageAtDeathOver5);
  const mortalityVslUSD = attributableDeaths * vslPerDeathUSD;
  // DALY method: healthy years lost to death and illness, each valued at a multiple of GDP per person.
  // Years of life lost follow the death share and years lived with illness the case share. YLL are worked out
  // from deaths (standard life expectancy); the rest of WHO's DALYs are illness.
  const yll =
    health.diarrheaDeathsUnder5 * (STANDARD_LIFE_EXPECTANCY - AGE_AT_DEATH_UNDER5) +
    health.diarrheaDeathsOver5 * Math.max(0, STANDARD_LIFE_EXPECTANCY - health.ageAtDeathOver5);
  const yld = Math.max(0, health.diarrheaDalys - yll);
  const attributableDalys = Math.min(health.diarrheaDalys, yll) * deathShare + yld * caseShare;
  const dalyValue = macro.dalyValueMultiple * macro.gdpPerCapita;
  const mortalityDalyUSD = attributableDalys * dalyValue;
  const valueDeaths = (hc: number, vsl: number, daly: number) =>
    macro.mortalityMethod === 'vsl' ? vsl : macro.mortalityMethod === 'daly' ? daly : hc;
  const mortalityCostUSD = valueDeaths(mortalityHumanCapitalUSD, mortalityVslUSD, mortalityDalyUSD);

  // --- 3b. Other child deaths (community pathway) ---
  // All-cause under-5 deaths avoided by community coverage; it includes diarrhoea deaths, so only the part above
  // the diarrhoea deaths already counted is added (never the sum).
  const annualCohort = populationUnder5 / 5;
  const baselineRisk = Math.min(0.5, Math.max(0, health.under5MortalityRate / 1000));
  const under5DeathsAll = annualCohort * baselineRisk;
  const riskRatio = oddsToRiskRatio(effects.childMortalityOR, baselineRisk);
  const childDeathsAllCause = under5DeathsAll * (1 - riskRatio) * prog.community;
  // Reconciling all-cause with cause-specific deaths: when the all-cause estimate is larger, the excess is added;
  // when it shows harm (odds ratio above 1, only in the uncertainty analysis), under-5 deaths net out to it.
  const childDeathsExtra = childDeathsAllCause >= deathsUnder5
    ? childDeathsAllCause - deathsUnder5
    : childDeathsAllCause < 0 ? childDeathsAllCause - deathsUnder5 : 0;
  const childDeathsHumanCapitalUSD = childDeathsExtra * hcUnder5;
  const childDeathsVslUSD = childDeathsExtra * vslPerDeathUSD;
  const childDeathsDalyUSD = childDeathsExtra * (STANDARD_LIFE_EXPECTANCY - AGE_AT_DEATH_UNDER5) * dalyValue;
  const childDeathsCostUSD = valueDeaths(childDeathsHumanCapitalUSD, childDeathsVslUSD, childDeathsDalyUSD);

  // --- 4. Child growth (community pathway) ---
  // Height-for-age gain from community coverage, converted to stunting with a normal distribution, valued as the
  // future earnings a stunted child loses. Survivors only: deaths are valued separately.
  const hazGain = effects.hazGain * prog.community;
  const stuntingAfter = stuntingAfterShift(nutrition.stuntingPrevalence, hazGain, nutrition.hazSD);
  // Each year's birth cohort grows up with the coverage reached; negative if growth were harmed (uncertainty only).
  const stuntingAvoidedPerYear = annualCohort * (nutrition.stuntingPrevalence - stuntingAfter);
  const nutritionCostUSD = stuntingAvoidedPerYear *
    stuntingLossPerChild(dailyWage * macro.workingDaysPerYear, nutrition.wageLossPercent, macro.discountRate, nutrition.realWageGrowth);

  // --- 5. Access time: people aged 5+ who defecate in the open or share a toilet, urban and rural separately ---
  // Adults 15+ valued at valueOfTimeAdult of the wage, children 5-14 at valueOfTimeChild, under-5s not counted.
  const share5plus = Math.max(1e-9, 1 - health.under5Share);
  const childShareOf5plus = Math.min(1, health.children5to14Share / share5plus);
  const valuePerHour = macro.hourlyWage *
    ((1 - childShareOf5plus) * access.valueOfTimeAdult + childShareOf5plus * access.valueOfTimeChild);
  const urbanPeople5plus = health.population * share5plus * access.urbanShare;
  const ruralPeople5plus = health.population * share5plus * (1 - access.urbanShare);
  const hoursPerYear =
    urbanPeople5plus * access.openDefecationUrban * access.dailyTimeForODUrban * 365 +
    ruralPeople5plus * access.openDefecationRural * access.dailyTimeForODRural * 365 +
    (urbanPeople5plus * access.sharedUrban + ruralPeople5plus * access.sharedRural) * access.dailyTimeForShared * 365;
  const accessTimeCostUSD = hoursPerYear * valuePerHour * prog.timeShare;

  // --- 6. Carbon (extended; corrected in v3.1.0, safely managed added in v3.6.0) ---
  // Open defecation emits little methane (about 2.7 kg CO2e a person a year, nitrous oxide only), pit latrines much
  // more (about 80 kg measured; 114 kg by the IPCC method; Cheng et al. 2022, Camargo-Valero et al. 2026). So moving
  // people off open defecation onto pits ADDS emissions: at the basic benchmark carbon is a cost of the programme
  // (negative value). Upgrading an unimproved pit or sharing changes little.
  // At the safely managed benchmark everyone without a safely managed service moves to one emitting smEmissions:
  // people now defecating in the open add (smEmissions − 2.7); people with a pit or tank change by
  // (smEmissions − pit), where pit = emissionFactor + 2.7. A well-run service (sealed, emptied regularly) emits less
  // than today's pits, so the result can be a benefit where most people already have a toilet.
  const odEmissions = OD_EMISSIONS;
  const pitEmissions = carbon.emissionFactor + odEmissions;
  const odShare = carbon.percentWithPoorSanitation;
  const withoutSM = access.urbanShare * inputs.investment.withoutSafelyManagedUrban
    + (1 - access.urbanShare) * inputs.investment.withoutSafelyManagedRural;
  const pitShareToSM = Math.max(0, withoutSM - odShare);
  const carbonKgPerPerson = inputs.macro.benchmark === 'safelyManaged'
    ? odShare * (carbon.smEmissions - odEmissions) + pitShareToSM * (carbon.smEmissions - pitEmissions)
    : odShare * carbon.emissionFactor;
  const carbonTons = (health.population * carbonKgPerPerson * prog.timeShare) / 1000;
  const carbonCostAll = -carbonTons * carbon.socialCostOfCarbon;

  // --- 7. Cholera and funerals ---
  // Cholera cases are costed as admissions; the sanitation share of diarrhoea is applied, as for other diarrhoea.
  const choleraUSD = other.choleraCasesPerYear * caseShare * other.choleraCostPerCase;
  const funeralCostsUSD = (attributableDeaths + childDeathsExtra) * other.funeralCostPerDeath;
  const choleraAndFuneralsUSD = choleraUSD + funeralCostsUSD;

  // --- 8. Tourism (extended) ---
  const tourismCostUSD = other.tourismReceipts * other.tourismLossPercentage;

  // --- 9. Wider and intangible benefits (v3.1.0; each off by default, see utils/wider.ts) ---
  const annualWage = dailyWage * macro.workingDaysPerYear;
  const wider = computeWider(inputs, {
    household: prog.household,
    timeShare: prog.timeShare,
    community: prog.community,
    sanitationCases: totalDiarrheaCases * share,
    attributableCases,
    costPerCase: health.treatmentSeekingRate * averageTreatmentCost + DAYS_LOST_PER_EPISODE * dailyWage * access.valueOfTimeAdult,
    annualCohort: populationUnder5 / 5,
    lifetimeEarnings: stuntingLossPerChild(annualWage, 1, macro.discountRate, nutrition.realWageGrowth),
    dalyValue: macro.dalyValueMultiple * macro.gdpPerCapita,
  });
  const widerAllUSD = wider.reduce((s, r) => s + (r.replacedBy ? 0 : r.valueUSD), 0);
  const widerIncludedUSD = wider.reduce((s, r) => s + (r.included ? r.valueUSD : 0), 0);

  const allCostsUSD: CostBreakdown = {
    healthCare: healthCareCostUSD,
    productivity: productivityCostUSD,
    mortality: mortalityCostUSD,
    childDeaths: childDeathsCostUSD,
    nutrition: nutritionCostUSD,
    accessTime: accessTimeCostUSD,
    carbon: carbonCostAll,
    choleraAndFunerals: choleraAndFuneralsUSD,
    tourism: tourismCostUSD,
    wider: widerAllUSD,
  };

  const included: Record<ExtendedCostKey, boolean> = {
    nutrition: !!nutrition.includeInTotal,
    tourism: !!other.includeTourismInTotal,
    carbon: !!carbon.includeInTotal,
  };

  const costsUSD: CostBreakdown = {
    ...allCostsUSD,
    nutrition: included.nutrition ? nutritionCostUSD : 0,
    tourism: included.tourism ? tourismCostUSD : 0,
    carbon: included.carbon ? carbonCostAll : 0,
    wider: widerIncludedUSD,
  };

  const totalCostUSD = Object.values(costsUSD).reduce((sum, v) => sum + v, 0);
  const costsLocal = Object.fromEntries(
    Object.entries(costsUSD).map(([k, v]) => [k, v * macro.exchangeRate])
  ) as unknown as CostBreakdown;

  const totalNationalGDP = health.population * macro.gdpPerCapita;
  const percentGDP = totalNationalGDP > 0 ? (totalCostUSD / totalNationalGDP) * 100 : 0;

  // Who gains: overlapping views of the same benefits (not additive).
  const treatmentUSD = healthCareCostUSD + choleraUSD;
  const perspectives = {
    householdSavings: treatmentUSD * health.outOfPocketShare + funeralCostsUSD,
    governmentSavings: treatmentUSD * health.governmentHealthShare,
    gdpProductivity: productivityCostUSD + mortalityHumanCapitalUSD + childDeathsHumanCapitalUSD +
      (included.nutrition ? nutritionCostUSD : 0) +
      // future earnings from cognition and girls' schooling are market output; the other wider benefits are welfare
      wider.reduce((s, r) => s + (r.included && (r.key === 'cognition' || r.key === 'schooling') ? r.valueUSD : 0), 0),
    welfare: totalCostUSD,
  };
  const percentGDPOutput = totalNationalGDP > 0 ? (perspectives.gdpProductivity / totalNationalGDP) * 100 : 0;

  return {
    costsUSD,
    allCostsUSD,
    included,
    carbonCostUSD: carbonCostAll,
    carbonIncluded: included.carbon,
    costsLocal,
    totalCostUSD,
    totalCostLocal: totalCostUSD * macro.exchangeRate,
    percentGDP,
    percentGDPOutput,
    currencyCode: macro.currencyCode,
    mortalityHumanCapitalUSD,
    mortalityVslUSD,
    mortalityDalyUSD,
    mortalityMethod: macro.mortalityMethod,
    vslPerDeathUSD,
    attributableDalys,
    attributableDeaths,
    attributableCases,
    sanitationShare: share,
    scenario: inputs.programme.scenario,
    householdEffect: prog.household,
    coverageBefore: prog.coverageBefore,
    coverageAfter: prog.coverageAfter,
    communityEffect: prog.community,
    childDeathsDiarrhoea: deathsUnder5,
    childDeathsAllCause,
    childDeathsExtra,
    hazGain,
    stuntingBefore: nutrition.stuntingPrevalence,
    stuntingAfter,
    stuntingAvoidedPerYear,
    perspectives,
    wider,
  };
};

export const EXTENDED_COSTS: ExtendedCostKey[] = ['nutrition', 'tourism', 'carbon'];

const isExtended = (key: keyof CostBreakdown): key is ExtendedCostKey =>
  (EXTENDED_COSTS as string[]).includes(key);

/** Cost categories that make up the total (extended costs only when included; wider benefits only when some are on). */
export const costEntries = (outputs: ModelOutputs): [keyof CostBreakdown, number][] =>
  (Object.entries(outputs.costsUSD) as [keyof CostBreakdown, number][])
    .filter(([key]) => (!isExtended(key) || outputs.included[key]) && (key !== 'wider' || outputs.wider.some((r) => r.included)));

/** Extended costs that are shown separately because they are not in the total. */
export const excludedEntries = (outputs: ModelOutputs): [ExtendedCostKey, number][] =>
  EXTENDED_COSTS.filter((key) => !outputs.included[key]).map((key) => [key, outputs.allCostsUSD[key]]);

export const formatCurrency =(val: number, currency: string = 'USD') => {
  // If > 10, round to integer (fractionDigits: 0)
  const fractionDigits = Math.abs(val) >= 10 ? 0 : 2;

  try {
    return new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: currency,
        maximumFractionDigits: fractionDigits
    }).format(val);
  } catch (e) {
    // Fallback logic for unsupported currencies
    return `${currency} ${val.toLocaleString('en-US', { maximumFractionDigits: fractionDigits })}`;
  }
};

export const formatNumber = (val: number) => {
  // If > 10, round to integer. Else allow decimals.
  if (Math.abs(val) >= 10) {
      return Math.round(val).toLocaleString('en-US');
  }
  return val.toLocaleString('en-US', { maximumFractionDigits: 1 });
};
