import React from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { useCursorTooltip } from './useCursorTooltip';

const COLORS = [
  '#1e40af', // Blue
  '#0d9488', // Teal
  '#7c3aed', // Purple
  '#ea580c', // Orange
  '#0284c7', // Sky
  '#16a34a', // Green
  '#e11d48', // Rose
  '#ca8a04', // Yellow
];

export const ComplaintsByCategory = ({ data = [], height = 300 }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No category breakdown available
      </div>
    );
  }

  // Normalize data if necessary
  const chartData = data.map((item, index) => ({
    name: item.name || item.category || item.category_name || 'Other',
    count: Number(item.count || item.total || 0),
    color: COLORS[index % COLORS.length],
  }));
  const { tooltipPosition, handleChartMouseMove, handleChartMouseLeave } =
    useCursorTooltip();

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart
          layout="vertical"
          data={chartData}
          margin={{ top: 10, right: 30, left: 40, bottom: 5 }}
          onMouseMove={handleChartMouseMove}
          onMouseLeave={handleChartMouseLeave}
        >
          <XAxis type="number" stroke="#94a3b8" fontSize={11} allowDecimals={false} />
          <YAxis
            type="category"
            dataKey="name"
            stroke="#64748b"
            fontSize={12}
            tickLine={false}
            width={90}
          />
          <Tooltip
            position={tooltipPosition}
            offset={0}
            isAnimationActive={false}
            content={({ active, payload }) => {
              if (!active || !payload?.length) return null;

              const { name, value, payload: category } = payload[0];
              return (
                <div className="rounded-xl border border-slate-200 bg-white px-3.5 py-3 shadow-lg">
                  <p className="text-xs font-semibold text-slate-800">
                    {category.name || name}
                  </p>
                  <div className="mt-1.5 flex items-center gap-2 text-xs text-slate-600">
                    <span
                      aria-hidden="true"
                      className="h-2.5 w-2.5 rounded-sm"
                      style={{ backgroundColor: category.color }}
                    />
                    <span>{Number(value).toLocaleString()} grievances</span>
                  </div>
                </div>
              );
            }}
          />
          <Bar dataKey="count" radius={[0, 6, 6, 0]}>
            {chartData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={entry.color} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ComplaintsByCategory;
