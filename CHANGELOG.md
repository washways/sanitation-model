# Changelog

The version shown in the app's top bar comes from `version` in `package.json`.
When you ship a change: bump that version (patch for fixes, minor for features) and add an entry at the top.
The app reads this file directly, so what is written here is what users see under "What changed".

## v3.7.0 — 2026-12-14
- **Global Comparison opens straight to the chart.** No more "Run" button: the chart and benefit-cost ratios appear in about a second using central estimates, and the 90% ranges are added a few seconds later.
- **Totals at the top of the Global Comparison:** what is lost every year across all the countries (and as a share of their combined GDP), how many people lack sanitation at the chosen level, how many deaths a year it would prevent, and the overall benefit-cost ratio with its range across evidence scenarios and the total cost of reaching everyone. They follow the benchmark and the benefit buttons.

## v3.6.0 — 2026-12-14
- **Carbon at the safely managed benchmark is now calculated, not set to zero.** New field measurements from 146 pits and tanks show methane depends on how excreta are kept: open pits emit about five times as much as sealed ones, and emptying more often lowers it further. A well-run safely managed service (sealed, emptied regularly, treatment that does not release methane) therefore emits less than today's pits, though still more than open defecation. Where most people already have a toilet the carbon line becomes a benefit (Bangladesh about US$223m a year); where open defecation is common it stays a cost (Niger about −US$84m). Across the LDCs: a benefit of about US$0.46bn a year.
- **New choice under Inputs, 9: how the safely managed service is run.** "Poorly run" (long storage in tanks and methane escaping at treatment plants, as measured across Kampala) makes carbon a cost everywhere, about −US$4.1bn across the LDCs. Carbon is still left out of the total unless you switch it on.
- **Carbon, tourism and child growth now sit with the wider benefit buttons** next to the chart (they were only under Inputs on the single-country tab). The carbon button says whether it is a cost or a benefit for the country and benchmark. "Add all" now adds the 12 wider benefits, tourism and carbon together; "remove all" goes back to the standard total. Child growth, part of the standard total, can be taken out the same way. The same buttons are on the Global Comparison tab.
- The carbon source note now shows the emission factor actually used (it showed an old value).

## v3.5.0 — 2026-12-14
- **Time lost revised down.** People who share a toilet with other households are now counted as losing 2 minutes a day compared with having their own, not 5. There is little evidence on time at shared toilets: a 2025 review of WASH time studies found sanitation programmes save about 3 minutes per trip, mostly by ending open defecation, and most shared toilets are close to home. Where many people share (Bangladesh, Malawi, Zimbabwe) the yearly loss falls by a quarter to a half; Malawi goes from about US$32m to US$23m. Open defecation stays at 10 minutes a day. The LDC total falls from US$4.8bn to US$4.1bn a year.
- **The Basic / Safely managed and evidence scenario buttons now sit right above the cost chart** (and in the result card at the top on phones), so you can see the effect as you switch.
- **Evidence scenarios explained more simply:** a single question, "How much do toilets improve health?", four buttons with the total under each, and one sentence on what the selected scenario assumes, with a link to the evidence.
- **Your settings stay when you change country.** Benchmark, scenario, wider benefits, valuation method and any assumption you changed carry over to the next country. Numbers that come from each country's own data (population, wages, coverage) are taken from the new country.

