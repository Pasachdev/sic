import React from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from 'recharts';
import { useCursorTooltip } from './useCursorTooltip';

export const ResolutionTrend = ({ data = [], height = 300 }) => {
  if (!data || data.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center text-sm text-slate-400">
        No trend data available for this timeframe
      </div>
    );
  }

  // Format data
  const chartData = data.map((item) => ({
    date: item.date || item.day || item.name || '',
    Submitted: Number(item.submitted || item.new || item.opened || 0),
    Resolved: Number(item.resolved || item.closed || 0),
  }));
  const { tooltipPosition, handleChartMouseMove, handleChartMouseLeave } =
    useCursorTooltip();

  return (
    <div className="w-full" style={{ height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart
          data={chartData}
          margin={{ top: 10, right: 20, left: 0, bottom: 5 }}
          onMouseMove={handleChartMouseMove}
          onMouseLeave={handleChartMouseLeave}
        >
          <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
          <XAxis
            dataKey="date"
            stroke="#94a3b8"
            fontSize={11}
            tickLine={false}
          />
          <YAxis
            stroke="#94a3b8"
            fontSize={11}
            tickLine={false}
            allowDecimals={false}
          />
          <Tooltip
            position={tooltipPosition}
            offset={0}
            isAnimationActive={false}
            contentStyle={{
              backgroundColor: '#0f172a',
              borderRadius: '8px',
              border: 'none',
              color: '#ffffff',
              fontSize: '12px',
            }}
          />
          <Legend
            verticalAlign="top"
            align="right"
            wrapperStyle={{ fontSize: '12px', paddingBottom: '12px' }}
          />
          <Line
            type="monotone"
            dataKey="Submitted"
            stroke="#3b82f6"
            strokeWidth={2.5}
            dot={{ r: 3, fill: '#3b82f6' }}
            activeDot={{ r: 6 }}
          />
          <Line
            type="monotone"
            dataKey="Resolved"
            stroke="#10b981"
            strokeWidth={2.5}
            dot={{ r: 3, fill: '#10b981' }}
            activeDot={{ r: 6 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ResolutionTrend;
