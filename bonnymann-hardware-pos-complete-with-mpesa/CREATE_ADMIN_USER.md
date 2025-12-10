# Create Admin User Guide

This guide explains how to create the admin user `ariba@eldocity.shop` with password `admin123`.

## Method 1: Using the Script (Recommended)

### Prerequisites
1. Make sure you have your Supabase credentials:
   - `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
   - `SUPABASE_SERVICE_ROLE_KEY` - Your Supabase service role key (found in Supabase Dashboard → Settings → API)

2. These should be in your `.env.local` file:
   ```env
   NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
   SUPABASE_SERVICE_ROLE_KEY=your-service-role-key-here
   ```

### Steps

1. **Install dependencies** (if not already installed):
   ```bash
   npm install
   ```

2. **Run the script**:
   ```bash
   node scripts/create-admin-user.js
   ```

3. **The script will**:
   - Create the user `ariba@eldocity.shop` with password `admin123`
   - Set the role to `admin`
   - Auto-confirm the email
   - If the user already exists, it will update the role and password

## Method 2: Using Supabase Dashboard

1. Go to your Supabase Dashboard
2. Navigate to **Authentication** → **Users**
3. Click **Add User** → **Create new user**
4. Enter:
   - **Email**: `ariba@eldocity.shop`
   - **Password**: `admin123`
   - **Auto Confirm User**: ✅ (checked)
5. Click **Create User**
6. Go to **Table Editor** → `profiles` table
7. Find the user you just created (by email)
8. Update the `role` column to `admin`
9. Save

## Method 3: Using SQL (Direct Database)

1. Go to Supabase Dashboard → **SQL Editor**
2. Run this SQL:

```sql
-- First, create the auth user (if not exists)
-- Note: You'll need to use Supabase Auth API or Dashboard for this
-- Then run:

-- Update or insert profile with admin role
INSERT INTO profiles (id, email, full_name, role)
VALUES (
  (SELECT id FROM auth.users WHERE email = 'ariba@eldocity.shop'),
  'ariba@eldocity.shop',
  'Ariba Admin',
  'admin'
)
ON CONFLICT (id) 
DO UPDATE SET 
  role = 'admin',
  email = 'ariba@eldocity.shop',
  full_name = 'Ariba Admin';
```

**Note**: For creating the auth user via SQL, you'll need to use the Supabase Auth API or Dashboard, as password hashing is handled by Supabase Auth.

## Method 4: Using the User Management UI

If you already have admin access:

1. Log in as an existing admin
2. Go to `/dashboard/users`
3. Click **Create User**
4. Enter:
   - Username: `ariba@eldocity.shop`
   - Password: `admin123`
   - Full Name: `Ariba Admin` (optional)
   - Role: `Admin`
5. Click **Create User**

## Verification

After creating the user, verify it works:

1. Go to `/auth/login`
2. Enter:
   - Username: `ariba@eldocity.shop`
   - Password: `admin123`
3. You should be logged in and see the admin dashboard with the **Users** menu item

## Troubleshooting

### Script fails with "SUPABASE_SERVICE_ROLE_KEY is not set"
- Make sure you have a `.env.local` file in the project root
- Add `SUPABASE_SERVICE_ROLE_KEY=your-key-here` to the file
- Get the key from: Supabase Dashboard → Settings → API → service_role key

### User exists but can't log in
- Check that the email is confirmed in Supabase Dashboard
- Try resetting the password through the Users management page
- Verify the role is set to `admin` in the profiles table

### Role not showing as admin
- Check the `profiles` table in Supabase
- Ensure the `role` column exists (run the migration if needed)
- Update the role manually: `UPDATE profiles SET role = 'admin' WHERE email = 'ariba@eldocity.shop';`

