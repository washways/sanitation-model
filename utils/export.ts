import { ModelInputs, ModelOutputs, DataSourceMap, MortalityMethod, ScenarioKey, YearExplanation } from '../types';
import { DELIVERY_LABELS, DOSE_RESPONSE_LABELS, SCENARIO_LABELS } from './programme';
import { calculateModelOutputs, calculateProgrammeOutputs, costEntries, excludedEntries, formatCurrency, formatNumber } from './calculations';
import { runSensitivity } from './uncertainty';
import { TIER_LABELS, WIDER_BY_KEY } from './wider';
import { runBenefitCost, runBenefitCostScenarios, SCENARIO_KEYS } from './benefitCost';

interface ExportField {
  section: string;
  key: string; // key into the sources map
  label: string;
  unit?: string;
  get: (i: ModelInputs) => number | string;
}

const pct = (v: number) => v * 100;

const wf = (key: keyof ModelInputs['wider'], label: string, unit = '', asPct = false): ExportField =>
  ({ section: 'Wider benefits', key, label, unit, get: (i) => (asPct ? pct(i.wider[key] as number) : (i.wider[key] as number)) });
const WIDER_INPUT_FIELDS: ExportField[] = [
  wf('sthDalys', 'Worm DALYs per year (WHO)', 'DALYs'),
  wf('sthReduction', 'Worm reduction with sanitation', '%', true),
  wf('anaemiaPrevalence', 'Anaemia, children 6-59 months', '%', true),
  wf('anaemiaDisabilityWeight', 'Anaemia disability weight (average)'),
  wf('anaemiaReduction', 'Anaemia reduction at full community coverage', '%', true),
  wf('cognitionGainSD', 'Child ability gain', 'SD'),
  wf('cognitionPersistence', 'Share of ability gain lasting', '%', true),
  wf('earningsPerSD', 'Earnings gain per SD of ability', '%', true),
  wf('antibioticShare', 'Diarrhoea episodes given antibiotics', '%', true),
  wf('antibioticUnitsPerCourse', 'Doses per antibiotic course', 'doses'),
  wf('amrCostPerUnit', 'Resistance cost per dose', 'USD'),
  wf('privacyWtpShareOfGdp', 'Privacy and dignity, what households pay', '% of GDP per person', true),
  wf('sanqolWeight', 'Weight of complete sanitation deprivation (quality-of-life index)'),
  wf('womenReproductiveShare', 'Women aged 15-49', '% of population', true),
  wf('menstrualDaysPerYear', 'Menstruation days per year', 'days'),
  wf('menstrualWeight', 'Extra weight on menstruation days'),
  wf('violenceRate', 'Non-partner sexual violence per year', '% of women', true),
  wf('violenceOddsRatio', 'Odds ratio, open defecation'),
  wf('violenceCostMultipleUS', 'Cost per case of sexual violence', '× US GDP per person'),
  wf('girlsExtraSchoolYears', "Girls' extra years of school", 'years'),
  wf('returnPerSchoolYear', 'Earnings gain per year of school', '%', true),
  wf('communityDiarrhoeaExtra', 'Extra diarrhoea cases avoided at full community coverage', '%', true),
  wf('waterTreatmentShareOfGdp', 'Water costs from poor sanitation (safely managed only)', '% of GDP per person', true),
  wf('waterTreatmentAvoidable', 'Share of water costs avoided', '%', true),
  wf('amenityShareOfGdp', 'Cleaner neighbourhood value per person', '% of GDP per person', true),
];

