// client/src/components/OfferStrip.jsx
// The newest offer of one chat thread, with the actions the current user is allowed to take.
// shortcut: loads on open, after each action and when the tab regains focus; no live push for offers yet.
import React, { useCallback, useEffect, useState } from 'react';
import { offersApi } from '../services/api';
import { Button } from './ui/Button';
import { ReviewBox } from './ReviewBox';
import { formatDateTime } from '../utils/dateUtils';

const STATUS_TEXT = {
  DECLINED: 'was declined',
  WITHDRAWN: 'was withdrawn',
  EXPIRED: 'ran out',
  COUNTERED: 'was countered',
};

export const OfferStrip = ({ conv, onChanged }) => {
  const [offers, setOffers] = useState([]);
  const [mode, setMode] = useState(null); // 'make' | 'counter' while the amount form is open
  const [amount, setAmount] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const isBuyer = conv.role === 'BUYER';
  const latest = offers[0];

  const load = useCallback(async () => {
    try {
      const res = await offersApi.list(conv.id);
      setOffers(res.data.offers);
    } catch {
      /* the strip is optional: chat keeps working without it */
    }
  }, [conv.id]);

  useEffect(() => {
    setMode(null);
    setError('');
    setOffers([]);
    load();
    const onVisible = () => !document.hidden && load();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [load]);

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      await fn();
      setMode(null);
      setAmount('');
      await load();
      onChanged?.();
    } catch (err) {
      setError(err?.message || 'Something went wrong.');
    } finally {
      setBusy(false);
    }
  };

  const submitAmount = (e) => {
    e.preventDefault();
    const value = Number(amount);
    if (!(value > 0)) return setError('Enter an amount above 0.');
    run(() => (mode === 'make' ? offersApi.create(conv.product.id, value) : offersApi.counter(latest.id, value)));
  };

  const open = latest?.status === 'PENDING' ? latest : null;
  const mine = open && open.proposedBy === (isBuyer ? 'BUYER' : 'SELLER');
  const canMakeOffer = isBuyer && !open && conv.product.status === 'ACTIVE' && !conv.product.isRemoved;

  if (!latest && !canMakeOffer) return null;

  let line = null;
  if (open) {
    line = mine ? `Your ${open.parentOfferId ? 'counter' : 'offer'} of ₹${open.amount} is waiting for a reply.` : `${open.parentOfferId ? 'Counter offer' : 'Offer'}: ₹${open.amount}`;
  } else if (latest?.status === 'ACCEPTED') {
    line = `Offer of ₹${latest.amount} accepted.${conv.product.status === 'RESERVED' && latest.holdUntil ? ` Held until ${formatDateTime(latest.holdUntil)}.` : ''}`;
  } else if (latest) {
    line = `The offer of ₹${latest.amount} ${STATUS_TEXT[latest.status] || ''}`.trim() + '.';
  }

  return (
    <div className="px-3 py-2 border-b border-cx-border bg-cx-surface-raised/60 text-sm text-cx-text">
      {line && <p>{line}</p>}
      {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300 mt-1">{error}</p>}

      {mode ? (
        <form onSubmit={submitAmount} className="flex items-center gap-2 mt-2">
          <input
            type="number"
            inputMode="decimal"
            min="1"
            step="0.01"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            placeholder="Amount in ₹"
            aria-label={mode === 'make' ? 'Offer amount' : 'Counter amount'}
            className="w-32 rounded-lg border border-cx-border bg-cx-bg text-cx-text px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-cx-ring"
          />
          <Button type="submit" variant="primary" size="sm" disabled={busy}>{mode === 'make' ? 'Send offer' : 'Send counter'}</Button>
          <Button type="button" variant="ghost" size="sm" onClick={() => setMode(null)}>Cancel</Button>
        </form>
      ) : (
        <div className="flex flex-wrap items-center gap-2 mt-2">
          {open && !mine && (
            <>
              <Button variant="primary" size="sm" disabled={busy} onClick={() => run(() => offersApi.accept(open.id))}>Accept</Button>
              {!isBuyer && !open.parentOfferId && (
                <Button variant="secondary" size="sm" disabled={busy} onClick={() => setMode('counter')}>Counter</Button>
              )}
              <Button variant="ghost" size="sm" disabled={busy} onClick={() => run(() => offersApi.decline(open.id))}>Decline</Button>
            </>
          )}
          {open && mine && (
            <Button variant="ghost" size="sm" disabled={busy} onClick={() => run(() => offersApi.withdraw(open.id))}>Withdraw</Button>
          )}
          {canMakeOffer && (
            <Button variant="secondary" size="sm" disabled={busy} onClick={() => setMode('make')}>Make an offer</Button>
          )}
        </div>
      )}
      {latest?.status === 'ACCEPTED' && conv.product.status === 'SOLD' && <ReviewBox productId={conv.product.id} />}
    </div>
  );
};
