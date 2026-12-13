# Sanitation Impact Modeler

A browser-based model of what poor sanitation costs a country each year, and whether giving everyone basic or safely managed sanitation pays back. It covers the 44 UN Least Developed Countries plus Zimbabwe, using public data (World Bank, WHO, JMP), and every input can be changed.

Live: [washways.org/sanitation-model](https://washways.org/sanitation-model). Country links work too, e.g. `/sanitation-model/malawi`.

## Documentation

| Document | What it covers |
|---|---|
| [MODEL_REVISION.md](MODEL_REVISION.md) | The version 3 method: causal framework, intervention types, scenarios, double-counting rules, valuation, standardisation across LDCs, what changed and its effect, limitations |
| [EVIDENCE.md](EVIDENCE.md) | Evidence registry: every study considered (including null and unfavourable findings), the parameters taken from it, benefits not valued, data gaps. Generated from `data/evidenceRegistry.json` |
| [ASSUMPTIONS.md](ASSUMPTIONS.md) | Every default, its source and a strength rating (strong / reasonable / weak) |
| [WIDER_BENEFITS.md](WIDER_BENEFITS.md) | Optional money values for benefits usually left out (dignity, safety, menstrual health, schooling, worms, community protection and others): methods, reasoning, evidence tiers, double counting, research agenda, LDC totals |
| [results/LDC_RESULTS.md](results/LDC_RESULTS.md) | Results for every LDC, by region and for all LDCs: benefit-cost under each scenario, pathways, discount rates, sensitivity, comparison with v2.1.0. Country inputs and results as CSV in `results/` |
| [CHANGELOG.md](CHANGELOG.md) | Plain-language changes by version (also shown in the app under "What changed") |

## What it calculates

- **Annual loss** compared with everyone having at least basic sanitation (or safely managed): health care, days lost to illness, diarrhoea deaths, child deaths from other causes, child growth (future earnings), time lost to open defecation and shared toilets, cholera and funerals. Tourism and carbon are shown separately (carbon is a cost at the basic benchmark: pits emit more methane than open defecation).
- **Wider and intangible benefits (optional)**: 12 benefits usually left out, each valued per country (World Bank and WHO data where they exist; each item lists which drivers are country data and which are global assumptions) with an evidence tier (evidence-based, illustrative, hypothetical), off by default. See [WIDER_BENEFITS.md](WIDER_BENEFITS.md). The loss is shown in US$, local currency, and as a share of GDP (welfare value and market output).
- **Benefit-cost** of a programme over 20 years: building, renewals, upkeep, emptying and treatment, value left at the end; benefit-cost ratio, net present value, payback, and who gains (households, government, economy).
- **Four evidence scenarios**, always computed: conservative (no effect on child deaths or growth), reference (default), higher impact and coverage threshold.
- **Uncertainty**: Monte Carlo over published confidence intervals (effect sizes correlated), one-way sensitivity of the loss and of the benefit-cost ratio, results under four dose-response shapes.
- **Beyond the money**: unpriced impacts as counts of people (women and girls without a private toilet, children without sanitation at home, and others).
- **Exports**: a two-page PDF brief, a CSV of every input with its source, and shareable links that carry changed inputs.

## Method in brief

Each effect follows the route the evidence supports (details in [MODEL_REVISION.md](MODEL_REVISION.md)):

- **Household route**: diarrhoea illness and deaths among the people a programme reaches. Built from WHO's 2026 country burden estimates, keeping only the part the chosen level of sanitation removes (relative risks from Wolf et al. 2022), scaled to the scenario's reduction (5% / 14% / 24%) and to use, functioning and water reliability.
- **Community route**: all-cause child deaths and child growth depend on how much of the community uses improved toilets, through a dose-response curve averaged over a modelled spread of coverage between communities. The household trials that found no growth effect (WASH Benefits, SHINE) set the conservative scenario; the community-wide studies (Cameron et al. 2022, Sharma Waddington et al. 2023) set the others.
- **No double counting**: child deaths are counted only beyond the diarrhoea deaths already included; deaths are valued one way at a time (human capital by default, VSL or DALYs as alternatives); cognition is not in the default total (an optional illustrative line); overlapping optional lines are flagged; the perspectives overlap and are never added.
- **Costs**: country unit costs from Hutton & Varughese (2016, World Bank), latrine slab upgrades (Peletz et al. 2017), faecal sludge emptying (Dodane et al. 2012).

## Development

```
npm ci            # if esbuild's postinstall fails: npm ci --ignore-scripts
npm run dev
npx tsc --noEmit -p .   # type check (the build does not type-check)
npm run build
```

React 19, TypeScript, Vite 6, Tailwind v3 (compiled at build time), Recharts, @react-pdf/renderer.

| Folder / file | Contents |
|---|---|
| `services/worldBank.ts` | World Bank data per country (from the local snapshot, live API as fallback); picks the analysis year |
| `data/worldBankSnapshot.json` | Local copy of all World Bank series, US reference series and exchange rates; rebuilt weekly by `scripts/build-wb-snapshot.mjs` (`.github/workflows/refresh-data.yml`) |
| `utils/estimators.ts` | Builds a country's default inputs and their source notes |
| `utils/calculations.ts`, `utils/programme.ts` | The model: loss, routes, scenarios, dose-response |
| `utils/benefitCost.ts` | Lifecycle benefit-cost |
| `utils/monteCarlo.ts`, `utils/uncertainty.ts` | Uncertainty |
| `data/` | WHO burden, JMP service ladder, unit costs, LDC list, evidence registry |
| `scripts/` | Rebuild the data files, `EVIDENCE.md` (`node scripts/build-evidence-md.mjs`) and the LDC results (`node scripts/build-ldc-results.mjs [--previous <old checkout>] [--psa N]`) |

## Deployment

The site is a static build served from the `gh-pages` branch: `npm run build`, then `npm run deploy`.

## License

This project is dual-licensed under **MIT** or **Apache-2.0** (your choice).

### MIT License (SPDX: MIT)

Copyright (c) 2025

Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY, FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE SOFTWARE.

### Apache License 2.0 (SPDX: Apache-2.0)

Copyright (c) 2025

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at:

http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and limitations under the License.
