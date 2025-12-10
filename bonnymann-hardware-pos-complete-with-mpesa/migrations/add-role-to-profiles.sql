-- Migration: Add role column to profiles table
-- Run this in your Supabase SQL Editor

-- Add role column to profiles table
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS role user_role DEFAULT 'cashier';

-- Create index for faster role-based queries
CREATE INDEX IF NOT EXISTS idx_profiles_role ON profiles(role);

-- Update existing profiles to have admin role (you may want to change this)
-- UPDATE profiles SET role = 'admin' WHERE role IS NULL;

-- Add comment to column
COMMENT ON COLUMN profiles.role IS 'User role: admin, manager, or cashier';

