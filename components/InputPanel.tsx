
import React, { useState, useEffect } from 'react';
import { ModelInputs, MacroInputs, HealthInputs, NutritionInputs, AccessTimeInputs, OtherCostsInputs, CarbonInputs, InvestmentInputs, WiderInputs, DataSourceInfo, DataSourceMap, ProgrammeInputs, ScenarioEffects, ScenarioKey, Delivery, DoseResponse, CoverageSpread } from '../types';
import { EMISSION_PRESETS, SM_EMISSION_PRESETS } from '../constants';
import { COVERAGE_SPREAD_LABELS, DELIVERY_LABELS, DELIVERY_PRESETS, DOSE_RESPONSE_LABELS, SCENARIO_LABELS } from '../utils/programme';
import { getSourceToneClasses, getSourceTooltip, getSourceYearLabel } from '../utils/dataSources';

interface InputPanelProps {
  inputs: ModelInputs;
  sources?: DataSourceMap;
  onUpdate: (newInputs: ModelInputs) => void;
}

const InputGroup = ({ title, children, isOpen, onToggle }: { title: string, children?: React.ReactNode, isOpen: boolean, onToggle: () => void }) => (
  <div className="border border-slate-200 rounded-lg mb-4 overflow-hidden bg-white transition-all duration-200">
    <button 
      className={`w-full px-4 py-3 text-left font-bold flex justify-between items-center transition-colors ${isOpen ? 'bg-slate-50 text-brand-dark' : 'bg-white text-slate-600 hover:bg-slate-50'}`}
      onClick={onToggle}
    >
      <span className="text-base">{title}</span>
      <span className={`transform transition-transform duration-200 ${isOpen ? 'rotate-180 text-brand-primary' : 'text-slate-400'}`}>▼</span>
    </button>
    {isOpen && <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-5 bg-white">{children}</div>}
  </div>
);

const SourceBadge = ({ source }: { source?: DataSourceInfo }) => {
    if (!source) return null;

    const colorClass = getSourceToneClasses(source);
    const tooltip = getSourceTooltip(source);
    const yearLabel = getSourceYearLabel(source);

    const icon = source.tone === 'success' ? (
        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    ) : (
        <svg className="w-3 h-3 mr-1" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
    );

    return (
        <div
            className={`flex items-center gap-1 text-[10px] px-2 py-1 rounded border mt-1.5 w-fit ${colorClass}`}
            title={tooltip}
        >
            {icon}
            <span className="truncate max-w-[180px]">{source.label}</span>
            {yearLabel && (
                <span className="font-bold whitespace-nowrap">
                    {yearLabel}
                </span>
            )}
        </div>
    );
};

const formatPct = (share: number) => `${(share * 100).toFixed(share < 0.1 ? 1 : 0)}%`;

const formatForDisplay = (num: number, useSeparators: boolean = true): string => {
    if (num === null || num === undefined || isNaN(num)) return '';
    if (num === 0) return '0';
    
    // Rule: > 10 (abs) round to nearest integer and add commas (if allowed)
    if (Math.abs(num) >= 10) {
        const rounded = Math.round(num);
        return useSeparators ? rounded.toLocaleString('en-US') : rounded.toString();
    }
    
    // Rule: <= 10, allow decimals (max 2 for inputs typically)
    // small weights such as 0.035 need a third decimal
    return num.toLocaleString('en-US', { maximumFractionDigits: Math.abs(num) < 0.1 ? 3 : 2 });
};

interface NumberFieldProps {
    label: string;
    value: number;
    onChange: (val: number) => void;
    step?: number;
    unit?: string;
    source?: DataSourceInfo;
    noSeparator?: boolean;
}

const NumberField = ({ label, value, onChange, step = 1, unit, source, noSeparator = false }: NumberFieldProps) => {
    const [displayValue, setDisplayValue] = useState(formatForDisplay(value, !noSeparator));
    const [active, setActive] = useState(false);

    // Sync internal state when external value changes
    useEffect(() => {
        if (!active) {
            setDisplayValue(formatForDisplay(value, !noSeparator));
        }
    }, [value, active, noSeparator]);

    const handleFocus = () => {
        setActive(true);
        // Show raw number on focus for easier editing
        setDisplayValue(value.toString());
    };

    const handleBlur = () => {
        setActive(false);
        // Re-format on blur
        setDisplayValue(formatForDisplay(value, !noSeparator));
    };

    const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        const val = e.target.value;
        setDisplayValue(val);

        // Strip commas for parsing
        const cleanVal = val.replace(/,/g, '');
        
        if (cleanVal === '' || cleanVal === '-') {
            if (cleanVal === '') onChange(0);
            return;
        }

        const num = parseFloat(cleanVal);
        if (!isNaN(num)) {
            onChange(num);
        }
    };

    return (
        <div className="flex flex-col">
            <label className="text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">{label}</label>
            <div className="relative">
                <input 
                    type="text"
                    inputMode="decimal"
                    value={displayValue}
                    onChange={handleChange}
                    onFocus={handleFocus}
                    onBlur={handleBlur}
                    className={`w-full border border-slate-300 rounded px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all font-mono ${active ? 'bg-white' : 'bg-slate-50'}`}
                />
                {unit && (
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400 pointer-events-none">
                        {unit}
                    </span>
                )}
            </div>
            {source && <SourceBadge source={source} />}
        </div>
    );
};

interface SelectFieldProps {
    label: string;
    value: string;
    options: {label: string; value: string}[];
    onChange: (val: string) => void;
    source?: DataSourceInfo;
}

const SelectField = ({ label, value, options, onChange, source }: SelectFieldProps) => (
    <div className="flex flex-col">
        <label className="text-xs font-bold text-slate-700 mb-1.5 uppercase tracking-wide">{label}</label>
        <div className="relative">
             <select 
                value={value}
                onChange={(e) => onChange(e.target.value)}
                className="w-full border border-slate-300 rounded px-3 py-2 text-sm text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary focus:border-brand-primary transition-all appearance-none"
            >
                {options.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                ))}
            </select>
            <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-500">
                <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" /></svg>
            </div>
        </div>
        {source && <SourceBadge source={source} />}
    </div>
);

