import { ModelInputs, UncertaintyKey } from '../types';
import { calculateModelOutputs } from './calculations';

/**
 * The inputs that carry uncertainty, how to scale each one, and when it matters.
 * Ranges (low/high multiples) live in inputs.ranges: WHO and WHO-CHOICE intervals where a country has them,
 * otherwise the defaults in constants.ts.
 */
interface UncertainParam {
  key: UncertaintyKey;
  label: string;
  apply: (inputs: ModelInputs, factor: number) => void; // mutates a copy
  active?: (inputs: ModelInputs) => boolean;
}

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);

export const UNCERTAIN_PARAMS: UncertainParam[] = [
  {
    key: 'attributionToSanitation',
    label: 'Share of diarrhoea caused by sanitation',
    apply: (i, f) => { i.health.attributionToSanitation = clamp(i.health.attributionToSanitation * f, 0, 1); },
  },
  {
    key: 'basicShareOfSanitationBurden',
    label: 'Share removed by basic sanitation',
    apply: (i, f) => { i.health.basicShareOfSanitationBurden = clamp(i.health.basicShareOfSanitationBurden * f, 0, 1); },
    active: (i) => i.macro.benchmark === 'basic',
  },
  {
    key: 'diarrheaDeaths',
    label: 'Diarrhoea deaths',
    apply: (i, f) => { i.health.diarrheaDeathsUnder5 *= f; i.health.diarrheaDeathsOver5 *= f; i.health.diarrheaDalys *= f; },
  },
  {
    key: 'dalyValueMultiple',
    label: 'Value of a healthy year (× GDP)',
    apply: (i, f) => { i.macro.dalyValueMultiple *= f; },
    active: (i) => i.macro.mortalityMethod === 'daly',
  },
  {
    key: 'diarrheaIncidence',
    label: 'Diarrhoea episodes per person',
    apply: (i, f) => { i.health.diarrheaIncidenceUnder5 *= f; i.health.diarrheaIncidenceOver5 *= f; },
  },
  { key: 'costOutpatient', label: 'Outpatient cost', apply: (i, f) => { i.health.costOutpatient *= f; } },
  { key: 'costInpatient', label: 'Inpatient cost', apply: (i, f) => { i.health.costInpatient *= f; } },
  {
    key: 'treatmentSeekingRate',
    label: 'Share of cases treated',
    apply: (i, f) => { i.health.treatmentSeekingRate = clamp(i.health.treatmentSeekingRate * f, 0, 1); },
  },
  {
    key: 'discountRate',
    label: 'Discount rate',
    apply: (i, f) => { i.macro.discountRate = clamp(i.macro.discountRate * f, 0, 0.3); },
    active: (i) => i.macro.mortalityMethod === 'humanCapital' || i.nutrition.includeInTotal,
  },
  { key: 'hourlyWage', label: 'Wage (value of time)', apply: (i, f) => { i.macro.hourlyWage *= f; } },
  {
    key: 'ageAtDeathOver5',
    label: 'Age at death (5 and over)',
    apply: (i, f) => { i.health.ageAtDeathOver5 = clamp(i.health.ageAtDeathOver5 * f, 5, 90); },
    active: (i) => i.macro.mortalityMethod === 'humanCapital',
  },
  {
    key: 'dailyTimeForOD',
    label: 'Time lost to open defecation',
    apply: (i, f) => { i.access.dailyTimeForODUrban *= f; i.access.dailyTimeForODRural *= f; },
  },
  {
    key: 'dailyTimeForShared',
    label: 'Time lost at shared toilets',
    apply: (i, f) => { i.access.dailyTimeForShared *= f; },
  },
  { key: 'choleraCasesPerYear', label: 'Cholera cases', apply: (i, f) => { i.other.choleraCasesPerYear *= f; } },
  {
    key: 'diarrhoeaEffect',
    label: 'Diarrhoea reduction with sanitation',
    apply: (i, f) => {
      const k = i.programme.scenario;
      const e = i.effects[k];
      i.effects = { ...i.effects, [k]: { ...e, diarrhoeaMorbidity: e.diarrhoeaMorbidity * f, diarrhoeaMortality: e.diarrhoeaMortality * f } };
    },
    active: (i) => i.effects[i.programme.scenario].diarrhoeaMorbidity > 0,
  },
  {
    key: 'hazGain',
    label: 'Growth gain from community coverage',
    // Negative values (slight harm) are allowed: the 95% interval of the household trials includes them.
    apply: (i, f) => {
      const k = i.programme.scenario;
      i.effects = { ...i.effects, [k]: { ...i.effects[k], hazGain: i.effects[k].hazGain * f } };
    },
    active: (i) => i.nutrition.includeInTotal && i.effects[i.programme.scenario].hazGain > 0,
  },
  {
    key: 'hazSD',
    label: 'Spread of child heights (SD)',
    apply: (i, f) => { i.nutrition.hazSD = Math.max(0.5, i.nutrition.hazSD * f); },
    active: (i) => i.nutrition.includeInTotal && i.effects[i.programme.scenario].hazGain > 0,
  },
  {
    key: 'childMortalityReduction',
    label: 'Child deaths avoided by community coverage',
    apply: (i, f) => {
      const k = i.programme.scenario;
      // Negative reductions (an odds ratio above 1) are allowed: the pooled 95% interval includes harm.
      const reduction = clamp((1 - i.effects[k].childMortalityOR) * f, -0.5, 0.9);
      i.effects = { ...i.effects, [k]: { ...i.effects[k], childMortalityOR: 1 - reduction } };
    },
    active: (i) => i.effects[i.programme.scenario].childMortalityOR < 1,
  },
  {
    key: 'uptake',
    label: 'People reached',
    apply: (i, f) => { i.programme.uptake = clamp(i.programme.uptake * f, 0, 1); },
    active: (i) => i.macro.benchmark === 'basic',
  },
  {
    key: 'useRate',
    label: 'Use of toilets',
    apply: (i, f) => { i.programme.useRate = clamp(i.programme.useRate * f, 0, 1); },
  },
  {
    key: 'functionality',
    label: 'Toilets working and services continuing',
    apply: (i, f) => { i.programme.functionality = clamp(i.programme.functionality * f, 0, 1); },
  },
  {
    key: 'emptyingCost',
    label: 'Emptying and treatment cost',
    apply: (i, f) => { i.programme.emptyingCostPerPerson *= f; },
    active: (i) => i.macro.benchmark === 'safelyManaged' && i.programme.sewerShare < 1,
  },
  {
    key: 'tourismLossPercentage',
    label: 'Tourism loss',
    apply: (i, f) => { i.other.tourismLossPercentage = clamp(i.other.tourismLossPercentage * f, 0, 1); },
    active: (i) => i.other.includeTourismInTotal,
  },
  {
    key: 'emissionFactor',
    label: 'Emissions per person',
    apply: (i, f) => { i.carbon.emissionFactor *= f; },
    active: (i) => i.carbon.includeInTotal,
  },
  {
    key: 'smEmissions',
    label: 'Emissions under safely managed',
    apply: (i, f) => { i.carbon.smEmissions *= f; },
    active: (i) => i.carbon.includeInTotal && i.macro.benchmark === 'safelyManaged',
  },
  {
    key: 'socialCostOfCarbon',
    label: 'Social cost of carbon',
    apply: (i, f) => { i.carbon.socialCostOfCarbon *= f; },
    active: (i) => i.carbon.includeInTotal,
  },
  // Wider benefits: only when switched on.
  {
    key: 'sthReduction',
    label: 'Worm reduction with sanitation',
    apply: (i, f) => { i.wider.sthReduction = clamp(i.wider.sthReduction * f, 0, 1); },
    active: (i) => i.wider.includeHelminths,
  },
  {
    key: 'anaemiaReduction',
    label: 'Anaemia reduction (hypothetical)',
    apply: (i, f) => { i.wider.anaemiaReduction = clamp(i.wider.anaemiaReduction * f, 0, 1); },
    active: (i) => i.wider.includeAnaemia,
  },
  {
    key: 'cognitionGain',
    label: 'Child cognition gain',
    apply: (i, f) => { i.wider.cognitionGainSD *= f; },
    active: (i) => i.wider.includeCognition,
  },
  {
    key: 'amrCost',
    label: 'Resistance cost per antibiotic dose',
    apply: (i, f) => { i.wider.amrCostPerUnit *= f; },
    active: (i) => i.wider.includeAntibiotics,
  },
  {
    key: 'privacyWtp',
    label: 'What households pay for privacy',
    apply: (i, f) => { i.wider.privacyWtpShareOfGdp *= f; },
    active: (i) => i.wider.includePrivacyWtp && !i.wider.includeDignityQoL,
  },
  {
    key: 'sanqolWeight',
    label: 'Weight of sanitation deprivation (hypothetical)',
    apply: (i, f) => { i.wider.sanqolWeight *= f; },
    active: (i) => i.wider.includeDignityQoL,
  },
  {
    key: 'menstrualWeight',
    label: 'Menstrual burden without a toilet (hypothetical)',
    apply: (i, f) => { i.wider.menstrualWeight *= f; },
    active: (i) => i.wider.includeMenstrual,
  },
  {
    key: 'violenceRate',
    label: 'Non-partner sexual violence rate',
    apply: (i, f) => { i.wider.violenceRate = clamp(i.wider.violenceRate * f, 0, 1); },
    active: (i) => i.wider.includeSafety,
  },
  {
    key: 'girlsSchooling',
    label: "Girls' extra schooling (hypothetical)",
    apply: (i, f) => { i.wider.girlsExtraSchoolYears *= f; },
    active: (i) => i.wider.includeSchooling,
  },
  {
    key: 'communityDiarrhoeaExtra',
    label: 'Community protection from diarrhoea (hypothetical)',
    apply: (i, f) => { i.wider.communityDiarrhoeaExtra = clamp(i.wider.communityDiarrhoeaExtra * f, 0, 1); },
    active: (i) => i.wider.includeCommunityProtection,
  },
  {
    key: 'waterTreatment',
    label: 'Water treatment spending avoided (hypothetical)',
    apply: (i, f) => { i.wider.waterTreatmentAvoidable = clamp(i.wider.waterTreatmentAvoidable * f, 0, 1); },
    active: (i) => i.wider.includeWaterTreatment,
  },
  {
    key: 'amenity',
    label: 'Cleaner neighbourhood value (hypothetical)',
    apply: (i, f) => { i.wider.amenityShareOfGdp *= f; },
    active: (i) => i.wider.includeAmenity,
  },
];

