import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  FileText,
  MapPin,
  Calendar,
  Building,
  RotateCcw,
  MessageSquare,
  Download,
  AlertCircle,
  Send,
  ArrowLeft,
  File,
} from 'lucide-react';
import PageWrapper from '../../components/layout/PageWrapper';
import StatusBadge from '../../components/ui/StatusBadge';
import Badge from '../../components/ui/Badge';
import Button from '../../components/ui/Button';
import Spinner from '../../components/ui/Spinner';
import ErrorState from '../../components/ui/ErrorState';
import Modal from '../../components/ui/Modal';
import { Textarea } from '../../components/ui/Input';
import AIAnalysisCard from '../../components/ai/AIAnalysisCard';
import ComplaintTimeline from '../../components/complaints/ComplaintTimeline';
import FeedbackForm from '../../components/complaints/FeedbackForm';
import {
  getComplaint,
  getComments,
  addComment,
  reopenComplaint,
  downloadAttachment,
} from '../../api/complaints';
import { format } from 'date-fns';
import toast from 'react-hot-toast';

export const ComplaintDetail = () => {
  const { id } = useParams();
  const [complaint, setComplaint] = useState(null);
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [isSendingComment, setIsSendingComment] = useState(false);
  const [error, setError] = useState(null);

  // Reopen Modal state
  const [isReopenOpen, setIsReopenOpen] = useState(false);
  const [reopenReason, setReopenReason] = useState('');
  const [isReopening, setIsReopening] = useState(false);

  const fetchComplaintDetails = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [compRes, commRes] = await Promise.all([
        getComplaint(id),
        getComments(id).catch(() => []),
      ]);

      const comp = compRes.complaint || compRes;
      setComplaint(comp);

      const commList = Array.isArray(commRes)
        ? commRes
        : (commRes?.comments || commRes?.items || []);
      setComments(commList);
    } catch (err) {
      console.error('Failed to load complaint:', err);
      setError('Could not load complaint details. It may not exist or access is restricted.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchComplaintDetails();
  }, [id]);

  const handleAddComment = async (e) => {
    e.preventDefault();
    if (!newComment.trim()) return;

    setIsSendingComment(true);
    try {
      const payload = {
        content: newComment.trim(),
        is_internal: false,
      };
      const added = await addComment(id, payload);
      const commentObj = added.comment || added;
      setComments((prev) => [...prev, commentObj]);
      setNewComment('');
      toast.success('Your message has been posted to the case.');
    } catch (err) {
      toast.error('Failed to send comment.');
    } finally {
      setIsSendingComment(false);
    }
  };

  const handleReopen = async () => {
    if (!reopenReason.trim()) {
      toast.error('Please specify why this case requires reopening.');
      return;
    }

    setIsReopening(true);
    try {
      await reopenComplaint(id, { reason: reopenReason.trim() });
      toast.success('Complaint has been reopened for further investigation.');
      setIsReopenOpen(false);
      setReopenReason('');
      fetchComplaintDetails();
    } catch (err) {
      toast.error('Failed to reopen complaint.');
    } finally {
      setIsReopening(false);
    }
  };

  const handleAttachmentDownload = async (file) => {
    try {
      await downloadAttachment(file.filename, file.original_filename);
    } catch {
      toast.error('Could not download this attachment.');
    }
  };

  if (isLoading) {
    return (
      <PageWrapper>
        <Spinner centered label="Fetching grievance file..." />
      </PageWrapper>
    );
  }

  if (error || !complaint) {
    return (
      <PageWrapper>
        <ErrorState message={error} onRetry={fetchComplaintDetails} />
      </PageWrapper>
    );
  }

  const status = (complaint.status || '').toLowerCase();
  const isResolvedOrClosed = ['resolved', 'closed'].includes(status);
  const canReopen = isResolvedOrClosed;
  const hasFeedback = !!complaint.feedback || !!complaint.rating;

  const publicComments = comments.filter((c) => !c.is_internal);

  return (
    <PageWrapper
      breadcrumbs={
        <div className="flex items-center gap-2">
          <Link to="/citizen/complaints" className="hover:text-blue-700 flex items-center gap-1">
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to Complaints
          </Link>
          <span>/</span>
          <span>{complaint.complaint_number || `GRV-${complaint.id}`}</span>
        </div>
      }
    >
      <div className="space-y-6">
        {/* Header Banner */}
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
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-slate-400" />
                Submitted on{' '}
                {complaint.created_at
                  ? (() => {
                      try {
                        return format(new Date(complaint.created_at), 'MMM dd, yyyy • hh:mm a');
                      } catch {
                        return complaint.created_at;
                      }
                    })()
                  : 'N/A'}
              </span>
              {complaint.location && (
                <span className="inline-flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 text-slate-400" />
                  {complaint.location}
                </span>
              )}
            </div>
          </div>

          {/* Quick Action (Reopen) */}
          {canReopen && (
            <div className="shrink-0">
              <Button
                variant="outline"
                size="md"
                onClick={() => setIsReopenOpen(true)}
                leftIcon={RotateCcw}
              >
                Reopen Complaint
              </Button>
            </div>
          )}
        </div>

        {/* 2-Column Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left Column: Description, Attachments, Comments, Feedback */}
          <div className="lg:col-span-2 space-y-6">
            {/* Description & Overview */}
            <div className="civic-card space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-gray-100 pb-3">
                Complaint Information
              </h3>
              <div className="text-sm text-slate-700 leading-relaxed whitespace-pre-wrap">
                {complaint.description}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-4 border-t border-gray-100 text-xs">
                <div>
                  <span className="text-slate-400 uppercase font-semibold">Department</span>
                  <p className="font-semibold text-slate-800 text-sm mt-0.5">
                    {complaint.department?.name || complaint.department_name || 'Assigned to Municipal Redressal'}
                  </p>
                </div>
                <div>
                  <span className="text-slate-400 uppercase font-semibold">Category</span>
                  <p className="font-semibold text-slate-800 text-sm mt-0.5">
                    {complaint.category?.name || complaint.category_name || 'General Civic'}
                  </p>
                </div>
              </div>
            </div>

            {/* AI Analysis Card if available */}
            {complaint.ai_analysis && (
              <AIAnalysisCard analysis={complaint.ai_analysis} />
            )}

            {/* Attachments Section */}
            <div className="civic-card space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-gray-100 pb-3">
                Evidence & Attachments
              </h3>
              {!complaint.attachments || complaint.attachments.length === 0 ? (
                <p className="text-xs text-slate-400 py-3">No attachments uploaded for this complaint.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {complaint.attachments.map((file, idx) => (
                    <button
                      key={file.id || idx}
                      type="button"
                      onClick={() => handleAttachmentDownload(file)}
                      className="flex items-center justify-between p-3 rounded-xl border border-gray-200 hover:border-blue-300 hover:bg-blue-50/20 transition-all text-xs"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <File className="w-4 h-4 text-blue-600 shrink-0" />
                        <span className="font-medium text-slate-800 truncate">
                          {file.original_filename || file.filename || `Attachment ${idx + 1}`}
                        </span>
                      </div>
                      <Download className="w-4 h-4 text-slate-400 hover:text-blue-700 shrink-0 ml-2" />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Feedback Section (If resolved) */}
            {isResolvedOrClosed && !hasFeedback && (
              <FeedbackForm
                complaintId={id}
                onFeedbackSubmitted={() => fetchComplaintDetails()}
              />
            )}

            {/* Public Comments & Queries */}
            <div className="civic-card space-y-4">
              <h3 className="text-base font-bold text-slate-900 border-b border-gray-100 pb-3">
                Public Messages & Updates
              </h3>

              <div className="space-y-3 max-h-80 overflow-y-auto">
                {publicComments.length === 0 ? (
                  <p className="text-xs text-slate-400 py-4 text-center">
                    No messages posted yet. You can send questions to the assigned department below.
                  </p>
                ) : (
                  publicComments.map((c, i) => (
                    <div
                      key={c.id || i}
                      className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">
                          {c.user?.full_name || c.user_name || 'Redressal Official'}
                        </span>
                        <span className="text-[11px] text-slate-400 font-mono">
                          {c.created_at
                            ? (() => {
                                try {
                                  return format(new Date(c.created_at), 'MMM dd • hh:mm a');
                                } catch {
                                  return c.created_at;
                                }
                              })()
                            : ''}
                        </span>
                      </div>
                      <p className="text-slate-700 leading-relaxed whitespace-pre-wrap">
                        {c.comment || c.message}
                      </p>
                    </div>
                  ))
                )}
              </div>

              {/* Citizen Add Reply */}
              <form onSubmit={handleAddComment} className="pt-2 flex gap-2">
                <input
                  type="text"
                  placeholder="Post a query or supplementary information..."
                  value={newComment}
                  onChange={(e) => setNewComment(e.target.value)}
                  className="flex-1 px-3.5 py-2 text-xs rounded-xl border border-gray-300 focus:outline-none focus:ring-1 focus:ring-blue-500 focus:border-blue-500"
                />
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  isLoading={isSendingComment}
                  leftIcon={Send}
                >
                  Reply
                </Button>
              </form>
            </div>
          </div>

          {/* Right Column: Timeline */}
          <div className="space-y-6">
            <div className="civic-card">
              <h3 className="text-base font-bold text-slate-900 border-b border-gray-100 pb-3 mb-4">
                Redressal Lifecycle
              </h3>
              <ComplaintTimeline
                history={complaint.status_history || complaint.history || []}
                currentStatus={complaint.status}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Reopen Modal */}
      <Modal
        isOpen={isReopenOpen}
        onClose={() => setIsReopenOpen(false)}
        title="Reopen Grievance"
        description="Please elaborate why the civic issue was not satisfactorily resolved."
        footer={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsReopenOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              size="sm"
              onClick={handleReopen}
              isLoading={isReopening}
            >
              Confirm Reopen
            </Button>
          </>
        }
      >
        <Textarea
          label="Reason for Reopening"
          required
          rows={4}
          placeholder="e.g., The pothole was only partially patched and continues to cause traffic hazard during rainfall..."
          value={reopenReason}
          onChange={(e) => setReopenReason(e.target.value)}
        />
      </Modal>
    </PageWrapper>
  );
};

export default ComplaintDetail;
