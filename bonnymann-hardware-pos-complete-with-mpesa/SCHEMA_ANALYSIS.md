# Database Schema Analysis - Sales Table

## ✅ Schema Matches Application Requirements!

Based on your actual database schema, here's the analysis:

### ✅ Correct Columns (Matching Application)
- `id` (uuid, primary key) ✅
- `sale_number` (character varying, NOT NULL) ✅ - We're generating this
- `customer_id` (uuid, nullable) ✅ - Using foreign key (correct!)
- `subtotal`, `tax_amount`, `discount_amount`, `total_amount` (numeric) ✅
- `payment_method` (text, NOT NULL) ✅
- `status` (USER-DEFINED enum, nullable) ⚠️ - Need to verify valid values
- `tenant_id` (uuid, NOT NULL) ✅ - We're providing this
- `created_at`, `updated_at` (timestamps) ✅ - Auto-set by database

### ✅ No Problematic Columns
- ❌ `customer_name` - Does NOT exist (correct!)
- ❌ `customer_phone` - Does NOT exist (correct!)
- ❌ `sale_date` - Does NOT exist (correct!)

### ℹ️ Additional Columns (Not Used by Current Code)
- `cashier_id` (uuid, nullable) - Optional, can be added later
- `payment_reference` (character varying, nullable) - Optional
- `mpesa_receipt_number` (character varying, nullable) - Optional
- `notes` (text, nullable) - Optional
- `pesapal_order_id`, `pesapal_merchant_reference`, etc. - For Pesapal integration

## ⚠️ Action Required: Check Status Enum Values

The `status` column is a USER-DEFINED type (enum). We need to verify what values are valid.

**Run this query in Supabase SQL Editor:**

```sql
-- Check status enum values
SELECT 
    t.typname as enum_name,
    e.enumlabel as enum_value
FROM pg_type t 
JOIN pg_enum e ON t.oid = e.enumtypid
WHERE t.typname LIKE '%status%' OR t.typname LIKE '%sale%'
ORDER BY t.typname, e.enumsortorder;
```

**Or check existing values:**
```sql
SELECT DISTINCT status, COUNT(*) as count
FROM sales
GROUP BY status
ORDER BY count DESC;
```

## Current Code Status

The code is now correctly using:
- ✅ `customer_id` (not `customer_name`)
- ✅ `sale_number` (generated, NOT NULL)
- ✅ `discount_amount` (included)
- ✅ `tenant_id` (provided)
- ✅ No `sale_date` (using `created_at`)

## Next Steps

1. **Check status enum values** - Run the query above
2. **Update code if needed** - If 'pending' is not a valid enum value, use the correct one
3. **Test payment flow** - Should work now!

## Possible Status Values (Common Patterns)

If the enum doesn't include 'pending', try:
- `'pending'`
- `'PENDING'`
- `'in_progress'`
- `'completed'`
- `'COMPLETED'`
- `'active'`
- `'ACTIVE'`

Run the enum check query to see the exact values!

