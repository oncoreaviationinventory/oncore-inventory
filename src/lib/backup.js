import { supabase } from './supabase'

const TABLES = ['inventory', 'transactions', 'cores', 'vendor_stock', 'profiles']

export async function runBackup(session, profile) {
  const fullName = profile ? `${profile.first_name} ${profile.last_name}` : 'Unknown'

  // Fetch all tables
  const results = await Promise.all(
    TABLES.map(t => supabase.from(t).select('*').then(r => ({ table: t, rows: r.data || [] })))
  )

  const backup = {
    version: 1,
    created_at: new Date().toISOString(),
    created_by: fullName,
    tables: Object.fromEntries(results.map(r => [r.table, r.rows])),
  }

  // Trigger browser download
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  const dateStr = new Date().toISOString().slice(0, 10)
  a.href = url
  a.download = `oncore-inventory-backup-${dateStr}.json`
  a.click()
  URL.revokeObjectURL(url)

  // Log to transaction table
  await supabase.from('transactions').insert({
    txn_id: `SYS-${Date.now()}`,
    txn_date: new Date().toISOString().slice(0, 10),
    txn_type: 'System Backup',
    part_number: 'SYSTEM',
    part_name: 'Data Backup',
    qty: results.reduce((s, r) => s + r.rows.length, 0),
    from_location: 'ALL',
    logged_by_id: session?.user?.id,
    logged_by_name: fullName,
    notes: `Backup file: oncore-inventory-backup-${dateStr}.json`,
  })

  return { ok: true, filename: `oncore-inventory-backup-${dateStr}.json` }
}

export function pickAndRestore(session, profile) {
  return new Promise((resolve, reject) => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.json'
    input.onchange = async (e) => {
      const file = e.target.files[0]
      if (!file) return resolve({ ok: false, message: 'No file selected.' })
      try {
        const text = await file.text()
        const backup = JSON.parse(text)
        if (!backup.tables) throw new Error('Invalid backup file.')
        await restoreFromBackup(backup, session, profile)
        resolve({ ok: true, filename: file.name })
      } catch (err) {
        reject(err)
      }
    }
    input.click()
  })
}

async function restoreFromBackup(backup, session, profile) {
  const fullName = profile ? `${profile.first_name} ${profile.last_name}` : 'Unknown'

  // Restore each table via upsert (preserves records not in backup)
  for (const table of TABLES) {
    const rows = backup.tables[table]
    if (!rows || rows.length === 0) continue
    // Upsert in batches of 100
    for (let i = 0; i < rows.length; i += 100) {
      await supabase.from(table).upsert(rows.slice(i, i + 100), { onConflict: 'id' })
    }
  }

  // Log the restore event
  const totalRows = TABLES.reduce((s, t) => s + (backup.tables[t]?.length || 0), 0)
  await supabase.from('transactions').insert({
    txn_id: `SYS-${Date.now()}`,
    txn_date: new Date().toISOString().slice(0, 10),
    txn_type: 'System Restore',
    part_number: 'SYSTEM',
    part_name: 'Data Restore',
    qty: totalRows,
    from_location: 'ALL',
    logged_by_id: session?.user?.id,
    logged_by_name: fullName,
    notes: `Restored from backup created ${backup.created_at} by ${backup.created_by}`,
  })
}
