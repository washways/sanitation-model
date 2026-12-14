# Sanitation Impact Modeler — notes for Claude

React 19 + Vite 6 + TypeScript single-page app. Tailwind v3 is compiled at build time (`tailwind.config.js`, `postcss.config.js`, `index.css`) — do NOT re-add the Tailwind CDN script, it was the main cause of slow loads. Avoid dynamic class names (`bg-${x}`) since the compiler can't see them.
Repo: github.com/washways/sanitation-model. Work directly on `main`; keep local aligned with `origin/main`.

## Build / check
- `npm ci`, `npm run build`, type check with `npx tsc --noEmit -p .` (the build does NOT type-check — always run tsc too).
- Node is at `C:\Users\jrobertson\Repositories\node-v25.8.1-win-x64` and on PATH for the Bash tool.
- If `npm ci` fails on esbuild's postinstall ("'node' is not recognized"), use `npm ci --ignore-scripts`.
- Large-chunk warning from Vite (PDFExport ~1.5 MB, @react-pdf/renderer) is known and harmless.

## Deploy
- Site is served from the `gh-pages` branch (`npm run deploy` → `gh-pages -d dist`). Other commits to `main` are also pushed by an external "Manager" tool (SEO, analytics, social preview, licence) — always `git fetch` / rebase before pushing.
- No deploy-on-push workflow. Since v3.2.0 `.github/workflows/refresh-data.yml` runs weekly (Mondays 03:00 UTC, or by hand): refreshes the World Bank snapshot, commits it to main if changed, builds and deploys gh-pages.

## World Bank snapshot (v3.2.0)
- `data/worldBankSnapshot.json` (written by `node scripts/build-wb-snapshot.mjs`): every FIELD_INDICATORS series per country keyed by indicator code, US GDP/deflator, open.er-api rates, `fetchedAt`. Loaded by dynamic import in `services/worldBank.ts` (`loadSnapshot`, its own chunk); a country goes live only if it or any indicator code is missing. SSR scripts (results, checks) use it too, so they no longer depend on the API.
- After adding or changing an indicator, re-run the snapshot script, otherwise every country silently falls back to the live API.
- The script keeps last week's entry for a country that fails, treats "a series that had data is now empty" as a failure (API error page), and exits 1. Eritrea has no WB GDP per capita, which is genuine.
- washways.github.io/sanitation-model now 301-redirects to washways.org/sanitation-model; use `curl -sL` when checking which bundle is live.

## Git push gotcha
- GitHub rejects pushes containing a private email (GH007). Commit with the noreply address:
  `git -c user.email=18412410+washways@users.noreply.github.com -c user.name=washways commit ...`

## Versioning and changelog (required for every shipped change)
- Version lives in `package.json` `version` and is shown in the top bar (injected as `__APP_VERSION__` by `vite.config.ts`).
- `CHANGELOG.md` is the single source for the in-app "What changed" dialog (`components/ChangelogDialog.tsx` parses `## vX.Y.Z — date` headings and `- ` bullets). Bump the version (patch = fix, minor = feature) and add a plain-language entry at the top with each change.

## Style
- Matches the WASHways app family (apps.washways.org/waterpointplanner): navy `#263238` top bar with underline tabs, teal `#0B6E80` primary, page `#EEF1F2`, flat white cards with `border-line` (`#DDE2E4`), no shadows, Hanken Grotesk font. Tokens are in `tailwind.config.js`.
- User dislikes "AI-looking" styling: no coloured left-border stripes, pastel tinted cards, gradients or decorative blobs.

## Performance notes
- Recharts views (`CostChart`, `MonteCarloPanel`, `ComparisonView`) are `React.lazy` in `App.tsx` and preloaded while the splash shows. PDF export is a dynamic import.
- Monte Carlo (`utils/monteCarlo.ts`) copies inputs per section (no JSON clone) and `MonteCarloPanel` debounces input changes by 250 ms. Keep both.

## Data year (decided by the user 2026-11-25)
- `services/worldBank.ts` `CORE_KEYS`: the analysis year is the latest year where all six core annual indicators have data. Sparse survey/modelled series must NOT set the year (they dragged Malawi back to 2019). `explainYear()` builds the `YearExplanation` shown by `components/YearNotice.tsx`, the PDF and the CSV.
- The World Bank API sometimes returns an HTML error page under load; those series come back empty and the notice says so.

