import { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Clock,
  MapPin,
  MessageCircle,
  MessageSquare,
  Share2,
  ShieldCheck,
  Store,
  Truck,
} from 'lucide-react';
import { CATEGORIES, DISPATCH_LABELS, FULFILLMENT_LABELS } from '../data/catalog';
import type { CategorySlug, Product, SellerProfile } from '../types/marketplace';
import { ProductCard } from './ProductCard';

interface SellerStorefrontViewProps {
  shopKey: string;
  sellerProfile: SellerProfile | null;
  products: Product[];
  wishlist: string[];
  onBack: () => void;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product, qty?: number) => void;
  onBuyNow: (product: Product, qty?: number) => void;
  onSelectProduct: (product: Product) => void;
  onContactSeller: (product: Product) => void;
  onMessageShop: (sellerId: string, sellerName: string) => void;
}

export function SellerStorefrontView({
  shopKey,
  sellerProfile,
  products,
  wishlist,
  onBack,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onSelectProduct,
  onContactSeller,
  onMessageShop,
}: SellerStorefrontViewProps) {
  const [selectedCategory, setSelectedCategory] = useState<CategorySlug | 'all'>('all');
  const [copied, setCopied] = useState(false);

  const shopName = sellerProfile?.shopName || products[0]?.sellerShopName || shopKey;
  const shopSlug = sellerProfile?.shopSlug || shopName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const shareUrl =
    typeof window !== 'undefined'
      ? `${window.location.origin}/?shop=${encodeURIComponent(shopSlug || shopKey)}`
      : `https://kisakyemarket.online/?shop=${encodeURIComponent(shopSlug || shopKey)}`;

  const categoriesPresent = useMemo(() => {
    const set = new Set<CategorySlug>();
    for (const p of products) set.add(p.category);
    return CATEGORIES.filter((c) => set.has(c.slug));
  }, [products]);

  const visibleProducts = useMemo(() => {
    if (selectedCategory === 'all') return products;
    return products.filter((p) => p.category === selectedCategory);
  }, [products, selectedCategory]);

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  };

  const whatsappUrl = `https://wa.me/?text=${encodeURIComponent(
    `Check out ${shopName} on Kisakye Market: ${shareUrl}`,
  )}`;

  const locationText = sellerProfile
    ? `${sellerProfile.town ? `${sellerProfile.town}, ` : ''}${sellerProfile.district}, ${sellerProfile.region}`
    : products[0]?.district
    ? `${products[0].district}, Uganda`
    : 'Uganda';

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-7">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 transition hover:text-brand-royal"
      >
        <ArrowLeft className="size-4" aria-hidden="true" />
        Back to marketplace
      </button>

      {/* Storefront Hero Banner */}
      <section className="mt-4 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <div className="relative h-36 bg-gradient-to-r from-[#073b74] via-[#0e52cc] to-[#0a4d94] sm:h-48">
          {sellerProfile?.coverUrl && (
            <img
              src={sellerProfile.coverUrl}
              alt={`${shopName} cover banner`}
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover"
            />
          )}
          <div
            aria-hidden="true"
            className="absolute inset-0 bg-gradient-to-t from-slate-950/60 via-transparent to-transparent"
          />
        </div>

        <div className="px-5 pb-5 sm:px-7 sm:pb-6">
          <div className="flex flex-wrap items-end justify-between gap-4 -mt-10 sm:-mt-12">
            <div className="flex items-end gap-4">
              <div className="relative z-10 grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-2xl border-4 border-white bg-white text-brand-royal shadow-sm sm:h-24 sm:w-24">
                {sellerProfile?.logoUrl ? (
                  <img
                    src={sellerProfile.logoUrl}
                    alt={`${shopName} logo`}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Store className="size-9" aria-hidden="true" />
                )}
              </div>
              <div className="relative z-10 pb-1">
                <h1 className="font-display text-xl font-extrabold text-slate-900 sm:text-2xl">
                  {shopName}
                </h1>
                <p className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600">
                  <span className="inline-flex items-center gap-1 font-semibold text-emerald-700">
                    <ShieldCheck className="size-3.5" aria-hidden="true" />
                    Verified Seller
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="size-3.5 text-brand-orange" aria-hidden="true" />
                    {locationText}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="tabular-nums">
                    {products.length} {products.length === 1 ? 'listing' : 'listings'}
                  </span>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2 pt-2">
              <button
                type="button"
                onClick={() => void handleCopyLink()}
                className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="size-4 text-emerald-600" /> : <Share2 className="size-4" />}
                {copied ? 'Link copied' : 'Copy shop link'}
              </button>
              <a
                href={whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-3.5 text-xs font-bold text-white transition hover:bg-emerald-700 whitespace-nowrap shrink-0"
              >
                <MessageCircle className="size-4" aria-hidden="true" />
                Share on WhatsApp
              </a>
              {sellerProfile?.ownerId && (
                <button
                  type="button"
                  onClick={() => onMessageShop(sellerProfile.ownerId, sellerProfile.shopName)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-lg bg-brand-royal px-3.5 text-xs font-bold text-white transition hover:bg-brand whitespace-nowrap shrink-0"
                >
                  <MessageSquare className="size-4" aria-hidden="true" />
                  Message shop
                </button>
              )}
            </div>
          </div>

          {sellerProfile?.description && (
            <p className="mt-4 max-w-3xl text-sm leading-relaxed text-slate-600">
              {sellerProfile.description}
            </p>
          )}

          {sellerProfile && (
            <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-slate-100 pt-3.5 text-xs text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Clock className="size-3.5 text-slate-400" aria-hidden="true" />
                {DISPATCH_LABELS[sellerProfile.dispatchTime] || 'Fast dispatch'}
              </span>
              {sellerProfile.nationwideDelivery && (
                <span className="inline-flex items-center gap-1.5">
                  <Truck className="size-3.5 text-slate-400" aria-hidden="true" />
                  Nationwide Uganda delivery
                </span>
              )}
              {sellerProfile.fulfillmentOptions?.length > 0 && (
                <span>
                  Fulfillment:{' '}
                  {sellerProfile.fulfillmentOptions
                    .map((opt) => FULFILLMENT_LABELS[opt]?.title || opt)
                    .join(' · ')}
                </span>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Category Filter */}
      {categoriesPresent.length > 1 && (
        <div className="no-scrollbar mt-5 flex gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => setSelectedCategory('all')}
            className={`shrink-0 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
              selectedCategory === 'all'
                ? 'border-brand-royal bg-brand-royal text-white'
                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
            }`}
          >
            All items ({products.length})
          </button>
          {categoriesPresent.map((c) => (
            <button
              key={c.slug}
              type="button"
              onClick={() => setSelectedCategory(c.slug)}
              className={`shrink-0 rounded-lg border px-3.5 py-2 text-xs font-semibold transition ${
                selectedCategory === c.slug
                  ? 'border-brand-royal bg-brand-royal text-white'
                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
              }`}
            >
              {c.emoji} {c.label}
            </button>
          ))}
        </div>
      )}

      {/* Shop Listings */}
      {visibleProducts.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-slate-200 bg-white p-12 text-center">
          <Store className="mx-auto size-8 text-slate-300" aria-hidden="true" />
          <p className="mt-3 font-display text-base font-bold text-slate-900">
            No active listings in this shop right now
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Check back soon or explore other verified shops on Kisakye Market.
          </p>
          <button
            type="button"
            onClick={onBack}
            className="mt-4 h-10 rounded-lg bg-brand-royal px-4 text-xs font-bold text-white"
          >
            Browse marketplace
          </button>
        </div>
      ) : (
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4 sm:gap-4">
          {visibleProducts.map((p) => (
            <ProductCard
              key={p.id}
              product={p}
              wishlisted={wishlist.includes(p.id)}
              onToggleWishlist={onToggleWishlist}
              onAddToCart={(prod) => onAddToCart(prod, 1)}
              onBuyNow={(prod) => onBuyNow(prod, 1)}
              onContactSeller={onContactSeller}
              onSelect={onSelectProduct}
            />
          ))}
        </div>
      )}
    </div>
  );
}
