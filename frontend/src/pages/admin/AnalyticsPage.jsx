import React, { useState, useEffect } from 'react';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  TrendingUp,
  RefreshCw,
} from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import StatusDistribution from '../../components/charts/StatusDistribution';
import ResolutionTrend from '../../components/charts/ResolutionTrend';
import ComplaintsByCategory from '../../components/charts/ComplaintsByCategory';
import PriorityBreakdown from '../../components/charts/PriorityBreakdown';
import {
  getSummary,
  getByStatus,
  getTrend,
  getByCategory,
  getByDepartment,
  getSLABreaches,
} from '../../api/analytics';
import Button from '../../components/ui/Button';

export const AnalyticsPage = () => {
  const [summary, setSummary] = useState(null);
  const [statusData, setStatusData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [departmentData, setDepartmentData] = useState([]);
  const [slaBreaches, setSlaBreaches] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [sumRes, statusRes, trendRes, catRes, deptRes, slaRes] = await Promise.all([
        getSummary().catch(() => null),
        getByStatus().catch(() => []),
        getTrend(90).catch(() => []),
        getByCategory().catch(() => []),
        getByDepartment().catch(() => []),
        getSLABreaches().catch(() => []),
      ]);

      setSummary(sumRes);
      setStatusData(Array.isArray(statusRes) ? statusRes : []);
      setTrendData(Array.isArray(trendRes) ? trendRes : []);
      setCategoryData(Array.isArray(catRes) ? catRes : []);
      setDepartmentData(Array.isArray(deptRes) ? deptRes : []);
      setSlaBreaches(Array.isArray(slaRes) ? slaRes : []);
    } catch (err) {
      console.error('Failed to load analytics:', err);
      setError('Could not load analytics data. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const kpis = [
    {
      label: 'Total Cases',
      value: summary?.total_complaints ?? 0,
      icon: FileText,
      color: 'bg-blue-50 text-blue-700',
      textColor: 'text-slate-900',
    },
    {
      label: 'Open / Active',
      value: summary?.open_complaints ?? 0,
      icon: Clock,
      color: 'bg-amber-50 text-amber-700',
      textColor: 'text-amber-600',
    },
    {
      label: 'Resolved',
      value: summary?.resolved_complaints ?? 0,
      icon: CheckCircle2,
      color: 'bg-emerald-50 text-emerald-700',
      textColor: 'text-emerald-600',
    },
    {
      label: 'Avg Resolution (hrs)',
      value: summary?.avg_resolution_hours != null ? `${summary.avg_resolution_hours}h` : '—',
      icon: TrendingUp,
      color: 'bg-purple-50 text-purple-700',
      textColor: 'text-purple-700',
    },
    {
      label: 'SLA Breaches',
      value: summary?.sla_breach_count ?? slaBreaches.length,
      icon: ShieldAlert,
      color: 'bg-red-50 text-red-700',
      textColor: 'text-red-600',
    },
  ];

  const priorityData = [
    { priority: 'critical', count: summary?.priority_counts?.critical ?? 0 },
    { priority: 'high', count: summary?.priority_counts?.high ?? 0 },
    { priority: 'medium', count: summary?.priority_counts?.medium ?? 0 },
    { priority: 'low', count: summary?.priority_counts?.low ?? 0 },
  ];

  return (
    <PageWrapper
      title="Analytics & Insights"
      subtitle="90-day civic grievance metrics, resolution performance, and departmental SLA compliance."
      action={
        <Button
          variant="secondary"
          size="md"
          leftIcon={RefreshCw}
          onClick={fetchData}
          isLoading={isLoading}
        >
          Refresh Data
        </Button>
      }
    >
      {isLoading ? (
        <Spinner centered label="Aggregating analytics data..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : (
        <div className="space-y-8">
          {/* KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {kpis.map((kpi) => (
              <div key={kpi.label} className="civic-card flex items-center gap-3.5 p-4">
                <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${kpi.color}`}>
                  <kpi.icon className="w-5 h-5" />
                </div>
                <div>
                  <p className="text-[11px] font-semibold uppercase text-slate-400">{kpi.label}</p>
                  <p className={`text-xl font-black mt-0.5 ${kpi.textColor}`}>{kpi.value}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Charts Row 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="civic-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">Status Distribution</h3>
                <span className="text-xs text-slate-400">Current snapshot</span>
              </div>
              <StatusDistribution data={statusData} height={280} />
            </div>

            <div className="civic-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">90-Day Resolution Trend</h3>
                <span className="text-xs text-slate-400">Daily velocity</span>
              </div>
              <ResolutionTrend data={trendData} height={280} />
            </div>
          </div>

          {/* Charts Row 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="civic-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">Complaints by Category</h3>
                <span className="text-xs text-slate-400">Domain breakdown</span>
              </div>
              <ComplaintsByCategory data={categoryData} height={280} />
            </div>

            <div className="civic-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">Priority Breakdown</h3>
                <span className="text-xs text-slate-400">AI triage weighting</span>
              </div>
              <PriorityBreakdown data={priorityData} height={280} />
            </div>
          </div>

          {/* Department Performance Table */}
          {departmentData.length > 0 && (
            <div className="civic-card space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Department Performance</h3>
                  <p className="text-xs text-slate-500">Resolution rates and SLA compliance per department</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Department</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Total</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Resolved</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Open</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Avg Res. (hrs)</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">SLA Compliance</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {departmentData.map((dept) => (
                      <tr key={dept.department_id} className="hover:bg-slate-50">
                        <td className="px-4 py-3 font-medium text-slate-900 whitespace-nowrap">
                          {dept.department_name}
                          <span className="ml-1 text-xs text-slate-400 font-mono">({dept.department_code})</span>
                        </td>
                        <td className="px-4 py-3 text-slate-700">{dept.total_assigned}</td>
                        <td className="px-4 py-3 text-emerald-600 font-medium">{dept.resolved_count}</td>
                        <td className="px-4 py-3 text-amber-600 font-medium">{dept.open_count}</td>
                        <td className="px-4 py-3 text-slate-600">
                          {dept.avg_resolution_hours > 0 ? `${dept.avg_resolution_hours}h` : '—'}
                        </td>
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-2">
                            <div className="flex-1 bg-gray-200 rounded-full h-1.5 w-24">
                              <div
                                className="bg-emerald-500 h-1.5 rounded-full"
                                style={{ width: `${Math.min(dept.sla_compliance_rate, 100)}%` }}
                              />
                            </div>
                            <span className="text-xs text-slate-600 whitespace-nowrap">
                              {dept.sla_compliance_rate}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* SLA Breaches */}
          {slaBreaches.length > 0 && (
            <div className="civic-card space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-3">
                <div>
                  <h3 className="text-base font-bold text-red-700 flex items-center gap-1.5">
                    <ShieldAlert className="w-4 h-4" />
                    SLA Breach Details ({slaBreaches.length})
                  </h3>
                  <p className="text-xs text-slate-500">Open complaints that have exceeded departmental SLA thresholds</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                  <thead className="bg-red-50">
                    <tr>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-red-700">Complaint</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-red-700">Department</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-red-700">SLA (hrs)</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-red-700">Elapsed (hrs)</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-red-700">Overdue (hrs)</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100 bg-white">
                    {slaBreaches.slice(0, 10).map((breach) => (
                      <tr key={breach.complaint_id} className="hover:bg-red-50/30">
                        <td className="px-4 py-3">
                          <p className="font-mono text-xs font-bold text-blue-700">{breach.complaint_number}</p>
                          <p className="text-xs text-slate-600 truncate max-w-xs">{breach.title}</p>
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                          {breach.department_name || '—'}
                        </td>
                        <td className="px-4 py-3 text-xs text-slate-600">{breach.sla_hours}h</td>
                        <td className="px-4 py-3 text-xs text-orange-600 font-medium">{breach.elapsed_hours}h</td>
                        <td className="px-4 py-3 text-xs text-red-600 font-bold">{breach.overdue_hours}h</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </PageWrapper>
  );
};

export default AnalyticsPage;
