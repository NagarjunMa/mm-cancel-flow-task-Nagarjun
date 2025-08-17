# Development Setup Guide

## Quick Fix for RLS Error

The application is getting a Supabase error because Row Level Security (RLS) policies require authentication, but we're not authenticated in development.

### Option 1: Disable RLS (Quickest for development)

Run this in your Supabase SQL editor:

```sql
-- Disable RLS temporarily for development
ALTER TABLE users DISABLE ROW LEVEL SECURITY;
ALTER TABLE subscriptions DISABLE ROW LEVEL SECURITY;
ALTER TABLE cancellations DISABLE ROW LEVEL SECURITY;
```

### Option 2: Use the dev-setup.sql script

```bash
# Run this in your Supabase SQL editor
psql -f dev-setup.sql
```

### Option 3: Create permissive policies

```sql
-- Drop existing restrictive policies
DROP POLICY IF EXISTS "Users can view own data" ON users;
DROP POLICY IF EXISTS "Users can view own subscriptions" ON subscriptions;
DROP POLICY IF EXISTS "Users can update own subscriptions" ON subscriptions;
DROP POLICY IF EXISTS "Users can insert own cancellations" ON cancellations;
DROP POLICY IF EXISTS "Users can view own cancellations" ON cancellations;

-- Create permissive development policies
CREATE POLICY "dev_users_select" ON users FOR SELECT USING (true);
CREATE POLICY "dev_subscriptions_select" ON subscriptions FOR SELECT USING (true);
CREATE POLICY "dev_subscriptions_update" ON subscriptions FOR UPDATE USING (true);
CREATE POLICY "dev_cancellations_insert" ON cancellations FOR INSERT WITH CHECK (true);
CREATE POLICY "dev_cancellations_select" ON cancellations FOR SELECT USING (true);
```

## What This Fixes

- Removes the "Supabase error: {}" message
- Allows the application to fetch user subscriptions
- Enables A/B testing functionality
- Makes the cancellation flow work properly

## Important Notes

⚠️ **WARNING**: These changes disable security for development. NEVER use in production!

For production, you should:
1. Enable RLS on all tables
2. Set up proper authentication with Supabase Auth
3. Create restrictive RLS policies that only allow authorized access

## After Making Changes

1. Restart your development server: `npm run dev`
2. Click "Cancel Membership" button
3. The cancellation flow should now work without database errors
