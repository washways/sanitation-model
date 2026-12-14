# Evidence and parameter registry

Registry version 3.6.0, studies checked 2026-12-14. Generated from `data/evidenceRegistry.json` by `node scripts/build-evidence-md.mjs`; edit the JSON, not this file.

Each study was checked against its primary text or abstract (Europe PMC, PMC, Crossref, WHO). 'Not verified' means the figure could not be read in the source. Edit this file, then run `node scripts/build-evidence-md.mjs` to regenerate EVIDENCE.md.

## Effect sizes by scenario

Modelling scenarios, not pooled causal estimates. Community effects apply from zero to full community coverage, scaled by the dose-response curve.

| Parameter | Conservative | Reference | Higher impact | Coverage threshold | Notes | Sources |
|---|---|---|---|---|---|---|
| Diarrhoea reduction, basic sanitation | 5% | 14% | 24% | 14% | multiplier on WHO burden = reduction ÷ 21%; PSA range 5–24% | Bauza et al. 2023 (Cochrane); Wolf et al. 2022; WHO 2026 burden estimates |
| Diarrhoea deaths | none | 14% | 24% | 14% | follows illness; none in the conservative scenario | Bauza et al. 2023 (Cochrane); WHO 2026 burden estimates |
| All-cause child deaths, zero to full community coverage | 0% | −10% | −21% | −10% | modelling scenarios; PSA range OR 1.12 (harm) to 0.66 | Sharma Waddington et al. 2023; Masset & Sharma Waddington 2025; Bauza et al. 2023 (Cochrane); Chakrabarti et al. 2024 (India SBM) |
| Child height-for-age, zero to full community coverage | 0 | +0.10 SD | +0.18 SD | +0.30 SD | PSA range −0.06 (harm) to +0.43 SD | Pickering et al. 2015 (Mali CLTS); Cameron et al. 2022 (four CLTS trials); SHINE Zimbabwe (Humphrey et al. 2019); WASH Benefits Bangladesh (Luby et al. 2018) |
| Coverage dose-response | S-curve | S-curve | S-curve | S-curve | user choice: threshold (50–75%), S-curve, linear, concave; all compared | Cameron et al. 2022 (four CLTS trials) |
| Coverage across communities | moderate | moderate | moderate | moderate | beta distribution around national coverage (none / moderate / wide) |  |
| Correlation between effect sizes (PSA) | 0.5 | 0.5 | 0.5 | 0.5 | Gaussian copula: overlapping studies and shared mechanisms |  |
| Height-for-age SD | 1.5 | 1.5 | 1.5 | 1.5 | range 1.3–1.75 | Mei & Grummer-Strawn 2007 |
| Earnings penalty of stunting | 10% | 10% | 10% | 10% | range 5–20% | Galasso & Wagstaff 2019 |
| Emptying and treatment running cost | 7.58 | 7.58 | 7.58 | 7.58 | US$/person/year (onsite) | Dodane et al. 2012 (Dakar) |
| Onsite safely managed vs sewer extra benefit | 50% | 50% | 50% | 50% | modelled assumption, range 0–100% | Wolf et al. 2022 |

## Intervention types

| Intervention | How it is modelled | Evidence |
|---|---|---|
| Ending open defecation (community-wide ODF) | Delivery 'Community-wide ODF': 90% reached, 60% of facilities improved. Ends time spent on open defecation; only improved facilities count towards health and community coverage. | Pickering 2015, Cameron 2022 (community-led sanitation) |
| Unimproved to basic | Delivery 'Household latrines' or 'Improved basic for everyone' at the basic benchmark; slab upgrades for unimproved latrines. Household diarrhoea effect plus community effects through coverage. | Wolf 2022 (basic, no sewer), Cochrane 2023, household trials |
| Basic to safely managed onsite | Safely managed benchmark with 0% sewer: emptying, transport and treatment costs; extra health benefit = a modelled share (default 50%) of a sewer's. | No direct estimate (data gap); Dodane 2012 costs |
| Sewer-connected sanitation | Safely managed benchmark with 100% sewer: full WHO burden (basic + sewer, RR 0.53); sewerage costs. | Wolf 2022 (sewer RR 0.53), WHO 2026 |
| Faecal sludge collection, treatment and disposal | Part of safely managed onsite (running cost per person per year); containment and functioning inputs. | Dodane 2012; Daudey 2018 |
| Institutional sanitation (schools, health facilities) | Not modelled: registry only. | No population-level effect sizes |
| Climate-resilient infrastructure | Option: +10% building cost, +5 points functioning. Exploratory. | WHO 2026 climate-health appraisal (benchmark) |

## Causal pathways

| Pathway | Level | Mechanism | Driven by | Valued as | Overlap handled by |
|---|---|---|---|---|---|
| Diarrhoea illness and deaths | household | Fewer faecal pathogens reach household members | People reached × improved × use × functioning | Health care, days lost, deaths (human capital, VSL or DALYs), cholera, funerals | Diarrhoea deaths are part of all-cause child deaths: only the excess is added |
| All-cause child deaths | community | Less environmental contamination: respiratory infection, undernutrition, enteric infection | Community coverage (dose-response), reaches households that already had a toilet | Deaths beyond diarrhoea (same valuation) | Counted = max(diarrhoea, all-cause) − diarrhoea |
| Child growth | community | Less environmental enteropathy and infection | Community coverage (dose-response) | Lifetime earnings of children no longer stunted, discounted | Captures part of cognition; cognition not valued separately |
| Time | household | No walking to open defecation sites or queuing at shared toilets | People reached | Time valued at 50% (adults) / 25% (children) of the wage | None |
| Environment and climate | community | Methane; contamination of water sources | Moving off open defecation onto pits (methane up); containment and treatment | Carbon shown separately: a cost at the basic benchmark (pits emit more methane than open defecation), zero at safely managed. Water treatment savings optional, safely managed only | Global damage, not national; health effects of water quality are in diarrhoea |
| Wider and intangible benefits (optional) | household and community | Worms, anaemia, cognition, antibiotic resistance, dignity, menstrual health, safety, girls' schooling, community protection, water treatment | Each through the route its evidence supports (see WIDER_BENEFITS.md) | Off by default; each can be added. Tiered: evidence-based, illustrative, hypothetical | Overlapping pairs flagged in the app; privacy WTP replaced by the quality-of-life index when both are on |

## Studies

### Used for a parameter

#### WHO 2026 burden estimates

WHO (2026). Burden of disease from unsafe drinking-water, sanitation and hygiene: levels and trends 2000–2023 (report and web annex). https://www.who.int/publications/m/item/burden-of-disease-from-unsafe-drinking-water--sanitation-and-hygiene--levels-and-trends-2000-2023

- **Evidence type:** modelled. Modelled estimate (comparative risk assessment); All countries over 90,000 people, 2023.
- **Intervention:** Sanitation at least basic, connected to a sewer, vs current exposure. **Outcome:** Diarrhoea deaths, DALYs, population attributable fraction.
- **Result:** Country PAFs with 95% uncertainty intervals
- **In the model:** Diarrhoea illness and deaths in all scenarios (× scenario multiplier). Basic benchmark scales the PAF to the share basic sanitation alone removes.
- **Caveats and overlap:** Measured against basic + sewer; basic without sewer removes only part. Built partly on the same studies as Wolf et al. 2022.

#### Wolf et al. 2022

Wolf J, Hubbard S, Brauer M, et al. Effectiveness of interventions to improve drinking water, sanitation, and handwashing with soap on risk of diarrhoeal disease in children in low-income and middle-income settings: a systematic review and meta-analysis. Lancet 2022;400:48–59. https://doi.org/10.1016/S0140-6736(22)00937-0

