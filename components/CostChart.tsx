
import React from 'react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Cell } from 'recharts';
import { ModelOutputs, ChartDataPoint } from '../types';
import { COLOR_PALETTE } from '../constants';
import { WIDER_SHORT } from '../utils/wider';

interface CostChartProps {
  outputs: ModelOutputs;
  height?: number;
  compact?: boolean; // phone: narrower labels, thinner bars
}

/** Short chart names for the wider benefits (each included one gets its own bar). */

const CustomTooltip = ({ active, payload }: any) => {
  if (active && payload && payload.length) {
    const data = payload[0].payload;
    return (
      <div className="bg-white border border-slate-200 p-3 rounded shadow-lg z-50">
        <p className="font-bold text-brand-dark">{data.name}</p>
        <p className="text-brand-primary font-mono font-bold">
          {new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(data.value)}
        </p>
      </div>
    );
  }
  return null;
};

export const CostChart: React.FC<CostChartProps> = ({ outputs, height = 400, compact = false }) => {
  const rawData: ChartDataPoint[] = [
    { name: 'Health Care', value: outputs.costsUSD.healthCare, color: COLOR_PALETTE.healthCare },
    { name: 'Days Lost to Illness', value: outputs.costsUSD.productivity, color: COLOR_PALETTE.productivity },
    { name: outputs.mortalityMethod === 'daly' ? 'Healthy Years Lost' : 'Premature Deaths', value: outputs.costsUSD.mortality, color: COLOR_PALETTE.mortality },
    { name: 'Child Deaths (Other Causes)', value: outputs.costsUSD.childDeaths, color: COLOR_PALETTE.childDeaths },
    { name: 'Child Growth', value: outputs.costsUSD.nutrition, color: COLOR_PALETTE.nutrition },
    { name: 'Time Lost', value: outputs.costsUSD.accessTime, color: COLOR_PALETTE.accessTime },
    { name: 'Carbon (GHG)', value: outputs.costsUSD.carbon, color: COLOR_PALETTE.carbon },
    { name: 'Cholera & Funerals', value: outputs.costsUSD.choleraAndFunerals, color: COLOR_PALETTE.choleraAndFunerals },
    { name: 'Tourism', value: outputs.costsUSD.tourism, color: COLOR_PALETTE.tourism },
    ...outputs.wider
      .filter((r) => r.included)
      .map((r) => ({ name: `${WIDER_SHORT[r.key]} (opt.)`, value: r.valueUSD, color: COLOR_PALETTE.wider })),
  ];

  // Child growth, tourism and carbon are only charted when they are part of the total.
  const excluded = new Set([
    ...(outputs.included.nutrition ? [] : ['Child Growth']),
    ...(outputs.included.tourism ? [] : ['Tourism']),
    ...(outputs.included.carbon ? [] : ['Carbon (GHG)']),
  ]);
  const data = rawData
    .filter((d) => !excluded.has(d.name) && d.value > 0)
    .sort((a, b) => b.value - a.value);

  return (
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
          <Bar dataKey="value" radius={[0, 4, 4, 0]} barSize={compact ? 16 : 28}>
            {data.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};