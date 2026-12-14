import {
  DEFAULT_PROGRAMME, DEFAULT_RANGES, DEFAULT_WIDER, EMISSION_PRESETS, SM_EMISSION_PRESETS, LDC_MEDIANS, FALLBACK_INVESTMENT_COSTS, FSM_OPERATING_COST, HAZ_SD, LATRINE_UPGRADE,
  SAFE_MANAGEMENT_COSTING, SANITATION_COSTING, SANITATION_RELATIVE_RISK, SCENARIO_EFFECTS,
} from '../constants';
import { CountryApiData, DataSourceInfo, DataSourceMap, ModelInputs, UncertaintyRanges } from '../types';
import EVIDENCE from '../data/countryEvidence.json';
import SANITATION_UNIT_COSTS from '../data/sanitationUnitCosts.json';
import SANITATION_LADDER from '../data/sanitationLadder.json';
import WHO_BURDEN from '../data/whoBurden.json';
import { AGE_AT_DEATH_UNDER5, STANDARD_LIFE_EXPECTANCY } from './calculations';

type RawFieldKey = keyof CountryApiData['fields'];

const DEFAULT_ANALYSIS_YEAR = 2023;

/**
 * Evidence behind the default assumptions. ASSUMPTIONS.md gives the full reasoning and sources.
 *
 * Country health figures come from data/whoBurden.json (scripts/build-who-burden.py): WHO's 2026 estimates for
 * 2000-2023 of diarrhoea deaths, deaths and DALYs attributable to unsafe sanitation, the attributable fraction, and
 * WHO's own estimates of basic and sewered sanitation coverage. Cholera case reports and WHO-CHOICE unit costs
 * (Stenberg et al. 2018) come from data/countryEvidence.json (scripts/build-evidence.mjs).
 *
 * Global figures, used only for Tuvalu, which WHO does not cover (WHO 2023):
 * - 1.4 million deaths attributable to unsafe WASH in 2019, of which 1,035,000 are diarrhoea deaths.
 * - 69% of all diarrhoea deaths are attributable to unsafe WASH combined (water + sanitation + hygiene).
 * - 564,000 diarrhoea deaths are attributable to unsafe sanitation on its own.
 * - 273,000 WASH-attributable diarrhoea deaths are in children under 5.
 */
const WASH_DEATHS_DIARRHOEA_SHARE = 1035 / 1400;
const WASH_DIARRHOEA_PAF = 0.69;
const TOTAL_DIARRHOEA_DEATHS_2019 = 1035 / WASH_DIARRHOEA_PAF; // thousand, about 1.5 million
export const SANITATION_DIARRHOEA_PAF = Math.round((564 / TOTAL_DIARRHOEA_DEATHS_2019) * 100) / 100; // 0.38
const UNDER5_SHARE_OF_DIARRHOEA_DEATHS = 273 / 1035; // about 0.26
// Haacker, Hallett & Atun (2020) Health Policy Plan: at least 5% for low- and lower-middle-income countries.
export const DEFAULT_DISCOUNT_RATE = 0.05;
// Extra time per person per day for open defecation vs a home latrine: about 10 minutes
// (Hickling & Hutton 2014, 2.5 days/year; Radin et al. 2020, 4–12 min per visit).
export const OD_HOURS_PER_DAY = 10 / 60;
// Extra time at a shared toilet compared with an own toilet: 2 minutes a day (v3.5.0, was 5). Not well measured;
// sanitation programmes save about 3 minutes per trip, mostly by ending open defecation (Sharma Waddington et al. 2025),
// and most shared toilets are near the home, so the saving from shared to own is well below open defecation's 10.
export const SHARED_HOURS_PER_DAY = 2 / 60;
// Value of a DALY: 1 × GDP per person, the middle of 0.5× (Woods et al. 2016) to 3× (WHO CMH 2001).
export const DALY_VALUE_MULTIPLE = 1;
// Drugs and supplies, not included in WHO-CHOICE unit costs (approximate).
const DRUGS_OUTPATIENT_USD = 0.5; // oral rehydration salts + 10-day zinc course
const DRUGS_INPATIENT_USD = 3; // IV fluids, ORS, zinc, antibiotics when needed
const DAYS_PER_ADMISSION = 3;
const CHOLERA_DAYS_LOST = 4;
// Fallback for the VSL transfer if the US series fails to load (US GDP per person, 2023, World Bank).
const US_GDP_PER_CAPITA_FALLBACK = 82769;

interface Interval { value: number; low: number; high: number }
interface CountryEvidence {
  cholera?: { averageCases: number; yearsReported: number; firstYear: number | null; lastYear: number | null };
  whoChoice?: { outpatientVisitUSD2010: Interval; bedDayUSD2010: Interval; priceLevelEstimated?: boolean };
}
const EVIDENCE_BY_COUNTRY = (EVIDENCE as { countries: Record<string, CountryEvidence> }).countries;

/** WHO 2026 burden estimates: [estimate, lower, upper] (95% uncertainty interval). */
type Triple = [number, number, number];
interface WhoBurdenYear {
  population: number;
  diarrhoeaDeaths: Triple;
  diarrhoeaDeathsUnder5?: Triple;
  sanitationDeaths?: Triple;
  sanitationDeathsUnder5?: Triple;
  sanitationDalys?: Triple;
  sanitationDalysUnder5?: Triple;
  sthDeaths?: Triple; // soil-transmitted helminths, all attributed to unsafe WASH by WHO
  sthDalys?: Triple;
  sanitationPaf: Triple;
  basic: Triple; // share of the population with at least basic sanitation (WHO's estimate)
  sewer: Triple; // share with basic sanitation connected to a sewer
}
const WHO_BURDEN_BY_COUNTRY = (WHO_BURDEN as unknown as { countries: Record<string, Record<string, WhoBurdenYear>> }).countries;
const WHO_BURDEN_LABEL = 'WHO 2026';
const WHO_BURDEN_SOURCE = 'WHO (2026), Burden of disease from unsafe drinking-water, sanitation and hygiene, 2000–2023';
const WHO_BURDEN_LINK = 'https://www.who.int/data/gho/data/themes/topics/wash';
const interval = (t: Triple): Interval => ({ value: t[0], low: t[1], high: t[2] });

/** Latest WHO year at or before the analysis year (or the earliest WHO year if the analysis year is older). */
const whoBurdenFor = (isoCode: string, year: number): { year: number; data: WhoBurdenYear } | null => {
  const byYear = WHO_BURDEN_BY_COUNTRY[isoCode];
  if (!byYear) return null;
  const years = Object.keys(byYear).map(Number).sort((a, b) => a - b);
  const chosen = [...years].reverse().find((y) => y <= year) ?? years[0];
  return chosen ? { year: chosen, data: byYear[String(chosen)] } : null;
};

/**
 * Share of WHO's sanitation burden that bringing everyone up to at least basic sanitation would remove.
 * WHO's attributable fraction compares current exposure with everyone on basic sanitation connected to a sewer:
 * with relative risks 1 (limited, unimproved, open defecation), rrBasic (basic, no sewer) and 0.53 (basic, sewer),
 * R = p_none + rrBasic·p_basic + 0.53·p_sewer and the burden is (R − 0.53) ÷ R of diarrhoea. Moving everyone
 * without basic to basic lowers R by (1 − rrBasic)·p_none, so the share is (1 − rrBasic)·p_none ÷ (R − 0.53).
 * This 3-level model reproduces WHO's published attributable fractions (2023, all countries, within 0.02).
 */
export const basicShareOfBurden = (basic: number, sewer: number, rrBasic: number = SANITATION_RELATIVE_RISK.basicNotSewered.value): number => {
  const rrSewer = SANITATION_RELATIVE_RISK.basicSewered;
  const pNone = Math.max(0, 1 - basic);
  const pSewer = Math.min(Math.max(0, sewer), basic);
  const pBasic = basic - pSewer;
  const excess = pNone + rrBasic * pBasic + rrSewer * pSewer - rrSewer;
  if (excess <= 0) return 0;
  return Math.min(1, Math.max(0, ((1 - rrBasic) * pNone) / excess));
};

const getField = (rawData: CountryApiData | null | undefined, key: RawFieldKey) => rawData?.fields[key];
const has = (v: number | null | undefined): v is number => v !== null && v !== undefined && Number.isFinite(v);
const round = (x: number, d = 3) => Number.parseFloat(x.toFixed(d));
const ratioRange = (i: Interval, basis: string) =>
  ({ low: round(i.low / i.value, 3), high: round(i.high / i.value, 3), basis });

const withTone = (source: DataSourceInfo, overrides: Partial<DataSourceInfo> = {}): DataSourceInfo => ({
  ...source,
  ...overrides,
});

const derivedFrom = (
  source: DataSourceInfo | undefined,
  label: string,
  notes: string,
  tone: DataSourceInfo['tone'] = source?.fallbackUsed ? 'warning' : 'neutral'
): DataSourceInfo => ({
  label,
  kind: 'derived',
  sourceName: source?.sourceName || 'Model derivation',
  indicatorCode: source?.indicatorCode,
  requestedYear: source?.requestedYear,
  actualYear: source?.actualYear,
  fallbackUsed: source?.fallbackUsed,
  fallbackDirection: source?.fallbackDirection,
  tone,
  notes,
  link: source?.link,
});

const estimateSource = (label: string, notes: string): DataSourceInfo => ({
  label,
  kind: 'estimate',
  sourceName: 'Model estimate',
  tone: 'warning',
  notes,
});

const assumptionSource = (label: string, notes: string): DataSourceInfo => ({
  label,
  kind: 'assumption',
  sourceName: 'Model assumption',
  tone: 'neutral',
  notes,
});

const whoSource = (label: string, notes: string, link = 'https://www.who.int/data/gho/data/themes/topics/wash'): DataSourceInfo => ({
  label,
  kind: 'api',
  sourceName: 'WHO Global Health Observatory',
  tone: 'success',
  notes,
  link,
});

/** WHO 2026 burden estimates for a given year (analysis year requested). */
const whoBurdenSource = (notes: string, requestedYear: number, actualYear: number, label = `${WHO_BURDEN_LABEL} (${actualYear} data)`): DataSourceInfo => ({
  label,
  kind: 'derived',
  sourceName: WHO_BURDEN_SOURCE,
  requestedYear,
  actualYear,
  fallbackUsed: actualYear !== requestedYear,
  fallbackDirection: actualYear < requestedYear ? 'earlier' : actualYear > requestedYear ? 'later' : undefined,
  tone: 'success',
  notes,
  link: WHO_BURDEN_LINK,
});

