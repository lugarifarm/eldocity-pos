# Fix Create Default Tenant Script - Slug Column Error

## Error Message
```
ERROR: 23502: null value in column "slug" of relation "tenants" violates not-null constraint
```

## Problem
The `tenants` table requires a `slug` column that is **NOT NULL**, but the original script was not providing it when creating a default tenant.

## Solution

### Updated Script: `scripts/create-default-tenant.sql`

The script has been updated to include:
- ✅ `slug` column (required, NOT NULL)
- ✅ `business_name` column (required based on schema)
- ✅ Proper handling of existing tenants (checks by id and slug)
- ✅ Updates all profiles to use the default tenant

### Required Columns in tenants Table

Based on the error and schema, the `tenants` table requires:
- `id` (UUID, primary key)
- `name` (TEXT, NOT NULL)
- `slug` (TEXT, NOT NULL, UNIQUE) ⚠️ **Required**
- `business_name` (TEXT, NOT NULL) ⚠️ **Required**
- `is_active` (BOOLEAN)
- `created_at` (TIMESTAMP)
- `updated_at` (TIMESTAMP)

### How the Fixed Script Works

1. **Check if tenants table exists**
   ```sql
   DO $$
   BEGIN
     IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'tenants') THEN
       RAISE EXCEPTION 'Tenants table does not exist. Please create it first.';
     END IF;
   END $$;
   ```

2. **Create default tenant with all required fields**
   ```sql
   DO $$
   DECLARE
     existing_tenant_id UUID;
     new_tenant_id UUID := '00000000-0000-0000-0000-000000000001'::uuid;
   BEGIN
     -- Check if default tenant already exists (by id or slug)
     SELECT id INTO existing_tenant_id
     FROM tenants
     WHERE slug = 'default-tenant' OR id = new_tenant_id
     LIMIT 1;
     
     -- If it doesn't exist, create it
     IF existing_tenant_id IS NULL THEN
       INSERT INTO tenants (
         id, 
         name, 
         slug,              -- ✅ Required: slug must be unique and not null
         business_name,     -- ✅ Required: business_name
         is_active, 
         created_at, 
         updated_at
       )
       VALUES (
         new_tenant_id,
         'Default Tenant',
         'default-tenant',  -- ✅ Slug value
         'Default Tenant',  -- ✅ Business name value
         true,
         NOW(),
         NOW()
       );
     END IF;
   END $$;
   ```

3. **Update all profiles to use default tenant**
   ```sql
   UPDATE profiles
   SET tenant_id = (
     SELECT id FROM tenants 
     WHERE slug = 'default-tenant' OR id = '00000000-0000-0000-0000-000000000001'::uuid 
     LIMIT 1
   )
   WHERE tenant_id IS NULL 
      OR tenant_id NOT IN (SELECT id FROM tenants WHERE is_active = true);
   ```

## Usage

### Run the Fixed Script

1. Open Supabase SQL Editor
2. Run: `scripts/create-default-tenant.sql`
3. Verify the tenant was created:
   ```sql
   SELECT id, name, slug, business_name, is_active
   FROM tenants
   WHERE slug = 'default-tenant';
   ```
4. Verify profiles were updated:
   ```sql
   SELECT COUNT(*) as total_profiles,
          COUNT(tenant_id) as profiles_with_tenant
   FROM profiles;
   ```

## Alternative: Use the Comprehensive Fix Script

For a more comprehensive fix that handles all edge cases, use:
- `scripts/fix-tenant-foreign-key.sql` - This script also includes slug handling

## Verification

After running the script, verify:

```sql
-- Check tenant was created
SELECT id, name, slug, business_name, is_active
FROM tenants
WHERE slug = 'default-tenant';

-- Check profiles have tenant_id
SELECT 
  COUNT(*) as total_profiles,
  COUNT(tenant_id) as profiles_with_tenant,
  COUNT(*) - COUNT(tenant_id) as profiles_without_tenant
FROM profiles;

-- Verify all tenant_id values are valid
SELECT 
  COUNT(*) as profiles_with_invalid_tenant
FROM profiles p
WHERE p.tenant_id IS NOT NULL
  AND p.tenant_id NOT IN (SELECT id FROM tenants WHERE is_active = true);
-- This should return 0
```

## Troubleshooting

### Error: "slug already exists"
If you get a unique constraint violation on slug:
1. Check existing tenants: `SELECT * FROM tenants WHERE slug LIKE 'default%';`
2. Either delete the existing tenant or use a different slug
3. Or modify the script to use an existing tenant

### Error: "business_name is null"
If you still get an error about business_name:
1. Check the schema: `SELECT column_name, is_nullable FROM information_schema.columns WHERE table_name = 'tenants';`
2. Ensure all required columns are included in the INSERT

### Error: "Tenants table does not exist"
If you get this error:
1. Create the tenants table first
2. Or check if the table name is different (case-sensitive)

## Files Updated

1. ✅ `scripts/create-default-tenant.sql` - Fixed to include slug and business_name
2. ✅ `scripts/fix-tenant-foreign-key.sql` - Fixed to include slug and business_name
3. ✅ `scripts/check-tenants-schema.sql` - New script to check tenant schema
4. ✅ `TENANT_SCRIPT_FIX.md` - This documentation

## Status

✅ **Script fixed** - Now includes all required columns (slug, business_name)
✅ **Ready to use** - Run the script in Supabase SQL Editor

The script should now work without errors!

