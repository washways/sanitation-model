# Wider and intangible benefits (v3.4.0)

The headline total counts what the evidence can carry: health care, days lost, deaths, child growth, time and cholera. Many benefits people care most about (dignity, safety, menstrual health, schooling) are left out of most sanitation appraisals because they are hard to price. This version gives every one of them a money value, so users can see what each could be worth and add it if they accept the reasoning. Nothing here is in the total unless the user switches it on.

Because these are the numbers people will challenge, each one comes with:
- the **method** as a plain formula, with every parameter editable (Inputs, section 10);
- the **reasoning** for each number and its source;
- an **evidence tier**;
- how **double counting** is avoided;
- the **research** that would replace the assumptions.

The same text is in the app: in the results panel (expand any line) and in the Evidence tab. Code: `utils/wider.ts`. Parameters and source notes: `constants.ts` (`DEFAULT_WIDER`, `DEFAULT_RANGES`) and `utils/estimators.ts`.

## Evidence tiers

| Tier | Meaning | How to use the number |
|---|---|---|
| **Evidence-based** | The effect and the money value both come from published sources for this kind of setting. | Can sit beside the headline total with the usual caveats. |
| **Illustrative** | One of the two is transferred from another setting or outcome (for example, a US cost per case, or rich-country returns to skills). | Order of magnitude; quote with the transfer stated. |
| **Hypothetical** | Assumption-driven, because no study has measured the effect or its value. | Shows what the benefit could be worth if the assumptions hold, and sets a research question. Not a finding. |

Quick selections in the app: none, evidence-based only, plus illustrative, or everything.

## Common building blocks

These come from the core model, so each quantity has one source:

- **Value of a healthy year** = `macro.dalyValueMultiple` (1, range 0.5–3) × GDP per person. This is the same value the "healthy years lost" mortality method uses: the usual cost-effectiveness convention, and conservative for LDCs.
- **Lifetime earnings** = present value at birth of a working life's earnings (ages 15–55), using the wage proxy, 1.5% real wage growth and the model's discount rate. This is the same calculation as the child growth line.
- **Routes.** Each item scales with the part of the programme that delivers it:
  - *household health gain*: reach × improved × performance (worms, cognition, antibiotics);
  - *people reached with any toilet*: reach × performance. Privacy needs a toilet, not necessarily an improved one (privacy, dignity, menstrual health, safety, schooling, water treatment);
  - *community effect*: the coverage dose-response (anaemia, community protection).
- **Loss view and programme view.** The results panel shows the value if everyone gained the benchmark sanitation. In the benefit-cost, items switched on are counted for the programme as specified, so a programme reaching half the people gets about half.
- **Income transfer.** Money values taken from one country are moved to another either as a share of GDP per person (income elasticity 1), or, for the US cost of violence, with elasticity 1.5, as the model does for the value of a statistical life (Robinson et al. 2019).

## What varies by country (cost drivers)

Every item is computed from the country's own data where an open source exists, fetched live from the World Bank API (and WHO's 2026 burden estimates bundled in the app). Where no API carries a country figure, a global assumption is used and the source badge in Inputs, section 10, says so. Each line in the app has a "What varies by country" note with the same information.

| Item | Country data (source) | Global assumptions |
|---|---|---|
| Worms | WHO worm DALYs (WHO 2026); people without basic sanitation (JMP via World Bank); GDP per person | 14% reduction |
| Anaemia | Child anaemia prevalence (SH.ANM.CHLD.ZS); under-5s; community coverage today (JMP); GDP per person | Disability weight; 10% reduction |
| Cognition | Births (SP.DYN.CBRT.IN); people without basic sanitation; lifetime earnings from GDP per person | Ability gain; persistence; return per SD |
| Antibiotics | Diarrhoea episodes avoided (WHO burden) | Share given antibiotics; cost per dose (global by nature) |
| Privacy (what households pay) | People without basic sanitation; GDP per person | 0.04% of GDP per person |
| Dignity (quality-of-life index) | Open defecation, unimproved and shared shares (JMP service ladder); GDP per person | Index scores; weight of full deprivation |
| Menstrual health | **Women aged 15–49** (SP.POP.TOTL.FE.ZS × SP.POP.1564.FE.ZS × 0.82); people without basic sanitation; GDP per person | Days a year; extra weight |
| Safety | Women 15–49; open defecation; **level of violence against women** (SG.VAW.1549.ZS); GDP per person (cost per case, elasticity 1.5) | Odds ratio; US cost per case |
| Schooling | Births; people without basic sanitation; lifetime earnings; **girls' lower secondary completion** (SE.SEC.CMPT.LO.FE.ZS) | Return per year of school |
| Community protection | Diarrhoea cases (WHO); community coverage; treatment costs (WHO-CHOICE); wages | 10% extra reduction |
| Water treatment | People without safely managed sanitation (JMP); GDP per person | 0.5% of GDP per person; 50% avoided |
| Cleaner neighbourhood | Population; community coverage; GDP per person | 0.2% of GDP per person |

