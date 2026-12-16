// client/src/pages/MarketplacePage.jsx
import React, { useState, useEffect, useCallback } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import {
  PackageOpen,
  PlusCircle,
  Tag,
  SlidersHorizontal,
  X,
  ArrowUpDown,
  Heart,
  Users,
  Eye,
  BookOpen,
  Laptop,
  Home,
  Bike,
  Shirt,
  Gamepad2,
  MoreHorizontal,
} from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import { categoriesApi, productsApi } from '../services/api';
import { useAuthStore, useWishlistStore } from '../store';
import { ConditionBadge, ListingStatusBadge } from '../components/ListingBadges';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { SmartImage } from '../components/SmartImage';
import { SearchBarAutocomplete } from '../components/SearchBarAutocomplete';
import { Price } from '../components/ui/Price';
import { EmptyState } from '../components/ui/EmptyState';
import { ToastProvider, useToast } from '../components/ui/Toast';
import { Pagination } from '../components/ui/Pagination';
import {  staggerItem,  MOTION_SPRINGS } from '../lib/motion';

const CONDITIONS = [
  { value: 'NEW', label: 'New' },
  { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'GOOD', label: 'Good' },
  { value: 'FAIR', label: 'Fair' },
  { value: 'USED', label: 'Used' },
];

const CATEGORY_ICONS = {
  'Textbooks': BookOpen,
  'Electronics': Laptop,
  'Furniture': Home,
  'Cycles & Bikes': Bike,
  'Clothing': Shirt,
  'Gaming': Gamepad2,
  'default': PackageOpen,
};

