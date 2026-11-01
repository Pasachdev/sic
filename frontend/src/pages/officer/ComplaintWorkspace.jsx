import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  FileText,
  MapPin,
  Calendar,
  Building,
  CheckCircle,
  AlertTriangle,
  Send,
  Download,
  File,
  Lock,
  Globe,
  ArrowLeft,
  Sparkles,
  SlidersHorizontal,
} from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import StatusBadge from '../../components/ui/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import Modal from '../../components/ui/Modal';
import { Textarea, Select } from '../../components/ui/Input';
import AIAnalysisCard from '../../components/ai/AIAnalysisCard';
import ComplaintTimeline from '../../components/complaints/ComplaintTimeline';
import {
  getComplaint,
  getComments,
  addComment,
  changeStatus,
  escalateComplaint,
  overrideAI,
  downloadAttachment,
} from '../../api/complaints';
import { getCategories } from '../../api/departments';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export const ComplaintWorkspace = () => {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [comments, setComments] = useState([]);
  const [categories, setCategories] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  // Status Change Form
  const [selectedStatus, setSelectedStatus] = useState('');
  const [statusNote, setStatusNote] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);

  // Escalate Modal
  const [isEscalateModalOpen, setIsEscalateModalOpen] = useState(false);
  const [escalateReason, setEscalateReason] = useState('');
  const [isEscalating, setIsEscalating] = useState(false);

  // Resolve Modal
  const [isResolveModalOpen, setIsResolveModalOpen] = useState(false);
  const [resolutionNotes, setResolutionNotes] = useState('');
  const [isResolving, setIsResolving] = useState(false);

  // AI Override Section
  const [isOverrideOpen, setIsOverrideOpen] = useState(false);
  const [overrideCategory, setOverrideCategory] = useState('');
  const [overridePriority, setOverridePriority] = useState('');
  const [overrideReason, setOverrideReason] = useState('');
  const [isOverriding, setIsOverriding] = useState(false);

  // Comment Form
  const [commentText, setCommentText] = useState('');
  const [isInternalComment, setIsInternalComment] = useState(true);
  const [isSendingComment, setIsSendingComment] = useState(false);

  const fetchWorkspaceData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [compRes, commRes, catsRes] = await Promise.all([
        getComplaint(id),
        getComments(id).catch(() => []),
        getCategories().catch(() => []),
      ]);

      const comp = compRes.complaint || compRes;
      setComplaint(comp);
      setSelectedStatus(comp.status || '');

      const commList = Array.isArray(commRes)
        ? commRes
        : (commRes?.comments || commRes?.items || []);
      setComments(commList);

      const catList = Array.isArray(catsRes)
        ? catsRes
        : (catsRes?.categories || catsRes?.items || []);
      setCategories(catList);
    } catch (err) {
      console.error('Failed to load workspace:', err);
      setError('Could not load complaint workspace details.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchWorkspaceData();
  }, [id]);

  const handleUpdateStatus = async (e) => {
    e.preventDefault();
    if (!selectedStatus) return;

    setIsUpdatingStatus(true);
    try {
      await changeStatus(id, {
        status: selectedStatus,
        note: statusNote.trim() || undefined,
      });
      toast.success(`Complaint status changed to ${selectedStatus}`);
      setStatusNote('');
      fetchWorkspaceData();
    } catch (err) {
      toast.error('Failed to update complaint status.');
    } finally {
      setIsUpdatingStatus(false);
    }
  };

  const handleEscalate = async () => {
    if (!escalateReason.trim()) {
      toast.error('Please specify the escalation reason.');
      return;
    }

    setIsEscalating(true);
    try {
      await escalateComplaint(id, { escalation_reason: escalateReason.trim() });
      toast.success('Complaint has been escalated to departmental supervisor.');
      setIsEscalateModalOpen(false);
      setEscalateReason('');
      fetchWorkspaceData();
    } catch (err) {
      toast.error('Failed to escalate complaint.');
    } finally {
      setIsEscalating(false);
    }
  };

  const handleResolve = async () => {
    if (!resolutionNotes.trim()) {
      toast.error('Please describe the resolution actions completed.');
      return;
    }

    setIsResolving(true);
    try {
      await changeStatus(id, {
        status: 'resolved',
        note: resolutionNotes.trim(),
      });
      toast.success('Complaint marked as resolved.');
      setIsResolveModalOpen(false);
      setResolutionNotes('');
      fetchWorkspaceData();
    } catch (err) {
      toast.error('Failed to resolve complaint.');
    } finally {
      setIsResolving(false);
    }
  };

  const handleAIOverride = async (e) => {
    e.preventDefault();
    if (!overrideReason.trim()) {
      toast.error('Override reason is required.');
      return;
    }

    setIsOverriding(true);
    try {
      await overrideAI(id, {
        category_id: overrideCategory || undefined,
        priority: overridePriority || undefined,
        override_reason: overrideReason.trim(),
      });
      toast.success('AI classification overridden.');
      setIsOverrideOpen(false);
      fetchWorkspaceData();
    } catch (err) {
      toast.error('Failed to apply human override.');
    } finally {
      setIsOverriding(false);
    }
  };

  const handleAttachmentDownload = async (file) => {
    try {
      await downloadAttachment(file.filename, file.original_filename);
    } catch {
      toast.error('Could not download this attachment.');
    }
  };

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!commentText.trim()) return;

    setIsSendingComment(true);
    try {
      const added = await addComment(id, {
        content: commentText.trim(),
        is_internal: isInternalComment,
      });
      const commentObj = added.comment || added;
      setComments((prev) => [...prev, commentObj]);
      setCommentText('');
      toast.success(isInternalComment ? 'Internal note added.' : 'Public message dispatched.');
    } catch (err) {
      toast.error('Failed to post comment.');
    } finally {
      setIsSendingComment(false);
    }
  };

  if (isLoading) {
    return (
      <PageWrapper>
        <Spinner centered label="Loading officer workspace..." />
      </PageWrapper>
    );
  }

  if (error || !complaint) {
    return (
      <PageWrapper>
        <ErrorState message={error} onRetry={fetchWorkspaceData} />
      </PageWrapper>
    );
  }

  return (
    <PageWrapper
      breadcrumbs={
        <div className="flex items-center gap-2">
          <Link to="/officer/complaints" className="hover:text-blue-700 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Queue
          </Link>
          <span>/</span>
          <span>Workspace {complaint.complaint_number || `GRV-${complaint.id}`}</span>
        </div>
      }
      action={
        <div className="flex items-center gap-2">
          <Button
            variant="danger"
            size="sm"
            onClick={() => setIsEscalateModalOpen(true)}
            leftIcon={AlertTriangle}
          >
            Escalate SLA
          </Button>
          <Button
            variant="primary"
            size="sm"
            onClick={() => setIsResolveModalOpen(true)}
            leftIcon={CheckCircle}
          >
            Mark Resolved
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Top Header Card */}
        <div className="civic-card flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="font-mono text-sm font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md">
                {complaint.complaint_number || `GRV-${complaint.id}`}
              </span>
              <StatusBadge status={complaint.status} size="md" />
              <Badge priority={complaint.priority || 'medium'} size="md" />
            </div>
            <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-2">
              {complaint.title}
            </h2>
            <div className="flex flex-wrap items-center gap-4 text-xs text-slate-500 pt-1">
              <span>
                Citizen: <span className="font-semibold text-slate-700">{complaint.citizen?.full_name || complaint.user?.full_name || 'Citizen'}</span>
              </span>
              {complaint.location && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-slate-400" />
                  {complaint.location}
                </span>
              )}
              <span className="inline-flex items-center gap-1">
                <Calendar className="w-3.5 h-3.5 text-slate-400" />
                {complaint.created_at ? format(new Date(complaint.created_at), 'MMM dd, yyyy') : '—'}
              </span>
            </div>
          </div>
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main workspace (2 cols) */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description & Overview */}
            <div className="civic-card space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-gray-100 pb-3">
                Complaint Details
              </h3>
              <p className="text-sm text-slate-700 whitespace-pre-wrap leading-relaxed">
                {complaint.description}
              </p>

              <div className="grid grid-cols-2 gap-4 pt-3 border-t border-gray-100 text-xs">
                <div>
                  <span className="text-slate-400 font-semibold uppercase">Department</span>
                  <p className="font-semibold text-slate-800 text-sm mt-0.5">
                    {complaint.department?.name || complaint.department_name || 'Enforcement'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 font-semibold uppercase">Category</span>
                  <p className="font-semibold text-slate-800 text-sm mt-0.5">
                    {complaint.category?.name || complaint.category_name || 'Municipal Issue'}
                  </p>
                </div>
              </div>
            </div>

            {/* AI Analysis Card */}
            {complaint.ai_analysis && (
              <div className="space-y-3">
                <AIAnalysisCard analysis={complaint.ai_analysis} />

                {/* AI Override toggle button */}
                <div className="flex justify-end">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => setIsOverrideOpen(!isOverrideOpen)}
                    leftIcon={SlidersHorizontal}
                  >
                    {isOverrideOpen ? 'Hide Human Override Form' : 'Override AI Classification'}
                  </Button>
                </div>

                {isOverrideOpen && (
                  <form onSubmit={handleAIOverride} className="civic-card bg-amber-50/40 border border-amber-200 p-5 space-y-4">
                    <h4 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                      <SlidersHorizontal className="w-4 h-4 text-amber-600" />
                      Officer Classification Override
                    </h4>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <Select
                        label="Override Category"
                        value={overrideCategory}
                        onChange={(e) => setOverrideCategory(e.target.value)}
                      >
                        <option value="">Keep current category</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </Select>

                      <Select
                        label="Override Priority"
                        value={overridePriority}
                        onChange={(e) => setOverridePriority(e.target.value)}
                      >
                        <option value="">Keep current priority</option>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="critical">Critical</option>
                      </Select>
                    </div>

                    <Textarea
                      label="Reason for Override"
                      required
                      rows={2}
                      placeholder="e.g. On-site inspection indicates secondary gas line hazard requiring urgent escalation..."
                      value={overrideReason}
                      onChange={(e) => setOverrideReason(e.target.value)}
                    />

                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        variant="primary"
                        size="sm"
                        isLoading={isOverriding}
                      >
                        Apply Override
                      </Button>
                    </div>
                  </form>
                )}
              </div>
            )}

            {/* Status Update Form */}
            <form onSubmit={handleUpdateStatus} className="civic-card space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-gray-100 pb-3">
                Update Status & Log Action
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <Select
                  label="Select Status"
                  value={selectedStatus}
                  onChange={(e) => setSelectedStatus(e.target.value)}
                >
                  <option value="under_review">Under Review</option>
                  <option value="in_progress">In Progress</option>
                  <option value="awaiting_citizen_response">Awaiting Citizen Response</option>
                  <option value="resolved">Resolved</option>
                </Select>

                <div className="flex flex-col justify-end">
                  <Button
                    type="submit"
                    variant="secondary"
                    size="md"
                    isLoading={isUpdatingStatus}
                    className="w-full sm:w-auto"
                  >
                    Save Status Update
                  </Button>
                </div>
              </div>

              <Textarea
                label="Action / Progress Note (Optional)"
                rows={2}
                placeholder="Brief summary of actions taken, field team dispatched, or pending inspections..."
                value={statusNote}
                onChange={(e) => setStatusNote(e.target.value)}
              />
            </form>

            {/* Evidence & Attachments */}
            <div className="civic-card space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-gray-100 pb-3">
                Evidence Attachments
              </h3>
              {!complaint.attachments || complaint.attachments.length === 0 ? (
                <p className="text-xs text-slate-400 py-2">No attachments provided.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {complaint.attachments.map((file, idx) => (
                    <button
                      key={file.id || idx}
                      type="button"
                      onClick={() => handleAttachmentDownload(file)}
                      className="flex items-center justify-between p-3 rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50/20 transition-all text-xs"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <File className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="font-medium text-slate-800 truncate">
                          {file.original_filename || file.filename || `File ${idx + 1}`}
                        </span>
                      </div>
                      <Download className="w-4 h-4 text-slate-400 hover:text-blue-700 shrink-0" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Internal & Public Case Notes */}
            <div className="civic-card space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-gray-100 pb-3">
                Communication & Case Notes
              </h3>

              <div className="space-y-3 max-h-80 overflow-y-auto">
                {comments.length === 0 ? (
                  <p className="text-xs text-slate-400 py-3 text-center">
                    No notes recorded yet.
                  </p>
                ) : (
                  comments.map((c, i) => (
                    <div
                      key={c.id || i}
                      className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                        c.is_internal
                          ? 'bg-amber-50/60 border-amber-200 text-amber-950'
                          : 'bg-slate-50 border-slate-200 text-slate-800'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          {c.is_internal ? (
                            <span className="flex items-center gap-1 text-[10px] font-bold uppercase bg-amber-200/80 text-amber-800 px-2 py-0.5 rounded-md">
                              <Lock className="w-3 h-3" />
                              Internal Note
                            </span>
                          ) : (
                            <span className="flex items-center gap-1 text-[10px] font-bold uppercase bg-blue-100 text-blue-700 px-2 py-0.5 rounded-md">
                              <Globe className="w-3 h-3" />
                              Public Message
                            </span>
                          )}
                          <span className="font-semibold text-slate-900">
                            {c.user?.full_name || c.user_name || 'Officer'}
                          </span>
                        </div>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {c.created_at ? format(new Date(c.created_at), 'MMM dd • hh:mm a') : ''}
                        </span>
                      </div>
                      <p className="leading-relaxed whitespace-pre-wrap mt-1">
                        {c.comment || c.message}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* Add Note Form */}
              <form onSubmit={handleAddComment} className="pt-2 space-y-3">
                <div className="flex items-center gap-4 text-xs">
                  <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-700">
                    <input
                      type="radio"
                      name="commentType"
                      checked={isInternalComment}
                      onChange={() => setIsInternalComment(true)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <Lock className="w-3.5 h-3.5 text-amber-600" />
                    Internal Officer Note (hidden from citizen)
                  </label>
                  <label className="flex items-center gap-1.5 cursor-pointer font-medium text-slate-700">
                    <input
                      type="radio"
                      name="commentType"
                      checked={!isInternalComment}
                      onChange={() => setIsInternalComment(false)}
                      className="text-blue-600 focus:ring-blue-500"
                    />
                    <Globe className="w-3.5 h-3.5 text-blue-600" />
                    Public Message (visible to citizen)
                  </label>
                </div>

                <div className="flex gap-2">
                  <input
                    type="text"
                    placeholder={
                      isInternalComment
                        ? 'Add internal departmental note or investigation logs...'
                        : 'Reply directly to the citizen...'
                    }
                    value={commentText}
                    onChange={(e) => setCommentText(e.target.value)}
                    className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                  />
                  <Button
                    type="submit"
                    variant="primary"
                    size="sm"
                    isLoading={isSendingComment}
                    leftIcon={Send}
                  >
                    Post
                  </Button>
                </div>
              </form>
            </div>
          </div>

          {/* Right Column: Timeline */}
          <div className="space-y-6">
            <div className="civic-card">
              <h3 className="text-base font-bold text-slate-900 border-b border-gray-100 pb-3 mb-4">
                Redressal Audit Trail
              </h3>
              <ComplaintTimeline
                history={complaint.status_history || complaint.history || []}
                currentStatus={complaint.status}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Escalate Modal */}
      <Modal
        isOpen={isEscalateModalOpen}
        onClose={() => setIsEscalateModalOpen(false)}
        title="Escalate Grievance to Supervisor"
        description="Formal SLA escalation to senior municipal authorities."
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsEscalateModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleEscalate}
              isLoading={isEscalating}
            >
              Confirm Escalation
            </Button>
          </>
        }
      >
        <Textarea
          label="Escalation Rationale"
          required
          rows={4}
          placeholder="e.g., Exceeds departmental equipment capabilities; requires cross-agency road closure permit..."
          value={escalateReason}
          onChange={(e) => setEscalateReason(e.target.value)}
        />
      </Modal>

      {/* Resolve Modal */}
      <Modal
        isOpen={isResolveModalOpen}
        onClose={() => setIsResolveModalOpen(false)}
        title="Mark Grievance as Resolved"
        description="Record resolution measures taken to redress this citizen issue."
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsResolveModalOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={handleResolve}
              isLoading={isResolving}
            >
              Confirm Resolution
            </Button>
          </>
        }
      >
        <Textarea
          label="Resolution Summary Notes"
          required
          rows={4}
          placeholder="e.g., Municipal crew cleared drainage blockage, repaved the damaged section, and verified water runoff..."
          value={resolutionNotes}
          onChange={(e) => setResolutionNotes(e.target.value)}
        />
      </Modal>
    </PageWrapper>
  );
};

export default ComplaintWorkspace;
