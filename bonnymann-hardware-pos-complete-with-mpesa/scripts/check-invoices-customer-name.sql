-- Check if invoices table has customer_name column
-- Run this in Supabase SQL Editor

-- Check if customer_name column exists
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name IN ('customer_name', 'customer_id')
ORDER BY column_name;

-- Check all columns in invoices table
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
ORDER BY ordinal_position;