The three drivers in bold were added in v3.2.0:
- **Women aged 15–49** = female share of the population × share of women aged 15–64 × 82% (the share of 15–64-year-old women under 50 in young populations, UN age structures). Before v3.2.0 this was derived from the share of children alone. Available for all 44 LDCs.
- **Violence against women.** No API carries non-partner sexual violence by country, so the past-year rate of partner violence (DHS-type surveys, 31 of 44 LDCs) is used as a proxy for the general level of violence. Yearly non-partner rate = 0.5% × country value ÷ LDC median (24.3%), kept within 0.25–2.5 times. DR Congo 36.8% → 0.76% a year; Nepal 11.2% (2016) → 0.23%. This proxy is a judgement: Jadhav et al. found partner violence unrelated to open defecation, so it scales how common violence is, not the toilet effect.
- **Girls' lower secondary completion** (41 of 44 LDCs). There is more room for a toilet to keep girls in school where many leave early. Extra years = 0.1 × share of girls not completing ÷ LDC median (52.9%), kept within 0.2–1.8 times; completion above 100% (over-age pupils) is read as 100%. Niger (12%) gets 0.16 years, Nepal (101%) 0.02.

Survey series are measured only every 5–10 years, so these two are fetched back to 2000 (the core indicators use 2015 onwards). The year of each survey is shown in its source badge. Countries without one use the LDC median value.

## The items

### 1. Intestinal worms (evidence-based)
- **Formula:** WHO healthy years lost to soil-transmitted helminths × share of that burden falling on people without basic sanitation × reduction with sanitation × household health gain × value of a healthy year.
- **Data:** WHO 2026 publishes worm DALYs per country (2000–2023) and attributes all of them to unsafe WASH. Extracted to `data/whoBurden.json` (`sthDalys`, `sthDeaths`) by `scripts/build-who-burden.py`. Malawi 4,753 DALYs; DR Congo 189,697; all LDCs about 765,000, about 7% of the sanitation diarrhoea DALYs.
- **Reduction:** 14% (Cochrane review of WASH trials, OR 0.86, 0.74–1.01; Garn et al. 2022). This is used as an upper bound for sanitation alone. The range runs to 34%, the observational sanitation estimate (OR 0.66; Strunz et al. 2014).
- **Burden share:** people with sanitation still carry some worm burden. The share on people without it = w / (w + (1 − w) × 0.66), where w is the share without basic sanitation.
- **Double counting:** WHO worm DALYs include worm-related anaemia. Switching on both worms and anaemia is flagged. Worm deaths are few and are not in the child-death line. Deworming costs are not counted as savings.
- **Research:** sanitation-only trials measuring reinfection after deworming in LDCs.

### 2. Child anaemia (hypothetical)
- **Formula:** children aged 6–59 months (90% of under-5s) × anaemia prevalence × average disability weight × reduction at full community coverage × community effect achieved × value of a healthy year.
- **Data:** anaemia prevalence is the World Bank/WHO modelled series (SH.ANM.CHLD.ZS; Malawi 55% in 2019), with 50% if missing. The disability weight is 0.035: GBD weights for mild, moderate and severe anaemia (0.004, 0.052, 0.149), mixed in typical LDC proportions.
- **Reduction:** 10% at full coverage (range 0–27%). This is a midpoint between the trials (SHINE and WASH Benefits found no clear effect; Humphrey et al. 2019, Stewart et al. 2019) and the observational estimate for fully covered communities (aOR 0.73; Larsen et al. 2017).
- **Double counting:** overlaps with worm-related anaemia and with growth. Cognitive effects of anaemia are not valued.
- **Research:** trials of community-wide sanitation measuring haemoglobin.

