-- Check actual invoices table schema in database
-- Run this in Supabase SQL Editor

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

-- Check if issue_date or issued_date exists
SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name IN ('issue_date', 'issued_date', 'invoice_date', 'date');

