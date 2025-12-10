-- Fix tenant foreign key constraint issue
-- This script helps ensure all users have valid tenant_id
-- Run this in Supabase SQL Editor

-- Step 1: Check if tenants table exists and has data
SELECT 
  COUNT(*) as total_tenants,
  COUNT(*) FILTER (WHERE is_active = true) as active_tenants
FROM tenants;

-- Step 2: Check profiles without valid tenant_id
SELECT 
  p.id as user_id,
  p.email,
  p.tenant_id,
  CASE 
    WHEN p.tenant_id IS NULL THEN 'No tenant_id'
    WHEN t.id IS NULL THEN 'Invalid tenant_id (does not exist in tenants table)'
    WHEN t.is_active = false THEN 'Tenant is inactive'
    ELSE 'Valid tenant_id'
  END as tenant_status
FROM profiles p
LEFT JOIN tenants t ON p.tenant_id = t.id
ORDER BY p.created_at DESC;

-- Step 3: Get or create a default tenant
-- Option A: Use existing first active tenant
DO $$
DECLARE
  default_tenant_id UUID;
  tenant_slug TEXT;
BEGIN
  -- Get first active tenant
  SELECT id INTO default_tenant_id
  FROM tenants
  WHERE is_active = true
  ORDER BY created_at ASC
  LIMIT 1;
  
  -- If no active tenant exists, create one
  IF default_tenant_id IS NULL THEN
    -- Generate a unique slug from name
    tenant_slug := 'default-tenant-' || substring(replace(gen_random_uuid()::text, '-', '') from 1 for 8);
    
    INSERT INTO tenants (
      id, 
      name, 
      slug,
      business_name,
      is_active, 
      created_at, 
      updated_at
    )
    VALUES (
      gen_random_uuid(),
      'Default Tenant',
      tenant_slug, -- Required: slug must be unique and not null
      'Default Tenant', -- business_name (required based on schema)
      true,
      NOW(),
      NOW()
    )
    RETURNING id INTO default_tenant_id;
    
    RAISE NOTICE 'Created default tenant: % with slug: %', default_tenant_id, tenant_slug;
  ELSE
    RAISE NOTICE 'Using existing tenant: %', default_tenant_id;
  END IF;
  
  -- Update all profiles without valid tenant_id
  UPDATE profiles
  SET tenant_id = default_tenant_id
  WHERE tenant_id IS NULL 
     OR tenant_id NOT IN (SELECT id FROM tenants WHERE is_active = true);
  
  RAISE NOTICE 'Updated profiles with default tenant';
END $$;

-- Step 4: Verify all profiles now have valid tenant_id
SELECT 
  COUNT(*) as total_profiles,
  COUNT(tenant_id) as profiles_with_tenant,
  COUNT(*) - COUNT(tenant_id) as profiles_without_tenant,
  COUNT(DISTINCT tenant_id) as unique_tenants
FROM profiles;

-- Step 5: Check tenant distribution
SELECT 
  t.name as tenant_name,
  t.is_active,
  COUNT(p.id) as user_count
FROM tenants t
LEFT JOIN profiles p ON t.id = p.tenant_id
GROUP BY t.id, t.name, t.is_active
ORDER BY user_count DESC;

-- Step 6: Verify foreign key constraint will work
-- This should return no rows if all tenant_id values are valid
SELECT 
  p.id,
  p.email,
  p.tenant_id
FROM profiles p
WHERE p.tenant_id IS NOT NULL
  AND p.tenant_id NOT IN (SELECT id FROM tenants WHERE is_active = true);

-- If the above query returns rows, those profiles have invalid tenant_id
-- The UPDATE in Step 3 should have fixed them, but check again

