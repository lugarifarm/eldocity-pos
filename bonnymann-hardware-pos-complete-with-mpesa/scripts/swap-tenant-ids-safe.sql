-- ============================================================================
-- SWAP TENANT IDs BETWEEN ELDOCITY AND BONNYMANN (SAFE VERSION)
-- ============================================================================
-- This script safely swaps the tenant IDs by only updating tables that exist
-- Run: scripts/find-all-tenant-tables.sql first to see which tables have tenant_id
-- ============================================================================
-- WARNING: Run this in a transaction and verify before committing!
-- ============================================================================

BEGIN;

-- Step 1: Verify current state
SELECT 
  id as tenant_id,
  name as tenant_name,
  is_active
FROM tenants
WHERE id IN (
  'def45678-d528-4ed2-bc29-b786762dce8e'::uuid,
  '230850db-d528-4ed2-bc29-b786762dce8e'::uuid
)
ORDER BY name;

-- Step 2: Count records in each tenant before swap
SELECT 
  'profiles' as table_name,
  COUNT(*) FILTER (WHERE tenant_id = 'def45678-d528-4ed2-bc29-b786762dce8e'::uuid) as bonnymann_count,
  COUNT(*) FILTER (WHERE tenant_id = '230850db-d528-4ed2-bc29-b786762dce8e'::uuid) as eldocity_count
FROM profiles
UNION ALL
SELECT 
  'products' as table_name,
  COUNT(*) FILTER (WHERE tenant_id = 'def45678-d528-4ed2-bc29-b786762dce8e'::uuid) as bonnymann_count,
  COUNT(*) FILTER (WHERE tenant_id = '230850db-d528-4ed2-bc29-b786762dce8e'::uuid) as eldocity_count
FROM products
UNION ALL
SELECT 
  'customers' as table_name,
  COUNT(*) FILTER (WHERE tenant_id = 'def45678-d528-4ed2-bc29-b786762dce8e'::uuid) as bonnymann_count,
  COUNT(*) FILTER (WHERE tenant_id = '230850db-d528-4ed2-bc29-b786762dce8e'::uuid) as eldocity_count
FROM customers
UNION ALL
SELECT 
  'sales' as table_name,
  COUNT(*) FILTER (WHERE tenant_id = 'def45678-d528-4ed2-bc29-b786762dce8e'::uuid) as bonnymann_count,
  COUNT(*) FILTER (WHERE tenant_id = '230850db-d528-4ed2-bc29-b786762dce8e'::uuid) as eldocity_count
FROM sales
UNION ALL
SELECT 
  'invoices' as table_name,
  COUNT(*) FILTER (WHERE tenant_id = 'def45678-d528-4ed2-bc29-b786762dce8e'::uuid) as bonnymann_count,
  COUNT(*) FILTER (WHERE tenant_id = '230850db-d528-4ed2-bc29-b786762dce8e'::uuid) as eldocity_count
FROM invoices;

-- Step 3: Swap using dynamic SQL that checks for column existence
DO $$
DECLARE
  temp_tenant_id UUID := '00000000-0000-0000-0000-000000000001'::uuid;
  bonnymann_id UUID := 'def45678-d528-4ed2-bc29-b786762dce8e'::uuid;
  eldocity_id UUID := '230850db-d528-4ed2-bc29-b786762dce8e'::uuid;
  table_list TEXT[] := ARRAY[
    'profiles', 'products', 'customers', 'sales', 'sale_items',
    'invoices', 'invoice_items', 'categories', 'suppliers',
    'business_settings', 'expenses', 'purchase_orders',
    'purchase_order_items', 'stock_receivings', 'stock_receiving_items'
  ];
  table_name TEXT;
BEGIN
  -- Create temporary tenant (if it doesn't exist)
  INSERT INTO tenants (id, name, slug, business_name, is_active, created_at, updated_at)
  VALUES (
    temp_tenant_id,
    'TEMP_SWAP_TENANT',
    'temp-swap-tenant',
    'Temporary Tenant for Swap',
    false,
    NOW(),
    NOW()
  )
  ON CONFLICT (id) DO NOTHING;
  
  -- Step 3a: Move BonnyMann data to temp ID (only if tenant_id column exists)
  FOREACH table_name IN ARRAY table_list
  LOOP
    BEGIN
      EXECUTE format('UPDATE %I SET tenant_id = $1 WHERE tenant_id = $2', table_name)
        USING temp_tenant_id, bonnymann_id;
    EXCEPTION WHEN undefined_column THEN
      RAISE NOTICE 'Table % does not have tenant_id column, skipping', table_name;
    END;
  END LOOP;
  
  -- Step 3b: Move Eldocity data to BonnyMann ID
  FOREACH table_name IN ARRAY table_list
  LOOP
    BEGIN
      EXECUTE format('UPDATE %I SET tenant_id = $1 WHERE tenant_id = $2', table_name)
        USING bonnymann_id, eldocity_id;
    EXCEPTION WHEN undefined_column THEN
      NULL; -- Already logged in step 3a
    END;
  END LOOP;
  
  -- Step 3c: Move temp data (BonnyMann) to Eldocity ID
  FOREACH table_name IN ARRAY table_list
  LOOP
    BEGIN
      EXECUTE format('UPDATE %I SET tenant_id = $1 WHERE tenant_id = $2', table_name)
        USING eldocity_id, temp_tenant_id;
    EXCEPTION WHEN undefined_column THEN
      NULL; -- Already logged in step 3a
    END;
  END LOOP;
  
  -- Step 4: Swap the tenant names in the tenants table
  UPDATE tenants SET name = 'TEMP_NAME_1' WHERE id = bonnymann_id;
  UPDATE tenants SET name = 'TEMP_NAME_2' WHERE id = eldocity_id;
  UPDATE tenants SET name = 'BonnyMann Limited' WHERE id = eldocity_id AND name = 'TEMP_NAME_2';
  UPDATE tenants SET name = 'Eldocity Paints & Hardware' WHERE id = bonnymann_id AND name = 'TEMP_NAME_1';
  
  -- Clean up: Delete temporary tenant (should have no records after swap)
  DELETE FROM tenants WHERE id = temp_tenant_id;
END $$;

-- Step 5: Verify the swap
SELECT 
  id as tenant_id,
  name as tenant_name,
  is_active
FROM tenants
WHERE id IN (
  'def45678-d528-4ed2-bc29-b786762dce8e'::uuid,
  '230850db-d528-4ed2-bc29-b786762dce8e'::uuid
)
ORDER BY name;

-- Step 6: Count records after swap (should be swapped from Step 2)
SELECT 
  'profiles' as table_name,
  COUNT(*) FILTER (WHERE tenant_id = 'def45678-d528-4ed2-bc29-b786762dce8e'::uuid) as eldocity_count,
  COUNT(*) FILTER (WHERE tenant_id = '230850db-d528-4ed2-bc29-b786762dce8e'::uuid) as bonnymann_count
FROM profiles
UNION ALL
SELECT 
  'products' as table_name,
  COUNT(*) FILTER (WHERE tenant_id = 'def45678-d528-4ed2-bc29-b786762dce8e'::uuid) as eldocity_count,
  COUNT(*) FILTER (WHERE tenant_id = '230850db-d528-4ed2-bc29-b786762dce8e'::uuid) as bonnymann_count
FROM products;

-- IF EVERYTHING LOOKS CORRECT, RUN: COMMIT;
-- IF SOMETHING IS WRONG, RUN: ROLLBACK;

