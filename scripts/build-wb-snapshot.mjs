// Downloads every World Bank series the app uses, for every supported country, plus the US reference series and
// the day's exchange rates, into data/worldBankSnapshot.json. The app reads that file instead of calling the
// APIs (services/worldBank.ts, loadSnapshot) and only goes live for anything missing from it.
//
// Usage: node scripts/build-wb-snapshot.mjs
// Run weekly by .github/workflows/refresh-data.yml. If a country fails after retries, its previous entry is kept
// and the script exits with code 1 after writing, so the problem is visible but the site keeps working.
import { createServer } from 'vite';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';

const FILE = 'data/worldBankSnapshot.json';
const empty = { fetchedAt: '', countries: {}, us: { gdp: [], deflator: [] }, liveRates: {} };
// worldBank.ts imports the snapshot, so it must exist before the module is loaded.
if (!existsSync(FILE)) writeFileSync(FILE, JSON.stringify(empty));
const previous = JSON.parse(readFileSync(FILE, 'utf8'));

const server = await createServer({ server: { middlewareMode: true, hmr: false }, appType: 'custom', logLevel: 'error' });
const wb = await server.ssrLoadModule('/services/worldBank.ts');
const { SUPPORTED_COUNTRIES } = await server.ssrLoadModule('/constants.ts');

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const retry = async (label, fn) => {
  for (let i = 1; i <= 4; i++) {
    try { return await fn(); } catch (e) {
      console.warn(`${label}: attempt ${i} failed (${e.message})`);
      if (i < 4) await sleep(3000 * i);
    }
  }
  return null;
};

const shared = await retry('US series and exchange rates', () => wb.downloadSharedSeries());
const countries = {};
const failed = [];
for (let i = 0; i < SUPPORTED_COUNTRIES.length; i += 3) {
  await Promise.all(SUPPORTED_COUNTRIES.slice(i, i + 3).map(async (c) => {
    const series = await retry(c.name, async () => {
      const s = await wb.downloadCountrySeries(c.code);
      // A series that had data last time but is empty now usually means the API returned an error page.
      const lost = Object.keys(previous.countries[c.code] ?? {}).filter((code) => previous.countries[c.code][code].length && !s[code]?.length);
      if (lost.length) throw new Error(`no data now for ${lost.join(', ')}`);
      return s;
    });
    if (series) countries[c.code] = series;
    else {
      failed.push(c.name);
      if (previous.countries[c.code]) countries[c.code] = previous.countries[c.code];
    }
  }));
}
await server.close();

const snapshot = {
  fetchedAt: new Date().toISOString().slice(0, 10),
  us: shared?.us ?? previous.us,
  liveRates: shared?.liveRates ?? previous.liveRates,
  countries,
};
if (!shared) failed.push('US series / exchange rates');

// One line per country keeps weekly diffs readable.
const codes = Object.keys(snapshot.countries).sort();
const text = [
  '{',
  `"fetchedAt":${JSON.stringify(snapshot.fetchedAt)},`,
  `"us":${JSON.stringify(snapshot.us)},`,
  `"liveRates":${JSON.stringify(Object.fromEntries(Object.entries(snapshot.liveRates).sort()))},`,
  '"countries":{',
  codes.map((code) => `${JSON.stringify(code)}:${JSON.stringify(snapshot.countries[code])}`).join(',\n'),
  '}}',
  '',
].join('\n');
writeFileSync(FILE, text);
console.log(`Wrote ${FILE}: ${codes.length} countries, ${Object.keys(snapshot.liveRates).length} exchange rates, ${snapshot.fetchedAt}.`);
if (failed.length) {
  console.error(`Failed (previous data kept where available): ${failed.join(', ')}`);
  process.exit(1);
}
