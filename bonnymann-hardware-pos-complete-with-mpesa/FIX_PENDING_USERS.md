# Fix Pending Users Issue

## Problem
All users created through the app show as "Pending" status even though `email_confirm: true` is set during creation.

## Root Cause
The Supabase Admin API requires the **service role key** to properly set `email_confirm: true`. Using the regular anon key or server client doesn't have sufficient permissions.

## Solution

### Option 1: Confirm All Users via Script (Quick Fix)

Run this script to confirm all pending users:

```bash
node scripts/confirm-all-users.js
```

This will:
- Find all users with unconfirmed emails
- Confirm their emails using the service role key
- Update them to "Active" status

### Option 2: Confirm Users via UI (Ongoing Solution)

1. Go to `/dashboard/users`
2. For each user showing "Pending", click the **"Confirm"** button
3. The user will be confirmed immediately

### Option 3: Confirm via Supabase Dashboard

1. Go to Supabase Dashboard → Authentication → Users
2. Click on each pending user
3. Click **"Confirm User"** button

## Code Changes Made

### 1. Created Admin Supabase Client
- **File**: `src/lib/supabase/admin.ts`
- Uses `SUPABASE_SERVICE_ROLE_KEY` for admin operations
- Bypasses RLS for admin operations

### 2. Updated User Creation API
- **File**: `src/app/api/users/route.ts`
- Now uses `createAdminSupabaseClient()` instead of regular client
- Properly confirms emails during user creation
- Double-checks and confirms email if not set initially

### 3. Added Confirm Email API
- **File**: `src/app/api/users/[id]/confirm/route.ts`
- Allows admins to confirm user emails via API
- Used by the "Confirm" button in UI

### 4. Updated Users Management Page
- **File**: `src/app/dashboard/users/page.tsx`
- Added "Confirm" button for pending users
- Allows one-click email confirmation

## Environment Variable Required

Make sure you have `SUPABASE_SERVICE_ROLE_KEY` in your `.env.local`:

```env
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
```

Get it from: Supabase Dashboard → Settings → API → **service_role** key

## Verification

After fixing, verify users are confirmed:

1. Go to `/dashboard/users`
2. Check that users show "Active" instead of "Pending"
3. Users should be able to log in without email confirmation

## Prevention

New users created through the admin interface will now be automatically confirmed because:
1. We use the admin client with service role key
2. We set `email_confirm: true` during creation
3. We double-check and confirm if needed

## Troubleshooting

### Users still show as pending after fix
- Check that `SUPABASE_SERVICE_ROLE_KEY` is set correctly
- Verify the service role key has admin permissions
- Check Supabase Dashboard → Authentication → Users for confirmation status

### Script fails with "Missing credentials"
- Add `SUPABASE_SERVICE_ROLE_KEY` to `.env.local`
- Restart your development server
- Re-run the script

### Confirm button doesn't work
- Check browser console for errors
- Verify you're logged in as admin
- Check API route logs for errors

