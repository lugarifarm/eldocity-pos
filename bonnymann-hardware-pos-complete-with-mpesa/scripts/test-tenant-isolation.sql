-- Test Tenant Isolation
-- Run this AFTER creating RLS policies to verify they work correctly
-- Replace 'TENANT_1_ID' and 'TENANT_2_ID' with actual tenant IDs from your database

-- ============================================================================
-- STEP 1: Get sample tenant IDs
-- ============================================================================

-- Get all tenant IDs in the system
SELECT DISTINCT 
  tenant_id,
  COUNT(*) as user_count
FROM profiles
WHERE tenant_id IS NOT NULL
GROUP BY tenant_id
ORDER BY user_count DESC;

-- ============================================================================
-- STEP 2: Test as Tenant 1 (simulate)
-- ============================================================================

-- Note: To properly test, you need to:
-- 1. Log in as a user from Tenant 1
-- 2. Try to query data from Tenant 2
-- 3. Should return 0 rows if RLS is working

-- Test query (run this while logged in as Tenant 1 user)
-- This should ONLY return Tenant 1's data
/*
SELECT 
  'products' as table_name,
  COUNT(*) as visible_records,
  COUNT(DISTINCT tenant_id) as visible_tenants
FROM products;

-- Should show only 1 tenant (your tenant)
*/

-- ============================================================================
-- STEP 3: Check for data leakage
-- ============================================================================

-- This query checks if any records have mismatched tenant_ids
-- (e.g., a sale with tenant_id='A' but the customer has tenant_id='B')

-- Check sales vs customers
SELECT 
  s.id as sale_id,
  s.tenant_id as sale_tenant,
  c.tenant_id as customer_tenant,
  CASE 
    WHEN s.tenant_id != c.tenant_id THEN '❌ MISMATCH'
    ELSE '✅ OK'
  END as status
FROM sales s
JOIN customers c ON c.id = s.customer_id
WHERE s.tenant_id IS NOT NULL 
  AND c.tenant_id IS NOT NULL
  AND s.tenant_id != c.tenant_id
LIMIT 10;

-- Check sale_items vs products
SELECT 
  si.id as sale_item_id,
  p.tenant_id as product_tenant,
  s.tenant_id as sale_tenant,
  CASE 
    WHEN p.tenant_id != s.tenant_id THEN '❌ MISMATCH'
    ELSE '✅ OK'
  END as status
FROM sale_items si
JOIN sales s ON s.id = si.sale_id
JOIN products p ON p.id = si.product_id
WHERE p.tenant_id IS NOT NULL 
  AND s.tenant_id IS NOT NULL
  AND p.tenant_id != s.tenant_id
LIMIT 10;

-- ============================================================================
-- STEP 4: Verify tenant_id is set on all records
-- ============================================================================

-- Check for records with NULL tenant_id (potential security issue)
SELECT 
  'products' as table_name,
  COUNT(*) FILTER (WHERE tenant_id IS NULL) as null_tenant_count,
  COUNT(*) as total_count,
  CASE 
    WHEN COUNT(*) = 0 THEN 0.0
    ELSE ROUND(100.0 * COUNT(*) FILTER (WHERE tenant_id IS NULL) / NULLIF(COUNT(*), 0), 2)
  END as null_percentage
FROM products
UNION ALL
SELECT 
  'customers',
  COUNT(*) FILTER (WHERE tenant_id IS NULL),
  COUNT(*),
  CASE 
    WHEN COUNT(*) = 0 THEN 0.0
    ELSE ROUND(100.0 * COUNT(*) FILTER (WHERE tenant_id IS NULL) / NULLIF(COUNT(*), 0), 2)
  END
FROM customers
UNION ALL
SELECT 
  'sales',
  COUNT(*) FILTER (WHERE tenant_id IS NULL),
  COUNT(*),
  CASE 
    WHEN COUNT(*) = 0 THEN 0.0
    ELSE ROUND(100.0 * COUNT(*) FILTER (WHERE tenant_id IS NULL) / NULLIF(COUNT(*), 0), 2)
  END
FROM sales
UNION ALL
SELECT 
  'invoices',
  COUNT(*) FILTER (WHERE tenant_id IS NULL),
  COUNT(*),
  CASE 
    WHEN COUNT(*) = 0 THEN 0.0
    ELSE ROUND(100.0 * COUNT(*) FILTER (WHERE tenant_id IS NULL) / NULLIF(COUNT(*), 0), 2)
  END
FROM invoices;

-- ============================================================================
-- STEP 5: Manual verification checklist
-- ============================================================================

-- ✅ Checklist:
-- 1. Run verify-tenant-isolation.sql to see current state
-- 2. Run create-rls-policies.sql to enable RLS
-- 3. Log in as User A (Tenant 1)
-- 4. Try to query data - should only see Tenant 1's data
-- 5. Log in as User B (Tenant 2)
-- 6. Try to query data - should only see Tenant 2's data
-- 7. Verify User B cannot see User A's data
-- 8. Check application logs for any RLS policy violations
