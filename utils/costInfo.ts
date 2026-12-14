import registry from '../data/evidenceRegistry.json';
import { CostBreakdown, WiderKey } from '../types';
import { TIER_LABELS, WIDER_BY_KEY } from './wider';

export const REPO = 'https://github.com/washways/sanitation-model/blob/main/';
const studyById = new Map(registry.studies.map((s) => [s.id, s]));

export interface SourceLink { id: string; short: string; link: string }

/** Registry ids → links to the documents. Unknown ids are dropped. */
export const sourceLinks = (ids: string[]): SourceLink[] =>
  ids.flatMap((id) => {
    const s = studyById.get(id);
    return s ? [{ id, short: s.short, link: s.link }] : [];
  });

/** Extra documents that are not studies in the registry (official data and cost sources). */
const DOCS = {
  whoChoice: { short: 'WHO-CHOICE unit costs', link: 'https://www.who.int/publications/m/item/who-choice-estimates-of-cost-for-inpatient-and-outpatient-health-service-delivery' },
  whoCholera: { short: 'WHO cholera reports (Weekly Epidemiological Record)', link: 'https://www.who.int/publications/journals/weekly-epidemiological-record' },
  wbTourism: { short: 'World Bank tourism receipts (ST.INT.RCPT.CD)', link: 'https://data.worldbank.org/indicator/ST.INT.RCPT.CD' },
  jmp: { short: 'WHO/UNICEF JMP sanitation estimates', link: 'https://washdata.org/data/household' },
  assumptions: { short: 'ASSUMPTIONS.md (every default and its source)', link: `${REPO}ASSUMPTIONS.md` },
  wider: { short: 'WIDER_BENEFITS.md (full method)', link: `${REPO}WIDER_BENEFITS.md` },
};

export interface CostInfo {
  title: string;
  tier?: string; // wider benefits only
  method: string; // how the number is calculated
  why?: string; // reasoning (wider benefits)
  sources: SourceLink[]; // studies
  docs: { short: string; link: string }[]; // data and method documents
  evidenceAnchor: string; // element id in the Evidence tab
}

type CoreKey = Exclude<keyof CostBreakdown, 'wider'>;

const CORE: Record<CoreKey, Omit<CostInfo, 'sources'> & { sourceIds: string[] }> = {
  healthCare: {
    title: 'Health care',
    method: 'Diarrhoea cases (WHO 2026 burden, scaled to the population) × share of the burden removed at the benchmark × share treated × cost per outpatient and inpatient visit (WHO-CHOICE, inflated to the analysis year).',
    sourceIds: ['who2026', 'wolf2022'],
    docs: [DOCS.whoChoice, DOCS.assumptions],
    evidenceAnchor: 'study-who2026',
  },
  productivity: {
    title: 'Days lost to illness',
    method: 'Diarrhoea episodes avoided × days lost per episode (by the sick person, or a carer for a sick child) × daily wage (from GDP per person) × 50% value of adult time.',
    sourceIds: ['who2026', 'wolf2022'],
    docs: [DOCS.assumptions],
    evidenceAnchor: 'study-wolf2022',
  },
  mortality: {
    title: 'Diarrhoea deaths',
    method: 'All diarrhoea deaths (WHO 2026) × share removed at the benchmark × value per death: future earnings lost at the age of death (headline), the value of a statistical life, or healthy years lost × GDP per person.',
    sourceIds: ['who2026', 'wolf2022', 'cochrane2023'],
    docs: [DOCS.assumptions],
    evidenceAnchor: 'study-who2026',
  },
  childDeaths: {
    title: 'Child deaths from other causes',
    method: 'Under-5 deaths from all causes above the diarrhoea deaths already counted × reduction at full community coverage (reference −10%) × coverage achieved × value per death.',
    sourceIds: ['sharmawaddington2023', 'masset2025', 'chakrabarti2024'],
    docs: [DOCS.assumptions],
    evidenceAnchor: 'effects',
  },
  nutrition: {
    title: 'Child growth',
    method: 'Children born each year × height-for-age gain from community coverage (reference +0.10 SD at full coverage) ÷ 1.5 SD → stunting avoided × 10% lower lifetime earnings per stunted child.',
    sourceIds: ['pickering2015', 'cameron2022', 'mei2007', 'galasso2019', 'humphrey2019', 'luby2018'],
    docs: [DOCS.assumptions],
    evidenceAnchor: 'effects',
  },
  accessTime: {
    title: 'Time lost',
    method: 'People aged 5+ defecating in the open (10 minutes a day) or using a shared toilet (2 minutes a day) × value of time: adults 50% and children 5–14 25% of a GDP-based wage, under-5s zero. Where most people share a toilet (Bangladesh, Zimbabwe, Malawi towns) this can be the largest line even though each person loses little.',
    sourceIds: ['waddington2025'],
    docs: [DOCS.jmp, DOCS.assumptions],
    evidenceAnchor: 'causal',
  },
  choleraAndFunerals: {
    title: 'Cholera and funerals',
    method: 'Cholera cases (WHO reports, scaled to the population) × share removed × treatment cost, plus a funeral cost for every diarrhoea and child death avoided.',
    sourceIds: [],
    docs: [DOCS.whoCholera, DOCS.assumptions],
    evidenceAnchor: 'causal',
  },
  tourism: {
    title: 'Tourism',
    method: 'An assumed share of international tourism receipts lost to poor sanitation. No published estimate; shown separately unless switched on.',
    sourceIds: [],
    docs: [DOCS.wbTourism, DOCS.assumptions],
    evidenceAnchor: 'unvalued',
  },
  carbon: {
    title: 'Carbon',
    method: 'Basic benchmark: a cost. People moving off open defecation × extra methane from pit latrines (77 kg CO2e a person a year) × social cost of carbon (US$100/t). Safely managed benchmark: people defecating in the open add (59 − 2.7) kg each, while people with a pit or tank but no safely managed service save (80 − 59) kg each, because sealed containment emptied regularly emits less than today\'s pits. The net can be a benefit where most people already have a toilet. A poorly run service (114 kg) makes it a cost everywhere.',
    sourceIds: ['camargovalero2026', 'cheng2022', 'johnson2022'],
    docs: [DOCS.wider],
    evidenceAnchor: 'wider',
  },
};

/** Method, reasoning and links for one cost category or wider benefit. */
export const costInfo = (key: CoreKey | WiderKey): CostInfo => {
  if (key in CORE) {
    const { sourceIds, ...rest } = CORE[key as CoreKey];
    return { ...rest, sources: sourceLinks(sourceIds) };
  }
  const m = WIDER_BY_KEY[key as WiderKey];
  return {
    title: m.label,
    tier: TIER_LABELS[m.tier],
    method: m.method,
    why: m.rationale,
    sources: sourceLinks(m.sources),
    docs: [DOCS.wider],
    evidenceAnchor: `wider-${m.key}`,
  };
};
