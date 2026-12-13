import { EvidenceTier, ModelInputs, WiderInputs, WiderKey, WiderResult } from '../types';

/**
 * Wider and intangible benefits (v3.1.0). Every item is valued for every country, shown separately, and can be added
 * to the total. Three tiers, so a reader can see how much weight each number can bear:
 * - evidence: the effect and the money value both come from published sources;
 * - illustrative: one of them is transferred from another setting or outcome;
 * - hypothetical: assumption-driven. These show what the benefit could be worth if the assumptions hold, and the
 *   research question that would replace each assumption.
 * Methods, sources and the reasoning for each parameter: WIDER_BENEFITS.md.
 */

export interface WiderMeta {
  key: WiderKey;
  includeKey: keyof WiderInputs;
  label: string;
  tier: EvidenceTier;
  group: 'Health' | 'Quality of life' | 'Learning and earnings' | 'Community and environment';
  method: string; // plain-language formula
  rationale: string; // why this method and these numbers
  overlap: string; // how double counting is avoided
  research: string; // what would replace the assumptions
  drivers: string; // what makes the value differ between countries, and where each driver comes from
  sources: string[]; // evidence registry ids
}

export const TIER_LABELS: Record<EvidenceTier, string> = {
  evidence: 'Evidence-based',
  illustrative: 'Illustrative',
  hypothetical: 'Hypothetical',
};

export const TIER_DESCRIPTIONS: Record<EvidenceTier, string> = {
  evidence: 'Effect and money value both from published sources.',
  illustrative: 'Effect or value transferred from another setting or outcome.',
  hypothetical: 'Assumption-driven: what it could be worth, and what research would settle it.',
};

