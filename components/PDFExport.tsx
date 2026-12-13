import React from 'react';
import { Document, Font, Page, StyleSheet, Text, View, pdf } from '@react-pdf/renderer';
import { DataSourceMap, DataSourceInfo, EvidenceTier, ModelInputs, ModelOutputs, YearExplanation } from '../types';
import { calculateModelOutputs, costEntries, excludedEntries, formatNumber } from '../utils/calculations';
import { costLabel } from '../utils/export';
import { beyondMoney, UNPRICED_IMPACTS } from '../utils/beyondMoney';
import { runSimulation } from '../utils/monteCarlo';
import { runSensitivity } from '../utils/uncertainty';
import { runBenefitCostScenarios } from '../utils/benefitCost';
import { SCENARIO_LABELS } from '../utils/programme';
import { TIER_LABELS, WIDER_BY_KEY, WIDER_SHORT } from '../utils/wider';
import { COLOR_PALETTE } from '../constants';

interface SanitationReportProps {
  countryName: string;
  inputs: ModelInputs;
  outputs: ModelOutputs;
  sources: DataSourceMap;
  yearExplanation: YearExplanation | null;
  dataYear: number;
  version: string;
}

// Never split words with hyphens ("sani-tation"); wrap whole words instead.
Font.registerHyphenationCallback((word) => [word]);

// App palette (matches tailwind.config.js).
const C = {
  navy: '#263238',
  navySub: '#9FB0B6',
  tab: '#26A6C1',
  teal: '#0B6E80',
  page: '#EEF1F2',
  line: '#DDE2E4',
  text: '#17181a',
  body: '#334155',
  muted: '#64748b',
  amber: '#92400e',
};

// Built-in PDF fonts: Helvetica / Helvetica-Bold (fontWeight alone does not switch the face).
const BOLD = 'Helvetica-Bold';

const s = StyleSheet.create({
  // NB: set lineHeight per text style. react-pdf resolves an inherited lineHeight against the
  // parent's font size, so large text inheriting it from the page overlaps the next line.
  page: { paddingTop: 0, paddingBottom: 44, paddingHorizontal: 0, fontFamily: 'Helvetica', fontSize: 9.5, color: C.body },
  header: { backgroundColor: C.navy, paddingTop: 20, paddingBottom: 16, paddingHorizontal: 40, marginBottom: 14 },
  eyebrow: { fontSize: 8, lineHeight: 1.2, fontFamily: BOLD, color: C.navySub, letterSpacing: 1.2, textTransform: 'uppercase' },
  titleSmall: { fontSize: 12, lineHeight: 1.2, color: '#d5dde0', marginTop: 8 },
  title: { fontSize: 26, lineHeight: 1.15, fontFamily: BOLD, color: '#ffffff', marginTop: 2 },
  meta: { fontSize: 8.5, lineHeight: 1.3, color: C.navySub, marginTop: 6 },
  accent: { height: 5, width: 96, backgroundColor: C.tab, marginTop: 10 },
  body: { paddingHorizontal: 40 },
  pageTop: { height: 28 },

  statsRow: { flexDirection: 'row', marginBottom: 12 },
  stat: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 6, padding: 12 },
  statMain: { flex: 1.4, borderRadius: 6, padding: 12, backgroundColor: C.teal },
  statGap: { width: 10 },
  statLabel: { fontSize: 7.5, lineHeight: 1.2, fontFamily: BOLD, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.6 },
  statValue: { fontSize: 18, lineHeight: 1.2, fontFamily: BOLD, color: C.text, marginTop: 6 },
  statSub: { fontSize: 8.5, lineHeight: 1.3, color: C.muted, marginTop: 3 },

  lead: { fontSize: 10.5, color: C.text, lineHeight: 1.45, marginBottom: 12 },

  h2: { fontSize: 12, lineHeight: 1.2, fontFamily: BOLD, color: C.text, marginBottom: 5, paddingBottom: 3, borderBottomWidth: 1.5, borderBottomColor: C.navy },
  section: { marginBottom: 12 },
  para: { fontSize: 9.5, lineHeight: 1.45, marginBottom: 5 },
  small: { fontSize: 8.5, lineHeight: 1.4, color: C.muted },

  tableHead: { flexDirection: 'row', borderBottomWidth: 1, borderBottomColor: C.line, paddingBottom: 4, marginBottom: 1 },
  th: { fontSize: 7.5, lineHeight: 1.2, fontFamily: BOLD, color: C.muted, textTransform: 'uppercase', letterSpacing: 0.5 },
  row: { flexDirection: 'row', alignItems: 'center', paddingVertical: 2.5, borderBottomWidth: 0.5, borderBottomColor: C.line },
  cellText: { fontSize: 9, lineHeight: 1.3, color: C.text },

  barTrack: { height: 6, backgroundColor: C.page, borderRadius: 3, flex: 1, marginHorizontal: 8 },
  bar: { height: 6, borderRadius: 3 },

  note: { marginTop: 2 },
  noteText: { fontSize: 8.5, lineHeight: 1.4, color: C.body },

  footerRule: { position: 'absolute', bottom: 30, left: 40, right: 40, height: 0.5, backgroundColor: C.line },
  footerText: { position: 'absolute', bottom: 18, fontSize: 7.5, lineHeight: 1.2, color: C.muted },
});

