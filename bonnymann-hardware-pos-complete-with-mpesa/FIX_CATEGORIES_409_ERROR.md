# Fix Categories 409 Error - Database Constraint Issue

## Problem

When trying to create a new category, you get a **409 Conflict** error with:
```
duplicate key value violates unique constraint "categories_name_key"
```

## Root Cause

The database has a **unique constraint on `name` only** (`categories_name_key`), which means:
- ❌ Category names must be unique **across ALL tenants**
- ❌ Two different tenants **cannot** have categories with the same name
- ❌ This breaks multi-tenant functionality

**Example of the problem:**
- Tenant A creates category "Hardware" ✅
- Tenant B tries to create category "Hardware" ❌ **FAILS** (even though they're different tenants!)

## Solution

We need to change the unique constraint from:
- ❌ `UNIQUE (name)` - prevents same name across all tenants
- ✅ `UNIQUE (name, tenant_id)` - allows same name across tenants, prevents duplicates within a tenant

## How to Fix

### Step 1: Run the SQL Script

1. Open your **Supabase Dashboard**
2. Go to **SQL Editor**
3. Open the file: `scripts/fix-categories-unique-constraint.sql`
4. Copy and paste the entire script
5. Click **Run**

The script will:
- ✅ Check existing constraints
- ✅ Drop the old `categories_name_key` constraint
- ✅ Create new `categories_name_tenant_id_key` constraint
- ✅ Do the same for suppliers table
- ✅ Verify the changes

### Step 2: Verify the Fix

After running the script, try creating a category again. It should work now!

## What the Script Does

```sql
-- 1. Drops the old constraint (name only)
ALTER TABLE categories DROP CONSTRAINT categories_name_key;

-- 2. Creates new composite constraint (name + tenant_id)
ALTER TABLE categories 
ADD CONSTRAINT categories_name_tenant_id_key 
UNIQUE (name, tenant_id);
```

## After the Fix

✅ **Tenant A** can have category "Hardware"  
✅ **Tenant B** can also have category "Hardware"  
✅ **Tenant A** cannot have two categories both named "Hardware"  
✅ **Tenant B** cannot have two categories both named "Hardware"  

## Error Handling

The application code has been updated to:
- ✅ Detect this specific constraint error
- ✅ Show a helpful error message
- ✅ Log instructions to the console
- ✅ Guide users to run the fix script

## Files Modified

1. **`scripts/fix-categories-unique-constraint.sql`** - SQL script to fix the constraint
2. **`src/components/inventory/QuickAddCategory.tsx`** - Improved error handling
3. **`src/components/inventory/QuickAddSupplier.tsx`** - Improved error handling

## Testing

After running the script:
1. Try creating a category with a name that might exist in another tenant
2. It should work now! ✅
3. Try creating a duplicate category name in the same tenant
4. It should show a proper error message ✅

## Notes

- The script is **safe to run multiple times** - it checks if constraints exist before creating/dropping
- The script handles both **categories** and **suppliers** tables
- No data will be lost - we're only changing constraints, not data

