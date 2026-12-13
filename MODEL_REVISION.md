# Revision of the sanitation economic benefit model (v3.0.0)

December 2026. This document records what changed in version 3, why, and what it does to the results. The model is the same code in the app (washways.org/sanitation-model) and in the batch script for all Least Developed Countries.

- Evidence and parameters: [EVIDENCE.md](EVIDENCE.md) (generated from `data/evidenceRegistry.json`; registry version 3.1.0 adds the wider-benefit and carbon studies)
- v3.1.0 addendum: optional money values for wider and intangible benefits, and the carbon sign correction: [WIDER_BENEFITS.md](WIDER_BENEFITS.md). Neither changes the default total or the results below.
- Every default, source and strength rating: [ASSUMPTIONS.md](ASSUMPTIONS.md)
- Results for all LDCs, regions and totals, sensitivity and comparison with v2.1.0: [results/LDC_RESULTS.md](results/LDC_RESULTS.md); country data in `results/ldc-country-inputs.csv` and `results/ldc-results.csv`

The aim was not to raise the estimated return. It was to make the assessment defensible: each effect applied through the route the evidence supports, unfavourable studies kept, and uncertainty shown.

## 1. How the evidence is read

**The null household trials are kept.** WASH Benefits Bangladesh and Kenya and SHINE Zimbabwe found no effect of household sanitation (or household WASH) on linear growth. Odisha and Madhya Pradesh found little effect on diarrhoea or growth where use or coverage stayed low. MapSan found no clear effect of shared urban toilets. The Cochrane review finds no effect on all-cause mortality (RR 0.99). None of these is excluded: they set the conservative scenario (no effect on deaths or growth) and the lower ends of the uncertainty ranges.

**They are not generalised beyond what they tested.** They tested household-level provision in communities where many neighbours still lacked safe sanitation. They did not test community-wide coverage, elimination of open defecation, sewerage or safely managed sanitation. For those, the evidence is:
- community-wide sanitation and growth: Pickering et al. 2015 (Mali, HAZ +0.18), Cameron et al. 2022 (four countries; +0.30 SD at ≥50% coverage; +0.43 SD zero to full coverage, IV);
- community-wide sanitation and child mortality: Sharma Waddington et al. 2023 (community-wide OR 0.79, household 1.07); Chakrabarti et al. 2024 (India, quasi-experimental);
- sewer connection: Wolf et al. 2022 (RR 0.53 vs 0.79 for basic without sewer).

**Three kinds of uncertainty are distinguished** in the registry: *demonstrated null* (household provision and growth); *uncertain effect* (community-wide mortality: interval includes harm in one review, excludes no effect in another); *absence of evidence* (safely managed onsite sanitation beyond basic, AMR, institutional sanitation). Absence of evidence is modelled as a stated assumption with a wide range, not as zero and not as the sewer effect.

**Observational evidence is labelled and not used as a causal parameter** (the 2026 stunting review, OR 0.71; community sanitation and anaemia, aOR 0.73). Odds ratios are converted to risk ratios using the country's baseline risk. SD effects are converted to stunting prevalence through the height distribution, never read as a percentage of income. Global benefit-cost ratios (Hutton 2013: 5.5; WHO 2026: about 14 for climate-resilient basic sanitation) are benchmarks only.

## 2. Causal framework

```
Programme ─► what is achieved ─► routes ─► valuation ─► perspectives
             reach, improved,     household: diarrhoea illness and deaths (people reached)
             use, functioning,    community: all-cause child deaths, child growth (community coverage,
             water, containment,             dose-response, reaches households that already had a toilet)
             treatment            time: open defecation and shared toilets (people reached)
                                  not valued: enteric infection, cognition, anaemia, AMR, dignity, environment
```

