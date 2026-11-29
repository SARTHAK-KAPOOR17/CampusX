// client/src/pages/WishlistPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Heart,
  Store,
  ArrowRight,
  PackageOpen,
  Trash2,
  Eye,
  RotateCcw,
} from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import { useWishlistStore } from '../store';
import { productsApi } from '../services/api';
import { ConditionBadge, ListingStatusBadge } from '../components/ListingBadges';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { SmartImage } from '../components/SmartImage';
import { Price, formatIndianPrice } from '../components/ui/Price';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { toast } from 'react-hot-toast';
import { staggerContainer, staggerItem, tapFeedback } from '../lib/motion';

export const WishlistPage = () => {
  const navigate = useNavigate();
  const { items: wishlistItems, toggle: toggleWishlist, remove: removeFromWishlist } = useWishlistStore();
  const [enrichedItems, setEnrichedItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const isFirstLoad = useRef(true);

  // Enrich wishlist items with fresh data from API
  useEffect(() => {
    let active = true;
    const enrichItems = async () => {
      setLoading(true);
      try {
        // Fetch fresh data for each wishlist item
        const enriched = await Promise.all(
          wishlistItems.map(async (item) => {
            try {
              const res = await productsApi.getById(item.id);
              return res?.data?.product || item;
            } catch {
              return item; // Return cached item if fetch fails
            }
          })
        );
        if (active) setEnrichedItems(enriched);
      } catch {
        if (active) setEnrichedItems(wishlistItems);
      } finally {
        if (active) setLoading(false);
      }
    };
    enrichItems();
    return () => { active = false; };
  }, [wishlistItems.length]);

  const handleToggleWishlist = (item) => {
    const wasRemoved = toggleWishlist(item);
    toast(wasRemoved ? 'Removed from wishlist' : 'Added to wishlist', {
      icon: wasRemoved ? '💔' : '❤️',
    });
  };

  const handleRemove = (itemId, e) => {
    e.preventDefault();
    e.stopPropagation();
    removeFromWishlist(itemId);
    toast('Removed from wishlist', { icon: '🗑️' });
  };

  const soldOrUnavailableItems = enrichedItems.filter(
    item => item.status === 'SOLD' || item.status === 'RESERVED' || item.status === 'EXPIRED'
  );
  const availableItems = enrichedItems.filter(
    item => item.status === 'ACTIVE' || item.status === 'DRAFT'
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-slate-800/80 backdrop-blur rounded-2xl border border-slate-700/80 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-700/60">
          <div>
            <h1 className="text-2xl font-bold text-white flex items-center gap-2.5">
              <Heart className="w-7 h-7 text-rose-500 fill-rose-500" />
              Your Wishlist
            </h1>
            <p className="text-sm text-slate-400 mt-1">
              {enrichedItems.length} saved item{enrichedItems.length !== 1 ? 's' : ''}
              {soldOrUnavailableItems.length > 0 && (
                <>
                  {' '}•{' '}
                  <span className="text-amber-400">{soldOrUnavailableItems.length} unavailable</span>
                </>
              )}
            </p>
          </div>

          <Link
            to="/marketplace"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-white text-sm font-semibold transition self-start sm:self-center"
          >
            <Store className="w-4 h-4" />
            Browse Marketplace
          </Link>
        </div>

        {enrichedItems.length === 0 && !loading ? (
          <EmptyState
            icon={<Heart className="w-12 h-12 text-slate-500" />}
            title="Your wishlist is empty"
            description="Tap the heart icon on any marketplace item to save it here for quick access later."
            actions={[{ label: 'Explore Marketplace', onClick: () => navigate('/marketplace'), variant: 'primary', icon: <Store className="w-4 h-4" /> }]}
          />
        ) : (
          <>
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4, 5, 6].map((n) => <WishlistCardSkeleton key={n} />)}
              </div>
            ) : (
              <>
                {/* Available Items */}
                {availableItems.length > 0 && (
                  <div className="space-y-4">
                    <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-emerald-400" />
                      Available ({availableItems.length})
                    </h2>
                    <m.div
                      variants={isFirstLoad.current ? staggerContainer(0.04) : undefined}
                      initial="initial"
                      animate="animate"
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                    >
                      {availableItems.map((item, idx) => (
                        <m.div
                          key={item.id}
                          variants={isFirstLoad.current ? staggerItem : undefined}
                        >
                          <WishlistCard
                            item={item}
                            index={idx}
                            onRemove={handleRemove}
                            onToggleWishlist={handleToggleWishlist}
                            isAvailable={true}
                          />
                        </m.div>
                      ))}
                    </m.div>
                  </div>
                )}

                {/* Sold/Unavailable Items */}
                {soldOrUnavailableItems.length > 0 && (
                  <div className="space-y-4 pt-6 border-t border-slate-700/60">
                    <h2 className="text-sm font-semibold text-slate-300 flex items-center gap-2">
                      <span className="w-2 h-2 rounded-full bg-amber-400" />
                      Unavailable ({soldOrUnavailableItems.length})
                    </h2>
                    <m.div
                      variants={isFirstLoad.current ? staggerContainer(0.04) : undefined}
                      initial="initial"
                      animate="animate"
                      className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                    >
                      {soldOrUnavailableItems.map((item, idx) => (
                        <m.div
                          key={item.id}
                          variants={isFirstLoad.current ? staggerItem : undefined}
                        >
                          <WishlistCard
                            item={item}
                            index={idx}
                            onRemove={handleRemove}
                            onToggleWishlist={handleToggleWishlist}
                            isAvailable={false}
                          />
                        </m.div>
                      ))}
                    </m.div>
                  </div>
                )}
              </>
            )}
          </>
        )}
      </div>
    </div>
  );
};

