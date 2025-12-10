-- Manual Admin User Creation Script
-- Run this in Supabase SQL Editor
-- This bypasses the dashboard and creates the user directly

-- Step 1: Create the auth user using Supabase's auth schema
-- Note: We'll use a workaround since direct auth.users insert is restricted

-- First, let's check if there's a function to create users
-- If not, we'll need to use the Supabase Management API or create via SQL with proper setup

-- Option 1: Try to create via auth.users (if you have proper permissions)
-- This might not work due to Supabase restrictions, but worth trying:

DO $$
DECLARE
  new_user_id uuid;
  encrypted_password text;
BEGIN
  -- Generate a new UUID for the user
  new_user_id := gen_random_uuid();
  
  -- Note: Password hashing is complex, so we'll use a different approach
  -- Instead, we'll create the user via the API or use a workaround
  
  RAISE NOTICE 'User ID would be: %', new_user_id;
END $$;

-- Option 2: Use Supabase's built-in function (if available)
-- This is the recommended approach if the function exists

-- Check if auth.users table is accessible
SELECT COUNT(*) as user_count FROM auth.users WHERE email = 'ariba@eldocity.shop';

-- If the user doesn't exist, you'll need to create it via:
-- 1. Supabase Dashboard (if it's working)
-- 2. Supabase Management API
-- 3. Or use the signup endpoint

-- Once the auth user exists, run this to create/update the profile:

-- Create or update profile with admin role
INSERT INTO profiles (id, email, full_name, role, created_at, updated_at)
SELECT 
  u.id,
  'ariba@eldocity.shop',
  'Ariba Admin',
  'admin',
  COALESCE(u.created_at, NOW()),
  NOW()
FROM auth.users u
WHERE u.email = 'ariba@eldocity.shop'
ON CONFLICT (id) 
DO UPDATE SET 
  role = 'admin',
  email = 'ariba@eldocity.shop',
  full_name = 'Ariba Admin',
  updated_at = NOW();

-- Verify the profile was created
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.role,
  u.email_confirmed_at IS NOT NULL as email_confirmed,
  u.created_at as auth_created_at
FROM profiles p
LEFT JOIN auth.users u ON u.id = p.id
WHERE p.email = 'ariba@eldocity.shop';

