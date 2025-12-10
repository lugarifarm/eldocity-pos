-- Fix invoices table - Make customer_name nullable
-- Run this in Supabase SQL Editor
-- RECOMMENDED: Make customer_name nullable since we're using customer_id

-- Step 1: Check current state
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name = 'customer_name';

-- Step 2: Make customer_name nullable (Recommended)
-- This allows invoices to be created with just customer_id
ALTER TABLE invoices 
ALTER COLUMN customer_name DROP NOT NULL;

-- Step 3: Populate customer_name from customers table for existing records
UPDATE invoices i
SET customer_name = c.name
FROM customers c
WHERE i.customer_id = c.id
  AND (i.customer_name IS NULL OR i.customer_name = '');

-- Step 4: Verify the change
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name = 'customer_name';

-- Step 5: Check sample invoices
SELECT 
  id,
  invoice_number,
  customer_id,
  customer_name,
  created_at
FROM invoices
LIMIT 5;