## Model assumptions (reviewed 2026-11-26, v1.6.0; decisions by the user)
- `ASSUMPTIONS.md` lists every default with its source and a strength rating. Keep it in step with `utils/estimators.ts` and the source-badge notes when changing a default.
- Counterfactual: everyone has at least basic sanitation (default benchmark; or safely managed, see below). Headline total = health care, days lost, diarrhoea deaths, other child deaths, child growth, access time, cholera+funerals. Tourism and carbon are "shown separately" (`other.includeTourismInTotal`, `carbon.includeInTotal` false; `nutrition.includeInTotal` true since v3.0.0). `costsUSD` holds 0 for excluded ones; `allCostsUSD` always has values. Use `costEntries()` / `excludedEntries()` from `utils/calculations.ts`.
- Health (since v2.0.0) uses WHO 2026 burden estimates (2000–2023) from `data/whoBurden.json`, extracted from the web annex xlsx in `data/` with `python scripts/build-who-burden.py <annex xlsx>`: all diarrhoea deaths, sanitation deaths/DALYs, sanitation PAF (with UI), WHO exposure (basic, basic+sewer). Tuvalu isn't covered (pop < 90k). Cholera and WHO-CHOICE stay in `data/countryEvidence.json` (`node scripts/build-evidence.mjs`; WHO's API has no CORS).
- Benchmark (`macro.benchmark`, v2.0.0, decided by the user 2026-12-12 to add safely managed as an alternative): WHO's burden is measured against basic + sewer (RR 0.53); basic without sewer RR 0.79 (0.61–1.03), Wolf et al. 2022. 'basic' multiplies the PAF by `basicShareOfSanitationBurden` = 0.21·p_none/(R−0.53) (`basicShareOfBurden()` in estimators; reproduces WHO PAFs within 0.016); 'safelyManaged' uses the full PAF. Use `sanitationShare()` in calculations. Safely managed benefit-cost adds Hutton & Varughese table E.1 incremental costs (50% sewer + 50% FSM) for everyone without JMP safely managed (`withoutSafelyManaged*`, median SM/basic ratio fallback for 13 gaps); no FSM opex in the source. WHO-CHOICE values were extracted from WHO's 2021 PDF into `scripts/data/who-choice-2010-intl-dollars.json` (I$ 2010, converted with PA.NUS.PPP ÷ PA.NUS.FCRF for 2010; PA.NUS.PPPC.RF is archived).
- Deaths inputs are ALL diarrhoea deaths (WHO 2026, scaled to World Bank population); `sanitationShare()` is applied to cases, deaths and cholera. Never set `attributionToSanitation` to 1.0.
- Deaths: human capital by age at death (headline; under-5 at age 1, over-5 age ≈ 92 − WHO DALYs per death) and VSL (Robinson 2019: max(20×, 160 × US × ratio^1.5)) are both always computed; `mortalityMethod` picks the one in the total.
- Healthy years lost (v2.1.0): third `mortalityMethod` 'daly' = `health.diarrheaDalys` (ALL diarrhoea DALYs = WHO sanitation DALYs ÷ PAF) × `sanitationShare()` × `macro.dalyValueMultiple` (1, range 0.5–3) × GDP per person. Human capital stays the default; all three are always computed. Use `costLabel(key, outputs)` from `utils/export.ts` for cost line labels (the mortality line is renamed under DALYs).
- Time value: adults 50%, children 5–14 25%, under-5 0 (Radin 2020). OD time 10 min/day urban and rural; shared-toilet users (JMP limited, `access.sharedUrban/Rural`) 2 min/day since v3.5.0 (was 5; at 5 it was over half the total where many share; Sharma Waddington 2025 review: sanitation saves ~3 min/trip, mostly OD); fields show minutes, store hours. Time lost is still about half the LDC core loss (mostly open defecation), consistent with earlier global studies where time was the largest sanitation benefit.
- "Beyond the money" (v2.1.0, `utils/beyondMoney.ts`, `components/BeyondMoneyPanel.tsx`, PDF page 2): unpriced impacts as counts. The PDF brief must stay at 2 pages; check with the render script at both benchmarks after any text change.
- Uncertainty: `inputs.ranges` (low/high multiples) drive Monte Carlo (triangular draws), the tornado (`utils/uncertainty.ts`, `components/SensitivityPanel.tsx`) and scenarios. WHO / WHO-CHOICE intervals override `DEFAULT_RANGES`.
- Exchange rate: World Bank official rate (PA.NUS.FCRF) for the analysis year; today's rate only if missing or >10× off (redenominated currencies: Zimbabwe, Somalia).
- Changed inputs are written to the URL query (`utils/scenarioUrl.ts`) and applied on first load only.
- Benefit-cost (v1.7.0, `utils/benefitCost.ts`, `components/BenefitCostPanel.tsx`, `inputs.investment`): since v1.7.1 unit costs come from Hutton & Varughese 2016 (World Bank WSP), table E.1, per country, in `data/sanitationUnitCosts.json` (US$ 2015, hardware + software; urban septic tank / urban pit / rural pour-flush / rural dry pit). The World Bank OKR page is empty and blocks automated downloads; the PDF copy used is at fsmtoolbox.com (link in `SANITATION_COSTING`, `constants.ts`). `estimateInvestment()` in `utils/estimators.ts` applies the study's 50/50 technology mix (table D.1) and life / capital maintenance / operating assumptions (table D.2), inflated with the US GDP deflator since 2015 (`usDeflatorSince2015`). Programme delivery defaults to 0 because software is already in the unit costs.
- Since v1.8.0 people with an unimproved latrine are costed for a slab upgrade (`LATRINE_UPGRADE`, Peletz et al. 2017) instead of a new latrine. Shares come from the JMP service ladder in `data/sanitationLadder.json` (limited / unimproved / open defecation, urban and rural, 2015–2024), extracted from JMP_2025_WLD.xlsx (sheet `san`, columns san_basal/lim/unimp/ns_u/r) downloaded from washdata.org/data/household. The World Bank and WHO APIs don't carry the limited/unimproved split. Refresh by downloading the new world file and running `python scripts/build-sanitation-ladder.py <xlsx> "<source note>"` (also extracts safely managed `san_sm` and sewer `san_sew`).
- Global Comparison has a benefit-cost ratio chart (`components/BenefitCostComparison.tsx`), core vs with VSL + stunting, with a table view.
- Country list lives in `data/countries.json` (code, iso3, name, currency) = all 44 UN LDCs + Zimbabwe; LDC status and regions in `data/ldcList.json`. Anything per country must scale with population (the old flat cholera rule broke for Tuvalu).
- World Bank codes go stale: SH.STA.ODEF.ZS was retired (use SH.STA.ODFC.ZS); diarrhoea prevalence (SH.STA.DIAR/DIRH) is archived. When adding an indicator, curl `api.worldbank.org/v2/country/MW/indicator/<code>?format=json` first. Treat 0 as a valid value, not as missing.
- `scratch/`-style check: load `services/worldBank.ts`, `utils/estimators.ts` and `utils/calculations.ts` through Vite `ssrLoadModule` to print per-country cost breakdowns. For the PDF, import `react` and `@react-pdf/renderer` normally (not via ssrLoadModule, which fails on CommonJS react).
- Python with pypdf is at `C:/Users/jrobertson/AppData/Local/Python/bin/python.exe` (no project venv); use it to extract PDF text.

