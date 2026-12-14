# Model assumptions and their evidence

Reviewed 2026-11-26 (v1.6.0); health data and benchmarks revised 2026-12-12 (v2.0.0); causal framework, evidence scenarios and lifecycle benefit-cost revised 2026-12-12 (v3.0.0, see [MODEL_REVISION.md](MODEL_REVISION.md) and [EVIDENCE.md](EVIDENCE.md)). Each default is listed with its value, where it comes from, and how solid it is.
**Strong** = recent peer-reviewed or WHO/World Bank figure. **Reasonable** = defensible proxy or convention. **Weak** = little or no direct evidence; treat as illustrative and replace with local data when possible.
Every value can be changed in the Inputs panel, and each input's source badge repeats the note.

## What is being measured
The annual economic loss from people not having a chosen level of sanitation, the **benchmark**:
- **Basic** (default): everyone has at least basic sanitation (a private improved toilet, JMP definition).
- **Safely managed**: everyone also has their excreta treated and disposed of safely, on site or off site (SDG 6.2.1).

### Health losses at each benchmark (v2.0.0)
WHO's 2026 burden estimates (2023 data) measure the sanitation burden against everyone having **basic sanitation connected to a sewer**, the lowest-risk level with evidence. WHO uses three exposure levels with relative risks of diarrhoea from the meta-regression of Wolf et al. (2022): 1 for limited, unimproved or no sanitation; **0.79 (95% CI 0.61–1.03)** for basic sanitation without a sewer; **0.53 (0.30–0.93)** for basic sanitation with a sewer. WHO does not estimate safely managed sanitation separately: on-site sanitation with safe faecal sludge management does not lower the burden in WHO's figures.

- With R = p<sub>none</sub> + 0.79 p<sub>basic, no sewer</sub> + 0.53 p<sub>sewer</sub>, WHO's attributable fraction is (R − 0.53) ÷ R. Using WHO's own coverage estimates from the annex, this formula reproduces WHO's published fractions for 125 countries in 2023 to within 0.016 (mean difference −0.005), which confirms the method.
- Moving everyone without basic sanitation to basic lowers R by 0.21 p<sub>none</sub>, so the **share of WHO's burden that basic sanitation removes** = 0.21 p<sub>none</sub> ÷ (R − 0.53). Malawi 33%, Bangladesh 22%, Niger 40%, Cambodia 16%. This share is applied at the basic benchmark.
- At the safely managed benchmark the full WHO burden is used. This assumes safely managed sanitation achieves the risk of sewered basic sanitation, which WHO cannot confirm with the evidence available.
- The basic-sanitation relative risk is not statistically significant (its interval includes 1.03). The uncertainty range for the basic share therefore runs from 0 to the value with RR 0.61 (Malawi 75%).
- Before v2.0.0 the full WHO burden (2019) was counted against basic sanitation, so the health losses at the basic benchmark were about 2.5–6 times too high (Malawi 3 times).

Access time is the same at both benchmarks; carbon is a cost at basic (v3.1.0) and, at safely managed, a benefit or a cost depending on how many people already have a pit and how well the service is run (v3.6.0, see below). Community effects (child deaths, growth) depend on coverage with improved facilities, so they are the same at both benchmarks.

Since v3.0.0 the WHO-based diarrhoea effect is multiplied by the evidence scenario's factor: WHO's figures imply a 21% reduction with basic sanitation, and the scenarios use 5% / 14% / 24% (factor = reduction ÷ 21%). The same factor applies at the safely managed benchmark.

**Headline total:** health care, days lost to illness, diarrhoea deaths, child deaths from other causes, child growth (future earnings), time lost to open defecation and shared toilets, cholera and funerals.
**Shown separately** (can be added to the total in Inputs): tourism, carbon (a cost at the basic benchmark since v3.1.0). See each section for why.
**Optional wider benefits** (v3.1.0, all off by default): worms, anaemia, cognition, antibiotic resistance, privacy and dignity (what households pay, or a quality-of-life index), menstrual health, safety of women and girls, girls' schooling, community-wide protection from diarrhoea, household water treatment, cleaner neighbourhood (v3.2.0). See WIDER_BENEFITS.md.

