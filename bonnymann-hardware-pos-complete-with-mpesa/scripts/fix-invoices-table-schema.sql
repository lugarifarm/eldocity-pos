-- Fix invoices table schema
-- Run this in Supabase SQL Editor if issue_date column is missing

-- Step 1: Check current schema
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
ORDER BY ordinal_position;

-- Step 2: Rename issued_date to issue_date if it exists with different name
DO $$ 
BEGIN
  -- Check if issued_date exists and rename to issue_date
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'invoices' 
    AND column_name = 'issued_date'
  ) THEN
    ALTER TABLE invoices RENAME COLUMN issued_date TO issue_date;
    RAISE NOTICE 'Renamed issued_date to issue_date';
  END IF;
END $$;

-- Step 3: Add issue_date column if it doesn't exist
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS issue_date DATE NOT NULL DEFAULT CURRENT_DATE;

-- Step 4: Update issue_date from created_at if it's null
UPDATE invoices 
SET issue_date = created_at::date 
WHERE issue_date IS NULL;

-- Step 5: Make sure issue_date is NOT NULL (remove default after populating)
ALTER TABLE invoices 
ALTER COLUMN issue_date SET NOT NULL,
ALTER COLUMN issue_date DROP DEFAULT;

-- Step 6: Verify the column exists
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name = 'issue_date';

-- Step 7: Check all required columns exist
SELECT column_name
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name IN (
    'id',
    'invoice_number',
    'customer_id',
    'issue_date',
    'due_date',
    'subtotal',
    'tax_amount',
    'discount_amount',
    'total_amount',
    'status',
    'notes',
    'tenant_id',
    'created_at',
    'updated_at'
  )
ORDER BY column_name;

