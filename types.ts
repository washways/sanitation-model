
/**
 * How health losses from deaths are valued in the total.
 * - 'humanCapital': lost output over the remaining working life, by age at death.
 * - 'vsl': value of a statistical life (Robinson et al. 2019).
 * - 'daly': every healthy year of life lost (WHO DALYs: deaths and illness) valued at a multiple of GDP per person.
 */
export type MortalityMethod = 'humanCapital' | 'vsl' | 'daly';
/**
 * The service level the losses are measured against.
 * - 'basic': everyone has at least basic sanitation (SDG 6.2 basic). Health losses are the part of WHO's sanitation
 *   burden that moving everyone to basic would remove.
 * - 'safelyManaged': everyone has safely managed sanitation. Health losses are WHO's full sanitation burden, which is
 *   measured against basic sanitation connected to a sewer (WHO's minimum-risk level; there is no evidence yet on the
 *   health effect of safely managed sanitation itself).
 */
export type Benchmark = 'basic' | 'safelyManaged';
/**
 * How a basic-sanitation programme is delivered (v3.0.0). Effects differ through the coverage, use and quality the
 * programme achieves, not through separate effect sizes:
 * - 'household': latrines for households that take them up; open defecation can persist among non-adopters.
 * - 'communityODF': community-wide elimination of open defecation; some latrines stay unimproved.
 * - 'full': improved basic sanitation for everyone.
 */
export type Delivery = 'household' | 'communityODF' | 'full';
/**
 * Evidence scenario: sets the effect sizes (v3.0.0). 'threshold' is the reference scenario with the Cameron et al.
 * growth effect of +0.30 SD at high coverage, reported as an additional scenario.
 */
export type ScenarioKey = 'conservative' | 'reference' | 'high' | 'threshold';
/** Shape of the link between community sanitation coverage and community-level health effects. */
export type DoseResponse = 'threshold' | 'sigmoid' | 'linear' | 'concave';
/**
 * How sanitation coverage varies between communities around the national average (beta distribution).
 * National coverage is not used as every community's coverage, because with a threshold that matters.
 */
export type CoverageSpread = 'none' | 'moderate' | 'wide';
export type DataSourceKind = 'api' | 'live' | 'derived' | 'estimate' | 'assumption' | 'user';
export type DataSourceTone = 'success' | 'warning' | 'danger' | 'neutral';

export interface DataSourceInfo {
  label: string;
  kind: DataSourceKind;
  sourceName?: string;
  indicatorCode?: string;
  requestedYear?: number;
  actualYear?: number;
  fallbackUsed?: boolean;
  fallbackDirection?: 'earlier' | 'later';
  tone?: DataSourceTone;
  notes?: string;
  link?: string;
}

export interface CountryIndicatorValue {
  value: number | null;
  source: DataSourceInfo;
}

export interface IndicatorYearInfo {
  label: string; // short, plain-language name
  latestYear: number | null; // latest year with data (2015 onwards); null = no data
  usedYear?: number | null; // year actually used for the analysis
}

/** Why the analysis year is what it is — shown in the app, PDF and CSV. */
export interface YearExplanation {
  rule: string; // one-sentence description of the rule
  core: IndicatorYearInfo[]; // indicators that set the year
  limiting: string[]; // core indicators whose data stops at the analysis year
  olderOrMissing: IndicatorYearInfo[]; // non-core inputs that use an older year or have no data
  downloaded?: string | null; // ISO date the local World Bank snapshot was downloaded; null = fetched live
}

