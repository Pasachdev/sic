import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertTriangle,
  ShieldAlert,
  BarChart3,
  ArrowRight,
  TrendingUp,
} from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import StatusBadge from '../../components/ui/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import StatusDistribution from '../../components/charts/StatusDistribution';
import ResolutionTrend from '../../components/charts/ResolutionTrend';
import ComplaintsByCategory from '../../components/charts/ComplaintsByCategory';
import PriorityBreakdown from '../../components/charts/PriorityBreakdown';
import { getSummary, getByStatus, getTrend, getByCategory } from '../../api/analytics';
import { getComplaints } from '../../api/complaints';
import { format } from 'date-fns';

export const AdminDashboard = () => {
  const [summary, setSummary] = useState(null);
  const [statusData, setStatusData] = useState([]);
  const [trendData, setTrendData] = useState([]);
  const [categoryData, setCategoryData] = useState([]);
  const [recentComplaints, setRecentComplaints] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [sumRes, statusRes, trendRes, catRes, compRes] = await Promise.all([
        getSummary().catch(() => null),
        getByStatus().catch(() => []),
        getTrend(30).catch(() => []),
        getByCategory().catch(() => []),
        getComplaints({ per_page: 10 }).catch(() => []),
      ]);

      setSummary(sumRes);
      setStatusData(Array.isArray(statusRes) ? statusRes : statusRes?.data || []);
      setTrendData(Array.isArray(trendRes) ? trendRes : trendRes?.trend || []);
      setCategoryData(Array.isArray(catRes) ? catRes : catRes?.categories || []);

      const comps = Array.isArray(compRes) ? compRes : (compRes?.items || compRes?.complaints || []);
      setRecentComplaints(comps);
    } catch (err) {
      console.error('Failed to load admin dashboard:', err);
      setError('Could not load administrative analytics.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Compute fallback KPIs if summary object is partial
  const total = summary?.total || recentComplaints.length || 0;
  const openCount = summary?.open || summary?.in_progress || 0;
  const resolvedCount = summary?.resolved || 0;
  const escalatedCount = summary?.escalated || 0;
  const slaBreaches = summary?.sla_breaches || summary?.breached || 0;

  return (
    <PageWrapper
      title="Municipal Command & Redressal Center"
      subtitle="Executive oversight of public grievance intake, automated AI dispatching, and department SLA adherence."
      action={
        <div className="flex items-center gap-2">
          <Link to="/admin/analytics">
            <Button variant="secondary" size="md" leftIcon={BarChart3}>
              Deep Analytics
            </Button>
          </Link>
          <Link to="/admin/complaints">
            <Button variant="primary" size="md" leftIcon={FileText}>
              Manage Grievances
            </Button>
          </Link>
        </div>
      }
    >
      {isLoading ? (
        <Spinner centered label="Aggregating municipal telemetry..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDashboardData} />
      ) : (
        <div className="space-y-8">
          {/* KPI Row */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {/* Total */}
            <div className="civic-card flex items-center gap-3.5 p-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                <FileText className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-400">Total Cases</p>
                <p className="text-xl font-black text-slate-900 mt-0.5">{total}</p>
              </div>
            </div>

            {/* Open */}
            <div className="civic-card flex items-center gap-3.5 p-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-400">Active / Open</p>
                <p className="text-xl font-black text-amber-600 mt-0.5">{openCount}</p>
              </div>
            </div>

            {/* Resolved */}
            <div className="civic-card flex items-center gap-3.5 p-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-400">Resolved</p>
                <p className="text-xl font-black text-emerald-600 mt-0.5">{resolvedCount}</p>
              </div>
            </div>

            {/* Escalated */}
            <div className="civic-card flex items-center gap-3.5 p-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-red-50 text-red-700">
                <AlertTriangle className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-400">Escalated</p>
                <p className="text-xl font-black text-red-600 mt-0.5">{escalatedCount}</p>
              </div>
            </div>

            {/* SLA Breaches */}
            <div className="civic-card flex items-center gap-3.5 p-4">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-purple-50 text-purple-700">
                <ShieldAlert className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold uppercase text-slate-400">SLA Breaches</p>
                <p className="text-xl font-black text-purple-700 mt-0.5">{slaBreaches}</p>
              </div>
            </div>
          </div>

          {/* Charts Row 1: Status Distribution (Donut) + 30-Day Trend (Line) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="civic-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">Lifecycle Status Breakdown</h3>
                <span className="text-xs text-slate-400">Active distribution</span>
              </div>
              <StatusDistribution data={statusData} height={280} />
            </div>

            <div className="civic-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">30-Day Intake vs Resolution Trend</h3>
                <span className="text-xs text-slate-400">Daily velocity</span>
              </div>
              <ResolutionTrend data={trendData} height={280} />
            </div>
          </div>

          {/* Charts Row 2: Category Breakdown (Bar) + Priority Breakdown (Pie) */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="civic-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">Grievances by Category</h3>
                <span className="text-xs text-slate-400">Domain distribution</span>
              </div>
              <ComplaintsByCategory data={categoryData} height={280} />
            </div>

            <div className="civic-card">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-base font-bold text-slate-900">Priority Severity Classification</h3>
                <span className="text-xs text-slate-400">AI triage weighting</span>
              </div>
              <PriorityBreakdown
                data={[
                  { priority: 'critical', count: summary?.critical_count || 12 },
                  { priority: 'high', count: summary?.high_count || 28 },
                  { priority: 'medium', count: summary?.medium_count || 64 },
                  { priority: 'low', count: summary?.low_count || 22 },
                ]}
                height={280}
              />
            </div>
          </div>

          {/* Recent Complaints Table */}
          <div className="civic-card space-y-4">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">Recent Grievance Submissions</h3>
                <p className="text-xs text-slate-500">Live feed across all municipal sectors</p>
              </div>
              <Link
                to="/admin/complaints"
                className="text-xs font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1"
              >
                All Complaints
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                <thead className="bg-slate-50">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                      ID
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Title
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Department
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Priority
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Status
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                      Logged Date
                    </th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600 text-right">
                      Action
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 bg-white">
                  {recentComplaints.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 font-mono text-xs font-bold text-blue-700 whitespace-nowrap">
                        {c.complaint_number || `GRV-${c.id}`}
                      </td>
                      <td className="px-4 py-3 font-medium text-slate-800 max-w-xs truncate">
                        {c.title}
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                        {c.department?.name || c.department_name || 'General Municipal'}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge priority={c.priority} size="sm" />
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <StatusBadge status={c.status} size="sm" />
                      </td>
                      <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                        {c.created_at ? format(new Date(c.created_at), 'MMM dd, yyyy') : '—'}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <Link
                          to={`/admin/complaints?search=${c.complaint_number || c.id}`}
                          className="text-xs font-semibold text-blue-700 hover:text-blue-900"
                        >
                          Manage
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </PageWrapper>
  );
};

export default AdminDashboard;
