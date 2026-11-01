import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  CheckSquare,
  Eye,
  Filter,
  Clock,
  ChevronLeft,
  ChevronRight,
  FileQuestion,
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
import { differenceInDays } from 'date-fns';

export const AssignedComplaints = () => {
  const { user } = useAuth();
  const [complaints, setComplaints] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState('');
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || '';
  const [priorityFilter, setPriorityFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const updateStatusFilter = (value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value) nextParams.set('status', value);
    else nextParams.delete('status');
    setSearchParams(nextParams);
    setCurrentPage(1);
  };

  const fetchAssigned = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const items = await getAllComplaints();
      setComplaints(items);
    } catch (err) {
      console.error('Failed to load assigned complaints:', err);
      setError('Could not retrieve assigned complaints list.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchAssigned();
  }, [user?.id]);

  const filtered = complaints.filter((c) => {
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchTitle = (c.title || '').toLowerCase().includes(q);
      const matchNum = (c.complaint_number || '').toLowerCase().includes(q);
      const matchCitizen = (c.citizen?.full_name || c.user?.full_name || '').toLowerCase().includes(q);
      if (!matchTitle && !matchNum && !matchCitizen) return false;
    }

    const complaintStatus = (c.status || '').toLowerCase();
    if (statusFilter === 'resolved_closed') {
      if (!['resolved', 'closed'].includes(complaintStatus)) return false;
    } else if (statusFilter && complaintStatus !== statusFilter.toLowerCase()) {
      return false;
    }

    if (priorityFilter && (c.priority || '').toLowerCase() !== priorityFilter.toLowerCase()) {
      return false;
    }

    return true;
  });

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const calculateDaysOpen = (createdAt) => {
    if (!createdAt) return '0d';
    try {
      const days = differenceInDays(new Date(), new Date(createdAt));
      return `${Math.max(0, days)}d`;
    } catch {
      return '0d';
    }
  };

  return (
    <PageWrapper
      title="Assigned Grievance Queue"
      subtitle="Investigate civic reports assigned to your department. Update remediation steps and enforce SLAs."
      breadcrumbs={
        <div className="flex items-center gap-2">
          <Link to="/officer/dashboard" className="hover:text-blue-700">Dashboard</Link>
          <span>/</span>
          <span>Assigned Complaints</span>
        </div>
      }
    >
      {/* Filters bar */}
      <div className="civic-card mb-6 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search complaint #, title, or citizen..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                updateStatusFilter(e.target.value);
              }}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">All Statuses</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="awaiting_citizen_response">Awaiting Response</option>
              <option value="escalated">Escalated</option>
              <option value="resolved">Resolved</option>
              <option value="resolved_closed">Resolved / Closed</option>
              <option value="closed">Closed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          <div>
            <select
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <Spinner centered label="Fetching assigned tickets..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchAssigned} />
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={FileQuestion}
          title="No complaints in queue"
          description="There are currently no assigned complaints matching the selected filter criteria."
          actionText="Clear Filters"
          onAction={() => {
            setSearchTerm('');
            updateStatusFilter('');
            setPriorityFilter('');
          }}
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-gray-200/80 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Number
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Title
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Citizen
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Priority
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Status
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Days Open
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {paginated.map((c, idx) => (
                  <tr
                    key={c.id}
                    className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50 hover:bg-blue-50/30 transition-colors'}
                  >
                    <td className="px-4 py-3 font-mono text-xs font-bold text-blue-700 whitespace-nowrap">
                      {c.complaint_number || `GRV-${c.id}`}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-900 max-w-xs truncate">
                      {c.title}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {c.citizen?.full_name || c.user?.full_name || 'Citizen'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge priority={c.priority || 'medium'} size="sm" />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={c.status} size="sm" />
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-slate-600 whitespace-nowrap">
                      {calculateDaysOpen(c.created_at)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Link
                        to={`/officer/complaints/${c.id}`}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Workspace
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-2 py-3 bg-white rounded-xl border border-gray-100">
              <span className="text-xs text-slate-500">
                Page <span className="font-semibold text-slate-700">{currentPage}</span> of{' '}
                <span className="font-semibold text-slate-700">{totalPages}</span> ({totalItems} records)
              </span>

              <div className="flex items-center gap-2">
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  leftIcon={ChevronLeft}
                >
                  Previous
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  rightIcon={ChevronRight}
                >
                  Next
                </Button>
              </div>
            </div>
          )}
        </div>
      )}
    </PageWrapper>
  );
};

export default AssignedComplaints;
