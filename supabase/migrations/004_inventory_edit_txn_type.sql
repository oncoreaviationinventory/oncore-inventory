-- Add Inventory Edit as a valid transaction type
ALTER TABLE transactions DROP CONSTRAINT IF EXISTS transactions_txn_type_check;
ALTER TABLE transactions ADD CONSTRAINT transactions_txn_type_check
  CHECK (txn_type IN (
    'New Inventory',
    'Inventory Transfer',
    'Maintenance Use',
    'Inventory Edit',
    'System Backup',
    'System Restore'
  ));
