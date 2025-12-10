# Database Schema Verification Guide

## Quick Check Query

Run this single query in Supabase SQL Editor to see all issues at once:

```sql
-- Quick schema check for sales table
SELECT 
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sales' AND column_name = 'customer_name')
        THEN '❌ customer_name EXISTS (should NOT exist - use customer_id)'
        ELSE '✅ customer_name does not exist'
    END as customer_name_status,
    
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sales' AND column_name = 'customer_phone')
        THEN '❌ customer_phone EXISTS (should NOT exist - use customer_id)'
        ELSE '✅ customer_phone does not exist'
    END as customer_phone_status,
    
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sales' AND column_name = 'sale_date')
        THEN '❌ sale_date EXISTS (should NOT exist - use created_at)'
        ELSE '✅ sale_date does not exist'
    END as sale_date_status,
    
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sales' AND column_name = 'customer_id')
        THEN '✅ customer_id EXISTS'
        ELSE '❌ customer_id MISSING (REQUIRED)'
    END as customer_id_status,
    
    CASE 
        WHEN EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public' AND table_name = 'sales' AND column_name = 'discount_amount')
        THEN '✅ discount_amount EXISTS'
        ELSE '⚠️ discount_amount MISSING (may cause issues)'
    END as discount_amount_status;
```

## Full Schema Verification

1. **Open Supabase Dashboard** → SQL Editor
2. **Run the queries** from `verify-database-schema.sql`
3. **Compare results** with expected structure below

## Expected Sales Table Structure

```sql
CREATE TABLE sales (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sale_number TEXT,
    customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
    payment_method TEXT NOT NULL,
    subtotal NUMERIC(10,2) NOT NULL,
    tax_amount NUMERIC(10,2) NOT NULL,
    discount_amount NUMERIC(10,2) DEFAULT 0,
    total_amount NUMERIC(10,2) NOT NULL,
    status TEXT DEFAULT 'pending',
    tenant_id UUID,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

## Common Issues & Fixes

### Issue 1: `customer_name` column exists
**Problem:** Application expects `customer_id` (foreign key)
**Fix:** 
```sql
ALTER TABLE sales DROP COLUMN IF EXISTS customer_name;
ALTER TABLE sales ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id);
```

### Issue 2: `sale_date` column exists
**Problem:** Application uses `created_at` (auto-set)
**Fix:**
```sql
ALTER TABLE sales DROP COLUMN IF EXISTS sale_date;
```

### Issue 3: Missing `customer_id` column
**Problem:** Can't link sales to customers
**Fix:**
```sql
ALTER TABLE sales ADD COLUMN customer_id UUID REFERENCES customers(id) ON DELETE SET NULL;
CREATE INDEX idx_sales_customer_id ON sales(customer_id);
```

### Issue 4: Missing `discount_amount` column
**Problem:** Discounts won't be stored
**Fix:**
```sql
ALTER TABLE sales ADD COLUMN discount_amount NUMERIC(10,2) DEFAULT 0;
```

## Quick Fix Script

If you want to fix everything at once, run `fix-sales-table-schema.sql` in Supabase SQL Editor.

**⚠️ WARNING:** This will:
- Delete `customer_name`, `customer_phone`, `sale_date` columns (if they exist)
- Add missing required columns
- Create indexes

**Backup your data first if needed!**

## After Fixing Schema

1. **Regenerate TypeScript types:**
   ```bash
   npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.ts
   ```

2. **Update application code** to remove any `as any` casts

3. **Test the payment flow** again

## Verification Checklist

- [ ] `sales` table has `customer_id` (not `customer_name`)
- [ ] `sales` table has `created_at` (not `sale_date`)
- [ ] `sales` table has `discount_amount` column
- [ ] `sales` table has `sale_number` column
- [ ] `sales` table has `status` column
- [ ] Foreign key `sales.customer_id → customers.id` exists
- [ ] Indexes exist on `customer_id`, `tenant_id`, `status`
- [ ] TypeScript types match database schema