const IncludeToggle = ({ checked, onChange, children }: { checked: boolean; onChange: (v: boolean) => void; children: React.ReactNode }) => (
  <div className="md:col-span-2 bg-slate-50 p-3 rounded border border-line text-xs text-slate-600 leading-relaxed">
    {children}
    <label className="flex items-center gap-2 mt-2 font-semibold text-slate-700 cursor-pointer">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} className="accent-brand-primary" />
      Include in the total
    </label>
  </div>
);

/** Small number box for the scenario table. */
const CellInput = ({ value, onChange, step = 0.01, label }: { value: number; onChange: (v: number) => void; step?: number; label: string }) => (
  <input
    type="number"
    aria-label={label}
    value={value}
    step={step}
    onChange={(e) => { const n = parseFloat(e.target.value); if (!isNaN(n)) onChange(n); }}
    className="w-full border border-slate-300 rounded px-2 py-1 text-sm font-mono text-slate-900 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-brand-primary"
  />
);

const EFFECT_ROWS: { key: keyof ScenarioEffects; label: string; hint: string; step: number }[] = [
  { key: 'diarrhoeaMorbidity', label: 'Diarrhoea illness (× WHO)', hint: 'Multiplier on the cases avoided from WHO 2026. WHO implies a 21% reduction with basic sanitation, so 0.67 = 14%, 0.24 = 5%, 1.14 = 24%', step: 0.01 },
  { key: 'diarrhoeaMortality', label: 'Diarrhoea deaths (× WHO)', hint: 'Multiplier on the diarrhoea deaths avoided (same scale)', step: 0.01 },
  { key: 'childMortalityOR', label: 'All-cause child deaths (odds ratio)', hint: 'Zero to full community coverage; 1 = no effect', step: 0.01 },
  { key: 'hazGain', label: 'Child height-for-age (+SD)', hint: 'Zero to full community coverage; 0 = no effect', step: 0.01 },
];