/** Lower-case a label for use mid-sentence, but leave acronyms ("GDP per capita") alone. */
const inSentence = (label: string) => (/^[A-Z][a-z]/.test(label) ? label[0].toLowerCase() + label.slice(1) : label);
const listJoin = (items: string[]) => (items.length < 2 ? items.join('') : `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`);

/** "US$180.1 million", "MWK 314.1 billion" — readable and never too wide for a cell. */
const money = (value: number, currency = 'USD', digits = 1) => {
  // Plain hyphen: the built-in Helvetica has no Unicode minus sign.
  const prefix = `${value < 0 ? '-' : ''}${currency === 'USD' ? 'US$' : `${currency} `}`;
  const abs = Math.abs(value);
  const units: [number, string][] = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million']];
  for (const [size, word] of units) {
    if (abs >= size) return `${prefix}${(abs / size).toLocaleString('en-US', { maximumFractionDigits: digits })} ${word}`;
  }
  return `${prefix}${Math.round(abs).toLocaleString('en-US')}`;
};

/** "US$40.3–68.9 million": a range in one unit so it fits a narrow column. */
const moneyRange = (low: number, high: number) => {
  const units: [number, string][] = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];
  const [size, word] = units.find(([u]) => Math.abs(high) >= u) ?? [1, ''];
  const f = (v: number) => (v / size).toLocaleString('en-US', { maximumFractionDigits: 1 });
  return `US$${f(low)}–${f(high)}${word ? ` ${word}` : ''}`;
};

/** { numbers: "41.1–76.4", unit: "million" } so a range fits a narrow stat tile. */
const rangeParts = (low: number, high: number) => {
  const units: [number, string][] = [[1e12, 'trillion'], [1e9, 'billion'], [1e6, 'million'], [1e3, 'thousand']];
  const [size, word] = units.find(([u]) => Math.abs(high) >= u) ?? [1, ''];
  const f = (v: number) => (v / size).toLocaleString('en-US', { maximumFractionDigits: 1 });
  return { numbers: `${f(low)}–${f(high)}`, unit: word };
};

