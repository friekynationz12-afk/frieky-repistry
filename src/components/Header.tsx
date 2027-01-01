import { useMemo, useState } from 'react';
import {
  Grid3X3,
  Heart,
  HelpCircle,
  Home,
  MessageSquare,
  Package,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  Tag,
  Truck,
  User,
  Users,
  X,
} from 'lucide-react';
import { CATEGORIES, formatUgx } from '../data/catalog';
import type {
  AppView,
  CategorySlug,
  Product,
  SellerProfile,
  StoreAnnouncement,
} from '../types/marketplace';
import { PWAInstallButton } from './PWAInstallButton';

interface HeaderProps {
  view: AppView;
  onNavigate: (view: AppView) => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onSearchSubmit: () => void;
  activeCategory?: CategorySlug | 'all';
  onCategorySelect?: (slug: CategorySlug | 'all') => void;
  filterMode?: 'all' | 'deals' | 'wholesale';
  onFilterModeSelect?: (mode: 'all' | 'deals' | 'wholesale') => void;
  onScrollToSellers?: () => void;
  announcement?: StoreAnnouncement | null;
  products?: Product[];
  onSelectProduct?: (product: Product) => void;
  cartCount: number;
  wishlistCount: number;
  unreadMessages?: number;
  sellerProfile: SellerProfile | null;
  isAdmin: boolean;
  onOpenGuide?: (role?: 'buyer' | 'seller') => void;
}

