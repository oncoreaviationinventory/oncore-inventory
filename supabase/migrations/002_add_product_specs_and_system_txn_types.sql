-- Add product specs URL to inventory
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS product_specs_url TEXT;

-- Expand transactions txn_type to include system events
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_txn_type_check;
ALTER TABLE transactions ADD CONSTRAINT transactions_txn_type_check
  CHECK (txn_type IN (
    'New Inventory',
    'Inventory Transfer',
    'Maintenance Use',
    'System Backup',
    'System Restore'
  ));
