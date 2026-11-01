import React from 'react';
import {
  ResponsiveContainer,
  PieChart,
  Pie,
  Sector,
  Cell,
  Tooltip,
  Legend,
} from 'recharts';
import { useCursorTooltip } from './useCursorTooltip';

const PRIORITY_COLORS = {
  critical: '#dc2626', // Red
  high: '#f97316',     // Orange
  medium: '#2563eb',   // Blue
  low: '#94a3b8',      // Gray
};

export const PriorityBreakdown = ({ data = [], height = 300 }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No priority breakdown available
      </div>
    );
  }

  const chartData = data.map((item) => {
    const rawPriority = (item.priority || item.name || '').toLowerCase();
    const cleanLabel = rawPriority.charAt(0).toUpperCase() + rawPriority.slice(1);
    const color = PRIORITY_COLORS[rawPriority] || '#64748b';
    return {
      name: cleanLabel,
      rawPriority,
      value: Number(item.count || item.value || 0),
      color,
    };
  });
  const { tooltipPosition, handleChartMouseMove, handleChartMouseLeave } =
    useCursorTooltip();

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <PieChart
          onMouseMove={handleChartMouseMove}
          onMouseLeave={handleChartMouseLeave}
        >
          <Pie
            data={chartData}
            cx="50%"
            cy="45%"
            outerRadius={90}
            dataKey="value"
            label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            labelLine={false}
            activeShape={(props) => (
              <Sector
                {...props}
                fill={props.payload?.color || props.fill || '#64748b'}
                stroke="#ffffff"
                strokeWidth={2}
              />
            )}
          >
            {chartData.map((entry, index) => (
              <Cell
                key={`cell-${index}`}
                fill={entry.color}
                stroke="#ffffff"
                strokeWidth={1}
              />
            ))}
          </Pie>
          <Tooltip
            position={tooltipPosition}
            offset={0}
            isAnimationActive={false}
            contentStyle={{
              backgroundColor: '#ffffff',
              borderRadius: '10px',
              border: '1px solid #e2e8f0',
              color: '#0f172a',
              fontSize: '12px',
              boxShadow: '0 8px 24px rgba(15, 23, 42, 0.12)',
            }}
            labelStyle={{ color: '#0f172a', fontWeight: 600 }}
            itemStyle={{ color: '#475569' }}
            formatter={(value) => [`${value} complaints`, 'Total']}
          />
          <Legend
            verticalAlign="bottom"
            align="center"
            wrapperStyle={{ fontSize: '12px', paddingTop: '10px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default PriorityBreakdown;