interface UnitCosts {
  urbanSepticTank: number; urbanPitLatrine: number; ruralPourFlushPit: number; ruralDryPit: number;
  // Safely managed, incremental to the latrine (table E.1 columns 12-15)
  urbanSewerageTreatment: number; urbanSepticFSM: number; ruralPitSewerageTreatment: number; ruralPitFSM: number;
}
const UNIT_COSTS = SANITATION_UNIT_COSTS as Record<string, UnitCosts>;
interface LadderArea {
  basic: number | null; limited: number | null; unimproved: number | null; openDefecation: number | null;
  safelyManaged: number | null; sewer: number | null;
}
type LadderYear = { u: LadderArea; r: LadderArea };
const LADDER = (SANITATION_LADDER as { countries: Record<string, Record<string, LadderYear>> }).countries;
const INVESTMENT_KEYS = [
  'capitalCostUrban', 'capitalCostRural', 'upgradeShareUrban', 'upgradeShareRural', 'upgradeCostPerPerson', 'programmeShare',
  'upkeepShare', 'lifespanUrban', 'lifespanRural', 'sewerCostUrban', 'sewerCostRural', 'onsiteCostUrban', 'onsiteCostRural',
  'safeManagementLifespan', 'safeManagementUpkeepShare',
] as const;

/** Latest JMP service-ladder year at or before the analysis year. */
const latestLadder = (isoCode: string, year: number): { year: number; data: LadderYear } | null => {
  const years = Object.keys(LADDER[isoCode] ?? {}).map(Number).filter((y) => y <= year).sort((a, b) => b - a);
  return years.length ? { year: years[0], data: LADDER[isoCode][String(years[0])] } : null;
};

/**
 * Median ratio of safely managed to basic coverage among the countries with a JMP estimate, for one area and year.
 * Used where JMP has no safely managed estimate for a country (13 of the 45 in urban areas).
 */
const medianSafelyManagedRatio = (area: 'u' | 'r', year: number): number => {
  const ratios = Object.keys(LADDER)
    .map((code) => latestLadder(code, year)?.data[area])
    .filter((a): a is LadderArea => !!a && has(a.safelyManaged) && has(a.basic) && a.basic > 0)
    .map((a) => Math.min(1, a.safelyManaged! / a.basic!))
    .sort((a, b) => a - b);
  if (!ratios.length) return 0.5;
  const mid = Math.floor(ratios.length / 2);
  return ratios.length % 2 ? ratios[mid] : (ratios[mid - 1] + ratios[mid]) / 2;
};

/**
 * Cost of reaching basic sanitation (benefit-cost comparison), from Hutton & Varughese (2016, World Bank):
 * country capital costs per person (table E.1, US$ 2015, hardware + software), the baseline technology mix
 * (table D.1) and life, capital maintenance and operating costs (table D.2).
 */
const estimateInvestment = (
  isoCode: string,
  inflator: number | null,
  year: number,
  urbanShare: number,
  withoutBasicUrban: number,
  withoutBasicRural: number,
  sources: DataSourceMap
) => {
  const c = UNIT_COSTS[isoCode];
  const K = SANITATION_COSTING;
  if (!c) {
    for (const key of INVESTMENT_KEYS) {
      sources[key] = estimateSource('Fallback', `No World Bank unit costs for this country, so Malawi's values from ${K.source} are used. Replace with national costs.`);
    }
    return { ...FALLBACK_INVESTMENT_COSTS };
  }

  const f = inflator ?? 1;
  const septic = c.urbanSepticTank * f;
  const pitUrban = c.urbanPitLatrine * f;
  const pourFlush = c.ruralPourFlushPit * f;
  const dryPit = c.ruralDryPit * f;
  const septicCapital = K.urbanSepticShare * septic;
  const pitCapitalUrban = (1 - K.urbanSepticShare) * pitUrban;
  const urban = septicCapital + pitCapitalUrban;
  const rural = K.ruralPourFlushShare * pourFlush + (1 - K.ruralPourFlushShare) * dryPit;
  const lifespanUrban = urban > 0 ? (septicCapital * K.lifespanSeptic + pitCapitalUrban * K.lifespanPit) / urban : K.lifespanPit;

  // Yearly upkeep as a share of capital: capital maintenance (30% once per life) + operating costs (pits only).
  const septicUpkeep = K.capitalMaintenanceShare / K.lifespanSeptic;
  const pitUpkeep = K.pitOperatingShare + K.capitalMaintenanceShare / K.lifespanPit;
  const wUrban = urbanShare * withoutBasicUrban;
  const wRural = (1 - urbanShare) * withoutBasicRural;
  const capital = wUrban * urban + wRural * rural;
  const upkeep = capital > 0
    ? (wUrban * (septicCapital * septicUpkeep + pitCapitalUrban * pitUpkeep) + wRural * rural * pitUpkeep) / capital
    : pitUpkeep;

  // People with an unimproved latrine (pit without a slab) only need an upgrade, not a new latrine (JMP ladder).
  const latest = latestLadder(isoCode, year);
  const ladderYear = latest?.year;
  const ladder = latest?.data;
  const upgradeShare = (area?: LadderArea) => {
    if (!area || !has(area.unimproved) || !has(area.basic) || area.basic >= 100) return 0;
    return Math.min(1, Math.max(0, area.unimproved / (100 - area.basic)));
  };
  const upgradeShareUrban = upgradeShare(ladder?.u);
  const upgradeShareRural = upgradeShare(ladder?.r);
  const U = LATRINE_UPGRADE;
  const upgradeCost = (U.slabCostPerHousehold * (1 + U.softwareShare) / U.householdSize) * f;

  const usd = (x: number) => `US$${x.toFixed(0)}`;
  const priceNote = inflator
    ? `World Bank costs per person in ${K.priceYear} US$, including hardware and software (promotion, supervision), inflated to ${year} with the US GDP deflator (× ${f.toFixed(2)}).`
    : `World Bank costs per person in ${K.priceYear} US$, including hardware and software. Not inflated: the US GDP deflator could not be loaded, so these are somewhat low.`;
  const caveat = 'Where the study had no data for a country it extrapolated from a similar country, so treat these as order-of-magnitude costs and replace them with national costs where you have them.';
  const tone: DataSourceInfo['tone'] = inflator ? 'success' : 'warning';
  const wb = (label: string, notes: string): DataSourceInfo =>
    ({ label, kind: 'derived', sourceName: K.source, tone, link: K.link, notes });
  const pct = (x: number) => `${(x * 100).toFixed(x < 0.1 ? 2 : 1).replace(/\.?0+$/, '')}%`;

  sources.capitalCostUrban = wb('World Bank (Hutton & Varughese 2016)',
    `Half flush toilets to a septic tank (${usd(septic)}) and half pit latrines (${usd(pitUrban)}), the study's baseline mix for urban basic sanitation. Lower if everyone gets a pit latrine, higher with all septic tanks. ${priceNote} ${caveat}`);
  sources.capitalCostRural = wb('World Bank (Hutton & Varughese 2016)',
    `Half pour-flush pit latrines (${usd(pourFlush)}) and half dry pit latrines (${usd(dryPit)}), the study's baseline mix for rural basic sanitation. ${priceNote} ${caveat}`);
  sources.programmeShare = wb('Included in build cost',
    'Set to 0% because the World Bank unit costs already include software (programme management and behaviour change): 10% of hardware in towns and 20% in rural areas. Add more here only for costs beyond that, such as reaching the last, hardest-to-serve households.');
  sources.upkeepShare = wb('World Bank (Hutton & Varughese 2016)',
    `Pit latrines: operating costs of ${pct(K.pitOperatingShare)} of the build cost a year plus capital maintenance of ${pct(K.capitalMaintenanceShare)} once in an ${K.lifespanPit}-year life (${pct(pitUpkeep)} a year in all). Septic tanks: capital maintenance of ${pct(K.capitalMaintenanceShare)} over a ${K.lifespanSeptic}-year life (${pct(septicUpkeep)} a year); the study gives no operating cost, so pit emptying is left out. Weighted by the money spent on each.`);
  sources.lifespanUrban = wb('World Bank (Hutton & Varughese 2016)',
    `Average of septic tanks (${K.lifespanSeptic} years) and pit latrines (${K.lifespanPit} years), weighted by their build cost.`);
  sources.lifespanRural = wb('World Bank (Hutton & Varughese 2016)', `${K.lifespanPit} years for pit latrines. Replacement after that is a new investment.`);

  const jmp = (area: 'u' | 'r', label: string): DataSourceInfo => {
    const a = ladder?.[area];
    return ladder && a
      ? {
          label: `JMP ${ladderYear}`, kind: 'derived', sourceName: 'WHO/UNICEF JMP', tone: 'success', link: 'https://washdata.org/data/household',
          requestedYear: year, actualYear: ladderYear,
          notes: `Of the ${label} population without at least basic sanitation, the share using an unimproved latrine (a pit without a slab or platform, hanging or bucket latrine): ${a.unimproved?.toFixed(1)}% of ${(100 - (a.basic ?? 0)).toFixed(1)}%. They need an upgrade rather than a new latrine. The rest share an improved latrine with other households (${a.limited?.toFixed(1)}%), who need their own, or defecate in the open (${a.openDefecation?.toFixed(1)}%), who need a new one.`,
        }
      : estimateSource('No JMP data', 'No JMP service-ladder data, so everyone without basic sanitation is costed for a new latrine.');
  };
  sources.upgradeShareUrban = jmp('u', 'urban');
  sources.upgradeShareRural = jmp('r', 'rural');
  sources.upgradeCostPerPerson = {
    label: U.source, kind: 'derived', sourceName: `${U.source} (rural Tanzania)`, tone: 'neutral', link: U.link,
    notes: `A concrete latrine platform (SanPlat) cost US$${U.slabCostPerHousehold} per household to supply in rural Tanzania (plastic platform US$${U.plasticSlabCostPerHousehold}). Plus ${U.softwareShare * 100}% for promotion and supervision (World Bank study), divided by ${U.householdSize} people per household (assumption) and inflated from ${U.priceYear} (× ${f.toFixed(2)}). Treat as a low estimate: some unimproved pits need rebuilding, not just a slab.`,
  };

  // Safely managed: safe emptying, transport and treatment (or a sewer), on top of the latrine (tables D.1, E.1).
  const S = SAFE_MANAGEMENT_COSTING;
  const sewerUrban = c.urbanSewerageTreatment * f;
  const fsmUrban = c.urbanSepticFSM * f;
  const sewerRural = c.ruralPitSewerageTreatment * f;
  const fsmRural = c.ruralPitFSM * f;
  const safeUpkeep = S.capitalMaintenanceShare / S.lifespan;
  const smNote = 'Only used at the safely managed benchmark, for everyone without safely managed sanitation (people without basic also need a latrine, costed above). The sewer share under the programme settings sets the mix (the study\'s baseline is half and half).';
  sources.sewerCostUrban = wb('World Bank (Hutton & Varughese 2016)',
    `On top of the toilet: sewer connection with wastewater treatment, per person. ${smNote} ${priceNote} ${caveat}`);
  sources.sewerCostRural = wb('World Bank (Hutton & Varughese 2016)',
    `On top of the latrine: sewerage with treatment, per person (rarely used in rural areas). ${smNote} ${priceNote}`);
  sources.onsiteCostUrban = wb('World Bank (Hutton & Varughese 2016)',
    `On top of the toilet: septic tank emptying with faecal sludge treatment (capital), per person. Running costs of emptying are a separate programme input. ${smNote} ${priceNote}`);
  sources.onsiteCostRural = wb('World Bank (Hutton & Varughese 2016)',
    `On top of the latrine: pit emptying with faecal sludge treatment (capital), per person. Many rural pits are safely managed by being covered and left in place, which costs less, so this is on the high side for rural areas. ${smNote} ${priceNote}`);
  sources.safeManagementLifespan = wb('World Bank (Hutton & Varughese 2016)', `${S.lifespan} years for sewerage, septic tanks and treatment plants.`);
  sources.safeManagementUpkeepShare = wb('World Bank (Hutton & Varughese 2016)',
    `Capital maintenance of ${pct(S.capitalMaintenanceShare)} of the build cost once in a ${S.lifespan}-year life (${pct(safeUpkeep)} a year). The study gives no operating cost for emptying, transport or running treatment plants, so the yearly cost is understated: add your own figure here if you have one.`);

  return {
    sewerCostUrban: round(sewerUrban, 1),
    sewerCostRural: round(sewerRural, 1),
    onsiteCostUrban: round(fsmUrban, 1),
    onsiteCostRural: round(fsmRural, 1),
    safeManagementLifespan: S.lifespan,
    safeManagementUpkeepShare: round(safeUpkeep, 3),
    capitalCostUrban: round(urban, 1),
    capitalCostRural: round(rural, 1),
    upgradeShareUrban: round(upgradeShareUrban),
    upgradeShareRural: round(upgradeShareRural),
    upgradeCostPerPerson: round(upgradeCost, 2),
    programmeShare: 0,
    upkeepShare: round(upkeep, 3),
    lifespanUrban: round(lifespanUrban, 1),
    lifespanRural: K.lifespanPit,
  };
};

