import { ModelInputs } from '../types';

/**
 * Impacts that are not given a money value, described with counts instead (app panel and PDF).
 * Women and girls are taken as half of the people without basic sanitation (no sex split in the data).
 */
export interface BeyondMoney {
  withoutBasic: number; // people without at least basic sanitation
  womenAndGirls: number; // about half of them
  schoolAgeChildren: number; // aged 5-14 without basic sanitation
  openDefecation: number;
  sharing: number; // using a toilet shared with other households
  withoutSafelyManaged: number;
  basicCoverage: number; // 0-1, national
}

export const beyondMoney = (inputs: ModelInputs): BeyondMoney => {
  const { health, access, investment } = inputs;
  const u = access.urbanShare;
  const pop = health.population;
  const weighted = (urban: number, rural: number) => u * urban + (1 - u) * rural;
  const withoutBasicShare = weighted(investment.withoutBasicUrban, investment.withoutBasicRural);
  const withoutBasic = pop * withoutBasicShare;
  return {
    withoutBasic,
    womenAndGirls: withoutBasic * 0.5,
    schoolAgeChildren: withoutBasic * health.children5to14Share,
    openDefecation: pop * weighted(access.openDefecationUrban, access.openDefecationRural),
    sharing: pop * weighted(access.sharedUrban, access.sharedRural),
    withoutSafelyManaged: pop * weighted(investment.withoutSafelyManagedUrban, investment.withoutSafelyManagedRural),
    basicCoverage: 1 - withoutBasicShare,
  };
};

/**
 * Why each impact is not in the default total. Since v3.1.0 most can be added as optional "wider benefit" lines
 * (utils/wider.ts) with an evidence tier; these notes say why they stay out by default. Kept short: app and PDF.
 */
export const UNPRICED_IMPACTS: { title: string; text: string; short: string }[] = [
  {
    title: 'Dignity, privacy, safety and menstrual health',
    short: 'money values rest on transferred or assumed numbers',
    text: 'Women and girls without a private toilet face fear, shame and violence, and manage menstruation without privacy. Money values for these rest on numbers transferred from other countries or assumed, so they are optional lines, labelled by how strong the evidence is, not part of the default total.',
  },
  {
    title: "Girls' schooling and children's learning",
    short: 'one study each for home toilets',
    text: 'One trial found better cognition in children with sanitation (Bangladesh), and one study found more schooling for girls after household toilets (China). Separate girls\' latrines at school raised enrolment in India (Adukia 2017). Optional lines value these.',
  },
  {
    title: 'Environment',
    short: 'disease is counted, but pits can pollute groundwater and add methane',
    text: 'Untreated excreta pollute wells, rivers and groundwater. The main harm here, disease, is already counted. Pit latrines move excreta underground, where they can reach shallow wells, and emit more methane than open defecation, so the environment does not simply gain from basic sanitation. Water treatment savings are an optional line at the safely managed benchmark.',
  },
  {
    title: 'Worms, anaemia, antibiotic resistance',
    short: 'small next to diarrhoea',
    text: 'Worm infections (WHO country estimates), child anaemia and antibiotic resistance are optional lines. Together they are small next to diarrhoea.',
  },
];
