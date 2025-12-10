# Fix Invoice tenant_id Column Error

## Error Message
```
null value in column "tenant_id" of relation "invoices" violates not-null constraint
Failed to create invoice: null value in column "tenant_id"
```

## Problem
The `invoices` table has a `tenant_id` column that is **NOT NULL**, but the application code is not providing a value for it when creating invoices.

## Solution

### Option 1: Application Code Fix (IMPLEMENTED)
The application code has been updated to:
- ✅ Get `tenant_id` from user's profile
- ✅ Fallback to `user.id` if no `tenant_id` in profile
- ✅ Include `tenant_id` when creating invoices
- ✅ Include `tenant_id` when creating customers

### Option 2: Make tenant_id Nullable (NOT RECOMMENDED)
If you don't need tenant isolation, you can make it nullable:
```sql
ALTER TABLE invoices 
ALTER COLUMN tenant_id DROP NOT NULL;
```

**Note**: This is NOT recommended if you're using multi-tenant architecture.

### Option 3: Set Default tenant_id (ALTERNATIVE)
If all invoices should belong to a single tenant, set a default:
```sql
ALTER TABLE invoices 
ALTER COLUMN tenant_id SET DEFAULT 'YOUR_TENANT_ID_HERE'::uuid;
```

## How It Works Now

1. **User creates invoice**
2. **System gets tenant_id**:
   - Tries to get from user's profile (`profiles.tenant_id`)
   - Falls back to `user.id` if not found
3. **Invoice is created** with `tenant_id` included
4. **Customer is created** with `tenant_id` included (if new customer)

## Verification

After the fix, verify:
```sql
-- Check that invoices have tenant_id
SELECT 
  id,
  invoice_number,
  tenant_id,
  customer_id,
  created_at
FROM invoices
ORDER BY created_at DESC
LIMIT 5;

-- Check that tenant_id is not null
SELECT 
  COUNT(*) as total_invoices,
  COUNT(tenant_id) as invoices_with_tenant,
  COUNT(*) - COUNT(tenant_id) as invoices_without_tenant
FROM invoices;
```

## Testing

1. ✅ Create a new invoice
2. ✅ Verify invoice is saved with `tenant_id`
3. ✅ Check that `tenant_id` matches user's profile or user.id
4. ✅ Verify invoice appears in invoices list

## Troubleshooting

### Still Getting "tenant_id" Error
1. Check that user has a profile in `profiles` table
2. Verify `tenant_id` can be fetched from profile
3. Check browser console for errors
4. Verify user is authenticated

### tenant_id is NULL
1. Check user's profile: `SELECT * FROM profiles WHERE id = 'USER_ID';`
2. If `tenant_id` is NULL in profile, update it:
   ```sql
   UPDATE profiles 
   SET tenant_id = 'USER_ID' 
   WHERE id = 'USER_ID';
   ```
3. Or set a default tenant_id for all users

## Files Updated

1. **`src/app/dashboard/invoices/new/page.tsx`**
   - Added `tenant_id` retrieval from user profile
   - Added `tenant_id` to invoice creation
   - Added `tenant_id` to customer creation

2. **`scripts/fix-invoices-tenant-id.sql`**
   - SQL script to check and fix `tenant_id` column

## Next Steps

1. ✅ Test invoice creation
2. ✅ Verify `tenant_id` is included
3. ✅ Check invoices in database
4. ✅ Verify tenant isolation works correctly

