-- SIMPLE VERSION: Create business_settings table
-- Run this in Supabase SQL Editor if the main script has issues

-- Create table
CREATE TABLE IF NOT EXISTS business_settings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  business_name VARCHAR(255) NOT NULL DEFAULT 'Eldocity Paints & Hardware',
  business_address TEXT DEFAULT 'P.O Box 7973-30100 Eldoret',
  business_phone VARCHAR(50) DEFAULT '0769890350',
  business_email VARCHAR(255) DEFAULT 'eldocitypaintsandhardware@gmail.com',
  business_website VARCHAR(255) DEFAULT 'www.eldocity.shop',
  logo_url TEXT,
  primary_color VARCHAR(7) DEFAULT '#059669',
  secondary_color VARCHAR(7) DEFAULT '#047857',
  invoice_prefix VARCHAR(10) DEFAULT 'ELD',
  invoice_terms TEXT DEFAULT 'Payment is due within 30 days of invoice date. Late payments may incur additional charges. Thank you for choosing Eldocity Paints & Hardware.',
  tax_rate DECIMAL(5,2) DEFAULT 16.00,
  default_due_days INTEGER DEFAULT 30,
  currency VARCHAR(3) DEFAULT 'KES',
  date_format VARCHAR(20) DEFAULT 'DD/MM/YYYY',
  tenant_id UUID,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Create index
CREATE INDEX IF NOT EXISTS idx_business_settings_tenant_id ON business_settings(tenant_id);

-- Insert default row if none exists
INSERT INTO business_settings (business_name)
SELECT 'Eldocity Paints & Hardware'
WHERE NOT EXISTS (SELECT 1 FROM business_settings);

-- Verify
SELECT * FROM business_settings;