- **Evidence type:** meta-analysis. Systematic review and meta-analysis (randomised and non-randomised); Low- and middle-income countries, children.
- **Intervention:** Sanitation vs unimproved or limited. **Outcome:** Diarrhoea.
- **Result:** All sanitation RR 0.76 (0.61–0.94); basic without sewer 0.79 (0.61–1.03); basic with sewer 0.53 (0.30–0.93)
- **In the model:** Share of WHO's burden removed by basic sanitation alone (basic benchmark; implies a 21% reduction, the scale for the diarrhoea multipliers). Higher-impact diarrhoea reduction 24% (overall RR 0.76). Sewer vs onsite split for safely managed.
- **Caveats and overlap:** I² 96%. The basic-without-sewer interval includes no effect. No association with community coverage was found (appendix), so diarrhoea is modelled as a household effect.

#### Bauza et al. 2023 (Cochrane)

Bauza V, Ye W, Liao J, Majorin F, Clasen T. Interventions to improve sanitation for preventing diarrhoea. Cochrane Database Syst Rev 2023;1:CD013328. https://doi.org/10.1002/14651858.CD013328.pub2

- **Evidence type:** meta-analysis. Systematic review and meta-analysis; Low- and middle-income countries.
- **Intervention:** Sanitation interventions (access, behaviour change). **Outcome:** Diarrhoea; all-cause mortality.
- **Result:** Cluster RCTs: all ages RR 0.85 (0.76–0.95), under 5 0.87 (0.77–0.97), low certainty. All designs 0.74 (0.67–0.82). Access alone 0.89 (0.73–1.08). All-cause mortality 0.99 (0.89–1.09). Persistent diarrhoea RR 0.57 (0.43–0.75) and dysentery 0.74 (0.54–1.00) as given in the revision brief (not shown in the abstract).
- **In the model:** Diarrhoea reductions: conservative 5% (upper CI limit 0.95), reference 14% (central cluster-RCT estimates 0.85–0.87). The all-cause mortality null (0.99) is retained: the conservative scenario has no mortality effect. Persistent diarrhoea and dysentery are subcategories of the diarrhoea cases, not added.
- **Caveats and overlap:** Cluster RCT effects are smaller than observational ones; GRADE low. Overlaps with Wolf et al. and the individual trials below, so only one pooled estimate sets each parameter.

#### Pickering et al. 2015 (Mali CLTS)

Pickering AJ, Djebbari H, Lopez C, Coulibaly M, Alzua ML. Effect of a community-led sanitation intervention on child diarrhoea and child growth in rural Mali: a cluster-randomised controlled trial. Lancet Glob Health 2015;3:e701–11. https://doi.org/10.1016/S2214-109X(15)00144-8

- **Evidence type:** cluster RCT. Cluster RCT, 121 villages; Rural Koulikoro, Mali.
- **Intervention:** Community-led total sanitation, no subsidy. **Outcome:** Child growth, diarrhoea.
- **Result:** HAZ +0.18 (0.03–0.32); stunting 35% vs 41%, PR 0.86 (0.74–1.0); diarrhoea PR 0.93 (0.76–1.14). Private latrine access 65% vs 35%.
- **In the model:** Higher-impact growth effect +0.18 SD (applied from zero to full community coverage, so conservative relative to the trial, which moved coverage only 35%→65%).
- **Caveats and overlap:** Part of Cameron et al. (Mali arm, inferred); part of Sharma Waddington et al. 2023 reference list. Not double counted: only one growth parameter is used.

#### Cameron et al. 2022 (four CLTS trials)

Cameron L, Gertler P, Shah M, Alzua ML, Martinez S, Patil S. The dirty business of eliminating open defecation: the effect of village sanitation on child height from field experiments in four countries. J Dev Econ 2022;159:102990. https://doi.org/10.1016/j.jdeveco.2022.102990

- **Evidence type:** cluster RCT (IV). Pooled cluster RCTs with instrumental-variable analysis of coverage; India, Indonesia, Mali (Tanzania dropped for height); 361 villages, 5,481 children.
- **Intervention:** Community-led total sanitation; effect of village coverage. **Outcome:** Child height-for-age.
- **Result:** IV zero to full coverage: 0.474 (SE 0.117) all; 0.428 (0.104) excluding Mali. Threshold: 50–74% coverage 0.259 (0.130), 75–100% 0.220 (0.136); constrained ≥50% 0.297 (0.084) excl. Mali. ITT: Mali 0.19, India and Indonesia null.
- **In the model:** Coverage-threshold scenario: growth +0.30 SD (constrained ≥50% estimate). Threshold dose-response shape (no effect below 50%, full from 75%). Upper end of the growth uncertainty range (0.43 SD, IV zero to full coverage).
- **Caveats and overlap:** Two of three trials had null ITT effects; the IV depends on coverage being the only channel. Children under 2 at baseline. Overlaps with Pickering 2015 and Patil 2014 (inferred).

#### Sharma Waddington et al. 2023

Sharma Waddington H, Masset E, Bick S, Cairncross S. Impact on childhood mortality of interventions to improve drinking water, sanitation, and hygiene (WASH) to households: systematic review and meta-analysis. PLoS Med 2023;20:e1004215. https://doi.org/10.1371/journal.pmed.1004215

- **Evidence type:** meta-analysis. Systematic review and meta-analysis (24 randomised, 9–11 non-randomised studies overall); Low- and middle-income countries.
- **Intervention:** Sanitation (community-wide vs household-level). **Outcome:** All-cause mortality, children under 5.
- **Result:** All sanitation OR 0.87 (0.75–1.00), 13 estimates; community-wide 0.79 (0.66–0.95), 8; household-level 1.07 (0.83–1.36), 4.
- **In the model:** Higher-impact child mortality −21% (community-wide OR 0.79); lower limit OR 0.66 is the top of the uncertainty range. Reference −10% is a modelling scenario between this and the null. Household null (1.07) supports zero in the conservative scenario. Applied through community coverage only.
- **Caveats and overlap:** No design split for sanitation; household estimate rests on 4 estimates. Overlaps with Pickering 2015 and Clasen 2014. Deaths counted are max(diarrhoea, all-cause), never the sum, to avoid double counting.

#### Sharma Waddington et al. 2025

Sharma Waddington H, Dickin SK, Basak K, Mohandas S, Macura B. No time to waste: a synthesis of evidence on time reallocation following water, sanitation and hygiene interventions. J Int Dev 2025;37(7):1503–1524. https://doi.org/10.1002/jid.70015

- **Evidence type:** review. Systematic review (evidence synthesis); Low- and middle-income countries.
- **Intervention:** Water supply, sanitation, water treatment and hygiene interventions. **Outcome:** Time per trip and per household.
- **Result:** Sanitation: about 3 minutes saved per trip, about 3.5 hours a week per household (water supply about 15 minutes per trip, 8 hours a week).
- **In the model:** Check on the time lost line: 3.5 hours a week per household is about 5–6 minutes a day per person, consistent with 10 minutes for people defecating in the open (who save the most). Basis for cutting the shared-toilet time to 2 minutes a day in v3.5.0 (range 0–5).
- **Caveats and overlap:** Read from the abstract and the SEI summary, not the full text. Mostly interventions that end open defecation; the study notes time at shared toilets is rarely measured.

#### Masset & Sharma Waddington 2025

