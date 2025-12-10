-- ============================================================================
-- SAFE DATA RESET SCRIPT - Start Fresh with Clean Data
-- ============================================================================
-- 
-- ⚠️ WARNING: This script will DELETE ALL DATA from transactional and master tables
-- ✅ SAFE: Preserves schema, constraints, RLS policies, and users/tenants
-- 
-- What gets DELETED:
--   - All products, categories, suppliers
--   - All customers
--   - All sales, sale_items
--   - All invoices, invoice_items
--   - All receipts
--   - All expenses
--   - All stock_movements
--   - All SMS campaigns
--   - All payment transactions (mpesa_transactions, pesapal_transactions)
--
-- What gets PRESERVED:
--   - Database schema (tables, columns, types)
--   - Constraints (foreign keys, unique constraints)
--   - RLS policies
--   - Users (profiles table)
--   - Tenants
--   - Business settings (optional - can be reset)
--
-- ============================================================================
-- STEP 1: Verify you want to proceed
-- ============================================================================
-- Uncomment the line below to actually run the deletions
-- Otherwise, this script will only show what would be deleted

-- ============================================================================
-- STEP 2: Check current data counts (for reference)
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
    
    RAISE NOTICE 'Current data counts:';
    RAISE NOTICE '  Products: %', product_count;
    RAISE NOTICE '  Categories: %', category_count;
    RAISE NOTICE '  Suppliers: %', supplier_count;
    RAISE NOTICE '  Customers: %', customer_count;
    RAISE NOTICE '  Sales: %', sale_count;
    RAISE NOTICE '  Invoices: %', invoice_count;
    RAISE NOTICE '  Expenses: %', expense_count;
    RAISE NOTICE '';
    RAISE NOTICE '⚠️  To proceed with deletion, uncomment the DELETE statements below';
END $$;

-- ============================================================================
-- STEP 3: Delete data in correct order (respecting foreign keys)
-- ============================================================================
-- IMPORTANT: Delete child records first, then parent records
-- Order matters due to foreign key constraints

-- 3.1: Delete transactional data (child tables first)
-- ============================================================================

-- Delete sale items (references sales and products)
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM sale_items;

-- Delete invoice items (references invoices and products)
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM invoice_items;

-- Delete stock movements (references products)
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM stock_movements;

-- Delete payment transactions
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM mpesa_transactions;
-- DELETE FROM pesapal_transactions;

-- 3.2: Delete main transactional records
-- ============================================================================

-- Delete sales (references customers)
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM sales;

-- Delete invoices (references customers)
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM invoices;

-- Delete receipts (if table exists)
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM receipts;

-- Delete expenses
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM expenses;

-- Delete SMS campaigns
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM sms_campaigns;

-- 3.3: Delete master data
-- ============================================================================

-- Delete products (references categories and suppliers)
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM products;

-- Delete customers
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM customers;

-- Delete categories
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM categories;

-- Delete suppliers
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM suppliers;

-- ============================================================================
-- STEP 4: Optional - Reset business settings
-- ============================================================================
-- Uncomment if you want to reset business settings to defaults

-- Reset business settings (keeps the record but resets values)
-- UNCOMMENT TO EXECUTE:
/*
UPDATE business_settings SET
    business_name = 'Your Business Name',
    business_address = NULL,
    business_phone = NULL,
    business_email = NULL,
    tax_id = NULL,
    invoice_prefix = 'INV',
    invoice_number = 1,
    payment_options_enabled = false,
    show_bank_transfer = false,
    show_mpesa = false,
    bank_name = NULL,
    bank_account_name = NULL,
    bank_account_number = NULL,
    bank_branch = NULL,
    bank_swift_code = NULL,
    mpesa_paybill_number = NULL,
    mpesa_business_number = NULL,
    updated_at = NOW();
*/

-- Or delete business settings entirely (will be recreated on first use)
-- UNCOMMENT TO EXECUTE:
-- DELETE FROM business_settings;

-- ============================================================================
-- STEP 5: Verify deletion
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
    RAISE NOTICE 'After deletion:';
    RAISE NOTICE '  Products: %', product_count;
    RAISE NOTICE '  Categories: %', category_count;
    RAISE NOTICE '  Suppliers: %', supplier_count;
    RAISE NOTICE '  Customers: %', customer_count;
    RAISE NOTICE '  Sales: %', sale_count;
    RAISE NOTICE '  Invoices: %', invoice_count;
    
    IF product_count = 0 AND sale_count = 0 AND invoice_count = 0 THEN
        RAISE NOTICE '';
        RAISE NOTICE '✅ Data reset complete! All transactional and master data deleted.';
        RAISE NOTICE '✅ Schema, constraints, RLS policies, and users preserved.';
    END IF;
END $$;

-- ============================================================================
-- STEP 6: Reset sequences (if any auto-increment columns exist)
-- ============================================================================
-- Note: Most tables use UUID, but if you have sequences, reset them here
-- Example:
-- ALTER SEQUENCE IF EXISTS invoice_number_seq RESTART WITH 1;

-- ============================================================================
-- SUMMARY
-- ============================================================================
-- 
-- After running this script:
-- ✅ All transactional data deleted (sales, invoices, receipts, expenses)
-- ✅ All master data deleted (products, customers, categories, suppliers)
-- ✅ Schema preserved (tables, columns, types)
-- ✅ Constraints preserved (foreign keys, unique constraints)
-- ✅ RLS policies preserved
-- ✅ Users preserved (profiles table)
-- ✅ Tenants preserved
-- ✅ Business settings preserved (unless you uncommented the delete)
--
-- You can now start fresh with data entry!
--
-- ============================================================================

