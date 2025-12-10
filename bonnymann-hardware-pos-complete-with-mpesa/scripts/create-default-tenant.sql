-- Create a default tenant if none exists
-- Run this in Supabase SQL Editor

-- Step 1: Check if tenants table exists
DO $$
BEGIN
  -- Check if tenants table exists
  IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tenants') THEN
    RAISE NOTICE 'Tenants table does not exist. Please create it first.';
    RETURN;
  END IF;
END $$;

-- Step 2: Create a default tenant if none exists
-- Use DO block to handle slug uniqueness and check for existing tenant
DO $$
DECLARE
  existing_tenant_id UUID;
  new_tenant_id UUID := '00000000-0000-0000-0000-000000000001'::uuid;
BEGIN
  -- Check if default tenant already exists (by id or slug)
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
      'default-tenant', -- Required: slug must be unique and not null
      'Default Tenant', -- business_name (required based on schema)
      true,
      NOW(),
      NOW()
    );
    
    RAISE NOTICE 'Created default tenant with id: %', new_tenant_id;
  ELSE
    RAISE NOTICE 'Default tenant already exists with id: %', existing_tenant_id;
    new_tenant_id := existing_tenant_id;
  END IF;
END $$;

-- Step 3: Update all profiles to use default tenant if they don't have one
-- Get the default tenant_id (either the one we just created or existing one)
UPDATE profiles
SET tenant_id = (
  SELECT id FROM tenants 
  WHERE slug = 'default-tenant' OR id = '00000000-0000-0000-0000-000000000001'::uuid 
  LIMIT 1
)
WHERE tenant_id IS NULL 
   OR tenant_id NOT IN (SELECT id FROM tenants WHERE is_active = true);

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