export interface CountryApiData {
  analysisYear: number;
  alignmentStrategy: 'latest-common-year' | 'best-coverage-year';
  fallbackFields: string[];
  yearExplanation: YearExplanation;
  fields: {
    population: CountryIndicatorValue;
    gdpPerCapita: CountryIndicatorValue;
    openDefecation: CountryIndicatorValue;
    mortalityUnder5Rate: CountryIndicatorValue;
    tourismReceipts: CountryIndicatorValue;
    birthRate: CountryIndicatorValue;
    healthExpenditure: CountryIndicatorValue;
    stuntingPrevalence: CountryIndicatorValue;
    washMortality: CountryIndicatorValue;
    exchangeRate: CountryIndicatorValue;
    basicSanitation: CountryIndicatorValue;
    urbanShare: CountryIndicatorValue;
    openDefecationUrban: CountryIndicatorValue;
    openDefecationRural: CountryIndicatorValue;
    basicSanitationUrban: CountryIndicatorValue;
    basicSanitationRural: CountryIndicatorValue;
    children0to14Share: CountryIndicatorValue;
    outOfPocketShare: CountryIndicatorValue;
    governmentHealthShare: CountryIndicatorValue;
    anaemiaChildren: CountryIndicatorValue;
    femaleShare: CountryIndicatorValue;
    female15to64Share: CountryIndicatorValue;
    girlsLowerSecondaryCompletion: CountryIndicatorValue;
    violenceAgainstWomen: CountryIndicatorValue;
  };
  usGdpPerCapita: number | null; // same year, for transferring the value of a statistical life
  usDeflatorRatio: number | null; // US GDP deflator, analysis year ÷ 2010 (inflates WHO-CHOICE 2010 costs)
  usDeflatorSince2015: number | null; // US GDP deflator, analysis year ÷ 2015 (inflates World Bank 2015 sanitation costs)
}

export interface MacroInputs {
  analysisYear: number;
  currencyCode: string; // e.g., 'MWK', 'INR', 'NGN'
  exchangeRate: number; // LCU per USD (official rate for the analysis year)
  gdpPerCapita: number; // USD
  discountRate: number; // Percentage (0.0 - 1.0)
  hourlyWage: number; // USD
  workingDaysPerYear: number;
  mortalityMethod: MortalityMethod; // 'humanCapital' (headline), 'vsl' or 'daly'
  dalyValueMultiple: number; // value of one DALY as a multiple of GDP per person (DALY method)
  benchmark: Benchmark; // service level the losses (and the benefit-cost) are measured against
  usGdpPerCapita: number; // USD, for the VSL income transfer
  vslIncomeElasticity: number; // Robinson et al. 2019 reference case: 1.5
}

export interface HealthInputs {
  population: number;
  under5Share: number; // 0.0 - 1.0 share of population aged under 5
  children5to14Share: number; // 0.0 - 1.0 share of population aged 5-14
  diarrheaIncidenceUnder5: number; // Cases per person per year
  diarrheaIncidenceOver5: number;
  diarrheaDeathsUnder5: number; // ALL diarrhoea deaths (not yet attributed)
  diarrheaDeathsOver5: number;
  diarrheaDalys: number; // ALL diarrhoea DALYs a year (deaths and illness, not yet attributed)
  attributionToSanitation: number; // 0.0 - 1.0 share of diarrhoea caused by unsafe sanitation (WHO, against sewered basic)
  basicShareOfSanitationBurden: number; // 0.0 - 1.0 of that burden removed by bringing everyone up to basic (used when benchmark = 'basic')
  ageAtDeathOver5: number; // average age of diarrhoea deaths aged 5+, years
  treatmentSeekingRate: number; // 0.0 - 1.0
  costOutpatient: number; // USD per outpatient case (visit + drugs)
  costInpatient: number; // USD per admission (bed-days + drugs)
  under5MortalityRate: number; // all-cause deaths per 1,000 live births
  outOfPocketShare: number; // 0-1 of health spending paid by households
  governmentHealthShare: number; // 0-1 of health spending paid by government from domestic funds
}

export interface NutritionInputs {
  stuntingPrevalence: number; // 0.0 - 1.0 (Prevalence in U5)
  hazSD: number; // standard deviation of the height-for-age z-score distribution (converts a HAZ shift to stunting)
  wageLossPercent: number; // 0.0 - 1.0 (Future income loss per stunted child)
  realWageGrowth: number; // yearly real wage growth applied to future earnings
  includeInTotal: boolean; // growth pathway in the total (v3.0.0: on; the conservative scenario has no growth effect)
}

