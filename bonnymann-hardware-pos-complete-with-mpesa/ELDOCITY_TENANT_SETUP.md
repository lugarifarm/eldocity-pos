# Eldocity Paints & Hardware - Single Tenant Setup

This document describes the implementation to ensure all users are assigned to the Eldocity Paints & Hardware tenant.

## Overview

All users in this application are now assigned to a single tenant:
- **Tenant ID**: `230850db-d528-4ed2-bc29-b786762dce8`
- **Tenant Name**: Eldocity Paints & Hardware

## Implementation Steps

### 1. Update Existing Users (Run First)

Run this SQL script in Supabase SQL Editor to update all existing users:

```sql
-- File: scripts/assign-all-users-to-eldocity-tenant.sql
```

This script will:
- Verify the Eldocity tenant exists
- Show current user-tenant distribution
- Update all profiles to use the Eldocity tenant_id
- Verify the update was successful

### 2. Update Database Trigger

Run this SQL script to ensure new users are automatically assigned to the Eldocity tenant:

```sql
-- File: scripts/update-trigger-for-eldocity-tenant.sql
```

This updates the `handle_new_user()` function to automatically assign the Eldocity tenant_id when profiles are created via the auth trigger.

### 3. Code Changes

#### Constants File
- **File**: `src/lib/constants/tenant.ts`
- Contains `DEFAULT_TENANT_ID` constant set to the Eldocity tenant ID

#### API Route
- **File**: `src/app/api/users/route.ts`
- Updated to use `DEFAULT_TENANT_ID` instead of the admin's tenant_id
- All users created via the admin API are now assigned to Eldocity tenant

## How It Works

### User Creation via Admin API
1. Admin creates a new user through `/api/users` (POST)
2. The API uses `DEFAULT_TENANT_ID` from `src/lib/constants/tenant.ts`
3. Profile is created with `tenant_id = '230850db-d528-4ed2-bc29-b786762dce8'`

### User Registration via Signup
1. User signs up through `/auth/register`
2. Supabase auth creates the user in `auth.users`
3. Database trigger `on_auth_user_created` fires
4. `handle_new_user()` function creates profile with `tenant_id = '230850db-d528-4ed2-bc29-b786762dce8'`

### Manual User Creation
If users are created manually in Supabase Dashboard or via scripts:
- They will be assigned to Eldocity tenant via the trigger (if trigger is active)
- Or you can manually set `tenant_id = '230850db-d528-4ed2-bc29-b786762dce8'`

## Verification

After running the scripts, verify all users are assigned correctly:

```sql
-- Check all users and their tenant assignments
SELECT 
  p.id as user_id,
  p.email,
  p.full_name,
  p.tenant_id,
  t.name as tenant_name
FROM profiles p
LEFT JOIN tenants t ON p.tenant_id = t.id
ORDER BY p.created_at DESC;

-- Verify all users are in Eldocity tenant
SELECT 
  COUNT(*) as total_users,
  COUNT(*) FILTER (WHERE tenant_id = '230850db-d528-4ed2-bc29-b786762dce8'::uuid) as eldocity_users,
  COUNT(*) FILTER (WHERE tenant_id IS DISTINCT FROM '230850db-d528-4ed2-bc29-b786762dce8'::uuid) as other_tenants
FROM profiles;
```

Expected result: All users should have `tenant_id = '230850db-d528-4ed2-bc29-b786762dce8'`

## Files Modified

1. **New Files**:
   - `src/lib/constants/tenant.ts` - Tenant ID constant
   - `scripts/assign-all-users-to-eldocity-tenant.sql` - Update existing users
   - `scripts/update-trigger-for-eldocity-tenant.sql` - Update trigger function

2. **Modified Files**:
   - `src/app/api/users/route.ts` - Updated to use DEFAULT_TENANT_ID

## Notes

- The multi-tenant structure is preserved in the database
- RLS policies continue to work (users can only see data from their tenant)
- Since all users are in the same tenant, they can all see each other's data (as intended)
- To revert to multi-tenant, simply change the code back to use admin's tenant_id instead of DEFAULT_TENANT_ID