const INPUT_FIELDS: ExportField[] = [
  { section: 'Macro', key: 'analysisYear', label: 'Analysis Year', unit: 'year', get: (i) => i.macro.analysisYear },
  { section: 'Macro', key: 'exchangeRate', label: 'Exchange Rate', unit: 'LCU per USD', get: (i) => i.macro.exchangeRate },
  { section: 'Macro', key: 'gdpPerCapita', label: 'GDP Per Capita', unit: 'USD/person', get: (i) => i.macro.gdpPerCapita },
  { section: 'Macro', key: 'hourlyWage', label: 'Hourly Wage', unit: 'USD/hour', get: (i) => i.macro.hourlyWage },
  { section: 'Macro', key: 'discountRate', label: 'Discount Rate', unit: '%', get: (i) => pct(i.macro.discountRate) },
  { section: 'Macro', key: 'benchmark', label: 'Benchmark (losses compared with everyone having)', get: (i) => (i.macro.benchmark === 'safelyManaged' ? 'Safely managed sanitation' : 'At least basic sanitation') },
  { section: 'Macro', key: 'mortalityMethod', label: 'Mortality Method in Total', get: (i) => i.macro.mortalityMethod },
  { section: 'Macro', key: 'dalyValueMultiple', label: 'Value of a DALY (DALY method)', unit: '× GDP per person', get: (i) => i.macro.dalyValueMultiple },
  { section: 'Macro', key: 'vslIncomeElasticity', label: 'VSL Income Elasticity', get: (i) => i.macro.vslIncomeElasticity },
  { section: 'Macro', key: 'usGdpPerCapita', label: 'United States GDP per person (VSL reference only)', unit: 'USD/person', get: (i) => i.macro.usGdpPerCapita },
  { section: 'Health', key: 'population', label: 'Population', unit: 'people', get: (i) => i.health.population },
  { section: 'Health', key: 'under5Share', label: 'Population Under 5', unit: '%', get: (i) => pct(i.health.under5Share) },
  { section: 'Health', key: 'children5to14Share', label: 'Population Aged 5-14', unit: '%', get: (i) => pct(i.health.children5to14Share) },
  { section: 'Health', key: 'attributionToSanitation', label: 'Share of Diarrhoea Caused by Unsafe Sanitation (WHO, against sewered basic)', unit: '%', get: (i) => pct(i.health.attributionToSanitation) },
  { section: 'Health', key: 'basicShareOfSanitationBurden', label: 'Share of That Burden Removed by Basic Sanitation (basic benchmark only)', unit: '%', get: (i) => pct(i.health.basicShareOfSanitationBurden) },
  { section: 'Health', key: 'diarrheaIncidenceUnder5', label: 'Under-5 Diarrhoea Incidence', unit: 'cases/person/year', get: (i) => i.health.diarrheaIncidenceUnder5 },
  { section: 'Health', key: 'diarrheaDeathsUnder5', label: 'Under-5 Diarrhoea Deaths (all causes)', unit: 'deaths/year', get: (i) => i.health.diarrheaDeathsUnder5 },
  { section: 'Health', key: 'diarrheaIncidenceOver5', label: 'Over-5 Diarrhoea Incidence', unit: 'cases/person/year', get: (i) => i.health.diarrheaIncidenceOver5 },
  { section: 'Health', key: 'diarrheaDeathsOver5', label: 'Over-5 Diarrhoea Deaths (all causes)', unit: 'deaths/year', get: (i) => i.health.diarrheaDeathsOver5 },
  { section: 'Health', key: 'diarrheaDalys', label: 'Diarrhoea DALYs (all causes)', unit: 'DALYs/year', get: (i) => i.health.diarrheaDalys },
  { section: 'Health', key: 'ageAtDeathOver5', label: 'Average Age at Death (5+)', unit: 'years', get: (i) => i.health.ageAtDeathOver5 },
  { section: 'Health', key: 'treatmentSeekingRate', label: 'Treatment Seeking Rate', unit: '%', get: (i) => pct(i.health.treatmentSeekingRate) },
  { section: 'Health', key: 'costOutpatient', label: 'Outpatient Case Cost', unit: 'USD/case', get: (i) => i.health.costOutpatient },
  { section: 'Health', key: 'costInpatient', label: 'Hospital Admission Cost', unit: 'USD/admission', get: (i) => i.health.costInpatient },
  { section: 'Access', key: 'urbanShare', label: 'Urban Population', unit: '%', get: (i) => pct(i.access.urbanShare) },
  { section: 'Access', key: 'openDefecationUrban', label: 'Open Defecation, Urban', unit: '%', get: (i) => pct(i.access.openDefecationUrban) },
  { section: 'Access', key: 'openDefecationRural', label: 'Open Defecation, Rural', unit: '%', get: (i) => pct(i.access.openDefecationRural) },
  { section: 'Access', key: 'dailyTimeForODUrban', label: 'Extra Time for OD, Urban', unit: 'minutes/day', get: (i) => i.access.dailyTimeForODUrban * 60 },
  { section: 'Access', key: 'dailyTimeForODRural', label: 'Extra Time for OD, Rural', unit: 'minutes/day', get: (i) => i.access.dailyTimeForODRural * 60 },
  { section: 'Access', key: 'sharedUrban', label: 'Sharing a Toilet, Urban', unit: '%', get: (i) => pct(i.access.sharedUrban) },
  { section: 'Access', key: 'sharedRural', label: 'Sharing a Toilet, Rural', unit: '%', get: (i) => pct(i.access.sharedRural) },
  { section: 'Access', key: 'dailyTimeForShared', label: 'Extra Time at Shared Toilets', unit: 'minutes/day', get: (i) => i.access.dailyTimeForShared * 60 },
  { section: 'Access', key: 'valueOfTimeAdult', label: 'Value of Time, Adults 15+', unit: '% of wage', get: (i) => pct(i.access.valueOfTimeAdult) },
  { section: 'Access', key: 'valueOfTimeChild', label: 'Value of Time, Children 5-14', unit: '% of wage', get: (i) => pct(i.access.valueOfTimeChild) },
  { section: 'Cholera', key: 'choleraCasesPerYear', label: 'Cholera Cases per Year', unit: 'cases/year', get: (i) => i.other.choleraCasesPerYear },
  { section: 'Cholera', key: 'choleraCostPerCase', label: 'Cost per Cholera Case', unit: 'USD/case', get: (i) => i.other.choleraCostPerCase },
  { section: 'Cholera', key: 'funeralCostPerDeath', label: 'Funeral Cost per Death', unit: 'USD/death', get: (i) => i.other.funeralCostPerDeath },
  { section: 'Health', key: 'under5MortalityRate', label: 'Under-5 Mortality (all causes)', unit: 'per 1,000 live births', get: (i) => i.health.under5MortalityRate },
  { section: 'Health', key: 'outOfPocketShare', label: 'Health Spending Paid Out of Pocket', unit: '%', get: (i) => pct(i.health.outOfPocketShare) },
  { section: 'Health', key: 'governmentHealthShare', label: 'Health Spending Paid by Government (domestic)', unit: '%', get: (i) => pct(i.health.governmentHealthShare) },
  { section: 'Programme', key: 'scenario', label: 'Evidence Scenario', get: (i) => SCENARIO_LABELS[i.programme.scenario] },
  { section: 'Programme', key: 'delivery', label: 'Delivery (basic benchmark)', get: (i) => DELIVERY_LABELS[i.programme.delivery] },
  { section: 'Programme', key: 'doseResponse', label: 'Coverage Dose-Response', get: (i) => DOSE_RESPONSE_LABELS[i.programme.doseResponse] },
  { section: 'Programme', key: 'baselineCoverage', label: 'Community Coverage Today (improved, own or shared)', unit: '%', get: (i) => pct(i.programme.baselineCoverage) },
  { section: 'Programme', key: 'uptake', label: 'People Reached (of those without basic)', unit: '%', get: (i) => pct(i.programme.uptake) },
  { section: 'Programme', key: 'improvedShare', label: 'Facilities Built That Are Improved', unit: '%', get: (i) => pct(i.programme.improvedShare) },
  { section: 'Programme', key: 'useRate', label: 'Consistent Use', unit: '%', get: (i) => pct(i.programme.useRate) },
  { section: 'Programme', key: 'functionality', label: 'Working and Services Continuing', unit: '%', get: (i) => pct(i.programme.functionality) },
  { section: 'Programme', key: 'waterReliability', label: 'Water Reliability (flush systems)', unit: '%', get: (i) => pct(i.programme.waterReliability) },
  { section: 'Programme', key: 'sewerShare', label: 'Served by Sewer (safely managed)', unit: '%', get: (i) => pct(i.programme.sewerShare) },
  { section: 'Programme', key: 'onsiteSafeEffect', label: "Onsite Achieves (of a sewer's extra benefit)", unit: '%', get: (i) => pct(i.programme.onsiteSafeEffect) },
  { section: 'Programme', key: 'climateResilient', label: 'Climate-Resilient Design', get: (i) => (i.programme.climateResilient ? 'Yes' : 'No') },
  { section: 'Programme', key: 'horizonYears', label: 'Appraisal Period', unit: 'years', get: (i) => i.programme.horizonYears },
  { section: 'Programme', key: 'rolloutYears', label: 'Years to Reach Everyone', unit: 'years', get: (i) => i.programme.rolloutYears },
  { section: 'Programme', key: 'emptyingCostPerPerson', label: 'Emptying and Treatment Running Cost (onsite)', unit: 'USD/person/year', get: (i) => i.programme.emptyingCostPerPerson },
  ...(Object.keys(SCENARIO_LABELS) as ScenarioKey[]).flatMap((k): ExportField[] => [
    { section: 'Effects', key: `effects.${k}.diarrhoeaMorbidity`, label: `${SCENARIO_LABELS[k]}: diarrhoea illness (× WHO)`, get: (i) => i.effects[k].diarrhoeaMorbidity },
    { section: 'Effects', key: `effects.${k}.diarrhoeaMortality`, label: `${SCENARIO_LABELS[k]}: diarrhoea deaths (× WHO)`, get: (i) => i.effects[k].diarrhoeaMortality },
    { section: 'Effects', key: `effects.${k}.childMortalityOR`, label: `${SCENARIO_LABELS[k]}: all-cause child mortality odds ratio (zero to full coverage)`, get: (i) => i.effects[k].childMortalityOR },
    { section: 'Effects', key: `effects.${k}.hazGain`, label: `${SCENARIO_LABELS[k]}: child height-for-age gain (SD, zero to full coverage)`, get: (i) => i.effects[k].hazGain },
  ]),
  { section: 'Child growth', key: 'stuntingIncluded', label: 'Growth Pathway Included in Total', get: (i) => (i.nutrition.includeInTotal ? 'Yes' : 'No') },
  { section: 'Child growth', key: 'stuntingPrevalence', label: 'Stunting Prevalence', unit: '%', get: (i) => pct(i.nutrition.stuntingPrevalence) },
  { section: 'Child growth', key: 'hazSD', label: 'Spread of Height-for-Age (SD)', get: (i) => i.nutrition.hazSD },
  { section: 'Child growth', key: 'wageLossPercent', label: 'Future Wage Penalty (stunted)', unit: '%', get: (i) => pct(i.nutrition.wageLossPercent) },
  { section: 'Child growth', key: 'realWageGrowth', label: 'Real Wage Growth', unit: '%/year', get: (i) => pct(i.nutrition.realWageGrowth) },
  { section: 'Tourism', key: 'tourismIncluded', label: 'Tourism Included in Total', get: (i) => (i.other.includeTourismInTotal ? 'Yes' : 'No') },
  { section: 'Tourism', key: 'tourismReceipts', label: 'Tourism Receipts', unit: 'USD/year', get: (i) => i.other.tourismReceipts },
  { section: 'Tourism', key: 'tourismLossPercentage', label: 'Tourism Loss Attributable', unit: '%', get: (i) => pct(i.other.tourismLossPercentage) },
  { section: 'Carbon', key: 'carbonIncluded', label: 'Carbon Included in Total', get: (i) => (i.carbon.includeInTotal ? 'Yes' : 'No') },
  { section: 'Carbon', key: 'percentWithPoorSanitation', label: 'Open Defecation (people moving onto pits)', unit: '%', get: (i) => pct(i.carbon.percentWithPoorSanitation) },
  { section: 'Carbon', key: 'emissionFactorSource', label: 'Emission Factor Source', get: (i) => i.carbon.emissionFactorSource },
  { section: 'Carbon', key: 'emissionFactor', label: 'Extra Emissions, Pit vs Open Defecation (a cost)', unit: 'kg CO2e/person/year', get: (i) => i.carbon.emissionFactor },
  { section: 'Carbon', key: 'smEmissions', label: 'Emissions under Safely Managed (safely managed benchmark)', unit: 'kg CO2e/person/year', get: (i) => i.carbon.smEmissions },
  { section: 'Carbon', key: 'socialCostOfCarbon', label: 'Social Cost of Carbon', unit: 'USD/tCO2e', get: (i) => i.carbon.socialCostOfCarbon },
  { section: 'Benefit-cost', key: 'withoutBasicUrban', label: 'Without Basic Sanitation, Urban', unit: '%', get: (i) => pct(i.investment.withoutBasicUrban) },
  { section: 'Benefit-cost', key: 'withoutBasicRural', label: 'Without Basic Sanitation, Rural', unit: '%', get: (i) => pct(i.investment.withoutBasicRural) },
  { section: 'Benefit-cost', key: 'capitalCostUrban', label: 'Build Cost per Person, Urban', unit: 'USD', get: (i) => i.investment.capitalCostUrban },
  { section: 'Benefit-cost', key: 'capitalCostRural', label: 'Build Cost per Person, Rural', unit: 'USD', get: (i) => i.investment.capitalCostRural },
  { section: 'Benefit-cost', key: 'upgradeShareUrban', label: 'Need Only an Upgrade (Unimproved Latrine), Urban', unit: '% of those without basic', get: (i) => pct(i.investment.upgradeShareUrban) },
  { section: 'Benefit-cost', key: 'upgradeShareRural', label: 'Need Only an Upgrade (Unimproved Latrine), Rural', unit: '% of those without basic', get: (i) => pct(i.investment.upgradeShareRural) },
  { section: 'Benefit-cost', key: 'upgradeCostPerPerson', label: 'Upgrade Cost per Person (Slab)', unit: 'USD', get: (i) => i.investment.upgradeCostPerPerson },
  { section: 'Benefit-cost', key: 'lifespanUrban', label: 'Lifespan, Urban', unit: 'years', get: (i) => i.investment.lifespanUrban },
  { section: 'Benefit-cost', key: 'lifespanRural', label: 'Lifespan, Rural', unit: 'years', get: (i) => i.investment.lifespanRural },
  { section: 'Benefit-cost', key: 'programmeShare', label: 'Programme Delivery', unit: '% of build cost', get: (i) => pct(i.investment.programmeShare) },
  { section: 'Benefit-cost', key: 'upkeepShare', label: 'Upkeep per Year', unit: '% of build cost', get: (i) => pct(i.investment.upkeepShare) },
  { section: 'Benefit-cost', key: 'withoutSafelyManagedUrban', label: 'Without Safely Managed Sanitation, Urban', unit: '%', get: (i) => pct(i.investment.withoutSafelyManagedUrban) },
  { section: 'Benefit-cost', key: 'withoutSafelyManagedRural', label: 'Without Safely Managed Sanitation, Rural', unit: '%', get: (i) => pct(i.investment.withoutSafelyManagedRural) },
  { section: 'Benefit-cost', key: 'sewerCostUrban', label: 'Sewer + Treatment Cost per Person, Urban (on top of toilet)', unit: 'USD', get: (i) => i.investment.sewerCostUrban },
  { section: 'Benefit-cost', key: 'sewerCostRural', label: 'Sewer + Treatment Cost per Person, Rural', unit: 'USD', get: (i) => i.investment.sewerCostRural },
  { section: 'Benefit-cost', key: 'onsiteCostUrban', label: 'Onsite Safe Management Capital per Person, Urban', unit: 'USD', get: (i) => i.investment.onsiteCostUrban },
  { section: 'Benefit-cost', key: 'onsiteCostRural', label: 'Onsite Safe Management Capital per Person, Rural', unit: 'USD', get: (i) => i.investment.onsiteCostRural },
  { section: 'Benefit-cost', key: 'safeManagementLifespan', label: 'Safe Management Lifespan', unit: 'years', get: (i) => i.investment.safeManagementLifespan },
  { section: 'Benefit-cost', key: 'safeManagementUpkeepShare', label: 'Safe Management Upkeep per Year', unit: '% of build cost', get: (i) => pct(i.investment.safeManagementUpkeepShare) },
  ...WIDER_INPUT_FIELDS,
];