/** The programme being appraised (v3.0.0). */
export interface ProgrammeInputs {
  delivery: Delivery; // basic benchmark only
  scenario: ScenarioKey;
  doseResponse: DoseResponse;
  coverageSpread: CoverageSpread;
  baselineCoverage: number; // 0-1 share using an improved facility (basic or shared; JMP), sets community coverage today
  uptake: number; // 0-1 share of people without basic sanitation the programme reaches
  improvedShare: number; // 0-1 of the facilities built that are improved (community ODF: some stay unimproved)
  useRate: number; // 0-1 consistent use of the facilities
  functionality: number; // 0-1 facilities working and services continuing (emptying, water)
  waterReliability: number; // 0-1 water available for pour-flush and sewer systems
  sewerShare: number; // 0-1 safely managed benchmark: share served by sewerage with treatment (rest onsite with emptying and treatment)
  onsiteSafeEffect: number; // 0-1 share of the extra benefit of a sewer that safely managed onsite sanitation achieves (no direct estimate)
  climateResilient: boolean; // climate-resilient design: higher cost, fewer failures
  horizonYears: number; // appraisal period
  rolloutYears: number; // years to reach everyone (benefits phase in)
  emptyingCostPerPerson: number; // USD per person per year: pit or tank emptying, transport and treatment (onsite safely managed)
}

/** Effect sizes for one evidence scenario (v3.0.0). Applied at full community coverage. */
export interface ScenarioEffects {
  // Multipliers on the WHO-based diarrhoea effect. WHO's burden with basic sanitation implies a 21% reduction
  // (Wolf et al. 2022, RR 0.79), so 0.67 ≈ a 14% reduction.
  diarrhoeaMorbidity: number;
  diarrhoeaMortality: number;
  childMortalityOR: number; // all-cause under-5 mortality odds ratio from zero to full community coverage (>1 = harm)
  hazGain: number; // child height-for-age gain (SD) from zero to full community coverage (<0 = harm)
}

export interface AccessTimeInputs {
  urbanShare: number; // 0.0 - 1.0 share of population living in urban areas
  openDefecationUrban: number; // 0.0 - 1.0
  openDefecationRural: number; // 0.0 - 1.0
  dailyTimeForODUrban: number; // Hours per person per day
  dailyTimeForODRural: number; // Hours per person per day
  sharedUrban: number; // 0.0 - 1.0 using an improved toilet shared with other households (JMP "limited")
  sharedRural: number;
  dailyTimeForShared: number; // Hours per person per day (walking and queuing), urban and rural
  valueOfTimeAdult: number; // share of the wage, people aged 15+
  valueOfTimeChild: number; // share of the wage, children aged 5-14
}

export interface CarbonInputs {
  percentWithPoorSanitation: number; // 0.0 - 1.0 people who defecate in the open (v3.1.0; name kept for shared links)
  emissionFactor: number; // extra kg CO2e per person a year moving from open defecation to a pit latrine
  emissionFactorSource: 'Measured' | 'IPCC' | 'Custom'; // Source of the factor
  // v3.6.0, safely managed benchmark: total kg CO2e per person a year under a safely managed service (containment,
  // emptying, treatment). Pit emissions = emissionFactor + 2.7 (open defecation).
  smEmissions: number;
  smEmissionsSource: 'WellRun' | 'PoorlyRun' | 'Custom';
  socialCostOfCarbon: number; // USD per ton CO2e
  includeInTotal: boolean; // Off by default: global climate damage, not a national cost of poor sanitation
}

export interface OtherCostsInputs {
  choleraCasesPerYear: number; // reported cases, all causes
  choleraCostPerCase: number; // USD (treatment as an admission + lost work)
  funeralCostPerDeath: number; // USD
  tourismLossPercentage: number; // Percentage of receipts
  tourismReceipts: number; // USD
  includeTourismInTotal: boolean; // Off by default: no published evidence
}