Masset E, Sharma Waddington H. Effectiveness of stand-alone and multi-component water, sanitation and hygiene interventions to reduce mortality in childhood: a network meta-analysis. Nature Water 2025;3:1070–79. https://doi.org/10.1038/s44221-025-00484-x

- **Evidence type:** meta-analysis. Component network meta-analysis; Low- and middle-income countries.
- **Intervention:** WASH components and combinations. **Outcome:** All-cause childhood mortality.
- **Result:** Sanitation OR 0.85 (0.65–1.12): not verified (full text unavailable). Abstract: sanitation works better where water supply is improved first; packages show antagonism.
- **In the model:** Upper 95% limit (OR 1.12, i.e. possible harm) is the bottom of the child mortality uncertainty range, as given in the brief. Supports the water-reliability input and a reference reduction near 10–15%.
- **Caveats and overlap:** Same author group and many of the same studies as Sharma Waddington et al. 2023.

#### Hutton & Varughese 2016 (World Bank)

Hutton G, Varughese M. The costs of meeting the 2030 Sustainable Development Goal targets on drinking water, sanitation, and hygiene. World Bank WSP, 2016. https://openknowledge.worldbank.org/handle/10986/23681

- **Evidence type:** costing. Costing study; 140 countries.
- **Intervention:** Basic and safely managed sanitation. **Outcome:** Capital, capital maintenance and operating costs.
- **Result:** Per-country unit costs (table E.1); lives, maintenance and operating assumptions (table D.2).
- **In the model:** All capital, renewal and upkeep costs.
- **Caveats and overlap:** US$ 2015, inflated; no emptying or treatment operating cost for onsite systems.

#### Dodane et al. 2012 (Dakar)

Dodane PH, Mbéguéré M, Sow O, Strande L. Capital and operating costs of full-scale fecal sludge management and wastewater treatment systems in Dakar, Senegal. Environ Sci Technol 2012;46:3705–11. https://doi.org/10.1021/es2045234

- **Evidence type:** costing. Costing study; Dakar, Senegal.
- **Intervention:** Faecal sludge management vs sewerage. **Outcome:** Cost per person per year.
- **Result:** FSM capital 4.05 + operating 7.58 US$/person/year; sewer 42.66 + 11.98.
- **In the model:** Emptying and treatment running cost (US$7.58/person/year) for safely managed onsite sanitation.
- **Caveats and overlap:** One city; price year not stated. Few full-chain studies exist (Daudey 2018).

#### Mei & Grummer-Strawn 2007

Mei Z, Grummer-Strawn LM. Standard deviation of anthropometric Z-scores as a data quality assessment tool using the 2006 WHO growth standards: a cross country analysis. Bull World Health Organ 2007;85:441–8. https://doi.org/10.2471/BLT.06.034421

- **Evidence type:** observational. Cross-country analysis of 51 DHS surveys; 51 countries.
- **Intervention:** –. **Outcome:** SD of height-for-age z-scores.
- **Result:** Survey SDs 1.35–1.95 (5th–95th percentile); pooled 1.68.
- **In the model:** Height-for-age SD 1.5 (range 1.3–1.75) to convert an SD shift into stunting avoided.
- **Caveats and overlap:** Part of the spread is measurement error, so the true SD is lower than survey SDs; recent surveys are lower.

#### Galasso & Wagstaff 2019

Galasso E, Wagstaff A. The aggregate income losses from childhood stunting and the returns to a nutrition intervention aimed at reducing stunting. Econ Hum Biol 2019;34:225–38. https://doi.org/10.1016/j.ehb.2019.01.010

- **Evidence type:** observational. Synthesis of returns to height, schooling and cognition; Global.
- **Intervention:** –. **Outcome:** Earnings penalty of stunting.
- **Result:** Stunting: −1.6 years of school, −6 cm, −0.63 SD cognition; income penalty about 7% of GDP per person (9–10% in Africa and South Asia).
- **In the model:** Supports the 10% earnings penalty per stunted child (range 5–20%). Applied to stunting avoided, not to SD units directly.
- **Caveats and overlap:** SD effects are never read as a percentage of income; the HAZ shift is converted to stunting prevalence first.

#### Strunz et al. 2014

Strunz EC, Addiss DG, Stocks ME, et al. Water, sanitation, hygiene, and soil-transmitted helminth infection: a systematic review and meta-analysis. PLoS Med 2014;11(3):e1001620. https://doi.org/10.1371/journal.pmed.1001620

- **Evidence type:** meta-analysis. Systematic review and meta-analysis of mostly observational studies; Low- and middle-income countries.
- **Intervention:** Access to or use of sanitation. **Outcome:** Any soil-transmitted helminth infection.
- **Result:** Sanitation: OR 0.66 (about 34% lower odds of infection).
- **In the model:** Wider benefit 'Intestinal worms': high end of the reduction range, and the relative risk used to share the WHO burden between people with and without sanitation.
- **Caveats and overlap:** Observational; confounding by wealth likely inflates the effect. Trials (Garn 2022) find less.

#### Hanushek et al. 2015

Hanushek EA, Schwerdt G, Wiederhold S, Woessmann L. Returns to skills around the world: evidence from PIAAC. Eur Econ Rev 2015;73:103–30. https://doi.org/10.1016/j.euroecorev.2014.10.006

- **Evidence type:** observational. Wage regressions on adult skill tests, 23 countries; Mostly high-income countries.
- **Intervention:** –. **Outcome:** Earnings per SD of numeracy.
- **Result:** About 18% higher earnings per SD of numeracy (pooled).
- **In the model:** Wider benefit 'Child cognition': 10% per SD used for LDC labour markets.
- **Caveats and overlap:** Rich-country labour markets; returns in low-income settings are lower and less certain.

#### Shrestha et al. 2018

Shrestha P, Cooper BS, Coast J, et al. Enumerating the economic cost of antimicrobial resistance per antibiotic consumed to inform the evaluation of interventions affecting their use. Antimicrob Resist Infect Control 2018;7:98. https://doi.org/10.1186/s13756-018-0384-3

- **Evidence type:** modelled. Economic modelling; Thailand and the US.
- **Intervention:** One standard unit of antibiotic. **Outcome:** Cost of resistance per unit.
- **Result:** Thailand: about US$0.1 (macrolides) to US$0.7 (quinolones, cephalosporins) per standard unit.
- **In the model:** Wider benefit 'Antibiotic resistance': US$0.40 per dose (range US$0.10–0.70).
- **Caveats and overlap:** Middle-income setting; not transferred by income because resistance is a shared cost.

#### Lewnard et al. 2020

Lewnard JA, Lo NC, Arinaminpathy N, Frost I, Laxminarayan R. Childhood vaccines and antibiotic use in low- and middle-income countries. Nature 2020;581:94–99. https://doi.org/10.1038/s41586-020-2238-4

- **Evidence type:** observational. Analysis of DHS surveys; Low- and middle-income countries.
- **Intervention:** –. **Outcome:** Antibiotic treatment of childhood illness, including diarrhoea.
- **Result:** Antibiotics are commonly given for child diarrhoea in LDCs.
- **In the model:** Supports the 30% share of diarrhoea episodes given antibiotics (assumption; DHS country figures would replace it).
- **Caveats and overlap:** Share varies widely by country.

#### BenYishay et al. 2017

BenYishay A, Fraker A, Guiteras R, et al. Microcredit and willingness to pay for environmental quality: evidence from a randomized-controlled trial of finance for sanitation in rural Cambodia. J Environ Econ Manage 2017;86:121–40. https://doi.org/10.1016/j.jeem.2016.11.004

