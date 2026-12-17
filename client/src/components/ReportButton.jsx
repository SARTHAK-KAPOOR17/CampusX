// client/src/components/ReportButton.jsx
// "Report" link + dialog for a listing or a user. The server decides who may report (verified students).
import React, { useState } from 'react';
import { Flag } from 'lucide-react';
import { reportsApi } from '../services/api';
import { Button } from './ui/Button';
import { Modal } from './ui/Modal';

const REASONS = [
  ['SPAM', 'Spam'],
  ['PROHIBITED_ITEM', 'Prohibited item'],
  ['SCAM', 'Scam or fraud'],
  ['HARASSMENT', 'Harassment'],
  ['OTHER', 'Something else'],
];

export const ReportButton = ({ targetType, targetId, label = 'Report' }) => {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [details, setDetails] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);

  const close = () => {
    setOpen(false);
    setError('');
  };

  const submit = async (e) => {
    e.preventDefault();
    if (!reason || busy) return;
    setBusy(true);
    setError('');
    try {
      await reportsApi.create(targetType, targetId, reason, details.trim() || undefined);
      setSent(true);
    } catch (err) {
      setError(err?.message || 'Could not send your report.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-1.5 text-xs text-cx-text-muted hover:text-cx-text underline-offset-2 hover:underline"
      >
        <Flag className="w-3.5 h-3.5" aria-hidden="true" />
        {label}
      </button>

      <Modal isOpen={open} onClose={close} title={targetType === 'LISTING' ? 'Report this listing' : 'Report this user'}>
        {sent ? (
          <div className="space-y-4">
            <p className="text-sm text-cx-text">Thanks. A moderator will look at your report.</p>
            <Button variant="secondary" onClick={close}>Close</Button>
          </div>
        ) : (
          <form onSubmit={submit} className="space-y-4">
            <fieldset className="space-y-2">
              <legend className="text-sm font-semibold text-cx-text mb-1">What is wrong?</legend>
              {REASONS.map(([value, text]) => (
                <label key={value} className="flex items-center gap-2 text-sm text-cx-text cursor-pointer">
                  <input type="radio" name="report-reason" value={value} checked={reason === value} onChange={() => setReason(value)} />
                  {text}
                </label>
              ))}
            </fieldset>
            <label className="block text-sm text-cx-text">
              <span className="font-semibold">Details (optional)</span>
              <textarea
                value={details}
                onChange={(e) => setDetails(e.target.value)}
                maxLength={500}
                rows={3}
                className="mt-1 w-full rounded-xl border border-cx-border bg-cx-bg text-cx-text px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-cx-ring"
              />
            </label>
            {error && <p role="alert" className="text-xs text-rose-700 dark:text-rose-300">{error}</p>}
            <div className="flex items-center gap-2">
              <Button type="submit" variant="primary" disabled={!reason || busy}>Send report</Button>
              <Button type="button" variant="ghost" onClick={close}>Cancel</Button>
            </div>
          </form>
        )}
      </Modal>
    </>
  );
};
