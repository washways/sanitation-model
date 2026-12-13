// Standardised results for all UN Least Developed Countries (v3.0.0).
//
// Runs the app's own model (loaded through Vite SSR) for every country with its estimated inputs, the basic
// benchmark and the default programme (improved basic for everyone), and writes:
//   results/ldc-country-inputs.csv   standardised country input dataset, with sources and imputation flags
//   results/ldc-results.csv          costs and benefits by country, scenario and pathway
//   results/LDC_RESULTS.md           regional and LDC totals, discount-rate scenarios, sensitivity, comparison
// All money in constant US$ of one base year (US GDP deflator). LDC and regional benefit-cost ratios are total
// discounted benefits ÷ total discounted costs, not averages of country ratios.
//
// Usage: node scripts/build-ldc-results.mjs [--previous <root of an older checkout>] [--psa <runs>]
//   --previous scratch/v21  also runs an older version of the model (e.g. a git worktree of v2.1.0) for comparison.
import { createServer } from 'vite';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > 0 ? process.argv[i + 1] : null;
};
const previousRoot = arg('--previous');
const psaRuns = Number(arg('--psa') ?? 300);
const ldc = JSON.parse(readFileSync('data/ldcList.json', 'utf8'));
const pkg = JSON.parse(readFileSync('package.json', 'utf8'));
const SCENARIOS = ['conservative', 'reference', 'high', 'threshold'];
const DISCOUNT_RATES = [0.03, 0.05, 0.07];