- **Evidence type:** cluster RCT. Randomised pricing and credit trial; Rural Cambodia.
- **Intervention:** Latrine offers at varying prices, with or without credit. **Outcome:** Revealed willingness to pay for a latrine.
- **Result:** Mean WTP about US$30 without credit and US$52 with credit.
- **In the model:** Wider benefit 'Privacy and dignity (what households pay)': about US$40 per latrine, of which the privacy/dignity share is taken.
- **Caveats and overlap:** One country; credit constraints hold payments below value, so this is a floor.

#### Nancy et al. 2024

Nancy et al. (2024). Psychological and socio-cultural factors affecting latrine ownership and usage in rural South India. Bioinformation 20(5):502–507. https://doi.org/10.6026/973206300200502

- **Evidence type:** observational. Cross-sectional survey of 231 latrine owners; Tamil Nadu, India.
- **Intervention:** –. **Outcome:** Stated reasons for owning a latrine (several allowed).
- **Result:** Convenience 29.9%, safety 20.3%, dignity/status 19.5%, privacy 18.6%, emergency use 16.9%, disease prevention 5.6% of owners (table 2). Privacy, safety and dignity are about half of all reasons given.
- **In the model:** Share of what households pay attributed to privacy, safety and dignity: 45% (range 30–70%), excluding convenience (partly time, counted elsewhere) and disease.
- **Caveats and overlap:** Small survey in a low-impact journal; consistent with Jenkins & Curtis 2005, which found non-health motives dominate.

#### Katana et al. 2025 (SanQoL-5)

Katana et al. (2025). Valuing an index of sanitation-related quality of life in urban Mozambique: a discrete choice experiment. Value Health Reg Issues 47:101087. https://doi.org/10.1016/j.vhri.2025.101087

- **Evidence type:** observational. Discrete choice experiment and survey; Mozambique.
- **Intervention:** –. **Outcome:** SanQoL-5 index (privacy, shame, safety, disgust, disease worry).
- **Result:** Item weights; mean index about 0.30 with open defecation, 0.45 unimproved, 0.60 shared, 0.70 at least basic. Disease worry about 19% of the index.
- **In the model:** Wider benefit 'Dignity and wellbeing': gain by starting point, non-health share (81%).
- **Caveats and overlap:** Index has no price attribute: its money value is hypothetical. Mean scores by service level read from the paper's descriptive results.

#### Sahoo et al. 2015

Sahoo KC, Hulland KRS, Caruso BA, et al. Sanitation-related psychosocial stress: a grounded theory study of women across the life-course in Odisha, India. Soc Sci Med 2015;139:80–89. https://doi.org/10.1016/j.socscimed.2015.06.031

- **Evidence type:** observational. Qualitative (grounded theory); Odisha, India.
- **Intervention:** –. **Outcome:** Sanitation-related psychosocial stress.
- **Result:** Menstrual management without privacy among the most stressful sanitation tasks.
- **In the model:** Rationale for the hypothetical menstrual health line.
- **Caveats and overlap:** Qualitative; no effect size.

#### Jadhav et al. 2016

Jadhav A, Weitzman A, Smith-Greenaway E. Household sanitation facilities and women's risk of non-partner sexual violence in India. BMC Public Health 2016;16:1139. https://doi.org/10.1186/s12889-016-3797-z

- **Evidence type:** observational. Cross-sectional (NFHS-3, 75,619 women); India.
- **Intervention:** Open defecation vs household toilet. **Outcome:** Non-partner sexual violence.
- **Result:** OR 2.25 (95% CI 1.13–4.50) for women practising open defecation; placebo outcome (partner violence) OR 1.00.
- **In the model:** Wider benefit 'Safety of women and girls': share of violence attributable to open defecation (1 − 1/OR).
- **Caveats and overlap:** Cross-sectional; placebo test supports but does not prove causality.

#### McCollister et al. 2010

McCollister KE, French MT, Fang H. The cost of crime to society: new crime-specific estimates for policy and program evaluation. Drug Alcohol Depend 2010;108:98–109. https://doi.org/10.1016/j.drugalcdep.2009.12.002

- **Evidence type:** costing. Cost-of-crime estimation; United States.
- **Intervention:** –. **Outcome:** Cost per rape or sexual assault.
- **Result:** US$240,894 per case (2008 dollars), of which US$199,642 intangible (pain, suffering, risk of death).
- **In the model:** Cost per case = 5 × US GDP per person, transferred by income with elasticity 1.5.
- **Caveats and overlap:** US estimate; transfer to LDCs is uncertain. Includes trauma, so mental-health harms are not added.

#### Sardinha et al. 2024

Sardinha et al. Global prevalence of non-partner sexual violence against women. Bull World Health Organ 2024;102:582–87. https://doi.org/10.2471/BLT.23.290420

- **Evidence type:** modelled. Modelled prevalence estimates (WHO); Global.
- **Intervention:** –. **Outcome:** Lifetime non-partner sexual violence.
- **Result:** Lifetime prevalence in LDCs about 5%.
- **In the model:** Basis for the 0.5% yearly rate (range 0.15–1.5%), allowing for under-reporting.
- **Caveats and overlap:** Lifetime, not yearly, prevalence; surveys under-report.

#### Wang & Zou 2023

Wang D, Zou E (2023). Public WASH programs, long-run child development, and intergenerational mobility: new evidence from rural People's Republic of China. ADBI Working Paper 1396, Asian Development Bank Institute (water plants and household toilet subsidies). https://doi.org/10.56506/UKRN9179

- **Evidence type:** quasi-experimental. Quasi-experimental (toilet subsidy programme); Rural China.
- **Intervention:** Household toilet subsidies. **Outcome:** Years of schooling.
- **Result:** Girls +0.61 years, boys +0.34 years.
- **In the model:** Wider benefit 'Girls' schooling': the 0.27-year girls-minus-boys gap is the top of the range; 0.1 years used.
- **Caveats and overlap:** Working paper, not peer reviewed; one middle-income setting.

#### Psacharopoulos & Patrinos 2018

Psacharopoulos G, Patrinos HA. Returns to investment in education: a decennial review of the global literature. Educ Econ 2018;26:445–58. https://doi.org/10.1080/09645292.2018.1484426

- **Evidence type:** meta-analysis. Review of Mincerian returns; Global.
- **Intervention:** One more year of schooling. **Outcome:** Earnings.
- **Result:** Low-income countries: 9.3% per year of schooling.
- **In the model:** Earnings gain per year of school in the girls' schooling line.
- **Caveats and overlap:** Observational returns; not all causal.

#### Hutton et al. 2008 (ESI Southeast Asia)

Hutton G, Rodriguez UE, Napitupulu L, Thang P, Kov P. Economic impacts of sanitation in Southeast Asia: a four-country study conducted in Cambodia, Indonesia, the Philippines and Vietnam under the Economics of Sanitation Initiative. World Bank WSP, 2008. https://www.susana.org/en/knowledge-hub/resources-and-publications/library/details/1140

- **Evidence type:** costing. Economic costing study; Cambodia, Indonesia, Philippines, Vietnam (2005).
- **Intervention:** –. **Outcome:** Economic losses from poor sanitation, including water resources.
- **Result:** Water costs attributed to poor sanitation US$3.4–10.8 per person a year (2005), about 25% of economic losses; attributed by the domestic share of water pollution (33–65%). Base case assumed all averted, low case 50%.
- **In the model:** Wider benefit 'Household water treatment avoided' (safely managed only): 0.5% of GDP per person × 50% avoided.
- **Caveats and overlap:** Attribution by pollution share is crude; households treat water for other reasons too. The Africa ESI studies did not cost water for lack of data.

