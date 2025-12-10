-- =====================================================
-- FIX SALES TABLE SCHEMA TO MATCH APPLICATION
-- Run this in Supabase SQL Editor if schema doesn't match
-- =====================================================

-- STEP 1: Check current structure first
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'sales'
ORDER BY ordinal_position;

-- STEP 2: Remove problematic columns (if they exist)
-- WARNING: This will delete data in these columns!
-- Backup first if you have important data

ALTER TABLE sales 
DROP COLUMN IF EXISTS customer_name,
DROP COLUMN IF EXISTS customer_phone,
DROP COLUMN IF EXISTS sale_date;

-- STEP 3: Add required columns (if missing)
-- These are safe - they won't duplicate if they exist

ALTER TABLE sales 
ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS discount_amount NUMERIC(10,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS sale_number TEXT,
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';

-- STEP 4: Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_tenant_id ON sales(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_status ON sales(status);
CREATE INDEX IF NOT EXISTS idx_sales_sale_number ON sales(sale_number);
CREATE INDEX IF NOT EXISTS idx_sales_created_at ON sales(created_at);

-- STEP 5: Verify the changes
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'sales'
ORDER BY ordinal_position;

-- STEP 6: Check foreign key constraint
SELECT
    tc.constraint_name,
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND tc.table_name = 'sales'
  AND kcu.column_name = 'customer_id';

-- =====================================================
-- EXPECTED FINAL STRUCTURE:
-- =====================================================
-- id: uuid (primary key)
-- sale_number: text (nullable)
-- customer_id: uuid (nullable, foreign key to customers.id)
-- payment_method: text/varchar
-- subtotal: numeric
-- tax_amount: numeric
-- discount_amount: numeric (default 0)
-- total_amount: numeric
-- status: text (default 'pending')
-- tenant_id: uuid (nullable)
-- created_at: timestamp (auto-set)
-- updated_at: timestamp (auto-set)
-- =====================================================