### 3. Child cognition (illustrative)
- **Formula:** births a year in households reached × ability gain × share lasting into adulthood × earnings gain per SD × lifetime earnings.
- **Ability gain:** 0.12 SD (0.01–0.23). This is general ability at age 7 in the sanitation arm of WASH Benefits Bangladesh (Tofail et al. 2025). It is one trial, with 69% follow-up and no adjustment for multiple outcomes.
- **Persistence:** 50%. Early-childhood test-score gains often fade.
- **Earnings:** 10% per SD. Hanushek et al. (2015) find about 18% per SD of numeracy in mostly rich countries; returns are lower and less certain in low-income labour markets. The result is 0.12 × 0.5 × 10% = 0.6% of lifetime earnings per child reached, not 12%.
- **Double counting:** the trial found no growth effect, so this gain did not run through height and is not part of the stunting penalty. Schooling is not added on top (flagged).
- **Research:** follow-up of the WASH Benefits and SHINE children into adolescence; replication elsewhere.

### 4. Antibiotic resistance (illustrative)
- **Formula:** diarrhoea episodes avoided × share treated with antibiotics (30%) × doses per course (7) × resistance cost per dose (US$0.40, range 0.10–0.70).
- **Reasoning:** each course adds to resistance. Shrestha et al. (2018) give the only per-dose cost estimates (Thailand, US$0.1–0.7 by drug class). Antibiotic treatment of child diarrhoea is common in LDCs (Lewnard et al. 2020; DHS surveys give country shares, which would replace the 30%). The cost is not transferred by income, because resistance is a shared, partly global cost, like carbon.
- **Double counting:** drug costs are already in health care; this line is only the resistance externality.

### 5. Privacy and dignity: what households pay (evidence-based)
- **Formula:** people gaining a toilet × 0.04% of GDP per person a year (range 0.02–0.08%).
- **Derivation (revealed preference, a floor):**
  - In a randomised pricing trial in rural Cambodia, households paid on average about US$30 for a latrine without credit and US$52 with credit (BenYishay et al. 2017); about US$40 is used.
  - Privacy, safety and dignity make up about half of the reasons latrine owners give (Nancy et al. 2024, Tamil Nadu: safety 20%, dignity/status 20%, privacy 19% of owners). Convenience (partly time, counted elsewhere) and disease are excluded, and 45% is used. Jenkins & Curtis (2005) found adoption was driven by prestige, comfort and safety rather than health.
  - US$40 × 45% over a 10-year life at 3%, for 5 people, is about US$0.42 per person a year, 0.04% of Cambodia's GDP per person. That share is applied to each country's GDP per person.
- **Why a floor:** credit constraints hold payments below value (WTP rose by 70% with credit), and the public part (neighbours no longer exposed) is not in what a household pays.
- **Double counting:** only the non-health, non-time share is used. Replaced by the quality-of-life method when both are on.
- **Research:** choice experiments with a price attribute that value privacy and safety directly, in LDCs.

### 6. Dignity and wellbeing: quality-of-life index (hypothetical)
- **Formula:** people × gain on the SanQoL-5 index by starting point × 0.81 (non-health share of the index) × disability-weight equivalent of complete sanitation deprivation (0.03) × value of a healthy year.
- **The index (measured):** SanQoL-5 scores privacy, shame, safety, disgust and disease worry, with weights from a choice experiment (Katana et al. 2025, Mozambique), and it is validated across six countries (Akter et al. 2025).
  - Mean scores: open defecation 0.30, unimproved 0.45, shared 0.60, at least basic 0.70.
  - Gains to basic: 0.40, 0.25 and 0.10 for those three starting points.
  - The disease item, about 19% of the index, is removed because health is counted elsewhere.
- **The value (assumed):** the index has never been converted to money. Living with complete deprivation (index 0: always disgust, fear and shame, no privacy) is weighted like mild anxiety, GBD disability weight 0.030 (range 0.01–0.06). The qualitative evidence ties poor sanitation to stress, fear and shame (Sclar et al. 2018; Caruso et al. 2018). This line also covers the mental-health side of poor sanitation.
- **Scale check:**
  - Malawi: about US$2.80 a year per person without basic sanitation, against US$0.25 revealed by what households pay (about 11 times more). The gap shows how much the floor may understate, or how far the assumption may overstate.
  - This is the largest optional line (about 90% of the core loss in Malawi, Eritrea and DR Congo).
