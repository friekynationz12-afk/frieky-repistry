import { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Plus, RotateCcw, Save, Trash2, Truck } from 'lucide-react';
import { DEFAULT_DELIVERY_SETTINGS, DEFAULT_DELIVERY_ZONES } from '../../data/deliveryZones';
import { logAdminAction } from '../../lib/auditLog';
import { db } from '../../lib/firebase';
import type { DeliveryZone, DeliveryZonesSettings } from '../../types/marketplace';

interface AdminDeliveryZonesTabProps {
  onFeedback: (msg: string) => void;
  onChanged: () => void;
}

export function AdminDeliveryZonesTab({ onFeedback, onChanged }: AdminDeliveryZonesTabProps) {
  const [freeThresholdUgx, setFreeThresholdUgx] = useState(
    String(DEFAULT_DELIVERY_SETTINGS.freeThresholdUgx),
  );
  const [zones, setZones] = useState<DeliveryZone[]>(DEFAULT_DELIVERY_ZONES);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'deliveryZones'));
        if (!alive) return;
        if (snap.exists()) {
          const data = snap.data() as DeliveryZonesSettings;
          setFreeThresholdUgx(String(data.freeThresholdUgx ?? 300000));
          if (Array.isArray(data.zones) && data.zones.length > 0) {
            setZones(data.zones);
          }
        }
      } catch {
        // Keep defaults
      } finally {
        if (alive) setLoading(false);
      }
    };
    void load();
    return () => {
      alive = false;
    };
  }, []);

  const handleSave = async () => {
    const cleaned = zones
      .map((z, idx) => ({
        id: (z.id || `zone-${idx + 1}`).toLowerCase().replace(/[^a-z0-9_-]/g, '-').slice(0, 40),
        label: z.label.trim().slice(0, 60),
        districts: z.districts.trim().slice(0, 200),
        feeUgx: Math.max(0, Math.min(5000000, Math.round(Number(z.feeUgx || 0)))),
        eta: z.eta.trim().slice(0, 60) || '1–3 days',
        active: Boolean(z.active),
      }))
      .filter((z) => z.label.length >= 2)
      .slice(0, 20);

    if (cleaned.length === 0) {
      onFeedback('Add at least one delivery zone before saving.');
      return;
    }

    setSaving(true);
    try {
      const threshold = Math.max(0, Math.min(50000000, Math.round(Number(freeThresholdUgx || 0))));
      await setDoc(doc(db, 'settings', 'deliveryZones'), {
        freeThresholdUgx: threshold,
        zones: cleaned,
        updatedAt: serverTimestamp(),
      });
      await logAdminAction(
        'Updated delivery zones',
        'settings',
        'deliveryZones',
        `${cleaned.length} zones, free >= UGX ${threshold.toLocaleString('en-US')}`,
      );
      setZones(cleaned);
      onFeedback('Delivery zones & fees saved live to checkout.');
      onChanged();
    } catch {
      onFeedback('Failed to save delivery zones.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return <p className="py-8 text-center text-xs text-slate-500">Loading delivery zones…</p>;
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            Uganda District Delivery Zones
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Control shipping rates, ETAs, and free-delivery threshold across all districts.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => {
              setFreeThresholdUgx(String(DEFAULT_DELIVERY_SETTINGS.freeThresholdUgx));
              setZones(DEFAULT_DELIVERY_ZONES);
            }}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RotateCcw className="size-3.5" /> Reset defaults
          </button>
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSave()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-royal px-4 text-xs font-bold text-white hover:bg-brand disabled:opacity-50"
          >
            <Save className="size-3.5" />
            {saving ? 'Saving…' : 'Save live rates'}
          </button>
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-white p-4">
        <label className="text-xs font-bold text-slate-800">
          Free Delivery Order Threshold (UGX)
        </label>
        <p className="text-[11px] text-slate-500">
          Orders at or above this subtotal get free delivery. Set to 0 to disable free delivery.
        </p>
        <input
          type="number"
          min={0}
          value={freeThresholdUgx}
          onChange={(e) => setFreeThresholdUgx(e.target.value)}
          className="mt-2 h-10 w-full max-w-xs rounded-lg border border-slate-200 px-3 text-sm font-semibold tabular-nums outline-none focus:border-brand"
        />
      </div>

      <div className="space-y-2.5">
        {zones.map((z, idx) => (
          <div
            key={`${z.id}-${idx}`}
            className="grid gap-2.5 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-[1.1fr_1.6fr_0.7fr_0.8fr_auto_auto] sm:items-end"
          >
            <div>
              <label className="text-[10.5px] font-semibold text-slate-500">Zone Label</label>
              <input
                type="text"
                value={z.label}
                onChange={(e) =>
                  setZones((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, label: e.target.value } : row)),
                  )
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs font-semibold outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="text-[10.5px] font-semibold text-slate-500">Districts / Areas</label>
              <input
                type="text"
                value={z.districts}
                onChange={(e) =>
                  setZones((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, districts: e.target.value } : row)),
                  )
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="text-[10.5px] font-semibold text-slate-500">Fee (UGX)</label>
              <input
                type="number"
                min={0}
                value={z.feeUgx}
                onChange={(e) =>
                  setZones((prev) =>
                    prev.map((row, i) =>
                      i === idx ? { ...row, feeUgx: Number(e.target.value || 0) } : row,
                    ),
                  )
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs tabular-nums outline-none focus:border-brand"
              />
            </div>
            <div>
              <label className="text-[10.5px] font-semibold text-slate-500">ETA</label>
              <input
                type="text"
                value={z.eta}
                onChange={(e) =>
                  setZones((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, eta: e.target.value } : row)),
                  )
                }
                className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-2.5 text-xs outline-none focus:border-brand"
              />
            </div>
            <label className="flex h-9 items-center gap-1.5 text-xs font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={z.active}
                onChange={(e) =>
                  setZones((prev) =>
                    prev.map((row, i) => (i === idx ? { ...row, active: e.target.checked } : row)),
                  )
                }
                className="h-4 w-4 accent-brand-royal"
              />
              On
            </label>
            <button
              type="button"
              disabled={zones.length <= 1}
              onClick={() => setZones((prev) => prev.filter((_, i) => i !== idx))}
              aria-label="Remove zone"
              className="grid h-9 w-9 place-items-center rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 disabled:opacity-30"
            >
              <Trash2 className="size-3.5" />
            </button>
          </div>
        ))}
      </div>

      <button
        type="button"
        disabled={zones.length >= 20}
        onClick={() =>
          setZones((prev) => [
            ...prev,
            {
              id: `zone-${Date.now()}`,
              label: 'New Zone',
              districts: 'Enter districts',
              feeUgx: 15000,
              eta: '1–3 business days',
              active: true,
            },
          ])
        }
        className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-dashed border-slate-300 bg-white px-4 text-xs font-semibold text-slate-700 hover:border-brand-royal hover:text-brand-royal"
      >
        <Plus className="size-3.5" />
        <Truck className="size-3.5" />
        Add delivery zone
      </button>
    </div>
  );
}
