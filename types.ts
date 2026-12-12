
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
}

export interface NutritionInputs {
  stuntingPrevalence: number; // 0.0 - 1.0 (Prevalence in U5)
  attributionStunting: number; // 0.0 - 1.0 (Fraction attributable to sanitation)
  wageLossPercent: number; // 0.0 - 1.0 (Future income loss per stunted child)
  realWageGrowth: number; // yearly real wage growth applied to future earnings
  includeInTotal: boolean; // Off by default: trials found no effect of household WASH on growth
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
  percentWithPoorSanitation: number; // 0.0 - 1.0 (population without at least basic sanitation)
  emissionFactor: number; // kg CO2e per person per year
  emissionFactorSource: 'IPCC' | 'SCARE' | 'Custom'; // Source of the factor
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

/** Relative uncertainty for one input: the low and high values as multiples of the current value. */
export interface UncertaintyRange {
  low: number;
  high: number;
  basis: string; // where the range comes from
}

export type UncertaintyKey =
  | 'attributionToSanitation'
  | 'basicShareOfSanitationBurden'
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
  | 'attributionStunting'
  | 'tourismLossPercentage'
  | 'emissionFactor'
  | 'socialCostOfCarbon';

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
  safeManagementCostUrban: number; // USD per person, on top of the latrine (half sewerage with treatment, half septic tank with FSM)
  safeManagementCostRural: number; // USD per person, on top of the latrine (half sewerage, half pit latrine with FSM)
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
  ranges: UncertaintyRanges;
}

export interface CostBreakdown {
  healthCare: number;
  productivity: number;
  mortality: number;
  nutrition: number;
  accessTime: number;
  choleraAndFunerals: number;
  tourism: number;
  carbon: number;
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
  percentGDP: number;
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
  bcr: number; // benefit-cost ratio at the benchmark (headline total ÷ yearly cost)
  bcrWider: number; // same with deaths at VSL and stunting included
  annualCostUSD: number;
  annualBenefitUSD: number;
}