export function Header({
  view,
  onNavigate,
  searchQuery,
  onSearchChange,
  onSearchSubmit,
  activeCategory = 'all',
  onCategorySelect,
  filterMode = 'all',
  onFilterModeSelect,
  onScrollToSellers,
  announcement,
  products = [],
  onSelectProduct,
  cartCount,
  wishlistCount,
  unreadMessages = 0,
  sellerProfile,
  isAdmin,
  onOpenGuide,
}: HeaderProps) {
  const [searchFocused, setSearchFocused] = useState(false);
  const [promoDismissed, setPromoDismissed] = useState(false);

  const suggestions = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q || q.length < 2) return [];
    return products
      .filter((p) => {
        if (activeCategory !== 'all' && p.category !== activeCategory) return false;
        return `${p.title} ${p.sellerShopName} ${p.category}`.toLowerCase().includes(q);
      })
      .slice(0, 6);
  }, [products, searchQuery, activeCategory]);

  const promoText =
    announcement?.enabled && announcement.message.trim()
      ? announcement.message.trim()
      : 'Free Kampala delivery on orders over UGX 300,000 · Pay securely with MTN & Airtel Mobile Money.';

  const promoBgClass =
    announcement?.enabled && announcement.tone === 'orange'
      ? 'bg-brand-orange'
      : announcement?.enabled && announcement.tone === 'emerald'
      ? 'bg-emerald-700'
      : 'bg-brand-royal';

  const handleWholesaleTab = () => {
    onFilterModeSelect?.('wholesale');
    onCategorySelect?.('all');
    onNavigate('categories');
  };

  const handleRetailTab = () => {
    onFilterModeSelect?.('all');
    onCategorySelect?.('all');
    onNavigate('categories');
  };

  const handleSuppliersTab = () => {
    if (view !== 'home') {
      onNavigate('home');
      window.setTimeout(() => {
        onScrollToSellers?.();
      }, 120);
    } else {
      onScrollToSellers?.();
    }
  };

  return (
    <header className="relative z-40 bg-white shadow-[0_6px_28px_-18px_rgba(7,59,116,0.22)]">
      {/* Slim deep royal-to-navy utility bar (desktop) */}
      <div className="hidden bg-gradient-to-r from-brand via-brand-royal to-brand text-[11.5px] font-medium text-white/95 md:block">
        <div className="mx-auto flex h-8 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6">
          <div className="flex items-center gap-5">
            <button
              type="button"
              onClick={() => onNavigate(sellerProfile ? 'seller-hub' : 'seller-register')}
              className="inline-flex items-center gap-1 whitespace-nowrap transition hover:text-orange-200"
            >
              <Store className="size-3.5" aria-hidden="true" />
              {sellerProfile ? 'Seller Hub' : 'Become a Seller'}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1 whitespace-nowrap transition hover:text-orange-200"
            >
              <Package className="size-3.5" aria-hidden="true" />
              My Orders
            </button>
            <button
              type="button"
              onClick={() => onNavigate('wishlist')}
              className="inline-flex items-center gap-1 whitespace-nowrap transition hover:text-orange-200"
            >
              <Heart className="size-3.5" aria-hidden="true" />
              Wishlist{wishlistCount > 0 ? ` (${wishlistCount})` : ''}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('messages')}
              className="inline-flex items-center gap-1 whitespace-nowrap transition hover:text-orange-200"
            >
              <MessageSquare className="size-3.5" aria-hidden="true" />
              Messages{unreadMessages > 0 ? ` (${unreadMessages})` : ''}
            </button>
            <button
              type="button"
              onClick={() => onNavigate('orders')}
              className="inline-flex items-center gap-1 whitespace-nowrap transition hover:text-orange-200"
            >
              <Truck className="size-3.5" aria-hidden="true" />
              Track Order
            </button>
          </div>

          <div className="flex items-center gap-4">
            {onOpenGuide && (
              <button
                type="button"
                onClick={() => onOpenGuide('buyer')}
                className="inline-flex items-center gap-1 whitespace-nowrap transition hover:text-orange-200"
              >
                <HelpCircle className="size-3.5" aria-hidden="true" />
                How It Works
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin-dashboard')}
                className="whitespace-nowrap font-semibold text-orange-200 transition hover:text-white"
              >
                Admin Console
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate('account')}
              className="inline-flex items-center gap-1 whitespace-nowrap transition hover:text-orange-200"
            >
              <User className="size-3.5" aria-hidden="true" />
              My Account
            </button>
          </div>
        </div>
      </div>

      {/* Main crisp white brand bar */}
      <div className="border-b border-slate-100 bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6">
          {/* Brand wordmark */}
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className="flex shrink-0 items-center gap-2.5 text-left transition hover:opacity-90"
          >
            <img
              src="/assets/aistudio/file_000000002f0481f58c4b74168f9528ee_d3d1ad30.png"
              alt="Kisakye Market logo"
              className="h-9 w-9 shrink-0 rounded-full object-cover shadow-sm ring-2 ring-brand-royal/20 sm:h-10 sm:w-10"
            />
            <span className="font-display text-lg font-extrabold tracking-tight whitespace-nowrap sm:text-[23px]">
              <span className="text-brand-royal">Kisakye</span>{' '}
              <span className="text-brand-orange">Marketplace</span>
            </span>
          </button>

          {/* Right actions */}
          <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
            <div className="hidden sm:block">
              <PWAInstallButton variant="header" />
            </div>

            <button
              type="button"
              onClick={() => onNavigate('cart')}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-800 shadow-xs transition hover:border-brand-royal/40 hover:bg-slate-50 sm:h-10 sm:px-4"
            >
              <ShoppingCart className="size-4 text-brand-orange" aria-hidden="true" />
              <span className="hidden sm:inline">Cart</span>
              <span className="grid min-w-[20px] place-items-center rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white tabular-nums">
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate(sellerProfile ? 'seller-hub' : 'account')}
              className="inline-flex h-9 shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full bg-gradient-to-r from-brand-orange to-brand-orange-dark px-4 text-xs font-bold text-white shadow-[0_6px_16px_-6px_rgba(249,115,22,0.65)] transition hover:brightness-105 active:scale-[0.98] sm:h-10 sm:px-5"
            >
              <User className="size-3.5" aria-hidden="true" />
              <span>{sellerProfile ? 'Seller Hub' : 'My Account'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Slim mobile-only Install App bar */}
      <PWAInstallButton variant="banner" />

      {/* Secondary navigation tab bar */}
      <nav
        aria-label="Storefront navigation"
        className="border-b border-slate-100 bg-white/95 backdrop-blur-md"
      >
        <div className="no-scrollbar mx-auto flex max-w-7xl items-center gap-1.5 overflow-x-auto px-4 py-2 sm:px-6">
          <button
            type="button"
            onClick={() => {
              onCategorySelect?.('all');
              onFilterModeSelect?.('all');
              onNavigate('home');
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              view === 'home'
                ? 'bg-brand-orange text-white shadow-[0_4px_12px_-4px_rgba(249,115,22,0.55)]'
                : 'text-slate-700 hover:bg-slate-100 hover:text-brand-royal'
            }`}
          >
            <Home className="size-3.5" aria-hidden="true" />
            Home
          </button>

          <button
            type="button"
            onClick={handleWholesaleTab}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              view === 'categories' && filterMode === 'wholesale'
                ? 'bg-emerald-700 text-white shadow-[0_4px_12px_-4px_rgba(4,120,87,0.5)]'
                : 'text-slate-700 hover:bg-emerald-50 hover:text-emerald-800'
            }`}
          >
            <Store className="size-3.5" aria-hidden="true" />
            Wholesale
          </button>

          <button
            type="button"
            onClick={handleRetailTab}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              view === 'categories' && filterMode === 'all' && activeCategory === 'all'
                ? 'bg-brand-royal text-white shadow-[0_4px_12px_-4px_rgba(14,82,204,0.5)]'
                : 'text-slate-700 hover:bg-slate-100 hover:text-brand-royal'
            }`}
          >
            <Tag className="size-3.5" aria-hidden="true" />
            Retail
          </button>

          <button
            type="button"
            onClick={() => {
              onFilterModeSelect?.('all');
              onNavigate('categories');
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              view === 'categories' && activeCategory !== 'all'
                ? 'bg-brand-royal text-white shadow-[0_4px_12px_-4px_rgba(14,82,204,0.5)]'
                : 'text-slate-700 hover:bg-slate-100 hover:text-brand-royal'
            }`}
          >
            <Grid3X3 className="size-3.5" aria-hidden="true" />
            Categories
          </button>

          <button
            type="button"
            onClick={() => {
              onCategorySelect?.('all');
              onFilterModeSelect?.('deals');
              onNavigate('categories');
            }}
            className={`inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              view === 'categories' && filterMode === 'deals'
                ? 'bg-brand-orange text-white shadow-[0_4px_12px_-4px_rgba(249,115,22,0.55)]'
                : 'text-slate-700 hover:bg-orange-50 hover:text-brand-orange-dark'
            }`}
          >
            <ShoppingBag className="size-3.5" aria-hidden="true" />
            Special Offers
          </button>

          <button
            type="button"
            onClick={handleSuppliersTab}
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full px-3.5 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 hover:text-brand-royal"
          >
            <Users className="size-3.5" aria-hidden="true" />
            Verified Sellers
          </button>
        </div>
      </nav>

      {/* Slim dismissible royal blue promo announcement strip */}
      {!promoDismissed && (
        <div className={`${promoBgClass} text-white`}>
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-1.5 text-[11.5px] font-medium sm:px-6">
            <p className="truncate">{promoText}</p>
            <div className="flex shrink-0 items-center gap-3">
              <button
                type="button"
                onClick={() => {
                  onCategorySelect?.('all');
                  onFilterModeSelect?.('deals');
                  onNavigate('categories');
                }}
                className="hidden whitespace-nowrap font-semibold underline-offset-2 hover:underline sm:inline"
              >
                View Offers
              </button>
              <button
                type="button"
                aria-label="Dismiss announcement"
                onClick={() => setPromoDismissed(true)}
                className="grid h-5 w-5 place-items-center rounded text-white/80 transition hover:bg-white/15 hover:text-white"
              >
                <X className="size-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Search bar strip */}
      <div className="border-b border-slate-200/90 bg-white">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 sm:px-6">
          <form
            role="search"
            onSubmit={(e) => {
              e.preventDefault();
              setSearchFocused(false);
              onSearchSubmit();
            }}
            className="relative flex min-w-0 flex-1 items-center gap-2"
          >
            <div className="flex h-11 min-w-0 flex-1 items-center overflow-hidden rounded-full border border-slate-200 bg-[#f8fafd] shadow-inner transition focus-within:border-brand-royal focus-within:bg-white focus-within:ring-4 focus-within:ring-brand-royal/10">
              <select
                aria-label="Search category"
                value={activeCategory}
                onChange={(e) => onCategorySelect?.(e.target.value as CategorySlug | 'all')}
                className="hidden h-full max-w-[165px] border-r border-slate-200/80 bg-transparent pl-4 pr-3 text-xs font-semibold text-slate-700 outline-none sm:block"
              >
                <option value="all">All Categories</option>
                {CATEGORIES.map((c) => (
                  <option key={c.slug} value={c.slug}>
                    {c.label}
                  </option>
                ))}
              </select>
              <Search className="ml-4 size-4 shrink-0 text-slate-400 sm:hidden" aria-hidden="true" />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSearchFocused(true)}
                onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search smartphones, electronics, fashion, groceries, wholesale…"
                aria-label="Search products"
                className="h-full min-w-0 flex-1 bg-transparent px-3.5 text-xs text-slate-900 outline-none placeholder:text-slate-400 sm:text-sm"
              />
            </div>
            <button
              type="submit"
              className="h-11 shrink-0 whitespace-nowrap rounded-full bg-gradient-to-r from-brand-orange to-brand-orange-dark px-5 text-xs font-bold text-white shadow-[0_6px_16px_-6px_rgba(249,115,22,0.65)] transition hover:brightness-105 active:scale-95 sm:px-6 sm:text-sm"
            >
              Search
            </button>

            {searchFocused && suggestions.length > 0 && (
              <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-xl bg-white text-slate-900 shadow-xl ring-1 ring-slate-200">
                {suggestions.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onMouseDown={() => {
                      setSearchFocused(false);
                      onSelectProduct?.(p);
                    }}
                    className="flex w-full items-center gap-3 border-b border-slate-100 px-3.5 py-2.5 text-left last:border-b-0 hover:bg-slate-50"
                  >
                    <span className="grid h-9 w-9 shrink-0 place-items-center overflow-hidden rounded-lg bg-slate-100 text-lg">
                      {p.images?.[0] ? (
                        <img
                          src={p.images[0]}
                          alt=""
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        p.emoji
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-xs font-bold text-slate-900">
                        {p.title}
                      </span>
                      <span className="block truncate text-[11px] text-slate-500">
                        {p.sellerShopName} · {p.district}
                      </span>
                    </span>
                    <span className="shrink-0 text-xs font-bold text-brand-royal tabular-nums">
                      {formatUgx(p.priceUgx)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </form>

          {/* Desktop right quick shortcuts matching reference */}
          <div className="hidden shrink-0 items-center gap-3 lg:flex">
            <button
              type="button"
              onClick={() => onNavigate(sellerProfile ? 'seller-hub' : 'seller-register')}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg px-2 text-xs font-semibold text-brand-orange transition hover:bg-orange-50"
            >
              <Store className="size-3.5" aria-hidden="true" />
              Sell from UGX 1,000
            </button>
            <button
              type="button"
              onClick={() => onNavigate('cart')}
              className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 transition hover:bg-slate-50 tabular-nums"
            >
              <ShoppingCart className="size-3.5 text-brand-royal" aria-hidden="true" />
              Cart ({cartCount})
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
