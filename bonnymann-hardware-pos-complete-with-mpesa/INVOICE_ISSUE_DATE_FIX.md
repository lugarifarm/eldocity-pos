# Fix Invoice issue_date Column Error

## Error Message
```
Could not find the 'issue_date' column of 'invoices' in the schema cache
Failed to create invoice: Could not find the 'issue_date' column
```

## Problem
The `invoices` table in your Supabase database doesn't have the `issue_date` column that the application code is trying to use.

## Solution

### Quick Fix (Recommended)

1. **Open Supabase SQL Editor**
   - Go to your Supabase project dashboard
   - Navigate to SQL Editor
   - Click "New Query"

2. **Run this SQL script:**

```sql
-- Step 1: Check if issued_date exists and rename to issue_date
DO $$ 
BEGIN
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

-- Step 2: Add issue_date column if it doesn't exist
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS issue_date DATE;

-- Step 3: Populate issue_date from created_at for existing records
UPDATE invoices 
SET issue_date = created_at::date 
WHERE issue_date IS NULL;

-- Step 4: Set default for any remaining nulls
UPDATE invoices 
SET issue_date = CURRENT_DATE
WHERE issue_date IS NULL;

-- Step 5: Make issue_date NOT NULL
ALTER TABLE invoices 
ALTER COLUMN issue_date SET NOT NULL;
```

3. **Verify the fix:**
```sql
-- Check that the column exists
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name = 'issue_date';

-- Check a sample invoice
SELECT id, invoice_number, issue_date, created_at
FROM invoices
LIMIT 5;
```

### Alternative: Use the Script File

You can also use the provided script file:
- File: `scripts/fix-invoices-table-quick.sql`
- Copy the contents and run in Supabase SQL Editor

## What This Does

1. **Renames `issued_date` to `issue_date`** (if it exists with the old name)
2. **Adds `issue_date` column** if it doesn't exist
3. **Populates existing records** - Sets `issue_date` from `created_at` for all existing invoices
4. **Makes it required** - Sets the column to NOT NULL so all invoices must have an issue date

## After Running the Fix

1. **Refresh your application** - The error should be gone
2. **Test invoice creation** - Try creating a new invoice
3. **Verify existing invoices** - Check that existing invoices have `issue_date` populated

## Verification

After running the script, you should see:
- ✅ Column `issue_date` exists in the `invoices` table
- ✅ Column is of type `DATE`
- ✅ Column is `NOT NULL`
- ✅ All existing invoices have `issue_date` populated

## If You Still Get Errors

1. **Check Supabase schema cache:**
   - Sometimes Supabase caches the schema
   - Wait a few minutes and try again
   - Or regenerate types: `npm run build`

2. **Verify the column exists:**
   ```sql
   SELECT * FROM information_schema.columns
   WHERE table_name = 'invoices'
   AND column_name = 'issue_date';
   ```

3. **Check RLS policies:**
   - Make sure Row Level Security allows INSERT/UPDATE on `invoices` table

## Next Steps

After fixing the schema:
1. ✅ Create a new invoice to test
2. ✅ Verify invoice is saved successfully
3. ✅ Check that `issue_date` is set correctly
4. ✅ Test PDF download functionality

