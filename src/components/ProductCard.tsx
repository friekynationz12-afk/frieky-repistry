import { Eye, Heart, MessageCircle, ShoppingCart, Star, Zap } from 'lucide-react';
import { CATEGORY_MAP, formatUgx, getDiscountPercent, TONE_CLASSES } from '../data/catalog';
import type { Product } from '../types/marketplace';

interface ProductCardProps {
  product: Product;
  wishlisted: boolean;
  onToggleWishlist: (id: string) => void;
  onAddToCart: (product: Product) => void;
  onBuyNow?: (product: Product) => void;
  onSelect: (product: Product) => void;
  onContactSeller?: (product: Product) => void;
}

export function ProductCard({
  product,
  wishlisted,
  onToggleWishlist,
  onAddToCart,
  onBuyNow,
  onSelect,
  onContactSeller,
}: ProductCardProps) {
  const discount = getDiscountPercent(product.priceUgx, product.compareAtUgx);
  const gradient = TONE_CLASSES[product.tone] || TONE_CLASSES.sky;
  const catLabel = CATEGORY_MAP[product.category]?.label || product.category;
  const whatsappUrl = `https://wa.me/256755576121?text=${encodeURIComponent(
    `Hello Kisakye Market, I am interested in: ${product.title} (${formatUgx(product.priceUgx)}).`,
  )}`;

  return (
    <article className="product-card-elevated group relative flex h-full w-full flex-col overflow-hidden rounded-2xl">
      {/* Product image */}
      <div className="relative bg-slate-50">
        <button
          type="button"
          onClick={() => onSelect(product)}
          aria-label={product.title}
          className={`relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden bg-gradient-to-br ${gradient} focus-visible:outline-2 focus-visible:outline-brand-royal`}
        >
          {product.images && product.images[0] ? (
            <img
              src={product.images[0]}
              alt={product.title}
              loading="lazy"
              referrerPolicy="no-referrer"
              className="h-full w-full object-cover transition duration-300 ease-out group-hover:scale-105"
            />
          ) : (
            <>
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -right-6 -top-6 h-24 w-24 rounded-full bg-white/40 blur-[1px] transition-transform duration-300 group-hover:scale-110"
              />
              <span
                aria-hidden="true"
                className="pointer-events-none absolute -bottom-5 -left-4 h-16 w-16 rounded-full bg-white/30"
              />
              <span
                className="relative z-10 text-5xl drop-shadow-sm transition duration-200 ease-out group-hover:scale-110 sm:text-6xl"
                aria-hidden="true"
              >
                {product.emoji}
              </span>
            </>
          )}
          {discount > 0 && (
            <span className="absolute left-2.5 top-2.5 z-10 rounded-full bg-brand-orange px-2.5 py-0.5 text-[11px] font-bold text-white shadow-sm tabular-nums">
              -{discount}%
            </span>
          )}
        </button>

        <button
          type="button"
          onClick={() => onToggleWishlist(product.id)}
          aria-label={wishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          aria-pressed={wishlisted}
          className="absolute right-2.5 top-2.5 z-10 grid h-8 w-8 place-items-center rounded-full bg-white/95 text-slate-500 shadow-sm ring-1 ring-slate-200/70 backdrop-blur-sm transition duration-150 hover:scale-105 hover:text-rose-500 active:scale-90"
        >
          <Heart className={`size-4 ${wishlisted ? 'fill-rose-500 text-rose-500' : ''}`} />
        </button>
      </div>

      {/* Product info */}
      <div className="flex flex-1 flex-col p-3.5">
        <button
          type="button"
          onClick={() => onSelect(product)}
          className="w-full text-left focus-visible:outline-2 focus-visible:outline-brand-royal"
        >
          <p className="truncate text-[11px] font-medium text-slate-500">
            {catLabel} · {product.sellerShopName}
          </p>
          <h3 className="mt-1 line-clamp-2 min-h-[2.45rem] text-[13.5px] font-semibold leading-snug text-slate-900 transition-colors group-hover:text-brand-royal">
            {product.title}
          </h3>
        </button>

        <div className="mt-1.5 flex items-center gap-1 text-[11px] text-slate-500 tabular-nums">
          <Star className="size-3.5 fill-amber-400 text-amber-400" aria-hidden="true" />
          <span className="font-semibold text-slate-700">
            {product.rating && product.rating > 0 ? product.rating.toFixed(1) : 'New'}
          </span>
          {product.reviewCount && product.reviewCount > 0 ? (
            <span>({product.reviewCount})</span>
          ) : (
            <span>· {product.district}</span>
          )}
        </div>

        <div className="mt-2.5 flex flex-wrap items-baseline gap-x-2">
          <span className="font-display text-[17px] font-extrabold tracking-tight text-brand-royal tabular-nums">
            {formatUgx(product.priceUgx)}
          </span>
          {product.compareAtUgx > product.priceUgx && (
            <span className="text-[11px] font-medium text-slate-400 line-through tabular-nums">
              {formatUgx(product.compareAtUgx)}
            </span>
          )}
        </div>

        {/* Action row 1: Add to Cart + Buy Now */}
        <div className="mt-auto grid grid-cols-2 gap-1.5 pt-3">
          <button
            type="button"
            onClick={() => onAddToCart(product)}
            className="inline-flex h-9 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-orange-200 bg-orange-50 px-2 text-[11px] font-bold text-brand-orange-dark transition duration-150 hover:border-brand-orange/40 hover:bg-orange-100 active:scale-[0.98]"
          >
            <ShoppingCart className="size-3.5" aria-hidden="true" />
            Add to Cart
          </button>
          <button
            type="button"
            onClick={() => (onBuyNow ? onBuyNow(product) : onAddToCart(product))}
            className="inline-flex h-9 items-center justify-center gap-1 whitespace-nowrap rounded-xl bg-gradient-to-r from-brand-royal to-brand px-2 text-[11px] font-bold text-white shadow-[0_4px_12px_-4px_rgba(14,82,204,0.45)] transition duration-150 hover:brightness-110 active:scale-[0.98]"
          >
            <Zap className="size-3.5" aria-hidden="true" />
            Buy Now
          </button>
        </div>

        {/* Action row 2: Chat Seller + WhatsApp + Quick view */}
        <div className="mt-1.5 flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => (onContactSeller ? onContactSeller(product) : onSelect(product))}
            className="inline-flex h-8 flex-1 items-center justify-center gap-1 whitespace-nowrap rounded-xl border border-emerald-200/90 bg-emerald-50/80 px-2 text-[11px] font-semibold text-emerald-700 transition duration-150 hover:bg-emerald-100"
          >
            <MessageCircle className="size-3" aria-hidden="true" />
            {product.wholesale ? 'Request Quote' : 'Ask Seller'}
          </button>
          <a
            href={whatsappUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={`Ask about ${product.title} on WhatsApp`}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-emerald-200/90 bg-white text-emerald-600 transition duration-150 hover:bg-emerald-50"
          >
            <MessageCircle className="size-3.5" aria-hidden="true" />
          </a>
          <button
            type="button"
            onClick={() => onSelect(product)}
            aria-label={`Quick view ${product.title}`}
            className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-slate-200 bg-white text-slate-500 transition duration-150 hover:border-brand-royal/30 hover:bg-slate-50 hover:text-brand-royal"
          >
            <Eye className="size-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </article>
  );
}
