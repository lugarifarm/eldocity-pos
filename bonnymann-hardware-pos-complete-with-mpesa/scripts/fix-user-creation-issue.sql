-- Fix User Creation Issue
-- This script checks and fixes common issues preventing user creation

-- Step 1: Check if there's a trigger that auto-creates profiles
-- If this trigger is failing, it will prevent user creation

-- Check for triggers on auth.users
SELECT 
  trigger_name,
  event_manipulation,
  event_object_table,
  action_statement
FROM information_schema.triggers
WHERE event_object_table = 'users'
  AND event_object_schema = 'auth';

-- Step 2: Check if profiles table has required columns
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'profiles'
ORDER BY ordinal_position;

-- Step 3: Check for RLS policies that might block profile creation
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd,
  qual,
  with_check
FROM pg_policies
WHERE tablename = 'profiles';

-- Step 4: Temporarily disable RLS if needed (for troubleshooting)
-- WARNING: Only do this if you understand the security implications
-- ALTER TABLE profiles DISABLE ROW LEVEL SECURITY;

-- Step 5: Check if there's a function that creates profiles automatically
-- This might be failing and causing the error
SELECT 
  routine_name,
  routine_type,
  routine_definition
FROM information_schema.routines
WHERE routine_schema = 'public'
  AND routine_name LIKE '%profile%'
  OR routine_name LIKE '%user%';

-- Step 6: If there's a trigger/function creating profiles, check its definition
-- Common trigger name: handle_new_user
SELECT 
  p.proname as function_name,
  pg_get_functiondef(p.oid) as function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND (p.proname LIKE '%user%' OR p.proname LIKE '%profile%');

-- SOLUTION: If a trigger is failing, you can:
-- 1. Fix the trigger function
-- 2. Temporarily disable it
-- 3. Create the profile manually after user creation

-- Option: Create a simpler trigger that won't fail
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'cashier'::user_role  -- Default role
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create trigger if it doesn't exist
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Verify the trigger was created
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers
WHERE event_object_table = 'users'
  AND event_object_schema = 'auth'
  AND trigger_name = 'on_auth_user_created';

