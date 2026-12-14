import { ModelInputs, UncertaintyRanges } from './types';
import COUNTRIES from './data/countries.json';

// All 44 UN Least Developed Countries (list after São Tomé and Príncipe graduated in Dec 2024; Bangladesh,
// Lao PDR and Nepal were scheduled to graduate on 24 Nov 2026 and are kept), plus Zimbabwe (not an LDC).
// The list lives in data/countries.json so scripts/build-evidence.mjs can read it too.
export const SUPPORTED_COUNTRIES: { code: string; iso3: string; name: string; currency: string }[] = COUNTRIES;

/**
 * Extra emissions when a person moves from open defecation (about 2.7 kg CO2e a year, nitrous oxide only) to a pit
 * latrine (v3.1.0). Measured: 80 kg CO2e a year, geometric mean of 146 containment units in Senegal, Ethiopia, Uganda
 * and Nepal (Camargo-Valero et al. 2026, preprint), minus 2.7 = 77. IPCC 2019 method: 114 − 2.7 ≈ 111 (Cheng et al.
 * 2022). Methane GWP 28.
 */
export const EMISSION_PRESETS = {
  Measured: 77,
  IPCC: 111,
};

/** Open defecation: about 2.7 kg CO2e per person a year, nitrous oxide only (Cheng et al. 2022). */
export const OD_EMISSIONS = 2.7;

/**
 * Safely managed benchmark (v3.6.0): total emissions per person a year under a safely managed service.
 * Well run: sealed containment emptied regularly, treatment that does not release methane. 59 kg = sealed units measured
 * by Camargo-Valero et al. 2026 (5.8 g CH4 a person a day × 365 × GWP 28); more frequent emptying lowers it further.
 * Poorly run: 114 kg = the IPCC-method level for stored sludge (Cheng et al. 2022); Kampala shows long storage in
 * sealed tanks and methane escaping at treatment plants dominate city emissions (Johnson et al. 2022).
 * Compared with today's pits and tanks (80 kg measured; 32.1 g/day for open pits, 8.7 lined, 5.8 sealed), a well-run
 * service lowers emissions for people who already have a toilet but raises them for people moving off open defecation.
 */
export const SM_EMISSION_PRESETS = {
  WellRun: 59,
  PoorlyRun: 114,
};

/**
 * Default uncertainty ranges (low and high as multiples of the input). Country estimates replace the first few
 * with WHO's and WHO-CHOICE's own 95% uncertainty intervals where they exist (utils/estimators.ts).
 */
