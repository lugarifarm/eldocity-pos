-- Check business_settings table schema
-- Run this in Supabase SQL Editor

-- Check if table exists
SELECT table_name 
FROM information_schema.tables 
WHERE table_schema = 'public' 
  AND table_name = 'business_settings';

-- Check columns in business_settings table
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'business_settings'
ORDER BY ordinal_position;

-- Check if tenant_id column exists
SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'business_settings'
  AND column_name = 'tenant_id';

-- Check existing data
SELECT * FROM business_settings LIMIT 5;

-- Check if there's a unique constraint on tenant_id
SELECT 
  conname AS constraint_name,
  contype AS constraint_type,
  pg_get_constraintdef(oid) AS constraint_definition
FROM pg_constraint
WHERE conrelid = 'business_settings'::regclass;

