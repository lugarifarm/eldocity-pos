# How to View Products in Supabase

## Quick Start

### Method 1: Using Supabase Table Editor (Easiest)

1. Go to **Supabase Dashboard** → **Table Editor**
2. Click on **`products`** table
3. You'll see all products in a table view
4. Use filters and search to find specific products

### Method 2: Using SQL Editor (More Control)

1. Go to **Supabase Dashboard** → **SQL Editor**
2. Copy and paste one of the queries from `scripts/view-products.sql`
3. Click **Run** or press `Ctrl+Enter`

## Recommended Queries

### Simple List (Start Here)
```sql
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
```

### With Categories
```sql
SELECT 
  p.name,
  p.sku,
  p.selling_price,
  p.current_stock,
  c.name as category_name
FROM products p
LEFT JOIN categories c ON c.id = p.category_id
ORDER BY p.name;
```

### Low Stock Alert
```sql
SELECT 
  name,
  sku,
  current_stock,
  minimum_stock,
  CASE 
    WHEN current_stock <= minimum_stock THEN '⚠️  Low Stock'
    ELSE '✅ OK'
  END as stock_status
FROM products
WHERE is_active = true
  AND current_stock <= minimum_stock
ORDER BY current_stock ASC;
```

## Filtering Options

### By Status
```sql
-- Active products only
SELECT * FROM products WHERE is_active = true;

-- Inactive products
SELECT * FROM products WHERE is_active = false;
```

### By Stock Level
```sql
-- Out of stock
SELECT * FROM products WHERE current_stock = 0;

-- Low stock
SELECT * FROM products WHERE current_stock <= minimum_stock;

-- In stock
SELECT * FROM products WHERE current_stock > minimum_stock;
```

### By Category
```sql
-- Replace 'CATEGORY_ID' with actual category ID
SELECT * FROM products WHERE category_id = 'CATEGORY_ID';
```

### By Supplier
```sql
-- Replace 'SUPPLIER_ID' with actual supplier ID
SELECT * FROM products WHERE supplier_id = 'SUPPLIER_ID';
```

### Search by Name
```sql
-- Products containing "paint"
SELECT * FROM products 
WHERE name ILIKE '%paint%';
```

### Search by SKU or Barcode
```sql
-- Find by SKU
SELECT * FROM products WHERE sku = 'SKU123';

-- Find by barcode
SELECT * FROM products WHERE barcode = '1234567890123';
```

## Sorting Options

```sql
-- By name (alphabetical)
SELECT * FROM products ORDER BY name;

-- By price (lowest first)
SELECT * FROM products ORDER BY selling_price ASC;

-- By price (highest first)
SELECT * FROM products ORDER BY selling_price DESC;

-- By stock (lowest first)
SELECT * FROM products ORDER BY current_stock ASC;

-- By date created (newest first)
SELECT * FROM products ORDER BY created_at DESC;
```

## Useful Statistics

```sql
-- Product summary
SELECT 
  COUNT(*) as total_products,
  COUNT(*) FILTER (WHERE is_active = true) as active_products,
  COUNT(*) FILTER (WHERE current_stock <= minimum_stock) as low_stock_count,
  SUM(current_stock * cost_price) as total_inventory_value
FROM products;
```

## Export Data

To export products to CSV:
1. Run your query in SQL Editor
2. Click the **Download** button (usually at the bottom of results)
3. Choose CSV format

## Files Reference

- `scripts/view-products.sql` - Collection of product queries
- Use these queries in Supabase SQL Editor

