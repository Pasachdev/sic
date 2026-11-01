import React, { useState } from 'react';
import { Star, MessageSquare } from 'lucide-react';
import Button from '../ui/Button';
import { Textarea } from '../ui/Input';
import { submitFeedback } from '../../api/complaints';
import toast from 'react-hot-toast';
import clsx from 'clsx';

export const FeedbackForm = ({ complaintId, onFeedbackSubmitted }) => {
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const RATING_LABELS = {
    1: 'Very Dissatisfied',
    2: 'Dissatisfied',
    3: 'Neutral / Acceptable',
    4: 'Satisfied',
    5: 'Extremely Satisfied',
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!rating) {
      toast.error('Please select a star rating');
      return;
    }

    setIsSubmitting(true);
    try {
      await submitFeedback(complaintId, {
        rating,
        comment: comment.trim() || undefined,
      });
      toast.success('Thank you for rating our resolution service!');
      if (onFeedbackSubmitted) {
        onFeedbackSubmitted({ rating, feedback: comment });
      }
    } catch (error) {
      const msg = error.response?.data?.detail || error.response?.data?.message || 'Failed to submit feedback.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="civic-card bg-linear-to-b from-blue-50/30 to-white">
      <div className="flex items-center gap-2 mb-3">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
          <MessageSquare className="w-4 h-4" />
        </div>
        <div>
          <h4 className="text-base font-bold text-slate-900">Redressal Feedback</h4>
          <p className="text-xs text-slate-500">
            How satisfied are you with the resolution of this grievance?
          </p>
        </div>
      </div>

      {/* Star Selector */}
      <div className="my-4 flex flex-col items-center justify-center p-4 bg-slate-50/80 rounded-xl border border-slate-100">
        <div className="flex items-center gap-2">
          {[1, 2, 3, 4, 5].map((star) => {
            const active = (hoverRating || rating) >= star;
            return (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                className="p-1 focus:outline-none transition-transform hover:scale-110"
              >
                <Star
                  className={clsx(
                    'w-7 h-7',
                    active
                      ? 'fill-amber-400 text-amber-400'
                      : 'text-slate-300 hover:text-amber-200'
                  )}
                />
              </button>
            );
          })}
        </div>
        <span className="text-xs font-semibold text-slate-700 mt-2">
          {RATING_LABELS[hoverRating || rating]}
        </span>
      </div>

      {/* Comment text */}
      <div className="mb-4">
        <Textarea
          label="Additional Comments (Optional)"
          placeholder="Share your thoughts on the officer's promptness, clarity, or service quality..."
          rows={3}
          value={comment}
          onChange={(e) => setComment(e.target.value)}
        />
      </div>

      <div className="flex justify-end">
        <Button
          type="submit"
          variant="primary"
          size="md"
          isLoading={isSubmitting}
        >
          Submit Feedback
        </Button>
      </div>
    </form>
  );
};

export default FeedbackForm;
