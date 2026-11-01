import React, { useState } from 'react';
import {
  Sparkles,
  Bot,
  ChevronDown,
  ChevronUp,
  AlertTriangle,
  CheckCircle2,
  Tag,
  Building,
  Flame,
  Smile,
  Meh,
  Frown,
  Zap,
} from 'lucide-react';
import Badge from '../ui/Badge';
import clsx from 'clsx';

export const AIAnalysisCard = ({ analysis, className = '' }) => {
  const [showReasoning, setShowReasoning] = useState(false);

  if (!analysis) {
    return (
      <div className={clsx('civic-card bg-slate-50/50 border-dashed text-center py-8', className)}>
        <Bot className="w-8 h-8 mx-auto text-slate-400 mb-2" />
        <p className="text-sm font-medium text-slate-600">AI Analysis in Progress</p>
        <p className="text-xs text-slate-400 mt-1">
          Our intelligent classification engine is evaluating this grievance.
        </p>
      </div>
    );
  }

  const {
    category,
    department,
    priority,
    confidence_score = 0,
    sentiment,
    keywords = [],
    summary,
    reasoning,
    is_overridden = false,
    override_reason,
    fallback_used = false,
  } = analysis;

  const aiCategory = category ?? analysis.suggested_category;
  const aiDepartment = department ?? analysis.suggested_department;
  const aiPriority = priority ?? analysis.suggested_priority;

  const confidencePercent = Math.round((confidence_score > 1 ? confidence_score : confidence_score * 100));

  const getSentimentInfo = (sent) => {
    const s = String(sent || '').toLowerCase();
    if (s.includes('positive') || s.includes('satisfied')) {
      return { icon: Smile, text: 'Positive', color: 'text-green-600 bg-green-50 border-green-200' };
    }
    if (s.includes('urgent') || s.includes('critical') || s.includes('angry')) {
      return { icon: Zap, text: 'Urgent / Distressed', color: 'text-red-600 bg-red-50 border-red-200' };
    }
    if (s.includes('negative') || s.includes('frustrated')) {
      return { icon: Frown, text: 'Frustrated', color: 'text-orange-600 bg-orange-50 border-orange-200' };
    }
    return { icon: Meh, text: 'Neutral', color: 'text-slate-600 bg-slate-50 border-slate-200' };
  };

  const sentimentInfo = getSentimentInfo(sentiment);
  const SentimentIcon = sentimentInfo.icon;

  const getConfidenceBarColor = (score) => {
    if (score >= 80) return 'bg-emerald-600';
    if (score >= 60) return 'bg-blue-600';
    if (score >= 40) return 'bg-amber-500';
    return 'bg-red-500';
  };

  return (
    <div className={clsx('civic-card border border-purple-100/80 bg-linear-to-b from-purple-50/20 to-white shadow-sm', className)}>
      {/* Human Override Banner */}
      {is_overridden && (
        <div className="mb-4 rounded-xl bg-amber-50 border border-amber-200 p-3.5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-semibold text-amber-900">Human Override Applied: </span>
            <span className="text-amber-800">
              {override_reason || 'Departmental officer modified the AI-recommended classifications.'}
            </span>
          </div>
        </div>
      )}

      {/* Fallback Used Banner */}
      {fallback_used && (
        <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 p-3.5 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0 mt-0.5" />
          <div className="text-xs">
            <span className="font-semibold text-rose-900">Low Confidence — Human Review Recommended</span>
            <p className="text-rose-700 mt-0.5">
              Automated classification encountered ambiguity. Please inspect manually.
            </p>
          </div>
        </div>
      )}

      {/* Card Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-gray-100">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-purple-600 text-white shadow-sm">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h4 className="font-bold text-slate-900 text-base">AI Classification & Triage</h4>
              <span className="text-[10px] font-semibold bg-purple-100 text-purple-700 px-2 py-0.5 rounded-full uppercase tracking-wider">
                Automated
              </span>
            </div>
            <p className="text-xs text-slate-500">Natural Language Understanding Model</p>
          </div>
        </div>

        {/* Confidence Score Bar */}
        <div className="flex flex-col items-end min-w-[120px]">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <span>Confidence:</span>
            <span className={clsx('font-bold', confidencePercent >= 75 ? 'text-emerald-700' : 'text-amber-700')}>
              {confidencePercent}%
            </span>
          </div>
          <div className="w-28 h-2 bg-slate-100 rounded-full overflow-hidden mt-1.5 border border-slate-200/60">
            <div
              className={clsx('h-full transition-all duration-500 rounded-full', getConfidenceBarColor(confidencePercent))}
              style={{ width: `${Math.min(100, confidencePercent)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Summary Blockquote */}
      {summary && (
        <div className="my-4">
          <blockquote className="border-l-4 border-purple-500 pl-3.5 py-1 text-sm italic text-slate-700 bg-purple-50/30 rounded-r-lg">
            "{summary}"
          </blockquote>
        </div>
      )}

      {/* Classifications Chips */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4">
        {/* Category */}
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
            <Tag className="w-3.5 h-3.5 text-slate-400" />
            <span>Predicted Category</span>
          </div>
          <p className="text-sm font-semibold text-slate-900 truncate">
            {aiCategory?.name || aiCategory || 'General Redressal'}
          </p>
        </div>

        {/* Department */}
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
            <Building className="w-3.5 h-3.5 text-slate-400" />
            <span>Assigned Dept</span>
          </div>
          <p className="text-sm font-semibold text-slate-900 truncate">
            {aiDepartment?.name || aiDepartment || 'Municipal Administration'}
          </p>
        </div>

        {/* Recommended Priority */}
        <div className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-slate-500 mb-1">
            <Flame className="w-3.5 h-3.5 text-slate-400" />
            <span>Recommended Priority</span>
          </div>
          <div className="mt-0.5">
            <Badge priority={aiPriority || 'medium'} size="sm" />
          </div>
        </div>
      </div>

      {/* Sentiment & Keywords */}
      <div className="flex flex-wrap items-center gap-3 py-3 border-t border-b border-gray-100 my-4">
        {/* Sentiment */}
        <div className="flex items-center gap-2">
          <span className="text-xs font-medium text-slate-500">Citizen Tone:</span>
          <span
            className={clsx(
              'inline-flex items-center gap-1.5 text-xs font-medium px-2.5 py-1 rounded-full border',
              sentimentInfo.color
            )}
          >
            <SentimentIcon className="w-3.5 h-3.5" />
            <span>{sentimentInfo.text}</span>
          </span>
        </div>

        {/* Keywords */}
        {keywords.length > 0 && (
          <div className="flex items-center gap-1.5 flex-wrap flex-1">
            <span className="text-xs font-medium text-slate-500">Keywords:</span>
            {keywords.map((kw, i) => (
              <span
                key={i}
                className="bg-slate-100 text-slate-700 text-xs px-2 py-0.5 rounded-md font-mono"
              >
                #{kw}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Reasoning Accordion */}
      {reasoning && (
        <div className="mt-3">
          <button
            type="button"
            onClick={() => setShowReasoning(!showReasoning)}
            className="flex items-center justify-between w-full py-2 text-xs font-semibold text-slate-600 hover:text-purple-700 transition-colors"
          >
            <span className="flex items-center gap-1.5">
              <span>View Reasoning & Context Analysis</span>
            </span>
            {showReasoning ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>

          {showReasoning && (
            <div className="mt-2 p-3 bg-slate-900 rounded-xl text-emerald-400 font-mono text-xs overflow-x-auto max-h-60 leading-relaxed">
              <pre className="whitespace-pre-wrap">
                {typeof reasoning === 'object' ? JSON.stringify(reasoning, null, 2) : reasoning}
              </pre>
            </div>
          )}
        </div>
      )}

      {/* Synthetic Disclaimer */}
      <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-[11px] text-slate-400">
        <span className="uppercase tracking-wider font-semibold text-slate-400">
          Synthetic Data Disclaimer
        </span>
        <span className="text-right">
          Synthetic training data; confidence is a model score, not measured field accuracy. Humans decide.
        </span>
      </div>
    </div>
  );
};

export default AIAnalysisCard;
