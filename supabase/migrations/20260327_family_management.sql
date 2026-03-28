-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. Families Table
CREATE TABLE IF NOT EXISTS families (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  name TEXT NOT NULL,
  region TEXT NOT NULL,
  dietary_preferences TEXT NOT NULL,
  invite_code TEXT UNIQUE NOT NULL,
  created_by UUID REFERENCES auth.users(id),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Profiles Table
CREATE TABLE IF NOT EXISTS profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name TEXT,
  avatar_url TEXT,
  family_id UUID REFERENCES families(id) ON DELETE SET NULL,
  budget_limit INTEGER DEFAULT 500,
  role TEXT DEFAULT 'member' CHECK (role IN ('admin', 'member')),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable RLS
ALTER TABLE families ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- ==========================================
-- HELPER FUNCTIONS
-- ==========================================

-- Function to get current user's family_id without recursion
CREATE OR REPLACE FUNCTION get_my_family_id() 
RETURNS UUID AS $$
  SELECT family_id FROM profiles WHERE id = auth.uid();
$$ LANGUAGE sql SECURITY DEFINER;

-- ==========================================
-- PROFILES POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users can read profiles in their family" ON profiles;
-- Users can read profiles in their own family, or their own profile
CREATE POLICY "Users can read profiles in their family" 
  ON profiles FOR SELECT 
  USING (
    family_id = get_my_family_id() 
    OR id = auth.uid()
  );

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
-- Users can update their own profile
CREATE POLICY "Users can update own profile" 
  ON profiles FOR UPDATE 
  USING (id = auth.uid());

DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;
-- Users can insert their own profile on signup
CREATE POLICY "Users can insert own profile" 
  ON profiles FOR INSERT 
  WITH CHECK (id = auth.uid());

-- ==========================================
-- FAMILIES POLICIES
-- ==========================================

DROP POLICY IF EXISTS "Users can read their own family" ON families;
-- Users can read their own family data
CREATE POLICY "Users can read their own family" 
  ON families FOR SELECT 
  USING (id = get_my_family_id());

DROP POLICY IF EXISTS "Anyone can read family by invite code" ON families;
-- Invite code lookup must be public (so new users can join)
CREATE POLICY "Anyone can read family by invite code" 
  ON families FOR SELECT 
  USING (true);

DROP POLICY IF EXISTS "Admins can update family" ON families;
-- Only Admins can update family details
CREATE POLICY "Admins can update family" 
  ON families FOR UPDATE 
  USING (
    id = get_my_family_id() AND 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

DROP POLICY IF EXISTS "Authenticated users can create family" ON families;
-- Authenticated users can create a new family
CREATE POLICY "Authenticated users can create family" 
  ON families FOR INSERT 
  WITH CHECK (auth.uid() = created_by);

-- ==========================================
-- PANTRY & WEEKLY PLANS (Create if missing)
-- ==========================================

CREATE TABLE IF NOT EXISTS pantry_items (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  quantity NUMERIC DEFAULT 1,
  unit TEXT,
  category TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS weekly_plans (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  family_id UUID REFERENCES families(id) ON DELETE CASCADE,
  week_start DATE NOT NULL,
  plan_data JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE pantry_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE weekly_plans ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can manage their family pantry" ON pantry_items;
CREATE POLICY "Users can manage their family pantry"
  ON pantry_items FOR ALL
  USING (family_id = get_my_family_id());

DROP POLICY IF EXISTS "Users can manage their family weekly plans" ON weekly_plans;
CREATE POLICY "Users can manage their family weekly plans"
  ON weekly_plans FOR ALL
  USING (family_id = get_my_family_id());

-- ==========================================
-- REALTIME SETUP
-- ==========================================
BEGIN;
  DROP PUBLICATION IF EXISTS supabase_realtime;
  CREATE PUBLICATION supabase_realtime;
COMMIT;

-- Add tables to realtime publication
ALTER PUBLICATION supabase_realtime ADD TABLE pantry_items, weekly_plans, profiles, families;
