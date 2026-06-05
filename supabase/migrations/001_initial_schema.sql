-- OnCore Aviation Inventory Management System
-- Initial Schema

-- Profiles (extends Supabase auth.users)
CREATE TABLE profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  first_name TEXT NOT NULL,
  last_name TEXT NOT NULL,
  phone TEXT,
  role TEXT DEFAULT 'Staff',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Inventory
CREATE TABLE inventory (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  part_number TEXT NOT NULL,
  part_name TEXT NOT NULL,
  category TEXT NOT NULL,
  location TEXT NOT NULL,
  ownership TEXT NOT NULL CHECK (ownership IN ('School-Owned','Vendor-Stocked')),
  qty_on_hand INTEGER NOT NULL DEFAULT 0,
  reorder_level INTEGER NOT NULL DEFAULT 0,
  reorder_qty INTEGER NOT NULL DEFAULT 0,
  unit_cost NUMERIC(10,2) NOT NULL DEFAULT 0,
  bin_shelf TEXT,
  supplier TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Transactions (insert-only audit trail)
CREATE TABLE transactions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  txn_id TEXT NOT NULL,
  txn_date DATE NOT NULL,
  txn_type TEXT NOT NULL CHECK (txn_type IN ('New Inventory','Inventory Transfer','Maintenance Use')),
  part_number TEXT NOT NULL,
  part_name TEXT NOT NULL,
  qty INTEGER NOT NULL,
  from_location TEXT NOT NULL,
  to_location TEXT,
  tail_number TEXT,
  work_order TEXT,
  maintenance_vendor TEXT,
  logged_by_id UUID REFERENCES profiles(id),
  logged_by_name TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Cores (rebuild & overhaul tracking)
CREATE TABLE cores (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  record_id TEXT NOT NULL,
  part_number TEXT NOT NULL,
  part_name TEXT NOT NULL,
  tail_number TEXT NOT NULL,
  location TEXT NOT NULL,
  removal_vendor TEXT NOT NULL,
  date_shipped DATE,
  overhaul_vendor TEXT NOT NULL,
  overhaul_cost NUMERIC(10,2) DEFAULT 0,
  core_credit_expected NUMERIC(10,2) DEFAULT 0,
  est_value_returned NUMERIC(10,2) DEFAULT 0,
  expected_return_date DATE,
  date_returned DATE,
  status TEXT NOT NULL CHECK (status IN ('Out','Overdue','Returned','Pending Credit')),
  logged_by_id UUID REFERENCES profiles(id),
  logged_by_name TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Vendor stock register
CREATE TABLE vendor_stock (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  part_number TEXT NOT NULL,
  part_name TEXT NOT NULL,
  category TEXT,
  vendor_name TEXT NOT NULL,
  vendor_contact TEXT,
  qty_available INTEGER DEFAULT 0,
  unit_cost NUMERIC(10,2) DEFAULT 0,
  lead_time_days INTEGER DEFAULT 1,
  applicable_aircraft TEXT,
  location_served TEXT NOT NULL,
  last_verified_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Row Level Security
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE cores ENABLE ROW LEVEL SECURITY;
ALTER TABLE vendor_stock ENABLE ROW LEVEL SECURITY;

-- Profiles: users can only read/update their own row
CREATE POLICY "profiles_select" ON profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "profiles_update" ON profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "profiles_insert" ON profiles FOR INSERT WITH CHECK (auth.uid() = id);

-- Inventory: all authenticated users can read; authenticated users can insert/update
CREATE POLICY "inventory_select" ON inventory FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "inventory_insert" ON inventory FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "inventory_update" ON inventory FOR UPDATE USING (auth.role() = 'authenticated');

-- Transactions: all authenticated users can read and insert; NO DELETE for application users
CREATE POLICY "transactions_select" ON transactions FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "transactions_insert" ON transactions FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Cores: all authenticated users can read, insert, update
CREATE POLICY "cores_select" ON cores FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "cores_insert" ON cores FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "cores_update" ON cores FOR UPDATE USING (auth.role() = 'authenticated');

-- Vendor stock: all authenticated users can read, insert, update
CREATE POLICY "vendor_stock_select" ON vendor_stock FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "vendor_stock_insert" ON vendor_stock FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "vendor_stock_update" ON vendor_stock FOR UPDATE USING (auth.role() = 'authenticated');

-- Auto-create profile on user signup
CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, first_name, last_name)
  VALUES (NEW.id, '', '')
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION handle_new_user();