const opts = { server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' };
const server = await createServer(opts);
const oldServer = previousRoot ? await createServer({ ...opts, root: resolve(previousRoot), configFile: false }) : null;

const retry = async (fn) => {
  for (let i = 0; i < 4; i++) {
    try { return await fn(); } catch (e) { if (i === 3) throw e; }
  }
};

// US GDP deflator, to put every country's analysis-year dollars into one base year.
const deflatorRes = await retry(() => fetch('https://api.worldbank.org/v2/country/US/indicator/NY.GDP.DEFL.ZS?format=json&per_page=100&date=2010:2030'));
const deflatorRows = (await deflatorRes.json())[1].filter((r) => r.value !== null);
const deflator = Object.fromEntries(deflatorRows.map((r) => [Number(r.date), r.value]));
const BASE_YEAR = Math.max(...Object.keys(deflator).map(Number));
const toBase = (year) => (deflator[year] ? deflator[BASE_YEAR] / deflator[year] : 1);

const m = {
  wb: await server.ssrLoadModule('/services/worldBank.ts'),
  est: await server.ssrLoadModule('/utils/estimators.ts'),
  calc: await server.ssrLoadModule('/utils/calculations.ts'),
  bc: await server.ssrLoadModule('/utils/benefitCost.ts'),
  prog: await server.ssrLoadModule('/utils/programme.ts'),
  unc: await server.ssrLoadModule('/utils/uncertainty.ts'),
  mc: await server.ssrLoadModule('/utils/monteCarlo.ts'),
};
const { SUPPORTED_COUNTRIES } = await server.ssrLoadModule('/constants.ts');
const old = oldServer
  ? {
      wb: await oldServer.ssrLoadModule('/services/worldBank.ts'),
      est: await oldServer.ssrLoadModule('/utils/estimators.ts'),
      calc: await oldServer.ssrLoadModule('/utils/calculations.ts'),
      bc: await oldServer.ssrLoadModule('/utils/benefitCost.ts'),
    }
  : null;

const INPUT_FIELDS = [
  ['analysisYear', 'Analysis year', (i) => i.macro.analysisYear],
  ['population', 'Population', (i) => i.health.population],
  ['gdpPerCapita', 'GDP per person (US$)', (i) => i.macro.gdpPerCapita],
  ['exchangeRate', 'Exchange rate (LCU per US$)', (i) => i.macro.exchangeRate],
  ['hourlyWage', 'Hourly wage (US$)', (i) => i.macro.hourlyWage],
  ['urbanShare', 'Urban share', (i) => i.access.urbanShare],
  ['under5Share', 'Population under 5', (i) => i.health.under5Share],
  ['under5MortalityRate', 'Under-5 mortality per 1,000', (i) => i.health.under5MortalityRate],
  ['stuntingPrevalence', 'Stunting prevalence', (i) => i.nutrition.stuntingPrevalence],
  ['openDefecationUrban', 'Open defecation, urban', (i) => i.access.openDefecationUrban],
  ['openDefecationRural', 'Open defecation, rural', (i) => i.access.openDefecationRural],
  ['withoutBasicUrban', 'Without basic sanitation, urban', (i) => i.investment.withoutBasicUrban],
  ['withoutBasicRural', 'Without basic sanitation, rural', (i) => i.investment.withoutBasicRural],
  ['baselineCoverage', 'Community coverage today (improved, own or shared)', (i) => i.programme.baselineCoverage],
  ['attributionToSanitation', 'WHO sanitation share of diarrhoea (PAF)', (i) => i.health.attributionToSanitation],
  ['basicShareOfSanitationBurden', 'Share removed by basic sanitation', (i) => i.health.basicShareOfSanitationBurden],
  ['diarrheaDeathsUnder5', 'Diarrhoea deaths under 5', (i) => i.health.diarrheaDeathsUnder5],
  ['diarrheaDeathsOver5', 'Diarrhoea deaths 5+', (i) => i.health.diarrheaDeathsOver5],
  ['diarrheaDalys', 'Diarrhoea DALYs', (i) => i.health.diarrheaDalys],
  ['costOutpatient', 'Outpatient visit (US$)', (i) => i.health.costOutpatient],
  ['capitalCostUrban', 'Build cost per person, urban (US$)', (i) => i.investment.capitalCostUrban],
  ['capitalCostRural', 'Build cost per person, rural (US$)', (i) => i.investment.capitalCostRural],
  ['outOfPocketShare', 'Health spending out of pocket', (i) => i.health.outOfPocketShare],
];

const csv = (rows) => rows.map((r) => r.map((v) => {
  const t = v === null || v === undefined ? '' : typeof v === 'number' ? String(Number(v.toPrecision(6))) : String(v);
  return /[",\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}).join(',')).join('\n');

const inputRows = [['iso3', 'country', 'region', 'ldc', ...INPUT_FIELDS.flatMap(([k, label]) => [label, `${k} source`]), 'Imputed or fallback inputs', 'Inputs rated weak (warning)']];
const resultRows = [];
const countries = [];

for (const c of SUPPORTED_COUNTRIES) {
  const meta = ldc.countries[c.iso3] ?? { region: 'Unknown', ldc: false };
  const raw = await retry(() => m.wb.fetchCountryData(c.code, c.currency));
  const { inputs, sources } = m.est.estimateInputs(raw, c.code, c.currency);
  const f = toBase(inputs.macro.analysisYear);
  const pop = inputs.health.population;
  const gdp = pop * inputs.macro.gdpPerCapita;
  const fallbacks = Object.entries(sources).filter(([, s]) => s?.fallbackUsed).map(([k]) => k);
  const weak = Object.entries(sources).filter(([, s]) => s?.tone === 'warning' || s?.tone === 'danger').map(([k]) => k);
  inputRows.push([c.iso3, c.name, meta.region, meta.ldc ? 'yes' : 'no',
    ...INPUT_FIELDS.flatMap(([k, , get]) => [get(inputs), sources[k]?.sourceName ?? sources[k]?.label ?? '']),
    fallbacks.join('; '), weak.join('; ')]);

  const row = { iso3: c.iso3, name: c.name, region: meta.region, ldc: meta.ldc, population: pop, gdpBase: gdp * f, year: inputs.macro.analysisYear, coverage: inputs.programme.baselineCoverage, fallbacks: fallbacks.length };
  for (const k of SCENARIOS) {
    const i = m.prog.withScenario(inputs, k);
    const loss = m.calc.calculateModelOutputs(i);
    const progOut = m.calc.calculateProgrammeOutputs(i);
    const b = m.bc.runBenefitCost(i);
    const a = progOut.allCostsUSD;
    row[k] = {
      lossBase: loss.totalCostUSD * f,
      lossPctGdp: loss.percentGDP,
      lossPctGdpOutput: loss.percentGDPOutput,
      pvBenefit: b.pvBenefitUSD * f,
      pvCost: b.pvCostUSD * f,
      npv: b.npvUSD * f,
      bcr: b.ratio,
      annualBenefitPerPerson: (b.annualBenefitUSD * f) / pop,
      pathways: {
        diarrhoea: (a.healthCare + a.productivity + a.mortality + a.choleraAndFunerals) * f,
        childDeaths: a.childDeaths * f,
        growth: (progOut.included.nutrition ? a.nutrition : 0) * f,
        time: a.accessTime * f,
      },
      childDeathsAvoided: progOut.attributableDeaths + progOut.childDeathsExtra,
      stuntingAvoided: progOut.stuntingAvoidedPerYear,
    };
  }
  const ref = m.prog.withScenario(inputs, 'reference');
  row.discount = Object.fromEntries(DISCOUNT_RATES.map((r) => {
    const b = m.bc.runBenefitCost({ ...ref, macro: { ...ref.macro, discountRate: r } });
    return [r, { pvBenefit: b.pvBenefitUSD * f, pvCost: b.pvCostUSD * f }];
  }));
  const smInputs = { ...ref, macro: { ...ref.macro, benchmark: 'safelyManaged' } };
  const sm = m.bc.runBenefitCost(smInputs);
  row.sm = { pvBenefit: sm.pvBenefitUSD * f, pvCost: sm.pvCostUSD * f, bcr: sm.ratio };
  // One-way sensitivity of the LDC ratio: PV benefit and cost with each input at its low and high end.
  row.sens = {};
  for (const p of m.unc.activeParams(ref)) {
    const range = ref.ranges[p.key];
    const ends = [range.low, range.high].map((factor) => {
      const x = m.unc.copyInputs(ref);
      p.apply(x, factor);
      const b = m.bc.runBenefitCost(x);
      return { pvBenefit: b.pvBenefitUSD * f, pvCost: b.pvCostUSD * f };
    });
    row.sens[p.key] = { label: p.label, low: ends[0], high: ends[1] };
  }
  if (psaRuns > 0) {
    const s = m.mc.runSimulation(ref, psaRuns, true);
    row.psa = s.bcr;
  }
  if (old) {
    const oldRaw = await retry(() => old.wb.fetchCountryData(c.code, c.currency));
    const oldInputs = old.est.estimateInputs(oldRaw, c.code, c.currency).inputs;
    const oldOut = old.calc.calculateModelOutputs(oldInputs);
    const oldBc = old.bc.runBenefitCost(oldInputs);
    const fo = toBase(oldInputs.macro.analysisYear);
    const e = ref.effects.reference;
    const step = (over) => m.calc.calculateModelOutputs({ ...ref, effects: { ...ref.effects, reference: { ...e, ...over } } }).totalCostUSD * f;
    row.previous = {
      lossBase: oldOut.totalCostUSD * fo,
      bcr: oldBc.ratio,
      annualCost: oldBc.annualCostUSD * fo,
      annualBenefit: oldBc.annualBenefitUSD * fo,
      // Revised model, reference scenario, adding one change at a time:
      stepDiarrhoeaTime: step({ childMortalityOR: 1, hazGain: 0 }),
      stepPlusDeaths: step({ hazGain: 0 }),
    };
  }
  countries.push(row);
  console.log(`${c.iso3} ${row.reference.bcr.toFixed(2)} (C ${row.conservative.bcr.toFixed(2)}, H ${row.high.bcr.toFixed(2)})${row.previous ? `  v-prev ${row.previous.bcr.toFixed(2)}` : ''}`);
}
await server.close();
if (oldServer) await oldServer.close();

// --- CSV of results ---
const header = ['iso3', 'country', 'region', 'ldc', 'analysis year', 'population', 'community coverage today'];
for (const k of SCENARIOS) header.push(`${k}: PV benefits`, `${k}: PV costs`, `${k}: NPV`, `${k}: BCR`, `${k}: benefit per person per year`, `${k}: loss % GDP (welfare)`, `${k}: loss % GDP (market output)`, `${k}: diarrhoea benefit/yr`, `${k}: child deaths (other causes) benefit/yr`, `${k}: growth benefit/yr`, `${k}: time benefit/yr`);
header.push('safely managed: BCR (reference)', 'PSA: BCR 5th pct', 'PSA: BCR median', 'PSA: BCR 95th pct', 'PSA: P(BCR>1)');
if (old) header.push('previous model: loss/yr', 'previous model: BCR');
resultRows.push(header);
for (const r of countries) {
  const line = [r.iso3, r.name, r.region, r.ldc ? 'yes' : 'no', r.year, r.population, r.coverage];
  for (const k of SCENARIOS) {
    const s = r[k];
    line.push(s.pvBenefit, s.pvCost, s.npv, s.bcr, s.annualBenefitPerPerson, s.lossPctGdp, s.lossPctGdpOutput, s.pathways.diarrhoea, s.pathways.childDeaths, s.pathways.growth, s.pathways.time);
  }
  line.push(r.sm.bcr, r.psa?.p5, r.psa?.median, r.psa?.p95, r.psa?.probabilityAbove1);
  if (old) line.push(r.previous.lossBase, r.previous.bcr);
  resultRows.push(line);
}
mkdirSync('results', { recursive: true });
writeFileSync('results/ldc-country-inputs.csv', '﻿' + csv(inputRows));
writeFileSync('results/ldc-results.csv', '﻿' + csv(resultRows));

// --- Markdown summary ---
const ldcRows = countries.filter((r) => r.ldc);
const groups = [['All LDCs', ldcRows], ...ldc.regions.map((g) => [g, ldcRows.filter((r) => r.region === g)])];
const sum = (rows, get) => rows.reduce((s, r) => s + get(r), 0);
const bn = (v) => `${(v / 1e9).toFixed(2)}`;
const ratio = (b, c) => (c > 0 ? (b / c).toFixed(2) : '–');
const pct = (v) => `${(v * 100).toFixed(0)}%`;
const md = [];
md.push(`# Sanitation benefit-cost results for the UN Least Developed Countries`, '');
md.push(`Generated by \`node scripts/build-ldc-results.mjs\` with model v${pkg.version}. Do not edit by hand.`, '');
md.push(`- Countries: ${ldcRows.length} LDCs (${ldc.source}, list version ${ldc.version}). ${ldc.note}`);
md.push(`- Programme: improved basic sanitation for everyone without it (basic benchmark), built over 5 years, costed over 20 years with renewals, upkeep and value left at the end.`);
md.push(`- Money: constant ${BASE_YEAR} US$ (US GDP deflator), discounted at 5% unless stated. Benefit-cost ratios for groups are total discounted benefits ÷ total discounted costs, not averages of country ratios.`);
md.push(`- Scenarios are modelling scenarios, not pooled causal estimates: conservative (diarrhoea −5%, no effect on deaths or growth), reference (−14%, child deaths −10%, growth +0.10 SD at full community coverage), higher impact (−24%, −21%, +0.18 SD), coverage threshold (reference with growth +0.30 SD).`, '');

md.push('## Benefit-cost by region and scenario', '');
md.push('| Group | Countries | People (m) | PV costs (US$ bn) | ' + SCENARIOS.map((k) => `BCR ${k}`).join(' | ') + ' | NPV reference (US$ bn) |');
md.push('|---|---:|---:|---:|' + SCENARIOS.map(() => '---:').join('|') + '|---:|');
for (const [name, rows] of groups) {
  if (!rows.length) continue;
  const cost = sum(rows, (r) => r.reference.pvCost);
  md.push(`| ${name} | ${rows.length} | ${(sum(rows, (r) => r.population) / 1e6).toFixed(0)} | ${bn(cost)} | ` +
    SCENARIOS.map((k) => ratio(sum(rows, (r) => r[k].pvBenefit), sum(rows, (r) => r[k].pvCost))).join(' | ') +
    ` | ${bn(sum(rows, (r) => r.reference.npv))} |`);
}
md.push('');

md.push('## Benefits by pathway (reference scenario, a year once complete)', '');
md.push('| Group | Diarrhoea (US$ m) | Child deaths, other causes | Child growth | Time | Benefit per person per year (US$) | Loss % of GDP, welfare | Loss % of GDP, market output |');
md.push('|---|---:|---:|---:|---:|---:|---:|---:|');
for (const [name, rows] of groups) {
  if (!rows.length) continue;
  const p = (key) => (sum(rows, (r) => r.reference.pathways[key]) / 1e6).toFixed(0);
  const benefit = sum(rows, (r) => r.reference.annualBenefitPerPerson * r.population);
  const gdpTotal = sum(rows, (r) => r.gdpBase);
  md.push(`| ${name} | ${p('diarrhoea')} | ${p('childDeaths')} | ${p('growth')} | ${p('time')} | ${(benefit / sum(rows, (r) => r.population)).toFixed(2)} | ${(100 * sum(rows, (r) => r.reference.lossPctGdp / 100 * r.gdpBase) / gdpTotal).toFixed(2)}% | ${(100 * sum(rows, (r) => r.reference.lossPctGdpOutput / 100 * r.gdpBase) / gdpTotal).toFixed(2)}% |`);
}
md.push('', 'Welfare value includes time saved and, if chosen, VSL or DALY values; market output counts only work days, earnings and lives valued by lost output. They are not the same as a change in measured GDP.', '');

md.push('## Discount-rate scenarios (reference scenario, all LDCs)', '');
md.push('| Discount rate | PV benefits (US$ bn) | PV costs (US$ bn) | BCR |');
md.push('|---:|---:|---:|---:|');
for (const d of DISCOUNT_RATES) {
  const b = sum(ldcRows, (r) => r.discount[d].pvBenefit);
  const c = sum(ldcRows, (r) => r.discount[d].pvCost);
  md.push(`| ${(d * 100).toFixed(0)}% | ${bn(b)} | ${bn(c)} | ${ratio(b, c)} |`);
}
md.push('');

md.push('## What drives the LDC benefit-cost ratio (reference scenario)', '');
md.push('Each input set to the low and high end of its range in every country at once; other inputs unchanged.', '');
const baseB = sum(ldcRows, (r) => r.reference.pvBenefit);
const baseC = sum(ldcRows, (r) => r.reference.pvCost);
const keys = [...new Set(ldcRows.flatMap((r) => Object.keys(r.sens)))];
const sens = keys.map((key) => {
  const end = (which) => {
    const b = sum(ldcRows, (r) => (r.sens[key] ? r.sens[key][which].pvBenefit : r.reference.pvBenefit));
    const c = sum(ldcRows, (r) => (r.sens[key] ? r.sens[key][which].pvCost : r.reference.pvCost));
    return b / c;
  };
  const label = ldcRows.find((r) => r.sens[key]).sens[key].label;
  const lo = end('low');
  const hi = end('high');
  return { label, lo, hi, swing: Math.abs(hi - lo) };
}).sort((a, b) => b.swing - a.swing).slice(0, 12);
md.push(`Central LDC ratio: ${ratio(baseB, baseC)}.`, '');
md.push('| Input | BCR at low end | BCR at high end |');
md.push('|---|---:|---:|');
for (const s of sens) md.push(`| ${s.label} | ${s.lo.toFixed(2)} | ${s.hi.toFixed(2)} |`);
md.push('');

md.push('## Countries (reference scenario unless stated)', '');
md.push(`| Country | Region | Year | Coverage today | BCR conservative | BCR reference | BCR higher | BCR threshold | NPV ref (US$ m) | Benefit per person/yr (US$) | PSA: P(BCR>1) | Safely managed BCR | Fallback inputs |`);
md.push('|---|---|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|---:|');
for (const r of countries) {
  md.push(`| ${r.name}${r.ldc ? '' : ' (not an LDC)'} | ${r.region} | ${r.year} | ${pct(r.coverage)} | ${r.conservative.bcr.toFixed(2)} | ${r.reference.bcr.toFixed(2)} | ${r.high.bcr.toFixed(2)} | ${r.threshold.bcr.toFixed(2)} | ${(r.reference.npv / 1e6).toFixed(0)} | ${r.reference.annualBenefitPerPerson.toFixed(2)} | ${r.psa ? pct(r.psa.probabilityAbove1) : '–'} | ${r.sm.bcr.toFixed(2)} | ${r.fallbacks} |`);
}
md.push('', `PSA: ${psaRuns} correlated Monte Carlo draws per country (effect sizes correlated at 0.5).`, '');

if (old) {
  md.push('## Comparison with the previous model', '');
  md.push('Previous = the version checked out at the `--previous` path, with its own defaults (benefit-cost: yearly benefit ÷ annualised cost, everyone reached at once). Losses in constant US$.', '');
  const s = (get) => (sum(ldcRows, get) / 1e6).toFixed(0);
  md.push('| All LDCs | Loss a year (US$ m) |');
  md.push('|---|---:|');
  md.push(`| Previous model | ${s((r) => r.previous.lossBase)} |`);
  md.push(`| Revised, diarrhoea and time only (reference diarrhoea −14%) | ${s((r) => r.previous.stepDiarrhoeaTime)} |`);
  md.push(`| + child deaths from other causes (community coverage) | ${s((r) => r.previous.stepPlusDeaths)} |`);
  md.push(`| + child growth = revised reference | ${s((r) => r.reference.lossBase)} |`);
  md.push(`| Revised conservative / higher impact | ${s((r) => r.conservative.lossBase)} / ${s((r) => r.high.lossBase)} |`);
  md.push('');
  const pb = sum(ldcRows, (r) => r.previous.annualBenefit);
  const pc = sum(ldcRows, (r) => r.previous.annualCost);
  md.push(`Benefit-cost, all LDCs: previous ${ratio(pb, pc)} (annualised), revised reference ${ratio(baseB, baseC)} (lifecycle, discounted).`, '');
  md.push('| Country | Previous loss (US$ m) | Revised reference loss | Previous BCR | Revised BCR (C / R / H) |');
  md.push('|---|---:|---:|---:|---|');
  for (const r of countries) {
    md.push(`| ${r.name} | ${(r.previous.lossBase / 1e6).toFixed(1)} | ${(r.reference.lossBase / 1e6).toFixed(1)} | ${r.previous.bcr.toFixed(2)} | ${r.conservative.bcr.toFixed(2)} / ${r.reference.bcr.toFixed(2)} / ${r.high.bcr.toFixed(2)} |`);
  }
  md.push('');
}
writeFileSync('results/LDC_RESULTS.md', md.join('\n'));
console.log(`wrote results/ (${countries.length} countries, base year ${BASE_YEAR})`);