## v3.4.0 — 2026-12-13
- **Global Comparison: add any benefit to every country at once.** The same one-tap buttons as the single-country view (all 12 wider benefits by evidence tier, plus tourism and carbon) now sit above the comparison chart. Switching one re-runs all 45 countries in a few seconds, using each country's own data. The chart gets a segment for the selected wider benefits, tourism and carbon (carbon, a cost at the basic benchmark, is drawn to the left of zero), and the benefit-cost ratios and LDC totals include them.
- **One button adds all 12 wider benefits**, on both the Single Analysis and Global Comparison tabs (tap again to remove them all).
- **Click a bar to see how it is calculated.** In the single-country chart, clicking (or tapping) a bar opens a panel with the method, the reasoning, links to the studies and data behind it, and a link to the item in the Evidence tab. In the Global Comparison, clicking a country opens its breakdown with the same details for every part, including each wider benefit added.
- **Comparison charts redrawn for phones.** Each country is now a row: name and total (with its 90% range) on one line and a full-width bar below, so names are never cut off and the bars use the whole screen. The benefit-cost ratios use the same layout, with the break-even line marked. The benefit buttons fold away behind "Choose" so the chart comes first.
- **Every source links to the document itself.** In the Evidence tab (effect sizes, wider benefits, things not valued) and in the wider benefits panel, each study name opens the paper or report. Links were checked: the WHO 2026 burden link now goes to the report page, the World Bank cost study link (which had stopped working) now goes to the World Bank's own page, and eleven citations were corrected to the papers' actual titles.
- **New: research to turn illustrative and hypothetical benefits into evidence.** The Evidence tab and WIDER_BENEFITS.md now set out, for each of the ten items that are not yet evidence-based, the question, a study design, what to measure, what result would upgrade it, and a priority based on how much it could change the results across the LDCs. Dignity and wellbeing, child cognition, girls' schooling and a cleaner neighbourhood come first. A short list covers studies that would move several items at once, such as a standard wider benefits module for sanitation trials.

## v3.2.0 — 2026-12-13
- **Much faster: country data is stored with the app.** All World Bank data for the 45 countries, the US reference series and exchange rates are downloaded into the app and refreshed automatically every week, so choosing a country no longer waits on the World Bank. The Global Comparison loads in a few seconds instead of fetching 45 countries one batch at a time. The data notice says when the data were downloaded. If something is missing from the stored copy, the app still fetches it live.
- **Wider benefits now differ by country where data allow.** Three global guesses are replaced with World Bank data. Women aged 15–49 come from each country's female age structure. The safety line is scaled by the country's level of violence against women (past-year partner violence from DHS-type surveys, used as a proxy). The girls' schooling line is scaled by how many girls do not finish lower secondary school, so Nepal, where most finish, gets far less than Niger. Survey series reach back to 2000 because surveys are only every 5–10 years; countries without one use the LDC median, and the source badge says so.
- **Every wider benefit now says what drives it.** Expand a line (or see the Evidence tab) for "What varies by country": which numbers are country data, from which source, and which are global assumptions.
- **New hypothetical item: cleaner neighbourhood.** Smell, flies and visible faeces affect everyone nearby, including people who already have a toilet. Valued at 0.2% of GDP per person a year for every resident (range 0–0.5%), scaled by the community coverage achieved. Off by default.
- **On phones the result comes first:** the yearly loss, share of GDP and cost chart now sit at the top, under the country, above the inputs.
- **One-tap wider benefits:** next to the chart (and at the top on phones) each wider benefit is a button grouped by evidence tier; tap to add or remove it, or add a whole tier at once. Each one switched on appears as its own bar in the chart.

## v3.1.0 — 2026-12-13
- **New: money values for the benefits usually left out.** A new panel under the results values 11 wider benefits for every country: intestinal worms, child anaemia, child cognition, antibiotic resistance, privacy and dignity (what households pay, or a quality-of-life index), menstrual health, safety of women and girls, girls' schooling, community-wide protection from diarrhoea, and household water treatment (safely managed only). **None is in the total unless you switch it on.**
- Each carries an evidence tier: **evidence-based** (effect and value both published), **illustrative** (one of them transferred from elsewhere) or **hypothetical** (assumption-driven, with the research question that would settle it). Expand any line for the method, the reasoning, how double counting is avoided and the research needed. Quick buttons switch on each tier.
- Items you switch on count in the total, the benefit-cost ratio, the uncertainty analysis, the CSV and the PDF. Overlapping pairs are flagged. Assumptions are editable under Inputs, 10. Wider and Intangible Benefits. Full write-up: WIDER_BENEFITS.md in the repository.
- **Carbon corrected.** Pit latrines emit more methane than open defecation, so moving people off open defecation adds emissions. At the basic benchmark carbon is now shown as a cost, not a loss avoided (DR Congo about −US$98m a year); at safely managed it is set to zero because the sign is uncertain. Still not in the total by default.
- Evidence tab: new methods table for the wider benefits; the registry now has 56 studies.