- **Household route.** WHO 2026 country burden × share removed at the benchmark × (reach × share improved × performance) × scenario multiplier. Performance = use × functioning × water reliability for flush systems, relative to trial conditions (85% use, 90% functioning), capped at 1.
- **Community route.** Effect at full coverage × [f(coverage after × performance) − f(coverage before × performance)], averaged over communities. Coverage counts improved facilities only (basic or shared); unimproved latrines end open defecation but are treated as unsafe, as in WHO's burden model.
- **Community coverage is not national coverage.** With no subnational data, coverage is spread across communities with a beta distribution around the national figure (moderate by default; none or wide as alternatives). Each community gains from its own starting point. With a threshold this matters: a country at 60% has many communities below 50% and many above 75%.
- **Dose-response shapes** (compared in every run): threshold (no effect below 50%, full from 75%; Cameron et al.), S-curve (default; logistic centred at 50%), linear, concave. The threshold is one evidence-informed shape, not assumed universal.
- **Not all child development benefits are routed through diarrhoea or stunting**: all-cause child mortality is a separate community route; cognition, anaemia and helminths are recorded as separate (unmonetised) outcomes.

## 3. Intervention types

| Type | How it is modelled |
|---|---|
| Ending open defecation | Delivery "community-wide ODF": 90% reached, 60% of facilities improved; ends OD time; only improved facilities count for health and coverage |
| Unimproved to basic | Basic benchmark; new latrines or slab upgrades (JMP ladder); household diarrhoea effect plus community effects |
| Basic to safely managed onsite | Safely managed benchmark with 0% sewer; emptying and treatment costs (US$7.58 per person a year); extra health benefit = 50% (0–100%) of a sewer's, an assumption |
| Sewer-connected | Safely managed benchmark with 100% sewer; WHO burden against sewered basic (RR 0.53) |
| Faecal sludge collection, treatment, disposal | Part of safely managed onsite: running cost, containment through functioning |
| Institutional sanitation | Registry only: no population-level effect sizes |
| Climate-resilient infrastructure | Option: +10% building cost, +5 points functioning (exploratory) |

Effect estimates are not carried across types: household trials set the household effect, community-wide studies the community effects, sewer estimates only sewer connections.

## 4. Scenarios

Modelling scenarios set out in the revision brief, not pooled causal estimates.

| Effect | Conservative | Reference | Higher impact | Coverage threshold |
|---|---|---|---|---|
| Diarrhoea reduction, basic sanitation | 5% | 14% | 24% | 14% |
| Diarrhoea deaths | none | 14% | 24% | 14% |
| All-cause child deaths, zero to full coverage | 0% | −10% | −21% | −10% |
| Child height-for-age, zero to full coverage | 0 | +0.10 SD | +0.18 SD | +0.30 SD |

WHO's burden implies a 21% diarrhoea reduction with basic sanitation (RR 0.79), so the multiplier on the WHO figure = reduction ÷ 21%. The reference scenario is the app's default.

## 5. Preventing double counting

- One pooled estimate sets each parameter; individual trials inside it (Pickering in Cameron and Sharma Waddington; Patil in Cameron) are not added to it.
- Community effects are added to household diarrhoea effects only where they are distinct: all-cause child deaths are counted only above the diarrhoea deaths already counted (counted = max(diarrhoea, all-cause), never the sum).
- Deaths are valued one way at a time (human capital by default, VSL or DALYs as alternatives); DALYs, VSL and lost output are never summed. Growth is valued only for surviving children.
- Severe and persistent diarrhoea and dysentery are subcategories of the diarrhoea cases, not extra cases.
- Intermediate mechanisms (environmental enteric dysfunction, Giardia) are not valued separately; cognition is not valued on top of the stunting earnings penalty.
- Perspectives (households, government, GDP, welfare) are overlapping views of the same benefits and are never added.

## 6. Valuation

- **Stunting:** p' = Φ(Φ⁻¹(p) − ΔHAZ/σ) with the country's stunting prevalence (JME) and σ = 1.5 (DHS surveys 1.35–1.95). Each year's birth cohort; stunting avoided × 10% lifetime earnings penalty (Galasso & Wagstaff 2019), ages 15–55, real wage growth 1.5%, discounted.
- **Deaths:** human capital by age at death (default), VSL (Robinson et al. 2019) or DALYs × GDP per person.
- **Welfare vs GDP:** the headline (welfare) includes non-market time and, if chosen, VSL or DALY values. The app and results show both: welfare as % of GDP and market output (work days, earnings, lives by lost output) as % of GDP. Neither is a forecast of measured GDP.
- **Who gains:** households (out-of-pocket share of treatment, WHO GHED via World Bank; funerals), government (public share), economy, welfare.
- **Lifecycle costs:** building over 5 years, renewals at end of life (pits 8 years, septic and sewer 20), capital maintenance and operating costs (Hutton & Varughese 2016), emptying and treatment for onsite safely managed, residual value credited, 20-year period. Behaviour change and programme delivery are included in the unit costs (software 10–20%).

