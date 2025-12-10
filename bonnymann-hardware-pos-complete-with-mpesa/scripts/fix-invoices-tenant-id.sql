-- Fix invoices table - Make tenant_id nullable or check if it exists
-- Run this in Supabase SQL Editor

-- Step 1: Check current state of tenant_id column
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name = 'tenant_id';

-- Step 2: If tenant_id doesn't exist, add it
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS tenant_id UUID;

-- Step 3: Make tenant_id nullable (if you want to allow null)
-- Uncomment the line below if you want to make it nullable:
-- ALTER TABLE invoices ALTER COLUMN tenant_id DROP NOT NULL;

-- Step 4: Populate tenant_id from user profiles for existing invoices
-- This assumes invoices have a created_by field or we can get tenant from users
-- If you have a created_by field:
UPDATE invoices i
SET tenant_id = p.tenant_id
FROM profiles p
WHERE i.created_by = p.id
  AND i.tenant_id IS NULL
  AND p.tenant_id IS NOT NULL;

-- Alternative: If no created_by, use a default tenant_id
-- UPDATE invoices 
-- SET tenant_id = 'YOUR_DEFAULT_TENANT_ID_HERE'::uuid
-- WHERE tenant_id IS NULL;

-- Step 5: Verify the column
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name = 'tenant_id';

-- Step 6: Check sample invoices
SELECT 
  id,
  invoice_number,
  tenant_id,
  created_at
FROM invoices
LIMIT 5;