export const WIDER_ITEMS: WiderMeta[] = [
  {
    key: 'helminths',
    includeKey: 'includeHelminths',
    label: 'Intestinal worms',
    tier: 'evidence',
    group: 'Health',
    method: 'WHO healthy years lost to soil-transmitted helminths × share falling on people without basic sanitation × reduction with sanitation (14%) × share of the gain achieved × value of a healthy year.',
    rationale: 'WHO 2026 publishes country helminth DALYs and counts all of them as caused by unsafe water, sanitation and hygiene. The reduction is the Cochrane estimate for WASH interventions in trials (OR 0.86, 0.74–1.01), used as an upper bound for sanitation alone; the high end is the observational sanitation estimate (OR 0.66, Strunz et al. 2014). The burden is spread between people with and without sanitation using that relative risk.',
    overlap: 'WHO helminth DALYs include worm-related anaemia: do not count the anaemia line for the same children (switching both on is flagged). Helminth deaths are few and excluded from the child-death line. Deworming costs are not counted as savings.',
    research: 'Sanitation-only trials measuring reinfection after deworming in LDC settings.',
    drivers: 'Country: WHO worm DALYs (WHO 2026), people without basic sanitation (JMP via World Bank), GDP per person (World Bank). Global: the 14% reduction.',
    sources: ['who2026', 'garn2022', 'strunz2014', 'pickering2019sth', 'ercumen2019'],
  },
  {
    key: 'anaemia',
    includeKey: 'includeAnaemia',
    label: 'Child anaemia',
    tier: 'hypothetical',
    group: 'Health',
    method: 'Anaemic children aged 6–59 months × average disability weight (0.035) × reduction at full community coverage (10%) × community effect achieved × value of a healthy year.',
    rationale: 'Children in fully covered communities have lower odds of anaemia (aOR 0.73, Larsen et al. 2017, 301 surveys), but the evidence is observational and SHINE found no effect of household WASH. The 10% reduction is a midpoint between the trial null and the observational estimate (27%). The disability weight mixes GBD weights for mild, moderate and severe anaemia (0.004 / 0.052 / 0.149) in typical LDC proportions.',
    overlap: 'Overlaps with worm-related anaemia in the helminth line and with growth: use one or the other. Cognitive effects of anaemia are not valued (they overlap with the growth and cognition lines).',
    research: 'Trials of community-wide sanitation measuring haemoglobin; country anaemia YLDs by cause.',
    drivers: 'Country: child anaemia prevalence (WHO via World Bank, SH.ANM.CHLD.ZS), under-5 population, community coverage today (JMP), GDP per person. Global: disability weight, 10% reduction.',
    sources: ['larsen2017', 'humphrey2019', 'stewart2019anaemia'],
  },
  {
    key: 'cognition',
    includeKey: 'includeCognition',
    label: 'Child cognition',
    tier: 'illustrative',
    group: 'Learning and earnings',
    method: 'Children born each year in households reached × ability gain (0.12 SD) × share lasting into adulthood (50%) × earnings gain per SD (10%) × present value of lifetime earnings.',
    rationale: 'In WASH Benefits Bangladesh, children in the sanitation arm scored 0.12 SD (0.01–0.23) higher on general ability at age 7 (Tofail et al. 2025). Earnings returns to cognitive skill are about 18% per SD in rich countries (Hanushek et al. 2015); 10% is used for LDC labour markets. Half the gain is assumed to persist, because test-score gains often fade. A 0.12 SD gain is not read as a 12% earnings gain.',
    overlap: 'The trial found no growth effect, so this gain did not run through height and is not part of the stunting earnings penalty. Schooling effects are not added on top.',
    research: 'Longer follow-up of WASH Benefits and SHINE children into adolescence; replication in another setting.',
    drivers: 'Country: births a year (World Bank birth rate), people without basic sanitation (JMP), lifetime earnings from GDP per person and the discount rate. Global: ability gain, persistence, return per SD.',
    sources: ['tofail2025', 'hanushek2015'],
  },
  {
    key: 'antibiotics',
    includeKey: 'includeAntibiotics',
    label: 'Antibiotic resistance',
    tier: 'illustrative',
    group: 'Health',
    method: 'Diarrhoea episodes avoided × share treated with antibiotics (30%) × doses per course (7) × resistance cost per dose (US$0.40).',
    rationale: 'Every antibiotic course adds to resistance. Shrestha et al. 2018 estimate the resistance cost at US$0.1–0.7 per standard unit (Thailand), the only per-dose estimate available; antibiotic treatment of child diarrhoea is common in LDCs (Lewnard et al. 2020). Not transferred by income because resistance is a shared, partly global cost (like carbon).',
    overlap: 'Drug costs are already in health care; this is only the resistance externality.',
    research: 'Country data on antibiotic use for diarrhoea; resistance costs per dose for low-income settings.',
    drivers: 'Country: diarrhoea episodes avoided (WHO burden, population). Global: share given antibiotics (no API carries the DHS figure; enter it), cost per dose (a shared global cost, not scaled by income).',
    sources: ['shrestha2018', 'lewnard2020'],
  },
  {
    key: 'privacyWtp',
    includeKey: 'includePrivacyWtp',
    label: 'Privacy and dignity (what households pay)',
    tier: 'evidence',
    group: 'Quality of life',
    method: 'People gaining a toilet × 0.04% of GDP per person a year.',
    rationale: 'A floor from real purchases. In a randomised pricing trial in Cambodia households paid on average about US$40 for a latrine (US$30 without credit, US$52 with; BenYishay et al. 2017). Privacy, safety and dignity make up about half of the reasons latrine owners give (Nancy et al. 2024, Tamil Nadu; convenience and disease are excluded because time and health are counted elsewhere), so 45% of what households pay is used (range 30–70%; Jenkins & Curtis 2005 found motives had little to do with health). Over a 10-year life at 3%, for 5 people, that is about US$0.42 per person a year, 0.04% of Cambodia\'s GDP per person; this share is applied to each country\'s GDP per person (income elasticity 1).',
    overlap: 'Only the non-health, non-convenience share of what households pay is used (health and time are counted elsewhere). Replaced by the quality-of-life method when both are on.',
    research: 'Choice experiments with a price attribute that value privacy and safety directly, in LDCs.',
    drivers: 'Country: people without basic sanitation (JMP), GDP per person (World Bank; value moves one-for-one with income). Global: 0.04% of GDP per person, from the Cambodia trial.',
    sources: ['benyishay2017', 'nancy2024', 'jenkins2005', 'guiteras2015'],
  },
  {
    key: 'dignityQoL',
    includeKey: 'includeDignityQoL',
    label: 'Dignity and wellbeing (quality-of-life index)',
    tier: 'hypothetical',
    group: 'Quality of life',
    method: 'Gain on the sanitation quality-of-life index (SanQoL-5) by starting point × 0.81 (non-health part) × disability-weight equivalent of complete sanitation deprivation (0.03) × value of a healthy year.',
    rationale: 'SanQoL-5 scores privacy, shame, safety, disgust and disease worry, with weights from a choice experiment (Katana et al. 2025, Mozambique; validated in six countries, Akter et al. 2025). Mean scores: open defecation 0.30, unimproved latrine 0.45, shared toilet 0.60, at least basic 0.70. The index has never been converted to money. Here complete sanitation deprivation (an index of 0) is assumed to weigh like mild anxiety (GBD disability weight 0.030; range 0.01–0.06). This covers the daily stress, fear and shame of poor sanitation, including its mental-health side.',
    overlap: 'The disease item (19% of the index) is removed because health is counted elsewhere. Replaces the what-households-pay method when both are on. Safety and menstrual lines value specific harms not captured by the daily index; their overlap is partial and stated.',
    research: 'A choice experiment with a price attribute alongside SanQoL, or a study linking SanQoL to life satisfaction, would convert the index to money.',
    drivers: 'Country: how many people defecate in the open, use unimproved latrines or share (JMP service ladder; each starting point gains a different amount), GDP per person. Global: index scores by service level, weight of full deprivation.',
    sources: ['katana2025', 'akter2025', 'sclar2018', 'caruso2018'],
  },
  {
    key: 'menstrual',
    includeKey: 'includeMenstrual',
    label: 'Menstrual health',
    tier: 'hypothetical',
    group: 'Quality of life',
    method: 'Women aged 15–49 without a basic toilet × menstruation days a year (60) ÷ 365 × extra disability-weight equivalent on those days (0.02) × value of a healthy year.',
    rationale: 'Women describe managing menstruation without a private place as the most stressful sanitation task (Sahoo et al. 2015; Hulland et al. 2015). No study measures how much a household toilet changes it, so the extra burden on those days is assumed to be two-thirds of the mild-anxiety weight (0.02, range 0.005–0.05), on top of the daily loss.',
    overlap: 'Additive to the daily quality-of-life line only for menstruation days; partly overlapping if both are on (stated).',
    research: 'Measure menstrual-practice wellbeing (e.g. MPNS-36) before and after household toilets.',
    drivers: 'Country: women aged 15–49 (World Bank female share and female age structure, SP.POP.TOTL.FE.ZS, SP.POP.1564.FE.ZS), people without basic sanitation (JMP), GDP per person. Global: days a year, extra weight.',
    sources: ['sahoo2015', 'hennegan2019'],
  },
  {
    key: 'safety',
    includeKey: 'includeSafety',
    label: 'Safety of women and girls',
    tier: 'illustrative',
    group: 'Quality of life',
    method: 'Women aged 15–49 who defecate in the open × yearly rate of non-partner sexual violence (0.5% in a typical LDC, scaled by the country\'s level of violence against women) × share attributable to open defecation (1 − 1/2.25) × cost per case (US cost transferred by income, elasticity 1.5).',
    rationale: 'Women in India practising open defecation had twice the odds of non-partner sexual violence (OR 2.25, 1.13–4.50; Jadhav et al. 2016, with a null placebo for partner violence), and India\'s toilet campaign cut reported sexual assaults by about 7% per 10 points of coverage (Hossain et al. 2022). Lifetime non-partner sexual violence in LDCs is about 5% (WHO); surveys under-report, so 0.5% a year is used for a typical LDC and scaled by each country\'s survey level of violence against women (range 0.15–1.5%). The US cost per case (US$240,894 in 2008, including pain and suffering; McCollister et al. 2010) is 5 × US GDP per person and is transferred like the value of a statistical life.',
    overlap: 'The per-case cost includes trauma, so mental-health harms of violence are not added. Only open defecation counts (no difference was found between latrines and toilets).',
    research: 'Violence and safety outcomes in sanitation trials; LDC costs per case of sexual violence.',
    drivers: 'Country: women aged 15–49 (World Bank), open defecation (JMP), the level of violence against women (World Bank SG.VAW.1549.ZS, past-year partner violence, used as a proxy: the yearly rate is 0.5% × country level ÷ LDC median 24.3%, within 0.25–2.5×), GDP per person (cost per case transferred with elasticity 1.5). Global: odds ratio, US cost per case.',
    sources: ['jadhav2016', 'hossain2022', 'mccollister2010', 'sardinha2024'],
  },
  {
    key: 'schooling',
    includeKey: 'includeSchooling',
    label: "Girls' schooling",
    tier: 'hypothetical',
    group: 'Learning and earnings',
    method: 'Girls born each year in households without a basic toilet × extra years of school (0.1 in a typical LDC, scaled by the share of girls who do not finish lower secondary school) × earnings gain per year of school (9.3%) × present value of lifetime earnings.',
    rationale: 'Household toilet subsidies in rural China raised girls\' schooling by 0.61 years and boys\' by 0.34 (Wang & Zou 2023); the girls-minus-boys gap (0.27 years) is taken as the privacy channel, beyond health. 0.1 years is used as a cautious central value (range 0–0.27). The return per year is the low-income-country average (Psacharopoulos & Patrinos 2018). The evidence on school toilets (Adukia 2017) is not used.',
    overlap: 'The health route to schooling is already in the growth (stunting) line, so only the extra effect for girls is counted. Not added to cognition for the same reason.',
    research: 'School attendance and completion of girls in sanitation trials in LDCs.',
    drivers: 'Country: births a year, people without basic sanitation (JMP), lifetime earnings (GDP per person), and room for gains: girls\' lower secondary completion (World Bank SE.SEC.CMPT.LO.FE.ZS). Extra years = 0.1 × (share of girls not completing) ÷ (LDC median, 52.9%), within 0.2–1.8×, so countries where most girls already finish get less.',
    sources: ['wang2023', 'psacharopoulos2018', 'adukia2017'],
  },
  {
    key: 'communityProtection',
    includeKey: 'includeCommunityProtection',
    label: 'Community-wide protection from diarrhoea',
    tier: 'hypothetical',
    group: 'Community and environment',
    method: 'Sanitation-related diarrhoea cases × further reduction at full community coverage (10%) × community effect achieved × cost per case (treatment and days lost).',
    rationale: 'The diarrhoea effect used (WHO, Wolf et al. 2022) comes mostly from comparing households, so it misses the protection a household gets when its neighbours also stop open defecation. Community-wide studies show larger effects on growth and child deaths (already modelled), and neighbours of subsidised households also adopted latrines (Guiteras et al. 2015). The size of the extra protection from diarrhoea is assumed (10%, range 0–30%).',
    overlap: 'Cases only: deaths from diarrhoea are already inside the all-cause child-death line, which runs through community coverage.',
    research: 'Diarrhoea outcomes by community coverage in cluster trials, including households without a toilet.',
    drivers: 'Country: diarrhoea cases (WHO burden), community coverage today (JMP), treatment costs (WHO-CHOICE) and wages (GDP per person). Global: 10% extra.',
    sources: ['cameron2022', 'sharmawaddington2023', 'guiteras2015'],
  },
  {
    key: 'waterTreatment',
    includeKey: 'includeWaterTreatment',
    label: 'Household water treatment avoided',
    tier: 'hypothetical',
    group: 'Community and environment',
    method: 'Safely managed benchmark only: people without safely managed sanitation × water costs attributed to poor sanitation (0.5% of GDP per person) × share avoided (50%).',
    rationale: 'The World Bank Economics of Sanitation Initiative in Southeast Asia counted household spending on treating, boiling, buying and hauling water as a cost of poor sanitation: US$3.4–10.8 per person a year in 2005, about 0.3–2% of GDP per person (median about 0.5%), after attributing a share (33–65%) by the domestic share of water pollution (Hutton et al. 2008). Half of it is assumed avoidable (the study\'s own low case). Pit latrines move excreta below ground and can contaminate shallow wells (Graham & Polizzotto 2013), so no water benefit is counted at the basic benchmark. The Africa studies dropped this cost for lack of data.',
    overlap: 'Health benefits of cleaner water are in the diarrhoea line and are not counted here. Water collection time is not part of the access time line.',
    research: 'Household water-treatment spending and source contamination before and after safely managed sanitation; data for Africa.',
    drivers: 'Country: people without safely managed sanitation (JMP), GDP per person. Global: 0.5% of GDP per person, 50% avoided (Southeast Asian data).',
    sources: ['hutton2008esi', 'graham2013'],
  },
  {
    key: 'amenity',
    includeKey: 'includeAmenity',
    label: 'Cleaner neighbourhood (smell, flies, visible faeces)',
    tier: 'hypothetical',
    group: 'Community and environment',
    method: 'Everyone in the community, with or without a toilet × value of a neighbourhood free of open defecation and unimproved pits (0.2% of GDP per person a year, range 0–0.5%) × community effect achieved.',
    rationale: 'Open defecation and open pits impose smell, flies and the sight of faeces on everyone nearby, including households that already have a toilet: a public bad that no household-level estimate captures. The only LDC price signal is a rent premium of about 2% of household spending for a sewer connection in Thimphu, Bhutan (Dendup & Tshering 2018), which mostly reflects the household\'s own convenience. A tenth of it (0.2% of GDP per person) is assumed to be the neighbourhood part. It runs through community coverage, like the other community effects.',
    overlap: 'Disgust about one\'s own facility is in the quality-of-life index, not here; this line is only the neighbourhood. Health effects of a cleaner environment are in the child-death and growth lines.',
    research: 'Hedonic or choice-experiment studies separating the neighbourhood value of open-defecation-free status from a household\'s own toilet.',
    drivers: 'Country: population, community coverage today (JMP), GDP per person. Global: 0.2% of GDP per person.',
    sources: ['dendup2018', 'sclar2018'],
  },
];

