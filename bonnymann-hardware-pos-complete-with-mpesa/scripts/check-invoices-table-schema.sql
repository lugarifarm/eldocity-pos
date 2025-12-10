-- Check invoices table schema
-- Run this in Supabase SQL Editor to verify the table structure

-- Check columns in invoices table
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
ORDER BY ordinal_position;

-- Check if customer_name, customer_phone, etc. columns exist
SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name IN ('customer_name', 'customer_phone', 'customer_email', 'customer_address', 'terms_conditions', 'created_by');

-- Check invoice_items table schema
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoice_items'
ORDER BY ordinal_position;

-- Check existing invoices
SELECT 
  id,
  invoice_number,
  customer_id,
  issue_date,
  due_date,
  status,
  total_amount,
  created_at
FROM invoices
ORDER BY created_at DESC
LIMIT 5;

-- Check invoice items for a specific invoice
SELECT 
  ii.*,
  p.name as product_name
FROM invoice_items ii
LEFT JOIN products p ON p.id = ii.product_id
LIMIT 10;

