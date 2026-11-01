import React, { useState, useEffect } from 'react';
import { Download, Search, Filter, RefreshCw, FileSpreadsheet } from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import Badge from '../../components/ui/Badge';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import { downloadComplaintsCSV } from '../../api/reports';
import { getAllComplaints } from '../../api/complaints';
import { getDepartments, getCategories } from '../../api/departments';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export const ReportsPage = () => {
  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState(null);

  // Filters
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');

  const fetchMeta = async () => {
    try {
      const [deptRes, catRes] = await Promise.all([
        getDepartments().catch(() => []),
        getCategories().catch(() => []),
      ]);
      setDepartments(Array.isArray(deptRes) ? deptRes : []);
      setCategories(Array.isArray(catRes) ? catRes : []);
    } catch (err) {
      console.error('Failed to load filter metadata:', err);
    }
  };

  const fetchComplaints = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (deptFilter) params.department_id = deptFilter;
      if (catFilter) params.category_id = catFilter;
      if (dateFrom) params.start_date = dateFrom;
      if (dateTo) params.end_date = dateTo;

      const items = await getAllComplaints(params);
      setComplaints(items);
    } catch (err) {
      console.error('Failed to load complaints for report:', err);
      setError('Could not load complaint data for reporting.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchMeta();
    fetchComplaints();
  }, []);

  const handleApplyFilters = () => {
    fetchComplaints();
  };

  const handleResetFilters = () => {
    setDateFrom('');
    setDateTo('');
    setStatusFilter('');
    setPriorityFilter('');
    setDeptFilter('');
    setCatFilter('');
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      const params = {};
      if (statusFilter) params.status = statusFilter;
      if (priorityFilter) params.priority = priorityFilter;
      if (deptFilter) params.department_id = deptFilter;
      if (catFilter) params.category_id = catFilter;
      if (dateFrom) params.start_date = dateFrom;
      if (dateTo) params.end_date = dateTo;

      await downloadComplaintsCSV(params);
      toast.success('CSV report exported successfully!');
    } catch (err) {
      toast.error('Failed to export CSV. Please try again.');
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <PageWrapper
      title="Reports & Export"
      subtitle="Generate filtered civic complaint reports and download CSV datasets for audit and analysis."
      action={
        <Button
          variant="primary"
          size="md"
          leftIcon={FileSpreadsheet}
          onClick={handleExportCSV}
          isLoading={isExporting}
        >
          Export CSV
        </Button>
      }
    >
      {/* Filter Controls */}
      <div className="civic-card mb-6 p-5">
        <h3 className="text-sm font-semibold text-slate-700 mb-4 flex items-center gap-1.5">
          <Filter className="w-4 h-4" />
          Filter Report Data
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Date From */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Date From</label>
            <input
              type="date"
              value={dateFrom}
              onChange={(e) => setDateFrom(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>

          {/* Date To */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Date To</label>
            <input
              type="date"
              value={dateTo}
              onChange={(e) => setDateTo(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            />
          </div>

          {/* Status */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Status</label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">All Statuses</option>
              <option value="submitted">Submitted</option>
              <option value="ai_analysed">AI Analysed</option>
              <option value="under_review">Under Review</option>
              <option value="assigned">Assigned</option>
              <option value="in_progress">In Progress</option>
              <option value="escalated">Escalated</option>
              <option value="resolved">Resolved</option>
              <option value="closed">Closed</option>
              <option value="rejected">Rejected</option>
            </select>
          </div>

          {/* Priority */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Priority</label>
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">All Priorities</option>
              <option value="critical">Critical</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
          </div>

          {/* Department */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Department</label>
            <select
              value={deptFilter}
              onChange={(e) => setDeptFilter(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>{d.name}</option>
              ))}
            </select>
          </div>

          {/* Category */}
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1.5">Category</label>
            <select
              value={catFilter}
              onChange={(e) => setCatFilter(e.target.value)}
              className="w-full px-3.5 py-2 text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.name}</option>
              ))}
            </select>
          </div>
        </div>

        <div className="flex items-center gap-3 mt-4 pt-4 border-t border-gray-100">
          <Button variant="primary" size="sm" leftIcon={Search} onClick={handleApplyFilters}>
            Apply Filters
          </Button>
          <Button variant="secondary" size="sm" leftIcon={RefreshCw} onClick={() => { handleResetFilters(); setTimeout(fetchComplaints, 0); }}>
            Reset
          </Button>
          <span className="text-xs text-slate-500 ml-auto">
            {complaints.length} record{complaints.length !== 1 ? 's' : ''} matching filters
          </span>
        </div>
      </div>

      {/* Preview Table */}
      {isLoading ? (
        <Spinner centered label="Loading report data..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchComplaints} />
      ) : complaints.length === 0 ? (
        <EmptyState
          title="No records found"
          description="Adjust your filters to see complaint data in the preview."
          actionText="Reset Filters"
          onAction={() => { handleResetFilters(); setTimeout(fetchComplaints, 0); }}
        />
      ) : (
        <div className="civic-card space-y-3">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h3 className="text-sm font-bold text-slate-900">
              Preview — {complaints.length} Complaint{complaints.length !== 1 ? 's' : ''}
            </h3>
            <Button
              variant="secondary"
              size="sm"
              leftIcon={Download}
              onClick={handleExportCSV}
              isLoading={isExporting}
            >
              Download CSV
            </Button>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">ID</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Title</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Citizen</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Priority</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Status</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Department</th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">Submitted</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {complaints.slice(0, 50).map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                    <td className="px-4 py-3 font-mono text-xs font-bold text-blue-700 whitespace-nowrap">
                      {c.complaint_number || `GRV-${c.id}`}
                    </td>
                    <td className="px-4 py-3 font-medium text-slate-800 max-w-xs truncate">
                      {c.title}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {c.citizen?.full_name || c.user?.full_name || '—'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge priority={c.priority} size="sm" />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={c.status} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-600 whitespace-nowrap">
                      {c.department?.name || c.department_name || '—'}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500 whitespace-nowrap">
                      {c.created_at ? format(new Date(c.created_at), 'MMM dd, yyyy') : '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {complaints.length > 50 && (
            <p className="text-xs text-slate-500 text-center pt-2">
              Showing first 50 of {complaints.length} records. Download the CSV for the full dataset.
            </p>
          )}
        </div>
      )}
    </PageWrapper>
  );
};

export default ReportsPage;