## v3.0.0 — 2026-12-12
- **Rebuilt around the scientific evidence.** Each effect now follows the route the evidence supports. Diarrhoea falls for the households a programme reaches. Child deaths from all causes and child growth depend on how much of the **community** is covered, and reach households that already had a toilet. The household trials that found no effect on child growth (WASH Benefits, SHINE) are kept, but no longer taken to rule out community-wide effects, which they did not test.
- **Four evidence scenarios, always shown:** conservative (diarrhoea −5%, no effect on deaths or growth), reference (the default: −14%, child deaths −10%, growth +0.10 SD at full coverage), higher impact (−24%, −21%, +0.18 SD) and coverage threshold (growth +0.30 SD). Pick one above the results; the benefit-cost panel and PDF show all.
- **Child growth is back in the total**, valued by shifting the height-for-age distribution and counting the children no longer stunted. **Child deaths from other causes** are a new line, counted only beyond the diarrhoea deaths already included.
- **New input section "1. Programme and Evidence":** delivery (household latrines, community-wide ODF, improved basic for everyone), people reached, share improved, use, working facilities, water reliability, coverage today, how coverage varies between communities, dose-response shape (S-curve, threshold, linear, concave), sewer or onsite for safely managed, climate-resilient design, appraisal period, and an editable table of effect sizes.
- **Benefit-cost over the programme's life:** building over 5 years, renewals, upkeep, emptying and treatment for safely managed onsite sanitation, value left at the end, over 20 years. Shows net present value, payback, who gains (households, government, economy, welfare), the ratio under each scenario and dose-response shape, and what drives it.
- **New Evidence tab:** causal framework, effect sizes, intervention types, a registry of 25 studies (including the unfavourable ones), benefits not valued in money, and data gaps.
- **Uncertainty:** effect sizes drawn from published confidence intervals, correlated, including slight harm where the intervals allow it.
- **Global Comparison** shows the benefit-cost ratio under each scenario, with LDC and regional totals (total benefits ÷ total costs).
- Share of GDP is shown both as welfare value and as market output.
- Results for all 44 LDCs, regions and totals, in constant 2025 dollars at 3%, 5% and 7%, with a comparison with v2.1.0, are in the repository (results/LDC_RESULTS.md). All LDCs, reference scenario: benefit-cost 0.78 (0.47 conservative, 1.09 higher impact).

## v2.1.0 — 2026-12-12
- **New way to value health losses: healthy years lost (DALYs).** Under 1. Macro, "Mortality Valuation" now offers healthy years lost as well as human capital and the value of a statistical life. It values every year of healthy life lost to diarrhoea from unsafe sanitation, through death or illness (WHO 2026 DALYs), at 1 × GDP per person (editable, range 0.5–3), as health cost-effectiveness studies do. It gives much higher figures for poor countries (Malawi at basic: US$38m, against US$6.6m by human capital). Human capital stays the default; the results always show all three.
- **Time lost at shared toilets.** People who share a toilet with other households (JMP "limited" service) now count in time lost, at 5 minutes a day (editable, 0–10). Malawi: 39% of urban and 24% of rural people share; about US$15m a year.
- **New "Beyond the money" panel** in the results and the PDF: women and girls without a private toilet, school-age children without basic sanitation, people sharing or defecating in the open, people without safely managed sanitation, and why dignity, girls' schooling, community-wide protection, environment and worms are not priced.
- The PDF brief still fits on two pages: the data year is now a short note under Key inputs, and the sensitivity table shows the top four inputs.

## v2.0.0 — 2026-12-12
- **New: compare against basic or safely managed sanitation.** A switch above the results sets the benchmark. "Basic" (the default) shows what is lost because people lack at least basic sanitation. "Safely managed" shows what is lost because excreta are not also treated and disposed of safely. The other total is always shown next to the switch. The same switch is on the comparison page, and the choice carries into the PDF, the CSV and shared links.
- **Health figures now use WHO's 2026 estimates (2023 data)** instead of the 2019 ones: all diarrhoea deaths, deaths and DALYs from unsafe sanitation, and the share of diarrhoea it causes, for 44 countries (WHO does not cover Tuvalu).
- **More accurate basic benchmark.** WHO measures the sanitation burden against everyone having basic sanitation connected to a sewer. Basic sanitation alone removes only part of it (Malawi 33%, Bangladesh 22%, Niger 40%), worked out from WHO's coverage figures and relative risks (Wolf et al. 2022). A new input under 2. Health shows this share. Before, the full burden was counted against basic, so health losses were overstated about 2.5–6 times. The health benefit of basic sanitation without a sewer is uncertain, and the range now includes no benefit.
- **Results change.** Malawi: US$19m a year at basic (was about US$54m), US$52m at safely managed. The benefit-cost ratio of basic sanitation is lower (Malawi 0.3); about 19 of 45 countries are now above 1.
- **Safely managed costs.** Safe emptying and treatment of faecal sludge, or a sewer with treatment, for everyone without safely managed sanitation (JMP), using World Bank country costs (Hutton & Varughese 2016). New inputs under 5. Benefit-Cost. Where JMP has no estimate (13 countries), it is estimated from basic coverage. The study gives no running costs for emptying or treatment, so the safely managed cost is understated.

