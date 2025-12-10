-- ============================================================================
-- SEED SAMPLE DATA - Optional Initial Data for Testing
-- ============================================================================
-- 
-- This script creates sample data to help you get started quickly.
-- Run this AFTER resetting data if you want some initial test data.
-- 
-- ⚠️ NOTE: This uses the first active tenant. Make sure you have a tenant set up!
--
-- ============================================================================
-- STEP 1: Get or create a default tenant
-- ============================================================================

DO $$
DECLARE
    default_tenant_id UUID;
    tenant_exists BOOLEAN;
BEGIN
    -- Check if any tenant exists
    SELECT EXISTS(SELECT 1 FROM tenants WHERE is_active = true LIMIT 1) INTO tenant_exists;
    
    IF NOT tenant_exists THEN
        -- Create a default tenant if none exists
        INSERT INTO tenants (
            id,
            name,
            slug,
            business_name,
            is_active,
            created_at,
            updated_at
        ) VALUES (
            gen_random_uuid(),
            'Default Tenant',
            'default-tenant',
            'Your Business Name',
            true,
            NOW(),
            NOW()
        )
        RETURNING id INTO default_tenant_id;
        
        RAISE NOTICE 'Created default tenant: %', default_tenant_id;
    ELSE
        -- Get the first active tenant
        SELECT id INTO default_tenant_id FROM tenants WHERE is_active = true LIMIT 1;
        RAISE NOTICE 'Using existing tenant: %', default_tenant_id;
    END IF;
    
    -- Store tenant_id for use in inserts
    PERFORM set_config('app.current_tenant_id', default_tenant_id::text, false);
END $$;

-- ============================================================================
-- STEP 2: Create sample categories
-- ============================================================================

DO $$
DECLARE
    default_tenant_id UUID;
    cat_hardware_id UUID;
    cat_paints_id UUID;
    cat_tools_id UUID;
    cat_accessories_id UUID;
    cat_brushes_id UUID;
BEGIN
    -- Get tenant ID
    SELECT id INTO default_tenant_id FROM tenants WHERE is_active = true LIMIT 1;
    
    IF default_tenant_id IS NULL THEN
        RAISE EXCEPTION 'No active tenant found. Please create a tenant first.';
    END IF;
    
    -- Insert categories
    INSERT INTO categories (name, description, is_active, tenant_id, created_at, updated_at)
    VALUES 
        ('Hardware', 'Hardware items and building materials', true, default_tenant_id, NOW(), NOW()),
        ('Paints', 'Paint products and coatings', true, default_tenant_id, NOW(), NOW()),
        ('Tools', 'Hand and power tools', true, default_tenant_id, NOW(), NOW()),
        ('Accessories', 'Various accessories and fittings', true, default_tenant_id, NOW(), NOW()),
        ('Brushes', 'Paint brushes and rollers', true, default_tenant_id, NOW(), NOW())
    ON CONFLICT (name, tenant_id) DO NOTHING
    RETURNING id INTO cat_hardware_id;
    
    -- Get category IDs for products
    SELECT id INTO cat_hardware_id FROM categories WHERE name = 'Hardware' AND tenant_id = default_tenant_id LIMIT 1;
    SELECT id INTO cat_paints_id FROM categories WHERE name = 'Paints' AND tenant_id = default_tenant_id LIMIT 1;
    SELECT id INTO cat_tools_id FROM categories WHERE name = 'Tools' AND tenant_id = default_tenant_id LIMIT 1;
    SELECT id INTO cat_accessories_id FROM categories WHERE name = 'Accessories' AND tenant_id = default_tenant_id LIMIT 1;
    SELECT id INTO cat_brushes_id FROM categories WHERE name = 'Brushes' AND tenant_id = default_tenant_id LIMIT 1;
    
    RAISE NOTICE 'Created sample categories';
END $$;

-- ============================================================================
-- STEP 3: Create sample suppliers
-- ============================================================================

DO $$
DECLARE
    default_tenant_id UUID;
