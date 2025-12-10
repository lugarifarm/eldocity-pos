# Quick Admin User Setup

## Create Admin User: ariba@eldocity.shop

### Method 1: Supabase Dashboard (Easiest - Recommended)

1. **Go to Supabase Dashboard**
   - Navigate to: https://app.supabase.com
   - Select your project

2. **Create Auth User**
   - Go to **Authentication** → **Users**
   - Click **Add User** → **Create new user**
   - Fill in:
     - **Email**: `ariba@eldocity.shop`
     - **Password**: `admin123`
     - ✅ **Auto Confirm User** (check this)
   - Click **Create User**
   - **Copy the User ID** that appears (you'll need it)

3. **Set Admin Role**
   - Go to **Table Editor** → **profiles** table
   - Find the user you just created (by email `ariba@eldocity.shop`)
   - If the user doesn't exist in profiles:
     - Click **Insert row**
     - Fill in:
       - **id**: (paste the User ID from step 2)
       - **email**: `ariba@eldocity.shop`
       - **full_name**: `Ariba Admin`
       - **role**: `admin`
     - Click **Save**
   - If the user exists:
     - Click on the row
     - Change **role** to `admin`
     - Click **Save**

4. **Verify**
   - Go to your app: `/auth/login`
   - Login with:
     - Username: `ariba@eldocity.shop`
     - Password: `admin123`
   - You should see the **Users** menu item in the sidebar (admin only)

### Method 2: Using SQL Editor

1. **Create Auth User** (same as Method 1, step 2)

2. **Run SQL**
   - Go to **SQL Editor** in Supabase Dashboard
   - Run this SQL (it will automatically find the user ID):

```sql
-- Create/Update profile with admin role
INSERT INTO profiles (id, email, full_name, role, created_at, updated_at)
SELECT 
  u.id,
  'ariba@eldocity.shop',
  'Ariba Admin',
  'admin',
  NOW(),
  NOW()
FROM auth.users u
WHERE u.email = 'ariba@eldocity.shop'
ON CONFLICT (id) 
DO UPDATE SET 
  role = 'admin',
  email = 'ariba@eldocity.shop',
  full_name = 'Ariba Admin',
  updated_at = NOW();
```

3. **Verify** (same as Method 1, step 4)

### Method 3: Using the Script (If you have SUPABASE_SERVICE_ROLE_KEY)

If the script is failing, it's likely because:
- The service role key doesn't have proper permissions
- There's a database configuration issue

**Troubleshooting:**
1. Check that `SUPABASE_SERVICE_ROLE_KEY` is set in `.env.local`
2. Get the key from: Supabase Dashboard → Settings → API → **service_role** key (not anon key)
3. Make sure the key starts with `eyJ...` (it's a JWT token)

**Run the script:**
```bash
node scripts/create-admin-user.js
```

## Verification Checklist

After setup, verify:

- [ ] User can log in at `/auth/login`
- [ ] Username: `ariba@eldocity.shop
- [ ] Password: `admin123`
- [ ] User sees "Users" menu item in sidebar (admin only)
- [ ] User can access `/dashboard/users` page
- [ ] User role shows as "Admin" in the users list

## Troubleshooting

### "Invalid login credentials"
- Check that the user exists in `auth.users` table
- Verify email is `ariba@eldocity.shop` (exact match)
- Try resetting password via Supabase Dashboard

### "Access denied" or no "Users" menu
- Check that `role = 'admin'` in `profiles` table
- Verify the profile exists for the user
- Check that the `role` column exists (run migration if needed)

### User exists but role is null
- Run: `UPDATE profiles SET role = 'admin' WHERE email = 'ariba@eldocity.shop';`

### Can't find user in profiles table
- The profile might not have been created
- Create it manually or run the SQL from Method 2

## Need Help?

If you're still having issues:
1. Check Supabase Dashboard → Authentication → Users (user should exist)
2. Check Supabase Dashboard → Table Editor → profiles (profile should exist with role='admin')
3. Verify the migration was run: `migrations/add-role-to-profiles.sql`