const WishlistCard = ({ item, index, onRemove, onToggleWishlist, isAvailable }) => {
  const isSoldOrReserved = item.status === 'SOLD' || item.status === 'RESERVED' || item.status === 'EXPIRED';

  return (
    <div className={`bg-slate-800/80 border border-slate-700/60 rounded-2xl overflow-hidden transition flex flex-col justify-between group shadow-md ${isSoldOrReserved ? 'opacity-50' : ''}`}>
      <div>
        <div className="relative aspect-[4/3] bg-slate-950 overflow-hidden">
          {item.primaryImage?.thumbUrl ? (
            <img
              src={item.primaryImage.thumbUrl}
              alt={item.title}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          ) : (
            <div className="w-full h-full flex items-center justify-center text-slate-600">
              <PackageOpen className="w-8 h-8" />
            </div>
          )}

          {isSoldOrReserved && (
            <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
              <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-xs font-medium border border-rose-500/30">
                {item.status === 'SOLD' ? 'Sold' : item.status === 'RESERVED' ? 'Reserved' : 'Expired'}
              </span>
            </div>
          )}

          <div className="absolute top-2 right-2 z-10 flex flex-col gap-1">
            <button
              type="button"
              onClick={(e) => onToggleWishlist(item, e)}
              aria-label="Remove from wishlist"
              className="w-8 h-8 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-slate-700 flex items-center justify-center transition"
            >
              <m.div
                animate={{ scale: [0.8, 1.25, 1] }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                <Heart className="w-4 h-4 fill-rose-500 text-rose-500 transition-colors duration-200" />
              </m.div>
            </button>

            <button
              type="button"
              onClick={(e) => onRemove(item.id, e)}
              aria-label="Remove from wishlist"
              className="w-8 h-8 rounded-full bg-rose-500/20 hover:bg-rose-600/20 border border-rose-500/30 flex items-center justify-center transition text-rose-400 hover:text-rose-300"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="p-3.5 space-y-1.5">
          <span className="text-[10px] font-medium text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
            {item.category?.name || 'Listing'}
          </span>
          <Link
            to={`/products/${item.id}`}
            className="block text-xs font-bold text-white line-clamp-1 group-hover:text-blue-300 transition"
          >
            {item.title}
          </Link>
          <p className="text-sm font-extrabold text-emerald-400">
            ₹{Number(item.price || 0).toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      <div className="p-3 bg-slate-950/60 border-t border-slate-800 flex items-center justify-between">
        <span className="text-[11px] text-slate-400 truncate">
          {item.seller?.name || 'Student Seller'}
        </span>
        <Link
          to={`/products/${item.id}`}
          className="text-[11px] font-semibold text-blue-400 hover:text-blue-300 flex items-center gap-1"
        >
          View <ArrowRight className="w-3 h-3" />
        </Link>
      </div>
    </div>
  );
};

const WishlistCardSkeleton = () => (
  <div className="h-full flex flex-col bg-slate-800/60 rounded-2xl border border-slate-700/60 overflow-hidden">
    <div className="aspect-[4/3] w-full skeleton-shimmer" />
    <div className="p-4 space-y-3">
      <div className="h-5 w-20 skeleton-shimmer rounded" />
      <div className="h-4 w-3/4 skeleton-shimmer rounded" />
      <div className="h-4 w-1/2 skeleton-shimmer rounded" />
      <div className="h-6 w-24 skeleton-shimmer rounded" />
      <div className="h-4 w-28 skeleton-shimmer rounded" />
    </div>
  </div>
);

export default WishlistPage;