CREATE TABLE IF NOT EXISTS orders (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  platform TEXT NOT NULL,
  items JSONB NOT NULL,
  total_amount NUMERIC NOT NULL,
  status TEXT DEFAULT 'pending',
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their family orders" ON orders;
CREATE POLICY "Users can manage their family orders"
  ON orders FOR ALL
  USING (family_id IN (SELECT family_id FROM profiles WHERE id = auth.uid()));

-- Add to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE orders;
