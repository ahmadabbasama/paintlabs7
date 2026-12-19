import React, { useState, useEffect } from 'react';
import { ProductVariant } from '../types';
import { useShop } from '../context/ShopContext';
import { hasColorFamilyFeature, getColorOptionsForPainting } from '../utils/colorFamily';
import { isPosterPainting, getPosterFinishOptions } from '../utils/posters';
import { DELIVERY_ESTIMATE_TEXT, getShortSizeLabel } from '../utils/paintingSizes';
import { X, Check, Heart, Star, Ruler, ArrowLeft, Filter } from 'lucide-react';

export const ProductDetailModal: React.FC = () => {
  const {
    activePainting,
    setActivePainting,
    formatPrice,
    addPaintingToCart,
    toggleWishlist,
    isWishlisted,
    setIsCheckoutOpen,
    isSizeChartOpen,
    setIsSizeChartOpen,
    highlightSizePrompt,
    setHighlightSizePrompt,
    reviews,
    reviewsLoading,
    submitReview,
  } = useShop();

  const [selectedVariant, setSelectedVariant] = useState<ProductVariant | null>(null);
  const [selectedColorFamily, setSelectedColorFamily] = useState<string>('Red');
  const [hasAttemptedWithoutSize, setHasAttemptedWithoutSize] = useState(false);
  const [quantity, setQuantity] = useState(1);
  const [starFilter, setStarFilter] = useState<'all' | 5 | 4 | 3 | 2 | 1>('all');

  const [newReviewAuthor, setNewReviewAuthor] = useState('');
  const [newReviewRating, setNewReviewRating] = useState(5);
  const [newReviewComment, setNewReviewComment] = useState('');
  const [showReviewForm, setShowReviewForm] = useState(false);
  const [isPostingReview, setIsPostingReview] = useState(false);

  // Reviews are loaded from Supabase for every visitor (see ShopContext).
  const reviewsList = activePainting
    ? reviews.filter((r) => r.paintingId === activePainting.id)
    : [];

  const handleClose = () => {
    setActivePainting(null);
    setHighlightSizePrompt(false);
    setHasAttemptedWithoutSize(false);
  };

  useEffect(() => {
    if (!activePainting) return;
    setSelectedVariant(null);
    const colors = getColorOptionsForPainting(activePainting);
    setSelectedColorFamily(colors[0]?.name || 'Red');
    setQuantity(1);
    setShowReviewForm(false);
    setStarFilter('all');
    setHasAttemptedWithoutSize(false);
  }, [activePainting]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') handleClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setActivePainting]);

  if (!activePainting) return null;

  const isColorEligible = hasColorFamilyFeature(activePainting);
  const availableColors = getColorOptionsForPainting(activePainting);
  const wishlisted = isWishlisted(activePainting.id);

  // Posters: no colour or canvas size, but a required paper finish (nothing pre-selected).
  const isPoster = isPosterPainting(activePainting);
  const activeVariant: ProductVariant | null = selectedVariant;
  const variantOptions: ProductVariant[] = isPoster
    ? getPosterFinishOptions(activePainting)
    : activePainting.variants;

  // Find small canvas price (4×4 in or lowest variant price)
  const smallVariant =
    activePainting.variants?.find(
      (v) => v.name.toLowerCase().includes('small') || v.size.includes('4×4')
    ) ||
    (activePainting.variants && activePainting.variants.length > 0
      ? activePainting.variants.reduce((min, v) => (v.priceDelta < min.priceDelta ? v : min), activePainting.variants[0])
      : null);

  const smallCanvasPrice = smallVariant
    ? Math.max(50, activePainting.basePrice + smallVariant.priceDelta)
    : activePainting.basePrice;

  const currentPrice = activeVariant
    ? Math.max(50, activePainting.basePrice + activeVariant.priceDelta)
    : smallCanvasPrice;

  const isSizeHighlighted = !selectedVariant && (highlightSizePrompt || hasAttemptedWithoutSize);

  const handleAddToCart = () => {
    if (!activeVariant) {
      setHasAttemptedWithoutSize(true);
      setHighlightSizePrompt(true);
      return;
    }
    const colorToPass = isColorEligible && !isPoster ? selectedColorFamily : undefined;
    addPaintingToCart(activePainting, activeVariant, quantity, true, colorToPass);
    handleClose();
  };

  const handleInstantBuy = () => {
    if (!activeVariant) {
      setHasAttemptedWithoutSize(true);
      setHighlightSizePrompt(true);
      return;
    }
    const colorToPass = isColorEligible && !isPoster ? selectedColorFamily : undefined;
    addPaintingToCart(activePainting, activeVariant, quantity, false, colorToPass);
    handleClose();
    setIsCheckoutOpen(true);
  };

  const avgRatingNum = reviewsList.length > 0
    ? reviewsList.reduce((acc, r) => acc + r.rating, 0) / reviewsList.length
    : 0;
  const avgRating = reviewsList.length > 0 ? avgRatingNum.toFixed(1) : '0.0';

  const starCounts: Record<1 | 2 | 3 | 4 | 5, number> = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  reviewsList.forEach((r) => {
    const rounded = Math.min(5, Math.max(1, Math.round(r.rating))) as 1 | 2 | 3 | 4 | 5;
    starCounts[rounded] += 1;
  });

  const filteredReviews =
    starFilter === 'all'
      ? reviewsList
      : reviewsList.filter((r) => Math.round(r.rating) === starFilter);

  const deliveryText =
    activePainting.leadTime && !activePainting.leadTime.includes('2–3') && !activePainting.leadTime.includes('2-3')
      ? activePainting.leadTime
      : DELIVERY_ESTIMATE_TEXT;

  const scrollToReviews = (openForm = false) => {
    if (openForm) setShowReviewForm(true);
    const el = document.getElementById('product-reviews');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleAddReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isPostingReview || !newReviewAuthor.trim() || !newReviewComment.trim()) return;

    setIsPostingReview(true);
    const ok = await submitReview({
      paintingId: activePainting.id,
      customerName: newReviewAuthor.trim(),
      rating: newReviewRating,
      comment: newReviewComment.trim(),
    });
    setIsPostingReview(false);
    if (!ok) return;

    setNewReviewAuthor('');
    setNewReviewComment('');
    setNewReviewRating(5);
    setShowReviewForm(false);
  };

  return (
    <div className="fixed inset-0 z-50 w-full max-w-full min-h-screen bg-[#FBFBFA] overflow-y-auto overflow-x-hidden box-border">
      {/* Full-screen product page */}
      <div className="relative w-full max-w-6xl mx-auto min-h-screen flex flex-col box-border overflow-x-hidden">
        {/* Top Header Controls */}
        <div className="sticky top-0 z-20 flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-[#EAE8E3] bg-[#FBFBFA]/95 backdrop-blur-md">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={handleClose}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-800 hover:text-black px-2 py-1.5 -ml-2 rounded-md hover:bg-stone-200/60 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to shop</span>
            </button>
            <div className="hidden md:flex items-center gap-2 text-xs text-stone-500 font-medium uppercase tracking-wider min-w-0">
              <span>{activePainting.category}</span>
              <span aria-hidden="true">·</span>
              <span className="truncate">{activePainting.dimensions}</span>
              <span aria-hidden="true">·</span>
              <span className="whitespace-nowrap">{activePainting.year} Collection</span>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              onClick={() => toggleWishlist(activePainting.id)}
              className="p-1.5 text-stone-600 hover:text-black rounded-full hover:bg-stone-200/60 transition-colors"
              title="Save to wishlist"
            >
              <Heart
                className={`w-4 h-4 ${
                  wishlisted ? 'fill-[#191918] text-[#191918]' : 'text-stone-600'
                }`}
              />
            </button>
            <button
              onClick={handleClose}
              className="p-1.5 text-stone-600 hover:text-black rounded-full hover:bg-stone-200/60 transition-colors"
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Content: 2-Column Split */}
        <div className="flex-1 w-full max-w-full p-4 sm:p-6 lg:p-8 box-border overflow-x-hidden">
          <div className="grid grid-cols-1 md:grid-cols-12 md:grid-rows-[auto_1fr] gap-6 md:gap-x-8 md:gap-y-6 items-start w-full max-w-full">
            {/* Left Top: Gallery Visual Stage */}
            <div className="md:col-span-6 md:col-start-1 md:row-start-1 min-w-0 max-w-full flex flex-col gap-3">
              <div className={`relative ${isPoster ? 'aspect-[3/4]' : 'aspect-[4/3]'} w-full max-w-full rounded-lg overflow-hidden bg-[#F4F2ED] border border-[#EAE6DD] shadow-xs`}>
                <img
                  src={activePainting.image}
                  alt={activePainting.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
                {activePainting.tag && (
                  <div className="absolute top-3 left-3 text-xs font-medium tracking-wide text-stone-900 bg-white/90 backdrop-blur-xs px-2.5 py-1 rounded">
                    {activePainting.tag}
                  </div>
                )}
              </div>

              {isColorEligible && !isPoster && (
                <p className="w-full max-w-full px-2 text-[11px] sm:text-xs italic text-stone-500 leading-snug -rotate-1 origin-left break-words">
                  The image might not appear in the selected color but your color is selected
                </p>
              )}
            </div>

            {/* Right: Contiguous Purchase Module + Clean Artwork Story */}
            <div className="md:col-span-6 md:col-start-7 md:row-start-1 md:row-span-2 min-w-0 max-w-full flex flex-col space-y-6">
              <div>
                <h2 className="font-editorial text-2xl sm:text-3xl text-[#191918] font-normal leading-tight">
                  {activePainting.name}
                </h2>
                <p className="text-xs text-stone-500 mt-1 font-medium">
                  {activePainting.subtitle || activePainting.medium}
                </p>

                {/* Price and Rating */}
                <div className="mt-3 flex items-baseline justify-between gap-2 flex-wrap border-b border-[#EAE8E3] pb-4">
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-semibold text-[#191918] tabular-nums">
                      {formatPrice(currentPrice)}
                    </span>
                    <span className="text-xs text-stone-500 font-normal">
                      {isPoster
                        ? (selectedVariant ? 'Selected finish' : 'starting at Plain paper')
                        : selectedVariant
                          ? selectedVariant.name
                          : 'starting at Small (4×4 in)'}
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5 text-xs text-stone-600">
                    {reviewsList.length > 0 ? (
                      <button
                        type="button"
                        onClick={() => scrollToReviews(false)}
                        className="flex items-center gap-1.5 hover:opacity-80 transition-opacity cursor-pointer"
                      >
                        <div className="flex items-center text-amber-500">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3.5 h-3.5 ${
                                s <= Math.round(avgRatingNum)
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'fill-stone-200 text-stone-200'
                              }`}
                            />
                          ))}
                        </div>
                        <span className="tabular-nums font-medium text-stone-900">
                          {avgRating}
                        </span>
                        <span className="text-stone-400">
                          ({reviewsList.length} {reviewsList.length === 1 ? 'review' : 'reviews'})
                        </span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => scrollToReviews(true)}
                        className="text-stone-500 hover:text-black underline text-xs cursor-pointer"
                      >
                        No reviews yet · Write a review
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Color Family Selector (Available for selected original paintings) */}
              {isColorEligible && !isPoster && (
                <div className="space-y-2.5 p-3.5 bg-[#F6F4EF] rounded-xl border border-[#E7E3D8]">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-stone-900">
                        Color Family
                      </span>
                      <span className="text-[10px] text-stone-500 font-medium">
                        (7 Palette Variations)
                      </span>
                    </div>
                    <span className="text-xs font-semibold text-stone-900 bg-white px-2 py-0.5 rounded border border-stone-200 shadow-2xs">
                      {selectedColorFamily}
                    </span>
                  </div>

                  <div className="grid grid-cols-7 gap-1.5 sm:gap-2 pt-1">
                    {availableColors.map((c) => {
                      const isSelected = selectedColorFamily === c.name;
                      return (
                        <button
                          key={c.name}
                          type="button"
                          onClick={() => setSelectedColorFamily(c.name)}
                          className={`group flex flex-col items-center gap-1 p-1.5 rounded-lg transition-all cursor-pointer ${
                            isSelected
                              ? 'bg-white shadow-2xs ring-2 ring-[#191918]'
                              : 'hover:bg-white/60 bg-transparent'
                          }`}
                          title={`Select ${c.name} color family`}
                        >
                          <div
                            className={`w-7 h-7 sm:w-8 sm:h-8 rounded-full flex items-center justify-center transition-transform group-hover:scale-105 shadow-2xs ${c.badgeBg} ${c.border || ''}`}
                          >
                            {isSelected && (
                              <Check
                                className={`w-4 h-4 stroke-[2.5] ${
                                  c.name === 'White' || c.name === 'Yellow'
                                    ? 'text-stone-900'
                                    : 'text-white'
                                }`}
                              />
                            )}
                          </div>
                          <span
                            className={`text-[10px] leading-tight font-medium text-center truncate max-w-full ${
                              isSelected ? 'text-stone-900 font-bold' : 'text-stone-600'
                            }`}
                          >
                            {c.name}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                  <p className="text-[11px] text-stone-500 leading-snug">
                    Select your preferred hue for this artwork. Studio artist customizes this edition in your chosen <span className="font-semibold text-stone-800">{selectedColorFamily}</span> color family.
                  </p>
                </div>
              )}

              {/* Size Selector (compact Elo-style horizontal pills for paintings; Plain/Glossy cards for posters) */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between pb-0.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-xs font-semibold uppercase tracking-wider text-stone-800">
                      {isPoster ? 'Paper Finish' : 'Size'}
                    </span>
                    {!selectedVariant ? (
                      <span
                        className={`text-[11px] font-medium transition-all duration-300 inline-flex items-center gap-1 ${
                          isSizeHighlighted
                            ? 'text-red-700 bg-red-100 ring-2 ring-red-400 px-2 py-0.5 rounded font-bold animate-pulse'
                            : 'text-stone-500 bg-stone-100 px-1.5 py-0.5 rounded text-[10px]'
                        }`}
                      >
                        {isPoster ? '* Please select an option' : '* Please select a size'}
                      </span>
                    ) : (
                      <span className="text-[11px] text-emerald-700 font-medium bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded flex items-center gap-1">
                        <Check className="w-3 h-3 stroke-2" />
                        <span>{selectedVariant.size}</span>
                      </span>
                    )}
                  </div>

                  {/* Size Chart Option (paintings only) */}
                  {!isPoster && (
                    <button
                      type="button"
                      onClick={() => setIsSizeChartOpen(true)}
                      className="inline-flex items-center gap-1 text-[11px] text-stone-600 hover:text-black underline font-medium cursor-pointer"
                    >
                      <Ruler className="w-3.5 h-3.5 text-stone-500" />
                      <span>Size Chart</span>
                    </button>
                  )}
                </div>

                {isPoster ? (
                  <div className="space-y-2">
                    {variantOptions.map((v) => {
                      const isSelected = selectedVariant?.id === v.id;
                      const price = Math.max(50, activePainting.basePrice + v.priceDelta);
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariant(v);
                            setHighlightSizePrompt(false);
                            setHasAttemptedWithoutSize(false);
                          }}
                          className={`w-full p-3 rounded-lg border text-left transition-all flex items-center justify-between cursor-pointer ${
                            isSelected
                              ? 'border-[#191918] bg-stone-50 shadow-2xs ring-1 ring-[#191918]'
                              : isSizeHighlighted
                              ? 'border-red-300 hover:border-stone-400 bg-red-50/20'
                              : 'border-[#EAE8E3] hover:border-stone-400 bg-white'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <div
                              className={`w-4 h-4 rounded-full border flex items-center justify-center shrink-0 ${
                                isSelected
                                  ? 'border-[#191918] bg-[#191918] text-white'
                                  : 'border-stone-300 bg-white'
                              }`}
                            >
                              {isSelected && <Check className="w-2.5 h-2.5 stroke-2" />}
                            </div>
                            <div>
                              <p className="text-xs font-semibold text-[#191918]">{v.name}</p>
                              <p className="text-[11px] text-stone-500">{v.frame}</p>
                            </div>
                          </div>
                          <span className="text-xs font-semibold text-[#191918] tabular-nums">
                            {formatPrice(price)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {variantOptions.map((v) => {
                      const isSelected = selectedVariant?.id === v.id;
                      const shortLabel = getShortSizeLabel(v);
                      return (
                        <button
                          key={v.id}
                          type="button"
                          onClick={() => {
                            setSelectedVariant(v);
                            setHighlightSizePrompt(false);
                            setHasAttemptedWithoutSize(false);
                          }}
                          aria-pressed={isSelected}
                          className={`min-w-[72px] px-3.5 py-2.5 rounded-md border text-xs font-medium text-center transition-all cursor-pointer whitespace-nowrap ${
                            isSelected
                              ? 'border-[#191918] bg-[#191918] text-white ring-1 ring-[#191918] shadow-xs'
                              : isSizeHighlighted
                              ? 'border-red-300 bg-red-50/30 text-stone-800 hover:border-stone-500'
                              : 'border-stone-300 bg-white text-stone-800 hover:border-[#191918]'
                          }`}
                        >
                          {shortLabel}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Add to Bag and Buy Action */}
              <div className="space-y-3 pt-2 border-t border-[#EAE8E3]">
                {isSizeHighlighted && (
                  <div className="p-2.5 bg-red-50 border border-red-200 rounded-lg text-center text-xs text-red-700 font-medium animate-pulse">
                    {isPoster ? 'Please select an option' : 'Please select a size above before adding to bag'}
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <div className="flex items-center border border-stone-300 rounded-md bg-white">
                    <button
                      onClick={() => setQuantity(Math.max(1, quantity - 1))}
                      className="px-3 py-2 text-stone-600 hover:text-black text-sm cursor-pointer"
                      aria-label="Decrease quantity"
                    >
                      -
                    </button>
                    <span className="px-3 py-2 text-xs font-semibold tabular-nums text-stone-900">
                      {quantity}
                    </span>
                    <button
                      onClick={() => setQuantity(quantity + 1)}
                      className="px-3 py-2 text-stone-600 hover:text-black text-sm cursor-pointer"
                      aria-label="Increase quantity"
                    >
                      +
                    </button>
                  </div>

                  <button
                    onClick={handleAddToCart}
                    className="flex-1 py-3 px-5 text-xs uppercase tracking-wider font-semibold text-white bg-[#191918] hover:bg-stone-800 transition-colors rounded-md shadow-sm cursor-pointer"
                  >
                    {activeVariant
                      ? `Add to Bag · ${formatPrice(currentPrice * quantity)}`
                      : isPoster
                        ? 'Add to Bag (Select an Option First)'
                        : 'Add to Bag (Select Size First)'}
                  </button>
                </div>

                <button
                  onClick={handleInstantBuy}
                  className="w-full py-2.5 px-4 text-xs uppercase tracking-wider font-semibold text-stone-900 bg-[#EFECE5] hover:bg-[#E4E0D6] transition-colors rounded-md border border-[#DDD8CD] cursor-pointer"
                >
                  Buy Now with Express Checkout
                </button>

                <p className="text-[11px] text-stone-500 text-center">
                  {deliveryText}
                </p>
              </div>

              {/* Clean Artwork Story (no tabs, no reviews here) */}
              <div className="pt-4 border-t border-[#EAE8E3] space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-stone-900">
                  Artwork Story
                </h3>
                <div className="text-xs text-stone-600 space-y-3 leading-relaxed">
                  <p>{activePainting.description}</p>
                  <div className="pt-2 grid grid-cols-2 gap-3 text-stone-700 border-t border-[#EAE8E3]/70">
                    <div>
                      <span className="font-semibold block text-stone-900">Dimensions:</span>
                      <span>{selectedVariant && !isPoster ? selectedVariant.size : activePainting.dimensions}</span>
                    </div>
                    <div>
                      <span className="font-semibold block text-stone-900">Authentication:</span>
                      <span>{isPoster ? 'High-Resolution Studio Print' : 'Hand-Signed by Paint Labs Artist'}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Left Bottom (Desktop) / Below Details (Mobile): Daraz-Style Customer Reviews */}
            <div
              id="product-reviews"
              className="md:col-span-6 md:col-start-1 md:row-start-2 min-w-0 max-w-full bg-white border border-[#EAE8E3] rounded-xl p-4 sm:p-5 space-y-4 shadow-2xs"
            >
              {/* Daraz-Style Rating Analytics Header */}
              <div className="flex flex-col sm:flex-row sm:items-center gap-5 sm:gap-7">
                {/* Overall Score */}
                <div className="shrink-0 space-y-1.5">
                  <div className="flex items-baseline gap-0.5 leading-none">
                    <span className="text-3xl sm:text-4xl font-semibold text-[#191918] tabular-nums">
                      {avgRating}
                    </span>
                    <span className="text-base sm:text-lg text-stone-400 font-normal">/5</span>
                  </div>
                  <div className="flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={`w-4 h-4 ${
                          reviewsList.length > 0 && star <= Math.round(avgRatingNum)
                            ? 'fill-amber-400 text-amber-400'
                            : 'fill-stone-200 text-stone-200'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-stone-500 tabular-nums">
                    {reviewsList.length} {reviewsList.length === 1 ? 'Rating' : 'Ratings'}
                  </p>
                </div>

                {/* Horizontal Star Breakdown Bars */}
                <div className="flex-1 min-w-0 space-y-1.5">
                  {([5, 4, 3, 2, 1] as const).map((starLevel) => {
                    const count = starCounts[starLevel];
                    const percent = reviewsList.length > 0 ? (count / reviewsList.length) * 100 : 0;
                    const isActiveFilter = starFilter === starLevel;
                    return (
                      <button
                        key={starLevel}
                        type="button"
                        onClick={() => setStarFilter(isActiveFilter ? 'all' : starLevel)}
                        className={`w-full flex items-center gap-2.5 text-left rounded px-1 py-0.5 -mx-1 transition-colors cursor-pointer ${
                          isActiveFilter ? 'bg-amber-50' : 'hover:bg-stone-50'
                        }`}
                        title={`Filter by ${starLevel} star reviews`}
                      >
                        <div className="flex items-center gap-0.5 shrink-0">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s <= starLevel
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'fill-stone-200 text-stone-200'
                              }`}
                            />
                          ))}
                        </div>
                        <div className="flex-1 h-2 bg-stone-200/80 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-amber-400 rounded-full transition-all duration-300"
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <span className="w-6 text-right text-xs text-stone-600 tabular-nums shrink-0">
                          {count}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Reviews Controls Bar */}
              <div className="pt-3 border-t border-[#EAE8E3] flex flex-wrap items-center justify-between gap-2.5">
                <span className="text-xs font-semibold text-stone-900">
                  {starFilter === 'all'
                    ? reviewsList.length === 0
                      ? 'Customer Reviews'
                      : `Customer Reviews (${reviewsList.length})`
                    : `${starFilter} Star Reviews (${filteredReviews.length})`}
                </span>

                <div className="flex items-center gap-2.5 flex-wrap">
                  {/* Star Filter Dropdown */}
                  <div className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-md border border-stone-300 bg-white text-xs text-stone-700 hover:border-stone-400 transition-colors">
                    <Filter className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                    <span className="text-stone-500">Filter:</span>
                    <select
                      aria-label="Filter reviews by star rating"
                      value={starFilter === 'all' ? 'all' : String(starFilter)}
                      onChange={(e) => {
                        const val = e.target.value;
                        setStarFilter(val === 'all' ? 'all' : (Number(val) as 1 | 2 | 3 | 4 | 5));
                      }}
                      className="bg-transparent text-xs font-semibold text-stone-900 focus:outline-none cursor-pointer pr-1"
                    >
                      <option value="all">All stars</option>
                      <option value="5">5 star</option>
                      <option value="4">4 star</option>
                      <option value="3">3 star</option>
                      <option value="2">2 star</option>
                      <option value="1">1 star</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowReviewForm(!showReviewForm)}
                    className="text-xs font-medium text-stone-800 hover:text-black underline cursor-pointer whitespace-nowrap"
                  >
                    {showReviewForm ? 'Cancel' : '+ Write a Review'}
                  </button>
                </div>
              </div>

              {/* Write a Review Form */}
              {showReviewForm && (
                <form onSubmit={handleAddReview} className="bg-stone-50 p-4 rounded-lg space-y-3 border border-stone-200">
                  <p className="text-xs font-semibold text-stone-900">Share Your Experience</p>
                  <div className="grid grid-cols-1 gap-2">
                    <input
                      type="text"
                      placeholder="Your Name *"
                      value={newReviewAuthor}
                      onChange={(e) => setNewReviewAuthor(e.target.value)}
                      required
                      className="w-full text-xs p-2 bg-white rounded border border-stone-300 focus:outline-none focus:border-black"
                    />
                  </div>

                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-stone-600 font-medium">Rating:</span>
                    <div className="flex gap-1">
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setNewReviewRating(star)}
                          className={`text-base leading-none transition-transform hover:scale-110 cursor-pointer ${
                            star <= newReviewRating ? 'text-amber-500' : 'text-stone-300'
                          }`}
                        >
                          ★
                        </button>
                      ))}
                    </div>
                    <span className="text-stone-500 text-[11px]">({newReviewRating} of 5 stars)</span>
                  </div>

                  <textarea
                    placeholder="How does this artwork look in your room? Share your thoughts on colors, canvas quality, and finish..."
                    value={newReviewComment}
                    onChange={(e) => setNewReviewComment(e.target.value)}
                    required
                    rows={2}
                    className="w-full text-xs p-2 bg-white rounded border border-stone-300 focus:outline-none focus:border-black"
                  />

                  <div className="flex justify-end gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => setShowReviewForm(false)}
                      className="px-3 py-1.5 text-xs text-stone-600 hover:text-black cursor-pointer"
                    >
                      Cancel
                    </button>
                    <button
                      type="submit"
                      disabled={isPostingReview}
                      className="px-4 py-1.5 text-xs font-semibold text-white bg-[#191918] disabled:bg-stone-400 rounded hover:bg-stone-800 transition-colors cursor-pointer"
                    >
                      {isPostingReview ? 'Posting...' : 'Submit Review'}
                    </button>
                  </div>
                </form>
              )}

              {/* Reviews List */}
              {reviewsLoading && reviewsList.length === 0 ? (
                <p className="text-xs text-stone-500 py-4 text-center">Loading reviews...</p>
              ) : reviewsList.length === 0 ? (
                <div className="py-6 text-center space-y-2 bg-[#F9F8F5] rounded-lg border border-stone-200/80 p-4">
                  <p className="text-xs font-medium text-stone-800">No reviews yet</p>
                  <p className="text-[11px] text-stone-500">
                    Have you ordered or received this artwork? Be the first to write a review!
                  </p>
                  {!showReviewForm && (
                    <button
                      type="button"
                      onClick={() => setShowReviewForm(true)}
                      className="mt-1 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#191918] rounded hover:bg-stone-800 transition-colors cursor-pointer"
                    >
                      Write a Review
                    </button>
                  )}
                </div>
              ) : filteredReviews.length === 0 ? (
                <div className="py-5 text-center space-y-2 bg-[#F9F8F5] rounded-lg border border-stone-200/80 p-4">
                  <p className="text-xs font-medium text-stone-800">
                    No {starFilter} star reviews yet
                  </p>
                  <button
                    type="button"
                    onClick={() => setStarFilter('all')}
                    className="text-xs font-semibold text-stone-800 hover:text-black underline cursor-pointer"
                  >
                    Show all reviews
                  </button>
                </div>
              ) : (
                <div className="space-y-3 max-h-72 overflow-y-auto pr-1">
                  {filteredReviews.map((rev) => (
                    <div key={rev.id} className="text-xs border-b border-stone-100 pb-3 last:border-none last:pb-0">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-semibold text-stone-900">{rev.author}</span>
                        <span className="text-[11px] text-stone-400 shrink-0">{rev.date}</span>
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-stone-500 my-0.5">
                        <div className="flex items-center gap-0.5">
                          {[1, 2, 3, 4, 5].map((s) => (
                            <Star
                              key={s}
                              className={`w-3 h-3 ${
                                s <= rev.rating
                                  ? 'fill-amber-400 text-amber-400'
                                  : 'fill-stone-200 text-stone-200'
                              }`}
                            />
                          ))}
                        </div>
                        <span>·</span>
                        <span>{rev.location}</span>
                      </div>
                      <p className="text-stone-700 leading-relaxed mt-1">{rev.comment}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
