import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'
import { useRole } from '../hooks/useRole'
import { useNavigate } from 'react-router-dom'
import { ROLES } from '../lib/constants'

export default function UserManagement() {
  const { session } = useAuth()
  const { isAdmin } = useRole()
  const navigate = useNavigate()
  const [users,   setUsers]   = useState([])
  const [loading, setLoading] = useState(true)
  const [saving,  setSaving]  = useState(null) // id of row being saved

  useEffect(() => {
    // Only System Administrators may access this page
    if (!isAdmin) { navigate('/dashboard'); return }
    load()
  }, [isAdmin])

  async function load() {
    setLoading(true)
    const { data } = await supabase.from('profiles').select('*').order('last_name').order('first_name')
    setUsers(data || [])
    setLoading(false)
  }

  async function updateRole(id, role) {
    setSaving(id)
    await supabase.from('profiles').update({ role }).eq('id', id)
    setUsers(u => u.map(r => r.id === id ? { ...r, role } : r))
    setSaving(null)
  }

  async function setDisabled(id, disabled) {
    if (id === session?.user?.id) return // cannot disable yourself
    const confirmMsg = disabled
      ? 'Disable this account? The user will not be able to log in until re-enabled.'
      : 'Re-enable this account?'
    if (!window.confirm(confirmMsg)) return
    await supabase.from('profiles').update({
      disabled,
      disabled_at: disabled ? new Date().toISOString() : null,
    }).eq('id', id)
    setUsers(u => u.map(r => r.id === id ? { ...r, disabled, disabled_at: disabled ? new Date().toISOString() : null } : r))
  }

  async function deleteUser(id) {
    if (id === session?.user?.id) return
    if (!window.confirm('Permanently delete this account? The user will be disabled and cannot re-register with the same email.\n\n(Note: removing the account from the authentication system requires a separate admin action in Supabase.)')) return
    await supabase.from('profiles').update({ disabled: true, disabled_at: new Date().toISOString() }).eq('id', id)
    setUsers(u => u.map(r => r.id === id ? { ...r, disabled: true } : r))
  }

  const fmt = (ts) => {
    if (!ts) return '—'
    return new Date(ts).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })
  }

  const myId = session?.user?.id

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">User Management</h1>
        <p className="page-subtitle">Manage accounts and roles for OnCore Aviation Inventory</p>
      </div>

      {loading ? (
        <div style={{ padding: 40, textAlign: 'center', color: '#64748B' }}>Loading users…</div>
      ) : (
        <>
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Role</th>
                  <th>Last Login</th>
                  <th>Status</th>
                  <th style={{ textAlign: 'center' }}>Actions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u.id} style={{ opacity: u.disabled ? 0.55 : 1 }}>
                    <td>
                      {(u.first_name || u.last_name)
                        ? <>{u.first_name} {u.last_name}</>
                        : <span style={{ color: '#94A3B8', fontStyle: 'italic' }}>No name on file</span>
                      }
                      {u.id === myId && <span style={{ fontSize: 11, color: '#2E75B6', marginLeft: 6 }}>(you)</span>}
                    </td>
                    <td style={{ fontSize: 13, color: '#64748B' }}>{u.email || '—'}</td>
                    <td>
                      {u.id === myId ? (
                        <span style={{ fontSize: 13, fontWeight: 500 }}>{u.role}</span>
                      ) : (
                        <select
                          value={u.role || 'Viewer'}
                          onChange={e => updateRole(u.id, e.target.value)}
                          disabled={saving === u.id}
                          style={{ height: 28, fontSize: 12, padding: '0 6px', minWidth: 210 }}
                        >
                          {ROLES.map(r => <option key={r}>{r}</option>)}
                        </select>
                      )}
                    </td>
                    <td style={{ fontSize: 12, color: '#64748B' }}>{fmt(u.last_login_at)}</td>
                    <td>
                      {u.disabled
                        ? <span style={{ fontSize: 12, fontWeight: 600, color: '#CC2222' }}>Disabled</span>
                        : <span style={{ fontSize: 12, fontWeight: 600, color: '#22863A' }}>Active</span>
                      }
                    </td>
                    <td style={{ textAlign: 'center' }}>
                      {u.id !== myId && (
                        <div style={{ display: 'flex', gap: 6, justifyContent: 'center', alignItems: 'center' }}>
                          {/* Disable / Enable toggle */}
                          <button
                            onClick={() => setDisabled(u.id, !u.disabled)}
                            title={u.disabled ? 'Re-enable account' : 'Disable account'}
                            style={{
                              background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: 2, lineHeight: 1,
                              color: u.disabled ? '#22863A' : '#CC2222',
                            }}
                          >
                            {u.disabled ? '✅' : '🚫'}
                          </button>
                          {/* Delete (permanent disable) */}
                          {!u.disabled && (
                            <button
                              onClick={() => deleteUser(u.id)}
                              title="Delete user"
                              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, padding: 2, lineHeight: 1, color: '#94A3B8' }}
                            >
                              🗑️
                            </button>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div style={{ marginTop: 24, padding: '14px 16px', background: '#F8FAFC', borderRadius: 8, fontSize: 12, color: '#64748B', border: '0.5px solid #E2E8F0', lineHeight: 1.6 }}>
            <strong>How it works:</strong> New users register via the Create Account page and appear here once they sign up. Assign their role to control what they can see and do. Disabling an account prevents login but does not delete it — the same email cannot re-register while the account is disabled. Role changes take effect on the user's next page load.
          </div>
        </>
      )}
    </div>
  )
}