export const DEFAULT_RANGES: UncertaintyRanges = {
  attributionToSanitation: { low: 0.75, high: 1.25, basis: '±25% (no country interval available)' },
  basicShareOfSanitationBurden: { low: 0, high: 2, basis: 'From the 95% interval of the relative risk for basic sanitation without a sewer (0.61–1.03; Wolf et al. 2022)' },
  diarrheaDeaths: { low: 0.7, high: 1.3, basis: '±30% (no country interval available)' },
  diarrheaIncidence: { low: 0.6, high: 1.4, basis: '±40%: income-based estimate, no country data' },
  costOutpatient: { low: 0.5, high: 2, basis: 'Half to double (no WHO-CHOICE interval available)' },
  costInpatient: { low: 0.5, high: 2, basis: 'Half to double (no WHO-CHOICE interval available)' },
  treatmentSeekingRate: { low: 0.75, high: 1.25, basis: '±25%: rough proxy' },
  discountRate: { low: 0.6, high: 1.4, basis: '3% to 7% (iDSI reference case 3%; Haacker et al. 2020 at least 5%)' },
  hourlyWage: { low: 0.7, high: 1.3, basis: '±30%: GDP-based wage proxy' },
  ageAtDeathOver5: { low: 0.75, high: 1.25, basis: '±25%: derived from WHO deaths and DALYs' },
  dailyTimeForOD: { low: 0.5, high: 1.5, basis: '5 to 15 minutes (Radin et al. 2020: 4–12 minutes per visit)' },
  dailyTimeForShared: { low: 0, high: 2.5, basis: '0 to 5 minutes: waiting and walking at shared toilets are not well measured' },
  dalyValueMultiple: { low: 0.5, high: 3, basis: '0.5 to 3 × GDP per person (Woods et al. 2016; WHO Commission on Macroeconomics and Health 2001)' },
  choleraCasesPerYear: { low: 0.5, high: 2, basis: 'Half to double: outbreaks vary a lot from year to year' },
  diarrhoeaEffect: { low: 0.36, high: 1.7, basis: '5% to 24% fewer cases with basic sanitation (Cochrane 2023 upper limit to Wolf et al. 2022), around 14%' },
  hazGain: { low: -0.6, high: 4.3, basis: '−0.06 SD (lower 95% limit, SHINE: slight harm not ruled out) to +0.43 SD (Cameron et al. 2022, zero to universal coverage), around +0.10' },
  hazSD: { low: 0.87, high: 1.17, basis: '1.3 to 1.75: height-for-age SDs in DHS surveys (Mei & Grummer-Strawn 2007)' },
  childMortalityReduction: { low: -1.2, high: 3.4, basis: 'OR 1.12 (upper 95% limit, Masset & Sharma Waddington 2025: harm not ruled out) to OR 0.66 (lower limit, community-wide, Sharma Waddington et al. 2023), around OR 0.90' },
  uptake: { low: 0.8, high: 1, basis: 'Up to 20% fewer people reached than planned' },
  useRate: { low: 0.8, high: 1.1, basis: '±10–20%: use is rarely measured' },
  functionality: { low: 0.8, high: 1.1, basis: '±10–20%: functioning and service continuity' },
  emptyingCost: { low: 0.5, high: 2, basis: 'Half to double: few cost studies for emptying and treatment' },
  tourismLossPercentage: { low: 0, high: 2, basis: '0 to 10%: no published estimate' },
  emissionFactor: { low: 0.22, high: 1.44, basis: '17 to 111 kg CO2e extra per person moving off open defecation (Camargo-Valero et al. 2026 measurements; Cheng et al. 2022, IPCC method)' },
  smEmissions: { low: 0.5, high: 1.93, basis: '30 to 114 kg CO2e per person under safely managed: frequent emptying and methane capture, to long storage and leaking treatment (Camargo-Valero et al. 2026; Cheng et al. 2022; Johnson et al. 2022)' },
  socialCostOfCarbon: { low: 0.5, high: 1.9, basis: 'US$50–190 per tonne (Rennert et al. 2022)' },
  // Wider benefits (v3.1.0): see WIDER_BENEFITS.md
  sthReduction: { low: 0, high: 2.43, basis: '0 to 34% fewer infections (Cochrane 2022 trials OR 0.86, 0.74–1.01; Strunz et al. 2014 observational OR 0.66)' },
  anaemiaReduction: { low: 0, high: 2.7, basis: '0 (SHINE trial) to 27% (Larsen et al. 2017, observational aOR 0.73), around 10% (assumption)' },
  cognitionGain: { low: 0.08, high: 1.9, basis: '0.01 to 0.23 SD (95% interval, WASH Benefits Bangladesh sanitation arm at age 7)' },
  amrCost: { low: 0.25, high: 1.75, basis: 'US$0.1 to 0.7 per dose (Shrestha et al. 2018, Thailand)' },
  privacyWtp: { low: 0.5, high: 2, basis: '0.02% to 0.08% of GDP per person (credit constraints, share of motives; BenYishay et al. 2017)' },
  sanqolWeight: { low: 0.33, high: 2, basis: 'Hypothetical: complete deprivation weighted 0.01 to 0.06 (GBD mild anxiety 0.030)' },
  menstrualWeight: { low: 0.25, high: 2.5, basis: 'Hypothetical: extra weight 0.005 to 0.05 on menstruation days' },
  violenceRate: { low: 0.3, high: 3, basis: '0.15% to 1.5% a year (surveys under-report; WHO lifetime 5% in LDCs)' },
  girlsSchooling: { low: 0, high: 2.7, basis: 'Hypothetical: 0 to 0.27 years (girls-minus-boys gap, Wang & Zou 2023, China)' },
  communityDiarrhoeaExtra: { low: 0, high: 3, basis: 'Hypothetical: 0 to 30% further reduction at full coverage' },
  waterTreatment: { low: 0, high: 2, basis: 'Hypothetical: 0% to 100% of the water costs avoided (Hutton et al. 2008 low case 50%, base case 100%)' },
  amenity: { low: 0, high: 2.5, basis: 'Hypothetical: none to 0.5% of GDP per person (a quarter of the Bhutan sewer-connection rent premium)' },
};

/**
 * LDC medians of World Bank series used to vary wider benefits by country (latest value per country, computed
 * 2026-12-13 from api.worldbank.org). Each country is scaled relative to the typical LDC, so the evidence-based
 * central value applies to a median country.
 */
export const LDC_MEDIANS = {
  violenceAgainstWomen: 24.3, // SG.VAW.1549.ZS, % of ever-partnered women 15-49, past year (31 of 44 LDCs)
  girlsLowerSecondaryCompletion: 47.1, // SE.SEC.CMPT.LO.FE.ZS, % (42 of 44 LDCs)
};

