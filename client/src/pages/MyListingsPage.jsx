// client/src/pages/MyListingsPage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Package,
  PlusCircle,
  Edit3,
  Trash2,
  Send,
  CheckCircle2,
  RotateCcw,
  Bookmark,
  AlertTriangle,
  Eye,
  Filter,
  X,
} from 'lucide-react';
import { productsApi } from '../services/api';
import { useAuthStore } from '../store';
import { ConditionBadge, ListingStatusBadge } from '../components/ListingBadges';
import { SmartImage } from '../components/SmartImage';
import { Price, formatIndianPrice } from '../components/ui/Price';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { Modal } from '../components/ui/Modal';
import { toast } from 'react-hot-toast';
import { formatRelativeTime } from '../utils/dateUtils';

const STATUS_TABS = ['', 'ACTIVE', 'DRAFT', 'RESERVED', 'SOLD', 'EXPIRED', 'UNDER_REVIEW'];

export const MyListingsPage = () => {
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const [statusFilter, setStatusFilter] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busyId, setBusyId] = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [statusChangeTarget, setStatusChangeTarget] = useState(null);

  const loadMine = useCallback(async (status) => {
    setLoading(true);
    setError('');
    try {
      const params = {};
      if (status) params.status = status;
      const res = await productsApi.mine(params);
      setProducts(res?.data?.products || []);
    } catch (err) {
      setError(err.message || 'Failed to load your listings.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMine(statusFilter);
  }, [loadMine, statusFilter]);

  const handlePublish = async (id) => {
    setBusyId(id);
    setError('');
    try {
      await productsApi.publish(id);
      toast('Listing published!');
      await loadMine(statusFilter);
    } catch (err) {
      setError(err.message || 'Could not publish draft.');
      toast.error(err.message || 'Could not publish draft.');
    } finally {
      setBusyId(null);
    }
  };

  const handleStatusChange = async (id, targetStatus) => {
    setBusyId(id);
    setError('');
    try {
      await productsApi.updateStatus(id, targetStatus);
      toast(`Listing marked as ${targetStatus}`);
      await loadMine(statusFilter);
    } catch (err) {
      setError(err.message || 'Could not update listing status.');
      toast.error(err.message || 'Could not update listing status.');
    } finally {
      setBusyId(null);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setBusyId(deleteTarget.id);
    setError('');
    try {
      await productsApi.remove(deleteTarget.id);
      toast('Listing deleted');
      setDeleteTarget(null);
      await loadMine(statusFilter);
    } catch (err) {
      setError(err.message || 'Could not delete listing.');
      toast.error(err.message || 'Could not delete listing.');
    } finally {
      setBusyId(null);
    }
  };

  const openStatusModal = (item, targetStatus) => {
    setStatusChangeTarget({ item, targetStatus });
  };

  const handleConfirmStatusChange = async () => {
    if (!statusChangeTarget) return;
    const { item, targetStatus } = statusChangeTarget;
    setBusyId(item.id);
    try {
      await productsApi.updateStatus(item.id, targetStatus);
      toast(`Listing marked as ${targetStatus}`);
      setStatusChangeTarget(null);
      await loadMine(statusFilter);
    } catch (err) {
      toast.error(err.message || 'Could not update listing status.');
    } finally {
      setBusyId(null);
    }
  };

  const filteredProducts = products.filter(item => !statusFilter || item.status === statusFilter);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-cx-border/80 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-cx-text flex items-center gap-2.5">
              <Package className="w-7 h-7 text-amber-400" />
              My Listings
            </h1>
            <p className="text-sm text-cx-text-muted mt-1">
              Manage drafts, active listings, reservations, sold items, and relists
            </p>
          </div>

          <Link
            to="/sell"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition self-start sm:self-center"
          >
            <PlusCircle className="w-4 h-4" />
            New Listing
          </Link>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-2 overflow-x-auto pb-2">
          {STATUS_TABS.map((tab) => (
            <button
              key={tab || 'ALL'}
              onClick={() => setStatusFilter(tab)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                statusFilter === tab
                  ? 'bg-blue-600 text-white border-blue-500'
                  : 'bg-cx-surface-raised/80 text-cx-text-muted border-cx-border hover:border-cx-border'
              }`}
            >
              {tab ? tab.replace('_', ' ') : 'All'}
              {(() => {
                const count = products.filter(p => !tab || p.status === tab).length;
                return count > 0 ? <span className="ml-1.5 px-1.5 py-0.5 rounded-full bg-cx-border text-cx-text text-[10px]">{count}</span> : null;
              })()}
            </button>
          ))}
        </div>

        {error && (
          <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((n) => (
              <MyListingCardSkeleton key={n} />
            ))}
          </div>
        ) : filteredProducts.length === 0 ? (
          <EmptyState
            icon={<Package className="w-10 h-10 text-cx-text-subtle" />}
            title={statusFilter ? `No ${statusFilter.toLowerCase().replace('_', ' ')} listings` : 'No listings yet'}
            description={statusFilter
              ? `You don't have any ${statusFilter.toLowerCase().replace('_', ' ')} listings at the moment.`
              : 'Create your first listing to start selling on campus.'}
            actions={!statusFilter ? [{ label: 'Create Listing', onClick: () => navigate('/sell'), variant: 'primary', icon: <PlusCircle className="w-4 h-4" /> }] : [{ label: 'Clear Filter', onClick: () => setStatusFilter(''), variant: 'secondary' }]}
          />
        ) : (
          <div className="space-y-3">
            {filteredProducts.map((item) => (
              <MyListingCard
                key={item.id}
                item={item}
                isBusy={busyId === item.id}
                onPublish={handlePublish}
                onStatusChange={openStatusModal}
                onDelete={() => setDeleteTarget(item)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Confirm Delete Modal */}
      {deleteTarget && (
        <Modal
          isOpen
          onClose={() => setDeleteTarget(null)}
          title="Delete Listing?"
          description={`Are you sure you want to delete "${deleteTarget.title}"? ${deleteTarget.status === 'DRAFT' ? 'Drafts are permanently deleted.' : 'Published listings are archived from public view.'}`}
          confirmLabel="Confirm Delete"
          cancelLabel="Cancel"
          onConfirm={confirmDelete}
          isLoading={busyId === deleteTarget.id}
          variant="danger"
        >
          <div className="flex items-start gap-3">
            <div className="p-2 rounded-xl bg-rose-500/15 text-rose-400 border border-rose-500/30">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <p className="text-sm text-cx-text-muted">
                This action cannot be undone. Are you sure you want to proceed?
              </p>
            </div>
          </div>
        </Modal>
      )}

      {/* Status Change Confirmation Modal */}
      {statusChangeTarget && (
        <Modal
          isOpen
          onClose={() => setStatusChangeTarget(null)}
          title={`Mark as ${statusChangeTarget.targetStatus}?`}
          description={`Are you sure you want to mark "${statusChangeTarget.item.title}" as ${statusChangeTarget.targetStatus}?`}
          confirmLabel={`Yes, mark as ${statusChangeTarget.targetStatus}`}
          cancelLabel="Cancel"
          onConfirm={handleConfirmStatusChange}
          isLoading={busyId === statusChangeTarget.item.id}
          variant="warning"
        />
      )}
    </div>
  );
};

const MyListingCard = ({ item, isBusy, onPublish, onStatusChange, onDelete }) => {
  const editable = ['DRAFT', 'ACTIVE', 'RESERVED'].includes(item.status);

  return (
    <div
      className="p-4 rounded-2xl bg-cx-surface-raised/80 border border-cx-border/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
    >
      <div className="flex items-start gap-4 min-w-0">
        <Link
          to={`/products/${item.id}`}
          className="w-20 h-16 rounded-xl overflow-hidden border border-cx-border shrink-0 bg-cx-surface"
        >
          <SmartImage
            src={item.primaryImage?.thumbUrl}
            blurDataUrl={item.primaryImage?.blurDataUrl}
            alt={item.title}
            loading="lazy"
            className="w-full h-full object-cover"
          />
        </Link>

        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <ListingStatusBadge status={item.status} />
            <ConditionBadge condition={item.condition} />
            {item.category && <span className="text-xs text-cx-text-muted">{item.category.name}</span>}
          </div>

          <Link
            to={`/products/${item.id}`}
            className="block font-bold text-lg text-cx-text hover:text-blue-300 transition truncate"
          >
            {item.title}
          </Link>

          <div className="flex items-center gap-2 text-sm text-cx-text-muted">
            <span>
              {item.price !== null
                ? `₹${Number(item.price).toLocaleString('en-IN')}`
                : 'Draft (no price set)'}
            </span>
            <span className="text-xs text-cx-text-subtle">• {item.viewCount} views</span>
            {item.isNegotiable && (
              <span className="px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 text-[10px] font-medium border border-amber-500/30">
                Negotiable
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center gap-2 shrink-0">
        {editable && (
          <Link
            to={`/sell/${item.id}/edit`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-cx-border hover:bg-cx-border text-xs font-medium text-cx-text transition"
          >
            <Edit3 className="w-3.5 h-3.5" />
            Edit
          </Link>
        )}

        {item.status === 'DRAFT' && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onPublish(item.id)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 text-xs font-semibold text-white transition"
          >
            <Send className="w-3.5 h-3.5" />
            Publish
          </button>
        )}

        {item.status === 'ACTIVE' && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onStatusChange(item, 'RESERVED')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold transition"
          >
            <Bookmark className="w-3.5 h-3.5" />
            Reserve
          </button>
        )}

        {item.status === 'RESERVED' && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onStatusChange(item, 'ACTIVE')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/30 text-xs font-semibold transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Make Active
          </button>
        )}

        {(item.status === 'ACTIVE' || item.status === 'RESERVED') && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onStatusChange(item, 'SOLD')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 text-xs font-semibold transition"
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Sold
          </button>
        )}

        {item.status === 'EXPIRED' && (
          <button
            type="button"
            disabled={isBusy}
            onClick={() => onStatusChange(item, 'ACTIVE')}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            Relist
          </button>
        )}

        <button
          type="button"
          disabled={isBusy}
          onClick={onDelete}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-semibold transition"
        >
          <Trash2 className="w-3.5 h-3.5" />
          Delete
        </button>
      </div>
    </div>
  );
};

const MyListingCardSkeleton = () => (
  <div className="h-24 rounded-2xl bg-cx-surface-raised/60 border border-cx-border/60 animate-pulse" />
);

export default MyListingsPage;