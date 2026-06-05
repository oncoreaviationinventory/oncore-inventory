import React, { useState, useRef, useEffect } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useProfile } from '../hooks/useProfile'

const TABS = [
  { label: 'Dashboard', path: '/dashboard' },
  { label: 'Master Inventory', path: '/inventory' },
  { label: 'Parts Transaction Log', path: '/transactions' },
  { label: 'Cores – Rebuild & Overhaul', path: '/cores' },
  { label: 'Reorder Alerts', path: '/reorder' },
  { label: 'Vendor Stock Register', path: '/vendor' },
]

export default function AppShell({ children }) {
  const { fullName, initials } = useProfile()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const menuRef = useRef(null)

  useEffect(() => {
    function handler(e) {
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false)
    }
    document.addEventListener('mousedown', handler)
    return () => document.removeEventListener('mousedown', handler)
  }, [])

  async function handleSignOut() {
    await supabase.auth.signOut()
    navigate('/login')
  }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Topbar */}
      <header style={{ background: '#1F3864', height: 56, display: 'flex', alignItems: 'center', padding: '0 20px', gap: 14, flexShrink: 0 }}>
        <img src="/logo.png" alt="OnCore Aviation" style={{ height: 46, width: 'auto', objectFit: 'contain' }} />
        <div style={{ width: 1, height: 32, background: 'rgba(255,255,255,0.25)' }} />
        <div>
          <div style={{ fontSize: 15, fontWeight: 500, color: '#fff' }}>OnCore Aviation</div>
          <div style={{ fontSize: 11, color: 'rgba(255,255,255,0.55)' }}>Inventory Management</div>
        </div>
        <div style={{ flex: 1 }} />
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, position: 'relative' }} ref={menuRef}>
          <span style={{ fontSize: 13, color: '#fff' }}>{fullName}</span>
          <button
            onClick={() => setMenuOpen(v => !v)}
            style={{ width: 34, height: 34, borderRadius: '50%', background: '#2E75B6', border: 'none', color: '#fff', fontSize: 13, fontWeight: 600, cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center' }}
          >
            {initials}
          </button>
          {menuOpen && (
            <div style={{ position: 'absolute', top: 42, right: 0, background: '#fff', borderRadius: 10, boxShadow: '0 4px 20px rgba(0,0,0,0.15)', minWidth: 180, zIndex: 200, padding: '6px 0' }}>
              <button className="dropdown-item" onClick={() => { navigate('/profile'); setMenuOpen(false) }} style={dropItem}>My Profile</button>
              <button className="dropdown-item" onClick={() => { navigate('/profile#password'); setMenuOpen(false) }} style={dropItem}>Change Password</button>
              <div style={{ height: 1, background: '#E2E8F0', margin: '4px 0' }} />
              <button className="dropdown-item" onClick={handleSignOut} style={{ ...dropItem, color: '#CC2222' }}>Sign Out</button>
            </div>
          )}
        </div>
      </header>

      {/* Nav tabs */}
      <nav style={{ background: '#fff', borderBottom: '0.5px solid rgba(0,0,0,0.1)', display: 'flex', padding: '0 20px', gap: 0, flexShrink: 0 }}>
        {TABS.map(tab => (
          <NavLink
            key={tab.path}
            to={tab.path}
            style={({ isActive }) => ({
              padding: '12px 14px',
              fontSize: 13,
              color: isActive ? '#1F3864' : '#64748B',
              borderBottom: isActive ? '2px solid #1F3864' : '2px solid transparent',
              fontWeight: isActive ? 500 : 400,
              textDecoration: 'none',
              whiteSpace: 'nowrap',
            })}
          >
            {tab.label}
          </NavLink>
        ))}
      </nav>

      {/* Page content */}
      <main style={{ flex: 1 }}>
        {children}
      </main>
    </div>
  )
}

const dropItem = {
  display: 'block',
  width: '100%',
  padding: '9px 16px',
  background: 'none',
  border: 'none',
  textAlign: 'left',
  fontSize: 13,
  cursor: 'pointer',
  color: '#1E293B',
}