export const activeParams = (inputs: ModelInputs) => UNCERTAIN_PARAMS.filter((p) => !p.active || p.active(inputs));

/** Shallow copy of each section, enough because every section is flat. */
export const copyInputs = (inputs: ModelInputs): ModelInputs => ({
  macro: { ...inputs.macro },
  health: { ...inputs.health },
  nutrition: { ...inputs.nutrition },
  access: { ...inputs.access },
  carbon: { ...inputs.carbon },
  other: { ...inputs.other },
  investment: { ...inputs.investment },
  programme: { ...inputs.programme },
  wider: { ...inputs.wider },
  effects: inputs.effects, // replaced (not mutated) by the parameters that change it
  ranges: inputs.ranges,
});

export interface SensitivityRow {
  key: UncertaintyKey;
  label: string;
  basis: string;
  lowTotal: number; // total with this input at its low value
  highTotal: number; // total with this input at its high value
  swing: number;
}

export interface SensitivityResult {
  baseTotal: number;
  rows: SensitivityRow[]; // largest swing first
  conservative: number; // every input at the end of its range that gives the lower total
  upper: number; // every input at the end that gives the higher total
}

export type SensitivityMetric = (inputs: ModelInputs) => number;
export const totalMetric: SensitivityMetric = (i) => calculateModelOutputs(i).totalCostUSD;

