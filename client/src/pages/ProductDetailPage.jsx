// client/src/pages/ProductDetailPage.jsx
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  ShoppingBag,
  Tag,
  Eye,
  Calendar,
  MessageSquare,
  Star,
  AlertCircle,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  X,
  Maximize2,
  Heart,
  Flag,
  Share2,
  Edit3,
  Bookmark,
  RotateCcw,
  CheckCircle2,
  MoreHorizontal,
  User,
  MapPin,
  Shield,
  BookOpen,
} from 'lucide-react';
import { m, AnimatePresence } from 'framer-motion';
import { productsApi,  resolveAssetUrl } from '../services/api';
import { useAuthStore, useWishlistStore, useChatStore } from '../store';
import { ConditionBadge, ListingStatusBadge } from '../components/ListingBadges';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { SmartImage } from '../components/SmartImage';
import { Price } from '../components/ui/Price';
import { Button } from '../components/ui/Button';
import { Tooltip } from '../components/ui/Tooltip';
import { ReportButton } from '../components/ReportButton';
import { Dropdown, DropdownItem } from '../components/ui/Dropdown';
import { MOTION_SPRINGS, tapFeedback, staggerItem } from '../lib/motion';
import { toast } from 'react-hot-toast';

export const ProductDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const { has: isInWishlist, toggle: toggleWishlistInStore } = useWishlistStore();

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const [similarProducts, setSimilarProducts] = useState([]);
  const [similarLoading, setSimilarLoading] = useState(false);
  const isSaved = product ? isInWishlist(product.id) : false;
  const isOwner = user && product?.seller?.id === user.id;

  const loadProduct = useCallback(async (showSpinner = true) => {
    if (showSpinner) setLoading(true);
    setError('');
    try {
      const res = await productsApi.getById(id);
      const loadedProduct = res?.data?.product || null;
      setProduct(loadedProduct);
      setActiveIndex(0);
      if (loadedProduct?.categoryId) {
        fetchSimilarProducts(loadedProduct.categoryId, loadedProduct.id);
      }
    } catch (err) {
      setError(err.message || 'Listing could not be loaded.');
    } finally {
      if (showSpinner) setLoading(false);
    }
  }, [id]);

  const fetchSimilarProducts = async (categoryId, excludeId) => {
    setSimilarLoading(true);
    try {
      const res = await productsApi.list({ categoryId, limit: 4, page: 1 });
      const products = (res?.data?.products || []).filter(p => p.id !== excludeId);
      setSimilarProducts(products.slice(0, 4));
    } catch {
      setSimilarProducts([]);
    } finally {
      setSimilarLoading(false);
    }
  };

  useEffect(() => {
    loadProduct(true);
  }, [loadProduct]);

  // Only a positive hint: shown when this listing is at or under the category median.
  const [priceStats, setPriceStats] = useState(null);
  useEffect(() => {
    setPriceStats(null);
    if (!product?.categoryId || product.price === null || product.price === undefined) return;
    productsApi
      .priceStats(product.categoryId, product.id)
      .then((res) => setPriceStats(res?.data?.stats || null))
      .catch(() => {});
  }, [product?.id, product?.categoryId, product?.price]);
  const isFairPrice = priceStats && Number(product.price) <= priceStats.median;

  const images = Array.isArray(product?.images) ? product.images : [];
  const safeIndex = activeIndex < images.length ? activeIndex : 0;
  const activeImage = images[safeIndex] || null;

  useEffect(() => {
    if (!lightboxOpen || images.length === 0) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setLightboxOpen(false);
      if (e.key === 'ArrowRight') setActiveIndex((prev) => (prev + 1) % images.length);
      if (e.key === 'ArrowLeft') setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxOpen, images.length]);

  // Handle swipe on mobile gallery
  const touchStartRef = useRef(null);
  const handleTouchStart = (e) => {
    touchStartRef.current = e.touches[0].clientX;
  };
  const handleTouchEnd = (e) => {
    if (touchStartRef.current === null) return;
    const touchEnd = e.changedTouches[0].clientX;
    const diff = touchStartRef.current - touchEnd;
    if (Math.abs(diff) > 50) {
      if (diff > 0) {
        setActiveIndex((prev) => (prev + 1) % images.length);
      } else {
        setActiveIndex((prev) => (prev - 1 + images.length) % images.length);
      }
    }
    touchStartRef.current = null;
  };

  const [chatBusy, setChatBusy] = useState(false);
  const handleChat = async () => {
    if (!user) {
      navigate('/login');
      return;
    }
    if (!user.isVerifiedStudent) {
      toast('Verify your college email to chat with sellers');
      navigate('/verify');
      return;
    }
    if (chatBusy) return;
    setChatBusy(true);
    try {
      const conversation = await useChatStore.getState().startConversation(product.id);
      if (conversation) navigate(`/dashboard?tab=messages&c=${conversation.id}`);
    } catch (err) {
      toast.error(err?.message || 'Could not start the chat.');
    } finally {
      setChatBusy(false);
    }
  };

  const handleToggleWishlist = async () => {
    if (!product) return;
    if (!user) {
      toast('Log in to save items', {
        icon: '🔐',
        duration: 3000,
        action: {
          label: 'Log in',
          onClick: () => navigate('/login'),
        },
      });
      return;
    }
    const wasAdded = await toggleWishlistInStore(product);
    toast(wasAdded ? 'Saved to wishlist' : 'Removed from wishlist', {
      icon: wasAdded ? '❤️' : '💔',
    });
  };

  const handleOwnerAction = async (action) => {
    if (!product) return;
    try {
      switch (action) {
        case 'edit':
          navigate(`/sell/${product.id}/edit`);
          break;
        case 'reserve':
          await productsApi.updateStatus(product.id, 'RESERVED');
          toast('Marked as reserved');
          loadProduct(false);
          break;
        case 'sold':
          await productsApi.updateStatus(product.id, 'SOLD');
          toast('Marked as sold');
          loadProduct(false);
          break;
        case 'relist':
          await productsApi.updateStatus(product.id, 'ACTIVE');
          toast('Relisted as active');
          loadProduct(false);
          break;
        case 'delete':
          if (window.confirm('Are you sure you want to delete this listing?')) {
            await productsApi.remove(product.id);
            toast('Listing deleted');
            navigate('/my-listings');
          }
          break;
      }
    } catch (err) {
      toast.error(err.message || 'Action failed');
    }
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-cx-text-muted gap-3">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-cx-text-muted">Loading listing details...</p>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="max-w-lg mx-auto my-16 p-8 rounded-2xl bg-cx-surface-raised/80 border border-rose-500/30 text-center space-y-4">
        <AlertCircle className="w-10 h-10 text-rose-600 dark:text-rose-400 mx-auto" />
        <h2 className="text-xl font-bold text-cx-text">Listing Unavailable</h2>
        <p className="text-sm text-cx-text-muted">{error || 'Listing not found.'}</p>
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

  const sellerAvatarUrl = resolveAssetUrl(product.seller?.profilePictureUrl);
  const hasRatings = (product.seller?.ratingCount || 0) > 0;
  const avgRating = Number(product.seller?.ratingAverage || 0);

  // Breadcrumb items
  const breadcrumbs = [
    { label: 'Marketplace', href: '/marketplace' },
    ...(product.category ? [{ label: product.category.name, href: `/marketplace?category=${product.category.slug}` }] : []),
    { label: product.title, href: null },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6">
      {/* Breadcrumbs */}
      <nav className="flex items-center gap-1.5 text-sm" aria-label="Breadcrumb">
        <ol className="flex items-center gap-1.5 flex-wrap">
          {breadcrumbs.map((crumb, idx) => (
            <li key={crumb.label} className="flex items-center gap-1.5">
              {idx > 0 && <ChevronRight className="w-4 h-4 text-cx-text-subtle flex-shrink-0" />}
              {crumb.href ? (
                <Link
                  to={crumb.href}
                  className="text-cx-text-muted hover:text-cx-text transition font-medium truncate max-w-[150px]"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="text-cx-text font-medium truncate max-w-[200px]" aria-current="page">
                  {crumb.label}
                </span>
              )}
            </li>
          ))}
        </ol>
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left: Product Gallery */}
        <div className="lg:col-span-2 space-y-4">
          {/* Main Image Gallery */}
          <div className="bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-cx-border/80 overflow-hidden shadow-xl">
            <div className="bg-cx-surface/80 border-b border-cx-border/60">
              <div
                className="relative aspect-[4/3] w-full bg-gradient-to-br from-cx-surface-raised/40 via-cx-surface-raised to-cx-surface overflow-hidden"
                onTouchStart={handleTouchStart}
                onTouchEnd={handleTouchEnd}
              >
                {activeImage ? (
                  <m.div
                    key={activeImage.id}
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    transition={{ duration: 0.2 }}
                    className="w-full h-full"
                  >
                    <button
                      type="button"
                      onClick={() => setLightboxOpen(true)}
                      className="w-full h-full block group focus:outline-none"
                      aria-label="Open full-size image lightbox"
                    >
                      <SmartImage
                        src={activeImage.mediumUrl || activeImage.largeUrl}
                        blurDataUrl={activeImage.blurDataUrl}
                        alt={`${product.title} photo ${safeIndex + 1}`}
                        loading="eager"
                        className="w-full h-full object-contain bg-cx-bg"
                        onUrlExpired={() => loadProduct(false)}
                      />
                      <span className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-cx-bg/80 text-xs text-cx-text border border-cx-border opacity-85 group-hover:opacity-100 transition">
                        <Maximize2 className="w-3.5 h-3.5" />
                        Zoom
                      </span>
                    </button>

                    {images.length > 1 && (
                      <>
                        <button
                          type="button"
                          aria-label="Previous photo"
                          onClick={() => setActiveIndex((prev) => (prev - 1 + images.length) % images.length)}
                          className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-cx-bg/80 hover:bg-cx-surface text-cx-text border border-cx-border flex items-center justify-center transition lg:opacity-0 lg:group-hover:opacity-100"
                        >
                          <ChevronLeft className="w-5 h-5" />
                        </button>
                        <button
                          type="button"
                          aria-label="Next photo"
                          onClick={() => setActiveIndex((prev) => (prev + 1) % images.length)}
                          className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-cx-bg/80 hover:bg-cx-surface text-cx-text border border-cx-border flex items-center justify-center transition lg:opacity-0 lg:group-hover:opacity-100"
                        >
                          <ChevronRight className="w-5 h-5" />
                        </button>
                      </>
                    )}
                  </m.div>
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center text-cx-text-subtle">
                    <ShoppingBag className="w-16 h-16" />
                    <span className="text-sm mt-3">No photos available</span>
                  </div>
                )}
              </div>

              {/* Thumbnail Strip */}
              {images.length > 1 && (
                <div className="flex items-center gap-2 p-3 overflow-x-auto bg-cx-surface/90 border-t border-cx-border -ml-3 -mr-3 px-3">
                  {images.map((img, idx) => (
                    <button
                      key={img.id}
                      type="button"
                      onClick={() => setActiveIndex(idx)}
                      aria-label={`View photo ${idx + 1}`}
                      aria-current={idx === safeIndex ? 'true' : 'false'}
                      className={`w-16 h-16 shrink-0 rounded-lg overflow-hidden border-2 transition ${
                        idx === safeIndex
                          ? 'border-blue-500 ring-2 ring-blue-500/30'
                          : 'border-cx-border opacity-70 hover:opacity-100'
                      }`}
                    >
                      <SmartImage
                        src={img.thumbUrl}
                        blurDataUrl={img.blurDataUrl}
                        alt={`${product.title} thumbnail ${idx + 1}`}
                        loading="lazy"
                        className="w-full h-full object-cover"
                      />
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Product Meta Badges */}
            <div className="p-4 sm:p-6 space-y-4">
              <div className="flex flex-wrap items-center gap-2">
                <ListingStatusBadge status={product.status} />
                <ConditionBadge condition={product.condition} />
                {product.isNegotiable && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-500/15 text-amber-700 dark:text-amber-300 border border-amber-500/30 text-xs font-medium">
                    <Tag className="w-3.5 h-3.5" />
                    Negotiable
                  </span>
                )}
                {product.category && (
                  <Link
                    to={`/marketplace?category=${product.category.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 dark:text-blue-300 bg-blue-500/10 border border-blue-500/20 px-2.5 py-0.5 rounded-full hover:text-blue-800 dark:hover:text-blue-200 transition"
                  >
                    <Tag className="w-3.5 h-3.5" />
                    {product.category.name}
                  </Link>
                )}
              </div>

              <div className="flex items-start justify-between gap-4">
                <div className="flex-1 min-w-0">
                  <h1 className="text-2xl sm:text-3xl font-extrabold text-cx-text">{product.title}</h1>
                  <div className="mt-3 flex items-baseline gap-3 flex-wrap">
                    <Price amount={product.price} className="text-3xl font-black" />
                    {isFairPrice && (
                      <span
                        title={`Median of ${priceStats.count} similar listings`}
                        className="text-xs font-medium text-emerald-700 dark:text-emerald-300 bg-emerald-500/10 border border-emerald-500/20 px-2.5 py-1 rounded-lg"
                      >
                        Fair price
                      </span>
                    )}
                    {product.isNegotiable && (
                      <span className="text-xs font-medium text-cx-text-muted bg-cx-surface/70 px-2.5 py-1 rounded-lg border border-cx-border">
                        Price Negotiable
                      </span>
                    )}
                  </div>
                </div>

                {/* Wishlist Button with Heart Pop */}
                <m.button
                  whileTap={tapFeedback.whileTap}
                  type="button"
                  onClick={handleToggleWishlist}
                  className={`flex items-center gap-2 px-4 py-2 rounded-xl border text-xs font-semibold transition shrink-0 ${
                    isSaved
                      ? 'bg-rose-500/15 border-rose-500/30 text-rose-700 dark:text-rose-300'
                      : 'bg-cx-surface-raised border-cx-border text-cx-text-muted hover:text-cx-text'
                  }`}
                >
                  <m.div
                    animate={isSaved ? { scale: [0.8, 1.25, 1] } : { scale: 1 }}
                    transition={{ duration: 0.25, ease: 'easeOut' }}
                  >
                    <Heart
                      className={`w-4 h-4 transition-colors duration-200 ${
                        isSaved ? 'fill-rose-500 text-rose-500' : 'text-cx-text-muted'
                      }`}
                    />
                  </m.div>
                  <span>{isSaved ? 'Saved' : 'Save'}</span>
                </m.button>
              </div>

              <div className="space-y-2 pt-2 border-t border-cx-border/60">
                <h2 className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">
                  Description
                </h2>
                <p className="text-sm text-cx-text leading-relaxed whitespace-pre-line">
                  {product.description || 'No description provided.'}
                </p>
              </div>

              {Array.isArray(product.tags) && product.tags.length > 0 && (
                <div className="flex flex-wrap gap-2 pt-2">
                  {product.tags.map((tag) => (
                    <span
                      key={tag}
                      className="px-2.5 py-1 rounded-lg bg-cx-surface/70 border border-cx-border text-xs text-cx-text-muted"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-cx-border/60 text-xs text-cx-text-muted">
                <span className="flex items-center gap-1.5">
                  <Eye className="w-3.5 h-3.5" />
                  {product.viewCount} views
                </span>
                {product.publishedAt && (
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Listed {new Date(product.publishedAt).toLocaleDateString()}
                  </span>
                )}
                {product.updatedAt && product.updatedAt !== product.createdAt && (
                  <span className="flex items-center gap-1.5">
                    <RotateCcw className="w-3.5 h-3.5" />
                    Updated {new Date(product.updatedAt).toLocaleDateString()}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Safety Tips & Report */}
          <div className="bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-cx-border/80 p-4 sm:p-6 space-y-4">
            <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/30">
              <h3 className="text-sm font-bold text-amber-700 dark:text-amber-300 flex items-center gap-2">
                <AlertCircle className="w-4 h-4" />
                Safety Tips
              </h3>
              <ul className="mt-2 space-y-1.5 text-sm text-cx-text-muted">
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Meet in well-lit, public campus areas (library, student union, cafeteria)</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Inspect the item thoroughly before handing over payment</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Never make advance payments or deposits to reserve items</span>
                </li>
                <li className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span>Use CampusX chat to keep communication on platform</span>
                </li>
              </ul>
            </div>

            <div className="flex items-center justify-between pt-4 border-t border-cx-border/60">
              <Link
                to={`/report/${product.id}`}
                className="text-sm text-cx-text-muted hover:text-rose-600 dark:hover:text-rose-400 transition flex items-center gap-1.5"
              >
                <Flag className="w-4 h-4" />
                Report this listing
              </Link>
              <div className="flex items-center gap-2">
                <Tooltip content="Share this listing">
                  <button
                    type="button"
                    className="p-2 rounded-lg bg-cx-surface-raised hover:bg-cx-border text-cx-text-muted hover:text-cx-text transition"
                    aria-label="Share"
                  >
                    <Share2 className="w-4 h-4" />
                  </button>
                </Tooltip>
              </div>
            </div>
          </div>

          {/* Similar Items / More from Seller */}
          {(similarProducts.length > 0 || (product.seller && !isOwner)) && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-cx-text flex items-center gap-2">
                {similarProducts.length > 0 ? (
                  <>
                    <Tag className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    Similar items
                  </>
                ) : (
                  <>
                    <User className="w-5 h-5 text-blue-600 dark:text-blue-400" />
                    More from this seller
                  </>
                )}
              </h2>
              {similarLoading ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[1, 2, 3, 4].map((n) => <MarketplaceCardSkeleton key={n} />)}
                </div>
              ) : similarProducts.length > 0 ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {similarProducts.map((p, idx) => (
                    <MarketplaceCard
                      key={p.id}
                      product={p}
                      index={idx}
                      isInWishlist={isInWishlist(p.id)}
                      onToggleWishlist={handleToggleWishlist}
                    />
                  ))}
                </div>
              ) : null}
            </section>
          )}
        </div>

        {/* Right: Sticky Buy Box & Seller Card */}
        <div className="space-y-4">
          {/* Buy Box - Sticky on Desktop */}
          <div className="hidden lg:block sticky top-24 space-y-4">
            <div className="bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-cx-border/80 p-4 sm:p-6 shadow-xl space-y-4">
              {isOwner ? (
                // Owner Actions
                <div className="space-y-2">
                  <Dropdown trigger={<Button variant="outline" className="w-full">Owner Actions <MoreHorizontal className="w-4 h-4 ml-1" /></Button>}>
                    <DropdownItem onClick={() => handleOwnerAction('edit')}>
                      <Edit3 className="w-4 h-4" /> Edit Listing
                    </DropdownItem>
                    {product.status === 'ACTIVE' && (
                      <DropdownItem onClick={() => handleOwnerAction('reserve')}>
                        <Bookmark className="w-4 h-4" /> Mark Reserved
                      </DropdownItem>
                    )}
                    {(product.status === 'ACTIVE' || product.status === 'RESERVED') && (
                      <DropdownItem onClick={() => handleOwnerAction('sold')}>
                        <CheckCircle2 className="w-4 h-4" /> Mark Sold
                      </DropdownItem>
                    )}
                    {product.status === 'EXPIRED' && (
                      <DropdownItem onClick={() => handleOwnerAction('relist')}>
                        <RotateCcw className="w-4 h-4" /> Relist
                      </DropdownItem>
                    )}
                    <DropdownItem onClick={() => handleOwnerAction('delete')} className="text-rose-600 dark:text-rose-400">
                      <AlertCircle className="w-4 h-4" /> Delete
                    </DropdownItem>
                  </Dropdown>
                </div>
              ) : (
                // Visitor Actions
                <div className="space-y-2">
                  <Button variant="secondary" className="w-full" onClick={handleChat} disabled={chatBusy}>
                    <MessageSquare className="w-4 h-4" />
                    Chat with Seller
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={handleChat}
                    disabled={chatBusy || product.status !== 'ACTIVE' || product.isNegotiable === false}
                    title={product.isNegotiable === false ? 'The seller is not taking offers on this item' : undefined}
                  >
                    <Tag className="w-4 h-4" />
                    Make an Offer
                  </Button>
                  {user && (
                    <div className="text-center pt-1">
                      <ReportButton targetType="LISTING" targetId={product.id} label="Report this listing" />
                    </div>
                  )}
                </div>
              )}

              <div className="pt-2 border-t border-cx-border/60 space-y-2 text-xs text-cx-text-muted">
                <div className="flex items-center gap-2 text-cx-text-muted">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>Campus pickup preferred</span>
                </div>
                <div className="flex items-center gap-2 text-cx-text-muted">
                  <Shield className="w-3.5 h-3.5" />
                  <span>Verified student sellers only</span>
                </div>
              </div>
            </div>
          </div>

          {/* Seller Card */}
          <div className="bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-cx-border/80 p-4 sm:p-6 shadow-xl space-y-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">
              Seller Information
            </h2>

            <Link
              to={`/users/${product.seller?.id}`}
              className="flex items-center gap-3.5 p-3 rounded-xl bg-cx-surface/60 hover:bg-cx-surface border border-cx-border/60 transition group"
            >
              {sellerAvatarUrl ? (
                <div className="w-12 h-12 rounded-xl overflow-hidden border border-cx-border shrink-0">
                  <SmartImage
                    src={sellerAvatarUrl}
                    alt={product.seller?.name}
                    className="w-12 h-12 object-cover"
                    onUrlExpired={() => loadProduct(false)}
                  />
                </div>
              ) : (
                <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center text-white font-bold text-lg shrink-0">
                  {product.seller?.name?.charAt(0)?.toUpperCase() || 'U'}
                </div>
              )}

              <div className="min-w-0 flex-1">
                <p className="font-bold text-cx-text text-sm truncate group-hover:text-blue-300 transition flex items-center gap-1.5">
                  {product.seller?.name}
                  <ExternalLink className="w-3.5 h-3.5 text-cx-text-muted shrink-0" />
                </p>
                <div className="flex items-center gap-1.5 text-xs text-cx-text-muted mt-1">
                  {hasRatings ? (
                    <>
                      <Star className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400 fill-amber-400" />
                      <span>{avgRating.toFixed(1)}</span>
                      <span className="text-cx-text-subtle">({product.seller?.ratingCount} reviews)</span>
                    </>
                  ) : (
                    <span>No ratings yet</span>
                  )}
                </div>
                <div className="flex flex-wrap gap-3 mt-1.5 text-[11px] text-cx-text-subtle">
                  {product.seller?.course && (
                    <span className="flex items-center gap-1">
                      <BookOpen className="w-3 h-3" />
                      {product.seller.course}
                    </span>
                  )}
                  {product.seller?.branch && (
                    <span className="flex items-center gap-1">
                      <MapPin className="w-3 h-3" />
                      {product.seller.branch}
                    </span>
                  )}
                  {product.seller?.year && (
                    <span className="flex items-center gap-1">
                      <Calendar className="w-3 h-3" />
                      Year {product.seller.year}
                    </span>
                  )}
                </div>
              </div>
            </Link>

            {product.seller?.isVerifiedStudent && <VerifiedBadge />}
          </div>
        </div>
      </div>

      {/* Mobile Sticky Action Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-cx-surface/95 backdrop-blur border-t border-cx-border p-4 safe-area-bottom">
        <div className="max-w-7xl mx-auto flex items-center justify-between gap-3">
          <div className="flex-1">
            <Price amount={product.price} className="text-xl font-black text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <Button variant="secondary" className="w-10 h-10 p-0" aria-label="Chat with seller" onClick={handleChat} disabled={isOwner || chatBusy}>
              <MessageSquare className="w-5 h-5" />
            </Button>
            <Button
              variant="primary"
              className="w-10 h-10 p-0"
              aria-label="Make offer"
              onClick={handleChat}
              disabled={isOwner || chatBusy || product.status !== 'ACTIVE' || product.isNegotiable === false}
            >
              <Tag className="w-5 h-5" />
            </Button>
          </div>
        </div>
      </div>

      {/* Full-Screen Lightbox Modal */}
      <AnimatePresence>
        {lightboxOpen && activeImage && (
          <m.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            role="dialog"
            aria-modal="true"
            aria-label="Full-size photo lightbox"
            className="fixed inset-0 z-50 bg-cx-bg/95 backdrop-blur-sm flex flex-col items-center justify-center p-4"
            onClick={() => setLightboxOpen(false)}
          >
            <m.div
              initial={{ scale: 0.92, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.92, opacity: 0 }}
              transition={MOTION_SPRINGS.modal}
              className="relative max-w-5xl w-full max-h-[85vh] flex items-center justify-center"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={activeImage.largeUrl || activeImage.mediumUrl}
                alt={`${product.title} full size ${safeIndex + 1}`}
                className="max-w-full max-h-[85vh] object-contain rounded-xl shadow-2xl"
              />

              <button
                type="button"
                aria-label="Close lightbox"
                onClick={() => setLightboxOpen(false)}
                className="absolute top-3 right-3 w-10 h-10 rounded-full bg-cx-surface/90 hover:bg-cx-surface-raised text-cx-text border border-cx-border flex items-center justify-center transition"
              >
                <X className="w-5 h-5" />
              </button>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    aria-label="Previous lightbox photo"
                    onClick={() =>
                      setActiveIndex((prev) => (prev - 1 + images.length) % images.length)
                    }
                    className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-cx-surface/90 hover:bg-cx-surface-raised text-cx-text border border-cx-border flex items-center justify-center transition"
                  >
                    <ChevronLeft className="w-6 h-6" />
                  </button>
                  <button
                    type="button"
                    aria-label="Next lightbox photo"
                    onClick={() =>
                      setActiveIndex((prev) => (prev + 1) % images.length)
                    }
                    className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-cx-surface/90 hover:bg-cx-surface-raised text-cx-text border border-cx-border flex items-center justify-center transition"
                  >
                    <ChevronRight className="w-6 h-6" />
                  </button>
                </>
              )}
            </m.div>

            <p className="mt-3 text-xs font-mono text-cx-text-muted">
              {safeIndex + 1} / {images.length} — Use arrow keys or Esc to close
            </p>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
};

// Marketplace Card Component (reused from MarketplacePage)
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

            <div className="absolute bottom-2 left-2 z-10">
              <ConditionBadge condition={product.condition} />
            </div>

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

export default ProductDetailPage;