## Data sources
### World Bank (by country, analysis year; one request per country)
| Input | Indicator | Notes |
|---|---|---|
| Population | SP.POP.TOTL | |
| GDP per person | NY.GDP.PCAP.CD | |
| Under-5 mortality | SH.DYN.MORT | UN IGME estimates. Baseline risk for the all-cause child deaths pathway (v3.0.0) |
| Health spending paid out of pocket / by government | SH.XPD.OOPC.CH.ZS, SH.XPD.GHED.CH.ZS | WHO Global Health Expenditure Database. Splits treatment savings between households and government (v3.0.0) |
| Birth rate | SP.DYN.CBRT.IN | Used for the under-5 share of the population |
| Children aged 0-14 | SP.POP.0014.TO.ZS | Minus the under-5 share = children aged 5-14 (valued at a lower rate) |
| Health spending per person | SH.XPD.CHEX.PC.CD | Only used where WHO-CHOICE has no estimate |
| Basic sanitation coverage | SH.STA.BASS.ZS, .UR.ZS, .RU.ZS | National, urban and rural; for the carbon calculation |
| Open defecation | SH.STA.ODFC.ZS, .UR.ZS, .RU.ZS | National, urban and rural. SH.STA.ODEF.ZS no longer exists |
| Urban population | SP.URB.TOTL.IN.ZS | Weights the urban and rural figures |
| Official exchange rate | PA.NUS.FCRF | For the analysis year, so local-currency results are in the same year's prices as the US$ results. Today's market rate (open.er-api.com) is used only if the official rate is missing or is for an older currency unit (more than 10× different; e.g. Zimbabwe, Somalia) |
| Stunting | SH.STA.STNT.ZS | UNICEF/WHO/World Bank Joint Malnutrition Estimates (survey-based), most recent value up to the analysis year |
| Deaths from unsafe WASH | SH.STA.WASH.P5 | Only a fallback now; WHO's sanitation-specific estimates are used where they exist |
| Tourism receipts | ST.INT.RCPT.CD | |
| US GDP per person, US GDP deflator | NY.GDP.PCAP.CD, NY.GDP.DEFL.ZS (USA) | For the VSL transfer and to inflate WHO-CHOICE 2010 costs |

### WHO 2026 burden estimates (saved in `data/whoBurden.json` by `scripts/build-who-burden.py`)
Extracted from the web annex of WHO (2026), *Burden of disease from unsafe drinking-water, sanitation and hygiene: levels and trends, 2000–2023* (`WASH_burden_of_disease_2000-2023_web_annex.xlsx`, launch version). Both sexes, 2018–2023; the latest year up to the analysis year is used. 44 of 45 countries; WHO covers only countries with at least 90,000 people, so Tuvalu uses global fallbacks.
| Data | Annex sheet | Notes |
|---|---|---|
| All diarrhoea deaths, all ages and under 5, with 95% interval | Deaths | WHO Global Health Estimates. Scaled to the World Bank population of the analysis year. Malawi 2023: 7,180 (3,608–13,163) |
| Diarrhoea deaths and DALYs attributable to unsafe sanitation, all ages and under 5 | Deaths, DALYs | Malawi 2023: 3,096 deaths. DALYs used for the average age at death |
| Share of diarrhoea attributable to unsafe sanitation, with 95% interval | PAF | Malawi 43% (14–63%), Bangladesh 39%, Niger 46% |
| Basic sanitation, and basic sanitation connected to a sewer | Exposure | WHO's modelled coverage (can differ slightly from JMP). Used for the basic share |