## Evidence revision (v3.0.0, decided by the user 2026-12-12)
- Docs: `MODEL_REVISION.md` (what changed and why), `EVIDENCE.md` (generated: edit `data/evidenceRegistry.json`, run `node scripts/build-evidence-md.mjs`), `results/` (generated by `node scripts/build-ldc-results.mjs [--previous <old checkout>] [--psa N]`; constant US$ of the latest US deflator year; group BCR = Σ PV benefits ÷ Σ PV costs). The in-app Evidence tab (`components/EvidenceView.tsx`) reads the same JSON. Reference scenario is the default. No district data.
- Routes (`utils/programme.ts`): household (diarrhoea) = WHO burden × `sanitationShare()` × reach × improved × performance × scenario multiplier; community (all-cause child deaths, growth) = effect at full coverage × mean over a beta distribution of community coverage of [f(after) − f(before)]. `calculateModelOutputs` = loss view (everyone reached); `calculateProgrammeOutputs` = programme as specified (feeds `runBenefitCost`).
- Scenarios (`SCENARIO_EFFECTS` in constants, from the user's brief): diarrhoea 5/14/24% (multiplier = reduction ÷ 0.21, WHO's implied basic reduction), child deaths 0/−10/−21%, HAZ 0/0.10/0.18, plus 'threshold' (HAZ 0.30). Child deaths counted = all-cause above diarrhoea U5 deaths, never the sum.
- Benefit-cost is lifecycle NPV (20 yrs, 5-yr rollout, renewals, residual, emptying US$7.58/person/yr for SM onsite). Monte Carlo correlates effect draws (0.5) and lets ranges include harm.
- LDC list: `data/ldcList.json` (version, region, status; Zimbabwe not an LDC).
- `@types/react` was missing before v3.0.0, so component props were never type-checked; it is now a dev dependency. Keep it.