#### Graham & Polizzotto 2013

Graham JP, Polizzotto ML. Pit latrines and their impacts on groundwater quality: a systematic review. Environ Health Perspect 2013;121(5):521–30. https://doi.org/10.1289/ehp.1206028

- **Evidence type:** meta-analysis. Systematic review; Global.
- **Intervention:** Pit latrines. **Outcome:** Groundwater contamination.
- **Result:** Microbial transport about 1–25 m from pits; nitrate often about 5 m. Siting guidelines vary (15–75 m).
- **In the model:** Reason no water-quality benefit is counted at the basic benchmark.
- **Caveats and overlap:** Does not compare pits with open defecation.

#### Cheng et al. 2022

Cheng et al. Non-negligible greenhouse gas emissions from non-sewered sanitation systems: a meta-analysis. Environ Res 2022;212:113468. https://doi.org/10.1016/j.envres.2022.113468

- **Evidence type:** modelled. Meta-analysis and IPCC-method modelling; Global.
- **Intervention:** Non-sewered sanitation vs open defecation. **Outcome:** Greenhouse gas emissions.
- **Result:** Non-sewered systems 114 kg CO2e per person a year; open defecation 2.7 kg (nitrous oxide only). Moving off open defecation onto non-sewered sanitation adds about 111 kg.
- **In the model:** Carbon (corrected in v3.1.0): a cost at the basic benchmark; IPCC option 111 kg.
- **Caveats and overlap:** IPCC factors exceed field measurements (Camargo-Valero 2026).

#### Camargo-Valero et al. 2026

Camargo-Valero MA, Dalton J, Faye A, Ghimire A, Geremew A, Ngom B, Okurut K, et al. (2026). What drives methane emissions from onsite sanitation containment units? Lessons from an empirical study in four countries. EngrXiv preprint (not peer reviewed). https://doi.org/10.31224/6369

- **Evidence type:** observational. Field measurement, 146 containment units; Senegal, Ethiopia, Uganda, Nepal.
- **Intervention:** Pits and tanks. **Outcome:** Methane emissions.
- **Result:** Geometric mean 7.9 g CH4 per person a day, about 80 kg CO2e a year (middle 90%: 20–670 kg). Open pits 32.1, lined 8.7, sealed 5.8 g/day. Recommends lining or sealing and more frequent emptying (methane rises with emptying interval and sludge depth).
- **In the model:** Carbon default: 80 − 2.7 ≈ 77 kg CO2e extra per person moving off open defecation. Safely managed benchmark (v3.6.0): a well-run service emits as sealed units do, 5.8 g/day ≈ 59 kg CO2e a year, less than today's pits.
- **Caveats and overlap:** Preprint, not peer reviewed. Measured at the containment unit; dissolved methane leaving in effluent is not counted there. Says moving up from open defecation inevitably raises emissions.

#### Johnson et al. 2022 (Kampala)

Johnson et al. (2022). Whole-system analysis reveals high greenhouse-gas emissions from citywide sanitation in Kampala, Uganda. Commun Earth Environ 3:80. https://doi.org/10.1038/s43247-022-00413-w

- **Evidence type:** modelled. City-scale emissions inventory; Kampala, Uganda.
- **Intervention:** Citywide sanitation chain. **Outcome:** Greenhouse gas emissions.
- **Result:** About 189 kt CO2e a year, possibly over half of city emissions. Shares: long storage in sealed anaerobic tanks 49%, uncollected methane at treatment plants 31%, bypassing treatment 7%, sewer leakage 6%, discharge to open drains 4%, illegal dumping 2% (abstract).
- **In the model:** Safely managed benchmark (v3.6.0): the 'poorly run' option (114 kg CO2e a person a year), where long storage and methane escaping at treatment make a service that counts as safely managed emit more than today's pits.
- **Caveats and overlap:** One city; per-person figures by element not read in the full text.

### Null or unfavourable, kept

#### WASH Benefits Bangladesh (Luby et al. 2018)

Luby SP, Rahman M, Arnold BF, et al. Effects of water quality, sanitation, handwashing, and nutritional interventions on diarrhoea and child growth in rural Bangladesh: a cluster randomised controlled trial. Lancet Glob Health 2018;6:e302–15. https://doi.org/10.1016/S2214-109X(17)30490-4

- **Evidence type:** cluster RCT. Cluster RCT, 720 clusters; Rural Bangladesh.
- **Intervention:** Household latrine upgrade, child potties, scoops. **Outcome:** Diarrhoea, growth.
- **Result:** Diarrhoea PR 0.61 (0.46–0.81). LAZ −0.02 (−0.14 to 0.09). Water-seal latrine 97% vs 31%.
- **In the model:** Household diarrhoea effect supports the WHO-based pathway. Growth null supports zero growth in the conservative scenario and no growth effect from household provision alone.
- **Caveats and overlap:** Household-level intervention in an area with already high latrine coverage; says little about community-wide coverage.

#### WASH Benefits Kenya (Null et al. 2018)

Null C, Stewart CP, Pickering AJ, et al. Effects of water quality, sanitation, handwashing, and nutritional interventions on diarrhoea and child growth in rural Kenya: a cluster-randomised controlled trial. Lancet Glob Health 2018;6:e316–29. https://doi.org/10.1016/S2214-109X(18)30005-6

- **Evidence type:** cluster RCT. Cluster RCT; Rural western Kenya.
- **Intervention:** Household latrine upgrade. **Outcome:** Diarrhoea, growth.
- **Result:** Diarrhoea −0.3 pp (−3.2 to 2.6); no growth effect; stunting +2.3 pp (−2.0 to 6.6). Improved latrine 78% vs 20%.
- **In the model:** Conservative scenario (no growth, small diarrhoea effect).
- **Caveats and overlap:** Household-level; low compliance with other arms.

#### SHINE Zimbabwe (Humphrey et al. 2019)

Humphrey JH, Mbuya MNN, Ntozini R, et al. Independent and combined effects of improved water, sanitation, and hygiene, and improved complementary feeding, on child stunting and anaemia in rural Zimbabwe: a cluster-randomised trial. Lancet Glob Health 2019;7:e132–47. https://doi.org/10.1016/S2214-109X(18)30374-7

- **Evidence type:** cluster RCT. 2×2 factorial cluster RCT; Rural Zimbabwe.
- **Intervention:** Combined WASH (VIP latrine, handwashing, water treatment); no sanitation-only arm. **Outcome:** Growth, anaemia, diarrhoea.
- **Result:** HAZ 0.02 (−0.06 to 0.09); no diarrhoea effect. Improved latrine 99% vs 32%.
- **In the model:** Conservative scenario (no growth effect). Lower 95% limit (−0.06 SD) is the bottom of the growth uncertainty range.
- **Caveats and overlap:** Household-level combined WASH; baseline OD 41% in controls, so community coverage stayed partial.

#### MapSan Maputo (Knee et al. 2021)

Knee J, Sumner T, Adriano Z, et al. Effects of an urban sanitation intervention on childhood enteric infection and diarrhea in Maputo, Mozambique: a controlled before-and-after trial. eLife 2021;10:e62278. https://doi.org/10.7554/eLife.62278

- **Evidence type:** quasi-experimental. Controlled before-and-after (not randomised); Low-income urban Maputo.
- **Intervention:** Shared pour-flush toilets with septic tanks. **Outcome:** Enteric infection, diarrhoea.
- **Result:** Diarrhoea at 24 months PR 0.84 (0.47–1.51); any pathogen 0.99 (0.91–1.09).
- **In the model:** Conservative scenario; caution on urban onsite benefits (the onsite effect input).
- **Caveats and overlap:** Compound-level shared sanitation in a dense, contaminated environment.

