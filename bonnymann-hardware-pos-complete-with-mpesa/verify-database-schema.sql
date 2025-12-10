-- =====================================================
-- SUPABASE DATABASE SCHEMA VERIFICATION QUERIES
-- Run these in Supabase SQL Editor to verify schema
-- =====================================================

-- =====================================================
-- 1. CHECK SALES TABLE STRUCTURE
-- =====================================================
-- This is the main table causing issues
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'sales'
ORDER BY ordinal_position;

-- Expected columns for sales table:
-- ✓ id (uuid, primary key)
-- ✓ sale_number (text/varchar, nullable)
-- ✓ customer_id (uuid, nullable, foreign key to customers)
-- ✓ payment_method (text/varchar)
-- ✓ subtotal (numeric)
-- ✓ tax_amount (numeric)
-- ✓ discount_amount (numeric) - CHECK IF EXISTS
-- ✓ total_amount (numeric)
-- ✓ status (text/varchar, nullable)
-- ✓ tenant_id (uuid, nullable)
-- ✓ created_at (timestamp)
-- ✓ updated_at (timestamp)
-- ✗ customer_name (should NOT exist - use customer_id instead)
-- ✗ customer_phone (should NOT exist - use customer_id instead)
-- ✗ sale_date (should NOT exist - use created_at instead)

-- =====================================================
-- 2. CHECK CUSTOMERS TABLE STRUCTURE
-- =====================================================
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'customers'
ORDER BY ordinal_position;

-- Expected columns:
-- ✓ id (uuid, primary key)
-- ✓ name (text/varchar)
-- ✓ phone (text/varchar, nullable)
-- ✓ email (text/varchar, nullable)
-- ✓ address (text/varchar, nullable)
-- ✓ tenant_id (uuid, nullable)
-- ✓ created_at (timestamp)
-- ✓ updated_at (timestamp)

-- =====================================================
-- 3. CHECK SALE_ITEMS TABLE STRUCTURE
-- =====================================================
SELECT 
    column_name,
    data_type,
    is_nullable,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'sale_items'
ORDER BY ordinal_position;

-- Expected columns:
-- ✓ id (uuid, primary key)
-- ✓ sale_id (uuid, foreign key to sales)
-- ✓ product_id (uuid, foreign key to products)
-- ✓ quantity (integer/numeric)
-- ✓ unit_price (numeric)
-- ✓ total_price (numeric)
-- ✓ tenant_id (uuid, nullable)
-- ✓ created_at (timestamp)

-- =====================================================
-- 4. CHECK FOREIGN KEY RELATIONSHIPS
-- =====================================================
SELECT
    tc.table_name, 
    kcu.column_name, 
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    tc.constraint_name
FROM information_schema.table_constraints AS tc 
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
  AND tc.table_schema = kcu.table_schema
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
  AND ccu.table_schema = tc.table_schema
WHERE tc.constraint_type = 'FOREIGN KEY' 
  AND tc.table_schema = 'public'
  AND tc.table_name IN ('sales', 'sale_items', 'customers')
ORDER BY tc.table_name, kcu.column_name;

-- Expected foreign keys:
-- ✓ sales.customer_id → customers.id
-- ✓ sale_items.sale_id → sales.id
-- ✓ sale_items.product_id → products.id

-- =====================================================
-- 5. CHECK PRODUCTS TABLE (for stock updates)
-- =====================================================
SELECT 
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'products'
  AND column_name IN ('id', 'current_stock', 'minimum_stock', 'name', 'selling_price')
ORDER BY column_name;

-- =====================================================
-- 6. COMPREHENSIVE SCHEMA CHECK FOR SALES TABLE
-- =====================================================
-- Run this to see exactly what columns exist
SELECT 
    'sales' as table_name,
    json_agg(
        json_build_object(
            'column', column_name,
            'type', data_type,
            'nullable', is_nullable,
            'default', column_default
        ) ORDER BY ordinal_position
    ) as columns
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'sales'
GROUP BY table_name;

-- =====================================================
-- 7. CHECK IF PROBLEMATIC COLUMNS EXIST
-- =====================================================
-- These should NOT exist in sales table:
SELECT 
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'sales' 
            AND column_name = 'customer_name'
        ) THEN '❌ customer_name EXISTS (should be removed or use customer_id)'
        ELSE '✅ customer_name does not exist (correct)'
    END as customer_name_check,
    
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'sales' 
            AND column_name = 'customer_phone'
        ) THEN '❌ customer_phone EXISTS (should be removed or use customer_id)'
        ELSE '✅ customer_phone does not exist (correct)'
    END as customer_phone_check,
    
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'sales' 
            AND column_name = 'sale_date'
        ) THEN '❌ sale_date EXISTS (should use created_at instead)'
        ELSE '✅ sale_date does not exist (correct)'
    END as sale_date_check,
    
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'sales' 
            AND column_name = 'customer_id'
        ) THEN '✅ customer_id EXISTS (correct)'
        ELSE '❌ customer_id MISSING (required)'
    END as customer_id_check,
    
    CASE 
        WHEN EXISTS (
            SELECT 1 FROM information_schema.columns 
            WHERE table_schema = 'public' 
            AND table_name = 'sales' 
            AND column_name = 'discount_amount'
        ) THEN '✅ discount_amount EXISTS (correct)'
        ELSE '⚠️ discount_amount MISSING (may be optional)'
    END as discount_amount_check;

-- =====================================================
-- 8. SAMPLE DATA CHECK (if you have test data)
-- =====================================================
-- Check if sales table has any data and what structure it uses
SELECT 
    id,
    sale_number,
    customer_id,
    payment_method,
    subtotal,
    tax_amount,
    total_amount,
    status,
    created_at
FROM sales
LIMIT 1;

-- =====================================================
-- 9. CREATE/ALTER SALES TABLE (if needed)
-- =====================================================
-- If the schema doesn't match, here's the correct structure:

/*
-- DROP existing problematic columns (if they exist)
ALTER TABLE sales 
DROP COLUMN IF EXISTS customer_name,
DROP COLUMN IF EXISTS customer_phone,
DROP COLUMN IF EXISTS sale_date;

-- Add missing columns (if they don't exist)
ALTER TABLE sales 
ADD COLUMN IF NOT EXISTS customer_id UUID REFERENCES customers(id),
ADD COLUMN IF NOT EXISTS discount_amount NUMERIC DEFAULT 0,
ADD COLUMN IF NOT EXISTS sale_number TEXT,
ADD COLUMN IF NOT EXISTS status TEXT DEFAULT 'pending';

-- Create index on customer_id for performance
CREATE INDEX IF NOT EXISTS idx_sales_customer_id ON sales(customer_id);
CREATE INDEX IF NOT EXISTS idx_sales_tenant_id ON sales(tenant_id);
CREATE INDEX IF NOT EXISTS idx_sales_status ON sales(status);
*/

-- =====================================================
-- 10. VERIFY ALL REQUIRED TABLES EXIST
-- =====================================================
SELECT 
    table_name,
    CASE 
        WHEN table_name IN ('sales', 'sale_items', 'customers', 'products', 'categories', 'suppliers') 
        THEN '✅ Required table'
        ELSE 'ℹ️ Optional table'
    END as status
FROM information_schema.tables
WHERE table_schema = 'public'
  AND table_type = 'BASE TABLE'
ORDER BY 
    CASE 
        WHEN table_name IN ('sales', 'sale_items', 'customers', 'products') THEN 1
        ELSE 2
    END,
    table_name;