### WHO and WHO-CHOICE (saved in `data/countryEvidence.json` by `scripts/build-evidence.mjs`)
WHO's data service sends no CORS headers, so the browser cannot load it; the figures are saved with the app. Re-run the script to refresh them.
| Data | Source | Notes |
|---|---|---|
| Reported cholera cases | WHO GHO CHOLERA_0000000001 | Average of the last 10 reported years. WHO's series ends about 2016–2017 |
| Cost per outpatient visit (health centre, no beds) and per bed-day (primary hospital), with 95% interval | WHO-CHOICE, Stenberg et al. (2018), WHO 2021 technical document | 2010 international dollars, converted to 2010 US$ with the World Bank PPP factor ÷ official exchange rate (2010). Extracted from the PDF tables into `scripts/data/who-choice-2010-intl-dollars.json`. No estimate for Somalia, South Sudan or Zimbabwe (health-spending proxy used). Djibouti, Liberia and Myanmar have no usable 2010 price level (missing, mixed currencies, or Myanmar's fixed official rate), so the median of the other countries (0.44) is used |

## Health: diarrhoea
| Assumption | Default | Evidence | Rating |
|---|---|---|---|
| **Share of diarrhoea caused by unsafe sanitation** | **WHO country estimate**, 2023 (38% global fallback) | WHO 2026, measured against sewered basic sanitation. Applied to cases, deaths and cholera. Uncertainty range = WHO's 95% interval | Strong |
| **Share of that removed by basic sanitation** (basic benchmark only) | 0.21 p<sub>none</sub> ÷ (R − 0.53) from WHO's coverage figures | Wolf et al. 2022 relative risks, the model WHO uses (see above). Range from the 95% CI of RR 0.79 (0.61–1.03), so 0 at the low end | Reasonable (the relative risk is uncertain) |
| **Diarrhoea deaths** | **WHO country estimate** of all diarrhoea deaths, 2023 | WHO 2026 annex. Fallback (Tuvalu): WASH death rate × 0.74 ÷ 0.69, or 9% of under-5 deaths | Strong |
| Under-5 share of the population | 5 × birth rate, less half of under-5 deaths | Demographic identity | Strong |
| Under-5 episodes per child per year | 3.5 (GDP < US$2,000), 1.5, 0.5 | About 3 episodes per child-year in low-income settings (Fischer Walker et al., Lancet 2013). The World Bank prevalence series is archived | Reasonable |
| Over-5 episodes | 15% of the under-5 rate | No direct source | Weak |
| Treatment seeking | 40–95%, rising with GDP | DHS surveys typically show 40–70% for children in low-income countries | Weak |
| **Outpatient case** | **WHO-CHOICE health-centre visit**, inflated with the US GDP deflator, + US$0.50 for ORS and zinc | WHO-CHOICE excludes drugs; the drug cost is approximate. Malawi: US$1.57. Fallback 10% of health spending per person | Reasonable |
| **Hospital admission** | **3 WHO-CHOICE primary-hospital bed-days** + US$3 for fluids and drugs; 10% of treated cases | 3-day stay and drug cost are assumptions. Malawi: US$15.54 | Reasonable |
| Days lost per case | 2 days at 50% of the wage proxy | Sick person or carer. 50% = adult time value in Radin et al. 2020 | Reasonable |

## Deaths
| Assumption | Default | Evidence | Rating |
|---|---|---|---|
| **Valuation in the total** | **Human capital by age at death** | Present value of GDP per person over the rest of the working life (ages 15–64), discounted to the age at death. Replaces "20 years of GDP per person for every death" | Reasonable |
| Age at death, under 5 | 1 year | Most under-5 diarrhoea deaths are in the first two years | Reasonable |
| **Age at death, 5 and over** | **From WHO DALYs per death** (2023): about 92 − DALYs per death (Malawi 51, Bangladesh 67) | WHO's standard life table has life expectancy at birth of about 92. DALYs include some illness, so the age is slightly understated. Where this gives an age under 15 (Afghanistan, Sudan, Yemen: few deaths over 5, so illness dominates), 45 is used. Deaths after 64 lose no working years | Reasonable |
| Discount rate | 5% | Haacker, Hallett & Atun 2020: at least 5% for low- and lower-middle-income countries. Range 3–7% | Strong |
| **Value of statistical life (shown alongside)** | max(20 × GDP per person, 160 × US GDP per person × (GDP ratio)^1.5) | Robinson, Hammitt & O'Keeffe 2019 reference case. For most LDCs the 20× floor applies (Malawi US$12,700 per death), so VSL is only about 1.7× the human capital value. With elasticity 1.0 it would be 160× income | Strong (as a convention) |
| **Healthy years lost (DALYs, optional, v2.1.0)** | Attributable diarrhoea DALYs × 1 × GDP per person (range 0.5–3) | All diarrhoea DALYs = WHO 2026 sanitation DALYs ÷ sanitation PAF (WHO applies one PAF to all ages), scaled to World Bank population; the benchmark's sanitation share is then applied like deaths. 1 × GDP per person is the middle of the range used in health cost-effectiveness: Woods et al. 2016 suggest thresholds below 1× for low-income countries, the WHO Commission on Macroeconomics and Health (2001) used 1–3×. Counts illness as well as deaths, so it overlaps a little with days lost to illness. Where WHO has no DALYs (Tuvalu), years of life lost are estimated from deaths. Malawi at basic: 60,000 DALYs, US$38m (human capital US$6.6m, VSL US$13m) | Reasonable (a convention, not a market value) |
| Funeral cost | 20% of GDP per person per death | No direct source | Weak |

## Access time
| Assumption | Default | Evidence | Rating |
|---|---|---|---|
| Who is counted | People aged 5+ who defecate in the open, urban and rural separately | JMP urban and rural rates. Under-5s not counted (Radin et al. 2020) | Strong |
| Extra time per person | 10 minutes/day, urban and rural (editable separately) | WSP sector experts: 2.5 days a year, about 10 minutes a day (Hickling & Hutton 2014). Radin et al. 2020: 8 minutes saved per visit (4–12) | Reasonable |
| **Value of time** | **Adults 15+ 50% of the wage, children 5–14 25%** | Radin et al. 2020 (ranges 25–75% and 0–50%). Was 30% for everyone | Reasonable |
| Wage proxy | GDP per person ÷ 2,080 hours × 0.8 | Proxy | Reasonable |
| **Shared toilets (v2.1.0; 2 minutes since v3.5.0)** | People aged 5+ using a toilet shared with other households (JMP "limited", urban and rural, `data/sanitationLadder.json`) lose 2 minutes/day compared with an own toilet (range 0–5; was 5, range 0–10) | Not well measured. Sanitation programmes save about 3 minutes per trip, mostly by ending open defecation (Sharma Waddington et al. 2025, J Int Dev, review of WASH time studies; it notes time at shared toilets is rarely measured), and most shared toilets are near the home, so the saving is set well below open defecation's 10 minutes. At 5 minutes this line was over half the total in Bangladesh, Malawi and Zimbabwe, where many people share; at 2 minutes Malawi's is about US$6m of US$8.7m time lost (US$18m before) | Weak |
| Not in the default total | Safety and dignity, especially for women and girls | Optional tiered lines since v3.1.0 (WIDER_BENEFITS.md); shown as counts in "Beyond the money" | — |

## Not in the default total: "Beyond the money" (v2.1.0, revised v3.1.0)
Shown in the app and the PDF as counts: women and girls without a private, decent toilet (half of everyone without basic sanitation; no sex split in the data), children 5–14 without basic sanitation at home, people sharing a toilet, people defecating in the open, people without safely managed sanitation, and basic coverage. Since v3.1.0 most of these impacts can be added as optional, tiered money values (below and WIDER_BENEFITS.md); they stay out of the default total because their values rest on transferred or assumed numbers. Community-wide protection from child deaths and growth is in the total since v3.0.0; extra protection from diarrhoea is an optional hypothetical line. Fisheries, land values and resource recovery are not valued (weak methods, no LDC data, overlap with time and health).

## Cholera and funerals
| Assumption | Default | Evidence | Rating |
|---|---|---|---|
| Cholera cases | Average of the last 10 years reported to WHO | WHO GHO. Misses recent outbreaks (e.g. Malawi 2022–23): enter national figures if available | Reasonable |
| Cost per case | One hospital admission + 4 lost working days at 50% of the wage | Outbreak response (surveillance, vaccination) not included | Weak |
| Sanitation share | Same as diarrhoea | Cholera spreads mainly through water; the share is an approximation | Weak |

## Community effects: child deaths and child growth (v3.0.0)
In the total since v3.0.0. The household trials (WASH Benefits Bangladesh and Kenya, SHINE) found no growth effect from household sanitation, and that finding is kept: the conservative scenario has no effect on growth or deaths. But those trials did not test community-wide coverage, which community-wide trials (Mali, Cameron et al.'s four-country analysis) and a mortality meta-analysis (Sharma Waddington et al. 2023: community-wide OR 0.79, household 1.07) link to effects. So these effects run through **community coverage**, not through the households reached.
| Assumption | Default | Evidence | Rating |
|---|---|---|---|
| Community coverage today | Improved facilities, own or shared (JMP basic + limited), urban and rural weighted | World Bank / JMP | Strong (national) |
| Coverage across communities | Beta distribution around national coverage, concentration 6 ("moderate"); options: same everywhere, wide (2) | No subnational data; DHS cluster data would replace it | Weak |
| Dose-response | S-curve (logistic centred at 50%); threshold (0 below 50%, full from 75%), linear and concave compared | Cameron et al. 2022 threshold; one analysis | Weak |
| All-cause child deaths, zero to full coverage | Conservative 0, reference −10%, higher −21%, threshold −10% | Modelling scenarios; −21% = Sharma Waddington et al. 2023 community-wide OR 0.79 | Reasonable (higher) / Weak (reference) |
| Deaths counted | All-cause deaths avoided above the diarrhoea under-5 deaths already counted; never the sum | Reconciles all-cause and cause-specific | Strong (method) |
| Odds ratio to risk | RR = OR ÷ (1 − p₀ + p₀·OR) with p₀ = U5MR | Zhang & Yu 1998 | Strong |
| Growth, zero to full coverage | Conservative 0, reference +0.10 SD, higher +0.18 SD, threshold +0.30 SD | Pickering et al. 2015 (+0.18); Cameron et al. 2022 (+0.30 at ≥50% coverage) | Reasonable |
| Height-for-age to stunting | Normal distribution: p' = Φ(Φ⁻¹(p) − Δ/σ), σ = 1.5 (range 1.3–1.75) | Mei & Grummer-Strawn 2007 (DHS SDs 1.35–1.95) | Reasonable |
| Future wage penalty (stunted) | 10% | Galasso & Wagstaff 2019 (7–10%) | Reasonable |
| Cohorts | Each year's birth cohort; survivors only | Standard incidence approach | Reasonable |
| Real wage growth / working life | 1.5% a year; ages 15–55 | Radin et al. 2020; convention | Reasonable |
| Cognition | Not in the default total; optional illustrative line since v3.1.0 (a 0.12 SD gain is not read as a 12% earnings gain; see WIDER_BENEFITS.md) | Tofail et al. 2025 | n/a |

## Shown separately: tourism
| Assumption | Default | Evidence | Rating |
|---|---|---|---|
| Tourism loss | 5% of receipts | No published estimate | Weak |

## Shown separately: carbon (corrected in v3.1.0)
Up to v3.0.0, methane from everyone without basic sanitation was counted as a loss that sanitation would avoid. That had the sign wrong. Open defecation emits little (about 2.7 kg CO2e a person a year, nitrous oxide only) and pit latrines much more (114 kg by the IPCC method, Cheng et al. 2022; about 80 kg measured in 146 pits and tanks, Camargo-Valero et al. 2026). So moving people off open defecation onto pits **adds** emissions: at the basic benchmark carbon is now a cost of the programme (a negative value). Upgrading an unimproved latrine or ending sharing changes emissions little and is not counted at the basic benchmark. **Safely managed benchmark (v3.6.0, was zero):** field measurements show methane depends strongly on how excreta are contained: open pits 32.1 g a person a day, lined 8.7, sealed 5.8 (Camargo-Valero et al. 2026), and more frequent emptying lowers it further. So a well-run safely managed service (sealed containment emptied regularly, or sewers to treatment that does not release methane) emits less than today's pits, though still more than open defecation. Everyone without safely managed sanitation (JMP) is counted: people defecating in the open add (59 − 2.7) kg each, people with a pit or tank save (80 − 59) kg each. The net is a carbon benefit in 28 of 45 countries where most people already have a toilet (Bangladesh about US$223m a year) and a cost where open defecation is common (Niger about −US$84m). A poorly run service (long storage, methane escaping at treatment: Kampala, Johnson et al. 2022) is a cost everywhere; choose it under Inputs, 9. Still not in the total by default: the social cost of carbon is worldwide damage, priced globally while health losses use local incomes.
| Assumption | Default | Evidence | Rating |
|---|---|---|---|
| People counted | People who defecate in the open (JMP), × share reached | Cheng et al. 2022 | Reasonable (sign) |
| Extra emissions, pit vs open defecation | 77 kg CO2e a person a year (measured 80 − 2.7); IPCC option 111; range 17–111 | Camargo-Valero et al. 2026 (preprint); Cheng et al. 2022 | Weak (size) |
| People counted, safely managed (v3.6.0) | Open defecation share, plus people with a toilet but no safely managed service (JMP), × share reached | JMP | Reasonable |
| Emissions under safely managed (v3.6.0) | Well run 59 kg CO2e a person a year (sealed units, 5.8 g methane a day); poorly run 114 (IPCC level for stored sludge); range 30–114 | Camargo-Valero et al. 2026 (preprint); Cheng et al. 2022; Johnson et al. 2022 (Kampala) | Weak |
| Social cost of carbon | US$100/t | Recent central estimates about US$185–190/t (Rennert et al. 2022; US EPA 2023) | Reasonable |

## Wider and intangible benefits (optional, v3.1.0; country drivers v3.2.0)
Twelve benefits that are usually left out are now valued for every country, each off by default, each with an evidence tier (evidence-based, illustrative, hypothetical). Methods, parameters, reasons, double-counting rules and the research agenda: [WIDER_BENEFITS.md](WIDER_BENEFITS.md). Items switched on enter the total, the benefit-cost ratio, the uncertainty analysis and the PDF.

Country data used by the wider benefits (sparse series; they never set the analysis year):

| Assumption | Default | Evidence | Rating |
|---|---|---|---|
| Women aged 15–49 | Female share × women 15–64 share × 82% | World Bank SP.POP.TOTL.FE.ZS, SP.POP.1564.FE.ZS; UN age structures for the 82% | Reasonable |
| Non-partner sexual violence a year | 0.5% × country past-year partner violence ÷ LDC median 24.3% (0.25–2.5×); 0.5% if no survey | World Bank SG.VAW.1549.ZS (31 of 44 LDCs, surveys back to 2000), used as a proxy | Weak |
| Extra school years for girls with a toilet | 0.1 × girls not completing lower secondary ÷ LDC median 52.9% (0.2–1.8×); 0.1 if missing | World Bank SE.SEC.CMPT.LO.FE.ZS (41 of 44 LDCs); Wang & Zou 2023 for the 0.1 | Weak (hypothetical) |
| Cleaner neighbourhood | 0.2% of GDP per person a year for every resident, × community effect | A tenth of the Bhutan sewer rent premium (Dendup & Tshering 2018) | Weak (hypothetical) |

## Benefit-cost: the programme over its life (v3.0.0; sourced costs since v1.7.1)
Since v3.0.0: present values over a 20-year appraisal period at the discount rate. Building is spread evenly over 5 years; facilities are renewed at the end of their life; the value left at the end (straight-line) is credited; upkeep and (safely managed onsite) emptying are paid every year for facilities in service; benefits phase in as facilities are completed. Benefit-cost ratio = PV benefits ÷ PV costs; NPV = PV benefits − PV costs; payback = first year cumulative undiscounted benefits cover cumulative costs. Benefits follow the **programme as specified** (delivery, reach, share improved, use, functioning, water), not the full counterfactual used for the headline loss.

| Assumption | Default | Evidence | Rating |
|---|---|---|---|
| Delivery | Improved basic for everyone (reach 100%, use 85%) | Presets: household latrines (reach 50%, use 80%), community-wide ODF (reach 90%, 60% improved) | Weak (presets) |
| Use and functioning | 85% and 90% = typical of the trials, so no adjustment; lower values scale benefits down | Trial conditions | Weak |
| Climate-resilient design | +10% building cost, +5 points functioning | WHO 2026 (climate-proofing about a tenth of costs, secondary reporting) | Weak (exploratory) |
| Perspectives | Households (out-of-pocket treatment, funerals), government (public health spending), economy (work, earnings, lives by human capital), welfare (total). Overlapping, not added | World Bank SH.XPD.OOPC.CH.ZS, SH.XPD.GHED.CH.ZS | Reasonable |

Before v3.0.0: yearly cost = (build cost × (1 + programme delivery)) × capital recovery factor + upkeep; yearly benefit = the full headline total with everyone reached at once.

Unit costs come from Hutton & Varughese (2016), *The Costs of Meeting the 2030 Sustainable Development Goal Targets on Drinking Water, Sanitation, and Hygiene*, World Bank WSP: table E.1 (capital cost per person served, US$ 2015, hardware + software, by country), table D.1 (technology mix) and table D.2 (life, maintenance, operating costs). Values for the 45 countries are in `data/sanitationUnitCosts.json`, inflated to the analysis year with the US GDP deflator.

| Assumption | Default | Evidence | Rating |
|---|---|---|---|
| People without at least basic sanitation | World Bank (JMP) urban and rural | SH.STA.BASS.UR.ZS / .RU.ZS | Strong |
| Build cost per person, urban | 50% flush toilet to septic tank + 50% pit latrine (Malawi US$104 in 2023 prices) | Hutton & Varughese 2016, tables D.1 and E.1 | Reasonable |
| Build cost per person, rural | 50% pour-flush pit + 50% dry pit (Malawi US$30) | Hutton & Varughese 2016, tables D.1 and E.1 | Reasonable |
| Who needs a new latrine vs an upgrade | People with an unimproved latrine (pit without slab, hanging or bucket latrine) need only an upgrade; people sharing an improved latrine or defecating in the open need a new one. Malawi 2023: 47% of rural and 23% of urban people without basic need only an upgrade | WHO/UNICEF JMP 2025 country estimates (JMP_2025_WLD.xlsx, washdata.org), in `data/sanitationLadder.json` | Strong |
| Upgrade cost | Concrete latrine platform (SanPlat) US$7.51 per household + 20% programme delivery, ÷ 5 people, inflated from 2015 (about US$2.30 per person in 2023) | Peletz et al. 2017 (rural Tanzania, supply cost; plastic platform US$23.28). Household size is an assumption. A low estimate: some unimproved pits need rebuilding | Weak |
| Programme delivery | 0% extra | Already included: the unit costs include software at 10% (urban) and 20% (rural) of hardware (table D.2). The study says software costs are likely underestimated, especially for the last mile | Reasonable |
| Upkeep | Pits: 5% of capital a year operating + 30% capital maintenance once per 8-year life (8.75% a year). Septic tanks: 30% per 20-year life (1.5% a year), no operating cost given. Weighted by capital (Malawi 6.4%) | Hutton & Varughese 2016, table D.2. Septic-tank emptying is left out | Reasonable |
| Lifespan | Pits 8 years, septic tanks 20; urban = capital-weighted average (Malawi 17 years) | Hutton & Varughese 2016, table D.2 | Reasonable |
| Benefits | All losses in the headline total avoided once everyone is reached | Last-mile households cost more to reach | Reasonable |

### Safely managed benchmark (v2.0.0)
Yearly cost = the basic cost above + safe management for everyone without safely managed sanitation: (cost per person × (1 + programme delivery)) × capital recovery factor over its life + upkeep.
| Assumption | Default | Evidence | Rating |
|---|---|---|---|
| People without safely managed sanitation | JMP urban and rural (san_sm_u / san_sm_r), at least the share without basic | JMP 2025 world file, in `data/sanitationLadder.json`. JMP has no estimate for 11 countries (Angola, Burundi, Eritrea, Guinea, Haiti, Liberia, Mauritania, Solomon Islands, South Sudan, Sudan, Timor-Leste) and none for urban Rwanda and Zambia: there the median ratio of safely managed to basic coverage in the other countries is applied to basic coverage | Strong (JMP) / Weak (fallback) |
| Sewer or onsite | Sewer share 50% (the study's baseline mix); 0% = safely managed onsite, 100% = sewerage with treatment | Hutton & Varughese 2016, table D.1 | Reasonable |
| Safe management cost per person, on top of the toilet | Sewer connection with treatment, and onsite faecal sludge management, separately (since v3.0.0) | Hutton & Varughese 2016, table E.1 incremental costs (columns 12–15). Rural is on the high side: many rural pits are safely managed by being covered and left in place. Djibouti's urban FSM cost (US$1,399 in 2015) is an outlier in the source | Reasonable |
| Emptying and treatment running cost (onsite) | US$7.58 per person a year | Dodane et al. 2012 (Dakar); one city | Weak |
| Lifespan | 20 years | Table D.2: sewerage, septic tanks and treatment plants | Reasonable |
| Upkeep | 30% of capital once per 20-year life (1.5% a year) | Table D.2 | Reasonable |
| Health benefit | Sewer: full WHO sanitation burden (basic + sewer). Onsite: basic share + 50% of the extra (modelled; range 0–100%) | No direct estimate for safely managed onsite sanitation | Weak (onsite) |

Caveats: the study extrapolated unit costs from similar countries where it had no data, so treat them as order-of-magnitude. Some country values are odd: Ethiopia's pour-flush latrine is US$329 per person in 2015 (dry pit US$55), and Eritrea's appears to be extrapolated from it, so their ratios (about 0.3) mostly reflect this; DR Congo and Liberia have high urban septic-tank costs. The headline total is conservative (sanitation only, human capital valuation, stunting excluded), so ratios are lower than in published sanitation studies, which include more benefits and value deaths with VSL.

## Uncertainty
- Each uncertain input has a low and high value (`inputs.ranges`): WHO's and WHO-CHOICE's 95% intervals where the country has them, otherwise the defaults in `constants.ts` (each with its basis).
- **What drives the estimate** (tornado chart): the total with one input at a time at each end of its range.
- **All inputs low / high**: every input at the end of its range that lowers / raises the total at once. Deliberately extreme; not the evidence scenarios.
- **Evidence scenarios** (v3.0.0): conservative, reference, higher impact, coverage threshold (see "Community effects"); all are always computed and shown.
- **Monte Carlo**: each input drawn from a triangular distribution over its range. Effect sizes (diarrhoea reduction, child deaths, growth) are drawn with correlation 0.5 (Gaussian copula) because the studies overlap; their ranges come from published 95% intervals and include slight harm where the intervals allow it (child mortality OR up to 1.12, growth down to −0.06 SD). Other inputs independent. The LDC results (`results/LDC_RESULTS.md`) also report, per country, the share of draws in which the benefit-cost ratio exceeds 1.
- Shared links carry any changed inputs as query parameters (e.g. `?access.dailyTimeForODRural=0.25`).

## Comparison with earlier studies
The World Bank Economics of Sanitation Initiative reported larger losses, e.g. about 6.4% of GDP for India (2006) and about 2% for Cambodia, Indonesia, the Philippines and Vietnam combined (Hutton et al. 2008). They attributed 88% of diarrhoea to water, sanitation and hygiene combined (WHO 2004) and also counted water-related costs. This tool counts sanitation only, with WHO's 2026 country estimates (2023 data), so its results are lower.

## Effect of each review (World Bank data, 2023)
| Country | v1.2.0 | v1.3.0 | v1.4.0 | v1.6.0 |
|---|---|---|---|---|
| Malawi | US$211m (1.58%) | US$125m (0.94%) | US$83m (0.62%) | US$54m (0.40%); range US$42–77m |
| Bangladesh | US$2,637m (0.60%) | US$1,161m (0.27%) | US$995m (0.23%) | US$507m (0.12%) |
| Niger | US$341m (2.01%) | US$466m (2.75%) | US$215m (1.27%) | US$199m (1.17%) |

v1.6.0 changes for Malawi: WHO's country share (44%) replaced the global 38%; WHO-CHOICE unit costs replaced the health-spending proxy (outpatient case US$4 → US$1.57); deaths valued by age; adults' time at 50% (days lost to illness went up); stunting and tourism moved out of the total; the 2023 official exchange rate (1,161 kwacha per US$) replaced today's (about 1,745).

v2.0.0 (WHO 2026 data, two benchmarks; headline total, share of GDP, benefit-cost ratio):
| Country | Basic | Safely managed |
|---|---|---|
| Malawi | US$19m (0.14%), ratio 0.3 | US$52m (0.39%), ratio 0.3 |
| Bangladesh | US$57m (0.01%), ratio 0.3 | US$263m (0.06%), ratio 0.3 |
| Niger | US$130m (0.77%), ratio 0.5 | US$195m (1.15%), ratio 0.4 |

The basic headline is now much lower because only the part of the sanitation burden that basic sanitation removes is counted. With the core benefits, the safely managed ratio is below 1 in all countries except Kiribati and Solomon Islands. Its cost leaves out emptying and treatment running costs.

v3.0.0 (basic benchmark, improved basic for everyone, lifecycle benefit-cost; conservative / reference / higher impact). Full results for every LDC, regional and LDC totals: [results/LDC_RESULTS.md](results/LDC_RESULTS.md).
| Country | Loss a year, reference | Benefit-cost |
|---|---|---|
| Malawi | US$33.6m (v2.1.0: US$35.8m) | 0.36 / 0.57 / 0.77 (v2.1.0: 0.61) |
| Bangladesh | US$506m (v2.1.0: US$498m) | 2.44 / 2.75 / 3.07 (v2.1.0: 2.75) |
| Niger | US$194m (v2.1.0: US$144m) | 0.38 / 0.72 / 1.06 (v2.1.0: 0.54) |
| All 44 LDCs | US$4.8bn (v2.1.0: US$4.0bn) | 0.47 / 0.78 / 1.09 (v2.1.0: 0.65) |

Constant 2025 US$. Losses rise most where coverage is low and child mortality high (community effects); the diarrhoea line falls (14% reduction instead of WHO's implied 21%).

## Sources
- WHO (2026). *Burden of disease from unsafe drinking-water, sanitation and hygiene: levels and trends, 2000–2023.* Geneva: WHO. ISBN 978-92-4-012709-8. Web annex (launch version) with country deaths, DALYs, attributable fractions and exposure.
- Wolf J. et al. (2022). Effectiveness of interventions to improve drinking water, sanitation, and handwashing with soap on risk of diarrhoeal disease in children in low-income and middle-income settings: a systematic review and meta-analysis. *Lancet* 400:48–59.
- WHO (2023). *Burden of disease attributable to unsafe drinking-water, sanitation and hygiene: 2019 update.* Used before v2.0.0.
- Wolf J. et al. (2023). Burden of disease attributable to unsafe drinking water, sanitation, and hygiene in domestic settings. *Lancet* 401:2060–71.
- WHO Global Health Observatory. Number of reported cases of cholera (CHOLERA_0000000001).
- Stenberg K. et al. (2018). Econometric estimation of WHO-CHOICE country-specific costs for inpatient and outpatient health service delivery. *Cost Effectiveness and Resource Allocation* 16:11. Tables: WHO (2021), *WHO-CHOICE estimates of cost for inpatient and outpatient health service delivery*.
- Robinson L.A., Hammitt J.K., O'Keeffe L. (2019). Valuing mortality risk reductions in global benefit-cost analysis. *Journal of Benefit-Cost Analysis* 10(S1):15–50.
- Radin M., Jeuland M., Wang H., Whittington D. (2020). Benefit–cost analysis of community-led total sanitation: incorporating results from recent evaluations. *Journal of Benefit-Cost Analysis* 11(3):380–417.
- Hickling S., Hutton G. (2014). *Economic assessment of sanitation interventions.* Water and Sanitation Program, World Bank (as cited by Radin et al. 2020).
- Hutton G. et al. (2008). *Economic impacts of sanitation in Southeast Asia.* Water and Sanitation Program, World Bank.
- WHO/UNICEF Joint Monitoring Programme (2025). Household drinking water, sanitation and hygiene estimates, world file JMP_2025_WLD.xlsx. https://washdata.org/data/household
- Peletz R. et al. (2017). Supply and demand for improved sanitation: results from randomized pricing experiments in rural Tanzania. *Environmental Science & Technology*.
- Hutton G., Varughese M. (2016). *The Costs of Meeting the 2030 Sustainable Development Goal Targets on Drinking Water, Sanitation, and Hygiene.* Water and Sanitation Program technical paper, World Bank. Copy used: https://www.fsmtoolbox.com/assets/pdf/The_costs_of_Meeting_the_2030_SDG_in_WASH.pdf
- Danaei G. et al. (2016). Risk factors for childhood stunting in 137 developing countries. *PLOS Medicine* 13(11):e1002164.
- Pickering A.J. et al. (2019). The WASH Benefits and SHINE trials: interpretation of WASH intervention effects on linear growth and diarrhoea. *Lancet Global Health* 7:e1139–46.
- Haacker M., Hallett T.B., Atun R. (2020). On discount rates for economic evaluations in global health. *Health Policy and Planning*.
- Hoddinott J. et al. (2013). Adult consequences of growth failure in early childhood. *American Journal of Clinical Nutrition*.
- Galasso E., Wagstaff A. (2019). The aggregate income losses from childhood stunting and the returns to a nutrition intervention aimed at reducing stunting. *Economics & Human Biology*.
- Cheng S. et al. (2022). Non-negligible greenhouse gas emissions from non-sewered sanitation systems: a meta-analysis. *Environmental Research* 212:113468.
- Rennert K. et al. (2022). Comprehensive evidence implies a higher social cost of CO2. *Nature*.
- Fischer Walker C.L. et al. (2013). Global burden of childhood pneumonia and diarrhoea. *Lancet*.