const ProgrammeSection = ({ inputs, sources, onUpdate, isOpen, onToggle }: {
  inputs: ModelInputs; sources: DataSourceMap; onUpdate: (i: ModelInputs) => void; isOpen: boolean; onToggle: () => void;
}) => {
  const p = inputs.programme;
  const sm = inputs.macro.benchmark === 'safelyManaged';
  const set = <K extends keyof ProgrammeInputs>(key: K, val: ProgrammeInputs[K]) =>
    onUpdate({ ...inputs, programme: { ...p, [key]: val } });
  const setDelivery = (d: Delivery) => onUpdate({ ...inputs, programme: { ...p, delivery: d, ...DELIVERY_PRESETS[d] } });
  const setEffect = (k: ScenarioKey, key: keyof ScenarioEffects, v: number) =>
    onUpdate({ ...inputs, effects: { ...inputs.effects, [k]: { ...inputs.effects[k], [key]: v } } });
  const assumption = (notes: string): DataSourceInfo => ({ label: 'Model assumption', kind: 'assumption', tone: 'neutral', notes });
  return (
    <InputGroup title="1. Programme and Evidence" isOpen={isOpen} onToggle={onToggle}>
      <p className="md:col-span-2 text-xs text-slate-500 leading-relaxed">
        What is being appraised and which evidence is used. Household effects (diarrhoea) depend on how many people the programme reaches and how well facilities are used. Community effects (all-cause child deaths, child growth) depend on <strong>community coverage</strong> and reach everyone, including households that already had a toilet. See the Evidence tab for every source.
      </p>
      <SelectField label="Evidence Scenario" value={p.scenario}
        options={(Object.keys(SCENARIO_LABELS) as ScenarioKey[]).map((k) => ({ label: SCENARIO_LABELS[k], value: k }))}
        onChange={(v) => set('scenario', v as ScenarioKey)}
        source={assumption('Modelling scenarios from the revision brief, not pooled estimates. Conservative: diarrhoea −5%, no effect on deaths or growth. Reference: diarrhoea −14%, child deaths −10%, growth +0.10 SD at full coverage. Higher impact: −24%, −21%, +0.18 SD. Coverage threshold: reference with growth +0.30 SD. All are shown in the results.')} />
      <SelectField label="Coverage Dose-Response" value={p.doseResponse}
        options={(Object.keys(DOSE_RESPONSE_LABELS) as DoseResponse[]).map((k) => ({ label: DOSE_RESPONSE_LABELS[k], value: k }))}
        onChange={(v) => set('doseResponse', v as DoseResponse)}
        source={assumption('How community effects grow with coverage. Threshold: nothing below 50%, full effect from 75% (Cameron et al. 2022), evidence-informed but not established everywhere. The S-curve (default) is a smooth version centred at 50%. All four shapes are compared in the benefit-cost panel.')} />
      <SelectField label="Coverage Across Communities" value={p.coverageSpread}
        options={(Object.keys(COVERAGE_SPREAD_LABELS) as CoverageSpread[]).map((k) => ({ label: COVERAGE_SPREAD_LABELS[k], value: k }))}
        onChange={(v) => set('coverageSpread', v as CoverageSpread)}
        source={assumption('National coverage is an average: some communities are far above it and some far below, and with a threshold that matters. With no subnational data the model spreads coverage around the national average (beta distribution: moderate = concentration 6, wide = 2). Each community gains from its own starting point.')} />
      {!sm && (
        <SelectField label="Delivery (Basic Benchmark)" value={p.delivery}
          options={(Object.keys(DELIVERY_LABELS) as Delivery[]).map((k) => ({ label: DELIVERY_LABELS[k], value: k }))}
          onChange={(v) => setDelivery(v as Delivery)}
          source={assumption('Household latrines: households that take one up (default 50% reached, 80% use). Community-wide ODF: open defecation ended across communities (90% reached), but some latrines stay unimproved (60% improved). Improved basic for everyone: everyone reached. Changing this resets reach, share improved and use.')} />
      )}
      <NumberField label="Community Coverage Today" value={p.baselineCoverage * 100} onChange={(v) => set('baselineCoverage', v / 100)} step={0.1} unit="%" source={sources['baselineCoverage']} />
      {!sm && <NumberField label="People Reached (of Those Without Basic)" value={p.uptake * 100} onChange={(v) => set('uptake', v / 100)} unit="%" source={assumption('Share of people without basic sanitation who get a facility. Household programmes often reach only part of a community.')} />}
      {!sm && <NumberField label="Facilities Built That Are Improved" value={p.improvedShare * 100} onChange={(v) => set('improvedShare', v / 100)} unit="%" source={assumption('Unimproved latrines (no slab) end open defecation but are treated as unsafe, as in WHO\'s burden estimates: no health effect is counted for them.')} />}
      <NumberField label="Consistent Use" value={p.useRate * 100} onChange={(v) => set('useRate', v / 100)} unit="%" source={assumption('About 85% is typical of the trials behind the effect sizes, so 85% changes nothing. Lower use scales benefits down; higher use is not assumed to add benefit.')} />
      <NumberField label="Working and Services Continuing" value={p.functionality * 100} onChange={(v) => set('functionality', v / 100)} unit="%" source={assumption('Facilities in working order, with emptying and water where needed. 90% is typical of the trials, so it changes nothing.')} />
      <NumberField label="Water Reliability (Flush Systems)" value={p.waterReliability * 100} onChange={(v) => set('waterReliability', v / 100)} unit="%" source={assumption('Pour-flush, septic and sewer systems need water. Lower reliability reduces their benefit. 100% = no water constraint.')} />
      <label className="flex items-center gap-2 text-xs font-bold text-slate-700 uppercase tracking-wide cursor-pointer self-end pb-2">
        <input type="checkbox" checked={p.climateResilient} onChange={(e) => set('climateResilient', e.target.checked)} className="accent-brand-primary" />
        Climate-resilient design
      </label>
      {sm && (
        <>
          <NumberField label="Served by Sewer (Rest Onsite)" value={p.sewerShare * 100} onChange={(v) => set('sewerShare', v / 100)} unit="%" source={assumption('0% = safely managed onsite sanitation (emptying, transport and treatment of sludge); 100% = sewerage with wastewater treatment. 50% is the World Bank study\'s baseline mix.')} />
          <NumberField label="Onsite Achieves (of Sewer's Extra Benefit)" value={p.onsiteSafeEffect * 100} onChange={(v) => set('onsiteSafeEffect', v / 100)} unit="%" source={assumption('Sewer connection RR 0.53 vs basic without sewer RR 0.79 (Wolf et al. 2022). There is no direct estimate for safely managed onsite sanitation; halfway (50%) is a modelled assumption, range 0–100%.')} />
          <NumberField label="Emptying and Treatment / Person / Year" value={p.emptyingCostPerPerson} onChange={(v) => set('emptyingCostPerPerson', v)} step={0.1} unit="$" source={sources['emptyingCostPerPerson']} />
        </>
      )}
      <NumberField label="Appraisal Period" value={p.horizonYears} onChange={(v) => set('horizonYears', v)} unit="yrs" source={assumption('Costs and benefits are counted over this period and discounted to today. Facilities are renewed at the end of their life; what is left at the end is credited.')} />
      <NumberField label="Years to Reach Everyone" value={p.rolloutYears} onChange={(v) => set('rolloutYears', v)} unit="yrs" source={assumption('Building is spread evenly over these years and benefits phase in as facilities are completed.')} />

      <div className="md:col-span-2 border border-line rounded p-3">
        <h4 className="text-xs font-bold text-slate-500 uppercase mb-2">Effect sizes by scenario</h4>
        <table className="w-full text-xs">
          <thead>
            <tr className="text-left text-slate-500">
              <th className="font-bold pb-1 pr-2">Effect</th>
              {(Object.keys(SCENARIO_LABELS) as ScenarioKey[]).map((k) => (
                <th key={k} className={`font-bold pb-1 px-1 ${k === p.scenario ? 'text-brand-primary' : ''}`}>{SCENARIO_LABELS[k]}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {EFFECT_ROWS.map((row) => (
              <tr key={row.key} className="border-t border-slate-100">
                <td className="py-1.5 pr-2 text-slate-700" title={row.hint}>{row.label}</td>
                {(Object.keys(SCENARIO_LABELS) as ScenarioKey[]).map((k) => (
                  <td key={k} className="py-1.5 px-1">
                    <CellInput label={`${row.label}, ${SCENARIO_LABELS[k]}`} value={inputs.effects[k][row.key]} step={row.step} onChange={(v) => setEffect(k, row.key, v)} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-[11px] text-slate-500 mt-2 leading-relaxed">
          Diarrhoea multipliers: WHO's burden implies a 21% reduction with basic sanitation, so 0.67 = 14%. Child deaths counted are the larger of the diarrhoea deaths and the all-cause estimate, never the sum. Growth is valued only for children who survive. Cognitive gains are not valued separately, because the earnings loss from stunting already captures part of them. Severe and persistent diarrhoea are part of the diarrhoea cases, not extra cases.
        </p>
      </div>
    </InputGroup>
  );
};

export const InputPanel: React.FC<InputPanelProps> = ({ inputs, sources = {}, onUpdate }) => {
  const [openSection, setOpenSection] = useState<string>('macro');

  const toggle = (sec: string) => setOpenSection(openSection === sec ? '' : sec);

  const updateMacro = (key: keyof MacroInputs, val: number | string) => {
    onUpdate({ ...inputs, macro: { ...inputs.macro, [key]: val } });
  };
  const updateHealth = (key: keyof HealthInputs, val: number) => {
    onUpdate({ ...inputs, health: { ...inputs.health, [key]: val } });
  };
  const updateNutrition = (key: keyof NutritionInputs, val: number | boolean) => {
    onUpdate({ ...inputs, nutrition: { ...inputs.nutrition, [key]: val } });
  };
  const updateAccess = (key: keyof AccessTimeInputs, val: number) => {
    onUpdate({ ...inputs, access: { ...inputs.access, [key]: val } });
  };
  const updateInvestment = (key: keyof InvestmentInputs, val: number) => {
    onUpdate({ ...inputs, investment: { ...inputs.investment, [key]: val } });
  };
  const minutes = (hours: number) => Math.round(hours * 60 * 10) / 10;
  const updateCarbon = (key: keyof CarbonInputs, val: number | string | boolean) => {
    // If source changes, update factor using presets
    if (key === 'smEmissionsSource') {
        const preset = val === 'WellRun' ? SM_EMISSION_PRESETS.WellRun : val === 'PoorlyRun' ? SM_EMISSION_PRESETS.PoorlyRun : inputs.carbon.smEmissions;
        onUpdate({ ...inputs, carbon: { ...inputs.carbon, smEmissionsSource: val as CarbonInputs['smEmissionsSource'], smEmissions: preset } });
    } else if (key === 'smEmissions') {
        onUpdate({ ...inputs, carbon: { ...inputs.carbon, smEmissions: val as number, smEmissionsSource: 'Custom' } });
    } else if (key === 'emissionFactorSource') {
        let newFactor = inputs.carbon.emissionFactor;
        if (val === 'IPCC') newFactor = EMISSION_PRESETS.IPCC;
        if (val === 'Measured') newFactor = EMISSION_PRESETS.Measured;

        onUpdate({
            ...inputs,
            carbon: {
                ...inputs.carbon,
                emissionFactorSource: val as 'Measured'|'IPCC'|'Custom',
                emissionFactor: newFactor
            } 
        });
    } else {
        onUpdate({ ...inputs, carbon: { ...inputs.carbon, [key]: val } });
    }
  };
  const updateOther = (key: keyof OtherCostsInputs, val: number | boolean) => {
    onUpdate({ ...inputs, other: { ...inputs.other, [key]: val } });
  };
  const updateWider = (key: keyof WiderInputs, val: number) => {
    onUpdate({ ...inputs, wider: { ...inputs.wider, [key]: val } });
  };
  const w = inputs.wider;
  const pctField = (label: string, key: keyof WiderInputs, step = 0.1) => (
    <NumberField label={label} value={(w[key] as number) * 100} onChange={(v) => updateWider(key, v / 100)} step={step} unit="%" source={sources[key]} />
  );
  const numField = (label: string, key: keyof WiderInputs, step = 0.01, unit?: string) => (
    <NumberField label={label} value={w[key] as number} onChange={(v) => updateWider(key, v)} step={step} unit={unit} source={sources[key]} />
  );
  const WiderHeading = ({ children, on }: { children: React.ReactNode; on: boolean }) => (
    <h4 className="md:col-span-2 text-xs font-bold text-slate-500 uppercase mt-2">
      {children} <span className="normal-case font-normal">({on ? 'in total' : 'not in total'})</span>
    </h4>
  );

  return (
    <div className="w-full">
      <ProgrammeSection inputs={inputs} sources={sources} onUpdate={onUpdate} isOpen={openSection === 'programme'} onToggle={() => toggle('programme')} />

      <InputGroup title="2. Macroeconomic Inputs" isOpen={openSection === 'macro'} onToggle={() => toggle('macro')}>
        <NumberField 
            label="Analysis Year" 
            value={inputs.macro.analysisYear} 
            onChange={(v) => updateMacro('analysisYear', v)} 
            source={sources['analysisYear']}
            noSeparator={true}
        />
        <NumberField 
            label={`Exchange Rate (LCU per USD)`} 
            value={inputs.macro.exchangeRate} 
            onChange={(v) => updateMacro('exchangeRate', v)} 
            source={sources['exchangeRate']}
        />
        <NumberField 
            label="GDP Per Capita (USD)" 
            value={inputs.macro.gdpPerCapita} 
            onChange={(v) => updateMacro('gdpPerCapita', v)} 
            source={sources['gdpPerCapita']}
        />
        <NumberField 
            label="Hourly Wage (USD)" 
            value={inputs.macro.hourlyWage} 
            onChange={(v) => updateMacro('hourlyWage', v)} 
            step={0.01}
            source={sources['hourlyWage']}
        />
        
        <div className="md:col-span-2 border-t border-slate-100 pt-4 mt-2">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SelectField 
                    label="Mortality Valuation Method"
                    value={inputs.macro.mortalityMethod}
                    options={[
                        {label: 'Human Capital Approach (Lost GDP)', value: 'humanCapital'},
                        {label: 'Value of Statistical Life (VSL)', value: 'vsl'},
                        {label: 'Healthy Years Lost (DALYs × GDP)', value: 'daly'}
                    ]}
                    onChange={(v) => updateMacro('mortalityMethod', v)}
                    source={sources['mortalityMethod']}
                />
                
                <NumberField
                    label="Discount Rate"
                    value={inputs.macro.discountRate * 100}
                    onChange={(v) => updateMacro('discountRate', v / 100)}
                    step={0.1}
                    unit="%"
                    source={sources['discountRate']}
                />
            </div>
            <div className="mt-4 border border-line rounded p-3">
                <h4 className="text-xs font-bold text-slate-500 uppercase">Used only for the value of a statistical life</h4>
                <p className="text-xs text-slate-500 mt-1 mb-3">
                    The value of a statistical life is taken from the United States (160 × US income per person) and scaled down to this country's income. These two inputs set that scaling; they do not describe this country's economy.
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <NumberField
                        label="VSL Income Elasticity"
                        value={inputs.macro.vslIncomeElasticity}
                        onChange={(v) => updateMacro('vslIncomeElasticity', v)}
                        step={0.1}
                        source={sources['vslIncomeElasticity']}
                    />
                    <NumberField
                        label="United States GDP per Person (USD, reference)"
                        value={inputs.macro.usGdpPerCapita}
                        onChange={(v) => updateMacro('usGdpPerCapita', v)}
                        source={sources['usGdpPerCapita']}
                    />
                </div>
            </div>
            <div className="mt-4 border border-line rounded p-3">
                <h4 className="text-xs font-bold text-slate-500 uppercase">Used only for healthy years lost (DALYs)</h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mt-3">
                    <NumberField
                        label="Value of One DALY (× GDP per Person)"
                        value={inputs.macro.dalyValueMultiple}
                        onChange={(v) => updateMacro('dalyValueMultiple', v)}
                        step={0.1}
                        source={sources['dalyValueMultiple']}
                    />
                </div>
            </div>
            <div className="mt-3 bg-slate-50 text-slate-600 text-xs p-3 rounded border border-slate-200">
                <strong>Human capital</strong> (default) values each death at the output lost over the rest of the person's working life (ages 15–64), discounted, so it depends on age at death. <strong>Value of statistical life</strong> is what people would pay to reduce their risk of dying (Robinson et al. 2019). <strong>Healthy years lost</strong> values every year of healthy life lost to death or illness (WHO DALYs) at a multiple of GDP per person, as health cost-effectiveness studies do; it also counts illness. The results show all three.
            </div>
        </div>
      </InputGroup>

      <InputGroup title="3. Health (Diarrhoea, Child Deaths)" isOpen={openSection === 'health'} onToggle={() => toggle('health')}>
        <NumberField label="Total Population" value={inputs.health.population} onChange={(v) => updateHealth('population', v)} source={sources['population']} />
        <NumberField label="Population Under 5" value={inputs.health.under5Share * 100} onChange={(v) => updateHealth('under5Share', v / 100)} step={0.1} unit="%" source={sources['under5Share']} />
        <NumberField label="Population Aged 5–14" value={inputs.health.children5to14Share * 100} onChange={(v) => updateHealth('children5to14Share', v / 100)} step={0.1} unit="%" source={sources['children5to14Share']} />
        <NumberField
            label="Share Caused by Unsafe Sanitation"
            value={inputs.health.attributionToSanitation * 100} 
            onChange={(v) => updateHealth('attributionToSanitation', v / 100)} 
            step={1} 
            unit="%" 
            source={sources['attributionToSanitation']}
        />
        <NumberField
            label="Share of That Removed by Basic"
            value={inputs.health.basicShareOfSanitationBurden * 100}
            onChange={(v) => updateHealth('basicShareOfSanitationBurden', v / 100)}
            step={1}
            unit="%"
            source={sources['basicShareOfSanitationBurden']}
        />
        <p className="md:col-span-2 text-xs text-slate-500 leading-relaxed">
            WHO measures the sanitation burden against everyone having basic sanitation connected to a sewer. With the basic benchmark only the part that basic sanitation alone would remove is counted ({formatPct(inputs.health.attributionToSanitation * inputs.health.basicShareOfSanitationBurden)} of diarrhoea); with safely managed, all of it ({formatPct(inputs.health.attributionToSanitation)}).
        </p>

        <div className="md:col-span-2 grid grid-cols-2 gap-4 border p-3 rounded bg-slate-50/50">
            <h4 className="col-span-2 text-xs font-bold text-slate-400 uppercase">Under 5 Years</h4>
            <NumberField label="Incidence (Cases/Year)" value={inputs.health.diarrheaIncidenceUnder5} onChange={(v) => updateHealth('diarrheaIncidenceUnder5', v)} step={0.1} source={sources['diarrheaIncidenceUnder5']} />
            <NumberField label="All Diarrhoea Deaths / Year" value={inputs.health.diarrheaDeathsUnder5} onChange={(v) => updateHealth('diarrheaDeathsUnder5', v)} source={sources['diarrheaDeathsUnder5']} />
        </div>
        
        <div className="md:col-span-2 grid grid-cols-2 gap-4 border p-3 rounded bg-slate-50/50">
             <h4 className="col-span-2 text-xs font-bold text-slate-400 uppercase">Over 5 Years</h4>
            <NumberField label="Incidence (Cases/Year)" value={inputs.health.diarrheaIncidenceOver5} onChange={(v) => updateHealth('diarrheaIncidenceOver5', v)} step={0.1} source={sources['diarrheaIncidenceOver5']} />
            <NumberField label="All Diarrhoea Deaths / Year" value={inputs.health.diarrheaDeathsOver5} onChange={(v) => updateHealth('diarrheaDeathsOver5', v)} source={sources['diarrheaDeathsOver5']} />
            <NumberField label="Average Age at Death" value={inputs.health.ageAtDeathOver5} onChange={(v) => updateHealth('ageAtDeathOver5', v)} unit="yrs" source={sources['ageAtDeathOver5']} />
        </div>

        <NumberField label="All Diarrhoea DALYs / Year" value={inputs.health.diarrheaDalys} onChange={(v) => updateHealth('diarrheaDalys', v)} source={sources['diarrheaDalys']} />

        <NumberField label="Treatment Seeking Rate" value={inputs.health.treatmentSeekingRate * 100} onChange={(v) => updateHealth('treatmentSeekingRate', v/100)} unit="%" source={sources['treatmentSeekingRate']} />
        <NumberField label="Outpatient Case (USD)" value={inputs.health.costOutpatient} onChange={(v) => updateHealth('costOutpatient', v)} step={0.1} unit="$" source={sources['costOutpatient']} />
        <NumberField label="Hospital Admission (USD)" value={inputs.health.costInpatient} onChange={(v) => updateHealth('costInpatient', v)} step={0.1} unit="$" source={sources['costInpatient']} />
        <NumberField label="Under-5 Deaths / 1,000 Births (All Causes)" value={inputs.health.under5MortalityRate} onChange={(v) => updateHealth('under5MortalityRate', v)} step={0.1} source={sources['under5MortalityRate']} />
        <div />
        <NumberField label="Health Spending Paid Out of Pocket" value={inputs.health.outOfPocketShare * 100} onChange={(v) => updateHealth('outOfPocketShare', v / 100)} step={0.1} unit="%" source={sources['outOfPocketShare']} />
        <NumberField label="Health Spending Paid by Government" value={inputs.health.governmentHealthShare * 100} onChange={(v) => updateHealth('governmentHealthShare', v / 100)} step={0.1} unit="%" source={sources['governmentHealthShare']} />
      </InputGroup>

      <InputGroup title="4. Access Time (Open Defecation, Shared Toilets)" isOpen={openSection === 'access'} onToggle={() => toggle('access')}>
        <NumberField label="Urban Population" value={inputs.access.urbanShare * 100} onChange={(v) => updateAccess('urbanShare', v / 100)} step={0.1} unit="%" source={sources['urbanShare']} />
        <div />
        <NumberField label="Open Defecation, Urban" value={inputs.access.openDefecationUrban * 100} onChange={(v) => updateAccess('openDefecationUrban', v / 100)} step={0.1} unit="%" source={sources['openDefecationUrban']} />
        <NumberField label="Open Defecation, Rural" value={inputs.access.openDefecationRural * 100} onChange={(v) => updateAccess('openDefecationRural', v / 100)} step={0.1} unit="%" source={sources['openDefecationRural']} />
        <NumberField label="Extra Minutes / Day, Urban" value={minutes(inputs.access.dailyTimeForODUrban)} onChange={(v) => updateAccess('dailyTimeForODUrban', v / 60)} step={1} unit="min" source={sources['dailyTimeForODUrban']} />
        <NumberField label="Extra Minutes / Day, Rural" value={minutes(inputs.access.dailyTimeForODRural)} onChange={(v) => updateAccess('dailyTimeForODRural', v / 60)} step={1} unit="min" source={sources['dailyTimeForODRural']} />
        <NumberField label="Sharing a Toilet, Urban" value={inputs.access.sharedUrban * 100} onChange={(v) => updateAccess('sharedUrban', v / 100)} step={0.1} unit="%" source={sources['sharedUrban']} />
        <NumberField label="Sharing a Toilet, Rural" value={inputs.access.sharedRural * 100} onChange={(v) => updateAccess('sharedRural', v / 100)} step={0.1} unit="%" source={sources['sharedRural']} />
        <NumberField label="Extra Minutes / Day, Shared Toilet" value={minutes(inputs.access.dailyTimeForShared)} onChange={(v) => updateAccess('dailyTimeForShared', v / 60)} step={1} unit="min" source={sources['dailyTimeForShared']} />
        <div />
        <NumberField label="Value of Time, Adults 15+" value={inputs.access.valueOfTimeAdult * 100} onChange={(v) => updateAccess('valueOfTimeAdult', v / 100)} unit="% wage" source={sources['valueOfTimeAdult']} />
        <NumberField label="Value of Time, Children 5–14" value={inputs.access.valueOfTimeChild * 100} onChange={(v) => updateAccess('valueOfTimeChild', v / 100)} unit="% wage" source={sources['valueOfTimeChild']} />
      </InputGroup>

      <InputGroup title="5. Cholera and Funerals" isOpen={openSection === 'other'} onToggle={() => toggle('other')}>
        <NumberField label="Cholera Cases / Year" value={inputs.other.choleraCasesPerYear} onChange={(v) => updateOther('choleraCasesPerYear', v)} source={sources['choleraCasesPerYear']} />
        <NumberField label="Cost per Cholera Case (USD)" value={inputs.other.choleraCostPerCase} onChange={(v) => updateOther('choleraCostPerCase', v)} step={0.1} unit="$" source={sources['choleraCostPerCase']} />
        <NumberField label="Funeral Cost (Per Death)" value={inputs.other.funeralCostPerDeath} onChange={(v) => updateOther('funeralCostPerDeath', v)} unit="$" source={sources['funeralCostPerDeath']} />
      </InputGroup>

      <InputGroup title="6. Benefit-Cost: Investment Costs" isOpen={openSection === 'investment'} onToggle={() => toggle('investment')}>
        <p className="md:col-span-2 text-xs text-slate-500 leading-relaxed">
          Defaults are the World Bank's cost estimates for this country (Hutton &amp; Varughese 2016), per person reached, already including promotion and supervision. People who already have an unimproved latrine (JMP) are costed for an upgrade (a slab) instead of a new latrine. Replace these with costs from your national sanitation plan where you have them.
        </p>
        <NumberField label="Without Basic, Urban" value={inputs.investment.withoutBasicUrban * 100} onChange={(v) => updateInvestment('withoutBasicUrban', v / 100)} step={0.1} unit="%" source={sources['withoutBasicUrban']} />
        <NumberField label="Without Basic, Rural" value={inputs.investment.withoutBasicRural * 100} onChange={(v) => updateInvestment('withoutBasicRural', v / 100)} step={0.1} unit="%" source={sources['withoutBasicRural']} />
        <NumberField label="Build Cost / Person, Urban" value={inputs.investment.capitalCostUrban} onChange={(v) => updateInvestment('capitalCostUrban', v)} unit="$" source={sources['capitalCostUrban']} />
        <NumberField label="Build Cost / Person, Rural" value={inputs.investment.capitalCostRural} onChange={(v) => updateInvestment('capitalCostRural', v)} unit="$" source={sources['capitalCostRural']} />
        <NumberField label="Need Only Upgrade, Urban" value={inputs.investment.upgradeShareUrban * 100} onChange={(v) => updateInvestment('upgradeShareUrban', v / 100)} step={0.1} unit="%" source={sources['upgradeShareUrban']} />
        <NumberField label="Need Only Upgrade, Rural" value={inputs.investment.upgradeShareRural * 100} onChange={(v) => updateInvestment('upgradeShareRural', v / 100)} step={0.1} unit="%" source={sources['upgradeShareRural']} />
        <NumberField label="Upgrade Cost / Person" value={inputs.investment.upgradeCostPerPerson} onChange={(v) => updateInvestment('upgradeCostPerPerson', v)} step={0.1} unit="$" source={sources['upgradeCostPerPerson']} />
        <NumberField label="Lifespan, Urban" value={inputs.investment.lifespanUrban} onChange={(v) => updateInvestment('lifespanUrban', v)} unit="yrs" source={sources['lifespanUrban']} />
        <NumberField label="Lifespan, Rural" value={inputs.investment.lifespanRural} onChange={(v) => updateInvestment('lifespanRural', v)} unit="yrs" source={sources['lifespanRural']} />
        <NumberField label="Programme Delivery" value={inputs.investment.programmeShare * 100} onChange={(v) => updateInvestment('programmeShare', v / 100)} unit="% of build" source={sources['programmeShare']} />
        <NumberField label="Upkeep / Year" value={inputs.investment.upkeepShare * 100} onChange={(v) => updateInvestment('upkeepShare', v / 100)} step={0.5} unit="% of build" source={sources['upkeepShare']} />
        <div className="md:col-span-2 border border-line rounded p-3">
            <h4 className="text-xs font-bold text-slate-500 uppercase">Safely managed (used only with the safely managed benchmark)</h4>
            <p className="text-xs text-slate-500 mt-1 mb-3">
                Safe emptying, transport and treatment of faecal sludge, or a sewer connection with treatment, on top of the toilet, for everyone without safely managed sanitation (JMP). The mix is set by the sewer share under 1. Programme; the yearly emptying cost is also set there.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <NumberField label="Without Safely Managed, Urban" value={inputs.investment.withoutSafelyManagedUrban * 100} onChange={(v) => updateInvestment('withoutSafelyManagedUrban', v / 100)} step={0.1} unit="%" source={sources['withoutSafelyManagedUrban']} />
                <NumberField label="Without Safely Managed, Rural" value={inputs.investment.withoutSafelyManagedRural * 100} onChange={(v) => updateInvestment('withoutSafelyManagedRural', v / 100)} step={0.1} unit="%" source={sources['withoutSafelyManagedRural']} />
                <NumberField label="Sewer + Treatment / Person, Urban" value={inputs.investment.sewerCostUrban} onChange={(v) => updateInvestment('sewerCostUrban', v)} unit="$" source={sources['sewerCostUrban']} />
                <NumberField label="Sewer + Treatment / Person, Rural" value={inputs.investment.sewerCostRural} onChange={(v) => updateInvestment('sewerCostRural', v)} unit="$" source={sources['sewerCostRural']} />
                <NumberField label="Onsite + Sludge Treatment / Person, Urban" value={inputs.investment.onsiteCostUrban} onChange={(v) => updateInvestment('onsiteCostUrban', v)} unit="$" source={sources['onsiteCostUrban']} />
                <NumberField label="Onsite + Sludge Treatment / Person, Rural" value={inputs.investment.onsiteCostRural} onChange={(v) => updateInvestment('onsiteCostRural', v)} unit="$" source={sources['onsiteCostRural']} />
                <NumberField label="Lifespan" value={inputs.investment.safeManagementLifespan} onChange={(v) => updateInvestment('safeManagementLifespan', v)} unit="yrs" source={sources['safeManagementLifespan']} />
                <NumberField label="Upkeep / Year" value={inputs.investment.safeManagementUpkeepShare * 100} onChange={(v) => updateInvestment('safeManagementUpkeepShare', v / 100)} step={0.5} unit="% of build" source={sources['safeManagementUpkeepShare']} />
            </div>
        </div>
      </InputGroup>

      <InputGroup title="7. Child Growth (Community Coverage)" isOpen={openSection === 'stunting'} onToggle={() => toggle('stunting')}>
        <IncludeToggle checked={!!inputs.nutrition.includeInTotal} onChange={(v) => updateNutrition('includeInTotal', v)}>
          Future earnings of children who are no longer stunted. The gain in height-for-age comes from <strong>community-wide coverage</strong> (set by the evidence scenario under 1. Programme), not from a household latrine alone: household trials (WASH Benefits Bangladesh and Kenya, SHINE Zimbabwe, MapSan Mozambique) found no growth effect, while community-wide sanitation in Mali and a four-country analysis found gains. The conservative scenario counts no growth effect. The gain shifts the whole height-for-age distribution; the share moved above −2 SD is the stunting avoided.
        </IncludeToggle>
        <NumberField label="Stunting Prevalence (U5)" value={inputs.nutrition.stuntingPrevalence * 100} onChange={(v) => updateNutrition('stuntingPrevalence', v/100)} unit="%" source={sources['stuntingPrevalence']} />
        <NumberField label="Spread of Height-for-Age (SD)" value={inputs.nutrition.hazSD} onChange={(v) => updateNutrition('hazSD', v)} step={0.05} source={sources['hazSD']} />
        <NumberField label="Future Wage Penalty (Stunted)" value={inputs.nutrition.wageLossPercent * 100} onChange={(v) => updateNutrition('wageLossPercent', v/100)} unit="%" source={sources['wageLossPercent']} />
        <NumberField label="Real Wage Growth / Year" value={inputs.nutrition.realWageGrowth * 100} onChange={(v) => updateNutrition('realWageGrowth', v/100)} step={0.1} unit="%" source={sources['realWageGrowth']} />
      </InputGroup>

      <p className="text-xs font-bold text-slate-500 uppercase tracking-wide mt-6 mb-2">Shown separately (not in the total unless included)</p>

      <InputGroup title="8. Tourism"isOpen={openSection === 'tourism'} onToggle={() => toggle('tourism')}>
        <IncludeToggle checked={!!inputs.other.includeTourismInTotal} onChange={(v) => updateOther('includeTourismInTotal', v)}>
          Tourism income lost because of poor sanitation. <strong>Not in the total by default:</strong> there is no published estimate of the share lost.
        </IncludeToggle>
        <NumberField label="Annual Tourism Receipts (USD)" value={inputs.other.tourismReceipts} onChange={(v) => updateOther('tourismReceipts', v)} source={sources['tourismReceipts']} />
        <NumberField label="Tourism Loss Attributable" value={inputs.other.tourismLossPercentage * 100} onChange={(v) => updateOther('tourismLossPercentage', v/100)} unit="%" source={sources['tourismLossPercentage']} />
      </InputGroup>

      <InputGroup title="9. Carbon (GHG) Emissions"isOpen={openSection === 'carbon'} onToggle={() => toggle('carbon')}>
         <IncludeToggle checked={!!inputs.carbon.includeInTotal} onChange={(v) => updateCarbon('includeInTotal', v)}>
            Methane valued at the social cost of carbon. Corrected in v3.1.0: <strong>at the basic benchmark carbon is a cost, not a loss avoided.</strong> Open defecation emits little (about 3 kg CO2e a person a year), pit latrines much more (about 80 kg measured), so moving people off open defecation onto pits adds emissions. Upgrading an unimproved latrine or ending sharing changes little. <strong>At the safely managed benchmark (v3.6.0)</strong> people who already have a pit or tank are counted too: a well-run safely managed service (sealed, emptied regularly, treatment that does not release methane) emits less than today's pits, so carbon can become a benefit where most people already have a toilet; a poorly run one (long storage, methane escaping at treatment) emits more. <strong>Not in the total by default</strong>: the social cost of carbon is worldwide damage, valued at a global price, while health losses use local incomes.
         </IncludeToggle>
         <NumberField
            label="Open Defecation (moving to pits)"
            value={inputs.carbon.percentWithPoorSanitation * 100} 
            onChange={(v) => updateCarbon('percentWithPoorSanitation', v/100)} 
            unit="%" 
            source={sources['percentWithPoorSanitation']} 
        />
        
        <SelectField
            label="Emission Factor Source"
            value={inputs.carbon.emissionFactorSource || 'Measured'}
            options={[
                {label: `Measured in pits (${EMISSION_PRESETS.Measured} kg)`, value: 'Measured'},
                {label: `IPCC 2019 method (${EMISSION_PRESETS.IPCC} kg)`, value: 'IPCC'},
                {label: 'Custom Value', value: 'Custom'}
            ]}
            onChange={(v) => updateCarbon('emissionFactorSource', v)}
        />

         <NumberField
            label="Extra Emissions per Person (kg CO2e/yr)"
            value={inputs.carbon.emissionFactor}
            onChange={(v) => updateCarbon('emissionFactor', v)}
            unit="kg"
            source={{
                label: inputs.carbon.emissionFactorSource === 'IPCC' ? 'Cheng et al. 2022 (IPCC method)' : inputs.carbon.emissionFactorSource === 'Measured' ? 'Camargo-Valero et al. 2026' : 'Custom Estimate',
                kind: inputs.carbon.emissionFactorSource === 'Custom' ? 'user' : 'assumption',
                tone: 'neutral',
                notes: 'Extra emissions when a person moves from open defecation (about 2.7 kg CO2e a year, Cheng et al. 2022) to a pit latrine: 80 kg measured in 146 pits and tanks in Senegal, Ethiopia, Uganda and Nepal (Camargo-Valero et al. 2026, preprint), or 114 kg by the IPCC 2019 method (Cheng et al. 2022). Methane GWP 28.',
            }}
        />
         <NumberField 
            label="Social Cost of Carbon (USD/t)" 
            value={inputs.carbon.socialCostOfCarbon} 
            onChange={(v) => updateCarbon('socialCostOfCarbon', v)} 
            unit="$"
            source={{ label: 'Ref: Rennert et al. 2022 / EPA', kind: 'assumption', tone: 'neutral' }}
        />
        <SelectField
            label="Safely Managed Service (safely managed benchmark)"
            value={inputs.carbon.smEmissionsSource || 'WellRun'}
            options={[
                {label: `Well run: sealed, emptied regularly (${SM_EMISSION_PRESETS.WellRun} kg)`, value: 'WellRun'},
                {label: `Poorly run: long storage, leaking treatment (${SM_EMISSION_PRESETS.PoorlyRun} kg)`, value: 'PoorlyRun'},
                {label: 'Custom Value', value: 'Custom'}
            ]}
            onChange={(v) => updateCarbon('smEmissionsSource', v)}
        />
        <NumberField
            label="Emissions under Safely Managed (kg CO2e/yr)"
            value={inputs.carbon.smEmissions}
            onChange={(v) => updateCarbon('smEmissions', v)}
            unit="kg"
            source={sources['smEmissions']}
        />
      </InputGroup>

      <InputGroup title="10. Wider and Intangible Benefits" isOpen={openSection === 'wider'} onToggle={() => toggle('wider')}>
        <p className="md:col-span-2 text-xs text-slate-500 leading-relaxed">
          Assumptions behind the optional benefits listed under Results (switch them on there). Each source badge gives the reason for the number. Hypothetical values are there to show what a benefit could be worth and what research would settle it, not as findings.
        </p>
        <WiderHeading on={w.includeHelminths}>Intestinal worms (evidence-based)</WiderHeading>
        {numField('Worm DALYs / Year (WHO)', 'sthDalys', 1)}
        {pctField('Reduction with Sanitation', 'sthReduction', 1)}
        <WiderHeading on={w.includeAnaemia}>Child anaemia (hypothetical)</WiderHeading>
        {pctField('Anaemia, Children 6–59 Months', 'anaemiaPrevalence', 1)}
        {numField('Disability Weight (avg.)', 'anaemiaDisabilityWeight', 0.005)}
        {pctField('Reduction at Full Coverage', 'anaemiaReduction', 1)}
        <WiderHeading on={w.includeCognition}>Child cognition (illustrative)</WiderHeading>
        {numField('Ability Gain (SD)', 'cognitionGainSD', 0.01)}
        {pctField('Share Lasting into Adulthood', 'cognitionPersistence', 5)}
        {pctField('Earnings Gain per SD', 'earningsPerSD', 1)}
        <WiderHeading on={w.includeAntibiotics}>Antibiotic resistance (illustrative)</WiderHeading>
        {pctField('Episodes Given Antibiotics', 'antibioticShare', 5)}
        {numField('Doses per Course', 'antibioticUnitsPerCourse', 1)}
        {numField('Resistance Cost per Dose', 'amrCostPerUnit', 0.05, '$')}
        <WiderHeading on={w.includePrivacyWtp}>Privacy and dignity, what households pay (evidence-based)</WiderHeading>
        {pctField('Value / Person / Year (% of GDP pp)', 'privacyWtpShareOfGdp', 0.01)}
        <WiderHeading on={w.includeDignityQoL}>Dignity and wellbeing index (hypothetical)</WiderHeading>
        {numField('Weight of Full Deprivation', 'sanqolWeight', 0.005)}
        <WiderHeading on={w.includeMenstrual}>Menstrual health (hypothetical)</WiderHeading>
        {pctField('Women 15–49 (share of all)', 'womenReproductiveShare', 0.5)}
        {numField('Menstruation Days / Year', 'menstrualDaysPerYear', 1, 'days')}
        {numField('Extra Weight on Those Days', 'menstrualWeight', 0.005)}
        <WiderHeading on={w.includeSafety}>Safety of women and girls (illustrative)</WiderHeading>
        {pctField('Non-Partner Sexual Violence / Year', 'violenceRate', 0.05)}
        {numField('Odds Ratio, Open Defecation', 'violenceOddsRatio', 0.05)}
        {numField('Cost per Case (× US GDP pp)', 'violenceCostMultipleUS', 0.1)}
        <WiderHeading on={w.includeSchooling}>Girls' schooling (hypothetical)</WiderHeading>
        {numField('Extra Years of School', 'girlsExtraSchoolYears', 0.01, 'yrs')}
        {pctField('Earnings Gain per Year of School', 'returnPerSchoolYear', 0.1)}
        <WiderHeading on={w.includeCommunityProtection}>Community-wide protection (hypothetical)</WiderHeading>
        {pctField('Extra Cases Avoided at Full Coverage', 'communityDiarrhoeaExtra', 1)}
        <WiderHeading on={w.includeWaterTreatment}>Household water treatment (hypothetical, safely managed only)</WiderHeading>
        {pctField('Water Costs from Poor Sanitation (% GDP pp)', 'waterTreatmentShareOfGdp', 0.1)}
        {pctField('Share Avoided', 'waterTreatmentAvoidable', 5)}
        <WiderHeading on={w.includeAmenity}>Cleaner neighbourhood (hypothetical)</WiderHeading>
        {pctField('Value / Person / Year (% of GDP pp)', 'amenityShareOfGdp', 0.05)}
      </InputGroup>
    </div>
  );
};
