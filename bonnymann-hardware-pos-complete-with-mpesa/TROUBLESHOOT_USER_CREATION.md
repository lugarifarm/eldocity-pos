# Troubleshooting "Database error creating new user"

This error typically occurs when there's a database trigger or constraint preventing user creation. Here's how to fix it:

## Quick Fix: Create User Manually via SQL

Since the Dashboard and API are failing, we'll create the user directly in the database:

### Step 1: Check Current Database State

Run this in Supabase SQL Editor:

```sql
-- Check if user already exists
SELECT id, email, email_confirmed_at, created_at 
FROM auth.users 
WHERE email = 'ariba@eldocity.shop';

-- Check if profile exists
SELECT id, email, role, full_name 
FROM profiles 
WHERE email = 'ariba@eldocity.shop';
```

### Step 2: Fix the Trigger (If It's Failing)

Run this SQL to create/fix the trigger that auto-creates profiles:

```sql
-- Create or replace the function that handles new users
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'cashier'::user_role  -- Default role
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Error creating profile: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing trigger if it exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();
```

### Step 3: Try Creating User Again

After fixing the trigger, try creating the user via:
1. Supabase Dashboard (Authentication → Users → Add User)
2. Or use the signup API endpoint

### Step 4: Alternative - Use Supabase Management API

If the trigger fix doesn't work, use the Supabase Management API directly:

1. Get your **Project Reference ID** and **Access Token** from Supabase Dashboard
2. Use this curl command:

```bash
curl -X POST 'https://api.supabase.com/v1/projects/YOUR_PROJECT_REF/auth/users' \
  -H "Authorization: Bearer YOUR_ACCESS_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ariba@eldocity.shop",
    "password": "admin123",
    "email_confirm": true,
    "user_metadata": {
      "full_name": "Ariba Admin"
    }
  }'
```

### Step 5: Manual Profile Creation (If User Exists But Profile Doesn't)

If the auth user was created but the profile wasn't:

```sql
-- Find the user ID
SELECT id FROM auth.users WHERE email = 'ariba@eldocity.shop';

-- Create profile manually (replace USER_ID with actual ID)
INSERT INTO profiles (id, email, full_name, role, created_at, updated_at)
SELECT 
  u.id,
  'ariba@eldocity.shop',
  'Ariba Admin',
  'admin'::user_role,
  u.created_at,
  NOW()
FROM auth.users u
WHERE u.email = 'ariba@eldocity.shop'
ON CONFLICT (id) 
DO UPDATE SET 
  role = 'admin'::user_role,
  email = 'ariba@eldocity.shop',
  full_name = 'Ariba Admin',
  updated_at = NOW();
```

## Common Causes

1. **Trigger Failure**: A trigger that auto-creates profiles is failing
   - **Fix**: Update the trigger function to handle errors gracefully

2. **Missing Columns**: The profiles table is missing required columns
   - **Fix**: Run the migration: `migrations/add-role-to-profiles.sql`

3. **RLS Policies**: Row Level Security is blocking profile creation
   - **Fix**: Check RLS policies on the profiles table

4. **Constraint Violation**: A unique constraint or foreign key is failing
   - **Fix**: Check for existing records or missing references

## Verification

After fixing, verify the user:

```sql
SELECT 
  u.id,
  u.email,
  u.email_confirmed_at,
  p.role,
  p.full_name
FROM auth.users u
LEFT JOIN profiles p ON p.id = u.id
WHERE u.email = 'ariba@eldocity.shop';
```

You should see:
- User exists in `auth.users`
- Email is confirmed (`email_confirmed_at` is not null)
- Profile exists with `role = 'admin'`

## Still Having Issues?

1. Check Supabase Dashboard → Logs for detailed error messages
2. Check if there are any database functions that might be interfering
3. Try creating a test user with a different email to isolate the issue
4. Contact Supabase support if it's a platform issue

