-- Check tenants table and get a valid tenant_id
-- Run this in Supabase SQL Editor

-- Step 1: Check if tenants table exists and has data
SELECT 
  id,
  name,
  is_active,
  created_at
FROM tenants
ORDER BY created_at DESC
LIMIT 10;

-- Step 2: Check user profiles and their tenant_id
SELECT 
  p.id as user_id,
  p.email,
  p.tenant_id,
  t.name as tenant_name,
  t.is_active as tenant_active
FROM profiles p
LEFT JOIN tenants t ON p.tenant_id = t.id
ORDER BY p.created_at DESC
LIMIT 10;

-- Step 3: Check if there are any active tenants
SELECT 
  COUNT(*) as total_tenants,
  COUNT(*) FILTER (WHERE is_active = true) as active_tenants,
  COUNT(*) FILTER (WHERE is_active = false) as inactive_tenants
FROM tenants;

-- Step 4: Get the first active tenant (for setting as default)
SELECT id, name, is_active
FROM tenants
WHERE is_active = true
ORDER BY created_at ASC
LIMIT 1;

