-- Verify Tenant Isolation in Supabase
-- Run this in Supabase SQL Editor to check if data is properly isolated by tenant

-- ============================================================================
-- PART 1: Check Current State
-- ============================================================================

-- 1. Check if RLS (Row Level Security) is enabled on key tables
SELECT 
  schemaname,
  tablename,
  rowsecurity as rls_enabled
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'products', 'customers', 'sales', 'sale_items', 
    'invoices', 'invoice_items', 'profiles', 
    'categories', 'suppliers', 'stock_movements',
    'business_settings', 'sms_campaigns', 'expenses'
  )
ORDER BY tablename;

-- 2. Check existing RLS policies
SELECT 
  schemaname,
  tablename,
  policyname,
  permissive,
  roles,
  cmd as command,
  qual as using_expression,
  with_check as with_check_expression
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'products', 'customers', 'sales', 'sale_items', 
    'invoices', 'invoice_items', 'profiles', 
    'categories', 'suppliers', 'stock_movements',
    'business_settings', 'sms_campaigns', 'expenses'
  )
ORDER BY tablename, policyname;

-- 3. Check which tables have tenant_id column
SELECT 
  table_name,
  column_name,
  data_type,
  is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND column_name = 'tenant_id'
ORDER BY table_name;

-- 4. Check for data leakage (records with different tenant_ids)
-- This shows if there are multiple tenants' data in the database
SELECT 
  'products' as table_name,
  COUNT(DISTINCT tenant_id) as unique_tenants,
  COUNT(*) as total_records,
  COUNT(*) FILTER (WHERE tenant_id IS NULL) as null_tenant_records
FROM products
UNION ALL
SELECT 
  'customers',
  COUNT(DISTINCT tenant_id),
  COUNT(*),
  COUNT(*) FILTER (WHERE tenant_id IS NULL)
FROM customers
UNION ALL
SELECT 
  'sales',
  COUNT(DISTINCT tenant_id),
  COUNT(*),
  COUNT(*) FILTER (WHERE tenant_id IS NULL)
FROM sales
UNION ALL
SELECT 
  'invoices',
  COUNT(DISTINCT tenant_id),
  COUNT(*),
  COUNT(*) FILTER (WHERE tenant_id IS NULL)
FROM invoices
UNION ALL
SELECT 
  'profiles',
  COUNT(DISTINCT tenant_id),
  COUNT(*),
  COUNT(*) FILTER (WHERE tenant_id IS NULL)
FROM profiles;

-- 5. Sample data from different tenants (if any)
-- This helps identify if data is mixed
SELECT 
  tenant_id,
  COUNT(*) as record_count
FROM products
WHERE tenant_id IS NOT NULL
GROUP BY tenant_id
ORDER BY record_count DESC
LIMIT 10;

-- ============================================================================
-- PART 2: Test Tenant Isolation (Manual Test)
-- ============================================================================

-- Test 1: Get a sample tenant_id
-- Replace 'YOUR_TENANT_ID' with an actual tenant ID from your database
-- SELECT DISTINCT tenant_id FROM profiles WHERE tenant_id IS NOT NULL LIMIT 1;

-- Test 2: Check if you can see other tenants' data (without RLS, you can!)
-- This query should ONLY return data for the specified tenant if RLS is working
/*
SELECT 
  'products' as table_name,
  id,
  name,
  tenant_id
FROM products
WHERE tenant_id != 'YOUR_TENANT_ID'  -- Should return 0 rows if RLS is working
LIMIT 5;
*/

-- ============================================================================
-- PART 3: Security Assessment
-- ============================================================================

-- Check if any tables are missing tenant_id column
SELECT 
  t.table_name,
  CASE 
    WHEN c.column_name IS NULL THEN '❌ MISSING tenant_id'
    ELSE '✅ Has tenant_id'
  END as tenant_id_status
FROM information_schema.tables t
LEFT JOIN information_schema.columns c 
  ON t.table_name = c.table_name 
  AND c.column_name = 'tenant_id'
  AND c.table_schema = 'public'
WHERE t.table_schema = 'public'
  AND t.table_type = 'BASE TABLE'
  AND t.table_name IN (
    'products', 'customers', 'sales', 'sale_items', 
    'invoices', 'invoice_items', 'profiles', 
    'categories', 'suppliers', 'stock_movements',
    'business_settings', 'sms_campaigns', 'expenses'
  )
ORDER BY t.table_name;

-- Summary Report
SELECT 
  'RLS Status' as check_type,
  COUNT(*) FILTER (WHERE rowsecurity = true) || ' tables with RLS enabled' as status
FROM pg_tables
WHERE schemaname = 'public'
  AND tablename IN (
    'products', 'customers', 'sales', 'sale_items', 
    'invoices', 'invoice_items', 'profiles', 
    'categories', 'suppliers', 'stock_movements',
    'business_settings', 'sms_campaigns', 'expenses'
  )
UNION ALL
SELECT 
  'RLS Policies',
  COUNT(*) || ' policies found' as status
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'products', 'customers', 'sales', 'sale_items', 
    'invoices', 'invoice_items', 'profiles', 
    'categories', 'suppliers', 'stock_movements',
    'business_settings', 'sms_campaigns', 'expenses'
  );

