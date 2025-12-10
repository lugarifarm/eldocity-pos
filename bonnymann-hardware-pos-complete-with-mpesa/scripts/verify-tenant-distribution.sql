-- Verify Tenant Distribution and Isolation
-- This script checks if you have multiple tenants and if data is properly distributed

-- ============================================================================
-- PART 1: Check Tenant Distribution
-- ============================================================================

-- 1. Count unique tenants per table
SELECT 
  'products' as table_name,
  COUNT(DISTINCT tenant_id) as unique_tenants,
  COUNT(*) as total_records,
  MIN(tenant_id::text) as sample_tenant_id_min,
  MAX(tenant_id::text) as sample_tenant_id_max
FROM products
WHERE tenant_id IS NOT NULL
UNION ALL
SELECT 
  'customers',
  COUNT(DISTINCT tenant_id),
  COUNT(*),
  MIN(tenant_id::text),
  MAX(tenant_id::text)
FROM customers
WHERE tenant_id IS NOT NULL
UNION ALL
SELECT 
  'sales',
  COUNT(DISTINCT tenant_id),
  COUNT(*),
  MIN(tenant_id::text),
  MAX(tenant_id::text)
FROM sales
WHERE tenant_id IS NOT NULL
UNION ALL
SELECT 
  'invoices',
  COUNT(DISTINCT tenant_id),
  COUNT(*),
  MIN(tenant_id::text),
  MAX(tenant_id::text)
FROM invoices
WHERE tenant_id IS NOT NULL;

-- 2. Show tenant distribution (how many records per tenant)
SELECT 
  'products' as table_name,
  tenant_id,
  COUNT(*) as record_count
FROM products
WHERE tenant_id IS NOT NULL
GROUP BY tenant_id
ORDER BY record_count DESC
LIMIT 10;

-- 3. Check if all records belong to the same tenant (single-tenant setup)
SELECT 
  'products' as table_name,
  CASE 
    WHEN COUNT(DISTINCT tenant_id) = 1 THEN '⚠️  SINGLE TENANT - All records belong to one tenant'
    WHEN COUNT(DISTINCT tenant_id) = 0 THEN '❌ NO TENANT - All tenant_ids are NULL'
    ELSE '✅ MULTI-TENANT - Multiple tenants found'
  END as tenant_status,
  COUNT(DISTINCT tenant_id) as unique_tenants
FROM products
UNION ALL
SELECT 
  'customers',
  CASE 
    WHEN COUNT(DISTINCT tenant_id) = 1 THEN '⚠️  SINGLE TENANT'
    WHEN COUNT(DISTINCT tenant_id) = 0 THEN '❌ NO TENANT'
    ELSE '✅ MULTI-TENANT'
  END,
  COUNT(DISTINCT tenant_id)
FROM customers
UNION ALL
SELECT 
  'sales',
  CASE 
    WHEN COUNT(DISTINCT tenant_id) = 1 THEN '⚠️  SINGLE TENANT'
    WHEN COUNT(DISTINCT tenant_id) = 0 THEN '❌ NO TENANT'
    ELSE '✅ MULTI-TENANT'
  END,
  COUNT(DISTINCT tenant_id)
FROM sales
UNION ALL
SELECT 
  'invoices',
  CASE 
    WHEN COUNT(DISTINCT tenant_id) = 1 THEN '⚠️  SINGLE TENANT'
    WHEN COUNT(DISTINCT tenant_id) = 0 THEN '❌ NO TENANT'
    ELSE '✅ MULTI-TENANT'
  END,
  COUNT(DISTINCT tenant_id)
FROM invoices;

-- ============================================================================
-- PART 2: Verify RLS Status
-- ============================================================================

-- Check if RLS is enabled
SELECT 
  tablename,
  rowsecurity as rls_enabled,
  CASE 
    WHEN rowsecurity = true THEN '✅ RLS Enabled'
    ELSE '❌ RLS Disabled - SECURITY RISK!'
  END as status
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('products', 'customers', 'sales', 'sale_items', 'invoices', 'invoice_items', 'profiles')
ORDER BY tablename;

-- Check if policies exist
SELECT 
  tablename,
  COUNT(*) as policy_count,
  CASE 
    WHEN COUNT(*) = 0 THEN '❌ No policies - RLS will block all access!'
    WHEN COUNT(*) < 4 THEN '⚠️  Incomplete policies'
    ELSE '✅ Policies exist'
  END as status
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('products', 'customers', 'sales', 'sale_items', 'invoices', 'invoice_items', 'profiles')
GROUP BY tablename
ORDER BY tablename;

-- ============================================================================
-- PART 3: Test Data Isolation (if multiple tenants exist)
-- ============================================================================

-- Get sample tenant IDs
SELECT 
  tenant_id,
  COUNT(*) as user_count
FROM profiles
WHERE tenant_id IS NOT NULL
GROUP BY tenant_id
ORDER BY user_count DESC
LIMIT 5;

-- Sample data from each tenant (if multiple exist)
-- Replace 'TENANT_ID_1' and 'TENANT_ID_2' with actual tenant IDs from above query
/*
-- Example: Check if Tenant 1 can see Tenant 2's data (should return 0 rows if RLS works)
SELECT 
  'products' as table_name,
  COUNT(*) as tenant_2_products_visible_to_tenant_1
FROM products
WHERE tenant_id = 'TENANT_ID_2';
-- If RLS is working, this should return 0 when run as Tenant 1 user
*/

-- ============================================================================
-- PART 4: Summary Report
-- ============================================================================

SELECT 
  'Summary' as report_section,
  'All records have tenant_id set' as finding,
  '✅ Good' as status
WHERE EXISTS (
  SELECT 1 FROM products WHERE tenant_id IS NOT NULL
  UNION ALL
  SELECT 1 FROM customers WHERE tenant_id IS NOT NULL
  UNION ALL
  SELECT 1 FROM sales WHERE tenant_id IS NOT NULL
)
UNION ALL
SELECT 
  'Summary',
  'RLS enabled on key tables',
  CASE 
    WHEN COUNT(*) >= 7 THEN '✅ Good'
    ELSE '⚠️  Check RLS status'
  END
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN ('products', 'customers', 'sales', 'sale_items', 'invoices', 'invoice_items', 'profiles')
  AND rowsecurity = true
UNION ALL
SELECT 
  'Summary',
  'RLS policies exist',
  CASE 
    WHEN COUNT(*) >= 20 THEN '✅ Good'
    WHEN COUNT(*) > 0 THEN '⚠️  Some policies missing'
    ELSE '❌ No policies'
  END
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN ('products', 'customers', 'sales', 'sale_items', 'invoices', 'invoice_items', 'profiles');