const csvEscape = (value: string | number | boolean | undefined) => {
  const text = value === undefined ? '' : String(value);
  if (text.includes(',') || text.includes('"') || text.includes('\n')) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
};

const triggerDownload = (content: string, filename: string, type: string) => {
  const blob = new Blob(['﻿', content], { type });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};

export const downloadAnalysisCsv = (
  countryName: string,
  inputs: ModelInputs,
  outputs: ModelOutputs,
  sources: DataSourceMap,
  yearExplanation?: YearExplanation | null
) => {
  const exportDate = new Date().toISOString();
  const rows: (string | number)[][] = [
    ['Country', countryName],
    ['Exported At', exportDate],
    ['Tool version', __APP_VERSION__],
    ['Aligned Analysis Year', inputs.macro.analysisYear],
    ['Currency Code', inputs.macro.currencyCode],
    ['Counterfactual', inputs.macro.benchmark === 'safelyManaged' ? 'Everyone has safely managed sanitation' : 'Everyone has at least basic sanitation'],
  ];
  if (yearExplanation) {
    rows.push(['How the year is chosen', yearExplanation.rule]);
    rows.push(['Core indicators (latest data year)', yearExplanation.core.map((c) => `${c.label} ${c.latestYear ?? 'none'}`).join('; ')]);
    if (yearExplanation.olderOrMissing.length) {
      rows.push(['Older or missing inputs (year used)', yearExplanation.olderOrMissing.map((c) => `${c.label} ${c.usedYear ?? 'no data, estimated'}`).join('; ')]);
    }
  }
  rows.push(
    [],
    ['Section', 'Parameter', 'Value', 'Unit', 'Source Label', 'Source Name', 'Aligned Year', 'Data Year Used', 'Fallback Used', 'Notes'],
  );

  INPUT_FIELDS.forEach((field) => {
    const source = sources[field.key];
    rows.push([
      field.section,
      field.label,
      field.get(inputs),
      field.unit || '',
      source?.label || 'Manual / calculated',
      source?.sourceName || '',
      source?.requestedYear || '',
      source?.actualYear || '',
      source?.fallbackUsed ? 'Yes' : 'No',
      source?.notes || '',
    ]);
  });

  const out = (label: string, value: number | string, unit = 'USD/year', notes = '') =>
    rows.push(['Outputs', label, value, unit, 'Calculated output', 'Sanitation Impact Modeler', inputs.macro.analysisYear, inputs.macro.analysisYear, 'No', notes]);
  out('Total Annual Cost (USD)', outputs.totalCostUSD);
  out('Total Annual Cost (Local Currency)', outputs.totalCostLocal, 'local/year');
  out('Impact on GDP', outputs.percentGDP, '%');
  costEntries(outputs).forEach(([key, value]) => out(costLabel(key, outputs), value));
  excludedEntries(outputs).forEach(([key, value]) => out(`${costLabel(key, outputs)} (not in total)`, value));
  outputs.wider.forEach((r) => {
    const m = WIDER_BY_KEY[r.key];
    const status = r.replacedBy ? 'not added, replaced by another method' : r.included ? 'in total' : 'not in total';
    out(`Wider benefit: ${m.label} (${status})`, r.valueUSD, 'USD/year', `${TIER_LABELS[m.tier]}. ${m.method}`);
  });
  out('Deaths valued by human capital', outputs.mortalityHumanCapitalUSD, 'USD/year', 'Lost output over the remaining working life, by age at death');
  out('Deaths valued by VSL', outputs.mortalityVslUSD, 'USD/year', `Value of statistical life ${formatCurrency(outputs.vslPerDeathUSD)} per death (Robinson et al. 2019)`);
  out('Deaths and illness valued per DALY', outputs.mortalityDalyUSD, 'USD/year', `${Math.round(outputs.attributableDalys)} DALYs × ${inputs.macro.dalyValueMultiple} × GDP per person`);
  out('Deaths avoided at the benchmark', outputs.attributableDeaths, 'deaths/year');
  out('Share of diarrhoea counted', pct(outputs.sanitationShare), '%', inputs.macro.benchmark === 'safelyManaged' ? 'WHO attributable fraction' : 'WHO attributable fraction × share removed by basic sanitation');
  const other = calculateModelOutputs({ ...inputs, macro: { ...inputs.macro, benchmark: inputs.macro.benchmark === 'safelyManaged' ? 'basic' : 'safelyManaged' } });
  out(`Total annual cost with the ${inputs.macro.benchmark === 'safelyManaged' ? 'basic' : 'safely managed'} benchmark`, other.totalCostUSD);

  const bc = runBenefitCost(inputs);
  const bcNote = 'Unit costs: World Bank country estimates (Hutton & Varughese 2016) unless changed';
  out('People without basic sanitation', bc.peopleUrban + bc.peopleRural, 'people', `${Math.round(bc.peopleUrban)} urban, ${Math.round(bc.peopleRural)} rural`);
  if (inputs.macro.benchmark === 'safelyManaged') {
    out('People without safely managed sanitation', bc.safeManagementPeopleUrban + bc.safeManagementPeopleRural, 'people', `${Math.round(bc.safeManagementPeopleUrban)} urban, ${Math.round(bc.safeManagementPeopleRural)} rural`);
    out('Upfront investment in safe management (part of the total)', bc.safeManagementUpfrontUSD, 'USD', `${bcNote}. Excludes running costs of emptying and treatment.`);
  }
  out(`Upfront investment to reach ${inputs.macro.benchmark === 'safelyManaged' ? 'safely managed' : 'basic'} sanitation`, bc.upfrontUSD, 'USD', bcNote);
  const period = `${bc.horizonYears} years at ${pct(inputs.macro.discountRate)}%`;
  out('Present value of building', bc.pvCapitalUSD, 'USD', period);
  out('Present value of renewals (net of value left at the end)', bc.pvRenewalUSD, 'USD', period);
  out('Present value of upkeep', bc.pvUpkeepUSD, 'USD', period);
  out('Present value of emptying and treatment', bc.pvEmptyingUSD, 'USD', period);
  out('Present value of all costs', bc.pvCostUSD, 'USD', period);
  out('Present value of benefits', bc.pvBenefitUSD, 'USD', period);
  out('Net present value', bc.npvUSD, 'USD', period);
  out('Benefit-cost ratio', bc.ratio, 'ratio', `${SCENARIO_LABELS[inputs.programme.scenario]} scenario. ${bcNote}`);
  out('Payback period (undiscounted)', bc.paybackYears ?? 'never', 'years', `${bcNote}. ${bc.paybackWithinLife ? 'Within' : 'Not within'} the average ${bc.averageLifespan.toFixed(1)}-year life.`);
  const byScenario = runBenefitCostScenarios(inputs);
  SCENARIO_KEYS.forEach((k) => {
    out(`Benefit-cost ratio, ${SCENARIO_LABELS[k]} scenario`, byScenario[k].ratio, 'ratio', period);
    out(`Net present value, ${SCENARIO_LABELS[k]} scenario`, byScenario[k].npvUSD, 'USD', period);
  });
  const prog = calculateProgrammeOutputs(inputs);
  out('Programme benefit per year once complete', prog.totalCostUSD, 'USD/year', 'Losses avoided by the programme as specified (reach, use, functioning)');
  out('Community coverage before / after', `${pct(prog.coverageBefore).toFixed(1)}% / ${pct(prog.coverageAfter).toFixed(1)}%`, '%');
  out('Child deaths avoided per year (all causes, beyond diarrhoea)', prog.childDeathsExtra, 'deaths/year', 'Counted only where larger than the diarrhoea deaths; never added to them');
  out('Stunting before / after', `${pct(prog.stuntingBefore).toFixed(1)}% / ${pct(prog.stuntingAfter).toFixed(1)}%`, '%', `Height-for-age gain ${prog.hazGain.toFixed(3)} SD`);
  out('Benefit to households (treatment paid out of pocket, funerals)', prog.perspectives.householdSavings, 'USD/year', 'Perspectives overlap; do not add them');
  out('Benefit to government (public health spending)', prog.perspectives.governmentSavings, 'USD/year', 'Perspectives overlap; do not add them');
  out('Benefit to GDP (output, earnings)', prog.perspectives.gdpProductivity, 'USD/year', 'Perspectives overlap; do not add them');
  out('Benefit to welfare (total)', prog.perspectives.welfare, 'USD/year', 'Perspectives overlap; do not add them');

  const sens = runSensitivity(inputs);
  out('Conservative scenario total', sens.conservative, 'USD/year', 'Every uncertain input at the end of its range that lowers the total');
  out('Upper scenario total', sens.upper, 'USD/year', 'Every uncertain input at the end of its range that raises the total');
  sens.rows.forEach((r) => out(`Sensitivity: ${r.label}`, `${Math.round(r.lowTotal)} to ${Math.round(r.highTotal)}`, 'USD/year (total at low / high)', r.basis));

  const content = rows.map((row) => row.map((cell) => csvEscape(cell as string | number | boolean | undefined)).join(',')).join('\n');
  const filename = `${countryName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-sanitation-analysis.csv`;
  triggerDownload(content, filename, 'text/csv;charset=utf-8;');
};