export const WIDER_BY_KEY = Object.fromEntries(WIDER_ITEMS.map((m) => [m.key, m])) as Record<WiderKey, WiderMeta>;

/** Short names for chart bars and the PDF. */
export const WIDER_SHORT: Record<WiderKey, string> = {
  helminths: 'Worms', anaemia: 'Anaemia', cognition: 'Cognition', antibiotics: 'Antibiotic resistance',
  privacyWtp: 'Privacy (WTP)', dignityQoL: 'Dignity & wellbeing', menstrual: 'Menstrual health', safety: 'Safety',
  schooling: "Girls' schooling", communityProtection: 'Community protection', waterTreatment: 'Water treatment', amenity: 'Cleaner neighbourhood',
};

/** What the calculations already know, passed in to keep one source for each quantity. */
export interface WiderContext {
  household: number; // 0-1 share of the health gain achieved (reach × improved × performance)
  timeShare: number; // 0-1 share of people reached with any toilet, × performance (privacy needs any toilet)
  community: number; // 0-1 share of the full community effect achieved
  sanitationCases: number; // all diarrhoea cases × share avoidable at the benchmark (before the household effect)
  attributableCases: number; // cases the programme avoids (household route)
  costPerCase: number; // treatment and days lost per case, USD
  annualCohort: number; // births a year
  lifetimeEarnings: number; // present value at birth of a full working life's earnings, USD
  dalyValue: number; // USD per healthy year
}