/**
 * Wider and intangible benefits (v3.1.0). All off by default; each value and its source is in WIDER_BENEFITS.md.
 * Country values (worm DALYs, anaemia prevalence, women 15–49) are set in utils/estimators.ts.
 */
export const DEFAULT_WIDER: ModelInputs['wider'] = {
  includeHelminths: false,
  includeAnaemia: false,
  includeCognition: false,
  includeAntibiotics: false,
  includePrivacyWtp: false,
  includeDignityQoL: false,
  includeMenstrual: false,
  includeSafety: false,
  includeSchooling: false,
  includeCommunityProtection: false,
  includeWaterTreatment: false,
  includeAmenity: false,
  sthDalys: 0,
  sthReduction: 0.14,
  anaemiaPrevalence: 0.5,
  anaemiaDisabilityWeight: 0.035,
  anaemiaReduction: 0.1,
  cognitionGainSD: 0.12,
  cognitionPersistence: 0.5,
  earningsPerSD: 0.1,
  antibioticShare: 0.3,
  antibioticUnitsPerCourse: 7,
  amrCostPerUnit: 0.4,
  privacyWtpShareOfGdp: 0.0004,
  sanqolWeight: 0.03,
  womenReproductiveShare: 0.23,
  menstrualDaysPerYear: 60,
  menstrualWeight: 0.02,
  violenceRate: 0.005,
  violenceOddsRatio: 2.25,
  violenceCostMultipleUS: 4.98, // US$240,894 (2008) ÷ US GDP per person 2008 (US$48,383)
  girlsExtraSchoolYears: 0.1,
  returnPerSchoolYear: 0.093,
  communityDiarrhoeaExtra: 0.1,
  waterTreatmentShareOfGdp: 0.005, // ESI Southeast Asia (Hutton et al. 2008): water costs attributed to sanitation, median of 4 countries
  waterTreatmentAvoidable: 0.5, // the study's low case
  // safely managed benchmark only (pits can contaminate shallow wells)
  amenityShareOfGdp: 0.002, // hypothetical: a tenth of the Bhutan sewer rent premium (about 2% of spending)
};

/**
 * Basic-sanitation cost assumptions from Hutton & Varughese (2016), The Costs of Meeting the 2030 SDG Targets on
 * Drinking Water, Sanitation, and Hygiene, World Bank WSP. Country unit costs (table E.1, US$ 2015, hardware +
 * software) are in data/sanitationUnitCosts.json. Technology mix: table D.1. Life, capital maintenance and
 * operating costs: table D.2.
 */
export const SANITATION_COSTING = {
  source: 'Hutton & Varughese 2016 (World Bank)',
  link: 'https://www.fsmtoolbox.com/assets/pdf/The_costs_of_Meeting_the_2030_SDG_in_WASH.pdf',
  priceYear: 2015,
  urbanSepticShare: 0.5, // urban: 50% flush to septic tank, 50% pit latrine
  ruralPourFlushShare: 0.5, // rural: 50% pour-flush pit, 50% dry pit
  lifespanSeptic: 20,
  lifespanPit: 8,
  capitalMaintenanceShare: 0.3, // 30% of initial capital, once per life (at half-life)
  pitOperatingShare: 0.05, // 5% of initial capital a year for pit latrines; none given for septic tanks
};

/**
 * Upgrading an unimproved latrine (a pit without a slab) to basic: a concrete sanitation platform (SanPlat).
 * Peletz et al. (2017), Environmental Science & Technology: average cost of supplying a concrete SanPlat to a
 * household in rural Tanzania US$7.51 (plastic platform US$23.28). Programme delivery added at the World Bank
 * study's 20% for rural sanitation; household size of 5 is an assumption.
 */
export const LATRINE_UPGRADE = {
  source: 'Peletz et al. 2017',
  link: 'https://susana.org/knowledge-hub/resources?id=2883',
  slabCostPerHousehold: 7.51,
  plasticSlabCostPerHousehold: 23.28,
  priceYear: 2015,
  softwareShare: 0.2,
  householdSize: 5,
};

/**
 * Relative risk of diarrhoea against limited, unimproved or no sanitation, from the meta-regression WHO uses for its
 * burden estimates (Wolf et al. 2022, Lancet 400:48-59; WHO 2026). WHO measures the sanitation burden against
 * basic sanitation connected to a sewer (minimum risk). Safely managed sanitation is not estimated separately.
 */
export const SANITATION_RELATIVE_RISK = {
  source: 'Wolf et al. 2022 (Lancet)',
  link: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9251635/',
  basicNotSewered: { value: 0.79, low: 0.61, high: 1.03 },
  basicSewered: 0.53,
};

