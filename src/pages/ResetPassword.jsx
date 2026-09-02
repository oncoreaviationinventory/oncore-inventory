import React, { useState, useEffect } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function ResetPassword() {
  const navigate = useNavigate()

  // Step 1: request reset
  const [email,   setEmail]   = useState('')
  const [sent,    setSent]    = useState(false)

  // Step 2: set new password (after clicking the email link)
  const [isRecovery,     setIsRecovery]     = useState(false)
  const [newPassword,    setNewPassword]    = useState('')
  const [confirmPassword,setConfirmPassword]= useState('')
  const [passwordUpdated,setPasswordUpdated]= useState(false)

  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)

  useEffect(() => {
    // Supabase fires PASSWORD_RECOVERY when the user arrives via the reset email link
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'PASSWORD_RECOVERY') setIsRecovery(true)
    })
    return () => subscription.unsubscribe()
  }, [])

  async function handleRequestReset(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    const { error } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo: `${window.location.origin}/reset-password`,
    })
    setLoading(false)
    if (error) setError(error.message)
    else setSent(true)
  }

  async function handleSetPassword(e) {
    e.preventDefault()
    if (newPassword !== confirmPassword) { setError('Passwords do not match.'); return }
    if (newPassword.length < 6) { setError('Password must be at least 6 characters.'); return }
    setError('')
    setLoading(true)
    const { error } = await supabase.auth.updateUser({ password: newPassword })
    setLoading(false)
    if (error) { setError(error.message); return }
    setPasswordUpdated(true)
    setTimeout(async () => {
      await supabase.auth.signOut()
      navigate('/login')
    }, 2500)
  }

  // ── Password successfully updated ──────────────────────────────────────────
  if (passwordUpdated) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-logo"><img src="/logo.png" alt="OnCore Aviation" /></div>
          <h1 className="auth-title">Password Updated</h1>
          <div style={{ textAlign: 'center', color: '#22863A' }}>
            <p style={{ fontSize: 32, marginBottom: 12 }}>✓</p>
            <p>Your password has been updated.</p>
            <p style={{ marginTop: 8, fontSize: 13, color: '#64748B' }}>Redirecting to sign in…</p>
          </div>
        </div>
      </div>
    )
  }

  // ── Set new password (arrived via email link) ──────────────────────────────
  if (isRecovery) {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-logo"><img src="/logo.png" alt="OnCore Aviation" /></div>
          <h1 className="auth-title">Set New Password</h1>
          <form onSubmit={handleSetPassword} className="form-grid">
            <div className="form-group">
              <label className="form-label">New Password</label>
              <input type="password" value={newPassword} onChange={e => setNewPassword(e.target.value)} required autoFocus minLength={6} />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input type="password" value={confirmPassword} onChange={e => setConfirmPassword(e.target.value)} required />
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center', height: 40 }}>
              {loading ? 'Updating…' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    )
  }

  // ── Request reset email ────────────────────────────────────────────────────
  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo"><img src="/logo.png" alt="OnCore Aviation" /></div>
        <h1 className="auth-title">Reset Password</h1>
        {sent ? (
          <div style={{ textAlign: 'center' }}>
            <p style={{ marginBottom: 16 }}>Check your email for a reset link.</p>
            <Link to="/login">Back to sign in</Link>
          </div>
        ) : (
          <form onSubmit={handleRequestReset} className="form-grid">
            <div className="form-group">
              <label className="form-label">Email</label>
              <input type="email" value={email} onChange={e => setEmail(e.target.value)} required autoFocus />
            </div>
            {error && <p className="form-error">{error}</p>}
            <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center', height: 40 }}>
              {loading ? 'Sending…' : 'Send Reset Link'}
            </button>
            <p style={{ textAlign: 'center', fontSize: 13 }}><Link to="/login">Back to sign in</Link></p>
          </form>
        )}
      </div>
    </div>
  )
}
