-- OnCore Aviation Inventory — v1.2 Migration
-- Run in Supabase SQL Editor

-- ── Inventory: new fields ──────────────────────────────────────────────────
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS uom TEXT NOT NULL DEFAULT 'ea';
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS lead_time_days INTEGER;
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS po_status TEXT NOT NULL DEFAULT 'None';
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS snooze_until DATE;
ALTER TABLE inventory ADD COLUMN IF NOT EXISTS reorder_owner TEXT;

-- ── Profiles: roles, disabled flag, email, last login ─────────────────────
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS email TEXT;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS disabled BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS disabled_at TIMESTAMPTZ;
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS last_login_at TIMESTAMPTZ;

-- Migrate old role values to new 4-tier system
UPDATE profiles
SET role = CASE
  WHEN role = 'System Administrator' THEN 'System Administrator'
  WHEN role = 'Purchasing and Parts Manager' THEN 'Purchasing and Parts Manager'
  WHEN role = 'Inventory Operator' THEN 'Inventory Operator'
  ELSE 'Viewer'
END;

-- Elevate todd@oncoreaviation.com to System Administrator
UPDATE profiles
SET role = 'System Administrator',
    email = 'todd@oncoreaviation.com'
WHERE id = (SELECT id FROM auth.users WHERE email = 'todd@oncoreaviation.com');

-- ── Profiles RLS: allow all authenticated users to read all profiles ───────
-- (needed for User Management page)
DROP POLICY IF EXISTS "profiles_select" ON profiles;
CREATE POLICY "profiles_select" ON profiles
  FOR SELECT USING (auth.role() = 'authenticated');

-- Security-definer function checks System Admin role without RLS recursion
CREATE OR REPLACE FUNCTION is_system_admin()
RETURNS BOOLEAN AS $$
  SELECT EXISTS (
    SELECT 1 FROM profiles
    WHERE id = auth.uid()
      AND role = 'System Administrator'
      AND NOT disabled
  );
$$ LANGUAGE sql SECURITY DEFINER STABLE;

-- System Admin can update any profile; others can only update their own
DROP POLICY IF EXISTS "profiles_update" ON profiles;
CREATE POLICY "profiles_update" ON profiles
  FOR UPDATE USING (auth.uid() = id OR is_system_admin());