/**
 * Safely managed sanitation, on top of a latrine (Hutton & Varughese 2016, table D.1: half sewerage with treatment,
 * half faecal sludge management with treatment; table E.1 incremental costs; table D.2: 20-year life, capital
 * maintenance 30% of capital once in the life). The study gives no operating cost for emptying or treatment.
 */
export const SAFE_MANAGEMENT_COSTING = {
  sewerShare: 0.5,
  lifespan: 20,
  capitalMaintenanceShare: 0.3,
};

/**
 * Evidence scenarios (v3.0.0), set to the modelling scenarios in the revision brief. These are modelling scenarios,
 * not pooled causal estimates. Growth and all-cause child deaths apply from zero to full community coverage, scaled
 * by the coverage dose-response. Diarrhoea uses the WHO 2026 burden (household pathway); WHO's estimate implies a
 * 21% reduction with basic sanitation (Wolf et al. 2022, RR 0.79), so the multiplier = target reduction ÷ 21%.
 * Sources and reasoning: EVIDENCE.md.
 * - Conservative: diarrhoea 5% (Cochrane 2023 cluster RCTs, upper limit RR 0.95); no effect on diarrhoea or all-cause
 *   deaths (Cochrane all-cause mortality RR 0.99; household sanitation OR 1.07) or growth (SHINE, WASH Benefits).
 * - Reference: diarrhoea 14% (Cochrane 2023 cluster RCTs, RR 0.85–0.87); all-cause child deaths −10%; growth
 *   +0.10 SD.
 * - Higher impact: diarrhoea 24% (Wolf et al. 2022, RR 0.76); child deaths −21% (Sharma Waddington et al. 2023,
 *   community-wide OR 0.79); growth +0.18 SD (Pickering et al. 2015, Mali community-led sanitation).
 * - Coverage threshold: the reference scenario with growth +0.30 SD (Cameron et al. 2022, ≥50% coverage).
 */
const WHO_BASIC_REDUCTION = 0.21;
const diarrhoea = (reduction: number) => Math.round((reduction / WHO_BASIC_REDUCTION) * 100) / 100;
export const SCENARIO_EFFECTS: ModelInputs['effects'] = {
  conservative: { diarrhoeaMorbidity: diarrhoea(0.05), diarrhoeaMortality: 0, childMortalityOR: 1, hazGain: 0 },
  reference: { diarrhoeaMorbidity: diarrhoea(0.14), diarrhoeaMortality: diarrhoea(0.14), childMortalityOR: 0.9, hazGain: 0.1 },
  high: { diarrhoeaMorbidity: diarrhoea(0.24), diarrhoeaMortality: diarrhoea(0.24), childMortalityOR: 0.79, hazGain: 0.18 },
  threshold: { diarrhoeaMorbidity: diarrhoea(0.14), diarrhoeaMortality: diarrhoea(0.14), childMortalityOR: 0.9, hazGain: 0.3 },
};

/**
 * Standard deviation of child height-for-age z-scores. Mei & Grummer-Strawn (Bull WHO 2007), 51 DHS surveys: survey
 * SDs 1.35–1.95 (pooled 1.68); recent surveys tend to be lower. 1.5 is used, range ±15%.
 */
export const HAZ_SD = 1.5;

/**
 * Running cost of faecal sludge management (emptying, transport, treatment): US$7.58 per person per year in Dakar
 * (Dodane et al. 2012, Environmental Science & Technology). Few other full-chain studies (Daudey 2018).
 */
export const FSM_OPERATING_COST = 7.58;

/**
 * Programme defaults (v3.0.0): improved basic for everyone, reference scenario, S-curve dose-response (the threshold,
 * linear and concave shapes are compared in the benefit-cost panel), moderate variation in coverage between
 * communities (no subnational data).
 */
export const DEFAULT_PROGRAMME: ModelInputs['programme'] = {
  delivery: 'full',
  scenario: 'reference',
  doseResponse: 'sigmoid',
  coverageSpread: 'moderate',
  baselineCoverage: 0.75,
  uptake: 1,
  improvedShare: 1,
  useRate: 0.85,
  functionality: 0.9,
  waterReliability: 1,
  sewerShare: 0.5,
  onsiteSafeEffect: 0.5,
  climateResilient: false,
  horizonYears: 20,
  rolloutYears: 5,
  emptyingCostPerPerson: FSM_OPERATING_COST,
};

