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

/** Why each impact is not priced. Kept short: shown in the app and the PDF. */
export const UNPRICED_IMPACTS: { title: string; text: string; short: string }[] = [
  {
    title: 'Dignity, privacy and safety',
    short: 'harassment and violence faced by women and girls without a private toilet have no credible money value',
    text: 'Women and girls without a private toilet face harassment and violence when they go out to defecate or use a shared toilet, especially at night. These harms are real but have no credible money value, so they are not in the total.',
  },
  {
    title: "Girls' schooling",
    short: 'the evidence is for toilets at school (Adukia 2017), not at home',
    text: 'The best evidence is about toilets at school: separate girls\' latrines raised enrolment of adolescent girls in India (Adukia 2017). There is no clear evidence that household toilets change school attendance, so it is not priced.',
  },
  {
    title: 'Community-wide protection',
    short: 'benefits look largest once most of a community has a toilet, which household-level estimates miss',
    text: 'Health benefits appear largest once most households in a community have a toilet, because everyone is then less exposed. The estimates used here are for one household at a time, so they probably understate the benefit of reaching everyone.',
  },
  {
    title: 'Environment',
    short: 'its main harm here, disease, is already counted; other losses lack country data',
    text: 'Untreated excreta pollute wells, rivers and groundwater. The main harm in these countries is disease, already counted; treatment costs and fisheries losses have too little country data to price.',
  },
  {
    title: 'Worms and child undernutrition',
    short: 'WHO attributes them to water, sanitation and hygiene together; about 4% of that burden',
    text: 'WHO attributes these to water, sanitation and hygiene together, not to sanitation alone. They are about 4% of the WASH disease burden worldwide, so leaving them out changes little.',
  },
];
