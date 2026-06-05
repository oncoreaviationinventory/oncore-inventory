import React, { useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useProfile } from '../hooks/useProfile'

export default function Profile() {
  const { session, refreshProfile } = useAuth()
  const { profile, fullName, initials } = useProfile()
  const [editing, setEditing] = useState(false)
  const [form, setForm] = useState(null)
  const [pwForm, setPwForm] = useState({ current: '', next: '', confirm: '' })
  const [infoMsg, setInfoMsg] = useState('')
  const [pwMsg, setPwMsg] = useState('')
  const [infoErr, setInfoErr] = useState('')
  const [pwErr, setPwErr] = useState('')

  function startEdit() {
    setForm({ first_name: profile.first_name, last_name: profile.last_name, phone: profile.phone || '' })
    setEditing(true)
    setInfoMsg(''); setInfoErr('')
  }

  async function saveInfo(e) {
    e.preventDefault()
    const { error } = await supabase.from('profiles').update({ first_name: form.first_name, last_name: form.last_name, phone: form.phone }).eq('id', session.user.id)
    if (error) { setInfoErr(error.message); return }
    await refreshProfile()
    setEditing(false)
    setInfoMsg('Profile updated.')
  }

  async function savePassword(e) {
    e.preventDefault()
    setPwErr(''); setPwMsg('')
    if (pwForm.next !== pwForm.confirm) { setPwErr('Passwords do not match.'); return }
    const { error } = await supabase.auth.updateUser({ password: pwForm.next })
    if (error) { setPwErr(error.message); return }
    setPwMsg('Password updated.')
    setPwForm({ current: '', next: '', confirm: '' })
  }

  if (!profile) return null

  return (
    <div className="page" style={{ maxWidth: 640 }}>
      <div className="page-header">
        <h1 className="page-title">My Profile</h1>
      </div>

      {/* Profile header */}
      <div className="card" style={{ display: 'flex', alignItems: 'center', gap: 20, marginBottom: 16 }}>
        <div style={{ width: 64, height: 64, borderRadius: '50%', background: '#2E75B6', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 22, fontWeight: 600, flexShrink: 0 }}>{initials}</div>
        <div>
          <div style={{ fontSize: 18, fontWeight: 600 }}>{fullName}</div>
          <div style={{ fontSize: 13, color: '#64748B' }}>{session?.user?.email}</div>
          <span style={{ fontSize: 11, background: '#D1FAE5', color: '#065F46', padding: '2px 8px', borderRadius: 20, marginTop: 6, display: 'inline-block' }}>Audit identity verified</span>
        </div>
      </div>

      {/* Personal info */}
      <div className="card" style={{ marginBottom: 16 }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
          <h2 style={{ fontSize: 14, fontWeight: 500 }}>Personal Information</h2>
          {!editing && <button className="btn-secondary" style={{ height: 30, fontSize: 12 }} onClick={startEdit}>Edit</button>}
        </div>
        {editing && form ? (
          <form onSubmit={saveInfo} className="form-grid">
            <div className="form-grid-2">
              <div className="form-group"><label className="form-label">First Name</label><input value={form.first_name} onChange={e => setForm(f => ({ ...f, first_name: e.target.value }))} required /></div>
              <div className="form-group"><label className="form-label">Last Name</label><input value={form.last_name} onChange={e => setForm(f => ({ ...f, last_name: e.target.value }))} required /></div>
            </div>
            <div className="form-group"><label className="form-label">Phone</label><input value={form.phone} onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} /></div>
            <div className="form-group"><label className="form-label">Email</label><div className="readonly-field">{session?.user?.email}</div></div>
            {infoErr && <p className="form-error">{infoErr}</p>}
            <div className="form-actions">
              <button type="button" className="btn-secondary" onClick={() => setEditing(false)}>Cancel</button>
              <button type="submit" className="btn-primary">Save Changes</button>
            </div>
          </form>
        ) : (
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
            {[['First Name', profile.first_name], ['Last Name', profile.last_name], ['Phone', profile.phone || '—'], ['Email', session?.user?.email]].map(([label, val]) => (
              <div key={label}><div style={{ fontSize: 12, color: '#64748B', marginBottom: 3 }}>{label}</div><div style={{ fontSize: 13 }}>{val}</div></div>
            ))}
          </div>
        )}
        {infoMsg && <p style={{ color: '#22863A', fontSize: 12, marginTop: 8 }}>{infoMsg}</p>}
      </div>

      {/* Change password */}
      <div id="password" className="card" style={{ marginBottom: 16 }}>
        <h2 style={{ fontSize: 14, fontWeight: 500, marginBottom: 16 }}>Change Password</h2>
        <form onSubmit={savePassword} className="form-grid">
          <div className="form-group"><label className="form-label">New Password</label><input type="password" value={pwForm.next} onChange={e => setPwForm(f => ({ ...f, next: e.target.value }))} required /></div>
          <div className="form-group"><label className="form-label">Confirm New Password</label><input type="password" value={pwForm.confirm} onChange={e => setPwForm(f => ({ ...f, confirm: e.target.value }))} required /></div>
          {pwErr && <p className="form-error">{pwErr}</p>}
          {pwMsg && <p style={{ color: '#22863A', fontSize: 12 }}>{pwMsg}</p>}
          <div className="form-actions">
            <button type="submit" className="btn-primary">Update Password</button>
          </div>
        </form>
      </div>

      {/* Audit identity */}
      <div className="card">
        <h2 style={{ fontSize: 14, fontWeight: 500, marginBottom: 12 }}>Audit Trail Identity</h2>
        <p style={{ fontSize: 13, color: '#64748B', marginBottom: 10 }}>This name is automatically attached to all transactions and records you create. It cannot be overridden.</p>
        <div className="readonly-field" style={{ fontSize: 15, fontWeight: 600 }}>{fullName}</div>
      </div>
    </div>
  )
}