#### Odisha (Clasen et al. 2014)

Clasen T, Boisson S, Routray P, et al. Effectiveness of a rural sanitation programme on diarrhoea, soil-transmitted helminth infection, and child malnutrition in Odisha, India: a cluster-randomised trial. Lancet Glob Health 2014;2:e645–53. https://doi.org/10.1016/S2214-109X(14)70307-9

- **Evidence type:** cluster RCT. Cluster RCT, 100 villages; Rural Odisha, India.
- **Intervention:** Total Sanitation Campaign latrines. **Outcome:** Diarrhoea, growth.
- **Result:** Diarrhoea PR 0.97 (0.83–1.12); no growth effect. Coverage 9→63% (use lower).
- **In the model:** Conservative scenario; motivates the use and functioning inputs (low use, low effect).
- **Caveats and overlap:** Coverage reached ~63% but use was low; consistent with a threshold on effective coverage.

#### Madhya Pradesh (Patil et al. 2014)

Patil SR, Arnold BF, Salvatore AL, et al. The effect of India's Total Sanitation Campaign on defecation behaviors and child health in rural Madhya Pradesh: a cluster randomized controlled trial. PLoS Med 2014;11:e1001709. https://doi.org/10.1371/journal.pmed.1001709

- **Evidence type:** cluster RCT. Cluster RCT, 80 villages; Rural Madhya Pradesh, India.
- **Intervention:** Total Sanitation Campaign. **Outcome:** Diarrhoea, growth.
- **Result:** HAZ −0.04 (−0.22 to 0.14); diarrhoea −0.002 (−0.019 to 0.015). Improved sanitation 41% vs 22%.
- **In the model:** Conservative scenario; low achieved coverage (below the threshold).
- **Caveats and overlap:** Part of Cameron et al. (India arm, inferred).

#### Stewart et al. 2019 (anaemia)

Stewart CP, Dewey KG, Lin A, et al. Effects of lipid-based nutrient supplements and infant and young child feeding counseling with or without improved water, sanitation, and hygiene (WASH) on anemia and micronutrient status: results from 2 cluster-randomized trials in Kenya and Bangladesh. Am J Clin Nutr 2019;109(1):148–64. https://doi.org/10.1093/ajcn/nqy239

- **Evidence type:** cluster RCT. Two cluster RCTs (WASH Benefits); Rural Kenya and Bangladesh.
- **Intervention:** WASH with or without nutrition. **Outcome:** Anaemia and micronutrient status.
- **Result:** Not verified figure by figure for this registry; WASH alone did not clearly reduce anaemia.
- **In the model:** Low end of the hypothetical anaemia line (zero effect possible).
- **Caveats and overlap:** Household WASH, not community-wide coverage.

### Checked, not used directly

#### Chakrabarti et al. 2024 (India SBM)

Chakrabarti S, Gune S, Bruckner T. Toilet construction under the Swachh Bharat Mission and infant mortality in India. Sci Rep 2024;14:20340. https://doi.org/10.1038/s41598-024-71268-8

- **Evidence type:** quasi-experimental. Quasi-experimental panel (two-way fixed effects), 640 districts, 2011–2020; India.
- **Intervention:** District toilet construction (>30% of households receiving an SBM toilet in the birth year). **Outcome:** Infant and under-5 mortality.
- **Result:** IMR −5.3 per 1,000; U5MR −6.7 to −6.8 per 1,000 (baseline 41.1). Per percentage point: U5MR −0.11 (−0.21 to −0.00).
- **In the model:** Consistency check: about a 16% fall in U5MR, in line with the community-wide OR 0.79–0.87. Not used directly (non-randomised, one country).
- **Caveats and overlap:** Threshold is toilets built in the birth year, not cumulative coverage. No confidence intervals for the main estimates.

#### Saputro Wijayanto et al. 2026 (stunting review)

Saputro Wijayanto FP, Theodora Simanjuntak AM, Chang J, et al. Association between water, sanitation, and hygiene (WASH) practices and childhood stunting in low- and middle-income countries: a systematic review and meta-analysis. BMC Public Health 2026;26:1960. https://doi.org/10.1186/s12889-026-27639-z

- **Evidence type:** observational. Systematic review and meta-analysis of observational studies (16 studies, 36,574 children); Low- and middle-income countries.
- **Intervention:** Improved sanitation facility type. **Outcome:** Stunting.
- **Result:** OR 0.71 (0.53–0.94); toilet access and safe child-faeces disposal not consistently associated. Substantial heterogeneity.
- **In the model:** Consistency check only: association, not a causal parameter.
- **Caveats and overlap:** Observational and confounded by wealth; the authors caution against causal reading.

#### Pickering et al. 2019 (Kenya worms)

Pickering AJ, Njenga SM, Steinbaum L, et al. Effects of single and integrated water, sanitation, handwashing, and nutrition interventions on child soil-transmitted helminth and Giardia infections: a cluster-randomized controlled trial in rural Kenya. PLoS Med 2019;16(6):e1002841. https://doi.org/10.1371/journal.pmed.1002841

- **Evidence type:** cluster RCT. Cluster RCT (WASH Benefits Kenya); Rural Kenya.
- **Intervention:** Sanitation, water, handwashing, nutrition arms. **Outcome:** Child helminth and Giardia infection.
- **Result:** Not verified figure by figure for this registry; household sanitation alone had at most modest effects on worm infection.
- **In the model:** Context for the trial end of the worm reduction range.
- **Caveats and overlap:** Household-level intervention; reinfection from the wider environment continues.

#### Ercumen et al. 2019 (Bangladesh worms)

Ercumen A, Benjamin-Chung J, Arnold BF, et al. Effects of water, sanitation, handwashing and nutritional interventions on soil-transmitted helminth infections in young children: a cluster-randomized controlled trial in rural Bangladesh. PLoS Negl Trop Dis 2019;13(5):e0007323. https://doi.org/10.1371/journal.pntd.0007323

- **Evidence type:** cluster RCT. Cluster RCT (WASH Benefits Bangladesh); Rural Bangladesh.
- **Intervention:** Sanitation, water, handwashing, nutrition arms. **Outcome:** Child helminth infection.
- **Result:** Not verified figure by figure for this registry.
- **In the model:** Context for the trial end of the worm reduction range.
- **Caveats and overlap:** Household-level intervention.

#### Jenkins & Curtis 2005

Jenkins MW, Curtis V. Achieving the 'good life': why some people want latrines in rural Benin. Soc Sci Med 2005;61:2446–59. https://doi.org/10.1016/j.socscimed.2005.04.036

- **Evidence type:** observational. Qualitative and survey study; Rural Benin.
- **Intervention:** –. **Outcome:** Motives for latrine adoption.
- **Result:** Prestige, comfort, safety and privacy drove adoption; health was rarely a motive.
- **In the model:** Supports valuing privacy and dignity separately from health.
- **Caveats and overlap:** Qualitative; no money values.

#### Guiteras et al. 2015

Guiteras R, Levinsohn J, Mobarak AM. Encouraging sanitation investment in the developing world: a cluster-randomized trial. Science 2015;348:903–06. https://doi.org/10.1126/science.aaa0491

- **Evidence type:** cluster RCT. Cluster RCT; Rural Bangladesh.
- **Intervention:** Latrine subsidies, supply and community motivation. **Outcome:** Latrine ownership, open defecation.
- **Result:** Subsidies raised latrine ownership, including among neighbours who were not subsidised (spillovers).
- **In the model:** Context for community spillovers and for willingness to pay below cost.
- **Caveats and overlap:** Ownership, not health, outcomes.

