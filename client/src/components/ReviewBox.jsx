// client/src/components/ReviewBox.jsx
// Shown in the chat thread of a sold listing whose sale was agreed through an offer.
// The server decides who may review and who gets rated; this only asks and shows the result.
import React, { useCallback, useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { reviewsApi } from '../services/api';
import { Button } from './ui/Button';

const Stars = ({ value, onChange }) => (
  <div className="flex items-center gap-0.5" role="radiogroup" aria-label="Rating">
    {[1, 2, 3, 4, 5].map((n) => (
      <button
        key={n}
        type="button"
        role="radio"
        aria-checked={value === n}
        aria-label={`${n} ${n === 1 ? 'star' : 'stars'}`}
        onClick={() => onChange?.(n)}
        disabled={!onChange}
        className="p-0.5"
      >
        <Star className={`w-5 h-5 ${n <= value ? 'fill-amber-400 text-amber-500' : 'text-cx-text-subtle'}`} />
      </button>
    ))}
  </div>
);

export const ReviewBox = ({ productId }) => {
  const [status, setStatus] = useState(null); // { canReview, review }
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    try {
      const res = await reviewsApi.saleStatus(productId);
      setStatus(res.data);
    } catch {
      setStatus(null); // optional extra: the thread keeps working without it
    }
  }, [productId]);

  useEffect(() => {
    setStatus(null);
    setRating(0);
    setComment('');
    setError('');
    load();
  }, [load]);

  const submit = async (e) => {
    e.preventDefault();
    if (!rating || busy) return;
    setBusy(true);
    setError('');
    try {
      await reviewsApi.create(productId, rating, comment.trim() || undefined);
      await load();
    } catch (err) {
      setError(err?.message || 'Could not save your review.');
    } finally {
      setBusy(false);
    }
  };

  if (!status) return null;

  if (status.review) {
    return (
      <div className="mt-2 flex items-center gap-2 text-xs text-cx-text-muted">
        <span>Your review:</span>
        <Stars value={status.review.rating} />
      </div>
    );
  }
  if (!status.canReview) return null;

  return (
    <form onSubmit={submit} className="mt-2 space-y-2">
      <p className="text-sm font-semibold">How did this sale go?</p>
      <Stars value={rating} onChange={setRating} />
      <textarea
        value={comment}
        onChange={(e) => setComment(e.target.value)}
        maxLength={500}
        rows={2}
        placeholder="Add a comment (optional)"
        aria-label="Review comment"
        className="w-full rounded-lg border border-cx-border bg-cx-bg text-cx-text px-2 py-1.5 text-sm focus:outline-none focus:ring-2 focus:ring-cx-ring"
      />
      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}
      <Button type="submit" variant="primary" size="sm" disabled={!rating || busy}>Save review</Button>
    </form>
  );
};