export const MarketplacePage = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { toast } = useToast();

  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 12,
    total: 0,
    totalPages: 1,
    hasNext: false,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [mobileSortOpen, setMobileSortOpen] = useState(false);
  const { has: isInWishlist, toggle: toggleWishlistInStore } = useWishlistStore();
  const [stats, setStats] = useState({ totalListings: 0, totalUsers: 0, totalViews: 0 });
  const [statsLoaded, setStatsLoaded] = useState(false);

  const handleToggleWishlist = async (product, e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!useAuthStore.getState().user) {
      toast({
        title: 'Log in to save items',
        description: 'Create an account or sign in to add items to your wishlist.',
        variant: 'info',
        action: { label: 'Log in', onClick: () => navigate('/login') },
      });
      return;
    }
    const wasAdded = await toggleWishlistInStore(product);
    toast({
      title: wasAdded ? 'Saved to wishlist' : 'Removed from wishlist',
      variant: wasAdded ? 'success' : 'info',
    });
  };

  // Extract state from URL search params (shareable & back-button friendly)
  const q = searchParams.get('q') || '';
  const category = searchParams.get('category') || '';
  const categoryId = searchParams.get('categoryId') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const conditionParam = searchParams.get('condition') || '';
  const selectedConditions = conditionParam
    ? conditionParam.split(',').filter(Boolean)
    : [];
  const availability = searchParams.get('availability') || 'all';
  const isNegotiable = searchParams.get('isNegotiable') === 'true';
  const verifiedSeller = searchParams.get('verifiedSeller') === 'true';
  const sort = searchParams.get('sort') || (q ? 'relevance' : 'newest');
  const page = Math.max(1, Number(searchParams.get('page')) || 1);

  const [minPriceDraft, setMinPriceDraft] = useState(minPrice);
  const [maxPriceDraft, setMaxPriceDraft] = useState(maxPrice);

  useEffect(() => {
    setMinPriceDraft(minPrice);
    setMaxPriceDraft(maxPrice);
  }, [minPrice, maxPrice]);

  useEffect(() => {
    categoriesApi
      .list()
      .then((res) => {
        const cats = res?.data?.categories || [];
        setCategories(cats);
      })
      .catch(() => {});
  }, []);

  // Fetch marketplace stats for hero
  useEffect(() => {
    productsApi.list({ limit: 1 })
      .then((res) => {
        const pagination = res?.data?.pagination || {};
        setStats({
          totalListings: pagination.total || 0,
          totalUsers: 0,
          totalViews: 0,
        });
        setStatsLoaded(true);
      })
      .catch(() => setStatsLoaded(true));
  }, []);

  const updateParams = useCallback(
    (updates, resetPage = true) => {
      const next = new URLSearchParams(searchParams);
      Object.entries(updates).forEach(([key, value]) => {
        if (value === undefined || value === null || value === '' || value === false) {
          next.delete(key);
        } else {
          next.set(key, String(value));
        }
      });
      if (resetPage) {
        next.delete('page');
      }
      setSearchParams(next);
    },
    [searchParams, setSearchParams]
  );

  const fetchProducts = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = { page, limit: 12 };
      if (q.trim()) params.q = q.trim();
      if (category) params.category = category;
      else if (categoryId) params.categoryId = categoryId;
      if (minPrice !== '') params.minPrice = minPrice;
      if (maxPrice !== '') params.maxPrice = maxPrice;
      if (conditionParam) params.condition = conditionParam;
      if (availability && availability !== 'all') params.availability = availability;
      if (isNegotiable) params.isNegotiable = true;
      if (verifiedSeller) params.verifiedSeller = true;
      if (sort) {
        if (sort === 'relevance' && !q.trim()) {
          params.sort = 'newest';
        } else {
          params.sort = sort;
        }
      }

      const res = await productsApi.list(params);
      setProducts(res?.data?.products || []);
      setPagination(
        res?.data?.pagination || {
          page: 1,
          limit: 12,
          total: 0,
          totalPages: 1,
          hasNext: false,
        }
      );
    } catch (err) {
      setError(err.message || 'Failed to load marketplace listings.');
    } finally {
      setLoading(false);
    }
  }, [
    q,
    category,
    categoryId,
    minPrice,
    maxPrice,
    conditionParam,
    availability,
    isNegotiable,
    verifiedSeller,
    sort,
    page,
  ]);

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  const toggleCondition = (cond) => {
    const next = selectedConditions.includes(cond)
      ? selectedConditions.filter((c) => c !== cond)
      : [...selectedConditions, cond];
    updateParams({ condition: next.join(',') });
  };

  const applyPriceRange = (e) => {
    e.preventDefault();
    if (
      minPriceDraft !== '' &&
      maxPriceDraft !== '' &&
      Number(minPriceDraft) > Number(maxPriceDraft)
    ) {
      setError('Minimum price cannot exceed maximum price.');
      return;
    }
    setError('');
    updateParams({
      minPrice: minPriceDraft,
      maxPrice: maxPriceDraft,
    });
  };

  const clearAllFilters = () => {
    setError('');
    setSearchParams(new URLSearchParams());
  };

  const handleSearchSubmit = (term) => {
    const clean = (term || '').trim();
    const updates = { q: clean };
    if (clean && !searchParams.get('sort')) {
      updates.sort = 'relevance';
    } else if (!clean && sort === 'relevance') {
      updates.sort = '';
    }
    updateParams(updates);
  };

  // Build active filter chips
  const activeChips = [];
  if (q) activeChips.push({ key: 'q', label: `Search: "${q}"`, clear: () => handleSearchSubmit('') });
  if (category) {
    const matched = categories.find((c) => c.slug === category);
    activeChips.push({
      key: 'category',
      label: `Category: ${matched?.name || category}`,
      clear: () => updateParams({ category: '', categoryId: '' }),
    });
  } else if (categoryId) {
    const matched = categories.find((c) => c.id === categoryId);
    activeChips.push({
      key: 'categoryId',
      label: `Category: ${matched?.name || 'Selected'}`,
      clear: () => updateParams({ category: '', categoryId: '' }),
    });
  }
  if (minPrice !== '' || maxPrice !== '') {
    activeChips.push({
      key: 'price',
      label: `Price: ₹${minPrice || '0'} – ${maxPrice ? `₹${maxPrice}` : 'Any'}`,
      clear: () => updateParams({ minPrice: '', maxPrice: '' }),
    });
  }
  selectedConditions.forEach((cond) => {
    const label = CONDITIONS.find((c) => c.value === cond)?.label || cond;
    activeChips.push({
      key: `cond-${cond}`,
      label: `Condition: ${label}`,
      clear: () => toggleCondition(cond),
    });
  });
  if (availability !== 'all') {
    activeChips.push({
      key: 'availability',
      label: availability === 'available' ? 'Available Only' : 'Reserved Only',
      clear: () => updateParams({ availability: '' }),
    });
  }
  if (isNegotiable) {
    activeChips.push({
      key: 'isNegotiable',
      label: 'Negotiable',
      clear: () => updateParams({ isNegotiable: '' }),
    });
  }
  if (verifiedSeller) {
    activeChips.push({
      key: 'verifiedSeller',
      label: 'Verified Sellers Only',
      clear: () => updateParams({ verifiedSeller: '' }),
    });
  }

  const filterPanelContent = (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold uppercase tracking-wider text-cx-text flex items-center gap-2">
          <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
          Filters
        </h2>
        {activeChips.length > 0 && (
          <button
            type="button"
            onClick={clearAllFilters}
            className="text-xs font-semibold text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300"
          >
            Clear all
          </button>
        )}
      </div>

      {/* Category Filter */}
      <div className="space-y-2">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">Category</h3>
        <div className="space-y-1 max-h-56 overflow-y-auto pr-1">
          <button
            type="button"
            onClick={() => updateParams({ category: '', categoryId: '' })}
            className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              !category && !categoryId
                ? 'bg-blue-600 text-white'
                : 'text-cx-text-muted hover:bg-cx-border/60 dark:hover:bg-cx-border/60'
            }`}
          >
            All Categories
          </button>
          {categories.map((cat) => {
            const active = category === cat.slug || categoryId === cat.id;
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => updateParams({ category: cat.slug, categoryId: '' })}
                className={`w-full text-left px-3 py-1.5 rounded-lg text-xs font-medium transition ${
                  active ? 'bg-blue-600 text-white' : 'text-cx-text-muted hover:bg-cx-border/60 dark:hover:bg-cx-border/60'
                }`}
              >
                {cat.name}
              </button>
            );
          })}
        </div>
      </div>

      {/* Price Range */}
      <form onSubmit={applyPriceRange} className="space-y-2.5 pt-3 border-t border-cx-border/60">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">
          Price Range (₹)
        </h3>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={minPriceDraft}
            onChange={(e) => setMinPriceDraft(e.target.value)}
            aria-label="Minimum price"
            className="w-full px-2.5 py-1.5 rounded-lg bg-cx-surface/80 border border-cx-border text-xs text-cx-text placeholder-cx-text-subtle focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={maxPriceDraft}
            onChange={(e) => setMaxPriceDraft(e.target.value)}
            aria-label="Maximum price"
            className="w-full px-2.5 py-1.5 rounded-lg bg-cx-surface/80 border border-cx-border text-xs text-cx-text placeholder-cx-text-subtle focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <button
          type="submit"
          className="w-full py-1.5 rounded-lg bg-cx-border hover:bg-cx-border text-xs font-semibold text-cx-text transition"
        >
          Apply Price
        </button>
      </form>

      {/* Condition Checkboxes */}
      <div className="space-y-2 pt-3 border-t border-cx-border/60">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">Condition</h3>
        <div className="space-y-1.5">
          {CONDITIONS.map((cond) => (
            <label
              key={cond.value}
              className="flex items-center gap-2 text-xs text-cx-text-muted cursor-pointer hover:text-cx-text"
            >
              <input
                type="checkbox"
                checked={selectedConditions.includes(cond.value)}
                onChange={() => toggleCondition(cond.value)}
                className="w-4 h-4 rounded bg-cx-surface border-cx-border text-blue-600 focus:ring-blue-500"
              />
              <span>{cond.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Availability */}
      <div className="space-y-2 pt-3 border-t border-cx-border/60">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">
          Availability
        </h3>
        <div className="space-y-1.5">
          {[
            { value: 'all', label: 'All (Active & Reserved)' },
            { value: 'available', label: 'Available Only' },
            { value: 'reserved', label: 'Reserved Only' },
          ].map((opt) => (
            <label
              key={opt.value}
              className="flex items-center gap-2 text-xs text-cx-text-muted cursor-pointer hover:text-cx-text"
            >
              <input
                type="radio"
                name="availability"
                checked={availability === opt.value}
                onChange={() => updateParams({ availability: opt.value === 'all' ? '' : opt.value })}
                className="w-3.5 h-3.5 bg-cx-surface border-cx-border text-blue-600 focus:ring-blue-500"
              />
              <span>{opt.label}</span>
            </label>
          ))}
        </div>
      </div>

      {/* Toggles */}
      <div className="space-y-2.5 pt-3 border-t border-cx-border/60">
        <label className="flex items-center justify-between text-xs text-cx-text cursor-pointer">
          <span>Negotiable price</span>
          <input
            type="checkbox"
            checked={isNegotiable}
            onChange={(e) => updateParams({ isNegotiable: e.target.checked ? 'true' : '' })}
            className="w-4 h-4 rounded bg-cx-surface border-cx-border text-blue-600 focus:ring-blue-500"
          />
        </label>

        <label className="flex items-center justify-between text-xs text-cx-text cursor-pointer">
          <span>Verified sellers only</span>
          <input
            type="checkbox"
            checked={verifiedSeller}
            onChange={(e) => updateParams({ verifiedSeller: e.target.checked ? 'true' : '' })}
            className="w-4 h-4 rounded bg-cx-surface border-cx-border text-blue-600 focus:ring-blue-500"
          />
        </label>
      </div>
    </div>
  );

  // Category tiles for hero
  const topCategories = categories.slice(0, 6);
  const getCategoryIcon = (name) => {
    const Icon = CATEGORY_ICONS[name] || CATEGORY_ICONS.default;
    return <Icon className="w-5 h-5" />;
  };

  return (
    <ToastProvider>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
        {/* Hero Banner */}
        <section className="relative rounded-2xl bg-gradient-to-br from-cx-surface-raised/80 via-cx-surface to-cx-bg border border-cx-border/60 overflow-hidden shadow-xl">
          <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-blue-500/10 via-transparent to-transparent" />
          <div className="relative p-6 sm:p-8 lg:p-10">
            <div className="max-w-3xl">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-cx-text tracking-tight">
                Buy and sell on campus
              </h1>
              <p className="mt-2 text-sm sm:text-base text-cx-text-muted">
                Discover verified student listings across textbooks, electronics, furniture, and more.
              </p>
            </div>

            {/* Big Search Bar */}
            <div className="mt-6 sm:mt-8">
              <SearchBarAutocomplete
                initialValue={q}
                onSubmitSearch={handleSearchSubmit}
                onSelectCategory={(slug) => updateParams({ category: slug, categoryId: '' })}
                className="max-w-2xl"
              />
            </div>

            {/* Quick Stats - only if real data */}
            {statsLoaded && stats.totalListings > 0 && (
              <div className="mt-6 flex flex-wrap items-center gap-6 text-sm">
                <div className="flex items-center gap-2 text-cx-text-muted">
                  <PackageOpen className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                  <span className="font-semibold text-cx-text">{stats.totalListings.toLocaleString()}</span>
                  <span className="text-cx-text-muted">active listings</span>
                </div>
                <div className="flex items-center gap-2 text-cx-text-muted">
                  <Users className="w-4 h-4 text-emerald-600 dark:text-emerald-400" />
                  <span className="font-semibold text-cx-text">Verified students</span>
                </div>
                <div className="flex items-center gap-2 text-cx-text-muted">
                  <Eye className="w-4 h-4 text-amber-600 dark:text-amber-400" />
                  <span className="font-semibold text-cx-text">Campus marketplace</span>
                </div>
              </div>
            )}

            {/* Category Tile Row */}
            {categories.length > 0 && (
              <div className="mt-6 overflow-x-auto pb-2">
                <div className="flex items-center gap-3 min-w-max">
                  {topCategories.map((cat) => (
                    <Link
                      key={cat.id}
                      to={`/marketplace?category=${cat.slug}`}
                      className="flex flex-col items-center gap-1.5 px-4 py-3 rounded-xl bg-cx-surface-raised/60 hover:bg-cx-border/60 border border-cx-border/50 transition shrink-0 group"
                      style={{ minWidth: '80px' }}
                    >
                      <div className="w-10 h-10 rounded-xl bg-cx-surface/80 flex items-center justify-center text-blue-600 dark:text-blue-400 group-hover:text-blue-300 transition border border-cx-border">
                        {getCategoryIcon(cat.name)}
                      </div>
                      <span className="text-xs font-medium text-cx-text truncate text-center" style={{ maxWidth: '80px' }}>
                        {cat.name}
                      </span>
                    </Link>
                  ))}
                  <Link
                    to="/marketplace"
                    className="flex flex-col items-center gap-1.5 px-4 py-3 rounded-xl bg-cx-surface-raised/60 hover:bg-cx-border/60 border border-cx-border/50 transition shrink-0"
                    style={{ minWidth: '80px' }}
                  >
                    <div className="w-10 h-10 rounded-xl bg-cx-surface/80 flex items-center justify-center text-cx-text-muted border border-cx-border">
                      <MoreHorizontal className="w-5 h-5" />
                    </div>
                    <span className="text-xs font-medium text-cx-text-muted text-center">All</span>
                  </Link>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Search & Controls Bar (compact version for results area) */}
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-3">
          <div className="flex-1">
            <SearchBarAutocomplete
              initialValue={q}
              onSubmitSearch={handleSearchSubmit}
              onSelectCategory={(slug) => updateParams({ category: slug, categoryId: '' })}
            />
          </div>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileFiltersOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-cx-surface-raised hover:bg-cx-border border border-cx-border text-xs sm:text-sm font-semibold text-cx-text transition"
            >
              <SlidersHorizontal className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Filters
              {activeChips.length > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-blue-600 text-white text-[10px]">
                  {activeChips.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setMobileSortOpen(true)}
              className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-cx-surface-raised hover:bg-cx-border border border-cx-border text-xs sm:text-sm font-semibold text-cx-text transition"
            >
              <ArrowUpDown className="w-4 h-4 text-blue-600 dark:text-blue-400" />
              Sort
            </button>

            <div className="hidden lg:flex items-center gap-2 bg-cx-surface-raised/80 border border-cx-border rounded-xl px-3 py-2">
              <ArrowUpDown className="w-4 h-4 text-cx-text-muted shrink-0" />
              <select
                aria-label="Sort listings"
                value={sort}
                onChange={(e) => updateParams({ sort: e.target.value })}
                className="bg-transparent text-xs sm:text-sm font-medium text-cx-text focus:outline-none cursor-pointer"
              >
                {q.trim() && (
                  <option value="relevance" className="bg-cx-surface">
                    Best Match
                  </option>
                )}
                <option value="newest" className="bg-cx-surface">
                  Newest
                </option>
                <option value="price_asc" className="bg-cx-surface">
                  Price: Low to High
                </option>
                <option value="price_desc" className="bg-cx-surface">
                  Price: High to Low
                </option>
                <option value="popularity" className="bg-cx-surface">
                  Most Popular
                </option>
              </select>
            </div>
          </div>
        </div>

        {/* Main Layout: Desktop Filter Sidebar + Results */}
        <div className="flex flex-col lg:flex-row gap-6 items-start">
          <aside className="hidden lg:block w-64 shrink-0 bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-cx-border/80 p-5 shadow-xl sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto">
            {filterPanelContent}
          </aside>

          {/* Mobile Slide-Over Filter Drawer */}
          <AnimatePresence>
            {mobileFiltersOpen && (
              <div className="fixed inset-0 z-50 lg:hidden flex">
                <m.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="fixed inset-0 bg-cx-bg/80 backdrop-blur-sm"
                  onClick={() => setMobileFiltersOpen(false)}
                />
                <m.div
                  initial={{ x: '100%' }}
                  animate={{ x: 0 }}
                  exit={{ x: '100%' }}
                  transition={MOTION_SPRINGS.modal}
                  className="relative ml-auto w-80 max-w-full bg-cx-surface border-l border-cx-border h-full overflow-y-auto p-6 shadow-2xl space-y-6"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-cx-border">
                    <span className="font-bold text-cx-text">Filter Listings</span>
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(false)}
                      aria-label="Close filters"
                      className="p-1.5 rounded-lg bg-cx-surface-raised text-cx-text-muted hover:text-cx-text"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  {filterPanelContent}
                  <div className="pt-4 border-t border-cx-border">
                    <button
                      type="button"
                      onClick={() => setMobileFiltersOpen(false)}
                      className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition"
                    >
                      Apply Filters ({activeChips.length})
                    </button>
                  </div>
                </m.div>
              </div>
            )}
          </AnimatePresence>

          {/* Mobile Sort Sheet */}
          <AnimatePresence>
            {mobileSortOpen && (
              <div className="fixed inset-0 z-50 lg:hidden flex">
                <m.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  className="fixed inset-0 bg-cx-bg/80 backdrop-blur-sm"
                  onClick={() => setMobileSortOpen(false)}
                />
                <m.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={MOTION_SPRINGS.modal}
                  className="relative ml-auto w-full max-w-sm bg-cx-surface border-t border-cx-border rounded-t-2xl p-6 shadow-2xl"
                >
                  <div className="flex items-center justify-between pb-3 border-b border-cx-border">
                    <span className="font-bold text-cx-text">Sort Listings</span>
                    <button
                      type="button"
                      onClick={() => setMobileSortOpen(false)}
                      aria-label="Close sort"
                      className="p-1.5 rounded-lg bg-cx-surface-raised text-cx-text-muted hover:text-cx-text"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <div className="space-y-2">
                    {q.trim() && (
                      <button
                        type="button"
                        onClick={() => { updateParams({ sort: 'relevance' }); setMobileSortOpen(false); }}
                        className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${sort === 'relevance' ? 'bg-blue-600 text-white' : 'text-cx-text-muted hover:bg-cx-border/60'}`}
                      >
                        Best Match
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => { updateParams({ sort: 'newest' }); setMobileSortOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${sort === 'newest' ? 'bg-blue-600 text-white' : 'text-cx-text-muted hover:bg-cx-border/60'}`}
                    >
                      Newest
                    </button>
                    <button
                      type="button"
                      onClick={() => { updateParams({ sort: 'price_asc' }); setMobileSortOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${sort === 'price_asc' ? 'bg-blue-600 text-white' : 'text-cx-text-muted hover:bg-cx-border/60'}`}
                    >
                      Price: Low to High
                    </button>
                    <button
                      type="button"
                      onClick={() => { updateParams({ sort: 'price_desc' }); setMobileSortOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${sort === 'price_desc' ? 'bg-blue-600 text-white' : 'text-cx-text-muted hover:bg-cx-border/60'}`}
                    >
                      Price: High to Low
                    </button>
                    <button
                      type="button"
                      onClick={() => { updateParams({ sort: 'popularity' }); setMobileSortOpen(false); }}
                      className={`w-full text-left px-3 py-2 rounded-lg text-sm font-medium transition ${sort === 'popularity' ? 'bg-blue-600 text-white' : 'text-cx-text-muted hover:bg-cx-border/60'}`}
                    >
                      Most Popular
                    </button>
                  </div>
                </m.div>
              </div>
            )}
          </AnimatePresence>

          {/* Right Results Column */}
          <div className="flex-1 min-w-0 w-full space-y-5">
            {/* Result Count + Active Chips */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-xs sm:text-sm text-cx-text-muted font-medium">
                {loading ? (
                  'Searching marketplace...'
                ) : (
                  <>
                    <span className="font-bold text-cx-text">{pagination.total}</span>{' '}
                    {pagination.total === 1 ? 'listing' : 'listings'} found
                    {q ? (
                      <span className="text-cx-text-muted"> for &ldquo;{q}&rdquo;</span>
                    ) : null}
                  </>
                )}
              </p>

              {activeChips.length > 0 && (
                <div className="flex flex-wrap items-center gap-2">
                  {activeChips.map((chip) => (
                    <button
                      key={chip.key}
                      type="button"
                      onClick={chip.clear}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-blue-500/15 hover:bg-blue-500/25 border border-blue-500/30 text-xs font-medium text-blue-800 dark:text-blue-200 transition"
                    >
                      <span>{chip.label}</span>
                      <X className="w-3 h-3" />
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={clearAllFilters}
                    className="text-xs font-semibold text-cx-text-muted hover:text-cx-text underline px-1"
                  >
                    Clear all
                  </button>
                </div>
              )}
            </div>

            {error && (
              <div
                role="alert"
                className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-sm"
              >
                {error}
              </div>
            )}

            {/* Grid / Skeletons / Empty State */}
            {loading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => (
                  <MarketplaceCardSkeleton key={n} />
                ))}
              </div>
            ) : products.length === 0 ? (
              <EmptyState
                icon={<PackageOpen className="w-12 h-12 text-cx-text-subtle" />}
                title="No matching listings found"
                description="Try loosening your price range, clearing condition filters, or searching with fewer keywords."
                actions={[
                  ...(activeChips.length > 0 ? [{
                    label: 'Clear All Filters',
                    onClick: clearAllFilters,
                    variant: 'primary',
                  }] : []),
                  {
                    label: 'Create Listing',
                    onClick: () => navigate('/sell'),
                    variant: 'secondary',
                    icon: <PlusCircle className="w-4 h-4" />,
                  },
                ]}
              />
            ) : (
              <>
                <div
                  className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                  role="list"
                  aria-label="Marketplace listings"
                >
                  {products.map((product, idx) => (
                    <MarketplaceCard
                      key={product.id}
                      product={product}
                      index={idx}
                      isInWishlist={isInWishlist(product.id)}
                      onToggleWishlist={handleToggleWishlist}
                    />
                  ))}
                </div>

                {/* Pagination */}
                {pagination.totalPages > 1 && (
                  <Pagination
                    currentPage={pagination.page}
                    totalPages={pagination.totalPages}
                    totalItems={pagination.total}
                    onPageChange={(newPage) => updateParams({ page: newPage }, false)}
                    showPageSize={false}
                  />
                )}
              </>
            )}
          </div>
        </div>
      </div>
    </ToastProvider>
  );
};

// Marketplace Card Component
const MarketplaceCard = ({ product, index, isInWishlist, onToggleWishlist }) => {
  const isLoggedIn = useAuthStore((state) => !!state.user);
  const saved = isInWishlist;

  return (
    <m.div
      variants={index < 12 ? staggerItem : undefined}
      whileHover={{ y: -4 }}
      transition={{ duration: 0.15 }}
      className="h-full flex flex-col"
      role="listitem"
    >
      <Link
        to={`/products/${product.id}`}
        className="group bg-cx-surface-raised/80 hover:bg-cx-surface-raised rounded-2xl border border-cx-border/80 hover:border-blue-500/50 hover:shadow-xl hover:shadow-blue-500/10 overflow-hidden transition flex flex-col justify-between shadow-lg h-full"
      >
        <div>
          <div className="aspect-[4/3] w-full bg-gradient-to-br from-cx-surface-raised/50 via-cx-surface-raised to-cx-surface relative border-b border-cx-border/60 overflow-hidden">
            <SmartImage
              src={product.primaryImage?.thumbUrl}
              blurDataUrl={product.primaryImage?.blurDataUrl}
              alt={product.title}
              loading="lazy"
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              onUrlExpired={() => window.location.reload()}
            />

            {/* Wishlist Heart - top-right of image */}
            <button
              type="button"
              aria-label={saved ? 'Remove from wishlist' : 'Save to wishlist'}
              onClick={(e) => onToggleWishlist(product, e)}
              className="absolute top-2 right-2 z-10 w-8 h-8 rounded-full bg-cx-bg/70 hover:bg-cx-surface border border-cx-border/60 flex items-center justify-center transition"
              disabled={!isLoggedIn && !saved}
            >
              <m.div
                animate={saved ? { scale: [0.8, 1.25, 1] } : { scale: 1 }}
                transition={{ duration: 0.25, ease: 'easeOut' }}
              >
                <Heart
                  className={`w-4 h-4 transition-colors duration-200 ${
                    saved
                      ? 'fill-rose-500 text-rose-500'
                      : isLoggedIn
                        ? 'text-cx-text-muted hover:text-cx-text'
                        : 'text-cx-text-muted'
                  }`}
                />
              </m.div>
            </button>

            {/* Condition Chip on image bottom-left */}
            <div className="absolute bottom-2 left-2 z-10">
              <ConditionBadge condition={product.condition} />
            </div>

            {/* Reserved Ribbon */}
            {product.status === 'RESERVED' && (
              <div className="absolute top-2 right-2 z-10" style={{ zIndex: 9 }}>
                <ListingStatusBadge status="RESERVED" />
              </div>
            )}
          </div>

          <div className="p-3 sm:p-4 space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 dark:text-blue-300 bg-blue-500/10 border border-blue-500/20 px-2 py-0.5 rounded-md">
                <Tag className="w-3 h-3" />
                {product.category?.name || 'General'}
              </span>
            </div>

            <h3 className="font-bold text-cx-text text-sm sm:text-base line-clamp-2 group-hover:text-blue-300 transition">
              {product.title}
            </h3>

            <div className="flex items-baseline gap-2">
              <Price amount={product.price} className="text-lg sm:text-xl font-extrabold" />
              {product.isNegotiable && (
                <span className="text-[11px] font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                  Negotiable
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 text-xs text-cx-text-muted">
              <span>{product.seller?.name || 'Student'}</span>
              {product.seller?.isVerifiedStudent && <VerifiedBadge compact />}
              <span className="text-cx-text-subtle dark:text-cx-text-subtle">•</span>
              <span>{formatRelativeTime(product.createdAt)}</span>
            </div>
          </div>
        </div>
      </Link>
    </m.div>
  );
};

// Skeleton for Marketplace Card
const MarketplaceCardSkeleton = () => (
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

export default MarketplacePage;