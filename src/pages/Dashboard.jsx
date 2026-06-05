import React, { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useProfile } from '../hooks/useProfile'
import Badge from '../components/Badge'

function MetricCard({ label, value, className, onClick }) {
  const clickable = !!onClick
  return (
    <div
      className="metric-card"
      onClick={onClick}
      style={{ cursor: clickable ? 'pointer' : 'default', transition: 'box-shadow 0.15s' }}
      onMouseEnter={e => { if (clickable) e.currentTarget.style.boxShadow = '0 2px 12px rgba(0,0,0,0.10)' }}
      onMouseLeave={e => { if (clickable) e.currentTarget.style.boxShadow = '' }}
    >
      <div className="metric-label">{label}</div>
      <div className={`metric-value ${className || ''}`}>{value}</div>
      {clickable && <div style={{ fontSize: 11, color: '#2E75B6', marginTop: 4 }}>View →</div>}
    </div>
  )
}

export default function Dashboard() {
  const { profile } = useProfile()
  const navigate = useNavigate()
  const [stats, setStats] = useState(null)
  const [recentTxns, setRecentTxns] = useState([])

  useEffect(() => {
    async function load() {
      const [invRes, coresRes, txnRes] = await Promise.all([
        supabase.from('inventory').select('location,ownership,qty_on_hand,unit_cost,reorder_level'),
        supabase.from('cores').select('status,est_value_returned'),
        supabase.from('transactions').select('txn_date,part_name,txn_type,qty,to_location,tail_number,logged_by_name,created_at').order('created_at', { ascending: false }).limit(5),
      ])
      const inv = invRes.data || []
      const cores = coresRes.data || []
      const schoolOwned = inv.filter(r => r.ownership === 'School-Owned')
      setStats({
        kbuf: schoolOwned.filter(r => r.location === 'KBUF').length,
        kgvq: schoolOwned.filter(r => r.location === 'KGVQ').length,
        kroc: schoolOwned.filter(r => r.location === 'KROC').length,
        totalValue: schoolOwned.reduce((s, r) => s + (r.qty_on_hand * r.unit_cost), 0),
        schoolOwnedCount: schoolOwned.length,
        vendorCount: inv.filter(r => r.ownership === 'Vendor-Stocked').length,
        lowStock: schoolOwned.filter(r => r.qty_on_hand <= r.reorder_level).length,
        coresOut: cores.filter(r => r.status === 'Out').length,
        coresOverdue: cores.filter(r => r.status === 'Overdue').length,
        coresPendingCredit: cores.filter(r => r.status === 'Pending Credit').length,
        coresReturnValue: cores.filter(r => ['Out','Overdue','Pending Credit'].includes(r.status)).reduce((s, r) => s + (r.est_value_returned || 0), 0),
      })
      setRecentTxns(txnRes.data || [])
    }
    load()
  }, [])

  const fmt = (n) => `$${Number(n || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Welcome back, {profile?.first_name || ''}.</h1>
        <p className="page-subtitle">Live summary across all locations</p>
      </div>

      {stats && <>
        <div className="metric-row">
          <MetricCard label="KBUF – Buffalo"       value={stats.kbuf}  onClick={() => navigate('/inventory?loc=KBUF')} />
          <MetricCard label="KGVQ – Batavia"       value={stats.kgvq}  onClick={() => navigate('/inventory?loc=KGVQ')} />
          <MetricCard label="KROC – Rochester"     value={stats.kroc}  onClick={() => navigate('/inventory?loc=KROC')} />
          <MetricCard label="Total Inventory Value" value={fmt(stats.totalValue)} onClick={() => navigate('/inventory?own=School-Owned')} />
        </div>
        <div className="metric-row">
          <MetricCard label="School-Owned Parts"   value={stats.schoolOwnedCount} onClick={() => navigate('/inventory?own=School-Owned')} />
          <MetricCard label="Vendor-Stocked Parts" value={stats.vendorCount}      onClick={() => navigate('/inventory?own=Vendor-Stocked')} />
          <MetricCard label="Items at Reorder Level" value={stats.lowStock} className={stats.lowStock > 0 ? 'red' : ''} onClick={() => navigate('/reorder')} />
          <div className="metric-card" />
        </div>
        <div className="metric-row">
          <MetricCard label="Out for Rebuild"  value={stats.coresOut}          onClick={() => navigate('/cores?status=Out')} />
          <MetricCard label="Overdue"          value={stats.coresOverdue}      className={stats.coresOverdue > 0 ? 'red' : ''}  onClick={() => navigate('/cores?status=Overdue')} />
          <MetricCard label="Pending Credit"   value={stats.coresPendingCredit} className={stats.coresPendingCredit > 0 ? 'amber' : ''} onClick={() => navigate('/cores?status=Pending Credit')} />
          <MetricCard label="Est. Return Value" value={fmt(stats.coresReturnValue)} onClick={() => navigate('/cores')} />
        </div>
      </>}

      <div style={{ marginTop: 8 }}>
        <h2 style={{ fontSize: 14, fontWeight: 500, marginBottom: 12 }}>Recent Transactions</h2>
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Date</th><th>Part</th><th>Type</th><th>Qty</th><th>Aircraft / Destination</th><th>Logged By</th></tr>
            </thead>
            <tbody>
              {recentTxns.length === 0 ? (
                <tr><td colSpan={6} style={{ textAlign: 'center', color: '#64748B', padding: 24 }}>No transactions yet.</td></tr>
              ) : recentTxns.map(t => (
                <tr key={t.created_at}>
                  <td>{t.txn_date}</td>
                  <td>{t.part_name}</td>
                  <td><Badge value={t.txn_type} /></td>
                  <td>{t.qty}</td>
                  <td>{t.tail_number || t.to_location || '—'}</td>
                  <td style={{ fontWeight: 700 }}>{t.logged_by_name}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