/**
 * Wider and intangible benefits (v3.1.0). Each can be added to the total; all are off by default and shown separately.
 * Tiers: 'evidence' = effect and value both from published sources; 'illustrative' = effect or value transferred from
 * another setting or outcome; 'hypothetical' = assumption-driven, to show what research would need to measure.
 * See WIDER_BENEFITS.md.
 */
export type WiderKey =
  | 'helminths'
  | 'anaemia'
  | 'cognition'
  | 'antibiotics'
  | 'privacyWtp'
  | 'dignityQoL'
  | 'menstrual'
  | 'safety'
  | 'schooling'
  | 'communityProtection'
  | 'waterTreatment'
  | 'amenity';

export type EvidenceTier = 'evidence' | 'illustrative' | 'hypothetical';

export interface WiderInputs {
  // Include flags (all false by default).
  includeHelminths: boolean;
  includeAnaemia: boolean;
  includeCognition: boolean;
  includeAntibiotics: boolean;
  includePrivacyWtp: boolean;
  includeDignityQoL: boolean; // replaces privacyWtp when both are on (same benefit valued two ways)
  includeMenstrual: boolean;
  includeSafety: boolean;
  includeSchooling: boolean;
  includeCommunityProtection: boolean;
  includeWaterTreatment: boolean;
  includeAmenity: boolean;
  // Worms (soil-transmitted helminths)
  sthDalys: number; // WHO 2026: STH DALYs a year, all attributed to unsafe WASH
  sthReduction: number; // 0-1 fewer infections with sanitation among people without it
  // Anaemia (children 6-59 months)
  anaemiaPrevalence: number; // 0-1 (World Bank / WHO)
  anaemiaDisabilityWeight: number; // average disability weight of an anaemic child
  anaemiaReduction: number; // 0-1 fewer anaemic children at full community coverage
  // Cognition (children reached)
  cognitionGainSD: number; // child ability gain, SD (WASH Benefits Bangladesh sanitation arm)
  cognitionPersistence: number; // 0-1 share of the gain still there in adulthood
  earningsPerSD: number; // 0-1 earnings gain per SD of cognitive skill
  // Antibiotics (resistance)
  antibioticShare: number; // 0-1 diarrhoea episodes treated with antibiotics
  antibioticUnitsPerCourse: number; // standard units (doses) per course
  amrCostPerUnit: number; // USD resistance cost per standard unit
  // Privacy and dignity: what households pay
  privacyWtpShareOfGdp: number; // per person gaining basic, per year, as a share of GDP per person
  // Dignity and quality of life (SanQoL)
  sanqolWeight: number; // disability-weight equivalent of complete sanitation deprivation
  // Menstrual health
  womenReproductiveShare: number; // 0-1 of the population: women aged 15-49
  menstrualDaysPerYear: number;
  menstrualWeight: number; // extra disability-weight equivalent on menstruation days without a private toilet
  // Safety (non-partner sexual violence)
  violenceRate: number; // 0-1 women 15-49 experiencing non-partner sexual violence a year
  violenceOddsRatio: number; // open defecation vs a household toilet
  violenceCostMultipleUS: number; // cost per case as a multiple of US GDP per person (transferred by income)
  // Girls' schooling
  girlsExtraSchoolYears: number; // years of schooling gained by a girl with a toilet at home
  returnPerSchoolYear: number; // 0-1 earnings gain per year of schooling
  // Community-wide protection
  communityDiarrhoeaExtra: number; // 0-1 further share of sanitation-related diarrhoea cases removed at full coverage
  // Water treatment (household averting spending)
  waterTreatmentShareOfGdp: number; // household spending on treating or buying water because of faecal contamination, per person, share of GDP per person
  waterTreatmentAvoidable: number; // 0-1 of that spending avoided with safe sanitation
  // Neighbourhood environment (smell, flies, visible faeces), borne by everyone nearby
  amenityShareOfGdp: number; // value per person a year of living with no open defecation or unimproved pits around, share of GDP per person
}

/** One wider benefit, always computed (value) and whether it counts in the total. */
export interface WiderResult {
  key: WiderKey;
  valueUSD: number;
  included: boolean; // switched on (and not replaced by another method)
  replacedBy?: WiderKey;
}

