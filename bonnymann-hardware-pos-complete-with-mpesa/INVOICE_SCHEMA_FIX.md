# Invoice Schema Fix - issue_date Column Missing

## Error
```
Could not find the 'issue_date' column of 'invoices' in the schema cache
```

## Problem
The database table `invoices` doesn't have the `issue_date` column, but the application code is trying to use it.

## Solution

### Step 1: Check Current Schema
Run this in Supabase SQL Editor:
```sql
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
ORDER BY ordinal_position;
```

### Step 2: Fix the Schema
Run the fix script: `scripts/fix-invoices-table-schema.sql`

This will:
1. Check if `issued_date` exists and rename it to `issue_date`
2. Add `issue_date` column if it doesn't exist
3. Populate `issue_date` from `created_at` if needed
4. Verify the column exists

### Step 3: Alternative - Use Existing Column
If the database has `issued_date` instead of `issue_date`, you can either:
- Option A: Rename the database column (recommended)
- Option B: Update the code to use `issued_date`

## Quick Fix Script
Run this in Supabase SQL Editor:

```sql
-- Add issue_date column if it doesn't exist
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS issue_date DATE;

-- If issued_date exists, rename it
DO $$ 
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'invoices' 
    AND column_name = 'issued_date'
  ) THEN
    ALTER TABLE invoices RENAME COLUMN issued_date TO issue_date;
  END IF;
END $$;

-- Populate issue_date from created_at if null
UPDATE invoices 
SET issue_date = created_at::date 
WHERE issue_date IS NULL;

-- Make it NOT NULL after populating
ALTER TABLE invoices 
ALTER COLUMN issue_date SET NOT NULL;
```

## Verification
After running the fix, verify:
```sql
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name = 'issue_date';
```

You should see:
- column_name: `issue_date`
- data_type: `date`
- is_nullable: `NO`

