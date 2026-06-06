import React, { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'
import Badge from '../components/Badge'
import { CATEGORIES, LOCATIONS } from '../lib/constants'
import { printPartTag } from '../lib/printTag'
import InfoTip from '../components/InfoTip'

const EMPTY = {
  part_number: '', part_name: '', category: '', location: 'KBUF',
  ownership: 'School-Owned', qty_on_hand: 0, reorder_level: 0,
  reorder_qty: 0, unit_cost: 0, bin_shelf: '', supplier: '',
  product_specs_url: '', notes: '',
}

export default function MasterInventory() {
  const [rows, setRows] = useState([])
  const [search, setSearch] = useState('')
  const [locFilter, setLocFilter] = useState('')
  const [ownFilter, setOwnFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [originalRow, setOriginalRow] = useState(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const { session, profile } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (params.get('loc')) setLocFilter(params.get('loc'))
    if (params.get('own')) setOwnFilter(params.get('own'))
  }, [location.search])

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('inventory').select('*').order('part_number')
    setRows(data || [])
  }

  const filtered = rows.filter(r => {
    const q = search.toLowerCase()
    const matchSearch = !q || r.part_number.toLowerCase().includes(q) || r.part_name.toLowerCase().includes(q)
    const matchLoc = !locFilter || r.location === locFilter
    const matchOwn = !ownFilter || r.ownership === ownFilter
    return matchSearch && matchLoc && matchOwn
  })

  // Human-readable field labels for the diff
  const FIELD_LABELS = {
    part_number: 'Part #', part_name: 'Description', category: 'Category',
    location: 'Location', ownership: 'Ownership', qty_on_hand: 'Qty on Hand',
    reorder_level: 'Reorder Level', reorder_qty: 'Reorder Qty',
    unit_cost: 'Unit Cost', bin_shelf: 'Bin/Shelf', supplier: 'Supplier',
    product_specs_url: 'Specs URL', notes: 'Notes',
  }

  function buildDiff(original, updated) {
    const changes = []
    for (const key of Object.keys(FIELD_LABELS)) {
      const oldVal = original[key] ?? ''
      const newVal = updated[key] ?? ''
      const oldStr = String(oldVal).trim()
      const newStr = String(newVal).trim()
      if (oldStr !== newStr) {
        changes.push(`${FIELD_LABELS[key]}: "${oldStr}" → "${newStr}"`)
      }
    }
    return changes.join(' | ')
  }

  function openAdd() {
    setEditing(null)
    setOriginalRow(null)
    setForm(EMPTY)
    setSaveError('')
    setShowModal(true)
  }

  function openEdit(row) {
    setEditing(row.id)
    setOriginalRow(row)
    setForm({
      part_number: row.part_number || '',
      part_name: row.part_name || '',
      category: row.category || '',
      location: row.location || 'KBUF',
      ownership: row.ownership || 'School-Owned',
      qty_on_hand: row.qty_on_hand ?? 0,
      reorder_level: row.reorder_level ?? 0,
      reorder_qty: row.reorder_qty ?? 0,
      unit_cost: row.unit_cost ?? 0,
      bin_shelf: row.bin_shelf || '',
      supplier: row.supplier || '',
      product_specs_url: row.product_specs_url || '',
      notes: row.notes || '',
    })
    setSaveError('')
    setShowModal(true)
  }

  function setF(k) { return e => setForm(f => ({ ...f, [k]: e.target.value })) }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    setSaveError('')

    const payload = {
      part_number: form.part_number,
      part_name: form.part_name,
      category: form.category,
      location: form.location,
      ownership: form.ownership,
      qty_on_hand: Number(form.qty_on_hand),
      reorder_level: Number(form.reorder_level),
      reorder_qty: Number(form.reorder_qty),
      unit_cost: Number(form.unit_cost),
      bin_shelf: form.bin_shelf || null,
      supplier: form.supplier || null,
      product_specs_url: form.product_specs_url || null,
      notes: form.notes || null,
      updated_at: new Date().toISOString(),
    }

    if (editing) {
      const { error } = await supabase.from('inventory').update(payload).eq('id', editing)
      if (error) {
        setSaveError(error.message)
        setSaving(false)
        return
      }
      // Build diff and log the edit
      const fullName = profile ? `${profile.first_name} ${profile.last_name}` : ''
      const diffNote = buildDiff(originalRow, payload)
      await supabase.from('transactions').insert({
        txn_id: `EDT-${Date.now()}`,
        txn_date: new Date().toISOString().slice(0, 10),
        txn_type: 'Inventory Edit',
        part_number: form.part_number,
        part_name: form.part_name,
        qty: Number(form.qty_on_hand),
        from_location: form.location,
        logged_by_id: session?.user?.id,
        logged_by_name: fullName,
        notes: diffNote || 'No fields changed',
      })
    } else {
      const { error } = await supabase.from('inventory').insert(payload)
      if (error) {
        setSaveError(error.message)
        setSaving(false)
        return
      }
      // Log new inventory transaction
      const fullName = profile ? `${profile.first_name} ${profile.last_name}` : ''
      await supabase.from('transactions').insert({
        txn_id: `TXN-${Date.now()}`,
        txn_date: new Date().toISOString().slice(0, 10),
        txn_type: 'New Inventory',
        part_number: form.part_number,
        part_name: form.part_name,
        qty: Number(form.qty_on_hand),
        from_location: form.location,
        logged_by_id: session?.user?.id,
        logged_by_name: fullName,
        notes: form.notes || null,
      })
    }

    setSaving(false)
    setShowModal(false)
    load()
  }

  const fmt = (n) => `$${Number(n || 0).toFixed(2)}`
  const isLow = (r) => r.ownership === 'School-Owned' && r.qty_on_hand <= r.reorder_level

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Master Inventory</h1>
      </div>
      <div className="toolbar">
        <input
          className="toolbar-search"
          placeholder="Search part # or name…"
          value={search}
          onChange={e => setSearch(e.target.value)}
          style={{ height: 34 }}
        />
        <select value={locFilter} onChange={e => setLocFilter(e.target.value)}>
          <option value="">All Locations</option>
          {LOCATIONS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
        </select>
        <select value={ownFilter} onChange={e => setOwnFilter(e.target.value)}>
          <option value="">All Ownership</option>
          <option value="School-Owned">School-Owned</option>
          <option value="Vendor-Stocked">Vendor-Stocked</option>
        </select>
        <div style={{ flex: 1 }} />
        <button className="btn-primary" onClick={openAdd}>Add Inventory</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Part #</th>
              <th>Description</th>
              <th>Category</th>
              <th>Location</th>
              <th>Ownership</th>
              <th>Qty</th>
              <th>Reorder</th>
              <th>Unit $</th>
              <th>Total $</th>
              <th>Bin</th>
              <th style={{ textAlign: 'center' }}>Specs</th>
              <th style={{ textAlign: 'center' }}>Print Tag</th>
              <th style={{ textAlign: 'center' }}>Check Out</th>
              <th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr>
                <td colSpan={14} style={{ textAlign: 'center', padding: 24, color: '#64748B' }}>
                  No parts found.
                </td>
              </tr>
            )}
            {filtered.map(r => (
              <tr key={r.id} className={isLow(r) ? 'low-stock' : ''}>
                <td>{r.part_number}</td>
                <td>{r.part_name}</td>
                <td>{r.category}</td>
                <td>{r.location}</td>
                <td><Badge value={r.ownership} /></td>
                <td className={isLow(r) ? 'qty-low' : ''}>{r.qty_on_hand}</td>
                <td>{r.reorder_level}</td>
                <td>{fmt(r.unit_cost)}</td>
                <td>{fmt(r.qty_on_hand * r.unit_cost)}</td>
                <td>{r.bin_shelf || '—'}</td>
                {/* Specs link */}
                <td style={{ textAlign: 'center' }}>
                  {r.product_specs_url
                    ? <a href={r.product_specs_url} target="_blank" rel="noopener noreferrer" title="View product specs" style={{ fontSize: 16, textDecoration: 'none', color: '#2E75B6' }}>🔗</a>
                    : <span style={{ color: '#CBD5E1' }}>—</span>
                  }
                </td>
                {/* Print Tag */}
                <td style={{ textAlign: 'center' }}>
                  <button
                    onClick={() => printPartTag(r, window.location.origin + '/logo.png')}
                    title="Print part tag"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: '#64748B', padding: 2 }}
                  >
                    🖨️
                  </button>
                </td>
                {/* Check Out */}
                <td style={{ textAlign: 'center' }}>
                  <button
                    onClick={() => navigate(`/transactions?open=true&part_number=${encodeURIComponent(r.part_number)}&part_name=${encodeURIComponent(r.part_name)}`)}
                    title="Check out this part"
                    style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 16, color: '#1F3864', padding: 2 }}
                  >
                    🛒
                  </button>
                </td>
                <td>
                  <button
                    className="btn-secondary"
                    style={{ height: 28, padding: '0 10px', fontSize: 12 }}
                    onClick={() => openEdit(r)}
                  >
                    Edit
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal title={editing ? 'Edit Part' : 'Add Inventory'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} className="form-grid">
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">
                  Part Number *
                  <InfoTip text="Use the manufacturer's part number first (e.g. Lycoming, Continental, Cessna). If unavailable, use the retailer or supplier part number. A consistent part number makes cross-referencing and searching much easier." />
                </label>
                <input value={form.part_number} onChange={setF('part_number')} required />
              </div>
              <div className="form-group">
                <label className="form-label">
                  Category *
                  <InfoTip text="The type or system this part belongs to (e.g. Filters, Ignition, Brakes). Used for filtering and grouping parts in reports." />
                </label>
                <select value={form.category} onChange={setF('category')} required>
                  <option value="">Select…</option>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Part Name / Description *
                <InfoTip text="A clear, human-readable name for the part. Be consistent with naming conventions so searching is reliable (e.g. 'Oil Filter' not 'filter for oil')." />
              </label>
              <input value={form.part_name} onChange={setF('part_name')} required />
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">
                  Location
                  <InfoTip text="Which OnCore facility physically holds this part — KBUF (Buffalo), KGVQ (Batavia), or KROC (Rochester). Dashboard counts are grouped by location." />
                </label>
                <select value={form.location} onChange={setF('location')}>
                  {LOCATIONS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">
                  Ownership
                  <InfoTip text="School-Owned: purchased by OnCore, counts toward inventory value and triggers reorder alerts. Vendor-Stocked: held by a vendor, tracked for reference only — excluded from value totals and reorder alerts." />
                </label>
                <select value={form.ownership} onChange={setF('ownership')}>
                  <option>School-Owned</option>
                  <option>Vendor-Stocked</option>
                </select>
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">
                  Qty on Hand
                  <InfoTip text="The current physical count of this part in stock. Update this when parts are received or used. The Check Out function on this page logs usage and can be used to track changes over time." />
                </label>
                <input type="number" value={form.qty_on_hand} onChange={setF('qty_on_hand')} />
              </div>
              <div className="form-group">
                <label className="form-label">
                  Reorder Level
                  <InfoTip text="When Qty on Hand drops to or below this number, the part appears on the Reorder Alerts tab highlighted in red. Set this based on how long it takes to receive the part and how often it's used — don't set it so low that you'll run out before a reorder arrives." />
                </label>
                <input type="number" value={form.reorder_level} onChange={setF('reorder_level')} />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">
                  Reorder Qty
                  <InfoTip text="How many units to order when this part needs restocking. This number is shown on the Reorder Alerts tab to guide purchasing. Consider quantity discounts and storage space when setting this." />
                </label>
                <input type="number" value={form.reorder_qty} onChange={setF('reorder_qty')} />
              </div>
              <div className="form-group">
                <label className="form-label">
                  Unit Cost $
                  <InfoTip text="The cost per unit paid by OnCore. Used to calculate total inventory value shown on the Dashboard. Update this if the price changes from your supplier." />
                </label>
                <input type="number" step="0.01" value={form.unit_cost} onChange={setF('unit_cost')} />
              </div>
            </div>

            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">
                  Bin / Shelf
                  <InfoTip text="The physical storage location within the facility — e.g. 'Bin B3', 'Shelf 2A', 'Cabinet 4'. This prints on the part tag to help staff find the part quickly." />
                </label>
                <input value={form.bin_shelf} onChange={setF('bin_shelf')} />
              </div>
              <div className="form-group">
                <label className="form-label">
                  Supplier
                  <InfoTip text="The vendor or distributor where this part is typically purchased (e.g. Aircraft Spruce, Spruce & Specialty, Univair). Shown on the Reorder Alerts tab so whoever is ordering knows where to go." />
                </label>
                <input value={form.supplier} onChange={setF('supplier')} />
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Product Specs URL
                <InfoTip text="A link to the manufacturer's product page, datasheet, or spec sheet. Once saved, a 🔗 icon appears in the inventory table — clicking it opens the page in a new tab. Also generates a QR code on the printed part tag." />
              </label>
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                <input
                  type="url"
                  value={form.product_specs_url}
                  onChange={setF('product_specs_url')}
                  placeholder="https://…"
                  style={{ flex: 1 }}
                />
                {form.product_specs_url && (
                  <a href={form.product_specs_url} target="_blank" rel="noopener noreferrer"
                    title="Test link" style={{ fontSize: 18, textDecoration: 'none', flexShrink: 0 }}>
                    🔗
                  </a>
                )}
              </div>
            </div>

            <div className="form-group">
              <label className="form-label">
                Notes
                <InfoTip text="Any additional information about this part — special handling instructions, known substitutes, warranty details, inspection intervals, or anything else staff should know." />
              </label>
              <textarea value={form.notes} onChange={setF('notes')} rows={2} />
            </div>

            {saveError && (
              <div style={{ background: '#FEE2E2', border: '1px solid #FECACA', borderRadius: 8, padding: '10px 14px', fontSize: 13, color: '#991B1B' }}>
                <strong>Save failed:</strong> {saveError}
                {saveError.includes('product_specs_url') && (
                  <div style={{ marginTop: 6 }}>
                    Run migration <code>002_add_product_specs_and_system_txn_types.sql</code> in the Supabase SQL Editor first.
                  </div>
                )}
              </div>
            )}

            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>
                {saving ? 'Saving…' : 'Save Part'}
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