/** Relative uncertainty for one input: the low and high values as multiples of the current value. */
export interface UncertaintyRange {
  low: number;
  high: number;
  basis: string; // where the range comes from
}

export type UncertaintyKey =
  | 'attributionToSanitation'
  | 'basicShareOfSanitationBurden'
  | 'diarrhoeaEffect'
  | 'diarrheaDeaths'
  | 'diarrheaIncidence'
  | 'costOutpatient'
  | 'costInpatient'
  | 'treatmentSeekingRate'
  | 'discountRate'
  | 'hourlyWage'
  | 'ageAtDeathOver5'
  | 'dailyTimeForOD'
  | 'dailyTimeForShared'
  | 'dalyValueMultiple'
  | 'choleraCasesPerYear'
  | 'hazGain'
  | 'hazSD'
  | 'childMortalityReduction'
  | 'uptake'
  | 'useRate'
  | 'functionality'
  | 'emptyingCost'
  | 'tourismLossPercentage'
  | 'emissionFactor'
  | 'smEmissions'
  | 'socialCostOfCarbon'
  // Wider benefits (active only when included)
  | 'sthReduction'
  | 'anaemiaReduction'
  | 'cognitionGain'
  | 'amrCost'
  | 'privacyWtp'
  | 'sanqolWeight'
  | 'menstrualWeight'
  | 'violenceRate'
  | 'girlsSchooling'
  | 'communityDiarrhoeaExtra'
  | 'waterTreatment'
  | 'amenity';

export type UncertaintyRanges = Record<UncertaintyKey, UncertaintyRange>;

/** Cost of getting everyone to the benchmark (at least basic, or safely managed), for the benefit-cost comparison. */
export interface InvestmentInputs {
  withoutBasicUrban: number; // 0.0 - 1.0 share of the urban population without at least basic sanitation
  withoutBasicRural: number; // 0.0 - 1.0 share of the rural population
  capitalCostUrban: number; // USD per person reached
  capitalCostRural: number; // USD per person reached
  upgradeShareUrban: number; // 0.0 - 1.0 of the urban people without basic who have an unimproved latrine and need only an upgrade (JMP)
  upgradeShareRural: number; // same, rural
  upgradeCostPerPerson: number; // USD per person to upgrade an unimproved latrine (slab)
  programmeShare: number; // programme delivery (promotion, supervision) as a share of capital
  upkeepShare: number; // yearly operation and maintenance as a share of capital
  lifespanUrban: number; // years
  lifespanRural: number; // years
  // Safely managed benchmark: safe emptying, transport and treatment (or sewerage) on top of a latrine.
  withoutSafelyManagedUrban: number; // 0.0 - 1.0 share of the urban population without safely managed sanitation (JMP)
  withoutSafelyManagedRural: number; // same, rural
  sewerCostUrban: number; // USD per person, on top of the toilet: sewer connection with treatment
  sewerCostRural: number;
  onsiteCostUrban: number; // USD per person, on top of the toilet: septic tank emptying with faecal sludge treatment (capital)
  onsiteCostRural: number; // pit emptying with faecal sludge treatment (capital)
  safeManagementLifespan: number; // years
  safeManagementUpkeepShare: number; // yearly upkeep as a share of the safe-management capital
}

export interface ModelInputs {
  macro: MacroInputs;
  health: HealthInputs;
  nutrition: NutritionInputs;
  access: AccessTimeInputs;
  carbon: CarbonInputs;
  other: OtherCostsInputs;
  investment: InvestmentInputs;
  programme: ProgrammeInputs;
  wider: WiderInputs;
  effects: Record<ScenarioKey, ScenarioEffects>;
  ranges: UncertaintyRanges;
}

export interface CostBreakdown {
  healthCare: number;
  productivity: number;
  mortality: number; // diarrhoea deaths (all ages)
  childDeaths: number; // other under-5 deaths avoided through community-wide coverage (beyond diarrhoea deaths)
  nutrition: number;
  accessTime: number;
  choleraAndFunerals: number;
  tourism: number;
  carbon: number;
  wider: number; // wider and intangible benefits switched on (costsUSD) / all of them (allCostsUSD)
}

