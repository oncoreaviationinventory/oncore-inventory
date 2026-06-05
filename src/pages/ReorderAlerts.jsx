import React, { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'

export default function ReorderAlerts() {
  const [rows, setRows] = useState([])

  useEffect(() => {
    async function load() {
      const { data } = await supabase
        .from('inventory')
        .select('*')
        .eq('ownership', 'School-Owned')
        .order('location')
      setRows((data || []).filter(r => r.qty_on_hand <= r.reorder_level))
    }
    load()
  }, [])

  return (
    <div className="page">
      <div className="page-header">
        <h1 className="page-title">Reorder Alerts</h1>
        <p className="page-subtitle">School-owned parts at or below reorder level</p>
      </div>

      {rows.length === 0 ? (
        <div className="empty-state">
          <p style={{ fontSize: 32, marginBottom: 12 }}>✓</p>
          <p style={{ fontSize: 16, fontWeight: 500, marginBottom: 4 }}>All stocked up</p>
          <p>No school-owned parts are below reorder level.</p>
        </div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr><th>Part #</th><th>Description</th><th>Location</th><th>Qty</th><th>Reorder Level</th><th>Order Qty</th><th>Supplier</th></tr>
            </thead>
            <tbody>
              {rows.map(r => (
                <tr key={r.id} className="low-stock">
                  <td>{r.part_number}</td>
                  <td>{r.part_name}</td>
                  <td>{r.location}</td>
                  <td className="qty-low">{r.qty_on_hand}</td>
                  <td>{r.reorder_level}</td>
                  <td>{r.reorder_qty}</td>
                  <td>{r.supplier || '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
