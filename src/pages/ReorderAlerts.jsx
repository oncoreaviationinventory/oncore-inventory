import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useRole } from '../hooks/useRole'
import { PO_STATUSES } from '../lib/constants'

const TODAY = new Date().toISOString().slice(0, 10)

export default function ReorderAlerts() {
  const { canManageVendors } = useRole()
  const [rows,       setRows]       = useState([])
  const [showSnoozed, setShowSnoozed] = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase
      .from('inventory')
      .select('*')
      .eq('ownership', 'School-Owned')
      .order('location')
    setRows((data || []).filter(r => r.qty_on_hand <= r.reorder_level))
  }

  async function updateField(id, field, value) {
    await supabase.from('inventory').update({ [field]: value || null, updated_at: new Date().toISOString() }).eq('id', id)
    setRows(rows => rows.map(r => r.id === id ? { ...r, [field]: value } : r))
  }

  function clearSnooze(id) {
    updateField(id, 'snooze_until', null)
  }

  const active  = rows.filter(r => !r.snooze_until || r.snooze_until < TODAY)
  const snoozed = rows.filter(r => r.snooze_until  && r.snooze_until >= TODAY)

  const poColor = { None: '#94A3B8', Requested: '#F59E0B', Ordered: '#2E75B6', Received: '#22863A' }

  function PoSelect({ row }) {
    return canManageVendors ? (
      <select
        value={row.po_status || 'None'}
        onChange={e => updateField(row.id, 'po_status', e.target.value)}
        style={{ height: 26, fontSize: 12, padding: '0 4px', minWidth: 110, color: poColor[row.po_status || 'None'], fontWeight: 500 }}
      >
        {PO_STATUSES.map(s => <option key={s}>{s}</option>)}
      </select>
    ) : (
      <span style={{ fontSize: 12, fontWeight: 500, color: poColor[row.po_status || 'None'] }}>
        {row.po_status || 'None'}
      </span>
    )
  }

  function RowTable({ items, isSnoozed }) {
    return (
      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Part #</th>
              <th>Description</th>
              <th>Location</th>
              <th>Qty</th>
              <th>UOM</th>
              <th>Reorder Lvl</th>
              <th>Order Qty</th>
              <th>Supplier</th>
              <th>Lead Time</th>
              <th>Owner</th>
              <th>PO Status</th>
              {canManageVendors && <th>Snooze Until</th>}
            </tr>
          </thead>
          <tbody>
            {items.map(r => (
              <tr key={r.id} className={isSnoozed ? '' : 'low-stock'} style={{ opacity: isSnoozed ? 0.65 : 1 }}>
                <td>{r.part_number}</td>
                <td>{r.part_name}</td>
                <td>{r.location}</td>
                <td className={isSnoozed ? '' : 'qty-low'}>{r.qty_on_hand}</td>
                <td style={{ fontSize: 12, color: '#64748B' }}>{r.uom || 'ea'}</td>
                <td>{r.reorder_level}</td>
                <td>{r.reorder_qty}</td>
                <td>{r.supplier || '—'}</td>
                <td style={{ fontSize: 12 }}>
                  {canManageVendors ? (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                      <input
                        type="number"
                        min="0"
                        defaultValue={r.lead_time_days ?? ''}
                        onBlur={e => updateField(r.id, 'lead_time_days', e.target.value ? Number(e.target.value) : null)}
                        placeholder="days"
                        style={{ width: 54, height: 26, fontSize: 12, padding: '0 4px' }}
                      />
                      <span style={{ color: '#94A3B8', fontSize: 11 }}>days</span>
                    </div>
                  ) : (
                    r.lead_time_days ? `${r.lead_time_days}d` : '—'
                  )}
                </td>
                <td style={{ fontSize: 12 }}>
                  {canManageVendors ? (
                    <input
                      type="text"
                      defaultValue={r.reorder_owner || ''}
                      onBlur={e => updateField(r.id, 'reorder_owner', e.target.value)}
                      placeholder="Assign…"
                      style={{ width: 90, height: 26, fontSize: 12, padding: '0 4px' }}
                    />
                  ) : (
                    r.reorder_owner || '—'
                  )}
                </td>
                <td><PoSelect row={r} /></td>
                {canManageVendors && (
                  <td>
                    {isSnoozed ? (
                      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                        <span style={{ fontSize: 11, color: '#64748B' }}>{r.snooze_until}</span>
                        <button onClick={() => clearSnooze(r.id)} title="Clear snooze"
                          style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#CC2222', fontSize: 14, padding: 0 }}>×</button>
                      </div>
                    ) : (
                      <input
                        type="date"
                        min={TODAY}
                        defaultValue={r.snooze_until || ''}
                        onBlur={e => updateField(r.id, 'snooze_until', e.target.value)}
                        style={{ height: 26, fontSize: 12, padding: '0 4px', width: 130 }}
                      />
                    )}
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    )
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Reorder Alerts</h1>
        <p className="page-subtitle">School-owned parts at or below reorder level</p>
      </div>

      {active.length === 0 && snoozed.length === 0 ? (
        <div className="empty-state">
          <p style={{ fontSize: 32, marginBottom: 12 }}>✓</p>
          <p style={{ fontSize: 16, fontWeight: 500, marginBottom: 4 }}>All stocked up</p>
          <p>No school-owned parts are below reorder level.</p>
        </div>
      ) : (
        <>
          {active.length > 0 && <RowTable items={active} isSnoozed={false} />}

          {snoozed.length > 0 && (
            <div style={{ marginTop: 24 }}>
              <button
                onClick={() => setShowSnoozed(v => !v)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 13, color: '#64748B', fontWeight: 500, padding: 0 }}
              >
                {showSnoozed ? '▼' : '▶'} {snoozed.length} snoozed alert{snoozed.length > 1 ? 's' : ''} (hidden until snooze date)
              </button>
              {showSnoozed && <div style={{ marginTop: 12 }}><RowTable items={snoozed} isSnoozed={true} /></div>}
            </div>
          )}
        </>
      )}
    </div>
  )
}
