import React from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin, ArrowRight } from 'lucide-react';
import StatusBadge from '../ui/StatusBadge';
import Badge from '../ui/Badge';
import { format } from 'date-fns';
import clsx from 'clsx';

export const ComplaintCard = ({
  complaint,
  role = 'citizen',
  className = '',
}) => {
  if (!complaint) return null;

  const {
    id,
    complaint_number,
    title,
    description,
    category,
    status,
    priority,
    location,
    created_at,
  } = complaint;

  const getDetailLink = () => {
    if (role === 'officer') return `/officer/complaints/${id}`;
    if (role === 'admin') return `/admin/complaints?search=${complaint_number || id}`;
    return `/citizen/complaints/${id}`;
  };

  const formattedDate = created_at
    ? (() => {
        try {
          return format(new Date(created_at), 'MMM dd, yyyy');
        } catch {
          return created_at;
        }
      })()
    : 'Recent';

  return (
    <div
      className={clsx(
        'group bg-white rounded-xl border border-gray-200/80 p-5 shadow-xs hover:shadow-md hover:border-blue-200 transition-all flex flex-col justify-between',
        className
      )}
    >
      <div>
        {/* Top bar with ID, Status, Priority */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
          <span className="font-mono text-xs font-semibold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md">
            {complaint_number || `GRV-${id}`}
          </span>
          <div className="flex items-center gap-1.5">
            <Badge priority={priority || 'medium'} size="sm" />
            <StatusBadge status={status || 'submitted'} size="sm" />
          </div>
        </div>

        {/* Title */}
        <Link to={getDetailLink()}>
          <h4 className="text-base font-semibold text-slate-900 group-hover:text-blue-700 transition-colors line-clamp-1">
            {title}
          </h4>
        </Link>

        {/* Short description */}
        <p className="mt-1.5 text-xs text-slate-500 line-clamp-2 leading-relaxed">
          {description}
        </p>
      </div>

      {/* Footer info */}
      <div className="mt-4 pt-3.5 border-t border-gray-100 flex items-center justify-between text-xs text-slate-500">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1">
            <Calendar className="w-3.5 h-3.5 text-slate-400" />
            <span>{formattedDate}</span>
          </span>
          {location && (
            <span className="hidden sm:inline-flex items-center gap-1 truncate max-w-[140px]">
              <MapPin className="w-3.5 h-3.5 text-slate-400" />
              <span>{location}</span>
            </span>
          )}
        </div>

        <Link
          to={getDetailLink()}
          className="inline-flex items-center gap-1 font-semibold text-blue-700 hover:text-blue-800 transition-colors text-xs"
        >
          <span>View</span>
          <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
        </Link>
      </div>
    </div>
  );
};

export default ComplaintCard;
