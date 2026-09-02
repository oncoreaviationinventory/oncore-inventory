import React, { useState, useRef, useEffect, useCallback } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useProfile } from '../hooks/useProfile'
import { useRole } from '../hooks/useRole'
import { runBackup, pickAndRestore } from '../lib/backup'

const TABS = [
  { label: 'Dashboard',               path: '/dashboard' },
  { label: 'Master Inventory',        path: '/inventory' },
  { label: 'Parts Transaction Log',   path: '/transactions' },
  { label: 'Cores – Rebuild & Overhaul', path: '/cores' },
  { label: 'Reorder Alerts',          path: '/reorder' },
  { label: 'Vendor Stock Register',   path: '/vendor' },
]

const HAZARD_BG = 'repeating-linear-gradient(-45deg, #FFD700 0px, #FFD700 9px, #111 9px, #111 18px)'

const JAGGED_CLIP = `polygon(
  0% 12%, 2% 0%, 4% 12%, 6% 0%, 8% 12%, 10% 0%, 12% 12%, 14% 0%, 16% 12%, 18% 0%,
  20% 12%, 22% 0%, 24% 12%, 26% 0%, 28% 12%, 30% 0%, 32% 12%, 34% 0%, 36% 12%, 38% 0%,
  40% 12%, 42% 0%, 44% 12%, 46% 0%, 48% 12%, 50% 0%, 52% 12%, 54% 0%, 56% 12%, 58% 0%,
  60% 12%, 62% 0%, 64% 12%, 66% 0%, 68% 12%, 70% 0%, 72% 12%, 74% 0%, 76% 12%, 78% 0%,
  80% 12%, 82% 0%, 84% 12%, 86% 0%, 88% 12%, 90% 0%, 92% 12%, 94% 0%, 96% 12%, 98% 0%, 100% 12%,
  100% 88%, 98% 100%, 96% 88%, 94% 100%, 92% 88%, 90% 100%, 88% 88%, 86% 100%, 84% 88%, 82% 100%,
  80% 88%, 78% 100%, 76% 88%, 74% 100%, 72% 88%, 70% 100%, 68% 88%, 66% 100%, 64% 88%, 62% 100%,
  60% 88%, 58% 100%, 56% 88%, 54% 100%, 52% 88%, 50% 100%, 48% 88%, 46% 100%, 44% 88%, 42% 100%,
  40% 88%, 38% 100%, 36% 88%, 34% 100%, 32% 88%, 30% 100%, 28% 88%, 26% 100%, 24% 88%, 22% 100%,
  20% 88%, 18% 100%, 16% 88%, 14% 100%, 12% 88%, 10% 100%, 8% 88%, 6% 100%, 4% 88%, 2% 100%, 0% 88%
)`

