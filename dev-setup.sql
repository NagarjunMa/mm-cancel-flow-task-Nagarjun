-- dev-setup.sql
-- Temporary development setup to disable RLS for testing
-- WARNING: This should NOT be used in production!

-- Disable RLS temporarily for development
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions DISABLE ROW LEVEL SECURITY;
ALTER TABLE cancellations DISABLE ROW LEVEL SECURITY;

-- Alternative: Create permissive policies for development
-- DROP POLICY IF EXISTS "Users can view own data" ON users;
-- DROP POLICY IF EXISTS "Users can view own subscriptions" ON subscriptions;
-- DROP POLICY IF EXISTS "Users can update own subscriptions" ON subscriptions;
-- DROP POLICY IF EXISTS "Users can insert own cancellations" ON cancellations;
-- DROP POLICY IF EXISTS "Users can view own cancellations" ON cancellations;

-- Create permissive development policies
CREATE POLICY "dev_users_select" ON users FOR SELECT USING (true);
CREATE POLICY "dev_subscriptions_select" ON subscriptions FOR SELECT USING (true);
CREATE POLICY "dev_subscriptions_update" ON subscriptions FOR UPDATE USING (true);
CREATE POLICY "dev_cancellations_insert" ON cancellations FOR INSERT WITH CHECK (true);
CREATE POLICY "dev_cancellations_select" ON cancellations FOR SELECT USING (true);

-- Verify the setup
SELECT 
  schemaname, 
  tablename, 
  rowsecurity 
FROM pg_tables 
WHERE tablename IN ('users', 'subscriptions', 'cancellations');
