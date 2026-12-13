
import React, { useState } from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { CostBreakdown, ModelOutputs, WiderKey } from '../types';
import { COLOR_PALETTE } from '../constants';
import { WIDER_SHORT } from '../utils/wider';
import { costInfo } from '../utils/costInfo';
import { formatCurrency } from '../utils/calculations';
import { CostInfoBlock, InfoDrawer } from './InfoDrawer';

interface CostChartProps {
  outputs: ModelOutputs;
  height?: number;
  compact?: boolean; // phone: narrower labels, thinner bars
  onOpenEvidence?: (anchor: string) => void;
}

type InfoKey = Exclude<keyof CostBreakdown, 'wider'> | WiderKey;
type Point = { name: string; value: number; color: string; key: InfoKey };

/** Phone labels: long names are clipped by the narrow axis, so these items get a one-word name. */
const COMPACT_NAMES: Partial<Record<WiderKey, string>> = {
  amenity: 'Neighbourhood', dignityQoL: 'Dignity', antibiotics: 'Antibiotics', communityProtection: 'Community',
  menstrual: 'Menstrual', waterTreatment: 'Water', privacyWtp: 'Privacy',
};

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload as Point;
    return (
      <div className="bg-white border border-slate-200 p-3 rounded shadow-lg z-50 max-w-[220px]">
        <p className="font-bold text-brand-dark">{data.name}</p>
        <p className="text-brand-primary font-mono font-bold">{formatCurrency(data.value)}</p>
        <p className="text-[11px] text-slate-500 mt-1">Click the bar for how it is calculated and the evidence.</p>
      </div>
    );
  }
  return null;
};

export const CostChart: React.FC<CostChartProps> = ({ outputs, height = 400, compact = false, onOpenEvidence }) => {
  const [selected, setSelected] = useState<Point | null>(null);
  const rawData: Point[] = [
    { key: 'healthCare', name: 'Health Care', value: outputs.costsUSD.healthCare, color: COLOR_PALETTE.healthCare },
    { key: 'productivity', name: 'Days Lost to Illness', value: outputs.costsUSD.productivity, color: COLOR_PALETTE.productivity },
    { key: 'mortality', name: outputs.mortalityMethod === 'daly' ? 'Healthy Years Lost' : 'Premature Deaths', value: outputs.costsUSD.mortality, color: COLOR_PALETTE.mortality },
    { key: 'childDeaths', name: 'Child Deaths (Other Causes)', value: outputs.costsUSD.childDeaths, color: COLOR_PALETTE.childDeaths },
    { key: 'nutrition', name: 'Child Growth', value: outputs.costsUSD.nutrition, color: COLOR_PALETTE.nutrition },
    { key: 'accessTime', name: 'Time Lost', value: outputs.costsUSD.accessTime, color: COLOR_PALETTE.accessTime },
    { key: 'carbon', name: 'Carbon (GHG)', value: outputs.costsUSD.carbon, color: COLOR_PALETTE.carbon },
    { key: 'choleraAndFunerals', name: 'Cholera & Funerals', value: outputs.costsUSD.choleraAndFunerals, color: COLOR_PALETTE.choleraAndFunerals },
    { key: 'tourism', name: 'Tourism', value: outputs.costsUSD.tourism, color: COLOR_PALETTE.tourism },
    ...outputs.wider
      .filter((r) => r.included)
      .map((r): Point => ({ key: r.key, name: `${(compact && COMPACT_NAMES[r.key]) || WIDER_SHORT[r.key]} (opt.)`, value: r.valueUSD, color: COLOR_PALETTE.wider })),
  ];

  // Child growth, tourism and carbon are only charted when they are part of the total.
  const excluded = new Set<InfoKey>([
    ...(outputs.included.nutrition ? [] : ['nutrition' as const]),
    ...(outputs.included.tourism ? [] : ['tourism' as const]),
    ...(outputs.included.carbon ? [] : ['carbon' as const]),
  ]);
  const data = rawData
    .filter((d) => !excluded.has(d.key) && d.value > 0)
    .sort((a, b) => b.value - a.value);

  return (
    <>
      <div className="w-full" style={{ height: Math.max(height, data.length * (compact ? 26 : 40) + 40) }}>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            layout="vertical"
            data={data}
            margin={{ top: 5, right: compact ? 12 : 40, left: compact ? 0 : 10, bottom: 5 }}
          >
            <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
            <XAxis
               type="number"
               tickFormatter={(val) => `$${(val / 1000000).toFixed(1)}M`}
               stroke="#64748b"
               fontSize={11}
               fontWeight={500}
            />
            <YAxis
               type="category"
               dataKey="name"
               width={compact ? 118 : 130}
               stroke="#475569"
               fontSize={compact ? 11 : 12}
               fontWeight={600}
               interval={0}
            />
            <Tooltip content={<CustomTooltip />} cursor={{fill: '#f8fafc'}} />
            <Bar
              dataKey="value"
              radius={[0, 4, 4, 0]}
              barSize={compact ? 16 : 28}
              cursor="pointer"
              onClick={(d: unknown) => setSelected((d as { payload?: Point }).payload ?? (d as Point))}
            >
              {data.map((entry) => (
                <Cell key={entry.key} fill={entry.color} />
              ))}
            </Bar>
          </BarChart>
        </ResponsiveContainer>
      </div>
      <p className="text-[11px] text-slate-400 mt-1">{compact ? 'Tap' : 'Click'} a bar for how it is calculated and links to the evidence.</p>
      {selected && (
        <InfoDrawer title={selected.name.replace(' (opt.)', '')} subtitle={`${formatCurrency(selected.value)} a year`} onClose={() => setSelected(null)}>
          <CostInfoBlock
            info={costInfo(selected.key)}
            onOpenEvidence={onOpenEvidence ? (a) => { setSelected(null); onOpenEvidence(a); } : undefined}
          />
        </InfoDrawer>
      )}
    </>
  );
};
