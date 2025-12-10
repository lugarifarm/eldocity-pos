-- SQL Script to Create Admin User
-- Run this in Supabase SQL Editor
-- Note: You'll need to create the auth user first via Supabase Dashboard or API

-- Step 1: First, create the auth user via Supabase Dashboard:
-- 1. Go to Authentication → Users → Add User
-- 2. Email: ariba@eldocity.shop
-- 3. Password: admin123
-- 4. Check "Auto Confirm User"
-- 5. Click "Create User"
-- 6. Copy the User ID that's created

-- Step 2: Then run this SQL (replace 'USER_ID_HERE' with the actual user ID from step 1):

-- Option A: If you know the user ID
INSERT INTO profiles (id, email, full_name, role, created_at, updated_at)
VALUES (
  'USER_ID_HERE',  -- Replace with actual user ID from auth.users
  'ariba@eldocity.shop',
  'Ariba Admin',
  'admin',
  NOW(),
  NOW()
)
ON CONFLICT (id) 
DO UPDATE SET 
  role = 'admin',
  email = 'ariba@eldocity.shop',
  full_name = 'Ariba Admin',
  updated_at = NOW();

-- Option B: If you want to find the user ID automatically
INSERT INTO profiles (id, email, full_name, role, created_at, updated_at)
SELECT 
  u.id,
  'ariba@eldocity.shop',
  'Ariba Admin',
  'admin',
  NOW(),
  NOW()
FROM auth.users u
WHERE u.email = 'ariba@eldocity.shop'
ON CONFLICT (id) 
DO UPDATE SET 
  role = 'admin',
  email = 'ariba@eldocity.shop',
  full_name = 'Ariba Admin',
  updated_at = NOW();

-- Step 3: Verify the user was created
SELECT 
  p.id,
  p.email,
  p.full_name,
  p.role,
  u.email_confirmed_at,
  u.created_at
FROM profiles p
JOIN auth.users u ON u.id = p.id
WHERE p.email = 'ariba@eldocity.shop';