## Wider benefits (v3.1.0)
- `utils/wider.ts` (`WIDER_ITEMS` metadata: tier, method, rationale, overlap, research, drivers, source ids; `computeWider`), `components/WiderBenefitsPanel.tsx` (results, toggles), InputPanel section 10, Evidence tab table, `WIDER_BENEFITS.md`. All 12 items off by default (v3.2.0 added `amenity`, cleaner neighbourhood); `costsUSD.wider` = included sum, `outputs.wider` = per item. Privacy WTP is `replacedBy` dignityQoL when both on. Every wider source id must exist in `data/evidenceRegistry.json`.
- Country data: WHO worm DALYs (`sthDalys` in `data/whoBurden.json`), anaemia SH.ANM.CHLD.ZS (sparse, not a CORE_KEY).
- v3.2.0 country drivers (`WIDER_ONLY_KEYS` in worldBank.ts, kept out of the year notice): women 15–49 from SP.POP.TOTL.FE.ZS × SP.POP.1564.FE.ZS × 0.82; safety rate scaled by SG.VAW.1549.ZS ÷ `LDC_MEDIANS` (constants); girls' school years scaled by (1 − SE.SEC.CMPT.LO.FE.ZS, capped at 100%) ÷ LDC median. Those two survey series come from a second request back to 2000 (`fetchSurveySeries`). Each item's `drivers` text must name what is country data vs global; keep it in step with the estimators. Water treatment counts only at the safely managed benchmark.
- Carbon was corrected: at basic it is a COST (negative) = open defecation share × 77 kg (pit − OD) × SCC. Don't revert to "methane avoided" at basic.
- v3.7.0 Global Comparison runs on mount (no button): `compute(list, flags, onProgress, mc)` first with `mc=false` (`centralStats`, central estimate shaped like SimulationStats, so p5 = p95 = mean) then `mc=true` (1000-run Monte Carlo); `ranging` shows while the second pass runs. `components/ComparisonTotals.tsx` = headline cards (loss, people without, deaths, group BCR = Σ PV benefits ÷ Σ PV costs).
- v3.6.0 chips: `BenefitChips` "Other parts of the total" group = child growth (on by default), tourism, carbon (`SeparateFlags`, `DEFAULT_SEPARATE`); the single-country `WiderToggles` maps them to `nutrition/other/carbon` include flags. "Add all" = wider + tourism + carbon, "remove all" = defaults; it goes through `onBoth` because two non-functional `onUpdate` calls in one tick would overwrite each other.
- v3.6.0 carbon at safely managed (decided by the user 2026-12-14): OD share × (smEmissions − 2.7) + (people without SM − OD) × (smEmissions − (emissionFactor + 2.7)). `carbon.smEmissions` presets in `SM_EMISSION_PRESETS`: WellRun 59 (sealed units, Camargo-Valero 5.8 g CH4/day; default), PoorlyRun 114 (IPCC level, Kampala). Benefit in 28/45 countries well run (LDC +US$0.46bn), cost everywhere poorly run.
- Hypothetical items must keep their tier label and research question; don't present them as findings.
- v3.1.1: below lg (1024px) App renders a result card (total, compact `CostChart`, `WiderToggles` chips) above the inputs and omits the results-column chart; `utils/useMediaQuery.ts` decides (render only one CostChart so Recharts never measures a hidden box). Keep the result first on phones.
- v3.4.0 Global Comparison (v3.3.0 was never shipped, folded in): `BenefitChips` (components/WiderToggles.tsx, also handles tourism/carbon) drives `flags`; `withFlags` applies only the include switches to each country's own inputs and `compute` re-runs all countries (run-id cancels stale runs). Chart uses `stackOffset="sign"` (carbon negative), an HTML legend, and an explicit x domain/ticks because Recharts ignores ErrorBar extents; the error bar hangs off the last positive segment with offsets measured from there. Below 640px (`useMediaQuery`) both comparison charts are HTML rows (`PhoneRows` in ComparisonView, inline in BenefitCostComparison), not Recharts: an SVG chart at 360px had no room beside the names.
- v3.4.0 click-through: hover tooltips can't hold links, so clicking a bar opens `InfoDrawer` (right drawer, bottom sheet on phones) with `CostInfoBlock`. Method text and source ids per cost line live in `utils/costInfo.ts` (`costInfo(key)`; wider items reuse `WIDER_ITEMS`); keep it in step with calculations.ts. App's `openEvidence(anchor)` switches to the Evidence tab, which scrolls to ids `wider-<key>`, `study-<id>`, `causal`, `effects`, `research`, `unvalued` (the page itself scrolls on desktop: offset by the sticky header, instant jump, smooth scrolling got cut short). ComparisonView stays mounted once opened so results survive a trip to the Evidence tab.
- v3.5.0: benchmark + scenario switches are `components/ScenarioControls.tsx`, rendered once in App (`scenarioControls`) inside the chart card (desktop) and the phone result card; scenario sentences take their numbers from `SCENARIO_EFFECTS`. Changing country keeps settings via `carrySettings()` (utils/scenarioUrl.ts): any value the user changed is carried if the old and new country estimates agree (i.e. it is a model setting, not country data).
- LDC shares quoted in `RESEARCH.why` and the WIDER_BENEFITS.md results table come from an all-LDC run (basic, reference, each item alone); re-run them when the core loss changes (v3.5.0: core US$4.07bn, BCR 0.67).
- Research agenda: `RESEARCH` / `RESEARCH_CROSS_CUTTING` in utils/wider.ts feed the Evidence tab card; WIDER_BENEFITS.md has the same table, keep both in step. Every source name renders as a link via `sourceLinks()`; the registry links were checked against Crossref on 2026-12-13 (Hutton 2016 now points to openknowledge.worldbank.org/handle/10986/23681; the fsmtoolbox "45._" PDF is gone).

