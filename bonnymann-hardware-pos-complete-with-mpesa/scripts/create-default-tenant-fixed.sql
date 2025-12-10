-- Create a default tenant if none exists (FIXED VERSION)
-- Run this in Supabase SQL Editor
-- This version includes the required 'slug' and 'business_name' columns

-- Step 1: Check if tenants table exists
DO $$
BEGIN
  IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tenants') THEN
    RAISE EXCEPTION 'Tenants table does not exist. Please create it first.';
  END IF;
END $$;

-- Step 2: Create a default tenant if none exists
-- Note: slug must be unique, so we'll check if 'default-tenant' exists first
INSERT INTO tenants (
  id, 
  name, 
  slug,
  business_name,
  is_active, 
  created_at, 
  updated_at
)
SELECT 
  COALESCE(
    (SELECT id FROM tenants WHERE slug = 'default-tenant' LIMIT 1),
    '00000000-0000-0000-0000-000000000001'::uuid
  ),
  'Default Tenant',
  'default-tenant', -- Required: slug must be unique and not null
  'Default Tenant', -- business_name (required based on schema)
  true,
  NOW(),
  NOW()
WHERE NOT EXISTS (
  SELECT 1 FROM tenants WHERE slug = 'default-tenant' OR id = '00000000-0000-0000-0000-000000000001'::uuid
)
ON CONFLICT (slug) DO NOTHING
ON CONFLICT (id) DO NOTHING;

-- Alternative: If the above doesn't work, use this simpler version
-- First check if tenant exists, if not create it
DO $$
DECLARE
  existing_tenant_id UUID;
  new_tenant_id UUID := '00000000-0000-0000-0000-000000000001'::uuid;
BEGIN
  -- Check if default tenant already exists
  SELECT id INTO existing_tenant_id
  FROM tenants
  WHERE slug = 'default-tenant' OR id = new_tenant_id
  LIMIT 1;
  
  -- If it doesn't exist, create it
  IF existing_tenant_id IS NULL THEN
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
      new_tenant_id,
      'Default Tenant',
      'default-tenant',
      'Default Tenant',
      true,
      NOW(),
      NOW()
    );
    
    RAISE NOTICE 'Created default tenant with id: %', new_tenant_id;
  ELSE
    RAISE NOTICE 'Default tenant already exists with id: %', existing_tenant_id;
    new_tenant_id := existing_tenant_id;
  END IF;
  
  -- Step 3: Update all profiles to use default tenant if they don't have one
  UPDATE profiles
  SET tenant_id = new_tenant_id
  WHERE tenant_id IS NULL 
     OR tenant_id NOT IN (SELECT id FROM tenants WHERE is_active = true);
  
  RAISE NOTICE 'Updated profiles with default tenant';
END $$;

-- Step 4: Verify the default tenant was created
SELECT 
  id,
  name,
  slug,
  business_name,
  is_active,
  created_at
FROM tenants
WHERE slug = 'default-tenant' OR id = '00000000-0000-0000-0000-000000000001'::uuid;

-- Step 5: Check how many profiles now have tenant_id
SELECT 
  COUNT(*) as total_profiles,
  COUNT(tenant_id) as profiles_with_tenant,
  COUNT(*) - COUNT(tenant_id) as profiles_without_tenant
FROM profiles;

-- Step 6: Verify all tenant_id values are valid
SELECT 
  COUNT(*) as profiles_with_invalid_tenant
FROM profiles p
WHERE p.tenant_id IS NOT NULL
  AND p.tenant_id NOT IN (SELECT id FROM tenants WHERE is_active = true);
-- This should return 0