## 7. Standardisation across LDCs

- **Country list:** `data/ldcList.json`, UN LDC list version 2025-12 (44 countries), with region and status. Lao PDR's graduation (scheduled 24 November 2026) was not confirmed when checked; Bangladesh and Nepal graduate in 2029. Zimbabwe is in the app but not in LDC totals.
- **Sources:** World Bank Open Data, which republishes UN IGME (child mortality), UN WPP (population), JME (stunting), JMP (sanitation) and WHO GHED (health spending); wages are a GDP-based proxy (ILOSTAT earnings are not yet used); WHO 2026 burden annex; WHO-CHOICE; JMP 2025 world file; Hutton & Varughese 2016 unit costs. Same framework, country data.
- **Common conventions:** every country is run with the same programme, period, rollout and scenarios; batch results are converted to constant 2025 US$ with the US GDP deflator and reported at 3%, 5% and 7% discount rates.
- **Flags:** each country's fallback (imputed) inputs and inputs rated weak are listed in `results/ldc-country-inputs.csv`; Eritrea (data year 2016) and South Sudan have the most fallbacks.
- **Aggregates:** regional and LDC ratios are total discounted benefits ÷ total discounted costs, not averages of country ratios.

## 8. Uncertainty

- Four scenarios always reported; conservative keeps zero effects on mortality and growth.
- Probabilistic analysis: triangular draws over published 95% intervals; effect sizes correlated (0.5) because the studies overlap and share mechanisms; ranges include slight harm where intervals allow (child mortality OR 1.12; growth −0.06 SD). The LDC results report, per country, the share of draws in which the benefit-cost ratio exceeds 1; the app shows the 90% range of the loss.
- One-way sensitivity of the headline loss, of each country's ratio (app) and of the LDC ratio (results).

## 9. What changed and its effect (all LDCs, reference scenario, constant 2025 US$)

| Step | Loss a year |
|---|---|
| v2.1.0 | US$3.97bn |
| v3, diarrhoea and time only (14% instead of WHO's implied 21%) | US$3.55bn |
| + child deaths from other causes through community coverage | US$4.34bn |
| + child growth = v3 reference | US$4.76bn |
| v3 conservative / higher impact | US$2.87bn / US$6.65bn |

Benefit-cost, all LDCs: v2.1.0 0.65 (annualised, everyone reached at once); v3 reference 0.78 (lifecycle, discounted), conservative 0.47, higher impact 1.09, coverage threshold 0.91; 1.04 at a 3% discount rate. Asia (1.86), the Pacific (8.25, small) and Haiti (2.39) are above 1; Africa (0.68) is below 1 in the reference scenario, with wide variation (Angola 2.04, Ethiopia 0.29). The largest single benefit everywhere is time saved; community child-death effects add most where coverage is low and child mortality high (Niger, Chad, DR Congo, Ethiopia).

What drives the LDC ratio most: the child mortality effect (0.43–1.17), the discount rate (0.63–1.04), time at shared toilets, the wage used to value time, and the growth effect.

## 10. Limitations

- National data only; the spread of coverage between communities is modelled, not observed. DHS cluster data would improve the community route.
- One multi-country analysis (four trials) supports the coverage threshold; its intention-to-treat growth effects were null in India and Indonesia and positive only in Mali, so the threshold rests on its instrumental-variable analysis.
- The reference mortality (−10%) and growth (+0.10 SD) effects are modelling choices between the null household trials and the community-wide estimates.
- No direct estimate of the health effect of safely managed onsite sanitation beyond basic; emptying costs come from one city.
- The Masset & Sharma Waddington 2025 odds ratio could not be verified from the full text.
- Wages are a GDP-based proxy, and time saved is the largest benefit, so the results are sensitive to it; ILOSTAT earnings and UNESCO schooling data are not yet used.
- Unit costs are extrapolated for many countries (Hutton & Varughese 2016); Ethiopia's and Eritrea's look high.
- Cognition, anaemia, helminths, AMR, dignity and safety, menstrual health and environmental benefits are not valued.
