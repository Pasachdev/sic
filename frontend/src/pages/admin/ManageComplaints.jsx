import React, { useState, useEffect } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  Search,
  Filter,
  Download,
  UserCheck,
  Eye,
  RefreshCw,
  FileSpreadsheet,
  Sparkles,
  Check,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import StatusBadge from '../../components/ui/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import EmptyState from '../../components/ui/EmptyState';
import Modal from '../../components/ui/Modal';
import { Select, Textarea } from '../../components/ui/Input';
import {
  getAllComplaints,
  assignComplaint,
  changeStatus,
  rejectComplaint,
  overrideAI,
} from '../../api/complaints';
import {
  getDepartments,
  getCategories,
  getDepartmentOfficers,
} from '../../api/departments';
import { downloadComplaintsCSV } from '../../api/reports';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export const ManageComplaints = () => {
  const [searchParams] = useSearchParams();
  const initialSearch = searchParams.get('search') || '';

  const [complaints, setComplaints] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [error, setError] = useState(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState(initialSearch);
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 12;

  // Assignment Modal State
  const [assignModalOpen, setAssignModalOpen] = useState(false);
  const [selectedComplaint, setSelectedComplaint] = useState(null);
  const [assignDeptId, setAssignDeptId] = useState('');
  const [deptOfficers, setDeptOfficers] = useState([]);
  const [assignOfficerId, setAssignOfficerId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [isAssigning, setIsAssigning] = useState(false);
  const [isLoadingOfficers, setIsLoadingOfficers] = useState(false);
  const [statusDecision, setStatusDecision] = useState(null);
  const [statusDecisionNote, setStatusDecisionNote] = useState('');
  const [isSavingDecision, setIsSavingDecision] = useState(false);
  const [aiOverrideOpen, setAiOverrideOpen] = useState(false);
  const [overrideCategoryId, setOverrideCategoryId] = useState('');
  const [overridePriority, setOverridePriority] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [isSavingOverride, setIsSavingOverride] = useState(false);

  const fetchData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [compRes, deptRes, catRes] = await Promise.all([
        getAllComplaints(),
        getDepartments().catch(() => []),
        getCategories().catch(() => []),
      ]);

      setComplaints(compRes);

      const depts = Array.isArray(deptRes) ? deptRes : (deptRes?.departments || deptRes?.items || []);
      setDepartments(depts);

      const cats = Array.isArray(catRes) ? catRes : (catRes?.categories || catRes?.items || []);
      setCategories(cats);
    } catch (err) {
      console.error('Failed to load complaints admin:', err);
      setError('Could not retrieve grievance management data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  // Fetch officers whenever department selected in modal
  useEffect(() => {
    if (!assignDeptId) {
      setDeptOfficers([]);
      return;
    }
    const loadOfficers = async () => {
      setIsLoadingOfficers(true);
      try {
        const data = await getDepartmentOfficers(assignDeptId);
        const officers = Array.isArray(data) ? data : (data?.officers || data?.items || []);
        setDeptOfficers(officers);
      } catch (err) {
        console.error('Failed to load officers for department:', err);
      } finally {
        setIsLoadingOfficers(false);
      }
    };
    loadOfficers();
  }, [assignDeptId]);

  const openAssignModal = (complaint) => {
    setSelectedComplaint(complaint);
    setAssignDeptId(complaint.department_id || complaint.department?.id || '');
    setAssignOfficerId(complaint.assigned_officer_id || complaint.assigned_officer?.id || '');
    setAssignNote('');
    setAssignModalOpen(true);
  };

  const handleConfirmAssign = async () => {
    if (!assignDeptId) {
      toast.error('Please select a department.');
      return;
    }
    if (!assignOfficerId) {
      toast.error('Select an officer in the target department.');
      return;
    }

    setIsAssigning(true);
    try {
      await assignComplaint(selectedComplaint.id, {
        department_id: assignDeptId,
        assigned_officer_id: assignOfficerId || undefined,
        note: assignNote.trim() || undefined,
      });
      toast.success('Complaint dispatched & assigned successfully!');
      setAssignModalOpen(false);
      fetchData();
    } catch (err) {
      toast.error('Failed to assign complaint.');
    } finally {
      setIsAssigning(false);
    }
  };

  const handleQuickStatusChange = async (complaintId, newStatus) => {
    if (newStatus === 'rejected' || newStatus === 'resolved') {
      setStatusDecision({ complaintId, status: newStatus });
      setStatusDecisionNote('');
      return;
    }
    try {
      await changeStatus(complaintId, { status: newStatus });
      toast.success(`Status updated to ${newStatus}`);
      fetchData();
    } catch (err) {
      toast.error('Failed to update status.');
    }
  };

  const handleConfirmStatusDecision = async () => {
    if (!statusDecision || statusDecisionNote.trim().length < 5) {
      toast.error('Enter at least five characters of explanation.');
      return;
    }
    setIsSavingDecision(true);
    try {
      if (statusDecision.status === 'rejected') {
        await rejectComplaint(statusDecision.complaintId, { rejection_reason: statusDecisionNote.trim() });
      } else {
        await changeStatus(statusDecision.complaintId, { status: 'resolved', note: statusDecisionNote.trim() });
      }
      toast.success(statusDecision.status === 'rejected' ? 'Complaint rejected with reason.' : 'Complaint marked resolved.');
      setStatusDecision(null);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not update complaint status.');
    } finally {
      setIsSavingDecision(false);
    }
  };

  const openAIOverride = (complaint) => {
    setSelectedComplaint(complaint);
    setOverrideCategoryId(complaint.category_id || complaint.ai_category_id || '');
    setOverridePriority(complaint.priority || 'medium');
    setOverrideReason('');
    setAiOverrideOpen(true);
  };

  const handleAIOverride = async () => {
    if (overrideReason.trim().length < 5) {
      toast.error('Provide a reason of at least five characters.');
      return;
    }
    setIsSavingOverride(true);
    try {
      await overrideAI(selectedComplaint.id, {
        category_id: overrideCategoryId || undefined,
        priority: overridePriority || undefined,
        override_reason: overrideReason.trim(),
      });
      toast.success('Human classification saved with an audit reason.');
      setAiOverrideOpen(false);
      fetchData();
    } catch (err) {
      toast.error(err.response?.data?.detail || 'Could not save the classification override.');
    } finally {
      setIsSavingOverride(false);
    }
  };

  const handleExportCSV = async () => {
    setIsExporting(true);
    try {
      await downloadComplaintsCSV({
        status: statusFilter || undefined,
        priority: priorityFilter || undefined,
        department_id: deptFilter || undefined,
        category_id: catFilter || undefined,
      });
      toast.success('CSV Export downloaded successfully');
    } catch (err) {
      toast.error('Failed to export CSV report.');
    } finally {
      setIsExporting(false);
    }
  };

  // Filter complaints
  const filtered = complaints.filter((c) => {
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      const matchNum = (c.complaint_number || '').toLowerCase().includes(q);
      const matchTitle = (c.title || '').toLowerCase().includes(q);
      const matchCitizen = (c.citizen?.full_name || c.user?.full_name || '').toLowerCase().includes(q);
      if (!matchNum && !matchTitle && !matchCitizen) return false;
    }

    if (statusFilter && (c.status || '').toLowerCase() !== statusFilter.toLowerCase()) {
      return false;
    }

    if (priorityFilter && (c.priority || '').toLowerCase() !== priorityFilter.toLowerCase()) {
      return false;
    }

    if (deptFilter && String(c.department_id || c.department?.id) !== String(deptFilter)) {
      return false;
    }

    if (catFilter && String(c.category_id || c.category?.id) !== String(catFilter)) {
      return false;
    }

    return true;
  });

  const totalItems = filtered.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const paginated = filtered.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <PageWrapper
      title="All Grievances & Case Dispatch"
      subtitle="Oversee civic complaint registry, route cases to specialized departments, and reassign officers."
      action={
        <Button
          variant="secondary"
          size="md"
          onClick={handleExportCSV}
          isLoading={isExporting}
          leftIcon={FileSpreadsheet}
        >
          Export CSV Registry
        </Button>
      }
    >
      {/* Filters Bar */}
      <div className="civic-card mb-6 p-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search ID, title, citizen..."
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
                setStatusFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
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

          <div>
            <select
              value={deptFilter}
              onChange={(e) => {
                setDeptFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">All Departments</option>
              {departments.map((d) => (
                <option key={d.id} value={d.id}>
                  {d.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <select
              value={catFilter}
              onChange={(e) => {
                setCatFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 text-xs sm:text-sm rounded-lg border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500 bg-white"
            >
              <option value="">All Categories</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {isLoading ? (
        <Spinner centered label="Loading complaint records..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchData} />
      ) : filtered.length === 0 ? (
        <EmptyState
          title="No grievances matching criteria"
          description="Adjust your search filters or clear selections to see more cases."
          actionText="Reset Filters"
          onAction={() => {
            setSearchTerm('');
            setStatusFilter('');
            setPriorityFilter('');
            setDeptFilter('');
            setCatFilter('');
          }}
        />
      ) : (
        <div className="space-y-4">
          <div className="overflow-x-auto rounded-xl border border-gray-200/80 bg-white shadow-xs">
            <table className="min-w-full divide-y divide-gray-200 text-left text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    ID
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Title & Citizen
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Department
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Priority
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    AI Suggestion
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Status
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600">
                    Quick Status
                  </th>
                  <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wider text-slate-600 text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {paginated.map((c, idx) => (
                  <tr
                    key={c.id}
                    className={idx % 2 === 0 ? 'bg-white' : 'bg-slate-50/50 hover:bg-blue-50/20 transition-colors'}
                  >
                    <td className="px-4 py-3 font-mono text-xs font-bold text-blue-700 whitespace-nowrap">
                      {c.complaint_number || `GRV-${c.id}`}
                    </td>
                    <td className="px-4 py-3 max-w-xs">
                      <Link to={`/citizen/complaints/${c.id}`} className="font-semibold text-blue-800 hover:underline truncate block">{c.title}</Link>
                      <p className="text-xs text-slate-500 mt-0.5 truncate">
                        By {c.citizen?.full_name || c.user?.full_name || 'Citizen'}
                      </p>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-700 whitespace-nowrap">
                      {c.department?.name || c.department_name || 'Unassigned'}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <Badge priority={c.priority} size="sm" />
                    </td>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      <p className="font-medium text-slate-700">{c.ai_category_name || 'Pending review'}</p>
                      <div className="mt-1 flex items-center gap-2">
                        {c.ai_priority && <Badge priority={c.ai_priority} size="sm" />}
                        {c.ai_confidence != null && <span className="text-slate-500">{Math.round(c.ai_confidence * 100)}% score</span>}
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge status={c.status} size="sm" />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <select
                        value={c.status}
                        onChange={(e) => handleQuickStatusChange(c.id, e.target.value)}
                        className="text-xs rounded border border-gray-200 py-1 px-1.5 focus:outline-none focus:ring-1 focus:ring-blue-500 bg-white"
                      >
                        <option value="submitted">Submitted</option>
                        <option value="under_review">Under Review</option>
                        <option value="assigned">Assigned</option>
                        <option value="in_progress">In Progress</option>
                        <option value="resolved">Resolved</option>
                        <option value="closed">Closed</option>
                        <option value="rejected">Rejected</option>
                      </select>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => openAIOverride(c)}
                        leftIcon={Sparkles}
                      >
                        Review AI
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => openAssignModal(c)}
                        leftIcon={UserCheck}
                      >
                        Assign
                      </Button>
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
                <span className="font-semibold text-slate-700">{totalPages}</span> ({totalItems} cases)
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

      {/* Assignment Modal */}
      <Modal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        title="Department & Officer Assignment"
        description={`Dispatch Case ${selectedComplaint?.complaint_number || selectedComplaint?.id}`}
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setAssignModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleConfirmAssign}
              isLoading={isAssigning}
            >
              Confirm Assignment
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select
            label="Target Department"
            required
            value={assignDeptId}
            onChange={(e) => setAssignDeptId(e.target.value)}
          >
            <option value="">Select Department...</option>
            {departments.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.code || 'DEPT'})
              </option>
            ))}
          </Select>

          <Select
            label="Assignee Officer"
            required
            value={assignOfficerId}
            onChange={(e) => setAssignOfficerId(e.target.value)}
            disabled={!assignDeptId || isLoadingOfficers}
          >
            <option value="">
              {isLoadingOfficers ? 'Loading officers...' : 'Select an officer...'}
            </option>
            {deptOfficers.map((off) => (
              <option key={off.id} value={off.id}>
                {off.full_name} ({off.email})
              </option>
            ))}
          </Select>

          <Textarea
            label="Internal Dispatch Note (Optional)"
            rows={3}
            placeholder="Special instructions or field directives for the assigned officer..."
            value={assignNote}
            onChange={(e) => setAssignNote(e.target.value)}
          />
        </div>
      </Modal>

      <Modal
        isOpen={aiOverrideOpen}
        onClose={() => setAiOverrideOpen(false)}
        title="Human review of AI triage"
        description={`Complaint ${selectedComplaint?.complaint_number || ''}. The original AI recommendation remains in its analysis record.`}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setAiOverrideOpen(false)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleAIOverride} isLoading={isSavingOverride}>Save human decision</Button>
          </>
        }
      >
        <div className="space-y-4">
          <Select label="Approved category" value={overrideCategoryId} onChange={(event) => setOverrideCategoryId(event.target.value)}>
            <option value="">No category selected</option>
            {categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}
          </Select>
          <Select label="Approved priority" value={overridePriority} onChange={(event) => setOverridePriority(event.target.value)}>
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
            <option value="critical">Critical</option>
          </Select>
          <Textarea label="Reason for override" required minLength={5} rows={4} value={overrideReason} onChange={(event) => setOverrideReason(event.target.value)} placeholder="Explain the evidence or context behind this human decision..." />
        </div>
      </Modal>

      <Modal
        isOpen={!!statusDecision}
        onClose={() => setStatusDecision(null)}
        title={statusDecision?.status === 'rejected' ? 'Reject complaint' : 'Record resolution'}
        description={statusDecision?.status === 'rejected' ? 'A reason is required and will be visible in the complaint record.' : 'Describe the work completed before marking this complaint resolved.'}
        footer={
          <>
            <Button variant="secondary" size="sm" onClick={() => setStatusDecision(null)}>Cancel</Button>
            <Button variant="primary" size="sm" onClick={handleConfirmStatusDecision} isLoading={isSavingDecision}>
              {statusDecision?.status === 'rejected' ? 'Confirm rejection' : 'Save resolution'}
            </Button>
          </>
        }
      >
        <Textarea
          label={statusDecision?.status === 'rejected' ? 'Rejection reason' : 'Resolution details'}
          required
          minLength={5}
          rows={4}
          value={statusDecisionNote}
          onChange={(event) => setStatusDecisionNote(event.target.value)}
          placeholder="Provide a clear, citizen-readable explanation..."
        />
      </Modal>
    </PageWrapper>
  );
};

export default ManageComplaints;
