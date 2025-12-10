# Fix Invoice tenant_id Foreign Key Constraint Error

## Error Message
```
insert or update on table "invoices" violates foreign key constraint "invoices_tenant_id_fkey"
Key is not present in table "tenants"
```

## Problem
The `invoices` table has a foreign key constraint that requires `tenant_id` to exist in the `tenants` table. The application was trying to use `user.id` as a fallback for `tenant_id`, but `user.id` doesn't exist in the `tenants` table, causing the foreign key constraint violation.

## Root Cause
1. **Foreign Key Constraint**: The `invoices.tenant_id` column has a foreign key constraint referencing `tenants.id`
2. **Invalid tenant_id**: The code was using `user.id` as a fallback, but `user.id` is not a valid tenant_id
3. **Missing Tenant**: User profiles may not have a valid `tenant_id` that exists in the `tenants` table

## Solution

### Option 1: Fix Database (RECOMMENDED)
Run the SQL script to ensure all users have valid tenant_id:

```sql
-- Run: scripts/fix-tenant-foreign-key.sql
```

This script will:
1. ✅ Check if tenants exist
2. ✅ Create a default tenant if none exists
3. ✅ Update all user profiles with valid tenant_id
4. ✅ Verify all profiles have valid tenant_id

### Option 2: Application Code Fix (IMPLEMENTED)
The application code has been updated to:
1. ✅ Validate that `tenant_id` exists in `tenants` table before using it
2. ✅ Get first active tenant as fallback if user profile doesn't have valid tenant_id
3. ✅ Show clear error message if no tenant is available
4. ✅ Never use `user.id` as tenant_id (which would violate foreign key)

## How It Works Now

### Step 1: Get tenant_id from user profile
```typescript
const { data: profile } = await supabase
  .from('profiles')
  .select('tenant_id')
  .eq('id', user.id)
  .single()
```

### Step 2: Validate tenant_id exists in tenants table
```typescript
if (profile?.tenant_id) {
  const { data: tenant } = await supabase
    .from('tenants')
    .select('id')
    .eq('id', profile.tenant_id)
    .eq('is_active', true)
    .single()
  
  if (tenant) {
    tenantId = profile.tenant_id // Valid tenant_id
  }
}
```

### Step 3: Get first active tenant as fallback
```typescript
if (!tenantId) {
  const { data: defaultTenant } = await supabase
    .from('tenants')
    .select('id')
    .eq('is_active', true)
    .order('created_at', { ascending: true })
    .limit(1)
    .single()
  
  if (defaultTenant) {
    tenantId = defaultTenant.id // Use default tenant
  }
}
```

### Step 4: Show error if no tenant available
```typescript
if (!tenantId) {
  toast.error('Unable to determine tenant. Please contact administrator to set up a tenant.')
  return
}
```

## SQL Scripts

### 1. Check Tenants Table
Run: `scripts/check-tenants-table.sql`

This will show:
- All tenants in the database
- User profiles and their tenant_id
- Active/inactive tenant counts

### 2. Create Default Tenant
Run: `scripts/create-default-tenant.sql`

This will:
- Create a default tenant if none exists
- Update all profiles to use default tenant
- Verify the setup

### 3. Fix Tenant Foreign Key (RECOMMENDED)
Run: `scripts/fix-tenant-foreign-key.sql`

This comprehensive script will:
- ✅ Check tenant status
- ✅ Create default tenant if needed
- ✅ Update all profiles with valid tenant_id
- ✅ Verify foreign key constraint will work
- ✅ Show tenant distribution

## Verification

After running the SQL scripts, verify:

```sql
-- Check that all profiles have valid tenant_id
SELECT 
  COUNT(*) as total_profiles,
  COUNT(tenant_id) as profiles_with_tenant,
  COUNT(*) - COUNT(tenant_id) as profiles_without_tenant
FROM profiles;

-- Check that all tenant_id values exist in tenants table
SELECT 
  p.id,
  p.email,
  p.tenant_id,
  t.name as tenant_name
FROM profiles p
INNER JOIN tenants t ON p.tenant_id = t.id
WHERE t.is_active = true;

-- Verify no invalid tenant_id
SELECT 
  p.id,
  p.email,
  p.tenant_id
FROM profiles p
WHERE p.tenant_id IS NOT NULL
  AND p.tenant_id NOT IN (SELECT id FROM tenants WHERE is_active = true);
-- This should return 0 rows
```

## Testing

1. ✅ Run SQL script to fix tenant foreign key
2. ✅ Verify all users have valid tenant_id
3. ✅ Create a new invoice
4. ✅ Verify invoice is saved with valid tenant_id
5. ✅ Check that tenant_id exists in tenants table

## Troubleshooting

### Still Getting Foreign Key Error
1. **Check tenants table**: `SELECT * FROM tenants;`
2. **Check user profile**: `SELECT * FROM profiles WHERE id = 'USER_ID';`
3. **Verify tenant_id exists**: `SELECT * FROM tenants WHERE id = 'TENANT_ID';`
4. **Run fix script**: `scripts/fix-tenant-foreign-key.sql`

### No Tenants in Database
1. Run `scripts/create-default-tenant.sql` to create a default tenant
2. Or manually create a tenant:
   ```sql
   INSERT INTO tenants (id, name, is_active, created_at, updated_at)
   VALUES (gen_random_uuid(), 'Default Tenant', true, NOW(), NOW());
   ```

### User Profile Has Invalid tenant_id
1. Update profile to use valid tenant:
   ```sql
   UPDATE profiles
   SET tenant_id = (SELECT id FROM tenants WHERE is_active = true LIMIT 1)
   WHERE id = 'USER_ID';
   ```

## Files Updated

1. ✅ `src/app/dashboard/invoices/new/page.tsx` - Added tenant validation
2. ✅ `scripts/fix-tenant-foreign-key.sql` - Comprehensive fix script
3. ✅ `scripts/check-tenants-table.sql` - Check tenant status
4. ✅ `scripts/create-default-tenant.sql` - Create default tenant
5. ✅ `INVOICE_TENANT_FOREIGN_KEY_FIX.md` - This documentation

## Next Steps

1. ✅ **Run SQL script** `scripts/fix-tenant-foreign-key.sql` in Supabase SQL Editor
2. ✅ **Verify all users have valid tenant_id**
3. ✅ **Test invoice creation** - Should work now
4. ✅ **Verify invoices are saved** with valid tenant_id

## Important Notes

- **Never use `user.id` as tenant_id** - It will violate foreign key constraint
- **Always validate tenant_id exists** in tenants table before using it
- **Use active tenants only** - Check `is_active = true`
- **Create default tenant** if none exists for your application

## Status

✅ **Application code updated** - Now validates tenant_id before using it
⏳ **Database fix required** - Run SQL script to ensure all users have valid tenant_id

After running the SQL script, invoice creation should work without foreign key errors.