/**
 * One-way sensitivity (tornado) plus all-low and all-high bounds. The metric is the headline total by default;
 * pass the benefit-cost ratio to rank what drives the return.
 */
export const runSensitivity = (inputs: ModelInputs, metric: SensitivityMetric = totalMetric): SensitivityResult => {
  const baseTotal = metric(inputs);
  const params = activeParams(inputs);
  const rows: SensitivityRow[] = params.map((p) => {
    const range = inputs.ranges[p.key];
    const low = copyInputs(inputs);
    p.apply(low, range.low);
    const high = copyInputs(inputs);
    p.apply(high, range.high);
    const lowTotal = metric(low);
    const highTotal = metric(high);
    return { key: p.key, label: p.label, basis: range.basis, lowTotal, highTotal, swing: Math.abs(highTotal - lowTotal) };
  }).filter((r) => r.swing > Math.abs(baseTotal) * 0.001);
  rows.sort((a, b) => b.swing - a.swing);

  const conservativeInputs = copyInputs(inputs);
  const upperInputs = copyInputs(inputs);
  for (const p of params) {
    const range = inputs.ranges[p.key];
    const row = rows.find((r) => r.key === p.key);
    const lowIsLower = !row || row.lowTotal <= row.highTotal;
    p.apply(conservativeInputs, lowIsLower ? range.low : range.high);
    p.apply(upperInputs, lowIsLower ? range.high : range.low);
  }

  return {
    baseTotal,
    rows,
    conservative: metric(conservativeInputs),
    upper: metric(upperInputs),
  };
};

/** Triangular draw between low and high with the mode at 1 (the current value); `u` is a uniform 0–1 draw. */
export const drawFactor = (low: number, high: number, u: number = Math.random()): number => {
  if (high <= low) return 1;
  const mode = clamp(1, low, high);
  const c = (mode - low) / (high - low);
  return u < c
    ? low + Math.sqrt(u * (high - low) * (mode - low))
    : high - Math.sqrt((1 - u) * (high - low) * (high - mode));
};
