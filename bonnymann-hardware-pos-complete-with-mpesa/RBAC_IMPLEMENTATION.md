# Role-Based Access Control (RBAC) Implementation

## Overview
This document describes the role-based access control system implemented for Eldocity Paints & Hardware POS system.

## Features Implemented

### 1. User Roles
Three roles are available:
- **Admin**: Full system access, can manage users
- **Manager**: Access to reports, SMS, expenses, and settings (no user management)
- **Cashier**: Basic access to sales, inventory, customers, invoices, and receipts

### 2. Username Format
All users must log in with a username in the format: `username@eldocity.shop`

### 3. User Management (Admin Only)
- **Create Users**: Admins can create new users with assigned roles
- **Delete Users**: Admins can delete users (cannot delete themselves)
- **List Users**: View all system users with their roles and status

### 4. Role-Based Navigation
The sidebar automatically filters menu items based on user role:
- **All Roles**: Dashboard, Sales, Inventory, Customers, Invoices, Receipts
- **Manager & Admin**: Reports, SMS, Expenses, Settings
- **Admin Only**: Users management

## Database Schema

### Migration Required
Run the SQL migration file to add the `role` column to the `profiles` table:

```sql
-- File: migrations/add-role-to-profiles.sql
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS role user_role DEFAULT 'cashier';

CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);
```

## Files Created/Modified

### New Files
1. **`src/lib/auth/roles.ts`** - Role utilities and validation
2. **`src/lib/auth/guards.ts`** - Server-side role guards
3. **`src/app/api/users/route.ts`** - User management API (GET, POST)
4. **`src/app/api/users/[id]/route.ts`** - Delete user API
5. **`src/app/dashboard/users/page.tsx`** - User management UI (Admin only)
6. **`src/app/dashboard/unauthorized/page.tsx`** - Unauthorized access page
7. **`src/components/ui/alert-dialog.tsx`** - Alert dialog component
8. **`migrations/add-role-to-profiles.sql`** - Database migration

### Modified Files
1. **`src/app/auth/login/page.tsx`** - Added username format validation
2. **`src/components/layout/sidebar.tsx`** - Added role-based navigation filtering
3. **`src/types/database.ts`** - Added `role` field to profiles table

## Usage

### For Admins

#### Creating a User
1. Navigate to **Users** in the sidebar (Admin only)
2. Click **Create User**
3. Fill in:
   - Username: `username@eldocity.shop`
   - Password: Minimum 6 characters
   - Full Name: (Optional)
   - Role: Admin, Manager, or Cashier
4. Click **Create User**

#### Deleting a User
1. Navigate to **Users** in the sidebar
2. Click the trash icon next to the user
3. Confirm deletion

### For All Users

#### Logging In
1. Go to `/auth/login`
2. Enter username in format: `username@eldocity.shop`
3. Enter password
4. Click **Sign In**

## Security Features

1. **Username Validation**: Enforces `username@eldocity.shop` format
2. **Password Requirements**: Minimum 6 characters
3. **Role-Based Guards**: Server-side and client-side role checks
4. **Admin Protection**: Admins cannot delete themselves
5. **Auto-Email Confirmation**: New users are automatically confirmed

## API Endpoints

### GET `/api/users`
- **Access**: Admin only
- **Returns**: List of all users with roles and status

### POST `/api/users`
- **Access**: Admin only
- **Body**: 
  ```json
  {
    "username": "username@eldocity.shop",
    "password": "password123",
    "full_name": "John Doe",
    "role": "cashier"
  }
  ```

### DELETE `/api/users/[id]`
- **Access**: Admin only
- **Deletes**: User account and profile

## Role Permissions Matrix

| Feature | Admin | Manager | Cashier |
|---------|-------|---------|---------|
| Dashboard | ✅ | ✅ | ✅ |
| Sales | ✅ | ✅ | ✅ |
| Inventory | ✅ | ✅ | ✅ |
| Customers | ✅ | ✅ | ✅ |
| Invoices | ✅ | ✅ | ✅ |
| Receipts | ✅ | ✅ | ✅ |
| Reports | ✅ | ✅ | ❌ |
| SMS | ✅ | ✅ | ❌ |
| Expenses | ✅ | ✅ | ❌ |
| Settings | ✅ | ✅ | ❌ |
| Users | ✅ | ❌ | ❌ |

## Next Steps

1. **Run Database Migration**: Execute `migrations/add-role-to-profiles.sql` in Supabase SQL Editor
2. **Create First Admin**: Use Supabase Dashboard to manually set an existing user's role to 'admin', or create a new admin user through the Users page (if you have admin access)
3. **Test Access**: Log in with different roles to verify navigation filtering

## Notes

- The system uses Supabase Auth for authentication
- Roles are stored in the `profiles` table
- The `user_role` enum must exist in your database (it should already exist based on the types)
- All password requirements are enforced client-side and server-side