- **Double counting:** replaces the what-households-pay line. Safety and menstrual lines value specific harms not captured by the daily index; switching them on together is flagged as partial overlap.
- **Research:** a choice experiment with a price attribute alongside SanQoL, or a study linking SanQoL to life satisfaction (WELLBY), would convert the index to money.

### 7. Menstrual health (hypothetical)
- **Formula:** women aged 15–49 without a basic toilet × menstruation days (60 a year) ÷ 365 × extra disability-weight equivalent on those days (0.02, range 0.005–0.05) × value of a healthy year.
- **Women 15–49:** female share of the population × share of women aged 15–64 × about 82% under 50 in young populations (World Bank female age structure). Malawi 23.8%, Niger 20.3%, Bangladesh 27.8%.
- **Reasoning:** women describe managing menstruation without a private place as the most stressful sanitation task (Sahoo et al. 2015; Hennegan et al. 2019). No study measures how much a household toilet changes it, so the extra burden on those days is assumed to be two-thirds of the mild-anxiety weight, on top of the daily loss.
- **Research:** measure menstrual-practice wellbeing (e.g. the MPNS-36 scale) before and after household toilets.

### 8. Safety of women and girls (illustrative)
- **Formula:** women aged 15–49 who defecate in the open × yearly rate of non-partner sexual violence × share attributable to open defecation × cost per case.
- **Rate:** 0.5% a year in a typical LDC (range 0.15–1.5%). Lifetime non-partner sexual violence in LDCs is about 5% (WHO; Sardinha et al. 2024). Surveys report 0.1–0.2% a year in India but under-report heavily. Since v3.2.0 the rate is scaled by the country's past-year partner violence relative to the LDC median (see "What varies by country").
- **Attributable share:** 1 − 1/2.25 = 56%. Women practising open defecation had 2.25 times the odds of non-partner sexual violence (95% CI 1.13–4.50; India, 75,619 women; Jadhav et al. 2016). Partner violence, used as a placebo outcome, showed no association (OR 1.00), which supports a causal reading. India's toilet campaign cut reported sexual assaults by about 7% per 10 points of coverage (Hossain et al. 2022).
- **Cost per case:** US$240,894 (2008) in the US, including pain and suffering (McCollister et al. 2010). That is 5.0 × US GDP per person, transferred with income elasticity 1.5, so it is small in poor countries (Malawi a few hundred US dollars).
- **Double counting:** the cost includes trauma, so mental-health harms of violence are not added. Only open defecation counts, so the line is zero where almost nobody defecates in the open (Bangladesh).
- **Research:** violence and safety outcomes in sanitation trials; LDC costs per case.

### 9. Girls' schooling (hypothetical)
- **Formula:** girls born each year in households without a basic toilet × extra years of school (0.1 in a typical LDC, range 0–0.27, scaled by the share of girls not completing lower secondary school) × earnings gain per year of school (9.3%) × lifetime earnings.
- **Reasoning:** household toilet subsidies in rural China raised girls' schooling by 0.61 years and boys' by 0.34 (Wang & Zou 2023, a working paper). The girls-minus-boys gap, 0.27 years, is taken as the privacy channel beyond health, and a cautious 0.1 years is used. The return per year is the low-income-country average (Psacharopoulos & Patrinos 2018). The better-known evidence is about toilets at school (Adukia 2017) and is not used.
- **Double counting:** the health route to schooling is in the growth line, so only the extra effect for girls is counted. Switching on schooling and cognition together is flagged.
- **Research:** attendance and completion of girls in sanitation trials in LDCs.

### 10. Community-wide protection from diarrhoea (hypothetical)
- **Formula:** sanitation-related diarrhoea cases × further reduction at full community coverage (10%, range 0–30%) × community effect achieved × cost per case (treatment and days lost).
- **Reasoning:** the diarrhoea effect used (WHO; Wolf et al. 2022) comes mostly from comparing households. It misses the protection a household gets when its neighbours stop open defecation. Community-wide studies show larger effects on growth and child deaths (Cameron et al. 2022; Sharma Waddington et al. 2023), which are already modelled. Neighbours of subsidised households also invest (Guiteras et al. 2015). The size of the extra protection from diarrhoea is assumed.
- **Double counting:** cases only. Diarrhoea deaths are inside the all-cause child-death line, which already runs through community coverage.
- **Research:** diarrhoea by community coverage in cluster trials, including households without a toilet.

