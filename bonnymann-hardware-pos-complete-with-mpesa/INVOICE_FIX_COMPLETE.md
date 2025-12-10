# Complete Invoice Fix Guide

## Issues Fixed

### 1. Missing `issue_date` Column
**Error**: `Could not find the 'issue_date' column`

**Fix**: Run `scripts/fix-invoices-table-quick.sql` to add the column.

### 2. Missing `customer_name` Column (NOT NULL Constraint)
**Error**: `null value in column "customer_name" violates not-null constraint`

**Fix**: Run `scripts/fix-invoices-customer-name.sql` to make it nullable, OR the application now provides `customer_name` when creating invoices.

## Quick Fix Steps

### Step 1: Fix Database Schema

Run these SQL scripts in Supabase SQL Editor (in order):

#### 1.1 Add `issue_date` column
```sql
-- Run: scripts/fix-invoices-table-quick.sql
-- This adds the issue_date column
```

#### 1.2 Make `customer_name` nullable (RECOMMENDED)
```sql
-- Run: scripts/fix-invoices-customer-name.sql
-- This makes customer_name nullable
ALTER TABLE invoices 
ALTER COLUMN customer_name DROP NOT NULL;
```

### Step 2: Test Invoice Creation

1. Go to `/dashboard/invoices/new`
2. Fill in customer information
3. Add invoice items
4. Click "Save Invoice"
5. Invoice should be created successfully

## Application Code Updates

The application code has been updated to:
- ✅ Include `customer_name` when creating invoices (if database requires it)
- ✅ Fetch customer name from `customers` table if available
- ✅ Provide a fallback name ("Walk-in Customer") if no name is available
- ✅ Use `issue_date` column (matches database schema)

## Database Schema Requirements

The `invoices` table should have:
- ✅ `id` (UUID, primary key)
- ✅ `invoice_number` (TEXT, NOT NULL)
- ✅ `customer_id` (UUID, nullable, foreign key)
- ✅ `customer_name` (TEXT, nullable) - **Make nullable if possible**
- ✅ `issue_date` (DATE, NOT NULL) - **Must exist**
- ✅ `due_date` (DATE, nullable)
- ✅ `subtotal` (NUMERIC, NOT NULL)
- ✅ `tax_amount` (NUMERIC, NOT NULL)
- ✅ `discount_amount` (NUMERIC, NOT NULL)
- ✅ `total_amount` (NUMERIC, NOT NULL)
- ✅ `status` (TEXT, NOT NULL)
- ✅ `notes` (TEXT, nullable)
- ✅ `tenant_id` (UUID, nullable)
- ✅ `created_at` (TIMESTAMP)
- ✅ `updated_at` (TIMESTAMP)

## SQL Scripts

1. **`scripts/fix-invoices-table-quick.sql`**
   - Adds `issue_date` column
   - Populates from `created_at`

2. **`scripts/fix-invoices-customer-name.sql`**
   - Makes `customer_name` nullable
   - Populates from `customers` table

3. **`scripts/check-invoices-table-actual-schema.sql`**
   - Checks current schema
   - Verifies columns exist

## Verification

After running the fixes, verify:

```sql
-- Check issue_date
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name = 'issue_date';
-- Should show: issue_date, date, NO

-- Check customer_name
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'invoices'
  AND column_name = 'customer_name';
-- Should show: customer_name, text, YES (nullable)
```

## Testing Checklist

- [ ] Run SQL scripts to fix schema
- [ ] Verify `issue_date` column exists
- [ ] Verify `customer_name` is nullable
- [ ] Create a new invoice with customer
- [ ] Create a new invoice without customer (walk-in)
- [ ] Verify invoice is saved to database
- [ ] Verify invoice appears in invoices list
- [ ] Test PDF download
- [ ] Test invoice preview

## Troubleshooting

### Still Getting "issue_date" Error
1. Wait a few minutes for Supabase schema cache to update
2. Regenerate types: `npm run build`
3. Verify column exists in database

### Still Getting "customer_name" Error
1. Make sure you ran the SQL to make it nullable
2. Or ensure the application code provides `customer_name`
3. Check browser console for errors

### Invoice Not Saving
1. Check browser console for errors
2. Verify all required fields are provided
3. Check RLS policies allow INSERT
4. Verify user is authenticated

## Next Steps

1. ✅ Fix database schema (run SQL scripts)
2. ✅ Test invoice creation
3. ✅ Verify invoices are saved
4. ✅ Test PDF download
5. ✅ Deploy to production

