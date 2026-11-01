import React from 'react';
import {
  Clock,
  CheckCircle2,
  AlertCircle,
  FileText,
  UserCheck,
  RotateCcw,
  XCircle,
  Sparkles,
  ArrowUpRight,
  MessageSquare,
} from 'lucide-react';
import { format } from 'date-fns';
import clsx from 'clsx';
import StatusBadge from '../ui/StatusBadge';

const STATUS_ICONS = {
  submitted: FileText,
  ai_analysed: Sparkles,
  under_review: Clock,
  assigned: UserCheck,
  in_progress: Clock,
  awaiting_citizen_response: MessageSquare,
  escalated: ArrowUpRight,
  resolved: CheckCircle2,
  closed: CheckCircle2,
  reopened: RotateCcw,
  rejected: XCircle,
};

export const ComplaintTimeline = ({ history = [], currentStatus = '' }) => {
  if (!history || history.length === 0) {
    return (
      <div className="py-6 text-center text-sm text-slate-400">
        No lifecycle events recorded yet.
      </div>
    );
  }

  // Sort history chronologically or newest first as appropriate
  // We'll display chronologically downwards
  const sortedHistory = [...history].sort((a, b) => {
    return new Date(a.created_at || a.timestamp) - new Date(b.created_at || b.timestamp);
  });

  return (
    <div className="flow-root">
      <ul className="-mb-8">
        {sortedHistory.map((entry, idx) => {
          const isLast = idx === sortedHistory.length - 1;
          const statusKey = (entry.status || '').toLowerCase();
          const Icon = STATUS_ICONS[statusKey] || Clock;
          const isCurrent = isLast || statusKey === (currentStatus || '').toLowerCase();

          const formattedTime = entry.created_at || entry.timestamp
            ? (() => {
                try {
                  return format(new Date(entry.created_at || entry.timestamp), 'MMM dd, yyyy • hh:mm a');
                } catch {
                  return entry.created_at || entry.timestamp;
                }
              })()
            : 'Date unavailable';

          const actorName = entry.changed_by?.full_name || entry.user_name || entry.actor || 'System / Auto-triage';

          return (
            <li key={entry.id || idx}>
              <div className="relative pb-8">
                {!isLast && (
                  <span
                    className="absolute top-4 left-4 -ml-px h-full w-0.5 bg-gray-200"
                    aria-hidden="true"
                  />
                )}

                <div className="relative flex space-x-3.5 items-start">
                  {/* Icon badge */}
                  <div>
                    <span
                      className={clsx(
                        'h-8 w-8 rounded-full flex items-center justify-center ring-4 ring-white shadow-xs',
                        isCurrent
                          ? 'bg-blue-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  </div>

                  {/* Content */}
                  <div className="flex-1 min-w-0 pt-0.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <StatusBadge status={entry.status} size="sm" />
                        {isCurrent && (
                          <span className="text-[10px] uppercase font-bold text-blue-700 bg-blue-50 px-1.5 py-0.5 rounded">
                            Current
                          </span>
                        )}
                      </div>
                      <time className="text-xs text-slate-400 font-mono">
                        {formattedTime}
                      </time>
                    </div>

                    <p className="mt-1 text-xs text-slate-600">
                      Action taken by <span className="font-semibold text-slate-800">{actorName}</span>
                    </p>

                    {entry.notes || entry.note || entry.comment ? (
                      <div className="mt-2 text-xs text-slate-700 bg-slate-50 border border-slate-100 rounded-lg p-2.5 leading-relaxed">
                        {entry.notes || entry.note || entry.comment}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
};

export default ComplaintTimeline;
