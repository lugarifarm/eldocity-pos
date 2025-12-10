-- Create business_settings table if it doesn't exist
-- Run this in Supabase SQL Editor

-- Step 1: Create business_settings table (if it doesn't exist)
CREATE TABLE IF NOT EXISTS business_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name VARCHAR(255) NOT NULL,
  business_address TEXT,
  business_phone VARCHAR(50),
  business_email VARCHAR(255),
  business_website VARCHAR(255),
  logo_url TEXT,
  primary_color VARCHAR(7) DEFAULT '#059669',
  secondary_color VARCHAR(7) DEFAULT '#047857',
  invoice_prefix VARCHAR(10) DEFAULT 'ELD',
  invoice_terms TEXT,
  tax_rate DECIMAL(5,2) DEFAULT 16.00,
  default_due_days INTEGER DEFAULT 30,
  currency VARCHAR(3) DEFAULT 'KES',
  date_format VARCHAR(20) DEFAULT 'DD/MM/YYYY',
  tenant_id UUID, -- Optional: for multi-tenant setups
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Step 2: Add missing columns if they don't exist (for existing tables)
DO $$
BEGIN
  -- Add secondary_color if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'business_settings' 
    AND column_name = 'secondary_color'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN secondary_color VARCHAR(7) DEFAULT '#047857';
  END IF;

  -- Add invoice_prefix if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'business_settings' 
    AND column_name = 'invoice_prefix'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN invoice_prefix VARCHAR(10) DEFAULT 'ELD';
  END IF;

  -- Add invoice_terms if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'business_settings' 
    AND column_name = 'invoice_terms'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN invoice_terms TEXT;
  END IF;

  -- Add tax_rate if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'business_settings' 
    AND column_name = 'tax_rate'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN tax_rate DECIMAL(5,2) DEFAULT 16.00;
  END IF;

  -- Add default_due_days if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'business_settings' 
    AND column_name = 'default_due_days'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN default_due_days INTEGER DEFAULT 30;
  END IF;

  -- Add currency if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'business_settings' 
    AND column_name = 'currency'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN currency VARCHAR(3) DEFAULT 'KES';
  END IF;

  -- Add date_format if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'business_settings' 
    AND column_name = 'date_format'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN date_format VARCHAR(20) DEFAULT 'DD/MM/YYYY';
  END IF;

  -- Add tenant_id if it doesn't exist
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
    AND table_name = 'business_settings' 
    AND column_name = 'tenant_id'
  ) THEN
    ALTER TABLE business_settings ADD COLUMN tenant_id UUID;
  END IF;
END $$;

-- Step 3: Create index on tenant_id (if it doesn't exist)
CREATE INDEX IF NOT EXISTS idx_business_settings_tenant_id ON business_settings(tenant_id);

-- Step 4: Create function for updating updated_at timestamp
CREATE OR REPLACE FUNCTION update_business_settings_updated_at()
RETURNS TRIGGER 
LANGUAGE plpgsql
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Step 5: Create trigger (drop if exists first, then create)
DROP TRIGGER IF EXISTS update_business_settings_updated_at ON business_settings;

CREATE TRIGGER update_business_settings_updated_at
  BEFORE UPDATE ON business_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_business_settings_updated_at();

-- Step 6: Update existing rows with default values for new columns
UPDATE business_settings
SET 
  secondary_color = COALESCE(secondary_color, '#047857'),
  invoice_prefix = COALESCE(invoice_prefix, 'ELD'),
  invoice_terms = COALESCE(invoice_terms, 'Payment is due within 30 days of invoice date. Late payments may incur additional charges. Thank you for choosing Eldocity Paints & Hardware.'),
  tax_rate = COALESCE(tax_rate, 16.00),
  default_due_days = COALESCE(default_due_days, 30),
  currency = COALESCE(currency, 'KES'),
  date_format = COALESCE(date_format, 'DD/MM/YYYY')
WHERE 
  secondary_color IS NULL 
  OR invoice_prefix IS NULL 
  OR invoice_terms IS NULL 
  OR tax_rate IS NULL 
  OR default_due_days IS NULL 
  OR currency IS NULL 
  OR date_format IS NULL;

-- Step 7: Insert default settings (only if table is empty)
INSERT INTO business_settings (
  business_name,
  business_address,
  business_phone,
  business_email,
  business_website,
  primary_color,
  secondary_color,
  invoice_prefix,
  invoice_terms,
  tax_rate,
  default_due_days,
  currency,
  date_format
)
SELECT 
  'Eldocity Paints & Hardware',
  'P.O Box 7973-30100 Eldoret',
  '0769890350',
  'eldocitypaintsandhardware@gmail.com',
  'www.eldocity.shop',
  '#059669',
  '#047857',
  'ELD',
  'Payment is due within 30 days of invoice date.
Late payments may incur additional charges.
Thank you for choosing Eldocity Paints & Hardware.',
  16.00,
  30,
  'KES',
  'DD/MM/YYYY'
WHERE NOT EXISTS (
  SELECT 1 FROM business_settings
);

-- Step 8: Verify table structure
SELECT 
  column_name,
  data_type,
  is_nullable,
  column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'business_settings'
ORDER BY ordinal_position;

-- Step 9: Show current settings
SELECT * FROM business_settings;