#### Akter et al. 2025

Akter et al. (2025). Validity and reliability of the Sanitation-related Quality of Life index (SanQoL-5) in six countries. Nature Water 3:571–79. https://doi.org/10.1038/s44221-025-00434-7

- **Evidence type:** observational. Multi-country survey validation; Six low- and middle-income countries.
- **Intervention:** –. **Outcome:** SanQoL-5 by service level.
- **Result:** Index validated across countries; higher service levels score higher.
- **In the model:** Supports applying SanQoL-5 beyond Mozambique.
- **Caveats and overlap:** Cross-sectional.

#### Sclar et al. 2018

Sclar GD, Penakalapati G, Caruso BA, et al. Exploring the relationship between sanitation and mental and social well-being: a systematic review and qualitative synthesis. Soc Sci Med 2018;217:121–34. https://doi.org/10.1016/j.socscimed.2018.09.016

- **Evidence type:** meta-analysis. Systematic review, qualitative synthesis; Global.
- **Intervention:** Sanitation access. **Outcome:** Mental and social well-being.
- **Result:** Consistent associations between poor sanitation and stress, fear, shame and lost dignity; no pooled effect size.
- **In the model:** Rationale for the dignity and wellbeing line.
- **Caveats and overlap:** Mostly qualitative and cross-sectional.

#### Caruso et al. 2018

Caruso BA, Cooper HLF, Haardörfer R, et al. The association between women's sanitation experiences and mental health: a cross-sectional study in rural Odisha, India. SSM Popul Health 2018;5:257–66. https://doi.org/10.1016/j.ssmph.2018.06.005

- **Evidence type:** observational. Cross-sectional survey; Rural Odisha, India.
- **Intervention:** –. **Outcome:** Women's sanitation insecurity and mental health.
- **Result:** Sanitation insecurity associated with worse mental health (distress, anxiety).
- **In the model:** Rationale for weighting sanitation deprivation like mild anxiety.
- **Caveats and overlap:** Cross-sectional; not causal.

#### Hennegan et al. 2019

Hennegan J, Shannon AK, Rubli J, Schwab KJ, Melendez-Torres GJ. Women's and girls' experiences of menstruation in low- and middle-income countries: a systematic review and qualitative metasynthesis. PLoS Med 2019;16(5):e1002803. https://doi.org/10.1371/journal.pmed.1002803

- **Evidence type:** meta-analysis. Systematic review, qualitative metasynthesis; Low- and middle-income countries.
- **Intervention:** –. **Outcome:** Menstrual experience.
- **Result:** Lack of private, safe facilities is a recurring source of shame and distress.
- **In the model:** Rationale for the menstrual health line.
- **Caveats and overlap:** No quantified effect of household toilets.

#### Hossain et al. 2022

Hossain MM, Mahajan K, Sekhri S. Access to toilets and violence against women. J Environ Econ Manage 2022;114:102695. https://doi.org/10.1016/j.jeem.2022.102695

- **Evidence type:** quasi-experimental. Difference-in-differences (Swachh Bharat); India, district level.
- **Intervention:** Toilet construction campaign. **Outcome:** Reported sexual assaults.
- **Result:** About 7% fewer reported sexual assaults per 10 percentage points more toilet coverage.
- **In the model:** Corroborates the direction and rough size of the safety effect.
- **Caveats and overlap:** Reported crimes; reporting may change too.

#### Adukia 2017

Adukia A. Sanitation and education. Am Econ J Appl Econ 2017;9(2):23–59. https://doi.org/10.1257/app.20150083

- **Evidence type:** quasi-experimental. Quasi-experimental (school latrine construction); India.
- **Intervention:** Latrines at school, sex-specific. **Outcome:** Enrolment.
- **Result:** Sex-specific school latrines raised enrolment of adolescent girls.
- **In the model:** Not used: school toilets, not household toilets.
- **Caveats and overlap:** Institutional sanitation.

#### Dendup & Tshering 2018

Dendup N, Tshering K. (2018). Demand for piped drinking water and a formal sewer system in Bhutan. Environ Econ Policy Stud 20(3):681–703. https://doi.org/10.1007/s10018-018-0211-3

- **Evidence type:** observational. Hedonic price model; Thimphu, Bhutan.
- **Intervention:** Sewer connection. **Outcome:** Rent premium.
- **Result:** About US$2 a month (about 2% of spending) for a sewer connection (abstract).
- **In the model:** Not used: property premiums overlap with time, health and convenience.
- **Caveats and overlap:** Urban, sewer only; one LDC estimate.

#### Diener et al. 2014

Diener S, et al. (2014). A value proposition: resource recovery from faecal sludge. Can it be the driver for improved sanitation? Resour Conserv Recycl 88:32–38. https://doi.org/10.1016/j.resconrec.2014.04.005

- **Evidence type:** costing. Market and value assessment of faecal sludge products; Accra, Dakar, Kampala.
- **Intervention:** Resource recovery from faecal sludge. **Outcome:** Gross revenue.
- **Result:** Kampala, 16 t a day: biogas about US$159,000 and soil conditioner about US$81,000 a year (gross), about US$0.1 per resident.
- **In the model:** Not used: small, offsets sludge management costs, unproven at scale.
- **Caveats and overlap:** Gross values, costs not deducted.

### Unmonetised benefit

#### WASH Benefits Giardia (Lin et al. 2018)

Lin A, Ercumen A, Benjamin-Chung J, et al. Effects of water, sanitation, handwashing, and nutritional interventions on child enteric protozoan infections in rural Bangladesh. Clin Infect Dis 2018;67:1515–22. https://doi.org/10.1093/cid/ciy320

- **Evidence type:** cluster RCT. Cluster RCT (substudy); Rural Bangladesh.
- **Intervention:** Sanitation alone. **Outcome:** Giardia infection.
- **Result:** 26.5% vs 35.5%, PR 0.75 (0.64–0.88)
- **In the model:** Shown in the register of unmonetised benefits (enteric infection). Not valued: no reliable link from Giardia to costs separate from diarrhoea and growth.
- **Caveats and overlap:** Valuing it would double count diarrhoea and growth.

#### WASH Benefits age 7 (Tofail et al. 2025)

Tofail F, Pitchik H, Islam M, et al. Effects of early water, sanitation, handwashing, and nutrition interventions on child development at school age: a follow-on study of a cluster-randomized trial in rural Bangladesh. PLoS Med 2025;22:e1004793. https://doi.org/10.1371/journal.pmed.1004793

- **Evidence type:** cluster RCT. Follow-up of a cluster RCT (69% retained); Rural Bangladesh.
- **Intervention:** Sanitation arm. **Outcome:** Cognition at about 7 years.
- **Result:** Sanitation arm: General Ability Index +0.12 SD (0.01–0.23), nonverbal 0.11 (0.00–0.22), fluid reasoning 0.12 (0.00–0.24). Full Scale IQ significant only for WSH+N. No school achievement effect.
- **In the model:** Register of unmonetised benefits. Not valued: a 0.12 SD cognitive gain is not a 12% earnings gain, the stunting earnings penalty already captures part of cognition, and adding both would double count.
- **Caveats and overlap:** Single trial; sub-index effects; attrition. A future version could value cognition instead of (not as well as) height.

#### Larsen et al. 2017 (community sanitation, DHS/MICS)

