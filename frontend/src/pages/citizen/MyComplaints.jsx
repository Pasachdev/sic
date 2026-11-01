import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  PlusCircle,
  Eye,
  RefreshCw,
  FileQuestion,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import StatusBadge from '../../components/ui/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import EmptyState from '../../components/ui/EmptyState';
import ErrorState from '../../components/ui/ErrorState';
import { getAllComplaints } from '../../api/complaints';
import { getCategories } from '../../api/departments';
import { format } from 'date-fns';

export const MyComplaints = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';
  const statusFilter = searchParams.get('status') || '';

  const [complaints, setComplaints] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Filters state
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [categoryFilter, setCategoryFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  const updateStatusFilter = (value) => {
    const nextParams = new URLSearchParams(searchParams);
    if (value) nextParams.set('status', value);
    else nextParams.delete('status');
    setSearchParams(nextParams);
    setCurrentPage(1);
  };

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [complaintsRes, catsRes] = await Promise.all([
        getAllComplaints(),
        getCategories().catch(() => []),
      ]);

      setComplaints(complaintsRes);

      const catItems = Array.isArray(catsRes)
        ? catsRes
        : (catsRes?.categories || catsRes?.items || []);
      setCategories(catItems);
    } catch (err) {
      console.error('Failed to load complaints:', err);
      setError('Could not fetch complaints. Please verify your connection.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Filter complaints locally
  const filteredComplaints = complaints.filter((c) => {
    // Search match
    if (searchTerm.trim()) {
      const query = searchTerm.toLowerCase();
      const matchTitle = (c.title || '').toLowerCase().includes(query);
      const matchNum = (c.complaint_number || '').toLowerCase().includes(query);
      const matchId = String(c.id).includes(query);
      if (!matchTitle && !matchNum && !matchId) return false;
    }

    // Status match
    const complaintStatus = (c.status || '').toLowerCase();
    if (statusFilter === 'open') {
      if (['resolved', 'closed', 'rejected'].includes(complaintStatus)) return false;
    } else if (statusFilter === 'resolved_closed') {
      if (!['resolved', 'closed'].includes(complaintStatus)) return false;
    } else if (statusFilter && complaintStatus !== statusFilter.toLowerCase()) {
      return false;
    }

    // Category match
    if (categoryFilter) {
      const catId = c.category_id || c.category?.id;
      if (String(catId) !== String(categoryFilter)) return false;
    }

    return true;
  });

  // Pagination calculation
  const totalItems = filteredComplaints.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginatedComplaints = filteredComplaints.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize
  );

  return (
    <PageWrapper
      title="My Complaints"
      subtitle="Track the full redressal journey of every civic complaint you have filed."
      breadcrumbs={
        <div className="flex items-center gap-2">
          <Link to="/citizen/dashboard" className="hover:text-blue-700">Dashboard</Link>
          <span>/</span>
          <span>My Complaints</span>
        </div>
      }
      action={
        <Link to="/citizen/submit">
          <Button variant="primary" size="md" leftIcon={PlusCircle}>
            Lodge New Complaint
          </Button>
        </Link>
      }
    >
      {/* Search and Filters Card */}
      <div className="civic-card mb-6 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by title or GRV number..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
            />
          </div>

          {/* Status Filter */}
          <div>
            <select
              value={statusFilter}
              onChange={(e) => {
                updateStatusFilter(e.target.value);
              }}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="ai_analysed">AI Analysed</option>
              <option value="under_review">Under Review</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="awaiting_citizen_response">Awaiting Citizen Response</option>
              <option value="open">Active / Open</option>
              <option value="escalated">Escalated</option>
              <option value="resolved">Resolved</option>
              <option value="resolved_closed">Resolved / Closed</option>
              <option value="closed">Closed</option>
              <option value="reopened">Reopened</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Category Filter */}
          <div>
            <select
              value={categoryFilter}
              onChange={(e) => {
                setCategoryFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((cat) => (
                <option key={cat.id} value={cat.id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Main Content Area */}
      {isLoading ? (
        <Spinner centered label="Retrieving your complaints..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : filteredComplaints.length === 0 ? (
        <EmptyState
          icon={FileQuestion}
          title="No complaints match your filters"
          description="Try clearing your search keyword or selected status to view other complaints."
          actionText="Reset Filters"
          onAction={() => {
            setSearchTerm('');
            updateStatusFilter('');
            setCategoryFilter('');
          }}
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-gray-200/80 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Complaint Number
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Title & Subject
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Category
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Priority
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Status
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Submitted
                  </th>
                  <th className="px-4 py-3.5 text-xs font-semibold uppercase tracking-wider text-slate-600 text-right">
                    Action
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {paginatedComplaints.map((c, idx) => (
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
                      {c.category?.name || c.category || 'General Redressal'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge priority={c.priority || 'medium'} size="sm" />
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
                        className="inline-flex items-center gap-1 text-xs font-semibold text-blue-700 hover:text-blue-900"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        View
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Controls */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between px-2 py-3 bg-white rounded-xl border border-gray-100">
              <span className="text-xs text-slate-500">
                Showing{' '}
                <span className="font-semibold text-slate-700">
                  {(currentPage - 1) * pageSize + 1}
                </span>{' '}
                to{' '}
                <span className="font-semibold text-slate-700">
                  {Math.min(currentPage * pageSize, totalItems)}
                </span>{' '}
                of <span className="font-semibold text-slate-700">{totalItems}</span> complaints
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
                <span className="text-xs font-semibold text-slate-700 px-2">
                  Page {currentPage} of {totalPages}
                </span>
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

export default MyComplaints;
