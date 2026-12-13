import { ModelInputs, ScenarioKey } from '../types';

/**
 * Shareable scenarios: inputs the user changed are written to the link as query parameters, e.g.
 * /sanitation-model/malawi?access.dailyTimeForODRural=0.25&macro.mortalityMethod=vsl&effects.reference.hazGain=0
 * Only values that differ from the country's estimated inputs are written. Uncertainty ranges are not.
 */
type Section = Exclude<keyof ModelInputs, 'ranges' | 'effects'>;
const SECTIONS: Section[] = ['macro', 'health', 'nutrition', 'access', 'carbon', 'other', 'investment', 'programme', 'wider'];
const SCENARIOS: ScenarioKey[] = ['conservative', 'reference', 'high', 'threshold'];

const same = (a: unknown, b: unknown) =>
  typeof a === 'number' && typeof b === 'number' ? Math.abs(a - b) <= Math.abs(b) * 1e-9 : a === b;

const format = (value: unknown) => (typeof value === 'number' ? String(Number(value.toPrecision(8))) : String(value));

const diff = (params: URLSearchParams, prefix: string, current: Record<string, unknown>, base: Record<string, unknown>) => {
  for (const [key, value] of Object.entries(current)) {
    if (!same(value, base[key])) params.set(`${prefix}.${key}`, format(value));
  }
};

export const scenarioQuery = (inputs: ModelInputs, baseline: ModelInputs): string => {
  const params = new URLSearchParams();
  for (const section of SECTIONS) {
    diff(params, section, inputs[section] as unknown as Record<string, unknown>, baseline[section] as unknown as Record<string, unknown>);
  }
  for (const k of SCENARIOS) {
    diff(params, `effects.${k}`, inputs.effects[k] as unknown as Record<string, unknown>, baseline.effects[k] as unknown as Record<string, unknown>);
  }
  const text = params.toString();
  return text ? `?${text}` : '';
};

/** Converts a raw query value to the type of the value it replaces; undefined if it doesn't fit. */
const parse = (raw: string, original: unknown): unknown => {
  if (typeof original === 'number') {
    const n = Number.parseFloat(raw);
    return Number.isFinite(n) ? n : undefined;
  }
  if (typeof original === 'boolean') return raw === 'true';
  return raw;
};

/** Applies query parameters to estimated inputs. Unknown keys and values of the wrong type are ignored. */
export const applyScenario = (inputs: ModelInputs, search: string): { inputs: ModelInputs; changed: number } => {
  const params = new URLSearchParams(search);
  const next: ModelInputs = { ...inputs, effects: { ...inputs.effects } };
  let changed = 0;
  params.forEach((raw, name) => {
    const parts = name.split('.');
    if (parts[0] === 'effects') {
      const [, k, key] = parts as [string, ScenarioKey, string];
      if (!SCENARIOS.includes(k) || !key) return;
      const target = { ...(next.effects[k] as unknown as Record<string, unknown>) };
      if (!(key in target)) return;
      const value = parse(raw, target[key]);
      if (value === undefined) return;
      target[key] = value;
      next.effects[k] = target as unknown as ModelInputs['effects'][ScenarioKey];
      changed++;
      return;
    }
    const [section, key] = parts as [Section, string];
    if (!SECTIONS.includes(section) || !key) return;
    const target = { ...(next[section] as unknown as Record<string, unknown>) };
    if (!(key in target)) return;
    const value = parse(raw, target[key]);
    if (value === undefined) return;
    target[key] = value;
    (next as unknown as Record<string, unknown>)[section] = target;
    changed++;
  });
  return { inputs: next, changed };
};