/**
 * Estimates the model inputs for a country from World Bank data and the WHO evidence snapshot.
 */
export const estimateInputs = (
  rawData: CountryApiData | null | undefined,
  isoCode: string,
  currencyCode: string
): { inputs: ModelInputs; sources: DataSourceMap } => {
  const sources: DataSourceMap = {};
  const ranges: UncertaintyRanges = { ...DEFAULT_RANGES };
  const evidence: CountryEvidence = EVIDENCE_BY_COUNTRY[isoCode] || {};
  const analysisYear = rawData?.analysisYear || DEFAULT_ANALYSIS_YEAR;

  // --- Macro ---
  const gdpField = getField(rawData, 'gdpPerCapita');
  const gdpPerCapita = gdpField?.value || 1000;
  sources.gdpPerCapita = gdpField?.value
    ? withTone(gdpField.source)
    : estimateSource('Default GDP estimate', 'World Bank GDP per capita was unavailable, so a conservative USD 1,000 fallback was used.');

  const exchangeRateField = getField(rawData, 'exchangeRate');
  const exchangeRate = exchangeRateField?.value || 1;
  sources.exchangeRate = exchangeRateField?.value
    ? withTone(exchangeRateField.source, exchangeRateField.source.kind === 'api' && exchangeRateField.source.indicatorCode
        ? { notes: `${exchangeRateField.source.notes} Official rate for the analysis year, so local-currency figures are in the same year's prices as the US$ figures.` }
        : {})
    : estimateSource('Default FX rate', 'No exchange rate was available, so 1.0 was used for local-currency conversion.');

  const hourlyWage = (gdpPerCapita / (260 * 8)) * 0.8;
  sources.hourlyWage = gdpField?.value
    ? derivedFrom(
        gdpField.source,
        'Derived from GDP per capita',
        `Hourly wage proxy derived from GDP per capita (${gdpPerCapita.toFixed(0)} USD) using 260 working days and an 80% wage-to-GDP adjustment.`
      )
    : estimateSource('Estimated hourly wage', 'Hourly wage estimated from fallback GDP per capita.');

  const usGdpPerCapita = rawData?.usGdpPerCapita || US_GDP_PER_CAPITA_FALLBACK;
  sources.usGdpPerCapita = rawData?.usGdpPerCapita
    ? { label: `World Bank ${analysisYear}`, kind: 'api', sourceName: 'World Bank Open Data', indicatorCode: 'NY.GDP.PCAP.CD', tone: 'success', notes: 'GDP per person of the United States, not of this country. Used only to scale the US value of a statistical life (160 × US income) down to this country\'s income.' }
    : estimateSource('Fallback', 'US GDP per person (2023) used because the World Bank series did not load.');
  sources.vslIncomeElasticity = assumptionSource(
    'Robinson et al. 2019',
    'Value of a statistical life = 160 × US income × (country income ÷ US income)^1.5, but at least 20 × income per person (Robinson, Hammitt & O\'Keeffe, Journal of Benefit-Cost Analysis 2019, reference case). An elasticity of 1.0 gives 160 × income per person, a common upper bound.'
  );

  // --- Population ---
  const populationField = getField(rawData, 'population');
  const population = populationField?.value || 10000000;
  sources.population = populationField?.value
    ? withTone(populationField.source)
    : estimateSource('Default population estimate', 'World Bank population was unavailable, so 10 million was used.');

  const washMortalityField = getField(rawData, 'washMortality');
  const birthRateField = getField(rawData, 'birthRate');
  const u5MortalityField = getField(rawData, 'mortalityUnder5Rate');
  const healthExpField = getField(rawData, 'healthExpenditure');
  const stuntingField = getField(rawData, 'stuntingPrevalence');
  const odField = getField(rawData, 'openDefecation');
  const sanitationField = getField(rawData, 'basicSanitation');
  const tourismField = getField(rawData, 'tourismReceipts');
  const urbanField = getField(rawData, 'urbanShare');
  const odUrbanField = getField(rawData, 'openDefecationUrban');
  const odRuralField = getField(rawData, 'openDefecationRural');
  const basicUrbanField = getField(rawData, 'basicSanitationUrban');
  const basicRuralField = getField(rawData, 'basicSanitationRural');
  const childrenField = getField(rawData, 'children0to14Share');

  const birthRate = birthRateField?.value || 25;
  const u5MortalityRate = u5MortalityField?.value || 40;

  // Share of the population under 5: five annual birth cohorts, less roughly half of under-5 deaths.
  const under5Share = birthRateField?.value
    ? Math.min(0.25, 5 * (birthRate / 1000) * (1 - u5MortalityRate / 2000))
    : 0.15;
  sources.under5Share = birthRateField?.value
    ? derivedFrom(
        birthRateField.source,
        'Derived from birth rate',
        `Five annual birth cohorts (crude birth rate ${birthRate.toFixed(1)} per 1,000) less about half of under-5 deaths. Used to split diarrhoea cases between age groups and to size the yearly cohort for stunting.`
      )
    : estimateSource('Default under-5 share', 'Birth rate was unavailable, so 15% (typical for sub-Saharan Africa) was used.');

  const children5to14Share = has(childrenField?.value)
    ? Math.max(0, childrenField!.value! / 100 - under5Share)
    : 0.27;
  sources.children5to14Share = has(childrenField?.value)
    ? derivedFrom(childrenField!.source, 'Derived from population aged 0-14', `Population aged 0-14 (${childrenField!.value!.toFixed(1)}%) minus the under-5 share. Children's time is valued at a lower rate than adults'.`)
    : estimateSource('Default', 'Population aged 0-14 was unavailable, so 27% aged 5-14 was assumed.');

  // --- Health: deaths and the sanitation share ---
  // Deaths inputs are ALL diarrhoea deaths; the sanitation share is applied in the calculation.
  let diarrheaDeathsUnder5 = 0;
  let diarrheaDeathsOver5 = 0;
  let attribution = SANITATION_DIARRHOEA_PAF;
  let ageAtDeathOver5 = 45;
  let basicShare = 0;
  let diarrheaDalys = 0;
  let sthDalys = 0;
  const burden = whoBurdenFor(isoCode, analysisYear);
  const fmt = (x: number) => Math.round(x).toLocaleString('en-US');
  const pct0 = (x: number) => `${Math.round(x * 100)}%`;

  if (burden) {
    const w = burden.data;
    const whoYear = burden.year;
    const src = (notes: string, label?: string) => whoBurdenSource(notes, analysisYear, whoYear, label);
    // WHO's counts are for its own population estimate; scale them to the World Bank population used here.
    const scale = w.population > 0 ? population / w.population : 1;
    const allDeaths = w.diarrhoeaDeaths[0] * scale;
    const u5Deaths = (w.diarrhoeaDeathsUnder5?.[0] ?? w.diarrhoeaDeaths[0] * UNDER5_SHARE_OF_DIARRHOEA_DEATHS) * scale;
    diarrheaDeathsUnder5 = Math.round(u5Deaths);
    diarrheaDeathsOver5 = Math.round(allDeaths - u5Deaths);
    const paf = w.sanitationPaf[0];
    attribution = round(paf, 3);
    ranges.attributionToSanitation = ratioRange(interval(w.sanitationPaf), 'WHO 2026 country 95% uncertainty interval');
    ranges.diarrheaDeaths = ratioRange(interval(w.diarrhoeaDeaths), 'WHO 2026 country 95% uncertainty interval');

    const sanDeaths = (w.sanitationDeaths?.[0] ?? w.diarrhoeaDeaths[0] * paf) * scale;
    const scaleNote = Math.abs(scale - 1) > 0.005 ? ` WHO's counts are scaled to the World Bank population for ${analysisYear} (× ${scale.toFixed(3)}).` : '';
    if (w.sanitationDalys && paf > 0) {
      // WHO applies one attributable fraction to all ages, so all diarrhoea DALYs = sanitation DALYs ÷ PAF.
      diarrheaDalys = Math.round((w.sanitationDalys[0] / paf) * scale);
      if (w.sthDalys) {
        sthDalys = Math.round(w.sthDalys[0] * scale);
        sources.sthDalys = src(`Healthy years lost to soil-transmitted helminths (roundworm, whipworm, hookworm) in ${whoYear}: ${fmt(sthDalys)} (95% interval ${fmt(w.sthDalys[1] * scale)}–${fmt(w.sthDalys[2] * scale)}). WHO counts all of them as caused by unsafe water, sanitation and hygiene in low- and middle-income countries; the model counts only the part sanitation would remove.${scaleNote}`);
      }
      sources.diarrheaDalys = src(`All diarrhoea DALYs (healthy years of life lost to death and illness) in ${whoYear}: ${fmt(diarrheaDalys)}, of which WHO attributes ${fmt(w.sanitationDalys[0] * scale)} to unsafe sanitation (95% interval ${fmt(w.sanitationDalys[1] * scale)}–${fmt(w.sanitationDalys[2] * scale)}). Worked out as sanitation DALYs ÷ the attributable fraction. Used when deaths are valued per DALY.${scaleNote}`);
    }
    const deathsNote = `All diarrhoea deaths in ${whoYear}, WHO Global Health Estimates as used in WHO's 2026 WASH burden report: ${fmt(allDeaths)} (95% interval ${fmt(w.diarrhoeaDeaths[1] * scale)}–${fmt(w.diarrhoeaDeaths[2] * scale)}). WHO attributes ${fmt(sanDeaths)} of them to unsafe sanitation. The model applies the sanitation share for the chosen benchmark.${scaleNote}`;
    sources.diarrheaDeathsUnder5 = src(`${deathsNote} Under 5: ${fmt(u5Deaths)}.`);
    sources.diarrheaDeathsOver5 = src(`${deathsNote} Aged 5 and over: ${fmt(allDeaths - u5Deaths)}.`);
    sources.attributionToSanitation = src(
      `${pct0(paf)} of diarrhoea in this country in ${whoYear} is attributable to unsafe sanitation (95% interval ${pct0(w.sanitationPaf[1])}–${pct0(w.sanitationPaf[2])}). WHO measures this against everyone having basic sanitation connected to a sewer, the lowest-risk level with evidence. WHO does not estimate a separate effect for safely managed sanitation, so this is the burden used at the safely managed benchmark. Applied to cases, deaths and cholera.`
    );

    // Share of that burden that basic sanitation alone would remove, from WHO's own coverage estimates.
    const rr = SANITATION_RELATIVE_RISK;
    const [basic, sewer] = [w.basic[0], w.sewer[0]];
    basicShare = basicShareOfBurden(basic, sewer);
    const shareHigh = basicShareOfBurden(basic, sewer, rr.basicNotSewered.low);
    const shareLow = basicShareOfBurden(basic, sewer, rr.basicNotSewered.high);
    ranges.basicShareOfSanitationBurden = basicShare > 0
      ? { low: round(shareLow / basicShare), high: round(shareHigh / basicShare), basis: `${pct0(shareLow)}–${pct0(shareHigh)}: 95% interval of the relative risk for basic sanitation, ${rr.basicNotSewered.low}–${rr.basicNotSewered.high} (Wolf et al. 2022)` }
      : { low: 1, high: 1, basis: 'Everyone already has basic sanitation' };
    sources.basicShareOfSanitationBurden = {
      label: `Derived from WHO ${whoYear}`, kind: 'derived', sourceName: `${WHO_BURDEN_SOURCE}; ${rr.source}`, link: rr.link,
      requestedYear: analysisYear, actualYear: whoYear, tone: 'neutral',
      notes: `WHO's figures for ${whoYear}: ${pct0(1 - basic)} without basic sanitation, ${pct0(basic - sewer)} with basic sanitation not on a sewer, ${pct0(sewer)} with basic sanitation on a sewer. Relative risk of diarrhoea against no basic sanitation: ${rr.basicNotSewered.value} without a sewer (95% interval ${rr.basicNotSewered.low}–${rr.basicNotSewered.high}, so not statistically clear) and ${rr.basicSewered} with a sewer (${rr.source}, the model WHO uses). Bringing everyone without basic up to basic would remove ${pct0(basicShare)} of WHO's sanitation burden; the rest needs sewered or (by assumption) safely managed sanitation. This model reproduces WHO's published attributable fractions to within 2 percentage points. Used only at the basic benchmark.`,
    };

    // Average age at death over 5, from WHO DALYs per death: years of life lost ≈ standard life expectancy − age.
    const dalysO5 = (w.sanitationDalys?.[0] ?? 0) - (w.sanitationDalysUnder5?.[0] ?? 0);
    const deathsO5 = (w.sanitationDeaths?.[0] ?? 0) - (w.sanitationDeathsUnder5?.[0] ?? 0);
    // Where few people over 5 die, illness dominates their DALYs and the implied age is meaningless (below 15).
    const impliedAge = deathsO5 > 0 ? STANDARD_LIFE_EXPECTANCY - dalysO5 / deathsO5 : NaN;
    if (dalysO5 > 0 && deathsO5 > 0 && impliedAge < 15) {
      sources.ageAtDeathOver5 = assumptionSource('Model assumption', `Set to 45. WHO's figures for this country cannot be used to infer it: few deaths aged 5+ relative to illness, so DALYs per death (${(dalysO5 / deathsO5).toFixed(0)}) mostly reflect illness, not years of life lost.`);
    } else if (dalysO5 > 0 && deathsO5 > 0) {
      ageAtDeathOver5 = Math.round(Math.min(85, impliedAge));
      sources.ageAtDeathOver5 = src(
        `WHO's ${whoYear} figures give ${(dalysO5 / deathsO5).toFixed(0)} DALYs per sanitation-related diarrhoea death aged 5+. With WHO's standard life expectancy of about 92, that is an average age at death of about ${ageAtDeathOver5}. DALYs also count illness, so the true age is a little higher. Deaths after 64 lose no working years in the human capital method.`,
        `Derived from WHO ${whoYear} DALYs`
      );
    }
  } else if (washMortalityField?.value) {
    const totalWashDeaths = (washMortalityField.value / 100000) * population;
    const allDiarrhoeaDeaths = (totalWashDeaths * WASH_DEATHS_DIARRHOEA_SHARE) / WASH_DIARRHOEA_PAF;
    diarrheaDeathsUnder5 = Math.round(allDiarrhoeaDeaths * UNDER5_SHARE_OF_DIARRHOEA_DEATHS);
    diarrheaDeathsOver5 = Math.round(allDiarrhoeaDeaths * (1 - UNDER5_SHARE_OF_DIARRHOEA_DEATHS));
    const washNote = `No WHO sanitation estimate for this country. All diarrhoea deaths from WHO's WASH-attributable death rate (${washMortalityField.value.toFixed(1)} per 100,000, SDG 3.9.2): WASH deaths × 0.74 ÷ 0.69 (WHO 2023).`;
    sources.diarrheaDeathsUnder5 = derivedFrom(washMortalityField.source, 'Derived from WASH mortality', `${washNote} Under-5 share 26% (WHO 2023 global).`);
    sources.diarrheaDeathsOver5 = derivedFrom(washMortalityField.source, 'Derived from WASH mortality', `${washNote} Over-5 share 74%.`);
  } else {
    const annualBirths = population * (birthRate / 1000);
    const totalU5Deaths = annualBirths * (u5MortalityRate / 1000);
    diarrheaDeathsUnder5 = Math.round(totalU5Deaths * 0.09);
    diarrheaDeathsOver5 = Math.round(diarrheaDeathsUnder5 * (1 - UNDER5_SHARE_OF_DIARRHOEA_DEATHS) / UNDER5_SHARE_OF_DIARRHOEA_DEATHS);
    sources.diarrheaDeathsUnder5 = u5MortalityField?.value
      ? derivedFrom(u5MortalityField.source, 'Derived from under-5 mortality', 'No WHO sanitation estimate. Under-5 diarrhoea deaths estimated as 9% of all under-5 deaths (UNICEF/WHO).')
      : estimateSource('Estimated diarrhoea mortality', 'Diarrhoea deaths estimated from fallback birth and mortality rates.');
    sources.diarrheaDeathsOver5 = u5MortalityField?.value
      ? derivedFrom(u5MortalityField.source, 'Derived from under-5 mortality', 'Over-5 diarrhoea deaths scaled from under-5 deaths using the global age split (26% under 5, 74% over 5; WHO 2023).')
      : estimateSource('Estimated diarrhoea mortality', 'Over-5 diarrhoea deaths estimated relative to fallback under-5 deaths.');
  }
  if (!sources.attributionToSanitation) {
    sources.attributionToSanitation = assumptionSource(
      'WHO 2023 global',
      `No WHO country estimate, so the global figure is used: ${Math.round(SANITATION_DIARRHOEA_PAF * 100)}% of diarrhoea is attributable to unsafe sanitation alone (564,000 of about 1.5 million diarrhoea deaths in 2019; WHO 2023). Likely higher where sanitation coverage is low.`
    );
  }
  if (!sources.basicShareOfSanitationBurden) {
    // No WHO estimate: use JMP basic coverage (World Bank) and JMP sewer connections.
    const basic = has(sanitationField?.value) ? sanitationField!.value! / 100 : 0.5;
    const lad = latestLadder(isoCode, analysisYear);
    const urbanForSewer = has(urbanField?.value) ? urbanField!.value! / 100 : 0.3;
    const sewer = lad && has(lad.data.u.sewer) && has(lad.data.r.sewer)
      ? (urbanForSewer * lad.data.u.sewer + (1 - urbanForSewer) * lad.data.r.sewer) / 100
      : 0;
    basicShare = basicShareOfBurden(basic, sewer);
    const rr = SANITATION_RELATIVE_RISK;
    const shareHigh = basicShareOfBurden(basic, sewer, rr.basicNotSewered.low);
    const shareLow = basicShareOfBurden(basic, sewer, rr.basicNotSewered.high);
    if (basicShare > 0) {
      ranges.basicShareOfSanitationBurden = { low: round(shareLow / basicShare), high: round(shareHigh / basicShare), basis: `Relative risk for basic sanitation without a sewer ${rr.basicNotSewered.low}–${rr.basicNotSewered.high} (${rr.source})` };
    }
    sources.basicShareOfSanitationBurden = estimateSource('Derived from JMP coverage',
      `WHO has no estimate for this country, so JMP coverage is used: ${Math.round(basic * 100)}% with basic sanitation, ${(sewer * 100).toFixed(1)}% on a sewer. With WHO's relative risks (${rr.basicNotSewered.value} for basic without a sewer, ${rr.basicSewered} with one; ${rr.source}), bringing everyone up to basic would remove ${Math.round(basicShare * 100)}% of the sanitation burden. Used only at the basic benchmark.`);
  }
  if (!sources.ageAtDeathOver5) {
    sources.ageAtDeathOver5 = assumptionSource('Model assumption', 'Average age at death for diarrhoea deaths aged 5+ set to 45. No WHO DALY data for this country.');
  }
  if (!sources.diarrheaDalys) {
    // No WHO DALYs: years of life lost only (no illness), with WHO's standard life expectancy of about 92.
    diarrheaDalys = Math.round(
      diarrheaDeathsUnder5 * (STANDARD_LIFE_EXPECTANCY - AGE_AT_DEATH_UNDER5) +
      diarrheaDeathsOver5 * Math.max(0, STANDARD_LIFE_EXPECTANCY - ageAtDeathOver5)
    );
    sources.diarrheaDalys = estimateSource('Estimated from deaths',
      `No WHO DALY estimate for this country, so years of life lost are estimated from deaths: under-5 deaths × ${STANDARD_LIFE_EXPECTANCY - AGE_AT_DEATH_UNDER5} years and deaths aged 5+ × (${STANDARD_LIFE_EXPECTANCY} − average age at death). Illness is left out, so this is low.`);
  }

  // --- Health: incidence ---
  // The World Bank diarrhoea prevalence series (SH.STA.DIRH.ZS) has been archived, so incidence is set by income level.
  let incidenceU5 = 3.5;
  if (gdpPerCapita > 2000) incidenceU5 = 1.5;
  if (gdpPerCapita > 10000) incidenceU5 = 0.5;
  sources.diarrheaIncidenceUnder5 = estimateSource(
    'Income-based estimate',
    'Under-5 diarrhoea episodes per child per year, set by income level: 3.5 below US$2,000 GDP per person, 1.5 up to US$10,000, 0.5 above. Low-income figure in line with WHO/CHERG estimates of about 3 episodes a year (Fischer Walker et al., Lancet 2013). Replace with a DHS/MICS-based figure if you have one: 2-week prevalence × 21 ≈ episodes per year.'
  );
  const incidenceO5 = incidenceU5 * 0.15;
  sources.diarrheaIncidenceOver5 = derivedFrom(
    sources.diarrheaIncidenceUnder5,
    'Derived from under-5 incidence',
    'Over-5 incidence estimated as 15% of under-5 incidence.',
    sources.diarrheaIncidenceUnder5.tone
  );

  const seekRate = Math.min(0.95, Math.max(0.4, 0.4 + (gdpPerCapita / 10000) * 0.4));
  sources.treatmentSeekingRate = derivedFrom(
    sources.gdpPerCapita,
    'Derived from GDP per capita',
    'Share of cases treated at a health facility: 40% at low incomes, rising with GDP per person (capped at 95%). DHS surveys typically show 40–70% of children with diarrhoea taken for care in low-income countries.',
    sources.gdpPerCapita.tone
  );

  // --- Health: unit costs (WHO-CHOICE) ---
  let costOutpatient: number;
  let costInpatient: number;
  const choice = evidence.whoChoice;
  const deflator = rawData?.usDeflatorRatio;
  if (choice && deflator) {
    const visit = choice.outpatientVisitUSD2010.value * deflator;
    const bedDay = choice.bedDayUSD2010.value * deflator;
    costOutpatient = visit + DRUGS_OUTPATIENT_USD;
    costInpatient = bedDay * DAYS_PER_ADMISSION + DRUGS_INPATIENT_USD;
    ranges.costOutpatient = ratioRange(choice.outpatientVisitUSD2010, 'WHO-CHOICE 95% uncertainty interval');
    ranges.costInpatient = ratioRange(choice.bedDayUSD2010, 'WHO-CHOICE 95% uncertainty interval');
    const link = 'https://www.who.int/publications/m/item/who-choice-estimates-of-cost-for-inpatient-and-outpatient-health-service-delivery';
    const plrNote = choice.priceLevelEstimated
      ? ' This country\'s 2010 price level could not be worked out from World Bank data (official exchange rate far from the market rate), so the median of the other countries was used.'
      : ' Converted from international dollars with the country\'s 2010 price level.';
    sources.costOutpatient = {
      label: 'WHO-CHOICE', kind: 'derived', sourceName: 'WHO-CHOICE (Stenberg et al. 2018)', tone: choice.priceLevelEstimated ? 'warning' : 'success', link,
      notes: `Health-centre visit US$${visit.toFixed(2)} (WHO-CHOICE 2010 estimate US$${choice.outpatientVisitUSD2010.value.toFixed(2)}, inflated to ${analysisYear} with the US GDP deflator, × ${deflator.toFixed(2)}), plus about US$${DRUGS_OUTPATIENT_USD.toFixed(2)} for oral rehydration salts and zinc, which WHO-CHOICE leaves out.${plrNote}`,
    };
    sources.costInpatient = {
      label: 'WHO-CHOICE', kind: 'derived', sourceName: 'WHO-CHOICE (Stenberg et al. 2018)', tone: 'success', link,
      notes: `${DAYS_PER_ADMISSION} bed-days at a primary hospital (US$${bedDay.toFixed(2)} a day: WHO-CHOICE 2010 estimate US$${choice.bedDayUSD2010.value.toFixed(2)} × ${deflator.toFixed(2)}) plus about US$${DRUGS_INPATIENT_USD} for fluids and drugs. The ${DAYS_PER_ADMISSION}-day stay is an assumption.`,
    };
  } else {
    costOutpatient = healthExpField?.value ? Math.max(1, healthExpField.value * 0.1) : Math.max(2, gdpPerCapita * 0.005);
    costInpatient = Math.max(15, costOutpatient * 8);
    sources.costOutpatient = healthExpField?.value
      ? derivedFrom(healthExpField.source, 'Derived from health expenditure', 'No WHO-CHOICE estimate for this country, so 10% of health spending per person is used for an outpatient case.')
      : estimateSource('GDP-based estimate', 'No WHO-CHOICE estimate or health spending data; outpatient cost set to 0.5% of GDP per person.');
    sources.costInpatient = derivedFrom(sources.costOutpatient, 'Derived from outpatient cost', 'No WHO-CHOICE estimate for this country; an admission is set to 8 × the outpatient cost.', sources.costOutpatient.tone);
  }

  // --- Stunting (shown separately by default) ---
  let stuntingPrevalence = 0.3;
  if (stuntingField?.value) {
    stuntingPrevalence = stuntingField.value / 100;
    sources.stuntingPrevalence = withTone(stuntingField.source, {
      notes: `Stunting prevalence loaded from aligned World Bank value (${stuntingField.value.toFixed(1)}%).`,
    });
  } else {
    if (gdpPerCapita < 1000) stuntingPrevalence = 0.4;
    else if (gdpPerCapita < 3000) stuntingPrevalence = 0.25;
    else stuntingPrevalence = 0.1;
    sources.stuntingPrevalence = estimateSource('Income-based estimate', 'Stunting prevalence estimated from income-level heuristics.');
  }

  // --- Access time, urban and rural ---
  // A real 0% is valid data (e.g. Bangladesh), so test for a missing value, not a falsy one.
  const nationalOd = has(odField?.value) ? odField!.value! / 100 : 0.05;
  const urbanShare = has(urbanField?.value) ? urbanField!.value! / 100 : 0.3;
  const odUrban = has(odUrbanField?.value) ? odUrbanField!.value! / 100 : nationalOd;
  const odRural = has(odRuralField?.value) ? odRuralField!.value! / 100 : nationalOd;
  sources.urbanShare = has(urbanField?.value) ? withTone(urbanField!.source) : estimateSource('Default', 'Urban share unavailable; 30% assumed.');
  const odFallbackNote = has(odField?.value)
    ? `No separate figure; the national rate (${(nationalOd * 100).toFixed(1)}%) is used.`
    : 'No World Bank value; 5% assumed.';
  sources.openDefecationUrban = has(odUrbanField?.value) ? withTone(odUrbanField!.source) : estimateSource('National rate', odFallbackNote);
  sources.openDefecationRural = has(odRuralField?.value) ? withTone(odRuralField!.source) : estimateSource('National rate', odFallbackNote);

  // People sharing an improved toilet with other households (JMP "limited"): time walking and queuing.
  const accessLadder = latestLadder(isoCode, analysisYear);
  const sharedShare = (area: 'u' | 'r', label: string): number => {
    const a = accessLadder?.data[area];
    const key = area === 'u' ? 'sharedUrban' : 'sharedRural';
    if (a && has(a.limited)) {
      sources[key] = {
        label: `JMP ${accessLadder!.year}`, kind: 'derived', sourceName: 'WHO/UNICEF JMP', tone: 'success', link: 'https://washdata.org/data/household',
        requestedYear: analysisYear, actualYear: accessLadder!.year,
        notes: `${a.limited.toFixed(1)}% of the ${label} population use an improved toilet shared with other households ("limited" service). They lose time walking to it and queuing, and lose privacy and safety, especially at night.`,
      };
      return a.limited / 100;
    }
    sources[key] = estimateSource('No JMP data', 'No JMP estimate of shared toilets, so 0% is used.');
    return 0;
  };
  const sharedUrban = sharedShare('u', 'urban');
  const sharedRural = sharedShare('r', 'rural');
  sources.dailyTimeForShared = assumptionSource('Model assumption',
    'About 2 minutes a day per person aged 5+ waiting for or walking to a shared toilet, compared with an own toilet. Not well measured: a review of WASH time studies found sanitation programmes save about 3 minutes per trip, mostly by ending open defecation (Sharma Waddington et al. 2025), and most shared toilets are close to the home, so the saving is set well below the 10 minutes for open defecation. Set 0 to leave it out. Range 0–5 minutes.');

  // --- People without at least basic sanitation, urban and rural (carbon and benefit-cost) ---
  const nationalNoBasic = sanitationField?.value ? 1 - sanitationField.value / 100 : 0.6;
  const withoutBasicUrban = has(basicUrbanField?.value) ? 1 - basicUrbanField!.value! / 100 : nationalNoBasic;
  const withoutBasicRural = has(basicRuralField?.value) ? 1 - basicRuralField!.value! / 100 : nationalNoBasic;
  sources.withoutBasicUrban = has(basicUrbanField?.value)
    ? derivedFrom(basicUrbanField!.source, 'World Bank (JMP)', `100% minus urban basic sanitation coverage (${basicUrbanField!.value!.toFixed(1)}%).`)
    : estimateSource('National rate', 'No urban figure; the national share without basic sanitation is used.');
  sources.withoutBasicRural = has(basicRuralField?.value)
    ? derivedFrom(basicRuralField!.source, 'World Bank (JMP)', `100% minus rural basic sanitation coverage (${basicRuralField!.value!.toFixed(1)}%).`)
    : estimateSource('National rate', 'No rural figure; the national share without basic sanitation is used.');
  const investment = estimateInvestment(isoCode, rawData?.usDeflatorSince2015 ?? null, analysisYear, urbanShare, withoutBasicUrban, withoutBasicRural, sources);

  // --- People without safely managed sanitation (JMP), for the safely managed benchmark ---
  const smLadder = latestLadder(isoCode, analysisYear);
  const withoutSafelyManaged = (area: 'u' | 'r', label: string, withoutBasic: number): number => {
    const a = smLadder?.data[area];
    const key = area === 'u' ? 'withoutSafelyManagedUrban' : 'withoutSafelyManagedRural';
    const jmpBase = { kind: 'derived' as const, sourceName: 'WHO/UNICEF JMP', link: 'https://washdata.org/data/household', requestedYear: analysisYear, actualYear: smLadder?.year };
    if (a && has(a.safelyManaged)) {
      sources[key] = { ...jmpBase, label: `JMP ${smLadder!.year}`, tone: 'success',
        notes: `100% minus ${label} safely managed sanitation coverage (${a.safelyManaged.toFixed(1)}%): an improved toilet not shared with other households, whose excreta are treated and disposed of safely, on site or off site.` };
      return Math.max(withoutBasic, 1 - a.safelyManaged / 100);
    }
    const ratio = medianSafelyManagedRatio(area, analysisYear);
    const basic = 1 - withoutBasic;
    sources[key] = { ...jmpBase, label: 'Estimated from other countries', tone: 'warning',
      notes: `JMP has no ${label} safely managed estimate for this country, so the median ratio of safely managed to basic coverage in the other countries with one (${Math.round(ratio * 100)}%) is applied to this country's ${label} basic coverage (${(basic * 100).toFixed(1)}%). Replace with a national figure if you have one.` };
    return Math.max(withoutBasic, 1 - basic * ratio);
  };
  const withoutSafelyManagedUrban = withoutSafelyManaged('u', 'urban', withoutBasicUrban);
  const withoutSafelyManagedRural = withoutSafelyManaged('r', 'rural', withoutBasicRural);

  // --- Carbon (v3.1.0): people moving off open defecation onto a pit latrine add methane ---
  const percentPoorSanitation = urbanShare * odUrban + (1 - urbanShare) * odRural;
  sources.percentWithPoorSanitation = derivedFrom(sources.openDefecationRural ?? sources.withoutBasicRural, 'Derived from open defecation (JMP)',
    `People who defecate in the open: ${(percentPoorSanitation * 100).toFixed(1)}%, urban and rural weighted. Moving them onto pit latrines adds methane, so carbon is a cost at the basic benchmark. Upgrading an unimproved latrine or ending sharing changes emissions little. At the safely managed benchmark, people who already have a toilet but not a safely managed one (JMP) are counted too: a well-run service emits less than today's pits.`);

  // --- Cholera ---
  const cholera = evidence.cholera;
  const choleraCasesPerYear = cholera?.averageCases ?? 0;
  const choleraCostPerCase = costInpatient + CHOLERA_DAYS_LOST * hourlyWage * 8 * 0.5;
  sources.choleraCasesPerYear = cholera && cholera.yearsReported > 0
    ? whoSource(
        `WHO, ${cholera.firstYear}–${cholera.lastYear}`,
        `Average of the last ${cholera.yearsReported} years with reported cases (${cholera.firstYear}–${cholera.lastYear}), WHO Global Health Observatory. WHO's series ends around 2016–2017, so recent outbreaks are missing: enter recent figures from the national cholera response if you have them.`,
        'https://www.who.int/data/gho/data/indicators/indicator-details/GHO/number-of-reported-cases-of-cholera'
      )
    : estimateSource('No reports', 'WHO has no cholera reports for this country, so 0 is used.');
  sources.choleraCostPerCase = derivedFrom(sources.costInpatient, 'Derived from inpatient cost',
    `One admission (US$${costInpatient.toFixed(2)}) plus ${CHOLERA_DAYS_LOST} days of lost work at 50% of the wage. Outbreak response costs (surveillance, vaccination) are not included.`);

  // --- Tourism (shown separately by default) ---
  const tourismReceipts = tourismField?.value || (gdpPerCapita * population * 0.02);
  sources.tourismReceipts = tourismField?.value
    ? withTone(tourismField.source)
    : estimateSource('Estimated tourism receipts', 'Tourism receipts estimated as 2% of total GDP because no aligned World Bank value was available.');

  // --- Who pays for treatment (perspectives) ---
  const oopField = getField(rawData, 'outOfPocketShare');
  const govField = getField(rawData, 'governmentHealthShare');
  const outOfPocketShare = has(oopField?.value) ? oopField!.value! / 100 : 0.3;
  const governmentHealthShare = has(govField?.value) ? govField!.value! / 100 : 0.3;
  sources.outOfPocketShare = has(oopField?.value)
    ? withTone(oopField!.source, { notes: `${oopField!.value!.toFixed(1)}% of health spending is paid by households out of pocket. Used only to split treatment costs avoided by who pays (household savings).` })
    : estimateSource('Default', 'No World Bank figure; 30% assumed. Used only to split treatment costs by who pays.');
  sources.governmentHealthShare = has(govField?.value)
    ? withTone(govField!.source, { notes: `${govField!.value!.toFixed(1)}% of health spending is paid by government from domestic funds. Used only to split treatment costs avoided by who pays (government savings). The rest is external aid and other private spending.` })
    : estimateSource('Default', 'No World Bank figure; 30% assumed. Used only to split treatment costs by who pays.');
  sources.under5MortalityRate = u5MortalityField?.value
    ? withTone(u5MortalityField.source, { notes: `${u5MortalityRate.toFixed(1)} deaths before age 5 per 1,000 live births, all causes. Sets the child deaths the community-coverage effect applies to, and the baseline risk used to turn odds ratios into risk ratios.` })
    : estimateSource('Default', 'No World Bank figure; 40 per 1,000 assumed.');

  sources.emptyingCostPerPerson = {
    label: 'Dodane et al. 2012', kind: 'assumption', sourceName: 'Dodane et al. 2012 (Dakar)', tone: 'warning',
    link: 'https://doi.org/10.1021/es2045234',
    notes: `Running cost of emptying, transport and treatment of faecal sludge: US$${FSM_OPERATING_COST} per person per year in Dakar, Senegal (Dodane et al. 2012). Not adjusted for this country: few full-chain cost studies exist (Daudey 2018). Used only for safely managed onsite sanitation.`,
  };

  // --- Community coverage today: improved facilities, basic or shared (JMP) ---
  const baselineCoverage = Math.min(1,
    urbanShare * (1 - withoutBasicUrban + sharedUrban) + (1 - urbanShare) * (1 - withoutBasicRural + sharedRural));
  sources.baselineCoverage = derivedFrom(sources.withoutBasicRural, 'World Bank (JMP)',
    `People using an improved toilet, their own or shared (basic + limited): ${Math.round(baselineCoverage * 100)}%, urban and rural weighted by population. Unimproved latrines and open defecation are counted as not covered, because they keep contaminating the surroundings. Sets where the country sits on the coverage dose-response curve for community effects.`);

  // --- Wider and intangible benefits (v3.1.0): country values; the rest are the defaults in DEFAULT_WIDER ---
  const anaemiaField = getField(rawData, 'anaemiaChildren');
  const anaemiaPrevalence = has(anaemiaField?.value) ? anaemiaField!.value! / 100 : DEFAULT_WIDER.anaemiaPrevalence;
  sources.anaemiaPrevalence = has(anaemiaField?.value)
    ? withTone(anaemiaField!.source, { notes: `${anaemiaField!.value!.toFixed(1)}% of children aged 6–59 months are anaemic (WHO modelled estimate, via the World Bank; the series ends some years before the analysis year). Used only for the hypothetical anaemia line.` })
    : estimateSource('Default', 'No World Bank figure; 50% assumed (typical for LDCs). Used only for the hypothetical anaemia line.');
  // Women 15–49 = female share × share of women aged 15–64 × about 82% of those under 50 in young populations
  // (UN WPP age structures). Falls back to the overall age structure when the female series are missing.
  const femaleField = getField(rawData, 'femaleShare');
  const female1564Field = getField(rawData, 'female15to64Share');
  const share0to14 = has(childrenField?.value) ? childrenField!.value! / 100 : under5Share + children5to14Share;
  const haveFemale = has(femaleField?.value) && has(female1564Field?.value);
  const womenRaw = haveFemale
    ? (femaleField!.value! / 100) * (female1564Field!.value! / 100) * 0.82
    : 0.5 * (1 - share0to14 - 0.03) * 0.82;
  const womenReproductiveShare = round(Math.max(0.12, Math.min(0.32, womenRaw)), 3);
  sources.womenReproductiveShare = haveFemale
    ? derivedFrom(female1564Field!.source, 'Derived from World Bank female age structure',
        `Women aged 15–49 as a share of everyone: ${femaleField!.value!.toFixed(1)}% of people are female, ${female1564Field!.value!.toFixed(1)}% of them aged 15–64, of whom about 82% are under 50 in young populations (UN age structures): ${(womenReproductiveShare * 100).toFixed(1)}%. Used for the menstrual health and safety lines.`)
    : derivedFrom(sources.children5to14Share, 'Derived from age structure',
        `No World Bank female age data, so: half of the population aged 15–64 (100% − ${Math.round(share0to14 * 100)}% aged 0–14 − about 3% aged 65+), of whom about 82% are under 50: ${(womenReproductiveShare * 100).toFixed(1)}%. Used for the menstrual health and safety lines.`);

  // Safety: the yearly non-partner rate varies with the country's level of violence against women (proxy).
  const vawField = getField(rawData, 'violenceAgainstWomen');
  const vawFactor = has(vawField?.value)
    ? Math.max(0.25, Math.min(2.5, vawField!.value! / LDC_MEDIANS.violenceAgainstWomen))
    : 1;
  const violenceRate = round(DEFAULT_WIDER.violenceRate * vawFactor, 5);
  // Girls' schooling: more room for gains where more girls leave before finishing lower secondary school.
  const girlsField = getField(rawData, 'girlsLowerSecondaryCompletion');
  const notCompleting = has(girlsField?.value) ? 1 - Math.min(1, girlsField!.value! / 100) : null;
  const schoolFactor = notCompleting !== null
    ? Math.max(0.2, Math.min(1.8, notCompleting / (1 - LDC_MEDIANS.girlsLowerSecondaryCompletion / 100)))
    : 1;
  const girlsExtraSchoolYears = round(DEFAULT_WIDER.girlsExtraSchoolYears * schoolFactor, 3);
  sources.sthReduction = assumptionSource('Garn et al. 2022 (Cochrane); Strunz et al. 2014',
    'Fewer worm infections among people who gain sanitation: 14% (Cochrane review of WASH trials, OR 0.86, 0.74–1.01, used as an upper bound for sanitation alone), up to 34% (observational meta-analysis of sanitation, OR 0.66). The burden is shared between people with and without sanitation using that relative risk, so only the part falling on people without it is reduced.');
  sources.anaemiaDisabilityWeight = assumptionSource('GBD disability weights',
    'Average disability weight of an anaemic child, 0.035: GBD weights for mild, moderate and severe anaemia (0.004, 0.052, 0.149) mixed in typical LDC proportions (about 45%, 50% and 5% of anaemic children).');
  sources.anaemiaReduction = assumptionSource('Hypothetical (Larsen et al. 2017; SHINE)',
    'Hypothetical: 10% fewer anaemic children at full community coverage, between the SHINE trial (no effect) and the observational estimate (aOR 0.73, Larsen et al. 2017: about 27% lower odds in fully covered communities).');
  sources.cognitionGainSD = assumptionSource('Tofail et al. 2025 (WASH Benefits Bangladesh)',
    'General ability at age 7 was 0.12 SD higher (0.01–0.23) for children in the sanitation arm than controls. One trial; no adjustment for multiple outcomes; 69% followed up.');
  sources.cognitionPersistence = assumptionSource('Assumption', 'Half of the childhood ability gain is assumed to last into adulthood: test-score gains from early-childhood programmes often fade.');
  sources.earningsPerSD = assumptionSource('Hanushek et al. 2015',
    'Earnings 10% higher per SD of cognitive skill. Hanushek et al. (2015) find about 18% per SD of numeracy in mostly high-income countries; returns are lower and less certain in low-income labour markets.');
  sources.antibioticShare = assumptionSource('Assumption (Lewnard et al. 2020)', '30% of diarrhoea episodes treated with antibiotics, often inappropriately. DHS surveys report antibiotic treatment of child diarrhoea; replace with the country figure.');
  sources.antibioticUnitsPerCourse = assumptionSource('Assumption', 'Seven standard units (doses) per antibiotic course.');
  sources.amrCostPerUnit = assumptionSource('Shrestha et al. 2018',
    'Cost of antimicrobial resistance per standard unit of antibiotic: US$0.1 (macrolides) to US$0.7 (quinolones, cephalosporins), Thailand; US$0.4 used. Not adjusted for income: resistance is a shared cost.');
  sources.privacyWtpShareOfGdp = assumptionSource('BenYishay et al. 2017; Nancy et al. 2024',
    'What households reveal they will pay for privacy and dignity: 0.04% of GDP per person, per person gaining a toilet, a year. Cambodian households paid about US$40 for a latrine in a randomised pricing trial (US$30 without credit, US$52 with); 45% of owners\' reasons are privacy, safety and dignity; over a 10-year life at 3% for 5 people this is about US$0.42 per person a year, 0.04% of GDP per person. A floor: credit constraints hold payments down.');
  sources.sanqolWeight = assumptionSource('Hypothetical (Katana et al. 2025; GBD)',
    'Hypothetical: living with complete sanitation deprivation (SanQoL-5 index of 0: always disgust, fear, shame, no privacy) is weighted like mild anxiety, disability weight 0.030 (range 0.01–0.06). The index itself is measured and validated (Katana et al. 2025; Akter et al. 2025); its money value is not.');
  sources.menstrualDaysPerYear = assumptionSource('Assumption', 'Five days a month, 60 days a year.');
  sources.menstrualWeight = assumptionSource('Hypothetical (Sahoo et al. 2015)',
    'Hypothetical: an extra disability-weight equivalent of 0.02 on menstruation days without a private toilet (range 0.005–0.05), on top of the daily loss. Women describe managing menstruation without a private place as the most stressful sanitation task; no study has measured how much a toilet changes it.');
  const violenceBase = 'In a typical LDC 0.5% of women aged 15–49 experience non-partner sexual violence in a year (lifetime prevalence in LDCs about 5%, WHO / Sardinha et al. 2024; survey past-year figures, 0.1–0.2% in India, are under-reported).';
  sources.violenceRate = has(vawField?.value)
    ? derivedFrom(vawField!.source, 'Scaled by World Bank violence data',
        `${violenceBase} Scaled by this country's level of violence against women: ${vawField!.value!.toFixed(1)}% of ever-partnered women experienced partner violence in the past year (survey ${vawField!.source.actualYear ?? ''}), against an LDC median of ${LDC_MEDIANS.violenceAgainstWomen}% (× ${vawFactor.toFixed(2)}, kept within 0.25–2.5): ${(violenceRate * 100).toFixed(2)}% a year. Partner violence is used only as a proxy for the general level of violence; no API carries non-partner rates by country.`)
    : assumptionSource('WHO (Sardinha et al. 2024)', `${violenceBase} No World Bank survey figure for this country, so the LDC value is used (range 0.15–1.5%).`);
  sources.violenceOddsRatio = assumptionSource('Jadhav et al. 2016',
    'Women practising open defecation had 2.25 times the odds of non-partner sexual violence (95% CI 1.13–4.50) compared with women with a household toilet (India, NFHS-3, 75,619 women); partner violence, a placebo, was not associated (OR 1.00). India\'s toilet campaign cut reported sexual assaults by about 7% per 10 points of coverage (Hossain et al. 2022).');
  sources.violenceCostMultipleUS = assumptionSource('McCollister et al. 2010',
    'Cost of a rape or sexual assault in the US, US$240,894 (2008), including pain and suffering, = 5.0 × US GDP per person; transferred to this country with income elasticity 1.5, as for the value of a statistical life.');
  const schoolBase = 'Hypothetical: 0.1 extra years of school for a girl whose household has a toilet, in a typical LDC (range 0–0.27). In rural China toilet subsidies raised girls\' schooling by 0.61 years and boys\' by 0.34 (Wang & Zou 2023); the 0.27-year gap is taken as the privacy channel, beyond health (health effects are in the growth line).';
  sources.girlsExtraSchoolYears = has(girlsField?.value)
    ? derivedFrom(girlsField!.source, 'Scaled by World Bank school completion',
        `${schoolBase} Scaled by room for gains: ${Math.round(notCompleting! * 100)}% of girls here do not complete lower secondary school (World Bank, ${girlsField!.source.actualYear ?? 'latest'}), against an LDC median of ${Math.round(100 - LDC_MEDIANS.girlsLowerSecondaryCompletion)}% (× ${schoolFactor.toFixed(2)}, kept within 0.2–1.8): ${girlsExtraSchoolYears.toFixed(3)} years.`)
    : assumptionSource('Hypothetical (Wang & Zou 2023)', `${schoolBase} No World Bank completion figure, so the LDC value is used.`);
  sources.amenityShareOfGdp = assumptionSource('Hypothetical (Dendup & Tshering 2018)',
    'Hypothetical: living in a neighbourhood free of open defecation and open pits is worth 0.2% of GDP per person a year to every resident (range 0–0.5%). The only LDC price signal is a rent premium of about 2% of spending for a sewer connection in Thimphu, Bhutan, which is mostly the household\'s own convenience; a tenth is taken as the neighbourhood part.');
  sources.returnPerSchoolYear = assumptionSource('Psacharopoulos & Patrinos 2018', 'Earnings rise 9.3% per year of schooling in low-income countries (Psacharopoulos & Patrinos 2018, table 2).');
  sources.communityDiarrhoeaExtra = assumptionSource('Hypothetical',
    'Hypothetical: once a whole community is covered, a further 10% of sanitation-related diarrhoea cases are avoided beyond what each household\'s own toilet removes (range 0–30%). The diarrhoea effect used comes mostly from household comparisons; community-wide studies show larger effects on growth and child deaths.');
  sources.waterTreatmentShareOfGdp = assumptionSource('Hutton et al. 2008 (ESI Southeast Asia)',
    'Water costs attributed to poor sanitation, 0.5% of GDP per person, per person, a year: household spending on treating, boiling, buying and hauling water in Cambodia, Indonesia, the Philippines and Vietnam (US$3.4–10.8 per person in 2005, about 0.3–2% of GDP per person; median about 0.5%), after the study attributed 33–65% to sanitation by the domestic share of water pollution. Southeast Asian data; the Africa studies dropped this cost for lack of data. Used only at the safely managed benchmark.');
  sources.waterTreatmentAvoidable = assumptionSource('Hypothetical (Hutton et al. 2008 low case)',
    'Hypothetical: half of that spending stops with safely managed sanitation (the study assumed all of it in its base case and half in its low case). Households also treat water for taste, habit and unreliable supply.');

  const inputs: ModelInputs = {
    macro: {
      analysisYear,
      currencyCode,
      exchangeRate,
      gdpPerCapita,
      discountRate: DEFAULT_DISCOUNT_RATE,
      hourlyWage,
      workingDaysPerYear: 260,
      mortalityMethod: 'humanCapital',
      benchmark: 'basic',
      dalyValueMultiple: DALY_VALUE_MULTIPLE,
      usGdpPerCapita,
      vslIncomeElasticity: 1.5,
    },
    health: {
      population,
      under5Share: round(under5Share),
      children5to14Share: round(children5to14Share),
      diarrheaIncidenceUnder5: round(incidenceU5, 2),
      diarrheaIncidenceOver5: round(incidenceO5, 2),
      diarrheaDeathsUnder5,
      diarrheaDeathsOver5,
      diarrheaDalys,
      attributionToSanitation: attribution,
      basicShareOfSanitationBurden: round(basicShare),
      ageAtDeathOver5,
      treatmentSeekingRate: round(seekRate, 2),
      costOutpatient: round(costOutpatient, 2),
      costInpatient: round(costInpatient, 2),
      under5MortalityRate: round(u5MortalityRate, 1),
      outOfPocketShare: round(outOfPocketShare, 3),
      governmentHealthShare: round(governmentHealthShare, 3),
    },
    nutrition: {
      stuntingPrevalence,
      hazSD: HAZ_SD,
      wageLossPercent: 0.1,
      realWageGrowth: 0.015,
      includeInTotal: true,
    },
    access: {
      urbanShare: round(urbanShare),
      openDefecationUrban: round(odUrban, 4),
      openDefecationRural: round(odRural, 4),
      dailyTimeForODUrban: OD_HOURS_PER_DAY,
      dailyTimeForODRural: OD_HOURS_PER_DAY,
      sharedUrban: round(sharedUrban, 4),
      sharedRural: round(sharedRural, 4),
      dailyTimeForShared: SHARED_HOURS_PER_DAY,
      valueOfTimeAdult: 0.5,
      valueOfTimeChild: 0.25,
    },
    carbon: {
      percentWithPoorSanitation: round(percentPoorSanitation, 2),
      emissionFactorSource: 'Measured',
      emissionFactor: EMISSION_PRESETS.Measured,
      smEmissions: SM_EMISSION_PRESETS.WellRun,
      smEmissionsSource: 'WellRun',
      socialCostOfCarbon: 100,
      includeInTotal: false,
    },
    other: {
      choleraCasesPerYear,
      choleraCostPerCase: round(choleraCostPerCase, 2),
      funeralCostPerDeath: round(gdpPerCapita * 0.2, 2),
      tourismLossPercentage: 0.05,
      tourismReceipts,
      includeTourismInTotal: false,
    },
    investment: {
      withoutBasicUrban: round(withoutBasicUrban),
      withoutBasicRural: round(withoutBasicRural),
      withoutSafelyManagedUrban: round(withoutSafelyManagedUrban),
      withoutSafelyManagedRural: round(withoutSafelyManagedRural),
      ...investment,
    },
    programme: { ...DEFAULT_PROGRAMME, baselineCoverage: round(baselineCoverage, 3) },
    wider: {
      ...DEFAULT_WIDER, sthDalys, anaemiaPrevalence: round(anaemiaPrevalence, 3), womenReproductiveShare,
      violenceRate, girlsExtraSchoolYears,
    },
    effects: SCENARIO_EFFECTS,
    ranges,
  };

  sources.analysisYear = rawData
    ? {
        label: rawData.fallbackFields.length > 0
          ? `Aligned year ${analysisYear} with fallbacks`
          : `Aligned year ${analysisYear}`,
        kind: 'api',
        sourceName: 'World Bank alignment',
        requestedYear: analysisYear,
        actualYear: analysisYear,
        fallbackUsed: rawData.fallbackFields.length > 0,
        tone: rawData.fallbackFields.length > 0 ? 'warning' : 'success',
        notes: `${rawData.yearExplanation.rule}${rawData.yearExplanation.limiting.length
          ? ` For this country, ${rawData.yearExplanation.limiting.join(', ')} ${rawData.yearExplanation.limiting.length > 1 ? 'have' : 'has'} no data after ${analysisYear}.`
          : ''}`,
      }
    : estimateSource('Default analysis year', 'No external data was available, so the model fell back to the default analysis year.');

  sources.discountRate = assumptionSource(
    'Haacker et al. 2020',
    'Discount rate 5%. The usual 3% in global health is low for countries with fast-growing incomes; Haacker, Hallett & Atun (Health Policy and Planning, 2020) recommend at least 5% for low- and lower-middle-income countries. Try 3% as a sensitivity check.'
  );
  sources.workingDaysPerYear = assumptionSource('Standard assumption', 'Working days per year fixed at 260.');
  sources.hazSD = assumptionSource('Mei & Grummer-Strawn 2007',
    `Height-for-age z-scores of children under 5 are taken as normally distributed with standard deviation ${HAZ_SD}: across 51 DHS surveys the SD ranged 1.35–1.95 (pooled 1.68; Mei & Grummer-Strawn, Bull WHO 2007), and recent surveys tend to be lower. Centred so that the share below −2 equals current stunting. A gain in height-for-age shifts the whole distribution; the share that moves above −2 is the stunting avoided. DHS microdata would give the actual distribution.`);
  sources.wageLossPercent = assumptionSource(
    'Literature estimate',
    'Adults who were stunted earn less: Hoddinott et al. (2013) find 1 SD more height-for-age goes with 21% higher household spending; Galasso & Wagstaff (2019) put the population-wide income penalty at about 7%. 10% is a conservative middle value.'
  );
  sources.realWageGrowth = assumptionSource('Radin et al. 2020', 'Future wages grow 1.5% a year in real terms (Radin et al., Journal of Benefit-Cost Analysis 2020). Without growth, discounting future earnings understates the loss.');
  const odTimeNote = 'About 10 minutes of extra time per person per day for open defecation compared with a latrine at home. WSP sector experts put it at 2.5 days a year (about 10 minutes a day); field studies found about 7 minutes a day per adult in rural India and about 4 minutes more per trip in Ethiopia (Radin et al., Journal of Benefit-Cost Analysis 2020). People aged 5 and over. Replace with local survey data if available.';
  sources.dailyTimeForODUrban = assumptionSource('Hickling & Hutton 2014; Radin et al. 2020', odTimeNote);
  sources.dailyTimeForODRural = assumptionSource('Hickling & Hutton 2014; Radin et al. 2020', odTimeNote);
  sources.valueOfTimeAdult = assumptionSource('Radin et al. 2020', 'Time of people aged 15+ valued at 50% of the wage proxy (Radin et al. 2020, range 25–75%). Also used for days lost to illness, including carers of sick children.');
  sources.valueOfTimeChild = assumptionSource('Radin et al. 2020', 'Time of children aged 5-14 valued at 25% of the wage proxy (Radin et al. 2020, range 0–50%). Under-5s are not counted.');
  sources.tourismLossPercentage = assumptionSource('Model assumption', 'Tourism loss attributable to poor sanitation set to 5%. Not based on a published estimate, so tourism is shown separately and not in the total unless you include it.');
  sources.funeralCostPerDeath = derivedFrom(
    sources.gdpPerCapita,
    'Derived from GDP per capita',
    'Funeral cost per sanitation-attributable death set to 20% of GDP per person. Rough assumption, no direct source.',
    sources.gdpPerCapita.tone
  );
  sources.mortalityMethod = {
    label: 'User selection',
    kind: 'user',
    sourceName: 'Analyst input',
    tone: 'neutral',
    notes: 'Human capital (default): lost output over the remaining working life, by age at death. Value of statistical life: what people are willing to pay to reduce the risk of death (Robinson et al. 2019). Healthy years (DALYs): every year of healthy life lost to death or illness, valued at a multiple of GDP per person, as in health cost-effectiveness studies; it also counts illness, so it is usually the highest. All three are shown in the results.',
  };
  sources.dalyValueMultiple = assumptionSource('Model assumption',
    'One healthy year of life (DALY) valued at 1 × GDP per person, used only when deaths are valued per DALY. Range 0.5–3: cost-effectiveness thresholds for low-income countries are often below 1 × GDP per person (Woods et al. 2016); the WHO Commission on Macroeconomics and Health (2001) used 1–3 ×. DALYs include illness, which overlaps a little with days lost to illness (the model counts both).');
  sources.emissionFactor = assumptionSource('Camargo-Valero et al. 2026', `${EMISSION_PRESETS.Measured} kg CO2e extra per person a year moving from open defecation (2.7 kg) to a pit or tank: 80 kg measured in 146 containment units in Senegal, Ethiopia, Uganda and Nepal (preprint); ${EMISSION_PRESETS.IPCC} kg by the IPCC 2019 method (Cheng et al. 2022). Open pits emit far more (32.1 g methane a person a day) than lined (8.7) or sealed ones (5.8). Very uncertain: Cheng et al. estimate non-sewered sanitation emits 377 Mt CO2e a year worldwide, about 4.7% of human methane emissions.`);
  sources.smEmissions = assumptionSource('Camargo-Valero et al. 2026; Johnson et al. 2022', `Total emissions per person a year under a safely managed service, used only at the safely managed benchmark. Well run (${SM_EMISSION_PRESETS.WellRun} kg): sealed containment, as measured in sealed units (5.8 g methane a person a day), emptied regularly, with treatment that does not release methane; more frequent emptying would lower it further. Poorly run (${SM_EMISSION_PRESETS.PoorlyRun} kg): the IPCC-method level for stored sludge (Cheng et al. 2022); in Kampala, long storage in sealed tanks (49%) and methane escaping at treatment plants (31%) dominate city sanitation emissions (Johnson et al. 2022). Range 30–114 kg.`);
  sources.socialCostOfCarbon = assumptionSource('Conservative estimate', 'US$100 per tonne CO2e. Recent central estimates are higher (about US$185–190 per tonne: Rennert et al., Nature 2022; US EPA 2023).');

  return { inputs, sources };
};
