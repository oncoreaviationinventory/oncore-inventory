export function printTransactionReport(rows, startDate, endDate, logoUrl) {
  const fmt = (d) => new Date(d + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
  const dateRange = `${fmt(startDate)} – ${fmt(endDate)}`

  const badgeStyle = (type) => {
    const map = {
      'New Inventory':      'background:#D1FAE5;color:#065F46',
      'Inventory Transfer': 'background:#DBEAFE;color:#1E40AF',
      'Maintenance Use':    'background:#EDE9FE;color:#5B21B6',
      'System Backup':      'background:#F1F5F9;color:#475569',
      'System Restore':     'background:#F1F5F9;color:#475569',
    }
    return map[type] || 'background:#F1F5F9;color:#475569'
  }

  const rows_html = rows.map(r => `
    <tr>
      <td style="font-size:9px;color:#64748B;white-space:nowrap">${r.txn_id || ''}</td>
      <td style="white-space:nowrap">${r.txn_date || ''}</td>
      <td><span style="padding:2px 7px;border-radius:20px;font-size:9px;font-weight:600;${badgeStyle(r.txn_type)}">${r.txn_type}</span></td>
      <td><div style="font-weight:500">${r.part_name || ''}</div><div style="font-size:9px;color:#64748B">${r.part_number || ''}</div></td>
      <td style="text-align:center">${r.qty ?? ''}</td>
      <td>${r.from_location || ''}</td>
      <td>${r.to_location || '—'}</td>
      <td>${r.tail_number || '—'}</td>
      <td style="font-weight:600">${r.logged_by_name || ''}</td>
      <td style="font-size:9px;color:#64748B">${r.maintenance_vendor || '—'}</td>
      <td style="font-size:9px;color:#64748B;max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${r.notes || ''}</td>
    </tr>`).join('')

  const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8"/>
  <title>Parts Transaction Log – ${dateRange}</title>
  <style>
    @page { size: landscape; margin: 0.4in 0.35in; }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: -apple-system, Arial, sans-serif; font-size: 10px; color: #1E293B; background:#fff; }
    .report-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding-bottom: 10px;
      border-bottom: 2px solid #1F3864;
      margin-bottom: 14px;
    }
    .report-header-left { display:flex; align-items:center; gap:14px; }
    .report-header img { height:40px; width:auto; object-fit:contain; }
    .report-title { font-size:15px; font-weight:700; color:#1F3864; }
    .report-subtitle { font-size:10px; color:#64748B; margin-top:2px; }
    .report-meta { text-align:right; font-size:10px; color:#64748B; line-height:1.6; }
    table { width:100%; border-collapse:collapse; font-size:10px; }
    th {
      background:#F4F6F9;
      font-size:9px;
      font-weight:600;
      color:#64748B;
      text-transform:uppercase;
      letter-spacing:0.03em;
      text-align:left;
      padding:6px 8px;
      border-bottom:1.5px solid #E2E8F0;
      white-space:nowrap;
    }
    td { padding:5px 8px; border-bottom:0.5px solid #E2E8F0; vertical-align:top; }
    tr:last-child td { border-bottom:none; }
    tr:nth-child(even) td { background:#FAFBFC; }
    .footer {
      margin-top:12px;
      font-size:8.5px;
      color:#94A3B8;
      display:flex;
      justify-content:space-between;
      border-top:0.5px solid #E2E8F0;
      padding-top:6px;
    }
    @media print {
      body { -webkit-print-color-adjust:exact; print-color-adjust:exact; }
    }
  </style>
</head>
<body>
  <div class="report-header">
    <div class="report-header-left">
      <img src="${logoUrl}" alt="OnCore Aviation" onerror="this.style.display='none'"/>
      <div>
        <div class="report-title">Parts Transaction Log</div>
        <div class="report-subtitle">OnCore Aviation Inventory Management</div>
      </div>
    </div>
    <div class="report-meta">
      <div><strong>Date Range:</strong> ${dateRange}</div>
      <div><strong>Records:</strong> ${rows.length}</div>
      <div>Printed ${new Date().toLocaleString()}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Txn ID</th>
        <th>Date</th>
        <th>Type</th>
        <th>Part</th>
        <th style="text-align:center">Qty</th>
        <th>From</th>
        <th>To</th>
        <th>Airframe</th>
        <th>Logged By</th>
        <th>Vendor</th>
        <th>Notes</th>
      </tr>
    </thead>
    <tbody>
      ${rows_html || '<tr><td colspan="11" style="text-align:center;padding:20px;color:#64748B">No transactions in this date range.</td></tr>'}
    </tbody>
  </table>

  <div class="footer">
    <span>OnCore Aviation – Confidential</span>
    <span>Parts Transaction Log · ${dateRange} · ${rows.length} record${rows.length !== 1 ? 's' : ''}</span>
  </div>

  <script>window.onload = function() { window.print(); }</script>
</body>
</html>`

  const win = window.open('', '_blank')
  win.document.write(html)
  win.document.close()
}
