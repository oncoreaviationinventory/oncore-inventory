import React, { useEffect, useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'
import Badge from '../components/Badge'
import { CATEGORIES, LOCATIONS } from '../lib/constants'

const EMPTY = { part_number:'', part_name:'', category:'', location:'KBUF', ownership:'School-Owned', qty_on_hand:0, reorder_level:0, reorder_qty:0, unit_cost:0, bin_shelf:'', supplier:'', notes:'' }

export default function MasterInventory() {
  const [rows, setRows] = useState([])
  const [search, setSearch] = useState('')
  const [locFilter, setLocFilter] = useState('')
  const [ownFilter, setOwnFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)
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

  function openAdd() { setEditing(null); setForm(EMPTY); setShowModal(true) }
  function openEdit(row) { setEditing(row.id); setForm({ ...row }); setShowModal(true) }

  function setF(k) { return e => setForm(f => ({ ...f, [k]: e.target.value })) }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    const payload = { ...form, qty_on_hand: Number(form.qty_on_hand), reorder_level: Number(form.reorder_level), reorder_qty: Number(form.reorder_qty), unit_cost: Number(form.unit_cost), updated_at: new Date().toISOString() }
    if (editing) {
      await supabase.from('inventory').update(payload).eq('id', editing)
    } else {
      await supabase.from('inventory').insert(payload)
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
        <input className="toolbar-search" placeholder="Search part # or name…" value={search} onChange={e => setSearch(e.target.value)} style={{ height: 34 }} />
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
        <button className="btn-secondary" onClick={() => navigate('/transactions?open=true')}>Use Inventory</button>
        <button className="btn-primary" onClick={openAdd}>Add Inventory</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Part #</th><th>Description</th><th>Category</th><th>Location</th>
              <th>Ownership</th><th>Qty</th><th>Reorder</th><th>Unit $</th><th>Total $</th><th>Bin</th><th></th>
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={11} style={{ textAlign: 'center', padding: 24, color: '#64748B' }}>No parts found.</td></tr>}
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
                <td>{r.bin_shelf}</td>
                <td><button className="btn-secondary" style={{ height: 28, padding: '0 10px', fontSize: 12 }} onClick={() => openEdit(r)}>Edit</button></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal title={editing ? 'Edit Part' : 'Add Part'} onClose={() => setShowModal(false)}>
          <form onSubmit={handleSave} className="form-grid">
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Part Number *</label><input value={form.part_number} onChange={setF('part_number')} required /></div>
              <div className="form-group"><label className="form-label">Category *</label>
                <select value={form.category} onChange={setF('category')} required>
                  <option value="">Select…</option>
                  {CATEGORIES.map(c => <option key={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group"><label className="form-label">Part Name / Description *</label><input value={form.part_name} onChange={setF('part_name')} required /></div>
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Location</label>
                <select value={form.location} onChange={setF('location')}>
                  {LOCATIONS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Ownership</label>
                <select value={form.ownership} onChange={setF('ownership')}>
                  <option>School-Owned</option><option>Vendor-Stocked</option>
                </select>
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Qty on Hand</label><input type="number" value={form.qty_on_hand} onChange={setF('qty_on_hand')} /></div>
              <div className="form-group"><label className="form-label">Reorder Level</label><input type="number" value={form.reorder_level} onChange={setF('reorder_level')} /></div>
            </div>
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Reorder Qty</label><input type="number" value={form.reorder_qty} onChange={setF('reorder_qty')} /></div>
              <div className="form-group"><label className="form-label">Unit Cost $</label><input type="number" step="0.01" value={form.unit_cost} onChange={setF('unit_cost')} /></div>
            </div>
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Bin / Shelf</label><input value={form.bin_shelf} onChange={setF('bin_shelf')} /></div>
              <div className="form-group"><label className="form-label">Supplier</label><input value={form.supplier} onChange={setF('supplier')} /></div>
            </div>
            <div className="form-group"><label className="form-label">Notes</label><textarea value={form.notes} onChange={setF('notes')} rows={2} /></div>
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Part'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