/** Costs that can be left out of the headline total (shown separately). */
export type ExtendedCostKey = 'nutrition' | 'tourism' | 'carbon';

export interface ModelOutputs {
  // costsUSD holds 0 for an extended cost that is not included in the total; allCostsUSD always holds the value.
  costsUSD: CostBreakdown;
  allCostsUSD: CostBreakdown;
  included: Record<ExtendedCostKey, boolean>;
  carbonCostUSD: number;
  carbonIncluded: boolean;
  costsLocal: CostBreakdown;
  totalCostUSD: number;
  totalCostLocal: number;
  percentGDP: number; // welfare value as % of GDP (includes non-market time and, if chosen, VSL or DALY values)
  percentGDPOutput: number; // market output only (GDP perspective) as % of GDP
  currencyCode: string;
  // Deaths valued both ways, whichever method is selected for the total.
  mortalityHumanCapitalUSD: number;
  mortalityVslUSD: number;
  mortalityDalyUSD: number;
  mortalityMethod: MortalityMethod; // the valuation in the total (sets the label of the mortality line)
  vslPerDeathUSD: number;
  attributableDalys: number;
  attributableDeaths: number;
  attributableCases: number;
  sanitationShare: number; // share of diarrhoea counted as avoidable at the benchmark (attribution × basic share, or attribution)
  // v3.0.0 pathway detail
  scenario: ScenarioKey;
  householdEffect: number; // 0-1 share of the benchmark's diarrhoea gain the programme achieves (uptake × quality × performance)
  coverageBefore: number; // effective community coverage today (coverage × use × functioning)
  coverageAfter: number; // effective community coverage with the programme
  communityEffect: number; // 0-1 share of the full community effect achieved (dose-response f(after) − f(before))
  childDeathsDiarrhoea: number; // under-5 diarrhoea deaths avoided
  childDeathsAllCause: number; // under-5 deaths avoided by the all-cause community estimate
  childDeathsExtra: number; // counted on top of diarrhoea deaths: max(0, all-cause − diarrhoea)
  hazGain: number; // SD gain in child height-for-age achieved
  stuntingBefore: number; // prevalence
  stuntingAfter: number;
  stuntingAvoidedPerYear: number; // children per birth cohort
  perspectives: Perspectives;
  wider: WiderResult[]; // every wider benefit, valued whether or not it is in the total
}

/** Who gains (v3.0.0). Overlapping views of the same benefits, not additive. */
export interface Perspectives {
  householdSavings: number; // out-of-pocket treatment costs avoided
  governmentSavings: number; // government-funded treatment costs avoided
  gdpProductivity: number; // market output: work days, human capital of deaths avoided, future earnings of children
  welfare: number; // the headline total (includes non-market time and, if chosen, VSL or DALY values)
}

export interface ChartDataPoint {
  name: string;
  value: number;
  color: string;
}

export type DataSourceMap = Record<string, DataSourceInfo>;

// Monte Carlo & Comparison Types
export interface SimulationStats {
  mean: number;
  meanBreakdown: CostBreakdown; // Mean of each component
  median: number;
  p5: number;
  p95: number;
  stdDev: number;
  iterations: number;
  distribution: number[]; // Array of total costs for histogram
  bcr?: { p5: number; median: number; p95: number; probabilityAbove1: number }; // probabilistic benefit-cost (optional)
}

export interface CountryComparisonResult {
  code: string;
  name: string;
  inputs: ModelInputs;
  byBenchmark: Record<Benchmark, ComparisonBenchmarkResult>;
}

export interface ComparisonBenchmarkResult {
  stats: SimulationStats;
  percentGDP_Mean: number;
  // Lifecycle benefit-cost of the default programme under each evidence scenario (present values, analysis-year US$).
  byScenario: Record<ScenarioKey, { bcr: number; pvBenefitUSD: number; pvCostUSD: number }>;
}