### 11. Household water treatment avoided (hypothetical, safely managed benchmark only)
- **Formula:** people without safely managed sanitation × water costs attributed to poor sanitation (0.5% of GDP per person) × share avoided (50%, range 0–100%).
- **Reasoning:** the World Bank Economics of Sanitation Initiative in Southeast Asia counted household spending on treating, boiling, buying and hauling water as a cost of poor sanitation (Hutton et al. 2008).
  - The figures were US$3.4–10.8 per person a year in 2005, about 0.3–2% of GDP per person (median about 0.5%), about a quarter of all economic losses.
  - A share was attributed to sanitation using the domestic share of water pollution (33–65%).
  - The study assumed all of it avoidable in its base case and half in its low case; the low case is used here.
- **Why zero at basic:** pit latrines move excreta underground. Microbes travel up to about 25 m and can reach shallow wells (Graham & Polizzotto 2013), so basic sanitation does not reliably clean water sources.
- **Caveats:**
  - The ESI Africa studies dropped this cost for lack of data.
  - Households treat water for taste, habit and unreliable supply, not only because of contamination.
  - The pollution-share attribution is crude.
  - Large in densely populated, middle-income LDCs: Bangladesh at safely managed about US$690m, more than the core loss.
- **Double counting:** health effects of cleaner water are in the diarrhoea line. Water collection time is not in the access time line.
- **Research:** water-treatment spending and source contamination before and after safely managed sanitation; data for Africa.

### 12. Cleaner neighbourhood: smell, flies, visible faeces (hypothetical, v3.2.0)
- **Formula:** everyone in the community × value of a neighbourhood free of open defecation and open pits (0.2% of GDP per person a year, range 0–0.5%) × community effect achieved.
- **Reasoning:** open defecation and open pits impose smell, flies and the sight of faeces on everyone nearby, including households that already have a toilet. It is a public bad, so no household-level estimate (what a household pays, the quality-of-life index) captures it. The only LDC price signal is a rent premium of about US$2 a month, roughly 2% of household spending, for a sewer connection in Thimphu, Bhutan (Dendup & Tshering 2018). That premium is mostly the household's own convenience, so a tenth of it is taken as the neighbourhood part.
- **Route:** it runs through community coverage, like child deaths and growth, so countries that already have high coverage gain little (Nepal US$0.05 a person a year, Niger US$1.06).
- **Double counting:** disgust about one's own facility is in the quality-of-life index; this line is only the neighbourhood. Switching both on is flagged. Health effects of a cleaner environment are in the child-death and growth lines.
- **Research:** hedonic or choice-experiment studies that separate the neighbourhood value of open-defecation-free status from a household's own toilet.

## Carbon: sign corrected

The environment review found an error in the existing carbon line, which up to v3.0.0 counted methane from everyone without basic sanitation as a loss avoided.
- Open defecation emits about 2.7 kg CO2e a person a year (nitrous oxide only). Non-sewered sanitation emits about 114 kg by the IPCC method (Cheng et al. 2022) and about 80 kg in field measurements of 146 pits and tanks in Senegal, Ethiopia, Uganda and Nepal (Camargo-Valero et al. 2026, preprint).
- So moving people off open defecation onto pits **adds** emissions: about 77 kg per person a year by default (IPCC option 111, range 17–111).
- At the basic benchmark carbon is now a cost: DR Congo about −US$98m a year at US$100/t, and Malawi −US$3m.
- At the safely managed benchmark (v3.6.0; set to zero before) the result depends on how the service is run. Field measurements show open pits emit 32.1 g methane a person a day, lined pits 8.7 and sealed ones 5.8 (Camargo-Valero et al. 2026), and methane rises with time between emptying. A well-run service (sealed, emptied regularly, treatment that does not release methane) is taken to emit 59 kg CO2e a person a year, less than today's pits (80 kg). People defecating in the open still add emissions; people with a pit or tank save some. Across the 44 LDCs that nets to a benefit of about US$0.46bn a year (Bangladesh US$223m), with a cost where open defecation is common (Niger −US$84m). A poorly run service (114 kg, the IPCC level; Kampala shows long storage in sealed tanks and methane escaping at treatment plants dominate, Johnson et al. 2022) gives a cost of about US$4.1bn.
- Carbon stays outside the total by default.

## Looked at and not valued

