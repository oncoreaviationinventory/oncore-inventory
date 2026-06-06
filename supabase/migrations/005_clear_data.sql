-- ⚠️  CLEAR ALL APP DATA — run once before go-live
-- This deletes all rows but keeps the table structures and policies intact.
-- Profiles (user accounts) are preserved — only inventory data is cleared.

TRUNCATE TABLE transactions  RESTART IDENTITY CASCADE;
TRUNCATE TABLE cores         RESTART IDENTITY CASCADE;
TRUNCATE TABLE vendor_stock  RESTART IDENTITY CASCADE;
TRUNCATE TABLE inventory     RESTART IDENTITY CASCADE;

-- Optional: clear external resources too
-- TRUNCATE TABLE external_resources RESTART IDENTITY CASCADE;
