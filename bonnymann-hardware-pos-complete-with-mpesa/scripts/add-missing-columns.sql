-- Add missing columns to existing business_settings table
-- Run this if you get "column does not exist" errors

-- Add secondary_color if it doesn't exist
ALTER TABLE business_settings 
ADD COLUMN IF NOT EXISTS secondary_color VARCHAR(7) DEFAULT '#047857';

-- Add invoice_prefix if it doesn't exist
ALTER TABLE business_settings 
ADD COLUMN IF NOT EXISTS invoice_prefix VARCHAR(10) DEFAULT 'ELD';

-- Add invoice_terms if it doesn't exist
ALTER TABLE business_settings 
ADD COLUMN IF NOT EXISTS invoice_terms TEXT;

-- Add tax_rate if it doesn't exist
ALTER TABLE business_settings 
ADD COLUMN IF NOT EXISTS tax_rate DECIMAL(5,2) DEFAULT 16.00;

-- Add default_due_days if it doesn't exist
ALTER TABLE business_settings 
ADD COLUMN IF NOT EXISTS default_due_days INTEGER DEFAULT 30;

-- Add currency if it doesn't exist
ALTER TABLE business_settings 
ADD COLUMN IF NOT EXISTS currency VARCHAR(3) DEFAULT 'KES';

-- Add date_format if it doesn't exist
ALTER TABLE business_settings 
ADD COLUMN IF NOT EXISTS date_format VARCHAR(20) DEFAULT 'DD/MM/YYYY';

-- Add tenant_id if it doesn't exist
ALTER TABLE business_settings 
ADD COLUMN IF NOT EXISTS tenant_id UUID;

-- Update existing rows with default values
UPDATE business_settings
SET 
  secondary_color = COALESCE(secondary_color, '#047857'),
  invoice_prefix = COALESCE(invoice_prefix, 'ELD'),
  invoice_terms = COALESCE(invoice_terms, 'Payment is due within 30 days of invoice date. Late payments may incur additional charges. Thank you for choosing Eldocity Paints & Hardware.'),
  tax_rate = COALESCE(tax_rate, 16.00),
  default_due_days = COALESCE(default_due_days, 30),
  currency = COALESCE(currency, 'KES'),
  date_format = COALESCE(date_format, 'DD/MM/YYYY')
WHERE id IS NOT NULL;

-- Verify columns exist
SELECT column_name, data_type, is_nullable, column_default
FROM information_schema.columns
WHERE table_schema = 'public'
  AND table_name = 'business_settings'
ORDER BY ordinal_position;