export const COST_LABELS: Record<string, string> = {
  healthCare: 'Health care',
  productivity: 'Days lost to illness',
  mortality: 'Premature deaths (diarrhoea)',
  childDeaths: 'Child deaths (other causes)',
  nutrition: 'Child growth (future earnings)',
  accessTime: 'Time lost (open defecation, shared toilets)',
  carbon: 'Greenhouse gas emissions',
  choleraAndFunerals: 'Cholera and funerals',
  tourism: 'Tourism losses',
  wider: 'Wider benefits (chosen by the user)',
};

/** How the health loss is valued, as a phrase ("valued by …"). */
export const MORTALITY_LABELS: Record<MortalityMethod, string> = {
  humanCapital: 'human capital (lost output by age at death)',
  vsl: 'the value of a statistical life (Robinson et al. 2019)',
  daly: 'healthy years lost (DALYs × GDP per person)',
};

/** Label for a cost line; the mortality line covers illness too when valued per DALY. */
export const costLabel = (key: string, outputs?: Pick<ModelOutputs, 'mortalityMethod'>): string =>
  key === 'mortality' && outputs?.mortalityMethod === 'daly'
    ? 'Healthy years lost (deaths and illness)'
    : COST_LABELS[key] ?? key;

export const getAdvocacySummary = (outputs: ModelOutputs) => {
  const breakdown = costEntries(outputs)
    .map(([key, value]) => ({
      key,
      label: costLabel(key, outputs),
      value,
      share: outputs.totalCostUSD > 0 ? (value / outputs.totalCostUSD) * 100 : 0,
    }))
    .sort((a, b) => b.value - a.value);

  return {
    headline: `${formatCurrency(outputs.totalCostUSD)} lost each year`,
    percentGdp: `${formatNumber(outputs.percentGDP)}% of GDP`,
    topDrivers: breakdown.slice(0, 4),
  };
};
