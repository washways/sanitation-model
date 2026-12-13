// Writes EVIDENCE.md from data/evidenceRegistry.json (the single source; the app's Evidence tab reads the same file).
// Usage: node scripts/build-evidence-md.mjs
import { readFileSync, writeFileSync } from 'node:fs';

const reg = JSON.parse(readFileSync(new URL('../data/evidenceRegistry.json', import.meta.url), 'utf8'));
const byId = new Map(reg.studies.map((s) => [s.id, s]));
const names = (ids) => ids.map((id) => byId.get(id)?.short ?? id).join('; ');
const cell = (t) => String(t ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const USE = {
  used: 'Used for a parameter',
  'null-retained': 'Null or unfavourable, kept',
  considered: 'Checked, not used directly',
  unmonetised: 'Unmonetised benefit',
  benchmark: 'Benchmark only',
};

const md = [];
md.push('# Evidence and parameter registry', '');
md.push(`Registry version ${reg.version}, studies checked ${reg.checked}. Generated from \`data/evidenceRegistry.json\` by \`node scripts/build-evidence-md.mjs\`; edit the JSON, not this file.`, '');
md.push(reg.note, '');

md.push('## Effect sizes by scenario', '');
md.push('Modelling scenarios, not pooled causal estimates. Community effects apply from zero to full community coverage, scaled by the dose-response curve.', '');
md.push('| Parameter | Conservative | Reference | Higher impact | Coverage threshold | Notes | Sources |');
md.push('|---|---|---|---|---|---|---|');
for (const p of reg.parameters) {
  md.push(`| ${cell(p.name)} | ${cell(p.conservative)} | ${cell(p.reference)} | ${cell(p.high)} | ${cell(p.threshold)} | ${cell(p.unit)} | ${cell(names(p.sources))} |`);
}
md.push('');

md.push('## Intervention types', '');
md.push('| Intervention | How it is modelled | Evidence |');
md.push('|---|---|---|');
for (const v of reg.interventions) md.push(`| ${cell(v.name)} | ${cell(v.modelled)} | ${cell(v.evidence)} |`);
md.push('');

md.push('## Causal pathways', '');
md.push('| Pathway | Level | Mechanism | Driven by | Valued as | Overlap handled by |');
md.push('|---|---|---|---|---|---|');
for (const p of reg.pathways) md.push(`| ${cell(p.name)} | ${cell(p.level)} | ${cell(p.mechanism)} | ${cell(p.driver)} | ${cell(p.monetised)} | ${cell(p.overlap)} |`);
md.push('');

md.push('## Studies', '');
for (const [use, label] of Object.entries(USE)) {
  const list = reg.studies.filter((s) => s.use === use);
  if (!list.length) continue;
  md.push(`### ${label}`, '');
  for (const s of list) {
    md.push(`#### ${s.short}`, '');
    md.push(`${s.citation} ${s.link}`, '');
    md.push(`- **Evidence type:** ${s.evidenceType}. ${s.design}; ${s.setting}.`);
    md.push(`- **Intervention:** ${s.intervention}. **Outcome:** ${s.outcome}.`);
    md.push(`- **Result:** ${s.estimate}`);
    md.push(`- **In the model:** ${s.usedFor}`);
    md.push(`- **Caveats and overlap:** ${s.caveats}`, '');
  }
}

md.push('## Not valued in money', '');
md.push('| Benefit | Evidence | Why not valued | Sources |');
md.push('|---|---|---|---|');
for (const u of reg.unmonetised) md.push(`| ${cell(u.item)} | ${cell(u.status)} | ${cell(u.why)} | ${cell(names(u.sources))} |`);
md.push('');

md.push('## Data gaps', '');
for (const g of reg.gaps) md.push(`- ${g}`);
md.push('');

writeFileSync(new URL('../EVIDENCE.md', import.meta.url), md.join('\n'));
console.log(`EVIDENCE.md: ${reg.studies.length} studies, ${reg.parameters.length} parameters`);
