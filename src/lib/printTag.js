export function printPartTag(part, logoUrl) {
  const qrData = part.product_specs_url
    ? `https://api.qrserver.com/v1/create-qr-code/?size=182x182&data=${encodeURIComponent(part.product_specs_url)}`
    : null

  const cost = part.unit_cost != null ? `$${Number(part.unit_cost).toFixed(2)}` : '—'

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>Part Tag – ${part.part_number}</title>
  <style>
    @page { size: 6.5in 3.9in; margin: 0; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { width: 6.5in; height: 3.9in; font-family: -apple-system, Arial, sans-serif; background: #fff; overflow: hidden; }
    .card { width: 6.5in; height: 3.9in; padding: 0.26in 0.29in; display: flex; flex-direction: column; justify-content: space-between; }
    .header { display: flex; align-items: center; gap: 16px; border-bottom: 2px solid #1F3864; padding-bottom: 10px; margin-bottom: 13px; }
    .header img { height: 47px; width: auto; object-fit: contain; }
    .header-text { font-size: 13px; color: #64748B; line-height: 1.4; }
    .header-text strong { font-size: 15px; color: #1F3864; display: block; }
    .body { display: flex; flex: 1; gap: 18px; align-items: flex-start; }
    .fields { flex: 1; }
    .field { margin-bottom: 10px; }
    .field-label { font-size: 11px; font-weight: 600; color: #64748B; text-transform: uppercase; letter-spacing: 0.04em; margin-bottom: 2px; }
    .field-value { font-size: 17px; font-weight: 500; color: #1E293B; }
    .field-value.large { font-size: 22px; font-weight: 700; color: #1F3864; }
    .qr-section { display: flex; flex-direction: column; align-items: center; gap: 5px; flex-shrink: 0; }
    .qr-section img { width: 143px; height: 143px; }
    .qr-label { font-size: 10px; color: #64748B; text-align: center; }
    .qr-placeholder { width: 143px; height: 143px; border: 2px dashed #CBD5E1; display: flex; align-items: center; justify-content: center; font-size: 12px; color: #94A3B8; text-align: center; border-radius: 5px; }
    .footer { font-size: 10px; color: #94A3B8; text-align: right; margin-top: 8px; border-top: 0.5px solid #E2E8F0; padding-top: 5px; }
    @media print { body { -webkit-print-color-adjust: exact; print-color-adjust: exact; } }
  </style>
</head>
<body>
  <div class="card">
    <div class="header">
      <img src="${logoUrl}" alt="OnCore Aviation" onerror="this.style.display='none'"/>
      <div class="header-text"><strong>OnCore Aviation</strong>Inventory Part Tag</div>
    </div>
    <div class="body">
      <div class="fields">
        <div class="field">
          <div class="field-label">Part Number</div>
          <div class="field-value large">${part.part_number || '—'}</div>
        </div>
        <div class="field">
          <div class="field-label">Description</div>
          <div class="field-value">${part.part_name || '—'}</div>
        </div>
        <div style="display:flex; gap:32px;">
          <div class="field"><div class="field-label">Location</div><div class="field-value">${part.location || '—'}</div></div>
          <div class="field"><div class="field-label">Unit Cost</div><div class="field-value">${cost}</div></div>
          ${part.bin_shelf ? `<div class="field"><div class="field-label">Bin / Shelf</div><div class="field-value">${part.bin_shelf}</div></div>` : ''}
        </div>
      </div>
      <div class="qr-section">
        ${qrData
          ? `<img src="${qrData}" alt="QR Code"/><div class="qr-label">Scan for<br/>product specs</div>`
          : `<div class="qr-placeholder">No specs<br/>URL set</div>`
        }
      </div>
    </div>
    <div class="footer">OnCore Aviation Inventory Management &nbsp;·&nbsp; Printed ${new Date().toLocaleDateString()}</div>
  </div>
</body>
</html>`

  // iOS-compatible print: use a hidden iframe in the current document instead of window.open.
  // window.open() is unreliable on iOS Safari; iframe.contentWindow.print() works correctly.
  const existing = document.getElementById('__oncore_print_iframe')
  if (existing) existing.remove()

  const iframe = document.createElement('iframe')
  iframe.id = '__oncore_print_iframe'
  iframe.setAttribute('style', 'position:fixed;top:0;left:0;width:0;height:0;border:none;opacity:0;pointer-events:none;')
  document.body.appendChild(iframe)

  const doc = iframe.contentDocument || iframe.contentWindow.document
  doc.open()
  doc.write(html)
  doc.close()

  function doPrint() {
    iframe.contentWindow.focus()
    iframe.contentWindow.print()
    window.addEventListener('afterprint', () => iframe.remove(), { once: true })
    // Fallback cleanup in case afterprint doesn't fire (some mobile browsers)
    setTimeout(() => { if (document.contains(iframe)) iframe.remove() }, 30000)
  }

  const imgs = doc.querySelectorAll('img')
  if (imgs.length === 0) {
    doPrint()
    return
  }
  let loaded = 0
  const onLoad = () => { if (++loaded >= imgs.length) doPrint() }
  imgs.forEach(img => {
    if (img.complete) onLoad()
    else { img.onload = onLoad; img.onerror = onLoad }
  })
}
