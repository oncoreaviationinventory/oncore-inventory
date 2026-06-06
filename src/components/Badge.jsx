import React from 'react'

const colorMap = {
  'New Inventory': 'badge-green',
  'Inventory Transfer': 'badge-blue',
  'Maintenance Use': 'badge-purple',
  'Inventory Edit': 'badge-orange',
  'System Backup': 'badge-gray',
  'System Restore': 'badge-gray',
  'School-Owned': 'badge-blue',
  'Vendor-Stocked': 'badge-orange',
  'Out': 'badge-blue',
  'Overdue': 'badge-red',
  'Returned': 'badge-green',
  'Pending Credit': 'badge-amber',
}

export default function Badge({ value }) {
  const cls = colorMap[value] || 'badge-gray'
  return <span className={`badge ${cls}`}>{value}</span>
}