BEGIN
    SELECT id INTO default_tenant_id FROM tenants WHERE is_active = true LIMIT 1;
    
    INSERT INTO suppliers (name, contact_person, phone, email, is_active, tenant_id, created_at, updated_at)
    VALUES 
        ('ABC Hardware Supplies', 'John Doe', '+254712345678', 'john@abchardware.com', true, default_tenant_id, NOW(), NOW()),
        ('Premium Paints Ltd', 'Jane Smith', '+254723456789', 'jane@premiumpaints.com', true, default_tenant_id, NOW(), NOW()),
        ('Tool Masters Kenya', 'Mike Johnson', '+254734567890', 'mike@toolmasters.co.ke', true, default_tenant_id, NOW(), NOW())
    ON CONFLICT (name, tenant_id) DO NOTHING;
    
    RAISE NOTICE 'Created sample suppliers';
END $$;

-- ============================================================================
-- STEP 4: Create sample products (optional - uncomment if needed)
-- ============================================================================

/*
DO $$
DECLARE
    default_tenant_id UUID;
    cat_hardware_id UUID;
    cat_paints_id UUID;
    supplier_id UUID;
BEGIN
    SELECT id INTO default_tenant_id FROM tenants WHERE is_active = true LIMIT 1;
    SELECT id INTO cat_hardware_id FROM categories WHERE name = 'Hardware' AND tenant_id = default_tenant_id LIMIT 1;
    SELECT id INTO cat_paints_id FROM categories WHERE name = 'Paints' AND tenant_id = default_tenant_id LIMIT 1;
    SELECT id INTO supplier_id FROM suppliers WHERE tenant_id = default_tenant_id LIMIT 1;
    
    INSERT INTO products (
        name, sku, category_id, supplier_id, cost_price, selling_price,
        current_stock, minimum_stock, unit, status, is_active, tenant_id,
        created_at, updated_at
    ) VALUES 
        ('Nails 2 inch', 'NAIL-2IN', cat_hardware_id, supplier_id, 50.00, 75.00, 100, 20, 'pieces', 'in_stock', true, default_tenant_id, NOW(), NOW()),
        ('Paint White 4L', 'PAINT-WHT-4L', cat_paints_id, supplier_id, 1200.00, 1800.00, 10, 5, 'liters', 'in_stock', true, default_tenant_id, NOW(), NOW())
    ON CONFLICT DO NOTHING;
    
    RAISE NOTICE 'Created sample products';
END $$;
*/

-- ============================================================================
-- STEP 5: Verify seeded data
-- ============================================================================

DO $$
DECLARE
    default_tenant_id UUID;
    category_count INTEGER;
    supplier_count INTEGER;
BEGIN
    SELECT id INTO default_tenant_id FROM tenants WHERE is_active = true LIMIT 1;
    
    SELECT COUNT(*) INTO category_count FROM categories WHERE tenant_id = default_tenant_id;
    SELECT COUNT(*) INTO supplier_count FROM suppliers WHERE tenant_id = default_tenant_id;
    
    RAISE NOTICE '';
    RAISE NOTICE '========================================';
    RAISE NOTICE 'SEEDED DATA SUMMARY:';
    RAISE NOTICE '========================================';
    RAISE NOTICE '  Tenant ID: %', default_tenant_id;
    RAISE NOTICE '  Categories: %', category_count;
    RAISE NOTICE '  Suppliers: %', supplier_count;
    RAISE NOTICE '========================================';
    RAISE NOTICE '';
    RAISE NOTICE '✅ Sample data created successfully!';
    RAISE NOTICE 'You can now start adding products and customers.';
END $$;

-- ============================================================================
-- DONE!
-- ============================================================================
-- 
-- Sample data created:
-- ✅ 5 Categories: Hardware, Paints, Tools, Accessories, Brushes
-- ✅ 3 Suppliers: ABC Hardware Supplies, Premium Paints Ltd, Tool Masters Kenya
-- 
-- Next steps:
-- 1. Add products using these categories and suppliers
-- 2. Add customers
-- 3. Start processing sales
--
-- ============================================================================