// External Resources widget — uses <a> links instead of <select> so iOS Safari
// can navigate to URLs (onChange on <select> is not treated as a direct user gesture on iOS).
function HazardWidget({ resources }) {
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    function handler(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const sorted = [...resources].sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div ref={ref} style={{ position: 'relative', display: 'inline-flex' }}>
      <div style={{ background: HAZARD_BG, padding: '4px', borderRadius: '6px', display: 'inline-flex', alignItems: 'center', clipPath: JAGGED_CLIP }}>
        <button
          onClick={() => setOpen(v => !v)}
          style={{ background: '#1a1a1a', borderRadius: '3px', padding: '4px 12px', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 8 }}
        >
          <span style={{ fontSize: 11, fontWeight: 700, color: '#FFD700', whiteSpace: 'nowrap', letterSpacing: '0.04em', textTransform: 'uppercase' }}>
            ⚡ External Resources
          </span>
          <span style={{ color: '#FFD700', fontSize: 10 }}>{open ? '▲' : '▼'}</span>
        </button>
      </div>
      {open && (
        <div style={{ position: 'absolute', top: '100%', left: 0, marginTop: 4, background: '#fff', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.18)', minWidth: 220, zIndex: 400, padding: '6px 0', overflow: 'hidden' }}>
          {sorted.length === 0 ? (
            <div style={{ padding: '10px 16px', fontSize: 13, color: '#94A3B8' }}>No resources added yet.</div>
          ) : sorted.map(r => (
            <a
              key={r.id}
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              style={{ display: 'block', padding: '9px 16px', fontSize: 13, color: '#1E293B', textDecoration: 'none', borderBottom: '0.5px solid #F1F5F9' }}
              onMouseEnter={e => e.currentTarget.style.background = '#F8FAFC'}
              onMouseLeave={e => e.currentTarget.style.background = ''}
            >
              {r.name} <span style={{ color: '#94A3B8', fontSize: 11 }}>↗</span>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

// Mobile/tablet version of the external resources widget
function MobileHazardWidget({ resources }) {
  const [open, setOpen] = useState(false)
  const sorted = [...resources].sort((a, b) => a.name.localeCompare(b.name))

  return (
    <div style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{ height: 32, padding: '0 14px', background: '#FFD700', border: 'none', borderRadius: 5, fontSize: 13, fontWeight: 600, cursor: 'pointer', color: '#111' }}
      >
        ⚡ Resources {open ? '▲' : '▼'}
      </button>
      {open && (
        <div style={{ position: 'absolute', top: '100%', left: 0, marginTop: 4, background: '#fff', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.18)', minWidth: 220, zIndex: 400, padding: '6px 0', overflow: 'hidden' }}>
          {sorted.length === 0 ? (
            <div style={{ padding: '10px 16px', fontSize: 13, color: '#94A3B8' }}>No resources added yet.</div>
          ) : sorted.map(r => (
            <a
              key={r.id}
              href={r.url}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setOpen(false)}
              style={{ display: 'block', padding: '9px 16px', fontSize: 13, color: '#1E293B', textDecoration: 'none', borderBottom: '0.5px solid #F1F5F9' }}
            >
              {r.name} <span style={{ color: '#94A3B8', fontSize: 11 }}>↗</span>
            </a>
          ))}
        </div>
      )}
    </div>
  )
}

export default function AppShell({ children }) {
  const { session, profile } = useAuth()
  const { fullName, initials } = useProfile()
  const { isAdmin } = useRole()
  const navigate = useNavigate()

  const [menuOpen, setMenuOpen]   = useState(false)
  const [gearOpen, setGearOpen]   = useState(false)
  const [statusMsg, setStatusMsg] = useState('')

  const [resources, setResources]       = useState([])
  const [showResModal, setShowResModal] = useState(false)
  const [addingRes, setAddingRes]       = useState(false)
  const [newRes, setNewRes]             = useState({ name: '', url: '' })
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [savingRes, setSavingRes]       = useState(false)

  const menuRef = useRef(null)
  const gearRef = useRef(null)

  useEffect(() => {
    function handler(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
      if (gearRef.current && !gearRef.current.contains(e.target)) setGearOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  const loadResources = useCallback(async () => {
    const { data } = await supabase.from('external_resources').select('*').order('name')
    setResources(data || [])
  }, [])

  useEffect(() => { loadResources() }, [loadResources])

  async function handleSignOut() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  async function handleBackup() {
    setGearOpen(false)
    setStatusMsg('Creating backup…')
    try {
      const { filename } = await runBackup(session, profile)
      setStatusMsg(`✓ Backup saved: ${filename}`)
    } catch (err) {
      setStatusMsg(`✗ Backup failed: ${err.message}`)
    }
    setTimeout(() => setStatusMsg(''), 5000)
  }

  async function handleRestore() {
    setGearOpen(false)
    if (!window.confirm('Restore will merge the backup file into your current database.\n\nExisting records with matching IDs will be overwritten. Records not in the backup are kept.\n\nProceed?')) return
    setStatusMsg('Selecting file…')
    try {
      const { filename } = await pickAndRestore(session, profile)
      setStatusMsg(`✓ Restore complete from: ${filename}`)
    } catch (err) {
      setStatusMsg(`✗ Restore failed: ${err.message}`)
    }
    setTimeout(() => setStatusMsg(''), 6000)
  }

  async function handleAddResource(e) {
    e.preventDefault()
    setSavingRes(true)
    let url = newRes.url.trim()
    if (url && !url.startsWith('http')) url = 'https://' + url
    await supabase.from('external_resources').insert({ name: newRes.name.trim(), url })
    setSavingRes(false)
    setNewRes({ name: '', url: '' })
    setAddingRes(false)
    loadResources()
  }

  async function handleDeleteResource() {
    if (!deleteTarget) return
    await supabase.from('external_resources').delete().eq('id', deleteTarget.id)
    setDeleteTarget(null)
    loadResources()
  }

  const tabStyle = (isActive) => ({
    padding: '12px 14px', fontSize: 13,
    color: isActive ? '#1F3864' : '#64748B',
    borderBottom: isActive ? '2px solid #1F3864' : '2px solid transparent',
    fontWeight: isActive ? 500 : 400,
    textDecoration: 'none', whiteSpace: 'nowrap', flexShrink: 0,
  })

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>

      {/* ── Topbar ── */}
      <header className="topbar">
        <img src="/logo.png" alt="OnCore Aviation" className="topbar-logo" />
        <div className="topbar-divider" />
        <div className="topbar-brand">
          <div className="topbar-brand-name">OnCore Aviation</div>
          <div className="topbar-brand-sub">Inventory Management</div>
        </div>

        <div className="topbar-center ext-res-topbar">
          <HazardWidget resources={resources} />
        </div>

        {statusMsg && (
          <span className="topbar-status" style={{ fontSize: 12, color: statusMsg.startsWith('✓') ? '#86efac' : statusMsg.startsWith('✗') ? '#fca5a5' : 'rgba(255,255,255,0.7)', maxWidth: 260, flexShrink: 0, display: 'none' }}>
            {statusMsg}
          </span>
        )}

        <div style={{ flex: 1 }} />

        {/* Gear */}
        <div style={{ position: 'relative', flexShrink: 0 }} ref={gearRef}>
          <button onClick={() => setGearOpen(v => !v)} title="Settings"
            style={{ width: 38, height: 38, borderRadius: 8, background: 'rgba(255,255,255,0.12)', border: 'none', color: '#fff', fontSize: 20, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
            ⚙
          </button>
          {gearOpen && (
            <div style={{ position: 'absolute', top: 46, right: 0, background: '#fff', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.15)', minWidth: 200, zIndex: 300, padding: '6px 0' }}>
              <div style={{ padding: '6px 16px 4px', fontSize: 11, fontWeight: 600, color: '#64748B', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Settings</div>
              <div style={{ height: 1, background: '#E2E8F0', margin: '4px 0' }} />
              {isAdmin && <>
                <button onClick={() => { setGearOpen(false); navigate('/users') }} style={dropItem}>
                  <span style={{ marginRight: 8 }}>👥</span>User Management
                </button>
                <div style={{ height: 1, background: '#E2E8F0', margin: '4px 0' }} />
              </>}
              <button onClick={handleBackup} style={dropItem}><span style={{ marginRight: 8 }}>💾</span>Backup Data</button>
              <button onClick={handleRestore} style={dropItem}><span style={{ marginRight: 8 }}>📂</span>Restore Data</button>
              <div style={{ height: 1, background: '#E2E8F0', margin: '4px 0' }} />
              <button onClick={() => { setGearOpen(false); setAddingRes(false); setShowResModal(true) }} style={dropItem}>
                <span style={{ marginRight: 8 }}>🔗</span>External Resources
              </button>
            </div>
          )}
        </div>

        {/* Avatar */}
        <div className="topbar-right" ref={menuRef} style={{ position: 'relative' }}>
          <span className="topbar-username">{fullName}</span>
          <button onClick={() => setMenuOpen(v => !v)}
            style={{ width: 38, height: 38, borderRadius: '50%', background: '#2E75B6', border: 'none', color: '#fff', fontSize: 14, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
            {initials}
          </button>
          {menuOpen && (
            <div style={{ position: 'absolute', top: 46, right: 0, background: '#fff', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.15)', minWidth: 180, zIndex: 300, padding: '6px 0' }}>
              <button onClick={() => { navigate('/profile'); setMenuOpen(false) }} style={dropItem}>My Profile</button>
              <button onClick={() => { navigate('/profile#password'); setMenuOpen(false) }} style={dropItem}>Change Password</button>
              <div style={{ height: 1, background: '#E2E8F0', margin: '4px 0' }} />
              <button onClick={handleSignOut} style={{ ...dropItem, color: '#CC2222' }}>Sign Out</button>
            </div>
          )}
        </div>
      </header>

      {/* ── External Resources bar (tablet/mobile only, shown via CSS) ── */}
      <div className="ext-res-bar" style={{ background: '#1a1a1a', borderBottom: '2px solid #FFD700', display: 'flex', alignItems: 'center', gap: 12, padding: '6px 16px' }}>
        <MobileHazardWidget resources={resources} />
      </div>

      {statusMsg && (
        <div style={{ background: statusMsg.startsWith('✓') ? '#064E3B' : statusMsg.startsWith('✗') ? '#7F1D1D' : '#1F3864', padding: '8px 16px', fontSize: 12, color: '#fff' }}>
          {statusMsg}
        </div>
      )}

      {/* ── Nav tabs ── */}
      <nav className="nav-tabs">
        {TABS.map(tab => (
          <NavLink key={tab.path} to={tab.path} style={({ isActive }) => tabStyle(isActive)}>
            {tab.label}
          </NavLink>
        ))}
      </nav>

      <main style={{ flex: 1 }}>{children}</main>

      {/* ══ External Resources Modal ══ */}
      {showResModal && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000, padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 12, width: '100%', maxWidth: 500, maxHeight: '80vh', display: 'flex', flexDirection: 'column', overflow: 'hidden' }}>
            <div style={{ padding: '20px 24px 16px', borderBottom: '0.5px solid #E2E8F0', display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexShrink: 0 }}>
              <div style={{ fontSize: 16, fontWeight: 600 }}>External Resources</div>
              <button onClick={() => { setShowResModal(false); setAddingRes(false) }} style={{ background: 'none', border: 'none', fontSize: 22, cursor: 'pointer', color: '#64748B' }}>×</button>
            </div>
            <div style={{ flex: 1, overflowY: 'auto', padding: '12px 24px' }}>
              {resources.length === 0 && !addingRes && (
                <p style={{ color: '#94A3B8', fontSize: 13, textAlign: 'center', padding: '24px 0' }}>No external resources added yet.</p>
              )}
              {[...resources].sort((a, b) => a.name.localeCompare(b.name)).map(r => (
                <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '9px 0', borderBottom: '0.5px solid #F1F5F9' }}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: 13, fontWeight: 500 }}>{r.name}</div>
                    <div style={{ fontSize: 11, color: '#94A3B8', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{r.url}</div>
                  </div>
                  <a href={r.url} target="_blank" rel="noopener noreferrer" style={{ fontSize: 12, color: '#2E75B6', textDecoration: 'none', flexShrink: 0 }}>Open ↗</a>
                  <button onClick={() => setDeleteTarget(r)}
                    style={{ background: 'none', border: '0.5px solid #FECACA', color: '#CC2222', borderRadius: 6, padding: '4px 10px', fontSize: 12, cursor: 'pointer', flexShrink: 0 }}>
                    Delete
                  </button>
                </div>
              ))}
              {addingRes && (
                <form onSubmit={handleAddResource} style={{ marginTop: 16, display: 'grid', gap: 12, background: '#F8FAFC', borderRadius: 8, padding: 16 }}>
                  <div style={{ fontSize: 13, fontWeight: 500, color: '#1F3864' }}>Add New Resource</div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <label style={{ fontSize: 12, color: '#64748B' }}>Resource Name</label>
                    <input value={newRes.name} onChange={e => setNewRes(n => ({ ...n, name: e.target.value }))} placeholder="e.g. Lycoming Parts Catalog" required autoFocus />
                  </div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                    <label style={{ fontSize: 12, color: '#64748B' }}>URL</label>
                    <input type="url" value={newRes.url} onChange={e => setNewRes(n => ({ ...n, url: e.target.value }))} placeholder="https://…" required />
                  </div>
                  <div style={{ display: 'flex', gap: 8, justifyContent: 'flex-end' }}>
                    <button type="button" onClick={() => { setAddingRes(false); setNewRes({ name: '', url: '' }) }}
                      style={{ height: 34, padding: '0 14px', background: '#fff', border: '0.5px solid #CBD5E1', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>Cancel</button>
                    <button type="submit" disabled={savingRes}
                      style={{ height: 34, padding: '0 14px', background: '#1F3864', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>
                      {savingRes ? 'Saving…' : 'Save Resource'}
                    </button>
                  </div>
                </form>
              )}
            </div>
            <div style={{ padding: '14px 24px', borderTop: '0.5px solid #E2E8F0', flexShrink: 0, display: 'flex', justifyContent: 'space-between' }}>
              {!addingRes
                ? <button onClick={() => setAddingRes(true)} style={{ height: 34, padding: '0 16px', background: '#1F3864', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>+ Add Resource</button>
                : <div />
              }
              <button onClick={() => { setShowResModal(false); setAddingRes(false) }}
                style={{ height: 34, padding: '0 16px', background: '#fff', border: '0.5px solid #CBD5E1', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>
                Done
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ══ Delete Resource Confirmation ══ */}
      {deleteTarget && (
        <div style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1100, padding: 20 }}>
          <div style={{ background: '#fff', borderRadius: 12, padding: 28, maxWidth: 360, width: '100%', textAlign: 'center' }}>
            <div style={{ fontSize: 32, marginBottom: 12 }}>🗑️</div>
            <div style={{ fontSize: 16, fontWeight: 600, marginBottom: 8 }}>Delete Resource?</div>
            <div style={{ fontSize: 13, color: '#64748B', marginBottom: 24 }}>
              Are you sure you want to delete <strong>"{deleteTarget.name}"</strong>?<br />This cannot be undone.
            </div>
            <div style={{ display: 'flex', gap: 10, justifyContent: 'center' }}>
              <button onClick={() => setDeleteTarget(null)} style={{ height: 38, padding: '0 20px', background: '#fff', border: '0.5px solid #CBD5E1', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>No, Keep It</button>
              <button onClick={handleDeleteResource} style={{ height: 38, padding: '0 20px', background: '#CC2222', color: '#fff', border: 'none', borderRadius: 8, fontSize: 13, cursor: 'pointer' }}>Yes, Delete</button>
            </div>
          </div>
        </div>
      )}

    </div>
  )
}

const dropItem = {
  display: 'block', width: '100%', padding: '9px 16px',
  background: 'none', border: 'none', textAlign: 'left',
  fontSize: 13, cursor: 'pointer', color: '#1E293B',
}
