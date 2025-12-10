# Fix Invoice Items tenant_id Column Error

## Error Message
```
null value in column "tenant_id" of relation "invoice_items" violates not-null constraint
Failed to create invoice items: null value in column "tenant_id"
```

## Problem
The `invoice_items` table has a `tenant_id` column that is **NOT NULL**, but the application code was not providing a value for it when creating invoice items.

## Solution

### Application Code Fix (IMPLEMENTED)
The application code has been updated to include `tenant_id` when creating invoice items.

### Code Changes

**File**: `src/app/dashboard/invoices/new/page.tsx`

**Before**:
```typescript
const invoiceItems = validItems.map(item => ({
  invoice_id: (invoice as any).id,
  product_id: item.product_id || null,
  product_name: item.product_name,
  product_sku: item.product_sku || null,
  description: item.description || null,
  quantity: item.quantity,
  unit_price: item.unit_price,
  line_total: item.line_total
}))
```

**After**:
```typescript
const invoiceItems = validItems.map(item => ({
  invoice_id: (invoice as any).id,
  product_id: item.product_id || null,
  product_name: item.product_name,
  product_sku: item.product_sku || null,
  description: item.description || null,
  quantity: item.quantity,
  unit_price: item.unit_price,
  line_total: item.line_total,
  tenant_id: tenantId // ✅ REQUIRED - NOT NULL in database
}))
```

## How It Works

1. **Invoice is created** with `tenant_id` (already fixed)
2. **Invoice items are created** with the same `tenant_id`
3. **Both use the same tenant_id** retrieved from user profile or default tenant

## Database Schema Requirements

The `invoice_items` table must have:
- ✅ `id` (UUID, primary key)
- ✅ `invoice_id` (UUID, foreign key to invoices) - **Required**
- ✅ `product_id` (UUID, nullable, foreign key to products)
- ✅ `product_name` (TEXT, NOT NULL)
- ✅ `product_sku` (TEXT, nullable)
- ✅ `description` (TEXT, nullable)
- ✅ `quantity` (NUMERIC, NOT NULL)
- ✅ `unit_price` (NUMERIC, NOT NULL)
- ✅ `line_total` (NUMERIC, NOT NULL)
- ✅ `tenant_id` (UUID, NOT NULL) - **Required for tenant isolation**
- ✅ `created_at` (TIMESTAMP)
- ✅ `updated_at` (TIMESTAMP)

## Verification

After the fix, verify:

```sql
-- Check that invoice items have tenant_id
SELECT 
  ii.id,
  ii.invoice_id,
  ii.product_name,
  ii.quantity,
  ii.tenant_id,
  i.invoice_number,
  i.tenant_id as invoice_tenant_id
FROM invoice_items ii
INNER JOIN invoices i ON ii.invoice_id = i.id
ORDER BY ii.created_at DESC
LIMIT 10;

-- Verify tenant_id matches between invoice and invoice_items
SELECT 
  COUNT(*) as total_items,
  COUNT(*) FILTER (WHERE ii.tenant_id = i.tenant_id) as items_with_matching_tenant,
  COUNT(*) FILTER (WHERE ii.tenant_id IS NULL) as items_without_tenant
FROM invoice_items ii
INNER JOIN invoices i ON ii.invoice_id = i.id;
```

## Testing

1. ✅ Create a new invoice with items
2. ✅ Verify invoice is created with `tenant_id`
3. ✅ Verify invoice items are created with `tenant_id`
4. ✅ Verify `tenant_id` matches between invoice and items
5. ✅ Check invoice appears in invoices list
6. ✅ Test PDF download
7. ✅ Test invoice preview

## Troubleshooting

### Still Getting "tenant_id" Error for Invoice Items

1. **Check tenant_id is being retrieved**:
   - Verify user profile has `tenant_id`
   - Check browser console for tenant_id value
   - Verify `tenantId` variable is set before creating items

2. **Check invoice_items table schema**:
   ```sql
   SELECT column_name, data_type, is_nullable
   FROM information_schema.columns
   WHERE table_schema = 'public'
     AND table_name = 'invoice_items'
     AND column_name = 'tenant_id';
   ```

3. **Verify tenant_id exists in tenants table**:
   ```sql
   SELECT id FROM tenants WHERE id = 'TENANT_ID';
   ```

### Invoice Created but Items Failed

If the invoice is created but items fail:
1. The invoice will be automatically deleted (rollback)
2. Check browser console for the specific error
3. Verify all required fields are provided
4. Check RLS policies allow INSERT on invoice_items

## Files Updated

1. ✅ `src/app/dashboard/invoices/new/page.tsx` - Added tenant_id to invoice items
2. ✅ `INVOICE_ITEMS_TENANT_ID_FIX.md` - This documentation

## Related Fixes

- ✅ Invoice `tenant_id` fix: `INVOICE_TENANT_FOREIGN_KEY_FIX.md`
- ✅ Invoice `issue_date` fix: `INVOICE_ISSUE_DATE_FIX.md`
- ✅ Invoice `customer_name` fix: `INVOICE_CUSTOMER_NAME_FIX.md`

## Status

✅ **Fixed** - Invoice items now include `tenant_id` when created

The application now properly handles `tenant_id` for both invoices and invoice items, ensuring tenant isolation across all invoice-related data.

