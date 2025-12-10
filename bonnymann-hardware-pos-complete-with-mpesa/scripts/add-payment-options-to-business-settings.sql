-- Add payment options columns to business_settings table
-- Run this in Supabase SQL Editor

-- Step 1: Add bank transfer payment options
ALTER TABLE business_settings
ADD COLUMN IF NOT EXISTS bank_account_name TEXT,
ADD COLUMN IF NOT EXISTS bank_name TEXT,
ADD COLUMN IF NOT EXISTS bank_account_number TEXT,
ADD COLUMN IF NOT EXISTS bank_swift_code TEXT,
ADD COLUMN IF NOT EXISTS bank_branch TEXT;

-- Step 2: Add M-Pesa payment options
ALTER TABLE business_settings
ADD COLUMN IF NOT EXISTS mpesa_paybill_number TEXT,
ADD COLUMN IF NOT EXISTS mpesa_business_number TEXT;

-- Step 3: Add other payment options
ALTER TABLE business_settings
ADD COLUMN IF NOT EXISTS payment_options_enabled BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS show_bank_transfer BOOLEAN DEFAULT true,
ADD COLUMN IF NOT EXISTS show_mpesa BOOLEAN DEFAULT true;

-- Step 4: Update existing records with default values (optional)
-- You can set these to your actual values or leave them null
UPDATE business_settings
SET 
  bank_account_name = COALESCE(bank_account_name, 'Eldocity Paints & Hardware'),
  bank_name = COALESCE(bank_name, 'KCB Bank Kenya'),
  bank_account_number = COALESCE(bank_account_number, '1234567890'),
  mpesa_paybill_number = COALESCE(mpesa_paybill_number, '522533'),
  payment_options_enabled = COALESCE(payment_options_enabled, true),
  show_bank_transfer = COALESCE(show_bank_transfer, true),
  show_mpesa = COALESCE(show_mpesa, true)
WHERE bank_account_name IS NULL;

-- Step 5: Verify the columns were added
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'business_settings'
  AND column_name IN (
    'bank_account_name',
    'bank_name',
    'bank_account_number',
    'bank_swift_code',
    'bank_branch',
    'mpesa_paybill_number',
    'mpesa_business_number',
    'payment_options_enabled',
    'show_bank_transfer',
    'show_mpesa'
  )
ORDER BY column_name;

-- Step 6: Check current business settings
SELECT 
  id,
  business_name,
  bank_account_name,
  bank_name,
  bank_account_number,
  mpesa_paybill_number,
  payment_options_enabled,
  show_bank_transfer,
  show_mpesa
FROM business_settings
LIMIT 5;

