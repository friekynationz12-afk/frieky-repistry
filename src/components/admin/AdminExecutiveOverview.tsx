import { useMemo } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Download,
  MapPin,
  Package,
  ShoppingBag,
  Store,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { CATEGORY_MAP, formatUgx, isSellerSubscribed } from '../../data/catalog';
import type {
  CategorySlug,
  Order,
  Product,
  ProductReview,
  SellerProfile,
  SellerSubscription,
  UgandaRegion,
} from '../../types/marketplace';

interface AdminExecutiveOverviewProps {
  sellers: SellerProfile[];
  subscriptions: SellerSubscription[];
  products: Product[];
  orders: Order[];
  reviews: ProductReview[];
  onJump: (tab: string) => void;
  onExportSnapshot: () => void;
}

export function AdminExecutiveOverview({
  sellers,
  subscriptions,
  products,
  orders,
  reviews,
  onJump,
  onExportSnapshot,
}: AdminExecutiveOverviewProps) {
  const analytics = useMemo(() => {
    const validOrders = orders.filter((o) => o.status !== 'cancelled');
    const deliveredOrders = orders.filter((o) => o.status === 'delivered');
    const pendingOrders = orders.filter((o) => o.status === 'pending');
    const pendingSellers = sellers.filter((s) => s.status === 'pending');
    const pendingSubs = subscriptions.filter((s) => s.status === 'pending');
    const activeSubs = sellers.filter((s) => isSellerSubscribed(s));
    const lowStockProducts = products.filter((p) => (p.stockQty ?? 0) <= 5);

    const gmvUgx = validOrders.reduce((sum, o) => sum + (o.totalUgx || 0), 0);
    const subRevenueUgx = subscriptions
      .filter((s) => s.status === 'active' || s.status === 'expired')
      .reduce((sum, s) => sum + (s.amountUgx || 0), 0);
    const discountTotalUgx = validOrders.reduce((sum, o) => sum + (o.discountUgx || 0), 0);
    const avgOrderUgx = validOrders.length > 0 ? Math.round(gmvUgx / validOrders.length) : 0;
    const fulfillmentRate =
      validOrders.length > 0 ? Math.round((deliveredOrders.length / validOrders.length) * 100) : 0;

    // 14-day revenue & order count chart from real Firestore orders
    const days: { label: string; total: number; count: number }[] = [];
    const now = new Date();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const y = d.getFullYear();
      const m = d.getMonth();
      const day = d.getDate();
      const label = d.toLocaleDateString('en-UG', { day: 'numeric', month: 'short' });
      const matching = validOrders.filter((o) => {
        const ms = (o.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.();
        if (!ms) return false;
        const od = new Date(ms);
        return od.getFullYear() === y && od.getMonth() === m && od.getDate() === day;
      });
      days.push({
        label,
        total: matching.reduce((s, o) => s + (o.totalUgx || 0), 0),
        count: matching.length,
      });
    }

    // Category catalog value & listing counts
    const catMap = new Map<CategorySlug, { listings: number; stockValue: number }>();
    for (const p of products) {
      const cur = catMap.get(p.category) || { listings: 0, stockValue: 0 };
      cur.listings += 1;
      cur.stockValue += (p.priceUgx || 0) * Math.max(0, p.stockQty || 0);
      catMap.set(p.category, cur);
    }
    const categoryStats = Array.from(catMap.entries())
      .map(([slug, data]) => ({
        slug,
        label: CATEGORY_MAP[slug]?.label || slug,
        ...data,
      }))
      .sort((a, b) => b.stockValue - a.stockValue)
      .slice(0, 6);

    // Regional seller distribution across Uganda
    const regions: UgandaRegion[] = ['Central', 'Western', 'Eastern', 'Northern'];
    const regionCounts = regions.map((region) => ({
      region,
      count: sellers.filter((s) => s.region === region).length,
    }));

    // Top shops by order volume
    const shopMap = new Map<string, { shop: string; orders: number; gmv: number }>();
    for (const o of validOrders) {
      const names = (o.sellerNames || 'Kisakye Market').split(',').map((s) => s.trim()).filter(Boolean);
      const share = names.length > 0 ? o.totalUgx / names.length : o.totalUgx;
      for (const name of names) {
        const cur = shopMap.get(name) || { shop: name, orders: 0, gmv: 0 };
        cur.orders += 1;
        cur.gmv += share;
        shopMap.set(name, cur);
      }
    }
    const topShops = Array.from(shopMap.values())
      .sort((a, b) => b.gmv - a.gmv)
      .slice(0, 5);

    const avgRating =
      reviews.length > 0
        ? (reviews.reduce((s, r) => s + r.rating, 0) / reviews.length).toFixed(1)
        : '—';

    return {
      validOrders: validOrders.length,
      deliveredCount: deliveredOrders.length,
      pendingOrders: pendingOrders.length,
      pendingSellers: pendingSellers.length,
      pendingSubs: pendingSubs.length,
      activeSubs: activeSubs.length,
      lowStockCount: lowStockProducts.length,
      gmvUgx,
      subRevenueUgx,
      discountTotalUgx,
      avgOrderUgx,
      fulfillmentRate,
      days,
      categoryStats,
      regionCounts,
      topShops,
      avgRating,
    };
  }, [sellers, subscriptions, products, orders, reviews]);

  const maxDayTotal = Math.max(1, ...analytics.days.map((d) => d.total));
  const maxCatVal = Math.max(1, ...analytics.categoryStats.map((c) => c.stockValue));
  const totalSellers = Math.max(1, sellers.length);

  const actionQueue = [
    {
      label: 'Pending Seller Approvals',
      count: analytics.pendingSellers,
      tab: 'sellers',
      icon: Store,
      tone: analytics.pendingSellers > 0 ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-slate-600 bg-slate-50 border-slate-200',
    },
    {
      label: 'Pending Subscription Payments',
      count: analytics.pendingSubs,
      tab: 'subscriptions',
      icon: CreditCard,
      tone: analytics.pendingSubs > 0 ? 'text-amber-700 bg-amber-50 border-amber-200' : 'text-slate-600 bg-slate-50 border-slate-200',
    },
    {
      label: 'Orders Awaiting Confirmation',
      count: analytics.pendingOrders,
      tab: 'orders',
      icon: ShoppingBag,
      tone: analytics.pendingOrders > 0 ? 'text-rose-700 bg-rose-50 border-rose-200' : 'text-slate-600 bg-slate-50 border-slate-200',
    },
    {
      label: 'Low-Stock Listings (≤5)',
      count: analytics.lowStockCount,
      tab: 'products',
      icon: AlertTriangle,
      tone: analytics.lowStockCount > 0 ? 'text-orange-700 bg-orange-50 border-orange-200' : 'text-slate-600 bg-slate-50 border-slate-200',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Executive Header Row */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            Executive Command Overview
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Real-time marketplace metrics across sellers, subscriptions, products, and orders.
          </p>
        </div>
        <button
          type="button"
          onClick={onExportSnapshot}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <Download className="size-3.5" aria-hidden="true" />
          Export full snapshot (.json)
        </button>
      </div>

      {/* Primary KPI Strip */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Gross Merchandise Value</span>
            <TrendingUp className="size-4 text-brand-royal" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-xl font-extrabold text-slate-900 tabular-nums">
            {formatUgx(analytics.gmvUgx)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {analytics.validOrders} active orders · Avg {formatUgx(analytics.avgOrderUgx)}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Subscription Revenue</span>
            <Wallet className="size-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-xl font-extrabold text-emerald-700 tabular-nums">
            {formatUgx(analytics.subRevenueUgx)}
          </p>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {analytics.activeSubs} subscribed shops of {sellers.length}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Fulfillment Rate</span>
            <CheckCircle2 className="size-4 text-brand-royal" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-xl font-extrabold text-slate-900 tabular-nums">
            {analytics.fulfillmentRate}%
          </p>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            {analytics.deliveredCount} delivered · Avg rating {analytics.avgRating}
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>Live Catalog</span>
            <Package className="size-4 text-brand-orange" aria-hidden="true" />
          </div>
          <p className="mt-2 font-display text-xl font-extrabold text-slate-900 tabular-nums">
            {products.filter((p) => p.active).length}
            <span className="ml-1 text-xs font-medium text-slate-400">/ {products.length}</span>
          </p>
          <p className="mt-1 text-[11px] text-slate-500 tabular-nums">
            Promo savings issued: {formatUgx(analytics.discountTotalUgx)}
          </p>
        </div>
      </div>

      {/* Priority Action Queue */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {actionQueue.map(({ label, count, tab, icon: Icon, tone }) => (
          <button
            key={label}
            type="button"
            onClick={() => onJump(tab)}
            className={`flex items-center justify-between gap-2 rounded-xl border p-3.5 text-left transition hover:opacity-90 ${tone}`}
          >
            <div className="min-w-0">
              <p className="truncate text-[11px] font-semibold">{label}</p>
              <p className="mt-0.5 font-display text-xl font-extrabold tabular-nums">{count}</p>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <Icon className="size-4 opacity-80" aria-hidden="true" />
              <ArrowRight className="size-3.5 opacity-60" aria-hidden="true" />
            </div>
          </button>
        ))}
      </div>

      {/* 14-Day GMV Bar Chart */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="font-display text-sm font-bold text-slate-900">
              14-Day Marketplace GMV Trend
            </h3>
            <p className="text-xs text-slate-500">
              Daily order totals in UGX excluding cancelled orders.
            </p>
          </div>
          <span className="font-mono text-[11px] text-slate-500 tabular-nums">
            Peak: {formatUgx(maxDayTotal === 1 ? 0 : maxDayTotal)}
          </span>
        </div>

        <div className="mt-4 flex h-40 items-end gap-1.5 overflow-x-auto pb-1">
          {analytics.days.map((d) => {
            const pct = d.total > 0 ? Math.max(8, Math.round((d.total / maxDayTotal) * 100)) : 2;
            return (
              <div
                key={d.label}
                className="flex min-w-[28px] flex-1 flex-col items-center gap-1.5"
                title={`${d.label}: ${formatUgx(d.total)} (${d.count} order${d.count === 1 ? '' : 's'})`}
              >
                <div className="flex h-28 w-full items-end rounded-md bg-slate-50 p-0.5">
                  <div
                    className={`w-full rounded-sm transition-all ${
                      d.total > 0 ? 'bg-brand-royal' : 'bg-slate-200'
                    }`}
                    style={{ height: `${pct}%` }}
                  />
                </div>
                <span className="text-[10px] font-medium text-slate-500 whitespace-nowrap">
                  {d.label.split(' ')[0]}
                </span>
              </div>
            );
          })}
        </div>
      </section>

      {/* Bottom Analytical Grid */}
      <div className="grid gap-4 lg:grid-cols-3">
        {/* Category Inventory Value */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-bold text-slate-900">
            Inventory Value by Category
          </h3>
          {analytics.categoryStats.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No seller listings yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {analytics.categoryStats.map((c) => {
                const pct = Math.max(4, Math.round((c.stockValue / maxCatVal) * 100));
                return (
                  <div key={c.slug}>
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-semibold text-slate-700">{c.label}</span>
                      <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                        {formatUgx(c.stockValue)} · {c.listings}
                      </span>
                    </div>
                    <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                      <div className="h-full rounded-full bg-brand" style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Regional Presence across Uganda */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="flex items-center gap-1.5 font-display text-sm font-bold text-slate-900">
            <MapPin className="size-4 text-brand-orange" aria-hidden="true" />
            Sellers by Uganda Region
          </h3>
          <div className="mt-4 space-y-3">
            {analytics.regionCounts.map((r) => {
              const pct = Math.round((r.count / totalSellers) * 100);
              return (
                <div key={r.region}>
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700">{r.region} Region</span>
                    <span className="font-mono text-[11px] text-slate-500 tabular-nums">
                      {r.count} shop{r.count === 1 ? '' : 's'} ({pct}%)
                    </span>
                  </div>
                  <div className="mt-1 h-2 overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-emerald-600"
                      style={{ width: `${r.count > 0 ? Math.max(6, pct) : 0}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Top Performing Shops */}
        <section className="rounded-xl border border-slate-200 bg-white p-5">
          <h3 className="font-display text-sm font-bold text-slate-900">
            Top Performing Shops
          </h3>
          {analytics.topShops.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No active orders yet.</p>
          ) : (
            <ul className="mt-3 divide-y divide-slate-100">
              {analytics.topShops.map((shop, idx) => (
                <li key={shop.shop} className="flex items-center justify-between gap-2 py-2.5 text-xs">
                  <div className="min-w-0">
                    <p className="truncate font-semibold text-slate-800">
                      {idx + 1}. {shop.shop}
                    </p>
                    <p className="text-[11px] text-slate-500 tabular-nums">
                      {shop.orders} order{shop.orders === 1 ? '' : 's'}
                    </p>
                  </div>
                  <span className="shrink-0 font-mono text-xs font-bold text-brand-royal tabular-nums">
                    {formatUgx(shop.gmv)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
