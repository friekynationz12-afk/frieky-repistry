import { useEffect, useState, type FormEvent } from 'react';
import { Pause, Play, Plus, Tag, Trash2 } from 'lucide-react';
import { formatUgx } from '../../data/catalog';
import { logAdminAction } from '../../lib/auditLog';
import {
  deletePromoCode,
  listAllPromoCodes,
  normalizePromoCode,
  savePromoCode,
} from '../../lib/promoCodes';
import type { PromoCode, PromoDiscountType } from '../../types/marketplace';

interface AdminPromoCodesTabProps {
  onFeedback: (msg: string) => void;
}

export function AdminPromoCodesTab({ onFeedback }: AdminPromoCodesTabProps) {
  const [promos, setPromos] = useState<PromoCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const [code, setCode] = useState('');
  const [discountType, setDiscountType] = useState<PromoDiscountType>('percent');
  const [discountValue, setDiscountValue] = useState('10');
  const [minOrderUgx, setMinOrderUgx] = useState('50000');
  const [maxDiscountUgx, setMaxDiscountUgx] = useState('50000');
  const [usageLimit, setUsageLimit] = useState('0');
  const [expiresDate, setExpiresDate] = useState('');
  const [note, setNote] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      setPromos(await listAllPromoCodes());
    } catch {
      onFeedback('Could not load promo codes.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    const norm = normalizePromoCode(code);
    if (norm.length < 3) {
      onFeedback('Promo code must be at least 3 letters/numbers (e.g. WELCOME10).');
      return;
    }
    setBusy(true);
    try {
      const expiresAtMs = expiresDate ? new Date(`${expiresDate}T23:59:59`).getTime() : 0;
      await savePromoCode(
        {
          code: norm,
          discountType,
          discountValue: discountType === 'free_delivery' ? 0 : Number(discountValue || 0),
          minOrderUgx: Number(minOrderUgx || 0),
          maxDiscountUgx: discountType === 'percent' ? Number(maxDiscountUgx || 0) : 0,
          active: true,
          usageLimit: Number(usageLimit || 0),
          expiresAtMs: Number.isFinite(expiresAtMs) ? expiresAtMs : 0,
          note: note.trim(),
        },
        0,
        true,
      );
      await logAdminAction(
        'Created promo code',
        'promoCode',
        norm,
        `${discountType} ${discountValue} (min ${formatUgx(Number(minOrderUgx || 0))})`,
      );
      setCode('');
      setNote('');
      setExpiresDate('');
      onFeedback(`Promo code ${norm} created.`);
      await load();
    } catch (err) {
      onFeedback(err instanceof Error ? err.message : 'Failed to create promo code.');
    } finally {
      setBusy(false);
    }
  };

  const handleToggle = async (p: PromoCode) => {
    setBusy(true);
    try {
      await savePromoCode({ ...p, active: !p.active }, p.usedCount, false);
      await logAdminAction(
        p.active ? 'Paused promo code' : 'Activated promo code',
        'promoCode',
        p.code,
      );
      onFeedback(`${p.code} ${p.active ? 'paused' : 'activated'}.`);
      await load();
    } catch {
      onFeedback('Could not update promo code.');
    } finally {
      setBusy(false);
    }
  };

  const handleDelete = async (p: PromoCode) => {
    setBusy(true);
    try {
      await deletePromoCode(p.code);
      await logAdminAction('Deleted promo code', 'promoCode', p.code);
      onFeedback(`Deleted ${p.code}.`);
      await load();
    } catch {
      onFeedback('Could not delete promo code.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div>
        <h2 className="font-display text-xl font-extrabold text-slate-900">
          Buyer Promo &amp; Coupon Codes
        </h2>
        <p className="mt-0.5 text-xs text-slate-500">
          Create percentage discounts, fixed UGX off, or free-delivery codes for checkout.
        </p>
      </div>

      <form
        onSubmit={handleCreate}
        className="grid gap-3 rounded-xl border border-slate-200 bg-white p-5 sm:grid-cols-2 lg:grid-cols-4"
      >
        <div>
          <label className="text-[11px] font-semibold text-slate-600">Code *</label>
          <input
            type="text"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="WELCOME10"
            className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 font-mono text-xs uppercase outline-none focus:border-brand"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-600">Discount Type</label>
          <select
            value={discountType}
            onChange={(e) => setDiscountType(e.target.value as PromoDiscountType)}
            className="mt-1 h-9 w-full rounded-lg border border-slate-200 bg-white px-2.5 text-xs outline-none focus:border-brand"
          >
            <option value="percent">Percentage (% off)</option>
            <option value="fixed">Fixed UGX off</option>
            <option value="free_delivery">Free delivery</option>
          </select>
        </div>
        {discountType !== 'free_delivery' && (
          <div>
            <label className="text-[11px] font-semibold text-slate-600">
              {discountType === 'percent' ? 'Percent (1–90%)' : 'Amount (UGX)'}
            </label>
            <input
              type="number"
              min={1}
              max={discountType === 'percent' ? 90 : 10000000}
              value={discountValue}
              onChange={(e) => setDiscountValue(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs tabular-nums outline-none focus:border-brand"
            />
          </div>
        )}
        <div>
          <label className="text-[11px] font-semibold text-slate-600">Min Order (UGX)</label>
          <input
            type="number"
            min={0}
            value={minOrderUgx}
            onChange={(e) => setMinOrderUgx(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs tabular-nums outline-none focus:border-brand"
          />
        </div>
        {discountType === 'percent' && (
          <div>
            <label className="text-[11px] font-semibold text-slate-600">Max Cap (UGX, 0=none)</label>
            <input
              type="number"
              min={0}
              value={maxDiscountUgx}
              onChange={(e) => setMaxDiscountUgx(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs tabular-nums outline-none focus:border-brand"
            />
          </div>
        )}
        <div>
          <label className="text-[11px] font-semibold text-slate-600">Usage Limit (0=unlimited)</label>
          <input
            type="number"
            min={0}
            value={usageLimit}
            onChange={(e) => setUsageLimit(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs tabular-nums outline-none focus:border-brand"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-600">Expiry Date (optional)</label>
          <input
            type="date"
            value={expiresDate}
            onChange={(e) => setExpiresDate(e.target.value)}
            className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-brand"
          />
        </div>
        <div>
          <label className="text-[11px] font-semibold text-slate-600">Campaign Note</label>
          <input
            type="text"
            maxLength={120}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="e.g. New year sale"
            className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs outline-none focus:border-brand"
          />
        </div>
        <div className="flex items-end">
          <button
            type="submit"
            disabled={busy}
            className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-lg bg-brand-royal px-4 text-xs font-bold text-white transition hover:bg-brand disabled:opacity-50"
          >
            <Plus className="size-3.5" aria-hidden="true" />
            Create promo code
          </button>
        </div>
      </form>

      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        {loading ? (
          <p className="p-6 text-center text-xs text-slate-500">Loading promo codes…</p>
        ) : promos.length === 0 ? (
          <div className="p-8 text-center">
            <Tag className="mx-auto size-7 text-slate-300" aria-hidden="true" />
            <p className="mt-2 text-xs font-semibold text-slate-700">No promo codes yet</p>
            <p className="text-[11px] text-slate-500">
              Create your first checkout discount above (e.g. WELCOME10 or FREEDELIVERY).
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                <tr>
                  <th className="px-4 py-2.5">Code</th>
                  <th className="px-4 py-2.5">Benefit</th>
                  <th className="px-4 py-2.5">Min Order</th>
                  <th className="px-4 py-2.5">Usage</th>
                  <th className="px-4 py-2.5">Status</th>
                  <th className="px-4 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {promos.map((p) => (
                  <tr key={p.code} className="hover:bg-slate-50/60">
                    <td className="px-4 py-3 font-mono font-bold text-slate-900">
                      {p.code}
                      {p.note && <span className="block font-sans text-[10.5px] font-normal text-slate-500">{p.note}</span>}
                    </td>
                    <td className="px-4 py-3 font-semibold text-brand-royal tabular-nums">
                      {p.discountType === 'free_delivery'
                        ? 'Free delivery'
                        : p.discountType === 'fixed'
                        ? `${formatUgx(p.discountValue)} off`
                        : `${p.discountValue}% off`}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-600">
                      {p.minOrderUgx > 0 ? formatUgx(p.minOrderUgx) : 'None'}
                    </td>
                    <td className="px-4 py-3 tabular-nums text-slate-600">
                      {p.usedCount} / {p.usageLimit > 0 ? p.usageLimit : '∞'}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-semibold ${p.active ? 'text-emerald-700' : 'text-amber-700'}`}>
                        {p.active ? 'Active' : 'Paused'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleToggle(p)}
                          title={p.active ? 'Pause' : 'Activate'}
                          className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100"
                        >
                          {p.active ? <Pause className="size-3.5" /> : <Play className="size-3.5" />}
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDelete(p)}
                          title="Delete"
                          className="grid h-8 w-8 place-items-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50"
                        >
                          <Trash2 className="size-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
