import React, { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'

export default function Register() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', email: '', password: '', confirm: '' })
  const [error,   setError]   = useState('')
  const [loading, setLoading] = useState(false)

  function set(key) { return e => setForm(f => ({ ...f, [key]: e.target.value })) }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    if (form.password !== form.confirm) { setError('Passwords do not match.'); return }
    setLoading(true)

    // Block re-registration if a disabled account exists with this email
    const { data: existing } = await supabase
      .from('profiles')
      .select('disabled')
      .eq('email', form.email.toLowerCase().trim())
      .maybeSingle()

    if (existing?.disabled) {
      setLoading(false)
      setError('An account with this email exists but has been disabled. Please contact your System Administrator.')
      return
    }

    const { data, error: signUpError } = await supabase.auth.signUp({ email: form.email, password: form.password })
    if (signUpError) { setLoading(false); setError(signUpError.message); return }

    const userId = data.user?.id
    if (userId) {
      // Upsert so the auto-trigger's empty-string placeholder gets overwritten with real data
      await supabase.from('profiles').upsert({
        id:         userId,
        first_name: form.firstName.trim(),
        last_name:  form.lastName.trim(),
        phone:      form.phone.trim() || null,
        email:      form.email.toLowerCase().trim(),
        role:       'Viewer',
      })
    }

    setLoading(false)
    navigate('/dashboard')
  }

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-logo">
          <img src="/logo.png" alt="OnCore Aviation" />
        </div>
        <h1 className="auth-title">Create Account</h1>
        <form onSubmit={handleSubmit} className="form-grid">
          <div className="form-grid-2">
            <div className="form-group">
              <label className="form-label">First Name</label>
              <input value={form.firstName} onChange={set('firstName')} required />
            </div>
            <div className="form-group">
              <label className="form-label">Last Name</label>
              <input value={form.lastName} onChange={set('lastName')} required />
            </div>
          </div>
          <div className="form-group">
            <label className="form-label">Phone</label>
            <input type="tel" value={form.phone} onChange={set('phone')} />
          </div>
          <div className="form-group">
            <label className="form-label">Email</label>
            <input type="email" value={form.email} onChange={set('email')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input type="password" value={form.password} onChange={set('password')} required />
          </div>
          <div className="form-group">
            <label className="form-label">Confirm Password</label>
            <input type="password" value={form.confirm} onChange={set('confirm')} required />
          </div>
          {error && <p className="form-error">{error}</p>}
          <button type="submit" className="btn-primary" disabled={loading} style={{ width: '100%', justifyContent: 'center', height: 40 }}>
            {loading ? 'Creating account…' : 'Create Account'}
          </button>
        </form>
        <p style={{ marginTop: 16, textAlign: 'center', fontSize: 13 }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      </div>
    </div>
  )
}
