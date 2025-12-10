-- View All Products in Supabase
-- Run this in Supabase SQL Editor or Table Editor

-- ============================================================================
-- BASIC: List all products
-- ============================================================================

SELECT 
  id,
  name,
  sku,
  barcode,
  description,
  cost_price,
  selling_price,
  current_stock,
  minimum_stock,
  maximum_stock,
  unit,
  status,
  is_active,
  category_id,
  supplier_id,
  tenant_id,
  created_at,
  updated_at
FROM products
ORDER BY name;

-- ============================================================================
-- SIMPLE: List products with basic info only
-- ============================================================================

SELECT 
  name,
  sku,
  barcode,
  selling_price,
  current_stock,
  status,
  is_active
FROM products
ORDER BY name;

-- ============================================================================
-- WITH CATEGORY: List products with category names
-- ============================================================================

SELECT 
  p.id,
  p.name,
  p.sku,
  p.barcode,
  p.selling_price,
  p.current_stock,
  p.minimum_stock,
  p.status,
  p.is_active,
  c.name as category_name,
  p.created_at
FROM products p
LEFT JOIN categories c ON c.id = p.category_id
ORDER BY p.name;

-- ============================================================================
-- WITH SUPPLIER: List products with supplier names
-- ============================================================================

SELECT 
  p.id,
  p.name,
  p.sku,
  p.selling_price,
  p.current_stock,
  p.cost_price,
  s.name as supplier_name,
  p.status,
  p.is_active
FROM products p
LEFT JOIN suppliers s ON s.id = p.supplier_id
ORDER BY p.name;

-- ============================================================================
-- LOW STOCK: List products with low stock
-- ============================================================================

SELECT 
  name,
  sku,
  current_stock,
  minimum_stock,
  (current_stock - minimum_stock) as stock_difference,
  CASE 
    WHEN current_stock <= minimum_stock THEN '⚠️  Low Stock'
    WHEN current_stock <= (minimum_stock * 1.5) THEN '⚠️  Getting Low'
    ELSE '✅ OK'
  END as stock_status
FROM products
WHERE is_active = true
ORDER BY (current_stock - minimum_stock) ASC;

-- ============================================================================
-- BY TENANT: List products for a specific tenant (replace TENANT_ID)
-- ============================================================================

SELECT 
  name,
  sku,
  selling_price,
  current_stock,
  status
FROM products
WHERE tenant_id = 'YOUR_TENANT_ID_HERE'  -- Replace with actual tenant ID
  AND is_active = true
ORDER BY name;

-- ============================================================================
-- SUMMARY: Product statistics
-- ============================================================================

SELECT 
  COUNT(*) as total_products,
  COUNT(*) FILTER (WHERE is_active = true) as active_products,
  COUNT(*) FILTER (WHERE is_active = false) as inactive_products,
  COUNT(*) FILTER (WHERE current_stock <= minimum_stock) as low_stock_count,
  COUNT(*) FILTER (WHERE current_stock = 0) as out_of_stock_count,
  SUM(current_stock * cost_price) as total_inventory_value,
  AVG(selling_price) as average_selling_price
FROM products;

-- ============================================================================
-- DETAILED: Full product details with category and supplier
-- ============================================================================

SELECT 
  p.id,
  p.name,
  p.sku,
  p.barcode,
  p.description,
  c.name as category,
  s.name as supplier,
  p.cost_price,
  p.selling_price,
  (p.selling_price - p.cost_price) as profit_per_unit,
  ROUND(((p.selling_price - p.cost_price) / p.selling_price * 100), 2) as profit_margin_percent,
  p.current_stock,
  p.minimum_stock,
  p.maximum_stock,
  p.unit,
  p.status,
  p.is_active,
  p.tenant_id,
  p.created_at,
  p.updated_at
FROM products p
LEFT JOIN categories c ON c.id = p.category_id
LEFT JOIN suppliers s ON s.id = p.supplier_id
ORDER BY p.name;

