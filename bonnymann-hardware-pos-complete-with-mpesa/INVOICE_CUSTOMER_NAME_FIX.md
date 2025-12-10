# Fix Invoice customer_name Column Error

## Error Message
```
null value in column "customer_name" of relation "invoices" violates not-null constraint
Failed to create invoice: null value in column "customer_name"
```

## Problem
The `invoices` table has a `customer_name` column that is **NOT NULL**, but the application code is not providing a value for it when creating invoices.

## Root Cause
Your database schema has both:
- `customer_id` (foreign key to customers table) ✅
- `customer_name` (redundant text field) ❌ **NOT NULL**

Since we're using `customer_id` as a foreign key, storing `customer_name` is redundant. However, if the database requires it, we need to either:
1. **Make it nullable** (Recommended)
2. **Provide the value** when creating invoices
3. **Remove the column** (Best practice)

## Solution

### Option 1: Make customer_name Nullable (RECOMMENDED)

Run this SQL in Supabase SQL Editor:

```sql
-- Make customer_name nullable
ALTER TABLE invoices 
ALTER COLUMN customer_name DROP NOT NULL;

-- Populate customer_name from customers table for existing records
UPDATE invoices i
SET customer_name = c.name
FROM customers c
WHERE i.customer_id = c.id
  AND (i.customer_name IS NULL OR i.customer_name = '');

-- Verify the change
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name = 'customer_name';
```

**Result**: `is_nullable` should be `YES`

### Option 2: Remove customer_name Column (BEST PRACTICE)

Since we're using `customer_id` (foreign key), the `customer_name` column is redundant:

```sql
-- Remove customer_name column
ALTER TABLE invoices DROP COLUMN IF EXISTS customer_name;
```

**Note**: This is the cleanest solution, but make sure no other code depends on `customer_name` in the invoices table.

### Option 3: Keep customer_name and Always Provide It

The application code has been updated to include `customer_name` when creating invoices. However, this is not recommended as it's redundant data.

## Quick Fix Script

Use the provided script: `scripts/fix-invoices-customer-name.sql`

This script will:
1. ✅ Make `customer_name` nullable
2. ✅ Populate existing records from `customers` table
3. ✅ Verify the changes

## After Running the Fix

1. **Refresh your application**
2. **Test invoice creation** - Should work now
3. **Verify invoices** - Check that invoices are created successfully

## Verification

After running the fix, verify:

```sql
-- Check that customer_name is nullable
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name = 'customer_name';

-- Should show: is_nullable = 'YES'
```

## Application Code Update

The application code has been updated to:
- ✅ Include `customer_name` when creating invoices (if database requires it)
- ✅ Fetch customer name from `customers` table if available
- ✅ Handle cases where customer_name might be null

## Recommended Database Schema

The ideal schema for `invoices` table should be:
- ✅ `customer_id` (UUID, foreign key to customers) - **Required**
- ✅ `customer_name` (TEXT, nullable) - **Optional, for denormalization**
- ❌ `customer_name` (TEXT, NOT NULL) - **Not recommended**

Since customer information is in the `customers` table, `customer_name` in `invoices` is redundant but can be useful for:
- Performance (avoid joins)
- Historical data (if customer name changes)
- Reporting

## Next Steps

1. ✅ Run the SQL fix script to make `customer_name` nullable
2. ✅ Test invoice creation
3. ✅ Verify invoices are saved successfully
4. ✅ Consider removing `customer_name` column in the future (if not needed)

## Files

- `scripts/fix-invoices-customer-name.sql` - SQL script to fix the schema
- `scripts/check-invoices-customer-name.sql` - Script to check current schema
- `INVOICE_CUSTOMER_NAME_FIX.md` - This documentation

