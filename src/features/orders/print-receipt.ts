import { formatPrice, siteConfig } from '@/lib/config';
import type { Order } from '@/types';

function esc(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export async function printOrderReceipt(order: Order) {
  // Must open in the click turn. Waiting on fetch first makes the browser block it.
  // noopener makes window.open return null, so the receipt can never be written.
  const popup = window.open('', '_blank', 'width=480,height=800');
  if (!popup) {
    throw new Error('Allow pop-ups to print the receipt');
  }

  let name = siteConfig.name;
  let address = siteConfig.address;
  let phone = siteConfig.phone;
  let email = siteConfig.email;
  try {
    const res = await fetch('/api/settings?resource=settings');
    const data = await res.json();
    if (data.settings) {
      name = data.settings.name || name;
      address = data.settings.address || address;
      phone = data.settings.phone || phone;
      email = data.settings.email || email;
    }
  } catch {
    /* use site defaults */
  }

  const lines = order.items
    .map((item) => {
      const tag =
        item.adjustment === 'returned'
          ? 'Returned'
          : item.adjustment === 'comped'
            ? 'Free'
            : '';
      const note = [item.notes, item.adjustmentNote, tag].filter(Boolean).join(' · ');
      return `<tr>
        <td>${item.quantity} × ${esc(item.name)}${item.sizeName ? ` (${esc(item.sizeName)})` : ''}${note ? `<div class="muted">${esc(note)}</div>` : ''}</td>
        <td class="right">${formatPrice(item.subtotal)}</td>
      </tr>`;
    })
    .join('');

  const addressBlock = order.deliveryAddress
    ? `<p>${esc(order.deliveryAddress.label)}: ${esc(order.deliveryAddress.line1)}, ${esc(order.deliveryAddress.city)} ${esc(order.deliveryAddress.postcode)}</p>`
    : '';

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <title>Receipt ${esc(order.orderNumber)}</title>
  <style>
    body { font-family: ui-sans-serif, system-ui, sans-serif; color: #111; margin: 24px; }
    h1 { font-size: 22px; margin: 0; }
    .center { text-align: center; }
    .muted { color: #555; font-size: 12px; }
    table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    td { padding: 6px 0; vertical-align: top; border-bottom: 1px dashed #ddd; }
    .right { text-align: right; white-space: nowrap; }
    .totals td { border: 0; }
    .grand { font-size: 18px; font-weight: 700; }
    @media print { body { margin: 0; } }
  </style>
</head>
<body>
  <div class="center">
    <h1>${esc(name)}</h1>
    <p class="muted">${esc(address)}<br/>${esc(phone)} · ${esc(email)}</p>
    <p><strong>RECEIPT</strong></p>
  </div>
  <p>
    <strong>${esc(order.orderNumber)}</strong><br/>
    ${esc(new Date(order.createdAt).toLocaleString())}<br/>
    ${esc(order.type)}${order.tableNumber ? ` · Table ${esc(order.tableNumber)}` : ''}<br/>
    ${esc(order.customerName)} · ${esc(order.customerPhone)}<br/>
    Payment: ${esc(order.paymentMethod)} (${esc(order.paymentStatus)})
  </p>
  ${addressBlock}
  ${order.notes ? `<p class="muted">Note: ${esc(order.notes)}</p>` : ''}
  <table>${lines}</table>
  <table class="totals">
    <tr><td>Subtotal</td><td class="right">${formatPrice(order.subtotal)}</td></tr>
    <tr><td>Tax</td><td class="right">${formatPrice(order.tax)}</td></tr>
    <tr><td>Delivery</td><td class="right">${formatPrice(order.deliveryFee)}</td></tr>
    <tr><td>Discount</td><td class="right">-${formatPrice(order.discount)}</td></tr>
    <tr class="grand"><td>Total</td><td class="right">${formatPrice(order.total)}</td></tr>
  </table>
  <p class="center muted">Thank you for dining with us.</p>
  <script>window.onload = () => { window.print(); };</script>
</body>
</html>`;

  popup.document.open();
  popup.document.write(html);
  popup.document.close();
}
