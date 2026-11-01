import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckSquare,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ArrowRight,
  Flame,
  Activity,
  UserCheck,
} from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import StatusBadge from '../../components/ui/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import { getAllComplaints } from '../../api/complaints';
import { useAuth } from '../../hooks/useAuth';
import { format } from 'date-fns';

export const OfficerDashboard = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchOfficerData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Get complaints assigned to this officer
      const items = await getAllComplaints();
      setComplaints(items);
    } catch (err) {
      console.error('Failed to load officer dashboard:', err);
      setError('Could not load assigned grievances.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchOfficerData();
  }, [user?.id]);

  // Compute metrics
  const assignedCount = complaints.length;
  const inProgressCount = complaints.filter(
    (c) => (c.status || '').toLowerCase() === 'in_progress'
  ).length;
  const escalatedCount = complaints.filter(
    (c) => (c.status || '').toLowerCase() === 'escalated'
  ).length;
  const resolvedCount = complaints.filter(
    (c) => ['resolved', 'closed'].includes((c.status || '').toLowerCase())
  ).length;

  // Priority queue: Critical and High priority complaints
  const priorityQueue = complaints
    .filter((c) => {
      const p = (c.priority || '').toLowerCase();
      const s = (c.status || '').toLowerCase();
      return (p === 'critical' || p === 'high') && !['resolved', 'closed'].includes(s);
    })
    .slice(0, 5);

  // Recent activity: Complaints with recent status updates
  const recentComplaints = complaints.slice(0, 6);

  return (
    <PageWrapper
      title={`Officer Workspace: ${user?.full_name || 'Officer'}`}
      subtitle={`Department: ${user?.department?.name || user?.department_name || 'Municipal Enforcement'}`}
      action={
        <Link to="/officer/complaints">
          <Button variant="primary" size="md" leftIcon={CheckSquare}>
            View Assigned Queue
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <Spinner centered label="Loading officer queue..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchOfficerData} />
      ) : (
        <div className="space-y-8">
          {/* Summary KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Assigned */}
            <Link
              to="/officer/complaints"
              aria-label={`View all ${assignedCount} complaints assigned to you`}
              className="civic-card flex items-center gap-4 transition hover:-translate-y-0.5 hover:border-indigo-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-700">
                <CheckSquare className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Assigned To Me
                </p>
                <p className="text-2xl font-black text-slate-900 mt-0.5">{assignedCount}</p>
              </div>
            </Link>

            {/* In Progress */}
            <Link
              to="/officer/complaints?status=in_progress"
              aria-label={`View ${inProgressCount} complaints in progress`}
              className="civic-card flex items-center gap-4 transition hover:-translate-y-0.5 hover:border-orange-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-orange-500"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-700">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  In Progress
                </p>
                <p className="text-2xl font-black text-orange-600 mt-0.5">{inProgressCount}</p>
              </div>
            </Link>

            {/* Escalated */}
            <Link
              to="/officer/complaints?status=escalated"
              aria-label={`View ${escalatedCount} escalated complaints`}
              className="civic-card flex items-center gap-4 transition hover:-translate-y-0.5 hover:border-red-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-500"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-red-50 text-red-700">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Escalated SLA
                </p>
                <p className="text-2xl font-black text-red-600 mt-0.5">{escalatedCount}</p>
              </div>
            </Link>

            {/* Resolved this week */}
            <Link
              to="/officer/complaints?status=resolved_closed"
              aria-label={`View ${resolvedCount} resolved or closed complaints`}
              className="civic-card flex items-center gap-4 transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Resolved
                </p>
                <p className="text-2xl font-black text-emerald-600 mt-0.5">{resolvedCount}</p>
              </div>
            </Link>
          </div>

          {/* 2 Column Layout: Priority Queue + Recent Activity */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Priority Queue (2 Cols) */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Flame className="w-5 h-5 text-red-600" />
                  <h3 className="text-lg font-bold text-slate-900">High-Priority Triage Queue</h3>
                </div>
                <span className="text-xs font-semibold text-slate-500">
                  {priorityQueue.length} urgent cases
                </span>
              </div>

              {priorityQueue.length === 0 ? (
                <div className="civic-card text-center py-10 bg-slate-50/50">
                  <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto mb-2" />
                  <p className="text-sm font-semibold text-slate-800">Queue Clear</p>
                  <p className="text-xs text-slate-500 mt-1">
                    No critical or high-priority complaints pending your action.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {priorityQueue.map((item) => (
                    <div
                      key={item.id}
                      className="civic-card p-4 hover:border-red-200 hover:shadow-md transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-l-4 border-l-red-500"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="font-mono text-xs font-bold text-slate-600">
                            {item.complaint_number || `GRV-${item.id}`}
                          </span>
                          <Badge priority={item.priority} size="sm" />
                          <StatusBadge status={item.status} size="sm" />
                        </div>
                        <h4 className="text-sm font-bold text-slate-900 truncate">
                          {item.title}
                        </h4>
                        <p className="text-xs text-slate-500 mt-0.5 line-clamp-1">
                          {item.description}
                        </p>
                      </div>

                      <div className="shrink-0 flex items-center justify-end">
                        <Link to={`/officer/complaints/${item.id}`}>
                          <Button variant="primary" size="sm" rightIcon={ArrowRight}>
                            Investigate
                          </Button>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Activity (1 Col) */}
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-600" />
                <h3 className="text-lg font-bold text-slate-900">Recent Assignments</h3>
              </div>

              <div className="civic-card p-4 space-y-3">
                {recentComplaints.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    No assigned complaints.
                  </p>
                ) : (
                  recentComplaints.map((c) => (
                    <Link
                      key={c.id}
                      to={`/officer/complaints/${c.id}`}
                      className="block p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors border border-slate-100"
                    >
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="font-mono font-bold text-blue-700">
                          {c.complaint_number || `GRV-${c.id}`}
                        </span>
                        <StatusBadge status={c.status} size="sm" />
                      </div>
                      <p className="text-xs font-semibold text-slate-800 truncate">
                        {c.title}
                      </p>
                      <p className="text-[11px] text-slate-400 mt-1">
                        Citizen: {c.citizen?.full_name || c.user?.full_name || 'Anonymous Citizen'}
                      </p>
                    </Link>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </PageWrapper>
  );
};

export default OfficerDashboard;
