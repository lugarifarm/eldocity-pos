-- ============================================================================
-- SHOW TENANT_ID FOR ALL USERS
-- ============================================================================
-- This query displays the tenant_id for all users in the database
-- Run this in Supabase SQL Editor
-- ============================================================================

SELECT 
  p.id as user_id,
  p.email,
  p.full_name,
  p.tenant_id,
  t.name as tenant_name,
  t.is_active as tenant_is_active,
  p.created_at as user_created_at
FROM profiles p
LEFT JOIN tenants t ON p.tenant_id = t.id
ORDER BY p.created_at DESC;

-- ============================================================================
-- SUMMARY STATISTICS
-- ============================================================================
-- Uncomment the query below to see summary statistics

/*
SELECT 
  COUNT(*) as total_users,
  COUNT(p.tenant_id) as users_with_tenant_id,
  COUNT(*) - COUNT(p.tenant_id) as users_without_tenant_id,
  COUNT(DISTINCT p.tenant_id) as unique_tenants
FROM profiles p;
*/

-- ============================================================================
-- USERS GROUPED BY TENANT
-- ============================================================================
-- This shows how many users belong to each tenant
-- Users within the SAME tenant should have the SAME tenant_id
-- Users in DIFFERENT tenants should have DIFFERENT tenant_ids

/*
SELECT 
  t.name as tenant_name,
  t.id as tenant_id,
  COUNT(p.id) as user_count,
  STRING_AGG(p.email, ', ' ORDER BY p.email) as user_emails
FROM tenants t
LEFT JOIN profiles p ON t.id = p.tenant_id
GROUP BY t.id, t.name
ORDER BY user_count DESC, t.name;
*/