## v1.9.0 — 2026-12-11
- **Redesigned advocacy brief (PDF).** Page 1 is the story: the country name large in the header, the yearly loss in a highlighted box, the share of GDP and the likely range, where the losses come from, and the benefit-cost result as three figures (return per dollar, upfront investment, payback). Page 2 holds the detail: what drives the estimate, the data year, key inputs and method. It now fits on two pages, figures no longer break across lines, and words are no longer split with hyphens.
- The teal bar under the title is larger.
- WASHways is no longer named in the app header, the start screen, the PDF or link previews. The shared "All WASHways tools" button at the bottom left stays.

## v1.8.1 — 2026-12-11
- Clearer inputs: the United States GDP per person (about US$82,000) is now in its own box under 1. Macro, "Used only for the value of a statistical life", with a note that it is a US reference figure and not this country's income. Its label and source note say the same, and so does the CSV.

## v1.8.0 — 2026-11-27
- **People who already have a latrine are no longer charged for a new one.** Many people without basic sanitation have an unimproved latrine (a pit without a slab). They now need only an upgrade, a concrete latrine slab at about US$2.30 per person (Peletz et al. 2017, rural Tanzania). People who share a latrine or defecate in the open still need a new one. The split comes from the WHO/UNICEF JMP 2025 estimates for each country, urban and rural.
- New inputs under 5. Benefit-Cost: the share needing only an upgrade (urban, rural) and the upgrade cost.
- Results: Malawi's benefit-cost ratio goes from 0.6 to 1.0, Tanzania from 0.6 to 1.25, Uganda from 0.5 to 1.3. 36 of 45 countries are now above 1 (was 26). The ratio still counts only the core, conservative benefits; the comparison chart also shows it with VSL and stunting.

## v1.7.2 — 2026-11-26
- **New benefit-cost chart on the Global Comparison page:** the benefit-cost ratio of basic sanitation for every country, ranked, with the break-even line at 1. Switch between core benefits and wider benefits (deaths at the value of a statistical life, plus stunting), and open a table with each country's yearly cost and benefit.

## v1.7.1 — 2026-11-26
- **The benefit-cost comparison now uses World Bank costs for each country** instead of placeholders: the cost per person of basic sanitation from Hutton & Varughese (2016), *The Costs of Meeting the 2030 SDG Targets on Drinking Water, Sanitation, and Hygiene*. Urban areas use half septic tanks and half pit latrines; rural areas use half pour-flush and half dry pit latrines, as in the study. Costs include promotion and supervision and are inflated from 2015 prices.
- Toilet life, maintenance and running costs also follow the study: 8 years for pit latrines and 20 for septic tanks.
- Results: Malawi US$0.60 back per dollar (was 0.50 with placeholders), Bangladesh 2.1, Niger 0.7. 27 of the 45 countries have a ratio above 1. Ethiopia and Eritrea are very low (0.1 and 0.25) because the study gives them unusually high latrine costs.
- The placeholder warning is gone and the PDF always includes the benefit-cost section.

## v1.7.0 — 2026-11-26
- **New benefit-cost comparison.** Under Inputs → 5. Benefit-Cost, set the cost per person of reaching basic sanitation (urban and rural), its life, programme delivery and upkeep. The results show the upfront investment, the yearly cost, the benefit-cost ratio and the payback period against the yearly losses.
- **The default costs are placeholders, not from a source.** The intended source (Hutton & Varughese 2016, World Bank) couldn't be read automatically. The app warns until you change them, and the PDF only includes the benefit-cost section once real costs are entered.
- With the placeholder costs the ratio is below 1 for most countries, because the loss estimate is deliberately conservative. Treat it as a template to fill with national costs.
- The CSV export includes the benefit-cost inputs and results; changed costs are kept in shared links.

