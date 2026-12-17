// client/src/pages/SellPage.jsx
import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ShieldAlert,
  ArrowRight,
  Save,
  Send,
  AlertCircle,
  PlusCircle,
  Image,
  Tag,
  DollarSign,
  CheckCircle2,
  ChevronRight,
  Loader2,
  Eye,
} from 'lucide-react';
import { aiApi, categoriesApi, productsApi } from '../services/api';
import { useAuthStore } from '../store';
import { ProductImageUploader } from '../components/ProductImageUploader';
import { Price } from '../components/ui/Price';
import { ConditionBadge } from '../components/ListingBadges';
import { VerifiedBadge } from '../components/VerifiedBadge';
import { SmartImage } from '../components/SmartImage';
import { toast } from 'react-hot-toast';
import { m, AnimatePresence } from 'framer-motion';

const CONDITIONS = [
  { value: 'NEW', label: 'New' },
  { value: 'LIKE_NEW', label: 'Like New' },
  { value: 'GOOD', label: 'Good' },
  { value: 'FAIR', label: 'Fair' },
  { value: 'USED', label: 'Used' },
];

const STEPS = [
  { id: 'photos', label: 'Photos', icon: Image },
  { id: 'details', label: 'Details', icon: Tag },
  { id: 'price', label: 'Price', icon: DollarSign },
  { id: 'review', label: 'Review', icon: CheckCircle2 },
];

