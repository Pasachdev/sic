import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle,
  PlusCircle,
  ArrowRight,
  Bell,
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
import { useNotifications } from '../../hooks/useNotifications';
import { format, formatDistanceToNow } from 'date-fns';

export const CitizenDashboard = () => {
  const { user } = useAuth();
  const { notifications } = useNotifications();
  const [complaints, setComplaints] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const fetchDashboardData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      // Get citizen complaints
      const items = await getAllComplaints();
      setComplaints(items);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
      setError('Could not load your complaints. Please check your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  // Compute metrics
  const totalCount = complaints.length;
  const openCount = complaints.filter(
    (c) => !['resolved', 'closed', 'rejected'].includes((c.status || '').toLowerCase())
  ).length;
  const resolvedCount = complaints.filter(
    (c) => ['resolved', 'closed'].includes((c.status || '').toLowerCase())
  ).length;
  const awaitingResponseCount = complaints.filter(
    (c) => (c.status || '').toLowerCase() === 'awaiting_citizen_response'
  ).length;

  const recentComplaints = complaints.slice(0, 5);
  const recentNotifications = notifications.slice(0, 5);

  return (
    <PageWrapper
      title={`Welcome back, ${user?.full_name?.split(' ')[0] || 'Citizen'}`}
      subtitle="Monitor your filed civic complaints, track officer actions, and review redressal progress."
      action={
        <Link to="/citizen/submit">
          <Button variant="primary" size="md" leftIcon={PlusCircle}>
            Submit New Complaint
          </Button>
        </Link>
      }
    >
      {isLoading ? (
        <Spinner centered label="Loading your dashboard..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchDashboardData} />
      ) : (
        <div className="space-y-8">
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Total */}
            <Link
              to="/citizen/complaints"
              aria-label={`View all ${totalCount} complaints you filed`}
              className="civic-card flex items-center gap-4 transition hover:-translate-y-0.5 hover:border-blue-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-700">
                <FileText className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Total Filed
                </p>
                <p className="text-2xl font-black text-slate-900 mt-0.5">{totalCount}</p>
              </div>
            </Link>

            {/* In Progress / Open */}
            <Link
              to="/citizen/complaints?status=open"
              aria-label={`View ${openCount} active or open complaints`}
              className="civic-card flex items-center gap-4 transition hover:-translate-y-0.5 hover:border-amber-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-700">
                <Clock className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Active / Open
                </p>
                <p className="text-2xl font-black text-amber-600 mt-0.5">{openCount}</p>
              </div>
            </Link>

            {/* Resolved */}
            <Link
              to="/citizen/complaints?status=resolved_closed"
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

            {/* Waiting for citizen response */}
            <Link
              to="/citizen/complaints?status=awaiting_citizen_response"
              aria-label={`View ${awaitingResponseCount} complaints waiting for your response`}
              className="civic-card flex items-center gap-4 transition hover:-translate-y-0.5 hover:border-purple-200 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500"
            >
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-purple-50 text-purple-700">
                <AlertCircle className="w-6 h-6" />
              </div>
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  Awaiting Your Response
                </p>
                <p className="text-2xl font-black text-purple-700 mt-0.5">{awaitingResponseCount}</p>
              </div>
            </Link>
          </div>

          {/* Main Grid: Recent Complaints + Notifications */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Recent Complaints (2 cols on desktop) */}
            <div className="lg:col-span-2 space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Recent Complaints</h3>
                  <p className="text-xs text-slate-500">Your latest logged public grievances</p>
                </div>
                <Link
                  to="/citizen/complaints"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-800"
                >
                  View All
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>

              {recentComplaints.length === 0 ? (
                <EmptyState
                  title="No complaints submitted yet"
                  description="When you file a civic complaint, its status and real-time resolution progress will appear here."
                  actionText="Submit Your First Complaint"
                  actionIcon={PlusCircle}
                  onAction={() => window.location.href = '/citizen/submit'}
                />
              ) : (
                <div className="overflow-x-auto rounded-xl border border-gray-200/80 bg-white shadow-xs">
                  <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
                    <thead className="bg-slate-50">
                      <tr>
                        <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase">
                          Complaint #
                        </th>
                        <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase">
                          Title
                        </th>
                        <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase">
                          Status
                        </th>
                        <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase">
                          Date
                        </th>
                        <th className="px-4 py-3 text-xs font-semibold text-slate-600 uppercase text-right">
                          Action
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 bg-white">
                      {recentComplaints.map((c) => (
                        <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-4 py-3 font-mono text-xs font-semibold text-blue-700 whitespace-nowrap">
                            {c.complaint_number || `GRV-${c.id}`}
                          </td>
                          <td className="px-4 py-3 max-w-xs truncate font-medium text-slate-800">
                            {c.title}
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <StatusBadge status={c.status} size="sm" />
                          </td>
                          <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                            {c.created_at
                              ? (() => {
                                  try {
                                    return format(new Date(c.created_at), 'MMM dd, yyyy');
                                  } catch {
                                    return c.created_at;
                                  }
                                })()
                              : '—'}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <Link
                              to={`/citizen/complaints/${c.id}`}
                              className="text-xs font-semibold text-blue-700 hover:text-blue-900 inline-flex items-center gap-1"
                            >
                              Details
                              <ArrowRight className="w-3 h-3" />
                            </Link>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Notifications Panel (1 col on desktop) */}
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900">Live Updates</h3>
                  <p className="text-xs text-slate-500">Alerts on your complaints</p>
                </div>
                <div className="p-1.5 rounded-lg bg-blue-50 text-blue-700">
                  <Bell className="w-4 h-4" />
                </div>
              </div>

              <div className="civic-card p-4 space-y-3">
                {recentNotifications.length === 0 ? (
                  <p className="text-xs text-slate-400 text-center py-6">
                    No recent notifications.
                  </p>
                ) : (
                  recentNotifications.map((notif) => (
                    <div
                      key={notif.id}
                      className="p-3 rounded-lg bg-slate-50 hover:bg-slate-100 transition-colors border border-slate-100"
                    >
                      <p className="text-xs font-semibold text-slate-800">
                        {notif.title || notif.message}
                      </p>
                      {notif.title && notif.message && (
                        <p className="text-xs text-slate-500 mt-1 line-clamp-2">
                          {notif.message}
                        </p>
                      )}
                      <p className="text-[10px] text-slate-400 mt-2 font-mono">
                        {notif.created_at
                          ? (() => {
                              try {
                                return formatDistanceToNow(new Date(notif.created_at), { addSuffix: true });
                              } catch {
                                return 'recently';
                              }
                            })()
                          : 'recently'}
                      </p>
                    </div>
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

export default CitizenDashboard;