/** Used only when a country has no World Bank unit costs (all 45 currently have them): Malawi's 2015 values. */
export const FALLBACK_INVESTMENT_COSTS = {
  capitalCostUrban: 82,
  capitalCostRural: 24,
  upgradeShareUrban: 0,
  upgradeShareRural: 0,
  upgradeCostPerPerson: 1.8,
  programmeShare: 0,
  upkeepShare: 0.07,
  lifespanUrban: 17,
  lifespanRural: 8,
  sewerCostUrban: 221,
  sewerCostRural: 135,
  onsiteCostUrban: 25,
  onsiteCostRural: 19,
  safeManagementLifespan: 20,
  safeManagementUpkeepShare: 0.015,
};

// Approximate fallback baseline values used before country-specific data is loaded
export const DEFAULT_INPUTS: ModelInputs = {
  macro: {
    analysisYear: 2023,
    currencyCode: 'MWK',
    exchangeRate: 1161,
    gdpPerCapita: 600,
    discountRate: 0.05,
    hourlyWage: 0.23,
    workingDaysPerYear: 260,
    mortalityMethod: 'humanCapital',
    benchmark: 'basic',
    dalyValueMultiple: 1,
    usGdpPerCapita: 82000,
    vslIncomeElasticity: 1.5,
  },
  health: {
    population: 20000000,
    under5Share: 0.15,
    children5to14Share: 0.27,
    diarrheaIncidenceUnder5: 3.5,
    diarrheaIncidenceOver5: 0.5,
    diarrheaDeathsUnder5: 1800, // all diarrhoea deaths
    diarrheaDeathsOver5: 5000,
    diarrheaDalys: 420000,
    attributionToSanitation: 0.43, // Malawi, WHO 2026
    basicShareOfSanitationBurden: 0.33,
    ageAtDeathOver5: 45,
    treatmentSeekingRate: 0.60,
    costOutpatient: 2.0,
    costInpatient: 15.0,
    under5MortalityRate: 40,
    outOfPocketShare: 0.12,
    governmentHealthShare: 0.25,
  },
  nutrition: {
    stuntingPrevalence: 0.30,
    hazSD: HAZ_SD,
    wageLossPercent: 0.10, // 10% future wage penalty
    realWageGrowth: 0.015, // Radin et al. 2020
    includeInTotal: true,
  },
  access: {
    urbanShare: 0.18,
    openDefecationUrban: 0.01,
    openDefecationRural: 0.03,
    dailyTimeForODUrban: 10 / 60, // about 10 minutes (Hickling & Hutton 2014; Radin et al. 2020)
    dailyTimeForODRural: 10 / 60,
    sharedUrban: 0.3,
    sharedRural: 0.1,
    dailyTimeForShared: 2 / 60, // v3.5.0, was 5 minutes (see SHARED_HOURS_PER_DAY in utils/estimators.ts)
    valueOfTimeAdult: 0.5, // Radin et al. 2020
    valueOfTimeChild: 0.25,
  },
  carbon: {
    percentWithPoorSanitation: 0.1, // open defecation (moving onto pits adds methane)
    emissionFactor: EMISSION_PRESETS.Measured,
    emissionFactorSource: 'Measured',
    smEmissions: SM_EMISSION_PRESETS.WellRun,
    smEmissionsSource: 'WellRun',
    socialCostOfCarbon: 100, // USD per ton
    includeInTotal: false,
  },
  other: {
    choleraCasesPerYear: 0,
    choleraCostPerCase: 20,
    funeralCostPerDeath: 120,
    tourismReceipts: 50000000,
    tourismLossPercentage: 0.05,
    includeTourismInTotal: false,
  },
  investment: {
    withoutBasicUrban: 0.5,
    withoutBasicRural: 0.5,
    withoutSafelyManagedUrban: 0.6,
    withoutSafelyManagedRural: 0.55,
    ...FALLBACK_INVESTMENT_COSTS,
  },
  programme: DEFAULT_PROGRAMME,
  wider: DEFAULT_WIDER,
  effects: SCENARIO_EFFECTS,
  ranges: DEFAULT_RANGES,
};

export const COLOR_PALETTE = {
  healthCare: '#0B6E80', // Brand Teal
  productivity: '#FFC20E', // Brand Accent (Yellow)
  mortality: '#E2231A', // UNICEF Red (approx for alerts)
  childDeaths: '#F26A21', // Orange, next to mortality
  nutrition: '#84BD00', // Green
  accessTime: '#00833D', // Dark Green
  choleraAndFunerals: '#80276C', // Purple
  tourism: '#004C97', // Secondary Blue
  carbon: '#475569', // Slate/Dark Grey for Carbon
  wider: '#6B8E9B', // muted blue-grey: wider and intangible benefits
};
