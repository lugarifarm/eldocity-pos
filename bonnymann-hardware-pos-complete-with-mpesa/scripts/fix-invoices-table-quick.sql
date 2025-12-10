-- Quick Fix for invoices table - Add issue_date column
-- Run this in Supabase SQL Editor

-- Step 1: Check if issued_date exists and rename to issue_date
DO $$ 
BEGIN
  -- Check if issued_date exists
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'invoices' 
    AND column_name = 'issued_date'
  ) THEN
    -- Rename issued_date to issue_date
    ALTER TABLE invoices RENAME COLUMN issued_date TO issue_date;
    RAISE NOTICE 'Renamed issued_date to issue_date';
  END IF;
END $$;

-- Step 2: Add issue_date column if it doesn't exist (nullable first)
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS issue_date DATE;

-- Step 3: Populate issue_date from created_at for existing records
UPDATE invoices 
SET issue_date = created_at::date 
WHERE issue_date IS NULL;

-- Step 4: Set default for any remaining nulls (shouldn't happen, but just in case)
UPDATE invoices 
SET issue_date = CURRENT_DATE
WHERE issue_date IS NULL;

-- Step 5: Make issue_date NOT NULL
ALTER TABLE invoices 
ALTER COLUMN issue_date SET NOT NULL;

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

-- Step 7: Check a sample invoice to verify data
SELECT 
  id,
  invoice_number,
  issue_date,
  due_date,
  created_at
FROM invoices
LIMIT 5;

