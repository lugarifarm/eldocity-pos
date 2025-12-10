-- Check tenants table schema to see required columns
-- Run this in Supabase SQL Editor

SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'tenants'
ORDER BY ordinal_position;

-- Check existing tenants to see what values are used
SELECT 
  id,
  name,
  slug,
  business_name,
  is_active,
  created_at
FROM tenants
ORDER BY created_at DESC
LIMIT 5;

