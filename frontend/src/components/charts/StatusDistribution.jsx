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

const STATUS_COLORS = {
  submitted: '#3b82f6',
  ai_analysed: '#8b5cf6',
  under_review: '#eab308',
  assigned: '#6366f1',
  in_progress: '#f97316',
  awaiting_citizen_response: '#06b6d4',
  escalated: '#ef4444',
  resolved: '#22c55e',
  closed: '#6b7280',
  reopened: '#f59e0b',
  rejected: '#f43f5e',
};

const DEFAULT_COLORS = ['#3b82f6', '#22c55e', '#f97316', '#ef4444', '#8b5cf6', '#6b7280'];

export const StatusDistribution = ({ data = [], height = 300 }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No status distribution data
      </div>
    );
  }

  const chartData = data.map((item, index) => {
    const rawStatus = (item.status || item.name || '').toLowerCase();
    const cleanLabel = rawStatus.replace(/_/g, ' ');
    const color = STATUS_COLORS[rawStatus] || DEFAULT_COLORS[index % DEFAULT_COLORS.length];
    return {
      name: cleanLabel.charAt(0).toUpperCase() + cleanLabel.slice(1),
      rawStatus,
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
            innerRadius={60}
            outerRadius={95}
            paddingAngle={3}
            dataKey="value"
            activeShape={(props) => {
              return (
                <Sector
                  {...props}
                  fill={props.payload?.color || props.fill || DEFAULT_COLORS[0]}
                  stroke="#ffffff"
                  strokeWidth={2}
                />
              );
            }}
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
            formatter={(value) => [`${value} cases`, 'Count']}
          />
          <Legend
            verticalAlign="bottom"
            align="center"
            wrapperStyle={{ fontSize: '11px', paddingTop: '10px' }}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
};

export default StatusDistribution;
