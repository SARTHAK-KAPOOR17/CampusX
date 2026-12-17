// client/src/components/ReviewsPanel.jsx
// Reviews a user received, for the public profile. Text only, paged.
import React, { useCallback, useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { reviewsApi } from '../services/api';
import { Avatar } from './ui/Avatar';
import { Button } from './ui/Button';
import { EmptyState } from './ui/EmptyState';
import { formatDate } from '../utils/dateUtils';

const PAGE_SIZE = 10;

export const ReviewsPanel = ({ userId }) => {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  const loadPage = useCallback(
    async (next) => {
      setLoading(true);
      setFailed(false);
      try {
        const res = await reviewsApi.forUser(userId, { page: next, limit: PAGE_SIZE });
        setItems((prev) => (next === 1 ? res.data.reviews : [...prev, ...res.data.reviews]));
        setTotal(res.data.total);
        setPage(next);
      } catch {
        setFailed(true);
      } finally {
        setLoading(false);
      }
    },
    [userId]
  );

  useEffect(() => {
    setItems([]);
    loadPage(1);
  }, [loadPage]);

  if (failed && items.length === 0) {
    return <p className="text-sm text-cx-text-muted">Reviews could not be loaded.</p>;
  }
  if (!loading && items.length === 0) {
    return (
      <EmptyState
        icon={<Star className="w-12 h-12 text-cx-text-subtle" />}
        title="No reviews yet"
        description="This user has not received any reviews yet."
      />
    );
  }

  return (
    <div className="space-y-3">
      {items.map((r) => (
        <article key={r.id} className="p-4 rounded-xl bg-cx-surface/60 border border-cx-border/50 space-y-1.5">
          <div className="flex items-center gap-2.5">
            <Avatar src={r.reviewer.profilePictureUrl} name={r.reviewer.name} alt={r.reviewer.name} size="sm" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-cx-text truncate">{r.reviewer.name}</p>
              <p className="text-[11px] text-cx-text-subtle truncate">{r.product.title} · {formatDate(r.createdAt)}</p>
            </div>
            <div className="flex items-center gap-0.5" role="img" aria-label={`${r.rating} out of 5 stars`}>
              {[1, 2, 3, 4, 5].map((n) => (
                <Star key={n} className={`w-4 h-4 ${n <= r.rating ? 'fill-amber-400 text-amber-500' : 'text-cx-text-subtle'}`} />
              ))}
            </div>
          </div>
          {r.comment && <p className="text-sm text-cx-text whitespace-pre-wrap break-words">{r.comment}</p>}
        </article>
      ))}
      {items.length < total && (
        <Button variant="secondary" size="sm" disabled={loading} onClick={() => loadPage(page + 1)}>
          {loading ? 'Loading...' : 'Show more'}
        </Button>
      )}
    </div>
  );
};