export const SellPage = () => {
  const { id } = useParams();
  const isEditMode = Boolean(id);
  const navigate = useNavigate();
  const { user } = useAuthStore();

  const [categories, setCategories] = useState([]);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [price, setPrice] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [condition, setCondition] = useState('GOOD');
  const [isNegotiable, setIsNegotiable] = useState(true);
  const [tagsInput, setTagsInput] = useState('');
  const [existingStatus, setExistingStatus] = useState('DRAFT');
  const [existingImages, setExistingImages] = useState([]);
  const [queuedFiles, setQueuedFiles] = useState([]);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [imageBusy, setImageBusy] = useState(false);

  const [loadingInitial, setLoadingInitial] = useState(isEditMode);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [currentStep, setCurrentStep] = useState(0);
  const [touchedFields, setTouchedFields] = useState({});
  // null = not asked yet, {categoryId: null} = asked and nothing came back
  const [suggestion, setSuggestion] = useState(null);
  const [suggesting, setSuggesting] = useState(false);
  const [priceStats, setPriceStats] = useState(null);

  useEffect(() => {
    categoriesApi
      .list()
      .then((res) => setCategories(res?.data?.categories || []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!isEditMode) return;
    setLoadingInitial(true);
    productsApi
      .getById(id)
      .then((res) => {
        const p = res?.data?.product;
        if (!p) return;
        setTitle(p.title || '');
        setDescription(p.description || '');
        setPrice(p.price !== null && p.price !== undefined ? String(p.price) : '');
        setCategoryId(p.categoryId || '');
        setCondition(p.condition || 'GOOD');
        setIsNegotiable(Boolean(p.isNegotiable));
        setTagsInput(Array.isArray(p.tags) ? p.tags.join(', ') : '');
        setExistingStatus(p.status);
        setExistingImages(Array.isArray(p.images) ? p.images : []);
      })
      .catch((err) => setError(err.message || 'Could not load listing.'))
      .finally(() => setLoadingInitial(false));
  }, [id, isEditMode]);

  useEffect(() => {
    setPriceStats(null);
    if (!categoryId) return;
    productsApi
      .priceStats(categoryId, id)
      .then((res) => setPriceStats(res?.data?.stats || null))
      .catch(() => {});
  }, [categoryId, id]);

  const handleSuggestCategory = async () => {
    setSuggesting(true);
    try {
      const res = await aiApi.categorize(title, description);
      setSuggestion(res?.data?.suggestion || { categoryId: null });
    } catch {
      setSuggestion({ categoryId: null }); // AI is optional: a failure just means no suggestion
    } finally {
      setSuggesting(false);
    }
  };

  // Verification gate - check if user is verified
  if (!user?.isVerifiedStudent) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16">
        <div className="bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-amber-500/30 p-8 text-center space-y-4 shadow-xl">
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20 flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold text-cx-text">Student Verification Required</h1>
          <p className="text-sm text-cx-text-muted">
            Only verified university students can create or publish listings on CampusX. Verify your
            college email in under a minute to start selling.
          </p>
          <Link
            to="/verify"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-semibold text-sm transition"
          >
            Verify College Email
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </div>
    );
  }

  const parseTags = () =>
    tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean)
      .slice(0, 10);

  const buildPayload = (saveAsDraft) => ({
    saveAsDraft,
    title: title.trim(),
    description: description.trim() || null,
    price: price === '' ? null : Number(price),
    categoryId: categoryId || null,
    condition: condition || null,
    isNegotiable,
    tags: parseTags(),
  });

  const validateStep = (stepIndex) => {
    switch (stepIndex) {
      case 0: // Photos
        if (!isEditMode && queuedFiles.length === 0) return 'Add at least one photo to continue.';
        if (isEditMode && existingImages.length === 0 && queuedFiles.length === 0) return 'Add at least one photo to continue.';
        break;
      case 1: // Details
        if (!title.trim()) return 'Title is required.';
        if (title.trim().length > 120) return 'Title must be at most 120 characters.';
        if (description.trim().length > 2000) return 'Description must be at most 2000 characters.';
        break;
      case 2: // Price
        if (price !== '' && (Number.isNaN(Number(price)) || Number(price) < 0)) return 'Price must be 0 or greater.';
        break;
    }
    return null;
  };

  const validateForm = (saveAsDraft) => {
    if (!title.trim() || title.trim().length > 120) {
      return 'Title is required and must be at most 120 characters.';
    }
    if (description.trim().length > 2000) {
      return 'Description must be at most 2000 characters.';
    }
    if (price !== '' && (Number.isNaN(Number(price)) || Number(price) < 0)) {
      return 'Price must be 0 or greater.';
    }
    if (!saveAsDraft) {
      if (!description.trim()) return 'Description is required to publish.';
      if (price === '') return 'Price is required to publish.';
      if (!categoryId) return 'Category is required to publish.';
      if (!condition) return 'Condition is required to publish.';
      const imageCount = isEditMode ? existingImages.length : queuedFiles.length;
      if (imageCount === 0) return 'At least 1 product photo is required to publish.';
    }
    return '';
  };

  const uploadBatches = async (productId, files) => {
    for (let i = 0; i < files.length; i += 6) {
      const batch = files.slice(i, i + 6);
      const formData = new FormData();
      batch.forEach((f) => formData.append('images', f));
      const res = await productsApi.uploadImages(productId, formData, (evt) => {
        if (evt.total) {
          setUploadProgress(Math.round((evt.loaded * 100) / evt.total));
        }
      });
      if (res?.data?.images) {
        setExistingImages(res.data.images);
      }
    }
    setUploadProgress(null);
  };

  const handleUploadExisting = async (files) => {
    setError('');
    setImageBusy(true);
    try {
      await uploadBatches(id, files);
    } catch (err) {
      setError(err.message || 'Failed to upload product images.');
    } finally {
      setUploadProgress(null);
      setImageBusy(false);
    }
  };

  const handleDeleteExisting = async (imageId) => {
    setError('');
    setImageBusy(true);
    try {
      const res = await productsApi.deleteImage(id, imageId);
      setExistingImages(res?.data?.images || []);
    } catch (err) {
      setError(err.message || 'Failed to remove image.');
    } finally {
      setImageBusy(false);
    }
  };

  const handleReorderExisting = async (imageIds) => {
    setError('');
    setImageBusy(true);
    try {
      const res = await productsApi.reorderImages(id, imageIds);
      setExistingImages(res?.data?.images || []);
    } catch (err) {
      setError(err.message || 'Failed to reorder images.');
    } finally {
      setImageBusy(false);
    }
  };

  const handleNextStep = () => {
    const stepError = validateStep(currentStep);
    if (stepError) {
      setError(stepError);
      return;
    }
    setError('');
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const handlePrevStep = () => {
    setError('');
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const handleAction = async (saveAsDraft) => {
    setError('');
    const errMsg = validateForm(saveAsDraft);
    if (errMsg) {
      setError(errMsg);
      return;
    }

    setSubmitting(true);
    try {
      if (!isEditMode) {
        const res = await productsApi.create(buildPayload(true));
        const created = res?.data?.product;
        if (queuedFiles.length > 0) {
          await uploadBatches(created.id, queuedFiles);
        }
        if (!saveAsDraft) {
          await productsApi.publish(created.id);
        }
        toast(saveAsDraft ? 'Draft saved!' : 'Listing published!');
        navigate(saveAsDraft ? '/my-listings' : `/products/${created.id}`);
      } else {
        const updateData = buildPayload(saveAsDraft);
        delete updateData.saveAsDraft;
        await productsApi.update(id, updateData);
        if (!saveAsDraft && existingStatus === 'DRAFT') {
          await productsApi.publish(id);
        }
        toast(saveAsDraft ? 'Draft updated!' : 'Listing updated!');
        navigate('/my-listings');
      }
    } catch (err) {
      setError(err.message || 'Could not save listing.');
      toast.error(err.message || 'Could not save listing.');
    } finally {
      setUploadProgress(null);
      setSubmitting(false);
    }
  };

  const markFieldTouched = (field) => {
    setTouchedFields(prev => ({ ...prev, [field]: true }));
  };

  const getFieldError = (field) => {
    if (!touchedFields[field]) return null;
    switch (field) {
      case 'title':
        if (!title.trim()) return 'Title is required.';
        if (title.trim().length > 120) return 'Title must be at most 120 characters.';
        break;
      case 'description':
        if (description.trim().length > 2000) return 'Description must be at most 2000 characters.';
        break;
      case 'price':
        if (price !== '' && (Number.isNaN(Number(price)) || Number(price) < 0)) return 'Price must be 0 or greater.';
        break;
      case 'category':
        if (!categoryId && currentStep >= 2) return 'Category is required.';
        break;
      case 'condition':
        if (!condition && currentStep >= 2) return 'Condition is required.';
        break;
    }
    return null;
  };

  if (loadingInitial) {
    return (
      <div className="min-h-[60vh] flex flex-col items-center justify-center text-cx-text-muted gap-3">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
        <p className="text-sm text-cx-text-muted">Loading listing...</p>
      </div>
    );
  }

  // Live preview data
  const previewData = {
    title: title || 'Your listing title',
    price: price ? Number(price) : null,
    condition,
    isNegotiable,
    category: categories.find(c => c.id === categoryId),
    images: isEditMode ? existingImages : queuedFiles.map((f, i) => ({
      id: `preview-${i}`,
      thumbUrl: URL.createObjectURL(f),
    })),
    primaryImage: (isEditMode ? existingImages : queuedFiles)[0] ? {
      thumbUrl: isEditMode ? existingImages[0]?.thumbUrl : URL.createObjectURL(queuedFiles[0]),
    } : null,
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
      <div className="bg-cx-surface-raised/80 backdrop-blur rounded-2xl border border-cx-border/80 overflow-hidden shadow-xl">
        {/* Stepper Header */}
        <div className="bg-cx-surface/50 border-b border-cx-border/60 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 dark:text-blue-400 border border-blue-500/20 flex items-center justify-center">
                <PlusCircle className="w-5 h-5" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-cx-text">{isEditMode ? 'Edit Listing' : 'Create a Listing'}</h1>
                <p className="text-xs text-cx-text-muted">Step {currentStep + 1} of {STEPS.length}</p>
              </div>
            </div>
            {isEditMode && (
              <Link
                to={`/products/${id}`}
                className="text-xs text-blue-600 dark:text-blue-400 hover:text-blue-700 dark:hover:text-blue-300 flex items-center gap-1"
              >
                <Eye className="w-3.5 h-3.5" />
                View Listing
              </Link>
            )}
          </div>

          {/* Step Indicator */}
          <div className="mt-4 flex items-center">
            {STEPS.map((step, idx) => (
              <React.Fragment key={step.id}>
                <button
                  type="button"
                  onClick={() => {
                    if (idx <= currentStep || validateStep(idx - 1) === null) {
                      setCurrentStep(idx);
                    }
                  }}
                  disabled={idx > currentStep && validateStep(idx - 1) !== null}
                  className="flex flex-col items-center gap-1.5 flex-1 relative"
                >
                  <div className="relative z-10 flex items-center justify-center">
                    <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${
                      idx < currentStep
                        ? 'bg-emerald-500 border-emerald-500 text-white'
                        : idx === currentStep
                        ? 'bg-blue-500 border-blue-500 text-white'
                        : 'bg-cx-surface-raised border-cx-border text-cx-text-subtle'
                    }`}>
                      {idx < currentStep ? (
                        <CheckCircle2 className="w-4 h-4" />
                      ) : (
                        <step.icon className="w-4 h-4" />
                      )}
                    </div>
                  </div>
                  <span className={`text-[10px] font-medium text-center transition ${
                    idx <= currentStep ? 'text-cx-text' : 'text-cx-text-subtle'
                  }`}>
                    {step.label}
                  </span>
                  {idx < STEPS.length - 1 && (
                    <div className="absolute top-4 left-1/2 right-1/2 h-0.5 bg-cx-border z-0" />
                  )}
                </button>
              </React.Fragment>
            ))}
          </div>
        </div>

        <div className="p-6 lg:p-8">
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2.5 p-3.5 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-700 dark:text-rose-300 text-sm mb-6"
            >
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Form - 2/3 width */}
            <div className="lg:col-span-2 space-y-6">
              <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
                {/* Step 1: Photos */}
                {currentStep === 0 && (
                  <AnimatePresence mode="wait">
                    <m.div
                      key="photos"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="space-y-4">
                        <div>
                          <h2 className="text-lg font-semibold text-cx-text mb-2">Product Photos</h2>
                          <p className="text-xs text-cx-text-muted">Upload up to 8 photos. Drag to reorder. First photo becomes the cover.</p>
                        </div>
                        <ProductImageUploader
                          existingImages={isEditMode ? existingImages : []}
                          queuedFiles={isEditMode ? [] : queuedFiles}
                          onQueueFiles={(files) => setQueuedFiles((prev) => [...prev, ...files].slice(0, 8))}
                          onRemoveQueued={(idx) => setQueuedFiles((prev) => prev.filter((_, i) => i !== idx))}
                          onReorderQueued={(next) => setQueuedFiles(next)}
                          onUploadFiles={isEditMode ? handleUploadExisting : undefined}
                          onDeleteExisting={isEditMode ? handleDeleteExisting : undefined}
                          onReorderExisting={isEditMode ? handleReorderExisting : undefined}
                          uploadProgress={uploadProgress}
                          busy={submitting || imageBusy}
                        />
                      </div>
                    </m.div>
                  </AnimatePresence>
                )}

                {/* Step 2: Details */}
                {currentStep === 1 && (
                  <AnimatePresence mode="wait">
                    <m.div
                      key="details"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="space-y-6">
                        <div>
                          <label
                            htmlFor="sell-title"
                            className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5"
                          >
                            Title <span className="text-rose-600 dark:text-rose-400">*</span>
                          </label>
                          <input
                            id="sell-title"
                            type="text"
                            maxLength={120}
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            onBlur={() => markFieldTouched('title')}
                            placeholder="e.g., Engineering Mathematics Textbook (6th Ed.)"
                            className={`w-full px-4 py-2.5 rounded-xl bg-cx-surface/70 border border-cx-border text-cx-text placeholder-cx-text-subtle text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                              getFieldError('title') ? 'border-rose-500' : ''
                            }`}
                          />
                          {getFieldError('title') && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{getFieldError('title')}</p>
                          )}
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                          <div>
                            <label
                              htmlFor="sell-category"
                              className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5"
                            >
                              Category <span className="text-rose-600 dark:text-rose-400">*</span>
                            </label>
                            <select
                              id="sell-category"
                              value={categoryId}
                              onChange={(e) => setCategoryId(e.target.value)}
                              onBlur={() => markFieldTouched('category')}
                              className={`w-full px-3.5 py-2.5 rounded-xl bg-cx-surface/70 border border-cx-border text-cx-text text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                getFieldError('category') ? 'border-rose-500' : ''
                              }`}
                            >
                              <option value="">Select category</option>
                              {categories.map((cat) => (
                                <option key={cat.id} value={cat.id}>
                                  {cat.name}
                                </option>
                              ))}
                            </select>
                            {getFieldError('category') && (
                              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{getFieldError('category')}</p>
                            )}
                            {title.trim() && (
                              <div className="mt-1.5 text-xs">
                                <button
                                  type="button"
                                  onClick={handleSuggestCategory}
                                  disabled={suggesting}
                                  className="font-medium text-blue-700 dark:text-blue-300 hover:underline disabled:opacity-60"
                                >
                                  {suggesting ? 'Thinking...' : 'Suggest category'}
                                </button>
                                {suggestion?.categoryId && suggestion.categoryId !== categoryId && (
                                  <button
                                    type="button"
                                    onClick={() => setCategoryId(suggestion.categoryId)}
                                    className="ml-2 px-2 py-0.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-700 dark:text-blue-300"
                                  >
                                    Use {suggestion.name}
                                  </button>
                                )}
                                {suggestion && !suggestion.categoryId && (
                                  <span className="ml-2 text-cx-text-muted">No suggestion</span>
                                )}
                              </div>
                            )}
                          </div>

                          <div>
                            <label
                              htmlFor="sell-condition"
                              className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5"
                            >
                              Condition <span className="text-rose-600 dark:text-rose-400">*</span>
                            </label>
                            <select
                              id="sell-condition"
                              value={condition}
                              onChange={(e) => setCondition(e.target.value)}
                              onBlur={() => markFieldTouched('condition')}
                              className={`w-full px-3.5 py-2.5 rounded-xl bg-cx-surface/70 border border-cx-border text-cx-text text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                getFieldError('condition') ? 'border-rose-500' : ''
                              }`}
                            >
                              {CONDITIONS.map((c) => (
                                <option key={c.value} value={c.value}>
                                  {c.label}
                                </option>
                              ))}
                            </select>
                            {getFieldError('condition') && (
                              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{getFieldError('condition')}</p>
                            )}
                          </div>
                        </div>

                        <div>
                          <div className="flex justify-between mb-1.5">
                            <label
                              htmlFor="sell-description"
                              className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted"
                            >
                              Description
                            </label>
                            <span className="text-xs font-mono text-cx-text-muted">{description.length}/2000</span>
                          </div>
                          <textarea
                            id="sell-description"
                            rows={4}
                            maxLength={2000}
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            onBlur={() => markFieldTouched('description')}
                            placeholder="Describe item condition, pickup location on campus, and accessories included..."
                            className={`w-full px-4 py-2.5 rounded-xl bg-cx-surface/70 border border-cx-border text-cx-text placeholder-cx-text-subtle text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                              getFieldError('description') ? 'border-rose-500' : ''
                            }`}
                          />
                          {getFieldError('description') && (
                            <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{getFieldError('description')}</p>
                          )}
                        </div>

                        <div>
                          <label
                            htmlFor="sell-tags"
                            className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5"
                          >
                            Tags (comma-separated, max 10)
                          </label>
                          <input
                            id="sell-tags"
                            type="text"
                            value={tagsInput}
                            onChange={(e) => setTagsInput(e.target.value)}
                            placeholder="textbook, cs101, calculus"
                            className="w-full px-4 py-2.5 rounded-xl bg-cx-surface/70 border border-cx-border text-cx-text placeholder-cx-text-subtle text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                          />
                        </div>
                      </div>
                    </m.div>
                  </AnimatePresence>
                )}

                {/* Step 3: Price */}
                {currentStep === 2 && (
                  <AnimatePresence mode="wait">
                    <m.div
                      key="price"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="space-y-6">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label
                              htmlFor="sell-price"
                              className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5"
                            >
                              Price (₹) <span className="text-rose-600 dark:text-rose-400">*</span>
                            </label>
                            <div className="relative">
                              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-cx-text-muted">₹</span>
                              <input
                                id="sell-price"
                                type="number"
                                min="0"
                                step="0.01"
                                value={price}
                                onChange={(e) => setPrice(e.target.value)}
                                onBlur={() => markFieldTouched('price')}
                                placeholder="450"
                                className={`w-full pl-8 pr-4 py-2.5 rounded-xl bg-cx-surface/70 border border-cx-border text-cx-text placeholder-cx-text-subtle text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 ${
                                  getFieldError('price') ? 'border-rose-500' : ''
                                }`}
                              />
                            </div>
                            {getFieldError('price') && (
                              <p className="mt-1 text-xs text-rose-600 dark:text-rose-400">{getFieldError('price')}</p>
                            )}
                            {priceStats && (
                              <p className="mt-1.5 text-xs text-cx-text-muted">
                                Similar items: ₹{priceStats.p25.toLocaleString('en-IN')} to ₹
                                {priceStats.p75.toLocaleString('en-IN')} ({priceStats.count} listings)
                              </p>
                            )}
                          </div>

                          <div>
                            <label className="block text-xs font-semibold uppercase tracking-wider text-cx-text-muted mb-1.5">
                              Pricing Options
                            </label>
                            <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm text-cx-text">
                              <input
                                type="checkbox"
                                checked={isNegotiable}
                                onChange={(e) => setIsNegotiable(e.target.checked)}
                                className="w-4 h-4 rounded bg-cx-surface border-cx-border text-blue-600 focus:ring-blue-500"
                              />
                              <span>Price is negotiable</span>
                            </label>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-cx-surface/50 border border-cx-border/50">
                          <h3 className="text-sm font-semibold text-cx-text mb-2">Price Preview</h3>
                          <div className="flex items-baseline gap-2">
                            <Price amount={price ? Number(price) : null} className="text-2xl font-black" />
                            {isNegotiable && price && (
                              <span className="text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                                Negotiable
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                    </m.div>
                  </AnimatePresence>
                )}

                {/* Step 4: Review */}
                {currentStep === 3 && (
                  <AnimatePresence mode="wait">
                    <m.div
                      key="review"
                      initial={{ opacity: 0, x: 20 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: -20 }}
                      transition={{ duration: 0.2 }}
                    >
                      <div className="space-y-6">
                        <h2 className="text-lg font-semibold text-cx-text">Review Your Listing</h2>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div className="p-4 rounded-xl bg-cx-surface/50 border border-cx-border/50 space-y-3">
                            <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">Title</span>
                            <p className="font-medium text-cx-text">{title || '—'}</p>
                          </div>
                          <div className="p-4 rounded-xl bg-cx-surface/50 border border-cx-border/50 space-y-3">
                            <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">Category</span>
                            <p className="font-medium text-cx-text">{categories.find(c => c.id === categoryId)?.name || '—'}</p>
                          </div>
                          <div className="p-4 rounded-xl bg-cx-surface/50 border border-cx-border/50 space-y-3">
                            <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">Condition</span>
                            <p className="font-medium text-cx-text">
                              <ConditionBadge condition={condition} />
                            </p>
                          </div>
                          <div className="p-4 rounded-xl bg-cx-surface/50 border border-cx-border/50 space-y-3">
                            <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">Price</span>
                            <p className="font-medium text-cx-text flex items-baseline gap-2">
                              <Price amount={price ? Number(price) : null} className="text-xl font-extrabold" />
                              {isNegotiable && price && (
                                <span className="text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                                  Negotiable
                                </span>
                              )}
                            </p>
                          </div>
                          <div className="p-4 rounded-xl bg-cx-surface/50 border border-cx-border/50 space-y-3 sm:col-span-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">Description</span>
                            <p className="text-sm text-cx-text-muted whitespace-pre-line">{description || '—'}</p>
                          </div>
                          <div className="p-4 rounded-xl bg-cx-surface/50 border border-cx-border/50 space-y-3 sm:col-span-2">
                            <span className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted">Tags</span>
                            <div className="flex flex-wrap gap-1">
                              {parseTags().length > 0 ? (
                                parseTags().map((tag) => (
                                  <span key={tag} className="px-2 py-1 rounded bg-cx-surface-raised text-xs text-cx-text-muted border border-cx-border">
                                    #{tag}
                                  </span>
                                ))
                              ) : (
                                <span className="text-xs text-cx-text-subtle">No tags</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="p-4 rounded-xl bg-cx-surface/50 border border-cx-border/50">
                          <h3 className="text-sm font-semibold text-cx-text mb-2">Photos ({isEditMode ? existingImages.length : queuedFiles.length})</h3>
                          <div className="flex gap-2 overflow-x-auto pb-2">
                            {(isEditMode ? existingImages : queuedFiles).slice(0, 6).map((img, idx) => (
                              <div key={`${img.id}-${idx}`} className="w-16 h-16 shrink-0 rounded-lg overflow-hidden border border-cx-border">
                                {isEditMode ? (
                                  <SmartImage
                                    src={img.thumbUrl}
                                    alt={title}
                                    className="w-full h-full object-cover"
                                  />
                                ) : (
                                  <img src={URL.createObjectURL(img)} alt={title} className="w-full h-full object-cover" />
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      </div>
                    </m.div>
                  </AnimatePresence>
                )}

                {/* Navigation Buttons */}
                <div className="flex flex-wrap items-center gap-3 pt-6 border-t border-cx-border/60">
                  {currentStep > 0 && (
                    <button
                      type="button"
                      onClick={handlePrevStep}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cx-border hover:bg-cx-border text-cx-text font-semibold text-sm transition"
                    >
                      <ChevronRight className="w-4 h-4 rotate-180" />
                      Back
                    </button>
                  )}

                  {currentStep < STEPS.length - 1 ? (
                    <button
                      type="button"
                      onClick={handleNextStep}
                      disabled={submitting}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm transition ml-auto"
                    >
                      Next
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  ) : (
                    <div className="flex flex-wrap items-center gap-3 ml-auto">
                      {!isEditMode || existingStatus === 'DRAFT' ? (
                        <button
                          type="button"
                          disabled={submitting}
                          onClick={() => handleAction(true)}
                          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-cx-border hover:bg-cx-border disabled:opacity-50 text-cx-text font-semibold text-sm transition"
                        >
                          <Save className="w-4 h-4" />
                          Save as Draft
                        </button>
                      ) : null}

                      <button
                        type="button"
                        disabled={submitting}
                        onClick={() => handleAction(false)}
                        className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 disabled:opacity-50 text-white font-semibold text-sm transition shadow-lg shadow-blue-600/20"
                      >
                        {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
                        <Send className="w-4 h-4" />
                        {isEditMode && existingStatus !== 'DRAFT' ? 'Save Changes' : 'Publish'}
                      </button>
                    </div>
                  )}
                </div>
              </form>
            </div>

            {/* Live Preview - 1/3 width */}
            <div className="lg:col-span-1">
              <div className="sticky top-24 space-y-4">
                <div className="bg-cx-surface/50 border border-cx-border/50 rounded-2xl overflow-hidden">
                  <div className="aspect-[4/3] w-full bg-gradient-to-br from-cx-surface-raised/50 via-cx-surface-raised to-cx-surface relative overflow-hidden">
                    {previewData.primaryImage?.thumbUrl ? (
                      <SmartImage
                        src={previewData.primaryImage.thumbUrl}
                        alt={previewData.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-cx-text-subtle">
                        <Image className="w-12 h-12" />
                      </div>
                    )}

                    <div className="absolute bottom-2 left-2">
                      <ConditionBadge condition={previewData.condition} />
                    </div>

                    {isEditMode && existingStatus !== 'DRAFT' && (
                      <div className="absolute top-2 right-2">
                        <span className="px-2 py-1 rounded-full bg-emerald-500/20 text-emerald-700 dark:text-emerald-300 text-xs font-medium border border-emerald-500/30">
                          Live
                        </span>
                      </div>
                    )}

                    {!title && (
                      <div className="absolute inset-0 flex items-center justify-center bg-cx-surface/50">
                        <span className="text-cx-text-subtle text-sm">Add a title to see preview</span>
                      </div>
                    )}
                  </div>

                  <div className="p-4 space-y-3 border-t border-cx-border/50">
                    <h3 className="font-bold text-cx-text text-base line-clamp-2">{previewData.title}</h3>

                    <div className="flex items-baseline gap-2">
                      <Price amount={previewData.price} className="text-xl font-extrabold" />
                      {previewData.isNegotiable && previewData.price && (
                        <span className="text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-500/10 border border-amber-500/20 px-2 py-0.5 rounded-full">
                          Negotiable
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-xs text-cx-text-muted">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-blue-500/10 text-blue-700 dark:text-blue-300 border border-blue-500/20">
                        <Tag className="w-3 h-3" />
                        {previewData.category?.name || 'Select category'}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-cx-border/50 flex items-center justify-between">
                      <span className="text-xs text-cx-text-muted">Your listing</span>
                      {user?.isVerifiedStudent && <VerifiedBadge compact />}
                    </div>
                  </div>
                </div>

                {/* Tips Card */}
                <div className="p-4 rounded-xl bg-cx-surface/50 border border-cx-border/50 space-y-2">
                  <h4 className="text-xs font-semibold uppercase tracking-wider text-cx-text-muted flex items-center gap-1.5">
                    <ShieldAlert className="w-3.5 h-3.5 text-amber-600 dark:text-amber-400" />
                    Tips for Better Sales
                  </h4>
                  <ul className="space-y-1.5 text-xs text-cx-text-muted">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      Clear, well-lit photos sell 3x faster
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      Mention pickup location on campus
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      Be honest about condition
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                      Respond quickly to buyer messages
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default SellPage;