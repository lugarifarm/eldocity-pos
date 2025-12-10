-- Fix Pending Users - Confirm All User Emails
-- Run this in Supabase SQL Editor to confirm all user emails

-- ============================================================================
-- STEP 1: Check current status of users
-- ============================================================================

-- Check which users have unconfirmed emails
SELECT 
  id,
  email,
  email_confirmed_at,
  created_at,
  CASE 
    WHEN email_confirmed_at IS NULL THEN '❌ Pending'
    ELSE '✅ Confirmed'
  END as status
FROM auth.users
ORDER BY created_at DESC;

-- ============================================================================
-- STEP 2: Manual Confirmation (if needed)
-- ============================================================================

-- Note: You cannot directly update auth.users.email_confirmed_at via SQL
-- You need to use the Supabase Admin API or Dashboard

-- Option 1: Use Supabase Dashboard
-- 1. Go to Authentication → Users
-- 2. Click on each user
-- 3. Click "Confirm User" button

-- Option 2: Use Supabase Admin API (via script or API call)
-- See: scripts/confirm-all-users.js

-- ============================================================================
-- STEP 3: Check if users can log in despite "pending" status
-- ============================================================================

-- This query shows users and their confirmation status
SELECT 
  u.id,
  u.email,
  u.email_confirmed_at,
  u.created_at,
  p.role,
  CASE 
    WHEN u.email_confirmed_at IS NOT NULL THEN 'Confirmed'
    WHEN u.email_confirmed_at IS NULL THEN 'Pending'
  END as email_status
FROM auth.users u
LEFT JOIN profiles p ON p.id = u.id
ORDER BY u.created_at DESC;

