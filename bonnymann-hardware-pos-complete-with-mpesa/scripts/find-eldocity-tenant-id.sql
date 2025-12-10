-- ============================================================================
-- FIND ELDOCITY PAINTS & HARDWARE TENANT ID
-- ============================================================================
-- This query helps identify the tenant_id for the Eldocity Paints & Hardware app
-- ============================================================================

-- Query 1: List all tenants with their details
SELECT 
  id as tenant_id,
  name as tenant_name,
  slug,
  business_name,
  is_active,
  created_at,
  updated_at
FROM tenants
ORDER BY created_at DESC;

-- Query 2: Find tenant specifically named "Eldocity Paints & Hardware"
SELECT 
  id as tenant_id,
  name as tenant_name,
  slug,
  business_name,
  is_active,
  created_at
FROM tenants
WHERE name ILIKE '%eldocity%' 
   OR name ILIKE '%paints%'
   OR name ILIKE '%hardware%'
   OR business_name ILIKE '%eldocity%'
ORDER BY created_at DESC;

-- Query 3: Show tenant with user count (helps identify the active tenant)
SELECT 
  t.id as tenant_id,
  t.name as tenant_name,
  t.business_name,
  t.is_active,
  COUNT(p.id) as user_count,
  STRING_AGG(p.email, ', ' ORDER BY p.email) as user_emails
FROM tenants t
LEFT JOIN profiles p ON t.id = p.tenant_id
GROUP BY t.id, t.name, t.business_name, t.is_active
ORDER BY user_count DESC, t.created_at DESC;

