import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import Modal from '../components/Modal'
import Badge from '../components/Badge'
import { LOCATIONS, MAINTENANCE_VENDORS, TXN_TYPES } from '../lib/constants'

const AIRFRAMES = ['N592CA','N568CA','N268DS','N723MG','N64BE','N223NH','N8334Y','N/A']

const today = () => new Date().toISOString().slice(0, 10)
const EMPTY = { txn_type: 'Maintenance Use', part_number: '', part_name: '', qty: 1, from_location: 'KBUF', to_location: '', airframe: 'N/A', work_order: '', maintenance_vendor: 'N/A', notes: '', txn_date: today() }

export default function TransactionLog() {
  const { session, profile } = useAuth()
  const location = useLocation()
  const [rows, setRows] = useState([])
  const [inventory, setInventory] = useState([])
  const [typeFilter, setTypeFilter] = useState('')
  const [locFilter, setLocFilter] = useState('')
  const [showModal, setShowModal] = useState(false)
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  // Auto-open modal if navigated here with ?open=true
  useEffect(() => {
    if (new URLSearchParams(location.search).get('open') === 'true') {
      setForm(EMPTY)
      setShowModal(true)
    }
  }, [location.search])

  useEffect(() => {
    load()
    loadInventory()
  }, [])

  async function load() {
    const { data } = await supabase.from('transactions').select('*').order('created_at', { ascending: false })
    setRows(data || [])
  }

  async function loadInventory() {
    const { data } = await supabase.from('inventory').select('part_number,part_name').order('part_number')
    setInventory(data || [])
  }

  const filtered = rows.filter(r => {
    const matchType = !typeFilter || r.txn_type === typeFilter
    const matchLoc = !locFilter || r.from_location === locFilter
    return matchType && matchLoc
  })

  function setF(k) { return e => setForm(f => ({ ...f, [k]: e.target.value })) }

  // Part number change — auto-fill part name if exact match found
  function onPartNumberChange(e) {
    const val = e.target.value
    const match = inventory.find(i => i.part_number.toLowerCase() === val.toLowerCase())
    setForm(f => ({ ...f, part_number: val, part_name: match ? match.part_name : f.part_name }))
  }

  // Part name change — auto-fill part number if exact match found
  function onPartNameChange(e) {
    const val = e.target.value
    const match = inventory.find(i => i.part_name.toLowerCase() === val.toLowerCase())
    setForm(f => ({ ...f, part_name: val, part_number: match ? match.part_number : f.part_number }))
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    const fullName = profile ? `${profile.first_name} ${profile.last_name}` : ''
    await supabase.from('transactions').insert({
      txn_id: `TXN-${Date.now()}`,
      txn_date: form.txn_date,
      txn_type: form.txn_type,
      part_number: form.part_number,
      part_name: form.part_name,
      qty: Number(form.qty),
      from_location: form.from_location,
      to_location: form.txn_type === 'Inventory Transfer' ? form.to_location : null,
      tail_number: form.airframe !== 'N/A' ? form.airframe : null,
      work_order: form.txn_type === 'Maintenance Use' ? form.work_order : null,
      maintenance_vendor: form.txn_type === 'Maintenance Use' ? form.maintenance_vendor : null,
      logged_by_id: session?.user?.id,
      logged_by_name: fullName,
      notes: form.notes,
    })
    setSaving(false)
    setShowModal(false)
    setForm(EMPTY)
    load()
  }

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Parts Transaction Log</h1>
        <p className="page-subtitle">Permanent audit trail — no edits or deletions</p>
      </div>
      <div className="toolbar">
        <select value={typeFilter} onChange={e => setTypeFilter(e.target.value)}>
          <option value="">All Types</option>
          {TXN_TYPES.map(t => <option key={t}>{t}</option>)}
        </select>
        <select value={locFilter} onChange={e => setLocFilter(e.target.value)}>
          <option value="">All Locations</option>
          {LOCATIONS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
        </select>
        <div style={{ flex: 1 }} />
        <button className="btn-primary" onClick={() => { setForm(EMPTY); setShowModal(true) }}>Use Inventory</button>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr><th>Txn ID</th><th>Date</th><th>Type</th><th>Part</th><th>Qty</th><th>From</th><th>To / Destination</th><th>Airframe</th><th>Logged By</th><th>Vendor</th></tr>
          </thead>
          <tbody>
            {filtered.length === 0 && <tr><td colSpan={10} style={{ textAlign: 'center', padding: 24, color: '#64748B' }}>No transactions yet.</td></tr>}
            {filtered.map(r => (
              <tr key={r.id}>
                <td style={{ fontSize: 11, color: '#64748B' }}>{r.txn_id}</td>
                <td>{r.txn_date}</td>
                <td><Badge value={r.txn_type} /></td>
                <td>{r.part_name}<div style={{ fontSize: 11, color: '#64748B' }}>{r.part_number}</div></td>
                <td>{r.qty}</td>
                <td>{r.from_location}</td>
                <td>{r.to_location || '—'}</td>
                <td>{r.tail_number || '—'}</td>
                <td style={{ fontWeight: 700 }}>{r.logged_by_name}</td>
                <td>{r.maintenance_vendor || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal title="Use Inventory" onClose={() => setShowModal(false)}>
          {/* Datalists for autocomplete */}
          <datalist id="part-numbers">
            {inventory.map(i => <option key={i.part_number} value={i.part_number} />)}
          </datalist>
          <datalist id="part-names">
            {inventory.map(i => <option key={i.part_name} value={i.part_name} />)}
          </datalist>

          <form onSubmit={handleSave} className="form-grid">
            <div className="form-group"><label className="form-label">Transaction Type</label>
              <select value={form.txn_type} onChange={setF('txn_type')}>
                {TXN_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Part Number</label>
                <input
                  value={form.part_number}
                  onChange={onPartNumberChange}
                  list="part-numbers"
                  required
                  placeholder="Type or search…"
                />
              </div>
              <div className="form-group">
                <label className="form-label">Part Name</label>
                <input
                  value={form.part_name}
                  onChange={onPartNameChange}
                  list="part-names"
                  required
                  placeholder="Type or search…"
                />
              </div>
            </div>
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Qty</label><input type="number" value={form.qty} onChange={setF('qty')} required /></div>
              <div className="form-group"><label className="form-label">Date</label><input type="date" value={form.txn_date} onChange={setF('txn_date')} required /></div>
            </div>
            <div className="form-group"><label className="form-label">From Location</label>
              <select value={form.from_location} onChange={setF('from_location')}>
                {LOCATIONS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
              </select>
            </div>
            {form.txn_type === 'Inventory Transfer' && (
              <div className="form-group"><label className="form-label">To Location</label>
                <select value={form.to_location} onChange={setF('to_location')}>
                  <option value="">Select…</option>
                  {LOCATIONS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
            )}
            <div className="form-group"><label className="form-label">Airframe</label>
              <select value={form.airframe} onChange={setF('airframe')}>
                {AIRFRAMES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            {form.txn_type === 'Maintenance Use' && (<>
              <div className="form-group"><label className="form-label">Maintenance Vendor</label>
                <select value={form.maintenance_vendor} onChange={setF('maintenance_vendor')}>
                  {MAINTENANCE_VENDORS.map(v => <option key={v}>{v}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Work Order #</label><input value={form.work_order} onChange={setF('work_order')} /></div>
            </>)}
            <div className="form-group">
              <label className="form-label">Logged By</label>
              <div className="readonly-field">{profile ? `${profile.first_name} ${profile.last_name}` : '—'}</div>
            </div>
            <div className="form-group"><label className="form-label">Notes</label><textarea value={form.notes} onChange={setF('notes')} rows={2} /></div>
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => setShowModal(false)}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : 'Save Transaction'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