## v1.6.0 — 2026-11-26
A review of the methods from a sanitation economist's point of view. Full details and sources are in ASSUMPTIONS.md.
- **One clear baseline:** the costs are what the country loses because people don't have at least basic sanitation.
- **Country-specific health figures from WHO.** The share of diarrhoea caused by inadequate sanitation, and the deaths it causes, are now WHO's estimates for each country (for example 44% in Malawi) instead of one global figure. Uncertainty ranges use WHO's own intervals.
- **Treatment costs from WHO-CHOICE.** Each country's cost of a health-centre visit and a hospital bed-day (Stenberg et al. 2018) replaces "10% of health spending per person", plus drug costs. For most countries this is lower: about US$1.60 per outpatient case in Malawi instead of about US$4.
- **Deaths valued by age.** Each death is valued at the output lost over the rest of the person's working life, using the age at death (from WHO data). The value of a statistical life (Robinson et al. 2019) is shown alongside, and can be chosen for the total.
- **Stunting and tourism are now shown separately**, like carbon, and can be added back. Large trials found household sanitation did not improve child growth, and there is no published estimate for tourism.
- **Cholera from real case data:** average yearly cases reported to WHO, costed as hospital admissions. Replaces the 0.01% of GDP placeholder.
- **Urban and rural open defecation** are now separate, and time is valued by age (adults at 50% of the wage, children 5–14 at 25%).
- **Exchange rate for the data year.** Local-currency results use the World Bank official rate for the analysis year, not today's rate (Malawi: 1,161 kwacha per US$ instead of about 1,745).
- **New "What drives the estimate" chart** shows which assumptions move the total most, with conservative, central and upper scenarios. It is also in the PDF and CSV.
- **Links carry your changes.** If you change inputs, the address bar updates, so a shared link opens the same scenario.
- The PDF and methodology now explain why results are lower than earlier World Bank studies (which counted water and hygiene too).
- Results change: Malawi goes from US$83m (0.62% of GDP) to US$54m (0.40%), likely range US$42–77m.

## v1.5.0 — 2026-11-25
- **Each country has its own link**, for example washways.org/sanitation-model/kiribati. Opening it goes straight to that country, without the welcome screen. The address bar updates when you pick a country, so you can copy and send it. Link previews (email, WhatsApp, social media) show the country name.
- Names with spaces use hyphens, e.g. /solomon-islands, /dem-rep-congo, /burkina-faso.

## v1.4.0 — 2026-11-25
- **All 44 UN Least Developed Countries are now included.** Added Comoros, Kiribati, Solomon Islands and Tuvalu. Zimbabwe, which is not an LDC, stays in the list. Bangladesh, Lao PDR and Nepal were due to leave the LDC list on 24 November 2026 and are kept.
- **Time lost to open defecation lowered from 30 to 10 minutes per person per day.** The 30 minutes had no source. World Bank sanitation experts put it at 2.5 days a year (about 10 minutes a day), and field studies in India and Ethiopia found 4 to 8 minutes per trip (Radin et al. 2020). Children under 5 are no longer counted, since their time has no wage value. The input is now in minutes.
- Fixed: the cholera response placeholder didn't scale with country size, so it came to 21% of GDP for Tuvalu. It is now 0.01% of GDP, about the same as before for Malawi. It is still a placeholder with no source.
- Results change most where open defecation is common: Niger goes from US$389m (2.3% of GDP) to US$215m (1.3%). Malawi goes from US$88m to US$83m (0.62%).

## v1.3.1 — 2026-11-25
- **Carbon is no longer counted in the total cost.** It had become the largest item for Malawi, which was misleading. Three reasons it doesn't belong in the total: basic pit latrines emit as much methane as unimproved ones (and open defecation emits little), so moving to basic sanitation doesn't remove these emissions; the social cost of carbon is damage to the whole world, not a cost to the country's economy; and it is priced at a global US$100 per tonne while health losses are valued at local incomes.
- The carbon figure is still shown below the cost table and in the PDF, labelled "not in total". It can be added back with "Include carbon in the total" under Inputs → Carbon.
- The country comparison no longer includes carbon.
- Malawi's total goes from US$125m (0.9% of GDP) to US$88m (0.65%); its carbon figure, US$38m, is shown separately.

