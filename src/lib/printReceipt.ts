import { formatUgx, SUBSCRIPTION_PAY_PHONE_DISPLAY } from '../data/catalog';
import type { Order } from '../types/marketplace';

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatDate(value: unknown): string {
  const ms = (value as { toMillis?: () => number } | undefined)?.toMillis?.();
  if (!ms) return new Date().toLocaleDateString('en-UG', { day: 'numeric', month: 'short', year: 'numeric' });
  return new Date(ms).toLocaleString('en-UG', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * Renders a branded Kisakye Market receipt into a hidden iframe and triggers print / Save as PDF.
 * Works inside sandboxed iframes without calling window.open().
 */
export function printOrderReceipt(order: Order): void {
  const discount = order.discountUgx && order.discountUgx > 0 ? order.discountUgx : 0;
  const paymentLabel =
    order.paymentMethod === 'mobile_money'
      ? `Mobile Money (${SUBSCRIPTION_PAY_PHONE_DISPLAY})`
      : 'Cash on Delivery';

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>Receipt ${escapeHtml(order.orderNumber)} — Kisakye Market</title>
<style>
  * { box-sizing: border-box; }
  body {
    font-family: 'DM Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    margin: 0;
    padding: 28px;
    color: #0f172a;
    background: #ffffff;
  }
  .sheet {
    max-width: 680px;
    margin: 0 auto;
    border: 1px solid #cbd5e1;
    border-radius: 12px;
    overflow: hidden;
  }
  .head {
    background: #073b74;
    color: #ffffff;
    padding: 24px 28px;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    gap: 16px;
  }
  .brand { font-size: 20px; font-weight: 800; letter-spacing: -0.02em; margin: 0; }
  .tagline { font-size: 11px; color: #fdba74; font-weight: 700; margin: 4px 0 0; letter-spacing: 0.06em; }
  .ref { text-align: right; font-size: 12px; color: #dbeafe; }
  .ref strong { display: block; font-size: 16px; color: #ffffff; font-variant-numeric: tabular-nums; }
  .body { padding: 24px 28px; }
  .grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 20px;
    padding-bottom: 18px;
    border-bottom: 1px solid #e2e8f0;
  }
  .label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: #64748b; margin: 0 0 4px; }
  .value { font-size: 13px; color: #0f172a; margin: 0 0 3px; }
  .items { padding: 18px 0; border-bottom: 1px solid #e2e8f0; }
  .items-box {
    background: #f8fafc;
    border: 1px solid #e2e8f0;
    border-radius: 8px;
    padding: 12px 14px;
    font-size: 13px;
    line-height: 1.5;
  }
  .totals { margin-top: 18px; margin-left: auto; max-width: 280px; font-size: 13px; }
  .row { display: flex; justify-content: space-between; padding: 5px 0; font-variant-numeric: tabular-nums; }
  .row.discount { color: #059669; font-weight: 600; }
  .row.grand {
    margin-top: 6px;
    padding-top: 10px;
    border-top: 2px solid #073b74;
    font-size: 16px;
    font-weight: 800;
    color: #073b74;
  }
  .status {
    display: inline-block;
    margin-top: 4px;
    padding: 2px 8px;
    border-radius: 6px;
    font-size: 11px;
    font-weight: 700;
    text-transform: uppercase;
    background: #f1f5f9;
    color: #073b74;
    border: 1px solid #cbd5e1;
  }
  .foot {
    padding: 16px 28px;
    background: #f8fafc;
    border-top: 1px solid #e2e8f0;
    font-size: 11px;
    color: #64748b;
    display: flex;
    justify-content: space-between;
    gap: 12px;
  }
  @media print {
    body { padding: 0; }
    .sheet { border: none; border-radius: 0; }
  }
</style>
</head>
<body>
  <div class="sheet">
    <div class="head">
      <div>
        <h1 class="brand">KISAKYE MARKET</h1>
        <p class="tagline">BUY SMART. SELL MORE. · UGANDA</p>
      </div>
      <div class="ref">
        Order Receipt
        <strong>${escapeHtml(order.orderNumber)}</strong>
        ${escapeHtml(formatDate(order.createdAt))}
      </div>
    </div>
    <div class="body">
      <div class="grid">
        <div>
          <p class="label">Customer</p>
          <p class="value"><strong>${escapeHtml(order.buyerName)}</strong></p>
          <p class="value">${escapeHtml(order.buyerPhone)}</p>
          ${order.buyerEmail ? `<p class="value">${escapeHtml(order.buyerEmail)}</p>` : ''}
          <p class="value">${escapeHtml(order.deliveryAddress)}</p>
          ${order.deliveryZone ? `<p class="value" style="color:#475569">Zone: ${escapeHtml(order.deliveryZone)}</p>` : ''}
        </div>
        <div>
          <p class="label">Order Details</p>
          <p class="value"><strong>Sellers:</strong> ${escapeHtml(order.sellerNames)}</p>
          <p class="value"><strong>Payment:</strong> ${escapeHtml(paymentLabel)}</p>
          <p class="value"><strong>Items:</strong> ${order.itemCount}</p>
          ${order.courierName ? `<p class="value"><strong>Courier:</strong> ${escapeHtml(order.courierName)}</p>` : ''}
          ${order.trackingRef ? `<p class="value"><strong>Tracking:</strong> ${escapeHtml(order.trackingRef)}</p>` : ''}
          <span class="status">${escapeHtml(order.status)}</span>
        </div>
      </div>

      <div class="items">
        <p class="label">Items Ordered</p>
        <div class="items-box">${escapeHtml(order.itemsSummary)}</div>
        ${order.adminNote ? `<p class="value" style="margin-top:10px;color:#92400e"><strong>Note:</strong> ${escapeHtml(order.adminNote)}</p>` : ''}
      </div>

      <div class="totals">
        <div class="row"><span>Subtotal</span><span>${escapeHtml(formatUgx(order.subtotalUgx))}</span></div>
        ${discount > 0 ? `<div class="row discount"><span>Promo ${escapeHtml(order.promoCode || '')}</span><span>-${escapeHtml(formatUgx(discount))}</span></div>` : ''}
        <div class="row"><span>Delivery Fee</span><span>${order.deliveryFeeUgx === 0 ? 'Free' : escapeHtml(formatUgx(order.deliveryFeeUgx))}</span></div>
        <div class="row grand"><span>Total (UGX)</span><span>${escapeHtml(formatUgx(order.totalUgx))}</span></div>
      </div>
    </div>
    <div class="foot">
      <span>Support: ${SUBSCRIPTION_PAY_PHONE_DISPLAY} · friekynationz12@gmail.com</span>
      <span>kisakyemarket.online</span>
    </div>
  </div>
</body>
</html>`;

  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.right = '0';
  iframe.style.bottom = '0';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.setAttribute('aria-hidden', 'true');
  document.body.appendChild(iframe);

  const win = iframe.contentWindow;
  if (!win) {
    document.body.removeChild(iframe);
    return;
  }
  win.document.open();
  win.document.write(html);
  win.document.close();

  window.setTimeout(() => {
    try {
      win.focus();
      win.print();
    } catch {
      // Fallback: silent no-op if browser blocks printing
    }
    window.setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1500);
  }, 250);
}
