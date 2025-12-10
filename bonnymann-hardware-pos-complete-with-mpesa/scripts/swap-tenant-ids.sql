-- ============================================================================
-- SWAP TENANT IDs BETWEEN ELDOCITY AND BONNYMANN
-- ============================================================================
-- This script safely swaps the tenant IDs:
--   BonnyMann Limited: def45678-d528-4ed2-bc29-b786762dce8e
--   Eldocity Paints & Hardware: 230850db-d528-4ed2-bc29-b786762dce8e
--
-- After swap:
--   BonnyMann Limited: 230850db-d528-4ed2-bc29-b786762dce8e
--   Eldocity Paints & Hardware: def45678-d528-4ed2-bc29-b786762dce8e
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

-- Step 3: Create temporary tenant ID (used as swap space)
-- We need to create an actual tenant record to satisfy foreign key constraints
DO $$
DECLARE
  temp_tenant_id UUID := '00000000-0000-0000-0000-000000000001'::uuid;
  bonnymann_id UUID := 'def45678-d528-4ed2-bc29-b786762dce8e'::uuid;
  eldocity_id UUID := '230850db-d528-4ed2-bc29-b786762dce8e'::uuid;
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
  -- Step 3a: Move BonnyMann data to temp ID
  -- Update tables that have tenant_id column (skip if column doesn't exist)
  BEGIN UPDATE profiles SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping profiles - no tenant_id'; END;
  BEGIN UPDATE products SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping products - no tenant_id'; END;
  BEGIN UPDATE customers SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping customers - no tenant_id'; END;
  BEGIN UPDATE sales SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping sales - no tenant_id'; END;
  BEGIN UPDATE sale_items SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping sale_items - no tenant_id'; END;
  BEGIN UPDATE invoices SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping invoices - no tenant_id'; END;
  BEGIN UPDATE invoice_items SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping invoice_items - no tenant_id'; END;
  BEGIN UPDATE categories SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping categories - no tenant_id'; END;
  BEGIN UPDATE suppliers SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping suppliers - no tenant_id'; END;
  BEGIN UPDATE business_settings SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping business_settings - no tenant_id'; END;
  BEGIN UPDATE expenses SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping expenses - no tenant_id'; END;
  BEGIN UPDATE purchase_orders SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping purchase_orders - no tenant_id'; END;
  BEGIN UPDATE purchase_order_items SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping purchase_order_items - no tenant_id'; END;
  BEGIN UPDATE stock_receivings SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping stock_receivings - no tenant_id'; END;
  BEGIN UPDATE stock_receiving_items SET tenant_id = temp_tenant_id WHERE tenant_id = bonnymann_id; EXCEPTION WHEN undefined_column THEN RAISE NOTICE 'Skipping stock_receiving_items - no tenant_id'; END;
  
  -- Step 3b: Move Eldocity data to BonnyMann ID
  BEGIN UPDATE profiles SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE products SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE customers SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE sales SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE sale_items SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE invoices SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE invoice_items SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE categories SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE suppliers SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE business_settings SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE expenses SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE purchase_orders SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE purchase_order_items SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE stock_receivings SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE stock_receiving_items SET tenant_id = bonnymann_id WHERE tenant_id = eldocity_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  
  -- Step 3c: Move temp data (BonnyMann) to Eldocity ID
  BEGIN UPDATE profiles SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE products SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE customers SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE sales SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE sale_items SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE invoices SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE invoice_items SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE categories SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE suppliers SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE business_settings SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE expenses SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE purchase_orders SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE purchase_order_items SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE stock_receivings SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  BEGIN UPDATE stock_receiving_items SET tenant_id = eldocity_id WHERE tenant_id = temp_tenant_id; EXCEPTION WHEN undefined_column THEN NULL; END;
  
  -- Step 4: Swap the tenant names in the tenants table
  -- Use a temporary name to avoid conflicts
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

