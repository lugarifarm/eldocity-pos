-- Fix Categories Unique Constraint for Multi-Tenant Support
-- This script removes the tenant-agnostic unique constraint and creates
-- a composite unique constraint on (name, tenant_id) instead

-- ============================================================================
-- STEP 1: Check current constraints
-- ============================================================================

-- Check existing unique constraints on categories table
SELECT 
    conname AS constraint_name,
    contype AS constraint_type,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'public.categories'::regclass
  AND contype = 'u'  -- 'u' = unique constraint
ORDER BY conname;

-- ============================================================================
-- STEP 2: Drop the old unique constraint (if it exists)
-- ============================================================================

-- Drop the constraint that only checks name (tenant-agnostic)
-- This allows different tenants to have categories with the same name
DO $$
BEGIN
    -- Drop the old unique constraint on name only
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'public.categories'::regclass 
        AND conname = 'categories_name_key'
    ) THEN
        ALTER TABLE public.categories DROP CONSTRAINT categories_name_key;
        RAISE NOTICE 'Dropped constraint: categories_name_key';
    ELSE
        RAISE NOTICE 'Constraint categories_name_key does not exist';
    END IF;
END $$;

-- ============================================================================
-- STEP 3: Create composite unique constraint (name + tenant_id)
-- ============================================================================

-- Create a composite unique constraint that allows same category name
-- across different tenants, but prevents duplicates within the same tenant
DO $$
BEGIN
    -- Check if the composite constraint already exists
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'public.categories'::regclass 
        AND conname = 'categories_name_tenant_id_key'
    ) THEN
        -- Create unique constraint on (name, tenant_id)
        -- This allows "Hardware" category for Tenant A and "Hardware" for Tenant B
        -- but prevents two "Hardware" categories for the same tenant
        ALTER TABLE public.categories 
        ADD CONSTRAINT categories_name_tenant_id_key 
        UNIQUE (name, tenant_id);
        
        RAISE NOTICE 'Created composite unique constraint: categories_name_tenant_id_key';
    ELSE
        RAISE NOTICE 'Constraint categories_name_tenant_id_key already exists';
    END IF;
END $$;

-- ============================================================================
-- STEP 4: Do the same for suppliers table
-- ============================================================================

-- Check suppliers constraints
SELECT 
    conname AS constraint_name,
    contype AS constraint_type,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'public.suppliers'::regclass
  AND contype = 'u'
ORDER BY conname;

-- Drop old suppliers unique constraint if it exists
DO $$
BEGIN
    IF EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'public.suppliers'::regclass 
        AND conname = 'suppliers_name_key'
    ) THEN
        ALTER TABLE public.suppliers DROP CONSTRAINT suppliers_name_key;
        RAISE NOTICE 'Dropped constraint: suppliers_name_key';
    ELSE
        RAISE NOTICE 'Constraint suppliers_name_key does not exist';
    END IF;
END $$;

-- Create composite unique constraint for suppliers
DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1 FROM pg_constraint 
        WHERE conrelid = 'public.suppliers'::regclass 
        AND conname = 'suppliers_name_tenant_id_key'
    ) THEN
        ALTER TABLE public.suppliers 
        ADD CONSTRAINT suppliers_name_tenant_id_key 
        UNIQUE (name, tenant_id);
        
        RAISE NOTICE 'Created composite unique constraint: suppliers_name_tenant_id_key';
    ELSE
        RAISE NOTICE 'Constraint suppliers_name_tenant_id_key already exists';
    END IF;
END $$;

-- ============================================================================
-- STEP 5: Verify the changes
-- ============================================================================

-- Verify categories constraints
SELECT 
    conname AS constraint_name,
    contype AS constraint_type,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'public.categories'::regclass
  AND contype = 'u'
ORDER BY conname;

-- Verify suppliers constraints
SELECT 
    conname AS constraint_name,
    contype AS constraint_type,
    pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'public.suppliers'::regclass
  AND contype = 'u'
ORDER BY conname;

-- ============================================================================
-- SUMMARY
-- ============================================================================

-- After running this script:
-- ✅ Categories can have the same name across different tenants
-- ✅ Categories cannot have duplicate names within the same tenant
-- ✅ Suppliers can have the same name across different tenants
-- ✅ Suppliers cannot have duplicate names within the same tenant
-- ✅ Multi-tenant isolation is properly enforced