const BURDEN_RR_WITH_SANITATION = 0.66; // Strunz et al. 2014: odds of helminth infection with sanitation
const SANQOL_NON_HEALTH = 0.81; // Katana et al. 2025: all items but disease worry
// SanQoL-5 means by service level (Katana et al. 2025): gain to at least basic (0.70).
const SANQOL_GAIN = { openDefecation: 0.4, unimproved: 0.25, shared: 0.1 };

export const computeWider = (inputs: ModelInputs, ctx: WiderContext): WiderResult[] => {
  const { health, access, investment, macro } = inputs;
  const w = inputs.wider;
  const u = access.urbanShare;
  const pop = health.population;
  const weighted = (urban: number, rural: number) => u * urban + (1 - u) * rural;
  const withoutBasic = weighted(investment.withoutBasicUrban, investment.withoutBasicRural);
  const od = Math.min(withoutBasic, weighted(access.openDefecationUrban, access.openDefecationRural));
  const shared = Math.max(0, Math.min(withoutBasic - od, weighted(access.sharedUrban, access.sharedRural)));
  const unimproved = Math.max(0, withoutBasic - od - shared);
  const women = pop * w.womenReproductiveShare;

  const helminthBurdenShare = withoutBasic > 0
    ? withoutBasic / (withoutBasic + (1 - withoutBasic) * BURDEN_RR_WITH_SANITATION)
    : 0;
  const children6to59 = pop * health.under5Share * 0.9;
  const usGdp = Math.max(1, macro.usGdpPerCapita);
  const violenceCostPerCase = w.violenceCostMultipleUS * usGdp * Math.pow(macro.gdpPerCapita / usGdp, 1.5);

  const values: Record<WiderKey, number> = {
    helminths: w.sthDalys * helminthBurdenShare * w.sthReduction * ctx.household * ctx.dalyValue,
    anaemia: children6to59 * w.anaemiaPrevalence * w.anaemiaDisabilityWeight * w.anaemiaReduction * ctx.community * ctx.dalyValue,
    cognition: ctx.annualCohort * withoutBasic * ctx.household *
      w.cognitionGainSD * w.cognitionPersistence * w.earningsPerSD * ctx.lifetimeEarnings,
    antibiotics: ctx.attributableCases * w.antibioticShare * w.antibioticUnitsPerCourse * w.amrCostPerUnit,
    privacyWtp: pop * withoutBasic * ctx.timeShare * w.privacyWtpShareOfGdp * macro.gdpPerCapita,
    dignityQoL: pop * (od * SANQOL_GAIN.openDefecation + unimproved * SANQOL_GAIN.unimproved + shared * SANQOL_GAIN.shared) *
      SANQOL_NON_HEALTH * ctx.timeShare * w.sanqolWeight * ctx.dalyValue,
    menstrual: women * withoutBasic * ctx.timeShare * (w.menstrualDaysPerYear / 365) * w.menstrualWeight * ctx.dalyValue,
    safety: women * od * ctx.timeShare * w.violenceRate * Math.max(0, 1 - 1 / Math.max(w.violenceOddsRatio, 1e-6)) * violenceCostPerCase,
    schooling: ctx.annualCohort * 0.5 * withoutBasic * ctx.timeShare *
      w.girlsExtraSchoolYears * w.returnPerSchoolYear * ctx.lifetimeEarnings,
    communityProtection: ctx.sanitationCases * w.communityDiarrhoeaExtra * ctx.community * ctx.costPerCase,
    waterTreatment: macro.benchmark === 'safelyManaged'
      ? pop * weighted(investment.withoutSafelyManagedUrban, investment.withoutSafelyManagedRural) * ctx.timeShare *
        w.waterTreatmentShareOfGdp * w.waterTreatmentAvoidable * macro.gdpPerCapita
      : 0,
    // everyone shares the neighbourhood; the community effect already reflects coverage today
    amenity: pop * w.amenityShareOfGdp * macro.gdpPerCapita * ctx.community,
  };

  return WIDER_ITEMS.map((m) => {
    const on = !!w[m.includeKey];
    const replacedBy: WiderKey | undefined = m.key === 'privacyWtp' && on && w.includeDignityQoL ? 'dignityQoL' : undefined;
    return { key: m.key, valueUSD: values[m.key], included: on && !replacedBy, replacedBy };
  });
};

/** Overlaps worth flagging when both items are switched on. */
export const widerWarnings = (w: WiderInputs): string[] => {
  const out: string[] = [];
  if (w.includeHelminths && w.includeAnaemia) out.push('Worms and anaemia overlap: WHO worm DALYs already include worm-related anaemia.');
  if (w.includeDignityQoL && (w.includeMenstrual || w.includeSafety)) out.push('The quality-of-life index partly covers fear and shame also valued in the menstrual and safety lines.');
  if (w.includeCognition && w.includeSchooling) out.push('Cognition and schooling both feed earnings: some of the same gain may be counted twice.');
  if (w.includeAmenity && w.includeDignityQoL) out.push('The quality-of-life index includes disgust, which partly overlaps with the cleaner-neighbourhood line.');
  return out;
};
