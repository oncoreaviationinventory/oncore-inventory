import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import Modal from '../components/Modal'
import { CATEGORIES, LOCATIONS, MAINTENANCE_VENDORS, TAIL_NUMBERS } from '../lib/constants'

const EMPTY = { part_number:'', part_name:'', category:'', vendor_name:'', vendor_contact:'', location_served:'KBUF', qty_available:0, unit_cost:0, lead_time_days:1, applicable_aircraft:'', last_verified_date:'', notes:'' }

export default function VendorStock() {
  const [rows, setRows] = useState([])
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('vendor_stock').select('*').order('vendor_name')
    setRows(data || [])
  }

  function setF(k) { return e => setForm(f => ({ ...f, [k]: e.target.value })) }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    await supabase.from('vendor_stock').insert({
      ...form,
      qty_available: Number(form.qty_available),
      unit_cost: Number(form.unit_cost),
      lead_time_days: Number(form.lead_time_days),
    })
    setSaving(false)
    setShowModal(false)
    setForm(EMPTY)
    load()
  }

  const VENDORS_WITH_OTHER = [...MAINTENANCE_VENDORS.filter(v => v !== 'N/A')]

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Vendor Stock Register</h1>
        <p className="page-subtitle">Parts held by maintenance vendors — not school-owned</p>
      </div>
      <div className="toolbar">
        <div style={{ flex: 1 }} />
        <button className="btn-primary" onClick={() => { setForm(EMPTY); setShowModal(true) }}>+ Add Vendor Part</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Part #</th><th>Description</th><th>Vendor</th><th>Location Served</th><th>Qty Avail</th><th>Lead Time</th><th>Last Verified</th></tr>
          </thead>
          <tbody>
            {rows.length === 0 && <tr><td colSpan={7} style={{ textAlign: 'center', padding: 24, color: '#64748B' }}>No vendor parts on record.</td></tr>}
            {rows.map(r => (
              <tr key={r.id}>
                <td>{r.part_number}</td>
                <td>{r.part_name}</td>
                <td>{r.vendor_name}</td>
                <td>{r.location_served}</td>
                <td>{r.qty_available}</td>
                <td>{r.lead_time_days ? `${r.lead_time_days}d` : '—'}</td>
                <td>{r.last_verified_date || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal title="Add Vendor Part" onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} className="form-grid">
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Part Number</label><input value={form.part_number} onChange={setF('part_number')} required /></div>
              <div className="form-group"><label className="form-label">Category</label>
                <select value={form.category} onChange={setF('category')}>
                  <option value="">Select…</option>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group"><label className="form-label">Part Name / Description</label><input value={form.part_name} onChange={setF('part_name')} required /></div>
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Vendor Name</label>
                <select value={form.vendor_name} onChange={setF('vendor_name')} required>
                  <option value="">Select…</option>
                  {VENDORS_WITH_OTHER.map(v => <option key={v}>{v}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Vendor Contact</label><input value={form.vendor_contact} onChange={setF('vendor_contact')} /></div>
            </div>
            <div className="form-group"><label className="form-label">Location Served</label>
              <select value={form.location_served} onChange={setF('location_served')}>
                {LOCATIONS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Qty Available (est.)</label><input type="number" value={form.qty_available} onChange={setF('qty_available')} /></div>
              <div className="form-group"><label className="form-label">Unit Cost $</label><input type="number" step="0.01" value={form.unit_cost} onChange={setF('unit_cost')} /></div>
            </div>
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Lead Time (days)</label><input type="number" value={form.lead_time_days} onChange={setF('lead_time_days')} /></div>
              <div className="form-group"><label className="form-label">Last Verified Date</label><input type="date" value={form.last_verified_date} onChange={setF('last_verified_date')} /></div>
            </div>
            <div className="form-group"><label className="form-label">Applicable Aircraft</label><input value={form.applicable_aircraft} onChange={setF('applicable_aircraft')} placeholder="e.g. N592CA, N568CA" /></div>
            <div className="form-group"><label className="form-label">Notes</label><textarea value={form.notes} onChange={setF('notes')} rows={2} /></div>
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Add Vendor Part'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