## PDF export (`components/PDFExport.tsx`, @react-pdf/renderer)
- Set `lineHeight` on every text style; inherited lineHeight makes large text overlap.
- Use `Helvetica-Bold` as the bold font (fontWeight alone doesn't switch the face).
- Fixed footer must be absolutely positioned `<Text fixed>`; a fixed `<View>` footer and `render` page-number props did not draw.
- Check output by rendering with Vite SSR from a script (load the modules with `server.ssrLoadModule`, then `renderToFile`) and reading the PDF back.

## Country links (v1.5.0)
- `/sanitation-model/<slug>` opens a country and skips the splash; slugs come from the country name (`utils/countryRoute.ts`, e.g. `dem-rep-congo`). The two-letter code also works via `404.html`.
- GitHub Pages has no routing, so the `country-pages` plugin in `vite.config.ts` writes `dist/<slug>/index.html` per country (own title, canonical, og:url) plus `404.html`. Renaming a country changes its link.
- Selecting a country calls `history.replaceState` to the country path; the root URL is left alone on first load.

## Code notes
- `components/SplashScreen.tsx`: card capped at `100dvh`, body scrolls, Launch button lives in a pinned footer so it is always visible. Enter/Escape also dismiss. Don't move the button back into the scrolling content.
- The shared WASHways analytics script injects a fixed consent banner (no id/class) at the bottom of the page. `utils/useBottomOverlayInset.ts` measures it and sets `--bottom-inset` on `<html>`; the splash, the mobile cost bar and the inputs panel pad by it. Use `var(--bottom-inset,0px)` for anything new pinned to the bottom.
- To check layouts at phone/tablet sizes when Chrome can't be resized, load the app in same-origin iframes of fixed width (media queries follow the iframe width).
- Data source badges (`SourceBadge` in `components/InputPanel.tsx`) take a `DataSourceInfo` object (`types.ts`), never a plain string.
