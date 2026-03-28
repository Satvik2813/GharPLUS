-- 1. Drop the foreign key constraint on the profiles table so we can add users without an auth account
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_id_fkey;

-- 2. Add an is_manual column to distinguish manual members from app users
ALTER TABLE profiles ADD COLUMN IF NOT EXISTS is_manual BOOLEAN DEFAULT false;

-- 3. Add a policy to allow admins to insert manual profiles for their family
DROP POLICY IF EXISTS "Admins can insert profiles for their family" ON profiles;
CREATE POLICY "Admins can insert profiles for their family"
  ON profiles FOR INSERT
  WITH CHECK (
    family_id = get_my_family_id() AND 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );

-- 4. Add a policy to allow admins to delete manual profiles from their family
DROP POLICY IF EXISTS "Admins can delete profiles from their family" ON profiles;
CREATE POLICY "Admins can delete profiles from their family"
  ON profiles FOR DELETE
  USING (
    family_id = get_my_family_id() AND 
    EXISTS (SELECT 1 FROM profiles WHERE id = auth.uid() AND role = 'admin')
  );
