// client/src/pages/DashboardPage.jsx
import React, { useState, useEffect, useRef } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  Shield,
  UserCheck,
  Mail,
  LogOut,
  RefreshCw,
  AlertTriangle,
  UserCircle,
  ExternalLink,
  ArrowRight,
  TrendingUp,
  Package,
  Users,
  Star,
  Heart,
  Store,
  Activity,
  Eye,
  RotateCcw,
  CheckCircle2,
  Settings,
  Bell,
} from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import { useAuthStore, useWishlistStore, useNotificationStore } from '../store';
import { authApi, productsApi, usersApi } from '../services/api';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { AnimatedCounter } from '../components/AnimatedCounter';
import { Price, formatIndianPrice } from '../components/ui/Price';
import { tapFeedback, staggerContainer, staggerItem } from '../lib/motion';
import { EmptyState } from '../components/ui/EmptyState';
import { Skeleton } from '../components/ui/Skeleton';
import { ConditionBadge, ListingStatusBadge } from '../components/ListingBadges';
import { SmartImage } from '../components/SmartImage';

export const DashboardPage = () => {
  const { user, logout, logoutAll, setAuth, accessToken } = useAuthStore();
  const { items: wishlistItems, toggle: toggleWishlist } = useWishlistStore();
  const { notifications, unreadCount, markAsRead, removeNotification } = useNotificationStore();
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();

  const [activeTab, setActiveTab] = useState(() => searchParams.get('tab') || 'overview');
  const [summary, setSummary] = useState(null);
  const [myListings, setMyListings] = useState([]);
  const [listingsLoading, setListingsLoading] = useState(false);
  const [listingsError, setListingsError] = useState('');
  const [listingsStatusFilter, setListingsStatusFilter] = useState('');
  const [syncMessage, setSyncMessage] = useState('');
  const isWishlistFirstLoad = useRef(true);
  const [profileCompleteness, setProfileCompleteness] = useState(0);

  // Sync tab with URL
  useEffect(() => {
    const tab = searchParams.get('tab') || 'overview';
    setActiveTab(tab);
  }, [searchParams]);

  const handleTabChange = (tab) => {
    setActiveTab(tab);
    const next = new URLSearchParams(searchParams);
    if (tab === 'overview') {
      next.delete('tab');
    } else {
      next.set('tab', tab);
    }
    setSearchParams(next, { replace: true });
  };

  // Fetch dashboard summary
  useEffect(() => {
    let active = true;
    productsApi.list({ page: 1, limit: 1 })
      .then((res) => {
        if (!active) return;
        // We'll use a dedicated endpoint if available, otherwise compute from my listings
      })
      .catch(() => {});

    // Fetch user's listings for stats
    productsApi.mine({})
      .then((res) => {
        if (!active) return;
        const products = res?.data?.products || [];
        setMyListings(products);

        // Compute summary from listings
        const activeCount = products.filter(p => p.status === 'ACTIVE').length;
        const soldCount = products.filter(p => p.status === 'SOLD').length;
        const draftCount = products.filter(p => p.status === 'DRAFT').length;
        const reservedCount = products.filter(p => p.status === 'RESERVED').length;
        const totalViews = products.reduce((sum, p) => sum + (p.viewCount || 0), 0);

        setSummary({
          activeListings: activeCount,
          soldListings: soldCount,
          draftListings: draftCount,
          reservedListings: reservedCount,
          totalViews,
          wishlistCount: wishlistItems.length,
          unreadNotifications: unreadCount,
        });
      })
      .catch(() => {});
    return () => { active = false; };
  }, [wishlistItems.length, unreadCount]);

  // Compute profile completeness
  useEffect(() => {
    if (!user) return;
    let score = 0;
    const fields = [
      user.name,
      user.profilePictureUrl,
      user.course,
      user.branch,
      user.year,
      user.bio,
      user.collegeEmail,
      user.isVerifiedStudent,
    ];
    const filled = fields.filter(Boolean).length;
    setProfileCompleteness(Math.round((filled / fields.length) * 100));
  }, [user]);

  const handleLogout = async () => {
    await logout();
    navigate('/login');
  };

  const handleLogoutAll = async () => {
    await logoutAll();
    navigate('/login');
  };

  const avatarUrl = user?.profilePictureUrl ? resolveAssetUrl(user.profilePictureUrl) : null;

  const tabs = [
    { id: 'overview', label: 'Overview', icon: <Activity className="w-4 h-4" /> },
    { id: 'listings', label: 'My Listings', icon: <Package className="w-4 h-4" /> },
    { id: 'wishlist', label: `Wishlist (${wishlistItems.length})`, icon: <Heart className="w-4 h-4" /> },
    { id: 'notifications', label: `Notifications ${unreadCount > 0 ? `(${unreadCount})` : ''}`, icon: <Bell className="w-4 h-4" /> },
    { id: 'sales', label: 'Sales', icon: <TrendingUp className="w-4 h-4" /> },
    { id: 'purchases', label: 'Purchases', icon: <Store className="w-4 h-4" /> },
    { id: 'offers', label: 'Offers', icon: <Tag className="w-4 h-4" /> },
    { id: 'history', label: 'History', icon: <RotateCcw className="w-4 h-4" /> },
  ];

  const getStatusBadge = (status) => <ListingStatusBadge status={status} />;

  const getConditionBadge = (condition) => <ConditionBadge condition={condition} />;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Skip to content link for accessibility */}
      <a
        href="#dashboard-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 z-50 px-4 py-2 bg-blue-600 text-white rounded-lg"
      >
        Skip to main content
      </a>

      {/* Prompt banner for unverified users */}
      {!user?.isVerifiedStudent && (
        <div className="p-4 sm:p-5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h2 className="text-sm font-bold text-amber-200">
                Verify your university email to unlock your Student Badge
              </h2>
              <p className="text-xs text-amber-200/80 mt-0.5">
                Student verification will be required for marketplace listings and campus chat.
              </p>
            </div>
          </div>

          <Link
            to="/verify"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-xs sm:text-sm transition shrink-0 self-start sm:self-center"
          >
            Verify Now
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      )}

      <div id="dashboard-content" className="bg-slate-800/80 backdrop-blur rounded-2xl border border-slate-700/80 p-6 sm:p-8 shadow-xl space-y-6">
        {/* Header with Avatar, Name, Verification, Auth Method */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 border-b border-slate-700/60">
          <div className="flex items-center gap-4">
            {avatarUrl ? (
              <img
                src={avatarUrl}
                alt={user?.name}
                className="w-16 h-16 rounded-2xl object-cover border-2 border-slate-600 shadow-lg"
              />
            ) : (
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold text-2xl shadow-lg shadow-blue-500/20">
                {user?.name?.charAt(0)?.toUpperCase() || 'U'}
              </div>
            )}
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <h1 className="text-2xl font-bold text-white">{user?.name}</h1>
                {user?.isVerifiedStudent && <VerifiedBadge compact />}
                {user?.authProvider === 'GOOGLE' && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/10 text-blue-300 border border-blue-500/25 text-xs font-semibold">
                    <svg className="w-3.5 h-3.5 shrink-0" viewBox="0 0 24 24">
                      <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                      <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                      <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                      <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                    </svg>
                    Google Account
                  </span>
                )}
              </div>
              <p className="text-sm text-slate-400 flex items-center gap-1.5 mt-0.5">
                <Mail className="w-3.5 h-3.5" />
                {user?.email}
              </p>

              {/* Profile Completeness Bar */}
              <div className="mt-3 w-full sm:w-64">
                <div className="flex items-center justify-between text-xs mb-1">
                  <span className="text-slate-400">Profile Completeness</span>
                  <span className="font-semibold text-white">{profileCompleteness}%</span>
                </div>
                <div className="h-2 bg-slate-700 rounded-full overflow-hidden">
                  <m.div
                    layoutId="progressBar"
                    className="h-full bg-gradient-to-r from-blue-500 to-emerald-500 rounded-full transition-all duration-500 ease-out"
                    style={{ width: `${profileCompleteness}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-indigo-500/15 text-indigo-300 border border-indigo-500/30">
              <Shield className="w-3.5 h-3.5" />
              ROLE: {user?.role}
            </span>
          </div>
        </div>

        {/* Animated Tabs with layoutId Sliding Underline */}
        <div className="flex items-center gap-1 sm:gap-2 p-1.5 rounded-xl bg-slate-900/80 border border-slate-700/60 w-fit overflow-x-auto" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleTabChange(tab.id)}
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              id={`tab-${tab.id}`}
              className={`relative px-4 py-2 text-xs font-semibold rounded-lg transition-colors duration-150 flex items-center gap-1.5 ${
                activeTab === tab.id ? 'text-white' : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              {activeTab === tab.id && (
                <>
                  <m.div
                    layoutId="activeTabPill"
                    className="absolute inset-0 bg-slate-800/90 rounded-lg shadow-sm"
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                  />
                  <m.div
                    layoutId="activeTabUnderline"
                    className="absolute bottom-0 inset-x-2 h-0.5 bg-blue-500 rounded-full z-20 shadow-sm shadow-blue-500/50"
                    transition={{ type: 'spring', damping: 25, stiffness: 300 }}
                  />
                </>
              )}
              <span className="relative z-10 flex items-center gap-1.5">
                {tab.icon}
                {tab.label}
              </span>
            </button>
          ))}
        </div>

        {/* Tab Panels */}
        <AnimatePresence mode="wait">
          {/* Overview Tab */}
          {activeTab === 'overview' && (
            <m.div
              key="overview"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              id="panel-overview"
              role="tabpanel"
              aria-labelledby="tab-overview"
            >
              <div className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/50 space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Account & Verification
                    </span>
                    <p className="text-sm font-medium text-emerald-400 flex items-center gap-1.5">
                      <UserCheck className="w-4 h-4" />
                      {user?.isVerifiedStudent
                        ? `Verified (${user?.collegeEmail})`
                        : 'Active • Pending College Verification'}
                    </p>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/50 space-y-1">
                    <span className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                      Authentication Method
                    </span>
                    <p className="text-sm font-medium text-slate-200">
                      {user?.authProvider === 'GOOGLE'
                        ? user?.hasPassword
                          ? 'Google Sign-In + Email Password'
                          : 'Google Sign-In (Password not set)'
                        : 'Email & Password'}
                    </p>
                  </div>
                </div>

                {/* Overview Animated Counters - Real Data */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-1">
                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/50 space-y-1">
                    <span className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Package className="w-3.5 h-3.5 text-blue-400" /> Active Listings
                    </span>
                    <div className="text-2xl font-bold text-white">
                      <AnimatedCounter value={summary?.activeListings || 0} duration={600} />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/50 space-y-1">
                    <span className="text-xs text-slate-400 flex items-center gap-1.5">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> Sold
                    </span>
                    <div className="text-2xl font-bold text-white">
                      <AnimatedCounter value={summary?.soldListings || 0} duration={600} />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/50 space-y-1">
                    <span className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Eye className="w-3.5 h-3.5 text-indigo-400" /> Total Views
                    </span>
                    <div className="text-2xl font-bold text-white">
                      <AnimatedCounter value={summary?.totalViews || 0} duration={600} />
                    </div>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/50 space-y-1">
                    <span className="text-xs text-slate-400 flex items-center gap-1.5">
                      <Heart className="w-3.5 h-3.5 text-rose-400 fill-rose-500" /> Wishlist
                    </span>
                    <div className="text-2xl font-bold text-white">
                      <AnimatedCounter value={summary?.wishlistCount || 0} duration={600} />
                    </div>
                  </div>
                </div>

                {/* Quick Actions */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-700/60">
                  <Link
                    to="/sell"
                    className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/50 hover:border-blue-500/50 transition text-center"
                  >
                    <PlusCircle className="w-6 h-6 text-blue-400 mx-auto mb-2" />
                    <p className="text-sm font-medium text-white">Create Listing</p>
                    <p className="text-xs text-slate-400">Sell something on campus</p>
                  </Link>
                  <Link
                    to="/marketplace"
                    className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/50 hover:border-emerald-500/50 transition text-center"
                  >
                    <Store className="w-6 h-6 text-emerald-400 mx-auto mb-2" />
                    <p className="text-sm font-medium text-white">Browse Marketplace</p>
                    <p className="text-xs text-slate-400">Find great deals</p>
                  </Link>
                  <Link
                    to="/profile"
                    className="p-4 rounded-xl bg-slate-900/60 border border-slate-700/50 hover:border-indigo-500/50 transition text-center"
                  >
                    <Settings className="w-6 h-6 text-indigo-400 mx-auto mb-2" />
                    <p className="text-sm font-medium text-white">Edit Profile</p>
                    <p className="text-xs text-slate-400">Update your information</p>
                  </Link>
                </div>
              </div>
            </m.div>
          )}

          {/* My Listings Tab */}
          {activeTab === 'listings' && (
            <m.div
              key="listings"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              id="panel-listings"
              role="tabpanel"
              aria-labelledby="tab-listings"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Package className="w-5 h-5 text-amber-400" />
                    Your Listings
                  </h2>
                  <Link
                    to="/sell"
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-semibold transition"
                  >
                    <PlusCircle className="w-4 h-4" />
                    New Listing
                  </Link>
                </div>

                {/* Status Filter Tabs */}
                <div className="flex items-center gap-2 overflow-x-auto pb-2">
                  {['', 'ACTIVE', 'DRAFT', 'RESERVED', 'SOLD', 'EXPIRED'].map((status) => (
                    <button
                      key={status || 'ALL'}
                      onClick={() => setListingsStatusFilter(status)}
                      className={`px-3.5 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition ${
                        listingsStatusFilter === status
                          ? 'bg-blue-600 text-white border-blue-500'
                          : 'bg-slate-800/80 text-slate-300 border-slate-700 hover:border-slate-500'
                      }`}
                    >
                      {status ? status.replace('_', ' ') : 'All'}
                    </button>
                  ))}
                </div>

                {listingsError && (
                  <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-sm">
                    {listingsError}
                  </div>
                )}

                {myListings.length === 0 && !listingsLoading ? (
                  <EmptyState
                    icon={<Package className="w-12 h-12 text-slate-500" />}
                    title="No listings yet"
                    description="Create your first listing to start selling on campus."
                    actions={[{ label: 'Create Listing', onClick: () => navigate('/sell'), variant: 'primary', icon: <PlusCircle className="w-4 h-4" /> }]}
                  />
                ) : (
                  <>
                    <div className="space-y-3">
                      {myListings
                        .filter(item => !listingsStatusFilter || item.status === listingsStatusFilter)
                        .map((item) => (
                          <div
                            key={item.id}
                            className="p-4 rounded-2xl bg-slate-800/80 border border-slate-700/80 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4"
                          >
                            <div className="flex items-start gap-4 min-w-0">
                              <Link
                                to={`/products/${item.id}`}
                                className="w-20 h-16 rounded-xl overflow-hidden border border-slate-700 shrink-0 bg-slate-900"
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
                                  {item.category && <span className="text-xs text-slate-400">{item.category.name}</span>}
                                </div>

                                <Link
                                  to={`/products/${item.id}`}
                                  className="block font-bold text-lg text-white hover:text-blue-300 transition truncate"
                                >
                                  {item.title}
                                </Link>

                                <p className="text-sm text-slate-300">
                                  {item.price !== null
                                    ? `₹${Number(item.price).toLocaleString('en-IN')}`
                                    : 'Draft (no price set)'}
                                  <span className="text-xs text-slate-500 ml-2">• {item.viewCount} views</span>
                                </p>
                              </div>
                            </div>

                            {/* Actions */}
                            <div className="flex flex-wrap items-center gap-2 shrink-0">
                              <Link
                                to={`/sell/${item.id}/edit`}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-700 hover:bg-slate-600 text-xs font-medium text-slate-100 transition"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                                Edit
                              </Link>

                              {item.status === 'DRAFT' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await productsApi.publish(item.id);
                                      const updated = myListings.map(l => l.id === item.id ? { ...l, status: 'ACTIVE' } : l);
                                      setMyListings(updated);
                                    } catch (err) {
                                      console.error(err);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition"
                                >
                                  <Send className="w-3.5 h-3.5" />
                                  Publish
                                </button>
                              )}

                              {item.status === 'ACTIVE' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await productsApi.updateStatus(item.id, 'RESERVED');
                                      const updated = myListings.map(l => l.id === item.id ? { ...l, status: 'RESERVED' } : l);
                                      setMyListings(updated);
                                    } catch (err) {
                                      console.error(err);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/15 hover:bg-amber-500/25 text-amber-300 border border-amber-500/30 text-xs font-semibold transition"
                                >
                                  <Bookmark className="w-3.5 h-3.5" />
                                  Reserve
                                </button>
                              )}

                              {(item.status === 'ACTIVE' || item.status === 'RESERVED') && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await productsApi.updateStatus(item.id, 'SOLD');
                                      const updated = myListings.map(l => l.id === item.id ? { ...l, status: 'SOLD' } : l);
                                      setMyListings(updated);
                                    } catch (err) {
                                      console.error(err);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-500/15 hover:bg-indigo-500/25 text-indigo-300 border border-indigo-500/30 text-xs font-semibold transition"
                                >
                                  <CheckCircle2 className="w-3.5 h-3.5" />
                                  Sold
                                </button>
                              )}

                              {item.status === 'EXPIRED' && (
                                <button
                                  type="button"
                                  onClick={async () => {
                                    try {
                                      await productsApi.updateStatus(item.id, 'ACTIVE');
                                      const updated = myListings.map(l => l.id === item.id ? { ...l, status: 'ACTIVE' } : l);
                                      setMyListings(updated);
                                    } catch (err) {
                                      console.error(err);
                                    }
                                  }}
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-xs font-semibold text-white transition"
                                >
                                  <RotateCcw className="w-3.5 h-3.5" />
                                  Relist
                                </button>
                              )}

                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm(`Delete "${item.title}"?`)) {
                                    productsApi.remove(item.id).then(() => {
                                      setMyListings(myListings.filter(l => l.id !== item.id));
                                    });
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-xs font-semibold transition"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                                Delete
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  </>
                )}
              </div>
            </m.div>
          )}

          {/* Wishlist Tab */}
          {activeTab === 'wishlist' && (
            <m.div
              key="wishlist"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              id="panel-wishlist"
              role="tabpanel"
              aria-labelledby="tab-wishlist"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between pb-1">
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Heart className="w-5 h-5 text-rose-500 fill-rose-500" />
                    Your Saved Listings ({wishlistItems.length})
                  </h2>
                  <Link
                    to="/marketplace"
                    className="text-xs text-blue-400 hover:text-blue-300 transition flex items-center gap-1"
                  >
                    <span>Browse Marketplace</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>

                {wishlistItems.length === 0 ? (
                  <EmptyState
                    icon={<Heart className="w-12 h-12 text-slate-500" />}
                    title="Your wishlist is empty"
                    description="Tap the heart icon on any marketplace item to save it here for quick access later."
                    actions={[{ label: 'Explore Marketplace', onClick: () => navigate('/marketplace'), variant: 'primary', icon: <Store className="w-4 h-4" /> }]}
                  />
                ) : (
                  <m.div
                    variants={isWishlistFirstLoad.current ? staggerContainer(0.04) : undefined}
                    initial="initial"
                    animate="animate"
                    className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4"
                  >
                    {wishlistItems.map((item) => (
                      <m.div
                        key={item.id}
                        variants={isWishlistFirstLoad.current ? staggerItem : undefined}
                        className={`bg-slate-900/70 border border-slate-700/60 rounded-xl overflow-hidden hover:border-blue-500/40 transition flex flex-col justify-between group shadow-md ${item.status === 'SOLD' || item.status === 'RESERVED' ? 'opacity-50' : ''}`}
                      >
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
                                <Package className="w-8 h-8" />
                              </div>
                            )}
                            {(item.status === 'SOLD' || item.status === 'RESERVED') && (
                              <div className="absolute inset-0 bg-slate-900/60 flex items-center justify-center">
                                <span className="px-3 py-1 rounded-full bg-rose-500/20 text-rose-300 text-xs font-medium border border-rose-500/30">
                                  {item.status === 'SOLD' ? 'Sold' : 'Reserved'}
                                </span>
                              </div>
                            )}
                            <button
                              type="button"
                              onClick={() => toggleWishlist(item)}
                              aria-label="Remove from wishlist"
                              className="absolute top-2 right-2 w-8 h-8 rounded-full bg-slate-950/80 hover:bg-slate-900 border border-slate-700 flex items-center justify-center transition"
                            >
                              <m.div
                                animate={{ scale: [0.8, 1.25, 1] }}
                                transition={{ duration: 0.25, ease: 'easeOut' }}
                              >
                                <Heart className="w-4 h-4 fill-rose-500 text-rose-500 transition-colors duration-200" />
                              </m.div>
                            </button>
                          </div>

                          <div className="p-3.5 space-y-1.5">
                            <span className="text-[10px] font-medium text-blue-300 bg-blue-500/10 px-2 py-0.5 rounded border border-blue-500/20">
                              {item.category?.name || 'Listing'}
                            </span>
                            <h3 className="text-xs font-bold text-white line-clamp-1 group-hover:text-blue-300 transition">
                              {item.title}
                            </h3>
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
                      </m.div>
                    ))}
                  </m.div>
                )}
              </div>
            </m.div>
          )}

          {/* Notifications Tab */}
          {activeTab === 'notifications' && (
            <m.div
              key="notifications"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              id="panel-notifications"
              role="tabpanel"
              aria-labelledby="tab-notifications"
            >
              <NotificationsPanel
                notifications={notifications}
                unreadCount={unreadCount}
                markAsRead={markAsRead}
                removeNotification={removeNotification}
              />
            </m.div>
          )}

          {/* Coming Soon Tabs */}
          {['sales', 'purchases', 'offers', 'history'].includes(activeTab) && (
            <m.div
              key={activeTab}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -10 }}
              transition={{ duration: 0.2 }}
              id={`panel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`tab-${activeTab}`}
            >
              <EmptyState
                icon={<Activity className="w-12 h-12 text-slate-500" />}
                title={`${tabs.find(t => t.id === activeTab)?.label} - Coming Soon`}
                description="This feature is under development and will be available in a future update."
                actions={[{ label: 'Browse Marketplace', onClick: () => navigate('/marketplace'), variant: 'secondary' }]}
              />
            </m.div>
          )}

          {syncMessage && (
            <div className="p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs">
              {syncMessage}
            </div>
          )}

          {/* Footer Actions */}
          <div className="flex flex-wrap items-center gap-3 pt-4 border-t border-slate-700/60">
            <Link
              to="/profile"
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-500 text-white text-sm font-medium transition flex items-center gap-2"
            >
              <UserCircle className="w-4 h-4" />
              Edit Profile
            </Link>

            {user?.id && (
              <Link
                to={`/users/${user.id}`}
                className="px-4 py-2 rounded-xl bg-slate-700 hover:bg-slate-600 text-slate-100 text-sm font-medium transition flex items-center gap-2"
              >
                <ExternalLink className="w-4 h-4" />
                Public Profile
              </Link>
            )}

            <m.button
              whileTap={tapFeedback.whileTap}
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl bg-rose-500/15 hover:bg-rose-600 text-rose-300 hover:text-white border border-rose-500/30 text-sm font-medium transition flex items-center gap-2"
            >
              <LogOut className="w-4 h-4" />
              Logout
            </m.button>

            <m.button
              whileTap={tapFeedback.whileTap}
              onClick={handleLogoutAll}
              className="px-4 py-2 rounded-xl bg-slate-900/80 hover:bg-rose-950 text-slate-300 hover:text-rose-200 border border-slate-700 text-sm font-medium transition"
            >
              Logout All Devices
            </m.button>
          </div>
        </AnimatePresence>
      </div>
    </div>
  );
};

// Notifications Panel Component
const NotificationsPanel = ({ notifications, unreadCount, markAsRead, removeNotification }) => {
  const [filter, setFilter] = useState('all'); // 'all' | 'unread'

  const filteredNotifications = filter === 'unread'
    ? notifications.filter(n => !n.read)
    : notifications;

  const getNotificationIcon = (type) => {
    switch (type) {
      case 'LISTING_SOLD': return <CheckCircle2 className="w-4 h-4 text-emerald-400" />;
      case 'LISTING_RESERVED': return <Bookmark className="w-4 h-4 text-amber-400" />;
      case 'OFFER_RECEIVED': return <Tag className="w-4 h-4 text-blue-400" />;
      case 'MESSAGE': return <MessageSquare className="w-4 h-4 text-indigo-400" />;
      case 'VERIFICATION': return <Shield className="w-4 h-4 text-blue-400" />;
      case 'SYSTEM': return <AlertCircle className="w-4 h-4 text-slate-400" />;
      default: return <Bell className="w-4 h-4 text-slate-400" />;
    }
  };

  const formatRelativeTime = (dateString) => {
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
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-bold text-white flex items-center gap-2">
          <Bell className="w-5 h-5" />
          Notifications {unreadCount > 0 && <span className="px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 text-xs font-bold">{unreadCount}</span>}
        </h2>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${filter === 'all' ? 'bg-blue-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            All
          </button>
          <button
            onClick={() => setFilter('unread')}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${filter === 'unread' ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-300 hover:bg-slate-700'}`}
          >
            Unread {unreadCount > 0 && <span className="ml-1 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px]">{unreadCount}</span>}
          </button>
        </div>
      </div>

      {filteredNotifications.length === 0 ? (
        <EmptyState
          icon={<Bell className="w-12 h-12 text-slate-500" />}
          title={filter === 'unread' ? 'No unread notifications' : 'No notifications yet'}
          description={filter === 'unread' ? 'All caught up! New notifications will appear here.' : 'When you receive updates about your listings, offers, or messages, they\'ll show up here.'}
        />
      ) : (
        <div className="space-y-2">
          {filteredNotifications.map((notification) => (
            <div
              key={notification.id}
              className={`p-4 rounded-xl border transition ${!notification.read ? 'bg-slate-800/60 border-blue-500/20' : 'bg-slate-900/40 border-slate-700/50'}`}
            >
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-xl bg-slate-900/80 flex items-center justify-center shrink-0">
                  {getNotificationIcon(notification.type)}
                </div>
                <div className="flex-1 min-w-0">
                  <p className={`text-sm ${!notification.read ? 'font-semibold text-white' : 'text-slate-300'}`}>
                    {notification.title}
                  </p>
                  <p className="text-xs text-slate-400 mt-0.5 line-clamp-2">{notification.body}</p>
                  <div className="flex items-center gap-3 mt-2">
                    <span className="text-[11px] text-slate-500">{formatRelativeTime(notification.createdAt)}</span>
                    {!notification.read && (
                      <button
                        onClick={() => markAsRead(notification.id)}
                        className="text-xs text-blue-400 hover:text-blue-300 font-medium"
                      >
                        Mark as read
                      </button>
                    )}
                    <button
                      onClick={() => removeNotification(notification.id)}
                      className="text-xs text-slate-500 hover:text-rose-400 font-medium"
                    >
                      Dismiss
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default DashboardPage;