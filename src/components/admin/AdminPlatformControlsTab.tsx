import { useEffect, useState } from 'react';
import { doc, getDoc, serverTimestamp, setDoc } from 'firebase/firestore';
import { History, RefreshCw, Save, Server, ShieldAlert } from 'lucide-react';
import { DEFAULT_PLATFORM_CONFIG } from '../../data/deliveryZones';
import { fetchRecentAuditLogs, logAdminAction } from '../../lib/auditLog';
import { getApiBaseUrl, isStaticFrontendOnly } from '../../lib/apiBase';
import { db } from '../../lib/firebase';
import type { AuditLogEntry, PlatformConfig } from '../../types/marketplace';

interface AdminPlatformControlsTabProps {
  onFeedback: (msg: string) => void;
  onChanged: () => void;
}

export function AdminPlatformControlsTab({
  onFeedback,
  onChanged,
}: AdminPlatformControlsTabProps) {
  const [config, setConfig] = useState<PlatformConfig>(DEFAULT_PLATFORM_CONFIG);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [logs, setLogs] = useState<AuditLogEntry[]>([]);
  const [logsLoading, setLogsLoading] = useState(true);

  const apiBase = getApiBaseUrl();
  const staticOnly = isStaticFrontendOnly();

  const loadLogs = async () => {
    setLogsLoading(true);
    try {
      setLogs(await fetchRecentAuditLogs(40));
    } catch {
      setLogs([]);
    } finally {
      setLogsLoading(false);
    }
  };

  useEffect(() => {
    let alive = true;
    const load = async () => {
      try {
        const snap = await getDoc(doc(db, 'settings', 'platform'));
        if (!alive) return;
        if (snap.exists()) {
          setConfig({ ...DEFAULT_PLATFORM_CONFIG, ...(snap.data() as PlatformConfig) });
        }
      } catch {
        // Use defaults
      } finally {
        if (alive) setLoading(false);
      }
    };
    void load();
    void loadLogs();
    return () => {
      alive = false;
    };
  }, []);

  const handleSave = async () => {
    setSaving(true);
    try {
      await setDoc(doc(db, 'settings', 'platform'), {
        maintenanceMode: Boolean(config.maintenanceMode),
        maintenanceMessage: config.maintenanceMessage.trim().slice(0, 300),
        sellerRegistrationOpen: Boolean(config.sellerRegistrationOpen),
        heroHeadline: config.heroHeadline.trim().slice(0, 120),
        heroSubheadline: config.heroSubheadline.trim().slice(0, 240),
        supportPhone: config.supportPhone.trim().slice(0, 30),
        updatedAt: serverTimestamp(),
      });
      await logAdminAction(
        'Updated platform controls',
        'settings',
        'platform',
        `maintenance=${config.maintenanceMode}, sellerReg=${config.sellerRegistrationOpen}`,
      );
      onFeedback('Platform controls updated live across Kisakye Market.');
      onChanged();
      await loadLogs();
    } catch {
      onFeedback('Could not save platform controls.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-extrabold text-slate-900">
            Platform Governance Controls
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Master switches for checkout availability, seller onboarding, hero messaging, and audit trail.
          </p>
        </div>
        <button
          type="button"
          disabled={saving || loading}
          onClick={() => void handleSave()}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-brand-royal px-4 text-xs font-bold text-white hover:bg-brand disabled:opacity-50"
        >
          <Save className="size-3.5" />
          {saving ? 'Saving…' : 'Save live controls'}
        </button>
      </div>

      {/* Master Switches */}
      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-4">
          <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
            <ShieldAlert className="size-4 text-brand-orange" aria-hidden="true" />
            Marketplace Gates
          </h3>

          <label className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div>
              <p className="text-xs font-bold text-slate-900">Maintenance Mode</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Pauses new buyer checkouts with a notice banner. Browsing and admin access stay open.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.maintenanceMode}
              onChange={(e) => setConfig((c) => ({ ...c, maintenanceMode: e.target.checked }))}
              className="mt-0.5 h-5 w-5 accent-rose-600"
            />
          </label>

          <div>
            <label className="text-[11px] font-semibold text-slate-600">Maintenance Notice Message</label>
            <textarea
              rows={2}
              maxLength={300}
              value={config.maintenanceMessage}
              onChange={(e) => setConfig((c) => ({ ...c, maintenanceMessage: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand"
            />
          </div>

          <label className="flex items-start justify-between gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
            <div>
              <p className="text-xs font-bold text-slate-900">Allow New Seller Registrations</p>
              <p className="mt-0.5 text-[11px] text-slate-500">
                Toggle off to pause new shop applications while existing verified sellers keep trading.
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.sellerRegistrationOpen}
              onChange={(e) =>
                setConfig((c) => ({ ...c, sellerRegistrationOpen: e.target.checked }))
              }
              className="mt-0.5 h-5 w-5 accent-emerald-600"
            />
          </label>
        </section>

        {/* Live Storefront Hero Editor */}
        <section className="rounded-xl border border-slate-200 bg-white p-5 space-y-3.5">
          <h3 className="font-display text-sm font-bold text-slate-900">
            Live Storefront Hero Copy
          </h3>
          <div>
            <label className="text-[11px] font-semibold text-slate-600">Main Hero Headline</label>
            <input
              type="text"
              maxLength={120}
              value={config.heroHeadline}
              onChange={(e) => setConfig((c) => ({ ...c, heroHeadline: e.target.value }))}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs font-semibold outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-600">Hero Subheadline</label>
            <textarea
              rows={3}
              maxLength={240}
              value={config.heroSubheadline}
              onChange={(e) => setConfig((c) => ({ ...c, heroSubheadline: e.target.value }))}
              className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand"
            />
          </div>
          <div>
            <label className="text-[11px] font-semibold text-slate-600">Support / MoMo Phone Display</label>
            <input
              type="text"
              maxLength={30}
              value={config.supportPhone}
              onChange={(e) => setConfig((c) => ({ ...c, supportPhone: e.target.value }))}
              className="mt-1 h-9 w-full rounded-lg border border-slate-200 px-3 text-xs tabular-nums outline-none focus:border-brand"
            />
          </div>
        </section>
      </div>

      {/* Live Backend API Connection Status */}
      <section className="rounded-xl border border-slate-200 bg-white p-5">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
          <Server className="size-4 text-brand-royal" aria-hidden="true" />
          Backend API Connection (for kisakyemarket.online)
        </h3>
        <p className="mt-1.5 text-xs text-slate-600">
          {staticOnly ? (
            <>
              Currently running in <strong>GitHub Pages static mode</strong> (no backend URL set).
              Storefront, Firestore orders, promo codes, delivery zones, vouchers, seller hub, and
              admin governance all work directly via Firebase. To enable automated Resend emails,
              Ssentezo PIN prompts, Pesapal checkout, and MoMo SMS auto-sync on{' '}
              <strong>kisakyemarket.online</strong>, deploy <code className="rounded bg-slate-100 px-1">server.ts</code>{' '}
              to Cloud Run and set repository variable{' '}
              <code className="rounded bg-slate-100 px-1">VITE_API_BASE_URL</code> in GitHub
              Settings → Secrets and variables → Actions.
            </>
          ) : (
            <>
              Connected API base:{' '}
              <code className="rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[11px]">
                {apiBase || 'Same-origin Express server'}
              </code>
              . Automated emails, payment gateways, and server-side passcode lock are active.
            </>
          )}
        </p>
      </section>

      {/* Immutable Admin Audit Log */}
      <section className="rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3.5">
          <div>
            <h3 className="flex items-center gap-2 font-display text-sm font-bold text-slate-900">
              <History className="size-4 text-slate-500" aria-hidden="true" />
              Immutable Audit Log
            </h3>
            <p className="text-[11px] text-slate-500">
              Append-only record of administrative actions (cannot be edited or deleted).
            </p>
          </div>
          <button
            type="button"
            onClick={() => void loadLogs()}
            className="inline-flex h-8 items-center gap-1 rounded-lg border border-slate-200 px-2.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className={`size-3 ${logsLoading ? 'animate-spin' : ''}`} /> Refresh
          </button>
        </div>

        {logsLoading ? (
          <p className="p-6 text-center text-xs text-slate-500">Loading audit log…</p>
        ) : logs.length === 0 ? (
          <p className="p-6 text-center text-xs text-slate-500">
            No logged governance actions yet. Actions taken inside this command center appear here automatically.
          </p>
        ) : (
          <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
            {logs.map((entry) => {
              const ms = (entry.createdAt as { toMillis?: () => number } | undefined)?.toMillis?.();
              return (
                <div key={entry.id} className="flex flex-wrap items-start justify-between gap-2 px-5 py-3 text-xs">
                  <div className="min-w-0">
                    <p className="font-semibold text-slate-900">
                      {entry.action}{' '}
                      <span className="font-normal text-slate-500">
                        · {entry.targetType}: {entry.targetLabel}
                      </span>
                    </p>
                    {entry.detail && <p className="mt-0.5 text-[11px] text-slate-500">{entry.detail}</p>}
                  </div>
                  <span className="shrink-0 font-mono text-[10.5px] text-slate-400 tabular-nums">
                    {ms ? new Date(ms).toLocaleString('en-UG') : 'Just now'}
                  </span>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
