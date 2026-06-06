-- External Resources table (shared links accessible from the topbar)
CREATE TABLE external_resources (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name TEXT NOT NULL,
  url TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE external_resources ENABLE ROW LEVEL SECURITY;

CREATE POLICY "er_select" ON external_resources FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "er_insert" ON external_resources FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "er_delete" ON external_resources FOR DELETE USING (auth.role() = 'authenticated');