const pct = (fraction: number) => `${formatNumber(fraction * 100)}%`;
const people = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(n >= 1e7 ? 0 : 1)} million` : Math.round(n).toLocaleString('en-US'));

const sourceText = (src?: DataSourceInfo) => {
  if (!src) return 'Model input';
  const year = src.actualYear ? ` ${src.actualYear}` : '';
  if (src.sourceName?.startsWith('WHO')) return src.label;
  switch (src.kind) {
    case 'api': return `World Bank${year}`;
    case 'live': return `Live rate${year}`;
    case 'derived': return `Derived${year}`;
    case 'estimate': return 'Model estimate';
    case 'assumption': return src.label;
    case 'user': return 'User input';
    default: return src.label;
  }
};

const Footer = ({ version }: { version: string }) => (
  <>
    <View style={s.footerRule} fixed />
    {/* Static text only: react-pdf's render-prop page numbers did not draw in testing. */}
    <Text style={[s.footerText, { left: 40, right: 40 }]} fixed>
      Sanitation Impact Modeler v{version} · Indicative estimate for advocacy and planning, not an official statistic
    </Text>
  </>
);

export const SanitationReport: React.FC<SanitationReportProps> = ({ countryName, inputs, outputs, sources, yearExplanation, dataYear, version }) => {
  const sim = runSimulation(inputs, 3000);
  const sens = runSensitivity(inputs);
  const drivers = sens.rows.slice(0, 4);
  const range = rangeParts(sim.p5, sim.p95);
  const excluded = excludedEntries(outputs);
  const widerIn = outputs.wider.filter((r) => r.included);
  const scen = runBenefitCostScenarios(inputs);
  const bc = scen[inputs.programme.scenario];
  const method = inputs.macro.mortalityMethod;
  const otherValuations = [
    { m: 'humanCapital', text: `human capital ${money(outputs.mortalityHumanCapitalUSD)}` },
    { m: 'vsl', text: `value of a statistical life ${money(outputs.mortalityVslUSD)}` },
    { m: 'daly', text: `healthy years lost, with illness, ${money(outputs.mortalityDalyUSD)}` },
  ].filter((v) => v.m !== method).map((v) => v.text);
  const beyond = beyondMoney(inputs);
  const breakdown = costEntries(outputs)
    .filter(([, value]) => value > 0)
    .map(([key, value]) => ({ key, label: costLabel(key, outputs), value, share: outputs.totalCostUSD > 0 ? value / outputs.totalCostUSD : 0 }))
    .sort((a, b) => b.value - a.value);
  const maxShare = Math.max(...breakdown.map((b) => b.share), 0.0001);
  const top = breakdown.slice(0, 3).map((b) => b.label.toLowerCase());
  const generated = new Date().toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' });
  const sm = inputs.macro.benchmark === 'safelyManaged';
  const level = sm ? 'safely managed' : 'at least basic';
  const levelShort = sm ? 'safely managed' : 'basic';
  const other = calculateModelOutputs({ ...inputs, macro: { ...inputs.macro, benchmark: sm ? 'basic' : 'safelyManaged' } });

  const keyInputs: [string, string, DataSourceInfo | undefined][] = [
    ['Population', Math.round(inputs.health.population).toLocaleString('en-US'), sources.population],
    ['GDP per person', money(inputs.macro.gdpPerCapita), sources.gdpPerCapita],
    ['Exchange rate', `${formatNumber(inputs.macro.exchangeRate)} ${inputs.macro.currencyCode} per US$`, sources.exchangeRate],
    ['Hourly wage', `US$${inputs.macro.hourlyWage.toFixed(2)}`, sources.hourlyWage],
    ['Diarrhoea caused by unsafe sanitation (WHO)', pct(inputs.health.attributionToSanitation), sources.attributionToSanitation],
    ...(sm ? [] : [['Share of that basic sanitation removes', pct(inputs.health.basicShareOfSanitationBurden), sources.basicShareOfSanitationBurden] as [string, string, DataSourceInfo | undefined]]),
    [`Deaths ${levelShort} sanitation would prevent`, Math.round(outputs.attributableDeaths).toLocaleString('en-US'), sources.diarrheaDeathsUnder5],
    ['Outpatient case / admission', `US$${inputs.health.costOutpatient.toFixed(2)} / US$${inputs.health.costInpatient.toFixed(2)}`, sources.costOutpatient],
    ['Open defecation (urban / rural)', `${pct(inputs.access.openDefecationUrban)} / ${pct(inputs.access.openDefecationRural)}`, sources.openDefecationRural],
    ['Cholera cases a year', Math.round(inputs.other.choleraCasesPerYear).toLocaleString('en-US'), sources.choleraCasesPerYear],
    ['Health loss valued by', method === 'vsl'
      ? 'Value of statistical life (Robinson et al. 2019)'
      : method === 'daly'
        ? `Healthy years lost: DALYs × ${formatNumber(inputs.macro.dalyValueMultiple)} × GDP per person`
        : `Human capital by age at death (${pct(inputs.macro.discountRate)} discount rate)`, undefined],
  ];

  return (
    <Document title={`Cost of poor sanitation: ${countryName}`} subject="Sanitation economic burden brief">
      <Page size="A4" style={s.page} wrap>
        <Footer version={version} />
        <View style={s.header}>
          <Text style={s.eyebrow}>Sanitation economics brief · {dataYear} data</Text>
          <Text style={s.titleSmall}>The cost of poor sanitation</Text>
          <Text style={s.title}>{countryName}</Text>
          <View style={s.accent} />
          <Text style={s.meta}>Generated {generated}</Text>
        </View>

        <View style={s.body}>
          <View style={s.statsRow} wrap={false}>
            <View style={s.statMain}>
              <Text style={[s.statLabel, { color: '#d5ecf0' }]}>Lost every year</Text>
              <Text style={[s.statValue, { color: '#ffffff', fontSize: 20 }]}>{money(outputs.totalCostUSD)}</Text>
              <Text style={[s.statSub, { color: '#d5ecf0' }]}>{money(outputs.totalCostLocal, inputs.macro.currencyCode)}</Text>
            </View>
            <View style={s.statGap} />
            <View style={s.stat}>
              <Text style={s.statLabel}>Share of GDP</Text>
              <Text style={s.statValue}>{formatNumber(outputs.percentGDP)}%</Text>
              <Text style={s.statSub}>of national income</Text>
            </View>
            <View style={s.statGap} />
            <View style={s.stat}>
              <Text style={s.statLabel}>Likely range (90%)</Text>
              <Text style={s.statValue}>{range.numbers}</Text>
              <Text style={s.statSub}>US${range.unit ? ` ${range.unit}` : ''} a year</Text>
            </View>
          </View>

          <Text style={s.lead}>
            Poor sanitation is estimated to cost {countryName} about <Text style={{ fontFamily: BOLD }}>{money(outputs.totalCostUSD)} a year</Text>, equal to{' '}
            <Text style={{ fontFamily: BOLD }}>{formatNumber(outputs.percentGDP)}% of GDP</Text>, compared with everyone having {level} sanitation. The largest losses come from {listJoin(top)}.
            {' '}Giving everyone {level} sanitation would cost about {money(bc.upfrontUSD)} upfront and return about US${bc.ratio.toFixed(2)} for every dollar spent over 20 years ({SCENARIO_LABELS[inputs.programme.scenario].toLowerCase()} evidence scenario; US${scen.conservative.ratio.toFixed(2)} to US${scen.high.ratio.toFixed(2)} across scenarios).
            {' '}Measured against {sm ? 'at least basic' : 'safely managed'} sanitation instead, the loss would be {money(other.totalCostUSD)} a year.
          </Text>

          <View style={s.section} wrap={false}>
            <Text style={s.h2}>Where the losses come from</Text>
            <View style={s.tableHead}>
              <Text style={[s.th, { width: '38%' }]}>Cost category</Text>
              <Text style={[s.th, { flex: 1 }]}> </Text>
              <Text style={[s.th, { width: 80, textAlign: 'right' }]}>US$ per year</Text>
              <Text style={[s.th, { width: 40, textAlign: 'right' }]}>Share</Text>
            </View>
            {breakdown.map((b) => (
              <View key={b.key} style={s.row} wrap={false}>
                <Text style={[s.cellText, { width: '38%' }]}>{b.label}</Text>
                <View style={s.barTrack}>
                  <View style={[s.bar, { width: `${(b.share / maxShare) * 100}%`, backgroundColor: (COLOR_PALETTE as Record<string, string>)[b.key] ?? C.teal }]} />
                </View>
                <Text style={[s.cellText, { width: 80, textAlign: 'right' }]}>{money(b.value)}</Text>
                <Text style={[s.cellText, { width: 40, textAlign: 'right', color: C.muted }]}>{formatNumber(b.share * 100)}%</Text>
              </View>
            ))}
            <Text style={[s.small, { marginTop: 5 }]}>
              Valued other ways, the {method === 'daly' ? 'healthy years' : 'deaths'} line would be: {otherValuations.join('; ')}.
            </Text>
            {excluded.length > 0 && (
              <Text style={[s.small, { marginTop: 3 }]}>
                Shown separately, not in the total (no published estimate for tourism; carbon is worldwide damage, and a cost at the basic benchmark because pit latrines emit more methane than open defecation): {excluded.map(([key, value]) => `${inSentence(costLabel(key, outputs))} ${money(value)}`).join('; ')}.
              </Text>
            )}
            {widerIn.length > 0 && (
              <Text style={[s.small, { marginTop: 3 }]}>
                Wider benefits included at the user's choice. {(Object.keys(TIER_LABELS) as EvidenceTier[])
                  .map((tier) => [tier, widerIn.filter((r) => WIDER_BY_KEY[r.key].tier === tier)] as const)
                  .filter(([, rows]) => rows.length > 0)
                  .map(([tier, rows]) => `${TIER_LABELS[tier]}: ${rows.map((r) => `${inSentence(WIDER_SHORT[r.key])} ${money(r.valueUSD)}`).join(', ')}.`)
                  .join(' ')} Methods: WIDER_BENEFITS.md.
              </Text>
            )}
          </View>

          <View style={s.section} wrap={false}>
            <Text style={s.h2}>Benefit-cost of {levelShort} sanitation for everyone</Text>
            <View style={[s.statsRow, { marginBottom: 6 }]}>
              {[
                ['Return per dollar', `US$${bc.ratio.toFixed(2)}`, `${SCENARIO_LABELS[inputs.programme.scenario].toLowerCase()}; ${scen.conservative.ratio.toFixed(2)}–${scen.high.ratio.toFixed(2)} across scenarios`],
                ['Upfront investment', money(bc.upfrontUSD), `${formatNumber((sm ? bc.safeManagementPeopleUrban + bc.safeManagementPeopleRural : bc.peopleUrban + bc.peopleRural) / 1e6)} million people to reach`],
                ['Net present value', money(bc.npvUSD, 'USD', Math.abs(bc.npvUSD) >= 1e8 && Math.abs(bc.npvUSD) < 1e9 ? 0 : 1),`${bc.horizonYears} years at ${pct(inputs.macro.discountRate)}`],
                ['Payback', bc.paybackYears !== null ? `${formatNumber(bc.paybackYears)} years` : `Over ${bc.horizonYears} yrs`, 'undiscounted'],
              ].map(([label, value, sub], n) => (
                <React.Fragment key={label}>
                  {n > 0 && <View style={s.statGap} />}
                  <View style={[s.stat, { padding: 8 }]}>
                    <Text style={s.statLabel}>{label}</Text>
                    <Text style={[s.statValue, { fontSize: 13, marginTop: 4 }]}>{value}</Text>
                    <Text style={s.statSub}>{sub}</Text>
                  </View>
                </React.Fragment>
              ))}
            </View>
            <Text style={s.small}>
              Present values: benefits {money(bc.pvBenefitUSD)}, costs {money(bc.pvCostUSD)} (building over {inputs.programme.rolloutYears} years, renewals, upkeep{sm ? ', emptying and treatment' : ''}, less value left at the end). Toilets US${formatNumber(inputs.investment.capitalCostUrban)} per person urban, US${formatNumber(inputs.investment.capitalCostRural)} rural, including promotion (Hutton &amp; Varughese 2016); slab upgrades for unimproved latrines (Peletz et al. 2017).
              {sm ? ` Safely managed: ${pct(inputs.programme.sewerShare)} sewer (US$${formatNumber(inputs.investment.sewerCostUrban)} per person urban), the rest onsite (US$${formatNumber(inputs.investment.onsiteCostUrban)}, plus US$${formatNumber(inputs.programme.emptyingCostPerPerson)} a year emptying and treatment).` : ''}
            </Text>
          </View>

          {drivers.length > 0 && (
            <View style={s.section} wrap={false} break>
              <View style={s.pageTop} />
              <Text style={s.h2}>What drives the estimate</Text>
              <Text style={s.para}>
                Changing one input at a time across its plausible range moves the total as shown. With every input at the low end the total is {money(sens.conservative)}; at the high end, {money(sens.upper)}.
              </Text>
              <View style={s.tableHead}>
                <Text style={[s.th, { width: '34%' }]}>Input</Text>
                <Text style={[s.th, { width: 130 }]}>Total, low to high</Text>
                <Text style={[s.th, { flex: 1 }]}>Range based on</Text>
              </View>
              {drivers.map((d) => (
                <View key={d.key} style={s.row} wrap={false}>
                  <Text style={[s.cellText, { width: '34%' }]}>{d.label}</Text>
                  <Text style={[s.cellText, { width: 130 }]}>{moneyRange(Math.min(d.lowTotal, d.highTotal), Math.max(d.lowTotal, d.highTotal))}</Text>
                  <Text style={[s.cellText, { flex: 1, color: C.muted, fontSize: 7.5 }]}>{d.basis.replace(/−/g, '-')}</Text>
                </View>
              ))}
            </View>
          )}

          <View style={s.section} wrap={false}>
            <Text style={s.h2}>Beyond the money</Text>
            <View style={[s.statsRow, { marginBottom: 6 }]}>
              {[
                [people(beyond.womenAndGirls), 'women and girls without a private, decent toilet'],
                [people(beyond.schoolAgeChildren), 'children aged 5–14 without basic sanitation at home'],
                [people(beyond.sharing), 'people sharing a toilet with other households'],
                [people(beyond.withoutSafelyManaged), 'people whose excreta are not safely managed'],
              ].map(([value, label], n) => (
                <React.Fragment key={label}>
                  {n > 0 && <View style={s.statGap} />}
                  <View style={[s.stat, { padding: 8 }]}>
                    <Text style={[s.statValue, { fontSize: 13, marginTop: 0 }]}>{value}</Text>
                    <Text style={s.statSub}>{label}</Text>
                  </View>
                </React.Fragment>
              ))}
            </View>
            <Text style={s.small}>
              Some of the most important effects are not in the default total (the tool can add them as optional lines, labelled by evidence strength): {UNPRICED_IMPACTS.map((item, n) => (
                <React.Fragment key={item.title}>
                  {n > 0 ? '; ' : ''}<Text style={{ fontFamily: BOLD, color: C.body }}>{item.title.toLowerCase()}</Text>, {item.short}
                </React.Fragment>
              ))}.
            </Text>
          </View>

          <View style={s.section} wrap={false}>
            <Text style={s.h2}>Key inputs</Text>
            <View style={s.tableHead}>
              <Text style={[s.th, { width: '38%' }]}>Input</Text>
              <Text style={[s.th, { flex: 1 }]}>Value</Text>
              <Text style={[s.th, { width: 110, textAlign: 'right' }]}>Source</Text>
            </View>
            {keyInputs.map(([label, value, src]) => (
              <View key={label} style={s.row} wrap={false}>
                <Text style={[s.cellText, { width: '38%' }]}>{label}</Text>
                <Text style={[s.cellText, { flex: 1, paddingRight: 8 }]}>{value}</Text>
                <Text style={[s.cellText, { width: 110, textAlign: 'right', color: src?.fallbackUsed ? C.amber : C.muted }]}>
                  {src ? sourceText(src) : 'User choice'}
                </Text>
              </View>
            ))}
            <Text style={[s.small, { marginTop: 5 }]}>
              <Text style={{ fontFamily: BOLD, color: C.body }}>Data year {dataYear}: </Text>
              {yearExplanation
                ? `the latest year with World Bank data for all core indicators${yearExplanation.limiting.length ? ` (${listJoin(yearExplanation.limiting.map(inSentence))} ${yearExplanation.limiting.length > 1 ? 'have' : 'has'} no later data)` : ''}; other inputs use their latest value up to then.`
                : 'live World Bank data were not available, so default values were used.'}
              {yearExplanation && yearExplanation.olderOrMissing.length > 0
                ? ` Older or missing inputs: ${yearExplanation.olderOrMissing.map((o) => `${o.label} (${o.usedYear ?? 'no data, estimated'})`).join(', ')}.`
                : ''}
            </Text>
            {yearExplanation && yearExplanation.core.some((c) => c.latestYear === null) && (
              <Text style={[s.small, { color: C.amber, marginTop: 3 }]}>
                Some core World Bank series could not be loaded when this brief was generated ({yearExplanation.core.filter((c) => c.latestYear === null).map((c) => inSentence(c.label)).join(', ')}), so model estimates were used for them.
              </Text>
            )}
          </View>

          <View style={[s.section, { marginBottom: 0 }]} wrap={false}>
            <Text style={s.h2}>Method and caveats</Text>
            <Text style={[s.small, { color: C.body, marginBottom: 3 }]}>
              Losses are measured against everyone having {level} sanitation (cost of illness and human capital). Diarrhoea uses WHO's 2026 country estimates, measured against basic sanitation connected to a sewer;
              {sm
                ? ' WHO gives no separate effect for safely managed sanitation, so its full sanitation burden is used'
                : ` only the part basic sanitation alone would remove (${pct(inputs.health.basicShareOfSanitationBurden)}) is counted`}, scaled to the {SCENARIO_LABELS[inputs.programme.scenario].toLowerCase()} evidence scenario ({formatNumber(inputs.effects[inputs.programme.scenario].diarrhoeaMorbidity * 21)}% fewer cases with basic sanitation).
              {' '}Child deaths from other causes and child growth depend on how much of each community is covered; household trials found no growth effect, so the conservative scenario counts none.
              {' '}Other inputs come from WHO-CHOICE, World Bank Open Data, published studies or stated assumptions, all editable in the tool; the Evidence tab lists every study used.
            </Text>
          </View>
        </View>
      </Page>
    </Document>
  );
};

export const downloadAdvocacyPdf = async (props: SanitationReportProps) => {
  const blob = await pdf(<SanitationReport {...props} />).toBlob();
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `${props.countryName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-sanitation-brief.pdf`;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
};