| Benefit | Why not |
|---|---|
| Fisheries | The ESI oxygen-to-catch method is crude (US$0.1–0.8 per person in Southeast Asia). Little open defecation reaches watercourses, so basic sanitation barely changes it. No LDC data. |
| Land and property values | Hedonic premiums mostly capitalise convenience, time and health, which are already counted. One LDC estimate (Bhutan sewer connections, about US$2 a month; Dendup & Tshering 2018); a tenth of it is used for the neighbourhood item. |
| Resource recovery (biogas, soil conditioner) | Small (about US$0.1 per city resident a year in Kampala, gross; Diener et al. 2014). It offsets faecal sludge costs rather than adding benefit. Unproven at scale. |
| Groundwater | No net benefit at basic (see water treatment). A risk, not a benefit. |
| Schistosomiasis, trachoma | Weak or no sanitation-specific effect estimates. |
| Environmental enteric dysfunction | A mechanism for growth; valuing it would double count. |

## Double counting: rules in the code

- **Privacy WTP and the quality-of-life index** value the same thing two ways. When both are on, WTP is shown but not added.
- **Worms and anaemia:** WHO worm DALYs include worm anaemia. Flagged when both are on.
- **Quality-of-life index with menstrual health or safety:** partly overlapping. Flagged.
- **Cognition and schooling:** both feed earnings. Flagged.
- **Quality-of-life index and cleaner neighbourhood:** the index includes disgust. Flagged.
- **Every health-related line excludes deaths and diarrhoea illness**, which are in the core total. Community protection counts cases only.
- **Cognition and schooling** are counted in the "GDP and earnings" perspective; the other wider items count only in welfare.

## Uncertainty

Each item switched on adds its main parameter to the Monte Carlo and the tornado, with the ranges above (`DEFAULT_RANGES` in `constants.ts`). Hypothetical items have wide ranges that include zero where the evidence allows no effect.

## Results for the LDCs