Larsen DA, Grisham T, Slawsky E, Narine L. An individual-level meta-analysis assessing the impact of community-level sanitation access on child stunting, anemia, and diarrhea: evidence from DHS and MICS surveys. PLoS Negl Trop Dis 2017;11:e0005591. https://doi.org/10.1371/journal.pntd.0005591

- **Evidence type:** observational. Matched cross-sectional analysis of 301 DHS and MICS surveys; Low- and middle-income countries, 1990–2015.
- **Intervention:** Community sanitation access (share of households in the survey cluster). **Outcome:** Anaemia, stunting, diarrhoea among children who already have household sanitation.
- **Result:** 100% community access vs low: any anaemia aOR 0.73 (0.67–0.78); stunting 0.97 (0.94–1.00); diarrhoea 0.94 (0.91–0.97).
- **In the model:** Supports community effects reaching households that already had a toilet. Anaemia listed as unmonetised (observational).
- **Caveats and overlap:** Observational; the stunting association here is small, unlike the trial-based estimates.

#### Garn et al. 2022 (Cochrane, helminths)

Garn JV, Wilkers JL, Meehan AA, et al. Interventions to improve water, sanitation, and hygiene for preventing soil-transmitted helminth infection. Cochrane Database Syst Rev 2022;CD012199. https://doi.org/10.1002/14651858.CD012199.pub2

- **Evidence type:** meta-analysis. Systematic review (16 RCTs, 16 non-randomised trials); Helminth-endemic communities.
- **Intervention:** Combined WASH interventions. **Outcome:** Soil-transmitted helminth infection.
- **Result:** OR 0.86 (0.74–1.01) for any STH infection, as given in the revision brief (not in the abstract read).
- **In the model:** Register of unmonetised benefits. Not attributed to sanitation alone and not valued.
- **Caveats and overlap:** Combined WASH; the interval includes no effect.

### Benchmark only

#### Hutton 2013 (global BCR)

Hutton G. Global costs and benefits of reaching universal coverage of sanitation and drinking-water supply. J Water Health 2013;11:1–12. https://doi.org/10.2166/wh.2012.105

- **Evidence type:** modelled. Global benefit-cost model; Developing regions, 2010–2015.
- **Intervention:** Universal basic sanitation. **Outcome:** Benefit-cost ratio.
- **Result:** Sanitation BCR 5.5 (health and access time).
- **In the model:** Benchmark only. Higher than this model's LDC results mainly because it valued time with more people and wider health effects, and annualised costs without renewals.
- **Caveats and overlap:** Not a calibration target.

#### WHO 2026 climate-health appraisal

WHO (2026). Global benefits and costs of prioritized actions on climate change and health: technical report; WHO sanitation fact sheet. https://www.who.int/news-room/fact-sheets/detail/sanitation

- **Evidence type:** modelled. Global benefit-cost model; 132 countries.
- **Intervention:** Climate-resilient basic sanitation. **Outcome:** Benefit-cost ratio.
- **Result:** About US$14 per US$1 (fact sheet). Secondary reporting: net return 13 per dollar on the climate-proofing tenth of costs.
- **In the model:** Benchmark only, not a calibration target. Climate-resilient cost uplift (10%) follows the reported climate-proofing share.
- **Caveats and overlap:** Global aggregate with different benefits counted and costs; the report tables were not read.

## Not valued in money

| Benefit | Evidence | Why not valued | Sources |
|---|---|---|---|
| Enteric infection (Giardia) | evidence of effect | Valuing it separately would double count diarrhoea and growth | WASH Benefits Giardia (Lin et al. 2018) |
| Cognition | evidence of effect (one trial) | Optional illustrative line since v3.1.0 (0.12 SD, half persisting, 10% earnings per SD); not in the default total | WASH Benefits age 7 (Tofail et al. 2025); Hanushek et al. 2015 |
| Anaemia | observational association | Optional hypothetical line since v3.1.0 (10% fewer anaemic children at full coverage); SHINE and WASH Benefits found no clear effect | Larsen et al. 2017 (community sanitation, DHS/MICS); SHINE Zimbabwe (Humphrey et al. 2019); Stewart et al. 2019 (anaemia) |
| Soil-transmitted helminths | evidence of effect (combined WASH) | Optional evidence-based line since v3.1.0, from WHO country worm DALYs × 14% reduction | Garn et al. 2022 (Cochrane, helminths); Strunz et al. 2014; WHO 2026 burden estimates |
| Persistent diarrhoea and dysentery | evidence of effect | Subcategories of diarrhoea, already in the cases counted; not added | Bauza et al. 2023 (Cochrane) |
| Girls' schooling | one quasi-experimental study (home toilets) | Optional hypothetical line since v3.1.0 (0.1 extra years for girls); schooling lost to stunting is part of the growth line | Wang & Zou 2023; Psacharopoulos & Patrinos 2018; Adukia 2017 |
| Environmental enteric dysfunction | uncertain | Mechanism for growth; valuing it would double count growth |  |
| Antimicrobial resistance | modelled cost per dose | Optional illustrative line since v3.1.0 (US$0.40 per dose avoided) | Shrestha et al. 2018; Lewnard et al. 2020 |
| Dignity and privacy | revealed WTP; validated quality-of-life index | Optional lines since v3.1.0: what households pay (evidence-based floor) or the SanQoL-5 index (hypothetical value) | BenYishay et al. 2017; Nancy et al. 2024; Katana et al. 2025 (SanQoL-5) |
| Safety of women and girls | observational with placebo test | Optional illustrative line since v3.1.0 (OR 2.25 for open defecation; US cost per case transferred by income) | Jadhav et al. 2016; Hossain et al. 2022; McCollister et al. 2010 |
| Menstrual health | qualitative only | Optional hypothetical line since v3.1.0; no study measures the effect of household toilets | Sahoo et al. 2015; Hennegan et al. 2019 |
| Water source contamination and treatment costs | costed in Southeast Asia only | Optional hypothetical line since v3.1.0, safely managed only; pits can contaminate shallow wells, so nothing at basic | Hutton et al. 2008 (ESI Southeast Asia); Graham & Polizzotto 2013 |
| Fisheries, land value, resource recovery | weak or no LDC data | Not valued: crude methods (fish), overlap with time and health (property values), small and unproven revenue (reuse) | Hutton et al. 2008 (ESI Southeast Asia) |
| Climate resilience (avoided flood damage to facilities) | exploratory | Modelled only as higher functioning (+5 points) for a 10% higher cost | WHO 2026 climate-health appraisal |
| Institutional sanitation (schools, health facilities) | registry only | No population-level effect sizes; costs vary widely |  |
| Tourism | no estimate | Shown separately; no published estimate of the share lost |  |

## Data gaps

- No direct estimate of the health effect of safely managed onsite sanitation (emptying and treatment) beyond basic.
- No district or subnational data on coverage, use or functioning; national JMP values are used, with a modelled spread of coverage between communities (DHS cluster data would replace it).
- Cognition at age 7 (WASH Benefits) has sanitation-arm effects of about 0.12 SD; the link to adult earnings is transferred from rich countries, so cognition is only an optional illustrative line.
- No study has put a money value on sanitation-related quality of life (SanQoL-5), menstrual health or community-wide protection from diarrhoea; the optional lines for them are hypothetical and each names the research that would replace it.
- Only one multi-country analysis (Cameron et al.) of the coverage threshold; two of its three trials had null effects.
- Masset & Sharma Waddington 2025 odds ratio could not be verified from the full text.
- Emptying and treatment costs come from one city (Dakar).
- Use and functioning defaults are typical of trials, not measured per country.
