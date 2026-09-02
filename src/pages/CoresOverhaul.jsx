import React, { useEffect, useState } from 'react'
import { useLocation } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useRole } from '../hooks/useRole'
import Modal from '../components/Modal'
import Badge from '../components/Badge'
import { LOCATIONS, TAIL_NUMBERS, MAINTENANCE_VENDORS, CORE_STATUSES } from '../lib/constants'

const EMPTY = {
  part_number: '', part_name: '', tail_number: 'N592CA', location: 'KBUF',
  removal_vendor: 'AVFlight Maintenance', overhaul_vendor: '',
  date_shipped: '', expected_return_date: '',
  overhaul_cost: 0, core_credit_expected: 0, est_value_returned: 0, notes: '',
}

export default function CoresOverhaul() {
  const { session, profile } = useAuth()
  const { canManageVendors } = useRole()
  const location = useLocation()

  const [rows,         setRows]         = useState([])
  const [statusFilter, setStatusFilter] = useState('')
  const [showModal,    setShowModal]    = useState(false)
  const [editing,      setEditing]      = useState(null)
  const [form,         setForm]         = useState(EMPTY)
  const [saving,       setSaving]       = useState(false)

  useEffect(() => {
    const params = new URLSearchParams(location.search)
    if (params.get('status')) setStatusFilter(params.get('status'))
  }, [location.search])

  useEffect(() => { load() }, [])

  async function load() {
    const { data } = await supabase.from('cores').select('*').order('created_at', { ascending: false })
    setRows(data || [])
  }

  const filtered = !statusFilter ? rows : rows.filter(r => r.status === statusFilter)

  function setF(k) { return e => setForm(f => ({ ...f, [k]: e.target.value })) }

  function openAdd() {
    setEditing(null)
    setForm(EMPTY)
    setShowModal(true)
  }

  function openEdit(row) {
    setEditing(row.id)
    setForm({
      part_number:          row.part_number         || '',
      part_name:            row.part_name           || '',
      tail_number:          row.tail_number         || 'N592CA',
      location:             row.location            || 'KBUF',
      removal_vendor:       row.removal_vendor      || 'AVFlight Maintenance',
      overhaul_vendor:      row.overhaul_vendor     || '',
      date_shipped:         row.date_shipped        || '',
      expected_return_date: row.expected_return_date || '',
      overhaul_cost:        row.overhaul_cost        ?? 0,
      core_credit_expected: row.core_credit_expected ?? 0,
      est_value_returned:   row.est_value_returned   ?? 0,
      notes:                row.notes               || '',
    })
    setShowModal(true)
  }

  async function handleSave(e) {
    e.preventDefault()
    setSaving(true)
    const fullName = profile ? `${profile.first_name} ${profile.last_name}`.trim() : ''
    const payload = {
      ...form,
      overhaul_cost:        Number(form.overhaul_cost),
      core_credit_expected: Number(form.core_credit_expected),
      est_value_returned:   Number(form.est_value_returned),
      date_shipped:         form.date_shipped        || null,
      expected_return_date: form.expected_return_date || null,
      updated_at:           new Date().toISOString(),
    }

    if (editing) {
      await supabase.from('cores').update(payload).eq('id', editing)
    } else {
      await supabase.from('cores').insert({
        record_id:    `CORE-${Date.now()}`,
        ...payload,
        status:       'Out',
        logged_by_id:   session?.user?.id,
        logged_by_name: fullName,
      })
    }

    setSaving(false)
    setShowModal(false)
    setForm(EMPTY)
    setEditing(null)
    load()
  }

  async function updateStatus(id, status) {
    await supabase.from('cores').update({ status, updated_at: new Date().toISOString() }).eq('id', id)
    setRows(rows => rows.map(r => r.id === id ? { ...r, status } : r))
  }

  const fmt = (n) => n ? `$${Number(n).toFixed(2)}` : '—'

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Cores – Rebuild & Overhaul</h1>
      </div>
      <div className="toolbar">
        <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)}>
          <option value="">All Statuses</option>
          {CORE_STATUSES.map(s => <option key={s}>{s}</option>)}
        </select>
        <div style={{ flex: 1 }} />
        {canManageVendors && (
          <button className="btn-primary" onClick={openAdd}>+ Add Core</button>
        )}
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Record</th><th>Part</th><th>Tail #</th><th>Shipped</th>
              <th>Overhaul Vendor</th><th>Cost</th><th>Credit</th>
              <th>Exp. Return</th><th>Status</th>
              {canManageVendors && <th></th>}
            </tr>
          </thead>
          <tbody>
            {filtered.length === 0 && (
              <tr><td colSpan={canManageVendors ? 10 : 9} style={{ textAlign: 'center', padding: 24, color: '#64748B' }}>No cores on record.</td></tr>
            )}
            {filtered.map(r => (
              <tr key={r.id}>
                <td style={{ fontSize: 11, color: '#64748B' }}>{r.record_id}</td>
                <td>{r.part_name}<div style={{ fontSize: 11, color: '#64748B' }}>{r.part_number}</div></td>
                <td>{r.tail_number}</td>
                <td>{r.date_shipped || '—'}</td>
                <td>{r.overhaul_vendor}</td>
                <td>{fmt(r.overhaul_cost)}</td>
                <td>{fmt(r.core_credit_expected)}</td>
                <td>{r.expected_return_date || '—'}</td>
                <td>
                  {canManageVendors ? (
                    <select value={r.status} onChange={e => updateStatus(r.id, e.target.value)}
                      style={{ height: 28, fontSize: 12, padding: '0 6px', width: 'auto', minWidth: 130 }}>
                      {CORE_STATUSES.map(s => <option key={s}>{s}</option>)}
                    </select>
                  ) : (
                    <Badge value={r.status} />
                  )}
                </td>
                {canManageVendors && (
                  <td>
                    <button className="btn-secondary" style={{ height: 28, padding: '0 10px', fontSize: 12 }} onClick={() => openEdit(r)}>
                      Edit
                    </button>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {showModal && (
        <Modal title={editing ? 'Edit Core' : 'Add Core'} onClose={() => { setShowModal(false); setEditing(null) }}>
          <form onSubmit={handleSave} className="form-grid">
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Part Number</label><input value={form.part_number} onChange={setF('part_number')} required /></div>
              <div className="form-group"><label className="form-label">Part Name</label><input value={form.part_name} onChange={setF('part_name')} required /></div>
            </div>
            <div className="form-grid-2">
              <div className="form-group">
                <label className="form-label">Tail Number</label>
                <select value={form.tail_number} onChange={setF('tail_number')}>
                  {TAIL_NUMBERS.filter(t => t !== 'N/A').map(t => <option key={t}>{t}</option>)}
                </select>
              </div>
              <div className="form-group">
                <label className="form-label">Location</label>
                <select value={form.location} onChange={setF('location')}>
                  {LOCATIONS.map(l => <option key={l.value} value={l.value}>{l.label}</option>)}
                </select>
              </div>
            </div>
            <div className="form-group">
              <label className="form-label">Removal Vendor</label>
              <select value={form.removal_vendor} onChange={setF('removal_vendor')}>
                {MAINTENANCE_VENDORS.filter(v => v !== 'N/A').map(v => <option key={v}>{v}</option>)}
              </select>
            </div>
            <div className="form-group"><label className="form-label">Rebuild / Overhaul Vendor</label><input value={form.overhaul_vendor} onChange={setF('overhaul_vendor')} required /></div>
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Date Shipped Out</label><input type="date" value={form.date_shipped} onChange={setF('date_shipped')} /></div>
              <div className="form-group"><label className="form-label">Expected Return Date</label><input type="date" value={form.expected_return_date} onChange={setF('expected_return_date')} /></div>
            </div>
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">Overhaul Cost $</label><input type="number" step="0.01" value={form.overhaul_cost} onChange={setF('overhaul_cost')} /></div>
              <div className="form-group"><label className="form-label">Core Credit Expected $</label><input type="number" step="0.01" value={form.core_credit_expected} onChange={setF('core_credit_expected')} /></div>
            </div>
            <div className="form-group"><label className="form-label">Est. Value When Returned $</label><input type="number" step="0.01" value={form.est_value_returned} onChange={setF('est_value_returned')} /></div>
            {!editing && (
              <div className="form-group">
                <label className="form-label">Entry Made By</label>
                <div className="readonly-field">{profile ? `${profile.first_name} ${profile.last_name}`.trim() : '—'}</div>
              </div>
            )}
            <div className="form-group"><label className="form-label">Notes</label><textarea value={form.notes} onChange={setF('notes')} rows={2} /></div>
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => { setShowModal(false); setEditing(null) }}>Cancel</button>
              <button type="submit" className="btn-primary" disabled={saving}>{saving ? 'Saving…' : editing ? 'Save Changes' : 'Add Core'}</button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  )
}
