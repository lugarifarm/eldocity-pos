# Tenant Isolation Verification Guide

This guide helps you verify that your multi-tenant application properly isolates data by tenant in Supabase.

## ⚠️ Critical Security Note

**Without Row Level Security (RLS) policies, tenant isolation is only enforced at the application level, which is NOT secure.** Anyone with database access can see all tenants' data.

## Quick Verification Steps

### Step 1: Check Current State

Run this in Supabase SQL Editor:
```sql
-- File: scripts/verify-tenant-isolation.sql
```

This will show you:
- ✅ Which tables have RLS enabled
- ✅ Which tables have RLS policies
- ✅ Which tables have `tenant_id` column
- ✅ If there's data from multiple tenants
- ✅ Security assessment summary

### Step 2: Enable RLS (If Not Already Enabled)

If RLS is not enabled, run:
```sql
-- File: scripts/create-rls-policies.sql
```

This will:
- Enable RLS on all tenant-scoped tables
- Create policies that restrict data access by `tenant_id`
- Ensure users can only see/modify their own tenant's data

### Step 3: Test Tenant Isolation

Run this to test:
```sql
-- File: scripts/test-tenant-isolation.sql
```

## What to Look For

### ✅ Good Signs (Secure)
- RLS is enabled on all tables
- RLS policies exist for SELECT, INSERT, UPDATE, DELETE
- All records have `tenant_id` set
- No data leakage between tenants

### ❌ Warning Signs (Insecure)
- RLS is disabled on any table
- Missing RLS policies
- Records with `NULL` tenant_id
- Multiple tenants' data visible in queries

## Manual Testing

### Test 1: Login as Tenant 1 User
1. Log in to your app as a user from Tenant 1
2. Navigate to different pages (Products, Customers, Sales, etc.)
3. Check browser DevTools → Network tab
4. Verify API responses only contain Tenant 1's data

### Test 2: Login as Tenant 2 User
1. Log in as a user from Tenant 2
2. Try to access the same data
3. Verify you cannot see Tenant 1's data
4. Verify you can only see Tenant 2's data

### Test 3: Direct Database Query (As Admin)
1. In Supabase SQL Editor, run:
```sql
-- This should show data from all tenants (you're admin)
SELECT tenant_id, COUNT(*) 
FROM products 
GROUP BY tenant_id;
```

2. Then, using the Supabase client as a regular user, the same query should only return their tenant's data if RLS is working.

## Application-Level Verification

### Check Code Implementation

Verify that your code uses `tenant_id` in queries:

```typescript
// ✅ Good: Filters by tenant_id
const { data } = await supabase
  .from('products')
  .select('*')
  .eq('tenant_id', tenantId);

// ❌ Bad: No tenant filter (relies only on RLS)
const { data } = await supabase
  .from('products')
  .select('*');
```

### Check API Routes

Verify API routes use `getServerUserTenantId()`:

```typescript
// ✅ Good: Gets tenant from user
const tenantId = await getServerUserTenantId();
const { data } = await supabase
  .from('products')
  .select('*')
  .eq('tenant_id', tenantId);
```

## Common Issues

### Issue 1: RLS Not Enabled
**Symptom**: Can see all tenants' data
**Fix**: Run `create-rls-policies.sql`

### Issue 2: Missing tenant_id Column
**Symptom**: Some tables don't have `tenant_id`
**Fix**: Add `tenant_id` column to those tables

### Issue 3: NULL tenant_id Values
**Symptom**: Some records have `NULL` tenant_id
**Fix**: Update records to set tenant_id, or modify RLS policies to handle NULL

### Issue 4: Application Not Using tenant_id
**Symptom**: Code doesn't filter by tenant_id
**Fix**: Update code to always filter by tenant_id

## Security Best Practices

1. **Always enable RLS** on tenant-scoped tables
2. **Always filter by tenant_id** in application code (defense in depth)
3. **Never trust client-side filtering** - always verify server-side
4. **Test regularly** - Run verification scripts after schema changes
5. **Monitor for violations** - Check Supabase logs for RLS policy violations

## Files Reference

- `scripts/verify-tenant-isolation.sql` - Check current state
- `scripts/create-rls-policies.sql` - Enable RLS and create policies
- `scripts/test-tenant-isolation.sql` - Test tenant isolation
- `src/lib/utils/tenant.ts` - Tenant utility functions

## Next Steps

1. ✅ Run verification script
2. ✅ Enable RLS if needed
3. ✅ Test with multiple tenant users
4. ✅ Fix any issues found
5. ✅ Document your tenant isolation strategy

