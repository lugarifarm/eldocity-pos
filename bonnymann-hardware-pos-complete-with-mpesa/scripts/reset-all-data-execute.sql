-- ============================================================================
-- EXECUTE DATA RESET - Start Fresh with Clean Data
-- ============================================================================
-- 
-- ⚠️ WARNING: This script WILL DELETE ALL DATA immediately!
-- ✅ SAFE: Preserves schema, constraints, RLS policies, and users/tenants
-- 
-- Run this script to completely reset your data while keeping:
--   - Database structure
--   - Constraints and foreign keys
--   - RLS policies
--   - Users and tenants
--
-- ============================================================================
-- STEP 1: Show current data counts
-- ============================================================================

DO $$
DECLARE
    product_count INTEGER;
    category_count INTEGER;
    supplier_count INTEGER;
    customer_count INTEGER;
    sale_count INTEGER;
    invoice_count INTEGER;
    expense_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO product_count FROM products;
    SELECT COUNT(*) INTO category_count FROM categories;
    SELECT COUNT(*) INTO supplier_count FROM suppliers;
    SELECT COUNT(*) INTO customer_count FROM customers;
    SELECT COUNT(*) INTO sale_count FROM sales;
    SELECT COUNT(*) INTO invoice_count FROM invoices;
    SELECT COUNT(*) INTO expense_count FROM expenses;
    
    RAISE NOTICE '========================================';
    RAISE NOTICE 'BEFORE DELETION - Current data counts:';
    RAISE NOTICE '========================================';
    RAISE NOTICE '  Products: %', product_count;
    RAISE NOTICE '  Categories: %', category_count;
    RAISE NOTICE '  Suppliers: %', supplier_count;
    RAISE NOTICE '  Customers: %', customer_count;
    RAISE NOTICE '  Sales: %', sale_count;
    RAISE NOTICE '  Invoices: %', invoice_count;
    RAISE NOTICE '  Expenses: %', expense_count;
    RAISE NOTICE '========================================';
END $$;

-- ============================================================================
-- STEP 2: Delete data in correct order (respecting foreign keys)
-- ============================================================================

BEGIN;

-- 2.1: Delete child records first (transactional detail tables)
-- These must be deleted first due to foreign key constraints
DELETE FROM sale_items;
DELETE FROM invoice_items;
DELETE FROM stock_movements;
DELETE FROM sms_logs;  -- References sms_campaigns

-- Delete purchase_items (if table exists, must be before purchases)
DO $$ 
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'purchase_items') THEN
        DELETE FROM purchase_items;
    END IF;
END $$;

-- Delete payment transaction records (if tables exist)
DO $$ 
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'mpesa_transactions') THEN
        DELETE FROM mpesa_transactions;
    END IF;
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'pesapal_transactions') THEN
        DELETE FROM pesapal_transactions;
    END IF;
END $$;

-- 2.2: Delete main transactional records
-- Delete sales (references customers) - sale_items already deleted
DELETE FROM sales;

-- Delete invoices (references customers) - invoice_items already deleted
DELETE FROM invoices;

-- Delete receipts (if table exists)
DO $$ 
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'receipts') THEN
        DELETE FROM receipts;
    END IF;
END $$;

-- Delete expenses
DELETE FROM expenses;

-- Delete purchases (purchase_items already deleted)
DO $$ 
BEGIN
    IF EXISTS (SELECT FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'purchases') THEN
        DELETE FROM purchases;
    END IF;
END $$;

-- Delete SMS campaigns (sms_logs already deleted)
DELETE FROM sms_campaigns;

-- 2.3: Delete master data
-- Delete products (references categories and suppliers) - stock_movements already deleted
DELETE FROM products;

-- Delete customers (no dependencies at this point - sales/invoices already deleted)
DELETE FROM customers;

-- Delete categories (products already deleted)
DELETE FROM categories;

-- Delete suppliers (products already deleted)
DELETE FROM suppliers;

-- 2.4: Optional - Reset business settings (uncomment if needed)
-- DELETE FROM business_settings;

COMMIT;

-- ============================================================================
-- STEP 3: Verify deletion
-- ============================================================================

DO $$
DECLARE
    product_count INTEGER;
    category_count INTEGER;
    supplier_count INTEGER;
    customer_count INTEGER;
    sale_count INTEGER;
    invoice_count INTEGER;
BEGIN
    SELECT COUNT(*) INTO product_count FROM products;
    SELECT COUNT(*) INTO category_count FROM categories;
    SELECT COUNT(*) INTO supplier_count FROM suppliers;
    SELECT COUNT(*) INTO customer_count FROM customers;
    SELECT COUNT(*) INTO sale_count FROM sales;
    SELECT COUNT(*) INTO invoice_count FROM invoices;
    
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'AFTER DELETION - Remaining data:';
    RAISE NOTICE '========================================';
    RAISE NOTICE '  Products: %', product_count;
    RAISE NOTICE '  Categories: %', category_count;
    RAISE NOTICE '  Suppliers: %', supplier_count;
    RAISE NOTICE '  Customers: %', customer_count;
    RAISE NOTICE '  Sales: %', sale_count;
    RAISE NOTICE '  Invoices: %', invoice_count;
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    
    IF product_count = 0 AND sale_count = 0 AND invoice_count = 0 THEN
        RAISE NOTICE '✅ Data reset complete!';
        RAISE NOTICE '✅ All transactional and master data deleted.';
        RAISE NOTICE '✅ Schema, constraints, RLS policies, and users preserved.';
        RAISE NOTICE '';
        RAISE NOTICE 'You can now start fresh with data entry!';
    ELSE
        RAISE WARNING '⚠️  Some data still exists. Check foreign key constraints.';
    END IF;
END $$;

-- ============================================================================
-- DONE!
-- ============================================================================
-- 
-- Your database is now clean and ready for fresh data entry.
-- All tables, constraints, and RLS policies are intact.
-- Users and tenants are preserved.
--
-- Next steps:
-- 1. Start adding categories (Hardware, Paints, Tools, etc.)
-- 2. Add suppliers
-- 3. Add products
-- 4. Add customers
-- 5. Start processing sales and invoices
--
-- ============================================================================