## v1.3.0 — 2026-11-25
- **Review of every model assumption against current evidence.** The full list, with sources and how solid each one is, is in ASSUMPTIONS.md in the repository.
- **Fixed: diarrhoea was counted as 100% caused by poor sanitation.** When WHO's WASH death data were available, every diarrhoea case and death was treated as caused by sanitation. Now 38% of diarrhoea is attributed to unsafe sanitation alone (WHO 2023: 564,000 of about 1.5 million diarrhoea deaths in 2019). The old 88% fallback was a 2004 figure for water, sanitation and hygiene combined.
- **Fixed: open defecation always showed 5%.** The World Bank indicator code had been retired, so every country fell back to 5%. The app now loads the real figure (for example 2.5% in Malawi, 0% in Bangladesh, 67% in Niger).
- Share of stunting caused by unsafe sanitation lowered from 50% to 16% (Danaei et al. 2016). This is likely an upper bound, since large trials found household WASH did not improve child growth.
- Discount rate lowered from 10% to 5%, the rate recommended for low- and lower-middle-income countries (Haacker et al. 2020).
- The under-5 share of the population is now worked out from each country's birth rate instead of a fixed 15%.
- Source notes now cite their evidence. The cholera response cost is marked as a placeholder with no source.
- Results change: Malawi goes from US$211m (1.6% of GDP) to US$125m (0.9%); Niger rises because its real open-defecation rate is used.

## v1.2.0 — 2026-11-25
- **New rule for the data year.** It is now the latest year with World Bank data for six core annual indicators: population, GDP per capita, health spending per person, under-5 mortality, birth rate and basic sanitation coverage. Before, any single indicator could hold the whole analysis back. Malawi was stuck at 2019 because deaths from unsafe WASH only have a 2019 figure; it now uses 2023. Results change for most countries.
- Survey-based and irregular inputs (stunting, diarrhoea, open defecation, deaths from unsafe WASH, tourism) use their most recent value up to the data year and are listed as "older or missing".
- The app explains the data year in plain language, says which indicator limits it, and shows each core indicator's latest year. It also warns if World Bank data failed to load.
- Redesigned advocacy PDF in the WASHways style. Nothing runs off the page any more, amounts read as "US$211 million", it shows all eight cost categories with bars, a likely range, the data-year explanation and the key inputs with sources.
- The CSV export now includes the data-year explanation.

## v1.1.1 — 2026-11-24
- The splash screen and the mobile cost bar now move up out of the way of the cookie notice, so the Launch button is never hidden behind it.
- More compact splash screen that fits on a laptop screen without scrolling, on a light background so the card stands out.
- Tidier top bar on phones and tablets: buttons show icons only on smaller screens, so the bar takes less space.

## v1.1.0 — 2026-11-24
- New look in line with the other WASHways tools: dark top bar, teal buttons, flat cards and the Hanken Grotesk font.
- Removed the coloured highlight stripes and tints from cards.
- Faster: styles are now built ahead of time instead of being generated in the browser on every page load.
- Faster: the splash screen appears straight away; charts load in the background.
- Faster: the uncertainty (Monte Carlo) simulation runs about ten times quicker and waits until you stop typing before re-running, so inputs no longer lag.
- Added a version number and this changelog ("What changed" in the top bar).

## v1.0.2 — 2026-11-13
- Uses the shared WASHways analytics script with a consent banner, and completes the SEO tags.

## v1.0.1 — 2026-11-12
- The splash screen's Launch button is always visible, however small the screen. Enter or Escape also close it.
- Fixed the source notes under the carbon inputs, which showed up blank.

## v1.0.0 — 2026-03-13
- Indicator years are aligned to one analysis year, with fallbacks shown on each input's source badge.
- Added CSV and advocacy PDF exports.
- Added Zimbabwe.

## v0.1.0 — 2025-12-04
- First release: single-country analysis, global comparison and PDF export.
