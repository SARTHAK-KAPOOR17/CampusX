// client/src/pages/PublicProfilePage.jsx
import React, { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Star, GraduationCap, BookOpen, Calendar, AlertCircle, ArrowLeft, PackageOpen, Tag } from 'lucide-react';
import { usersApi, resolveAssetUrl } from '../services/api';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { ConditionBadge, ListingStatusBadge } from '../components/ListingBadges';
import { Price } from '../components/ui/Price';
import { SmartImage } from '../components/SmartImage';
import { EmptyState } from '../components/ui/EmptyState';
import { productsApi } from '../services/api';
import { ReviewsPanel } from '../components/ReviewsPanel';
import { ReportButton } from '../components/ReportButton';
import { useAuthStore } from '../store';

export const PublicProfilePage = () => {
  const { id } = useParams();
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [listings, setListings] = useState([]);
  const [listingsLoading, setListingsLoading] = useState(false);
  const [activeTab, setActiveTab] = useState('listings'); // 'listings' | 'reviews'
  const me = useAuthStore((s) => s.user);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError('');

    // Fetch profile
    usersApi
      .getPublicProfile(id)
      .then((res) => {
        if (!active) return;
        setProfile(res?.data?.profile || null);
      })
      .catch((err) => {
        if (!active) return;
        setError(err.message || 'Profile could not be loaded.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    // Fetch user's active listings
    setListingsLoading(true);
    productsApi.list({ sellerId: id, status: 'ACTIVE', limit: 12 })
      .then((res) => {
        if (!active) return;
        setListings(res?.data?.products || []);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setListingsLoading(false);
      });

    return () => {
      active = false;
    };
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-cx-text-muted gap-3">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-cx-text-muted">Loading public profile...</p>
      </div>
    );
  }

  if (error || !profile) {
    return (
      <div className="max-w-lg mx-auto my-14 p-8 rounded-2xl bg-cx-surface-raised/80 border border-rose-500/30 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-600 dark:text-rose-400 mx-auto" />
        <h2 className="text-xl font-bold text-cx-text">Profile Unavailable</h2>
        <p className="text-sm text-cx-text-muted">{error || 'This user profile was not found.'}</p>
        <Link
          to="/marketplace"
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cx-border hover:bg-cx-border text-sm text-cx-text transition"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Marketplace
        </Link>
      </div>
    );
  }

  const avatarUrl = resolveAssetUrl(profile.profilePictureUrl);
  const hasRatings = (profile.ratingCount || 0) > 0;
  const avgRating = Number(profile.ratingAverage || 0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-cx-border/80 p-6 sm:p-8 shadow-xl space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-cx-border/60">
          {avatarUrl ? (
            <img
              src={avatarUrl}
              alt={profile.name}
              className="w-24 h-24 rounded-2xl object-cover border-2 border-cx-border shadow-lg shrink-0"
            />
          ) : (
            <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold text-3xl shrink-0">
              {profile.name?.charAt(0)?.toUpperCase() || 'U'}
            </div>
          )}

          <div className="space-y-2 flex-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <h1 className="text-2xl font-bold text-cx-text">{profile.name}</h1>
              {profile.isVerifiedStudent && <VerifiedBadge />}
            </div>

            {/* Rating - only show if real ratings exist */}
            {hasRatings && (
              <div className="flex items-center gap-2 text-sm text-cx-text-muted">
                <div className="flex items-center gap-0.5" aria-label="User rating">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <Star
                      key={star}
                      className={`w-4 h-4 ${
                        star <= Math.round(avgRating)
                          ? 'text-amber-600 dark:text-amber-400 fill-amber-400'
                          : 'text-cx-text-subtle'
                      }`}
                    />
                  ))}
                </div>
                <span className="font-semibold text-cx-text">
                  {avgRating.toFixed(1)}
                </span>
                <span className="text-xs text-cx-text-muted">
                  ({profile.ratingCount} {profile.ratingCount === 1 ? 'review' : 'reviews'})
                </span>
              </div>
            )}

            {!hasRatings && (
              <p className="text-xs text-cx-text-muted">No ratings yet</p>
            )}
          </div>
          {me && me.id !== profile.id && <ReportButton targetType="USER" targetId={profile.id} label="Report user" />}
        </div>

        {/* Academic Info */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl bg-cx-surface/60 border border-cx-border/50 space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted flex items-center gap-1.5">
              <GraduationCap className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
              Course
            </span>
            <p className="text-sm font-medium text-cx-text">
              {profile.course || 'Not specified'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-cx-surface/60 border border-cx-border/50 space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted flex items-center gap-1.5">
              <BookOpen className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
              Branch
            </span>
            <p className="text-sm font-medium text-cx-text">
              {profile.branch || 'Not specified'}
            </p>
          </div>

          <div className="p-4 rounded-xl bg-cx-surface/60 border border-cx-border/50 space-y-1">
            <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
              Year
            </span>
            <p className="text-sm font-medium text-cx-text">
              {profile.year ? `Year ${profile.year}` : 'Not specified'}
            </p>
          </div>
        </div>

        {/* Bio */}
        <div className="p-5 rounded-xl bg-cx-surface/50 border border-cx-border/40 space-y-1.5">
          <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">
            About
          </span>
          <p className="text-sm text-cx-text leading-relaxed whitespace-pre-line">
            {profile.bio || 'This student has not added a bio yet.'}
          </p>
        </div>

        {/* Listings/Reviews Tabs */}
        <div className="border-t border-cx-border/60 pt-6 space-y-4">
          <div className="flex items-center gap-2 p-1.5 rounded-xl bg-cx-surface/80 border border-cx-border/60 w-fit">
            <button
              type="button"
              onClick={() => setActiveTab('listings')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition ${
                activeTab === 'listings' ? 'bg-cx-surface-raised/90 text-cx-text' : 'text-cx-text-muted hover:text-cx-text'
              }`}
            >
              Listings ({listings.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('reviews')}
              className={`px-4 py-2 text-xs font-semibold rounded-lg transition ${
                activeTab === 'reviews' ? 'bg-cx-surface-raised/90 text-cx-text' : 'text-cx-text-muted hover:text-cx-text'
              }`}
            >
              Reviews
            </button>
          </div>

          {activeTab === 'listings' && (
            <div className="space-y-4">
              {listingsLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {[1, 2, 3].map((n) => <ListingCardSkeleton key={n} />)}
                </div>
              ) : listings.length === 0 ? (
                <EmptyState
                  icon={<PackageOpen className="w-12 h-12 text-cx-text-subtle" />}
                  title="No active listings"
                  description="This user doesn't have any active listings at the moment."
                />
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {listings.map((item, idx) => (
                    <PublicListingCard key={item.id} item={item} index={idx} />
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'reviews' && <ReviewsPanel userId={profile.id} />}
        </div>
      </div>
    </div>
  );
};

const PublicListingCard = ({ item, index }) => {
  return (
    <Link
      to={`/products/${item.id}`}
      className="group bg-cx-surface-raised/80 hover:bg-cx-surface-raised rounded-2xl border border-cx-border/80 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/10 overflow-hidden transition flex flex-col justify-between shadow-lg h-full"
    >
      <div>
        <div className="aspect-[4/3] w-full bg-gradient-to-br from-cx-surface-raised/50 via-cx-surface-raised to-cx-surface relative border-b border-cx-border/60 overflow-hidden">
          <SmartImage
            src={item.primaryImage?.thumbUrl}
            blurDataUrl={item.primaryImage?.blurDataUrl}
            alt={item.title}
            loading="lazy"
            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
          />

          <div className="absolute bottom-2 left-2 z-10">
            <ConditionBadge condition={item.condition} />
          </div>

          {item.status === 'RESERVED' && (
            <div className="absolute top-2 right-2 z-10">
              <ListingStatusBadge status="RESERVED" />
            </div>
          )}
        </div>

        <div className="p-3 sm:p-4 space-y-2">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-md">
              <Tag className="w-3 h-3" />
              {item.category?.name || 'General'}
            </span>
          </div>

          <h3 className="font-bold text-cx-text text-sm sm:text-base line-clamp-2 group-hover:text-blue-300 transition">
            {item.title}
          </h3>

          <div className="flex items-baseline gap-2">
            <Price amount={item.price} className="text-lg sm:text-xl font-extrabold" />
            {item.isNegotiable && (
              <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                Negotiable
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-xs text-cx-text-muted">
            <span>{item.viewCount} views</span>
            <span className="text-cx-text-subtle dark:text-cx-text-subtle">•</span>
            <span>{formatRelativeTime(item.createdAt)}</span>
          </div>
        </div>
      </div>
    </Link>
  );
};

const ListingCardSkeleton = () => (
  <div className="h-full flex flex-col bg-cx-surface-raised/60 rounded-2xl border border-cx-border/60 overflow-hidden">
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

function formatRelativeTime(dateString) {
  if (!dateString) return '';
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins}m ago`;
  if (diffHours < 24) return `${diffHours}h ago`;
  if (diffDays < 7) return `${diffDays}d ago`;
  return date.toLocaleDateString();
}

export default PublicProfilePage;