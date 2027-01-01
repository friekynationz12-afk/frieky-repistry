import { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { CheckCircle2, Minus, Plus, ShoppingBag, Tag, Trash2, Truck, X } from 'lucide-react';
import { formatUgx, SUBSCRIPTION_PAY_PHONE_DISPLAY, TONE_CLASSES } from '../data/catalog';
import {
  computeDeliveryFee,
  DEFAULT_DELIVERY_SETTINGS,
} from '../data/deliveryZones';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { sendOrderPlacedEmail } from '../lib/emailClient';
import {
  evaluatePromoCode,
  lookupPromoCode,
  normalizePromoCode,
} from '../lib/promoCodes';
import { LIMITS, normalizeUgPhone, VALIDATION_PATTERNS } from '../lib/validation';
import type {
  CartItem,
  DeliveryZonesSettings,
  OrderPaymentMethod,
  PlatformConfig,
  Product,
  PromoCode,
} from '../types/marketplace';
import { PageGuideBanner } from './PageGuideBanner';

interface CartViewProps {
  user: User | null;
  cart: CartItem[];
  products: Product[];
  deliverySettings?: DeliveryZonesSettings | null;
  platformConfig?: PlatformConfig | null;
  isAdmin?: boolean;
  onSignIn: () => Promise<void>;
  onUpdateQty: (productId: string, qty: number, variantLabel?: string) => void;
  onRemove: (productId: string, variantLabel?: string) => void;
  onClearCart: () => void;
  onBrowse: () => void;
  onViewOrders?: () => void;
}

export function CartView({
  user,
  cart,
  products,
  deliverySettings,
  platformConfig,
  isAdmin,
  onSignIn,
  onUpdateQty,
  onRemove,
  onClearCart,
  onBrowse,
  onViewOrders,
}: CartViewProps) {
  const effectiveDelivery = deliverySettings?.zones?.length
    ? deliverySettings
    : DEFAULT_DELIVERY_SETTINGS;
  const activeZones = effectiveDelivery.zones.filter((z) => z.active);
  const freeThreshold = effectiveDelivery.freeThresholdUgx ?? 300000;

  const [placedOrder, setPlacedOrder] = useState<{
    orderNumber: string;
    totalUgx: number;
    paymentMethod: OrderPaymentMethod;
  } | null>(null);
  const [buyerName, setBuyerName] = useState(user?.displayName || '');
  const [buyerPhone, setBuyerPhone] = useState('');
  const [buyerEmail, setBuyerEmail] = useState(user?.email || '');
  const [deliveryZoneId, setDeliveryZoneId] = useState<string>(
    activeZones.find((z) => z.id === 'kampala')?.id || activeZones[0]?.id || 'pickup',
  );
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<OrderPaymentMethod>('mobile_money');
  const [promoInput, setPromoInput] = useState('');
  const [appliedPromo, setAppliedPromo] = useState<PromoCode | null>(null);
  const [promoBusy, setPromoBusy] = useState(false);
  const [promoMsg, setPromoMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (activeZones.length > 0 && !activeZones.some((z) => z.id === deliveryZoneId)) {
      setDeliveryZoneId(activeZones[0].id);
    }
  }, [activeZones, deliveryZoneId]);

  const lineItems = cart
    .map((item) => {
      const product = products.find((p) => p.id === item.productId);
      if (!product) return null;
      const unitPrice = Math.max(100, product.priceUgx + (item.priceDeltaUgx || 0));
      return { ...item, product, unitPrice };
    })
    .filter(
      (x): x is CartItem & { product: Product; unitPrice: number } => x !== null,
    );

  const subtotal = lineItems.reduce((sum, li) => sum + li.unitPrice * li.quantity, 0);
  const selectedZone = activeZones.find((z) => z.id === deliveryZoneId) || activeZones[0];
  const baseDeliveryFee = computeDeliveryFee(subtotal, selectedZone, freeThreshold);

  const promoEval = appliedPromo ? evaluatePromoCode(appliedPromo, subtotal) : null;
  const discountUgx = promoEval?.valid ? promoEval.discountUgx : 0;
  const deliveryFee = promoEval?.valid && promoEval.freeDelivery ? 0 : baseDeliveryFee;
  const total = Math.max(0, subtotal - discountUgx + deliveryFee);

  const maintenanceBlocked = Boolean(platformConfig?.maintenanceMode && !isAdmin);

  const handleApplyPromo = async () => {
    const code = normalizePromoCode(promoInput);
    if (!code) {
      setPromoMsg({ ok: false, text: 'Enter a promo code first.' });
      return;
    }
    setPromoBusy(true);
    setPromoMsg(null);
    try {
      const promo = await lookupPromoCode(code);
      const res = evaluatePromoCode(promo, subtotal);
      if (!res.valid || !promo) {
        setAppliedPromo(null);
        setPromoMsg({ ok: false, text: res.reason || 'Invalid promo code.' });
      } else {
        setAppliedPromo(promo);
        setPromoInput(promo.code);
        setPromoMsg({
          ok: true,
          text: res.freeDelivery
            ? `${promo.code} applied — Free delivery!`
            : `${promo.code} applied — Saving ${formatUgx(res.discountUgx)}!`,
        });
      }
    } catch {
      setAppliedPromo(null);
      setPromoMsg({ ok: false, text: 'Could not verify promo code right now.' });
    } finally {
      setPromoBusy(false);
    }
  };

  if (placedOrder) {
    return (
      <div className="mx-auto max-w-xl px-4 py-12 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-emerald-50 text-emerald-600">
          <CheckCircle2 className="size-8" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-extrabold text-slate-900">
          Order {placedOrder.orderNumber} placed
        </h1>
        <p className="mt-2 text-sm text-slate-600 tabular-nums">
          Total: <strong>{formatUgx(placedOrder.totalUgx)}</strong>.{' '}
          {placedOrder.paymentMethod === 'mobile_money'
            ? `Send Mobile Money payment to ${SUBSCRIPTION_PAY_PHONE_DISPLAY} and our team will confirm and dispatch your order.`
            : 'Our team will confirm delivery details shortly for Cash on Delivery.'}
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-2.5">
          {onViewOrders && (
            <button
              type="button"
              onClick={() => {
                setPlacedOrder(null);
                onViewOrders();
              }}
              className="h-11 rounded-xl bg-brand-orange px-6 text-sm font-bold text-white transition hover:bg-brand-orange-dark"
            >
              Track my order
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setPlacedOrder(null);
              onBrowse();
            }}
            className="h-11 rounded-xl bg-brand px-6 text-sm font-bold text-white transition hover:bg-brand-light"
          >
            Continue shopping
          </button>
        </div>
      </div>
    );
  }

  if (lineItems.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-14 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-slate-100 text-slate-400">
          <ShoppingBag className="size-7" />
        </div>
        <h1 className="mt-4 font-display text-xl font-bold text-slate-900">Your cart is empty</h1>
        <p className="mt-1.5 text-sm text-slate-500">
          Add electronics, fashion, groceries, or wholesale items in UGX to get started.
        </p>
        <button
          type="button"
          onClick={onBrowse}
          className="mt-5 h-11 rounded-xl bg-brand-orange px-6 text-sm font-bold text-white transition hover:bg-brand-orange-dark"
        >
          Browse products
        </button>
      </div>
    );
  }

  const handleCheckout = async () => {
    if (maintenanceBlocked) {
      setError(platformConfig?.maintenanceMessage || 'Checkout is temporarily paused for maintenance.');
      return;
    }
    if (!user) {
      await onSignIn();
      return;
    }

    const nameTrim = buyerName.trim();
    const phoneNorm = normalizeUgPhone(buyerPhone);
    const emailTrim = (buyerEmail || user?.email || '').trim().slice(0, 160);
    const addrTrim = deliveryAddress.trim();

    if (nameTrim.length < LIMITS.buyerName.min || nameTrim.length > LIMITS.buyerName.max) {
      setError('Enter your full name (at least 2 characters).');
      return;
    }
    if (!VALIDATION_PATTERNS.ugPhone.test(phoneNorm)) {
      setError('Enter a valid Ugandan phone number (e.g. 0772123456 or +256772123456).');
      return;
    }
    if (emailTrim && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailTrim)) {
      setError('Enter a valid email address for order confirmation, or leave it blank.');
      return;
    }
    if (addrTrim.length < LIMITS.deliveryAddress.min || addrTrim.length > LIMITS.deliveryAddress.max) {
      setError('Enter your delivery area, street, or landmark.');
      return;
    }
    const overStock = lineItems.find((li) => li.product.stockQty >= 0 && li.quantity > li.product.stockQty);
    if (overStock) {
      setError(`Only ${overStock.product.stockQty} unit(s) of ${overStock.product.title} available in stock.`);
      return;
    }

    setError('');
    setSubmitting(true);

    const orderNumber = `KM-${Math.floor(100000 + Math.random() * 900000)}`;
    const itemCount = Math.min(
      1000,
      lineItems.reduce((sum, li) => sum + li.quantity, 0),
    );
    const itemsSummary = lineItems
      .map(
        (li) =>
          `${li.product.title}${li.variantLabel ? ` [${li.variantLabel}]` : ''} x${li.quantity} (${formatUgx(li.unitPrice * li.quantity)})`,
      )
      .join(', ')
      .slice(0, LIMITS.itemsSummary.max);
    const sellerNames = Array.from(new Set(lineItems.map((li) => li.product.sellerShopName)))
      .join(', ')
      .slice(0, LIMITS.sellerNames.max);
    const sellerIds = Array.from(
      new Set(
        lineItems
          .map((li) => li.product.ownerId)
          .filter((id): id is string => Boolean(id && /^[a-zA-Z0-9_\-]+$/.test(id))),
      ),
    ).slice(0, 20);

    try {
      const orderPayload: Record<string, unknown> = {
        orderNumber,
        buyerId: user.uid,
        buyerName: nameTrim,
        buyerPhone: phoneNorm,
        buyerEmail: emailTrim,
        deliveryAddress: addrTrim,
        deliveryZone: (selectedZone?.label || 'Kampala Metro').slice(0, 80),
        paymentMethod,
        itemsSummary,
        itemCount,
        sellerNames: sellerNames || 'Kisakye Digital Gadgets',
        sellerIds,
        subtotalUgx: Math.round(subtotal),
        deliveryFeeUgx: Math.round(deliveryFee),
        totalUgx: Math.round(total),
        status: 'pending',
        adminNote: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      if (appliedPromo && promoEval?.valid) {
        orderPayload.promoCode = appliedPromo.code;
        orderPayload.discountUgx = Math.round(discountUgx);
      }

      await addDoc(collection(db, 'orders'), orderPayload);

      const firstProd = lineItems[0]?.product;
      const firstImg = firstProd?.images?.find((u) => u.startsWith('https://')) || '';
      void sendOrderPlacedEmail({
        orderNumber,
        buyerName: nameTrim,
        productName: firstProd?.title || '',
        productImage: firstImg,
        itemsSummary,
        itemCount,
        subtotalUgx: Math.round(subtotal),
        deliveryFeeUgx: Math.round(deliveryFee),
        totalUgx: Math.round(total),
        deliveryAddress: `${selectedZone ? `${selectedZone.label} — ` : ''}${addrTrim}`,
        paymentMethod,
        sellerNames: sellerNames || 'Kisakye Digital Gadgets',
      }).catch(() => {});

      setPlacedOrder({ orderNumber, totalUgx: total, paymentMethod });
      setAppliedPromo(null);
      setPromoInput('');
      setPromoMsg(null);
      onClearCart();
    } catch (err) {
      setError('Could not place your order right now. Please try again.');
      handleFirestoreError(err, OperationType.CREATE, 'orders');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:px-6 sm:py-8">
      <h1 className="font-display text-2xl font-extrabold text-slate-900">
        Shopping cart ({lineItems.reduce((n, l) => n + l.quantity, 0)})
      </h1>

      {maintenanceBlocked && (
        <div className="mt-4 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
          <p className="font-bold">Checkout temporarily paused</p>
          <p className="mt-0.5">{platformConfig?.maintenanceMessage}</p>
        </div>
      )}

      <PageGuideBanner
        id="cart"
        className="mt-4"
        tone="emerald"
        title="How checkout & delivery work"
        description="Choose your Uganda delivery zone, apply any promo code, and place your order in seconds."
        steps={[
          freeThreshold > 0
            ? `Choose Shop Pickup (Free) or district delivery — free delivery on orders of ${formatUgx(freeThreshold)} or more.`
            : 'Choose Shop Pickup (Free) or select your Ugandan delivery zone below.',
          'Have a promo code? Apply it in the summary box for instant discounts or free delivery.',
          `Pay via Mobile Money (${SUBSCRIPTION_PAY_PHONE_DISPLAY}) or Cash on Delivery.`,
        ]}
      />

      <div className="mt-6 grid gap-6 lg:grid-cols-[1.25fr_0.95fr]">
        <div className="space-y-3">
          {lineItems.map(({ product, quantity, variantLabel, unitPrice }) => {
            const key = `${product.id}__${variantLabel || ''}`;
            return (
              <div
                key={key}
                className="flex items-center gap-3 rounded-2xl bg-white p-3.5 ring-1 ring-slate-200"
              >
                <div
                  className={`grid h-20 w-20 shrink-0 place-items-center overflow-hidden rounded-xl bg-gradient-to-br ${
                    TONE_CLASSES[product.tone] || TONE_CLASSES.sky
                  } text-3xl`}
                >
                  {product.images && product.images[0] ? (
                    <img
                      src={product.images[0]}
                      alt={product.title}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    product.emoji
                  )}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-bold text-slate-900">{product.title}</p>
                  <p className="text-xs text-slate-500">
                    {product.sellerShopName}
                    {variantLabel ? ` · ${variantLabel}` : ''}
                  </p>
                  <p className="mt-1 text-sm font-extrabold text-brand tabular-nums">
                    {formatUgx(unitPrice)}
                  </p>
                </div>
                <div className="flex flex-col items-end gap-2">
                  <button
                    type="button"
                    onClick={() => onRemove(product.id, variantLabel)}
                    aria-label={`Remove ${product.title}`}
                    className="text-slate-400 transition hover:text-rose-600"
                  >
                    <Trash2 className="size-4" />
                  </button>
                  <div className="flex items-center gap-1.5 rounded-lg bg-slate-100 p-0.5">
                    <button
                      type="button"
                      aria-label="Decrease quantity"
                      onClick={() => onUpdateQty(product.id, quantity - 1, variantLabel)}
                      className="grid h-7 w-7 place-items-center rounded-md bg-white text-slate-700"
                    >
                      <Minus className="size-3.5" />
                    </button>
                    <span className="min-w-[1.5rem] text-center text-xs font-bold tabular-nums">
                      {quantity}
                    </span>
                    <button
                      type="button"
                      aria-label="Increase quantity"
                      disabled={product.stockQty > 0 && quantity >= product.stockQty}
                      onClick={() => onUpdateQty(product.id, quantity + 1, variantLabel)}
                      className="grid h-7 w-7 place-items-center rounded-md bg-white text-slate-700 disabled:opacity-40"
                    >
                      <Plus className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="h-fit rounded-3xl bg-white p-5 ring-1 ring-slate-200">
          <h2 className="font-display text-base font-bold text-slate-900">Delivery summary</h2>

          {/* Uganda Delivery Zone selector */}
          <div className="mt-3">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Truck className="size-3.5 text-brand-royal" aria-hidden="true" />
              Uganda Delivery Zone
            </label>
            <select
              value={deliveryZoneId}
              onChange={(e) => setDeliveryZoneId(e.target.value)}
              className="mt-1 h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-800 outline-none focus:border-brand"
            >
              {activeZones.map((zone) => {
                const effFee = computeDeliveryFee(subtotal, zone, freeThreshold);
                return (
                  <option key={zone.id} value={zone.id}>
                    {zone.label} — {effFee === 0 ? 'Free' : formatUgx(effFee)} ({zone.eta})
                  </option>
                );
              })}
            </select>
            {selectedZone && (
              <p className="mt-1 text-[11px] text-slate-500">
                {selectedZone.districts} · ETA {selectedZone.eta}
              </p>
            )}
          </div>

          {/* Promo / Coupon code */}
          <div className="mt-3 border-t border-slate-100 pt-3">
            <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
              <Tag className="size-3.5 text-brand-orange" aria-hidden="true" />
              Promo / Coupon Code
            </label>
            <div className="mt-1 flex gap-2">
              <input
                type="text"
                value={promoInput}
                onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                placeholder="e.g. WELCOME10"
                className="h-9 flex-1 rounded-xl border border-slate-200 px-3 font-mono text-xs uppercase outline-none focus:border-brand"
              />
              {appliedPromo ? (
                <button
                  type="button"
                  onClick={() => {
                    setAppliedPromo(null);
                    setPromoInput('');
                    setPromoMsg(null);
                  }}
                  className="inline-flex h-9 items-center gap-1 rounded-xl border border-slate-200 px-3 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                >
                  <X className="size-3.5" /> Remove
                </button>
              ) : (
                <button
                  type="button"
                  disabled={promoBusy}
                  onClick={() => void handleApplyPromo()}
                  className="h-9 rounded-xl bg-slate-900 px-3.5 text-xs font-bold text-white transition hover:bg-slate-800 disabled:opacity-50"
                >
                  {promoBusy ? 'Checking…' : 'Apply'}
                </button>
              )}
            </div>
            {promoMsg && (
              <p className={`mt-1 text-[11px] font-medium ${promoMsg.ok ? 'text-emerald-700' : 'text-rose-600'}`}>
                {promoMsg.text}
              </p>
            )}
          </div>

          <div className="mt-3 space-y-2 border-y border-slate-100 py-3 text-sm">
            <div className="flex justify-between text-slate-600">
              <span>Subtotal</span>
              <span className="font-semibold text-slate-900 tabular-nums">{formatUgx(subtotal)}</span>
            </div>
            {discountUgx > 0 && (
              <div className="flex justify-between text-emerald-700">
                <span>Discount ({appliedPromo?.code})</span>
                <span className="font-semibold tabular-nums">-{formatUgx(discountUgx)}</span>
              </div>
            )}
            <div className="flex justify-between text-slate-600">
              <span>Delivery</span>
              <span className="font-semibold text-slate-900 tabular-nums">
                {deliveryFee === 0 ? 'Free' : formatUgx(deliveryFee)}
              </span>
            </div>
            <div className="flex justify-between pt-2 text-base font-extrabold text-brand">
              <span>Total</span>
              <span className="tabular-nums">{formatUgx(total)}</span>
            </div>
          </div>

          <div className="mt-4 space-y-2.5">
            <input
              type="text"
              value={buyerName}
              onChange={(e) => setBuyerName(e.target.value)}
              placeholder="Your full name"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand"
            />
            <input
              type="tel"
              value={buyerPhone}
              onChange={(e) => setBuyerPhone(e.target.value)}
              placeholder="Phone (e.g. 0772123456)"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm tabular-nums outline-none focus:border-brand"
            />
            <input
              type="email"
              value={buyerEmail}
              onChange={(e) => setBuyerEmail(e.target.value)}
              placeholder="Email for order confirmation"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand"
            />
            <input
              type="text"
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Street, building, or landmark"
              className="h-10 w-full rounded-xl border border-slate-200 px-3 text-sm outline-none focus:border-brand"
            />

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => setPaymentMethod('mobile_money')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  paymentMethod === 'mobile_money'
                    ? 'border-brand bg-brand/5 text-brand'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                Mobile Money
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('cash_on_delivery')}
                className={`rounded-xl border px-3 py-2 text-xs font-semibold transition ${
                  paymentMethod === 'cash_on_delivery'
                    ? 'border-brand bg-brand/5 text-brand'
                    : 'border-slate-200 text-slate-600'
                }`}
              >
                Cash on Delivery
              </button>
            </div>
            {paymentMethod === 'mobile_money' && (
              <p className="rounded-xl bg-slate-50 px-3 py-2 text-[11px] text-slate-600 tabular-nums">
                Mobile Money number: <strong>{SUBSCRIPTION_PAY_PHONE_DISPLAY}</strong>
              </p>
            )}

            {error && <p className="text-xs text-rose-600">{error}</p>}
          </div>

          <button
            type="button"
            disabled={submitting || maintenanceBlocked}
            onClick={() => void handleCheckout()}
            className="mt-4 h-12 w-full rounded-xl bg-brand-orange text-sm font-bold text-white transition hover:bg-brand-orange-dark disabled:opacity-60"
          >
            {maintenanceBlocked
              ? 'Checkout paused for maintenance'
              : !user
              ? 'Sign in with Google to place order'
              : submitting
              ? 'Placing order…'
              : `Place order · ${formatUgx(total)}`}
          </button>
          {freeThreshold > 0 && (
            <p className="mt-2 text-center text-[11px] text-slate-400">
              Free delivery on orders of {formatUgx(freeThreshold)} or more
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