All 44 LDCs, basic benchmark, reference scenario, latest World Bank data (v3.5.0, generated with the app's own model, constant 2025 US$). Each item is switched on by itself. Core loss: US$4.07bn a year (US$4.76bn before v3.5.0 cut the shared-toilet time from 5 to 2 minutes a day); group benefit-cost ratio 0.67 (Σ PV benefits ÷ Σ PV costs). Time lost is about half the core loss (US$2.0bn). Carbon, shown separately, is a cost of about US$1.3bn a year at US$100/t.

| Benefit | Tier | Value a year, all LDCs (US$ million) | % of core loss | Group benefit-cost with it added |
|---|---|---|---|---|
| Intestinal worms | Evidence-based | 81 | 2.0% | 0.68 |
| Privacy and dignity (what households pay) | Evidence-based | 327 | 8.0% | 0.72 |
| Child cognition | Illustrative | 1,601 | 39.3% | 0.93 |
| Antibiotic resistance | Illustrative | 86 | 2.1% | 0.68 |
| Safety of women and girls | Illustrative | 71 | 1.8% | 0.68 |
| Child anaemia | Hypothetical | 155 | 3.8% | 0.69 |
| Dignity and wellbeing (quality-of-life index) | Hypothetical | 4,689 | 115.2% | 1.43 |
| Menstrual health | Hypothetical | 643 | 15.8% | 0.77 |
| Girls' schooling | Hypothetical | 1,367 | 33.6% | 0.89 |
| Community-wide protection from diarrhoea | Hypothetical | 36 | 0.9% | 0.67 |
| Household water treatment avoided | Hypothetical | 0 (basic) | – | 0.67 |
| Cleaner neighbourhood | Hypothetical | 1,016 | 25.0% | 0.83 |

What this shows:
- The two **evidence-based** items add little (the group ratio moves from 0.67 to 0.72 at most).
- What could change the case for sanitation is the items the evidence cannot yet price: dignity and wellbeing, child cognition, girls' schooling and a cleaner neighbourhood. They are also where research would pay off most.
- The quality-of-life value is about 14 times what households reveal they pay for privacy (US$4.7bn against US$0.3bn). Treat it as an upper illustration until the index is valued directly.
- Items overlap (see the rules above), so the rows should not simply be added.

## Research to turn illustrative and hypothetical benefits into evidence (v3.4.0)

Ten of the twelve items are illustrative or hypothetical. Each has a study that would move it up a tier. Priority reflects how much the item could move the LDC results (table above) and how cheaply it could be measured. The same text is in the Evidence tab (`RESEARCH` in `utils/wider.ts`).

| Benefit | Tier | Priority | Question and study | Result that would upgrade it |
|---|---|---|---|---|
| Dignity and wellbeing | Hypothetical | High (115% of core loss; 11–14× revealed WTP) | What is a SanQoL-5 point worth? Add a choice experiment with a price attribute, or a life-satisfaction question, to SanQoL-5 surveys before and after toilets, in three LDCs. | A published money or wellbeing (WELLBY) value per index point from LDC samples replaces the assumed disability weight. |
| Child cognition | Illustrative | High (39%) | Does early-childhood sanitation raise adult skills and earnings? Follow WASH Benefits and SHINE children into adolescence; add child development tests to a community-wide trial elsewhere. Pre-register, adjust for multiple outcomes, ≥80% follow-up. | The ability gain replicated in a second setting, plus a low-income return per SD (e.g. World Bank STEP surveys). |
| Girls' schooling | Hypothetical | High (34%) | Does a home toilet keep girls in school longer in LDCs? Attendance, progression and completion by sex in trials or staggered rollouts (difference-in-differences). | An LDC estimate of extra school years for girls replaces the transfer from rural China. |
| Cleaner neighbourhood | Hypothetical | High (25%) | What is an ODF neighbourhood worth, including to households that already have a toilet? Hedonic rent studies around ODF certification, or a choice experiment separating neighbourhood status from the household's own toilet. | A measured neighbourhood value replaces the assumed tenth of the Bhutan sewer premium. |
| Menstrual health | Hypothetical | Medium (15.8%) | How much does a private toilet improve managing menstruation? MPNS-36 (or similar) before and after toilets, valued with the same choice experiment as SanQoL. | A measured change and its value replace the assumed extra weight on menstruation days. |
| Safety of women and girls | Illustrative | Medium (1.8%, but central to policy) | Does a household toilet reduce sexual violence and harassment? Violence modules with WHO ethical safeguards in sanitation trials or rollout evaluations. | An intervention effect (not a cross-section) and an LMIC cost per case replace the Indian association and the US cost transfer. |
| Household water treatment avoided | Hypothetical | Medium (0 at basic; more than the core loss in Bangladesh at safely managed) | Does safely managed sanitation cut household spending on treating, boiling or buying water? Spending surveys and source testing before and after sewer or FSM services in African and South Asian cities. | Measured savings in LDC cities replace Southeast Asian figures from 2008. |
| Child anaemia | Hypothetical | Lower (3.8%) | Does community-wide sanitation reduce anaemia? Haemoglobin in community-wide trials, analysed by coverage. | A trial effect at high coverage replaces the midpoint between null trials and an observational estimate. |
| Antibiotic resistance | Illustrative | Lower (2.1%) | How many antibiotic courses does sanitation avert, and what does each cost in resistance in low-income settings? Antibiotic use in diarrhoea trials; DHS country data; low-income resistance cost per dose. | Country antibiotic shares and a low-income resistance cost replace the 30% assumption and the Thai estimates. |
| Community-wide protection | Hypothetical | Lower (0.9%) | How much extra protection does a household get when neighbours stop open defecation? Spillover analysis in cluster trials, by coverage. | A measured spillover replaces the assumed 10%; it also tests whether the core household effect is understated. |

Studies that would move several items at once:

- A standard **wider benefits module** for sanitation trials and rollout evaluations: SanQoL-5 with a price attribute, a menstrual-practice scale, safety questions with ethical safeguards, school attendance by sex, antibiotic use and, where blood is drawn, haemoglobin. Cheap to add to studies already in the field.
- Report every outcome **by community coverage**, not only by household access, so community effects and spillovers can be estimated.
- **Long-term follow-up** of existing trial cohorts (WASH Benefits, SHINE, Cameron et al. villages) into adolescence and adulthood.
- **LDC valuation studies** for values the model transfers from rich countries: time, costs of violence, returns to skills.
- Publish effect sizes with confidence intervals, coverage before and after, and setting, so they can replace the assumptions here directly.

## Sources

All studies, with links to the documents (DOI or report page), designs and caveats, are in `data/evidenceRegistry.json` and [EVIDENCE.md](EVIDENCE.md). In the app, every source name in the Evidence tab and in the chart detail panels opens the document.
