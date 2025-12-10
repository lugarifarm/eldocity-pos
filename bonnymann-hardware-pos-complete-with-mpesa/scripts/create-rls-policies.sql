-- Create Row Level Security (RLS) Policies for Tenant Isolation
-- Run this in Supabase SQL Editor to enforce tenant isolation at the database level
-- WARNING: Test in a development environment first!

-- ============================================================================
-- STEP 1: Enable RLS on all tenant-scoped tables
-- ============================================================================

ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE sales ENABLE ROW LEVEL SECURITY;
ALTER TABLE sale_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE business_settings ENABLE ROW LEVEL SECURITY;
ALTER TABLE sms_campaigns ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

-- ============================================================================
-- STEP 2: Create helper function to get current user's tenant_id
-- ============================================================================

-- Create function in public schema (not auth schema - requires special permissions)
-- Returns uuid to match tenant_id column type
-- Handles both text and uuid tenant_id types in profiles table
CREATE OR REPLACE FUNCTION public.get_user_tenant_id()
RETURNS uuid AS $$
  SELECT 
    COALESCE(
      -- Cast tenant_id to uuid (via text to handle both text and uuid types)
      (SELECT tenant_id::text::uuid FROM public.profiles WHERE id = auth.uid()),
      auth.uid()::uuid  -- Fallback to user ID if tenant_id is null
    );
$$ LANGUAGE sql STABLE SECURITY DEFINER;

-- Grant execute permission to authenticated users
GRANT EXECUTE ON FUNCTION public.get_user_tenant_id() TO authenticated;

-- ============================================================================
-- STEP 3: Create RLS policies for each table
-- ============================================================================

-- Products
DROP POLICY IF EXISTS "Users can only see their tenant's products" ON products;
CREATE POLICY "Users can only see their tenant's products"
  ON products FOR SELECT
  USING (tenant_id = public.get_user_tenant_id() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "Users can only insert products for their tenant" ON products;
CREATE POLICY "Users can only insert products for their tenant"
  ON products FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can only update their tenant's products" ON products;
CREATE POLICY "Users can only update their tenant's products"
  ON products FOR UPDATE
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can only delete their tenant's products" ON products;
CREATE POLICY "Users can only delete their tenant's products"
  ON products FOR DELETE
  USING (tenant_id = public.get_user_tenant_id());

-- Customers
DROP POLICY IF EXISTS "Users can only see their tenant's customers" ON customers;
CREATE POLICY "Users can only see their tenant's customers"
  ON customers FOR SELECT
  USING (tenant_id = public.get_user_tenant_id() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "Users can only insert customers for their tenant" ON customers;
CREATE POLICY "Users can only insert customers for their tenant"
  ON customers FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can only update their tenant's customers" ON customers;
CREATE POLICY "Users can only update their tenant's customers"
  ON customers FOR UPDATE
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can only delete their tenant's customers" ON customers;
CREATE POLICY "Users can only delete their tenant's customers"
  ON customers FOR DELETE
  USING (tenant_id = public.get_user_tenant_id());

-- Sales
DROP POLICY IF EXISTS "Users can only see their tenant's sales" ON sales;
CREATE POLICY "Users can only see their tenant's sales"
  ON sales FOR SELECT
  USING (tenant_id = public.get_user_tenant_id() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "Users can only insert sales for their tenant" ON sales;
CREATE POLICY "Users can only insert sales for their tenant"
  ON sales FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can only update their tenant's sales" ON sales;
CREATE POLICY "Users can only update their tenant's sales"
  ON sales FOR UPDATE
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can only delete their tenant's sales" ON sales;
CREATE POLICY "Users can only delete their tenant's sales"
  ON sales FOR DELETE
  USING (tenant_id = public.get_user_tenant_id());

-- Sale Items
DROP POLICY IF EXISTS "Users can only see their tenant's sale items" ON sale_items;
CREATE POLICY "Users can only see their tenant's sale items"
  ON sale_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM sales 
      WHERE sales.id = sale_items.sale_id 
      AND (sales.tenant_id = public.get_user_tenant_id() OR sales.tenant_id IS NULL)
    )
  );

DROP POLICY IF EXISTS "Users can only insert sale items for their tenant" ON sale_items;
CREATE POLICY "Users can only insert sale items for their tenant"
  ON sale_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM sales 
      WHERE sales.id = sale_items.sale_id 
      AND sales.tenant_id = public.get_user_tenant_id()
    )
  );

-- Invoices
DROP POLICY IF EXISTS "Users can only see their tenant's invoices" ON invoices;
CREATE POLICY "Users can only see their tenant's invoices"
  ON invoices FOR SELECT
  USING (tenant_id = public.get_user_tenant_id() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "Users can only insert invoices for their tenant" ON invoices;
CREATE POLICY "Users can only insert invoices for their tenant"
  ON invoices FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can only update their tenant's invoices" ON invoices;
CREATE POLICY "Users can only update their tenant's invoices"
  ON invoices FOR UPDATE
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

-- Invoice Items
DROP POLICY IF EXISTS "Users can only see their tenant's invoice items" ON invoice_items;
CREATE POLICY "Users can only see their tenant's invoice items"
  ON invoice_items FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM invoices 
      WHERE invoices.id = invoice_items.invoice_id 
      AND (invoices.tenant_id = public.get_user_tenant_id() OR invoices.tenant_id IS NULL)
    )
  );

DROP POLICY IF EXISTS "Users can only insert invoice items for their tenant" ON invoice_items;
CREATE POLICY "Users can only insert invoice items for their tenant"
  ON invoice_items FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM invoices 
      WHERE invoices.id = invoice_items.invoice_id 
      AND invoices.tenant_id = public.get_user_tenant_id()
    )
  );

-- Categories
DROP POLICY IF EXISTS "Users can only see their tenant's categories" ON categories;
CREATE POLICY "Users can only see their tenant's categories"
  ON categories FOR SELECT
  USING (tenant_id = public.get_user_tenant_id() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "Users can only insert categories for their tenant" ON categories;
CREATE POLICY "Users can only insert categories for their tenant"
  ON categories FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id());

-- Suppliers
DROP POLICY IF EXISTS "Users can only see their tenant's suppliers" ON suppliers;
CREATE POLICY "Users can only see their tenant's suppliers"
  ON suppliers FOR SELECT
  USING (tenant_id = public.get_user_tenant_id() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "Users can only insert suppliers for their tenant" ON suppliers;
CREATE POLICY "Users can only insert suppliers for their tenant"
  ON suppliers FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id());

-- Stock Movements
DROP POLICY IF EXISTS "Users can only see their tenant's stock movements" ON stock_movements;
CREATE POLICY "Users can only see their tenant's stock movements"
  ON stock_movements FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM products 
      WHERE products.id = stock_movements.product_id 
      AND (products.tenant_id = public.get_user_tenant_id() OR products.tenant_id IS NULL)
    )
  );

DROP POLICY IF EXISTS "Users can only insert stock movements for their tenant" ON stock_movements;
CREATE POLICY "Users can only insert stock movements for their tenant"
  ON stock_movements FOR INSERT
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM products 
      WHERE products.id = stock_movements.product_id 
      AND products.tenant_id = public.get_user_tenant_id()
    )
  );

-- Business Settings
DROP POLICY IF EXISTS "Users can only see their tenant's business settings" ON business_settings;
CREATE POLICY "Users can only see their tenant's business settings"
  ON business_settings FOR SELECT
  USING (tenant_id = public.get_user_tenant_id() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "Users can only insert business settings for their tenant" ON business_settings;
CREATE POLICY "Users can only insert business settings for their tenant"
  ON business_settings FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id());

DROP POLICY IF EXISTS "Users can only update their tenant's business settings" ON business_settings;
CREATE POLICY "Users can only update their tenant's business settings"
  ON business_settings FOR UPDATE
  USING (tenant_id = public.get_user_tenant_id())
  WITH CHECK (tenant_id = public.get_user_tenant_id());

-- SMS Campaigns
DROP POLICY IF EXISTS "Users can only see their tenant's SMS campaigns" ON sms_campaigns;
CREATE POLICY "Users can only see their tenant's SMS campaigns"
  ON sms_campaigns FOR SELECT
  USING (tenant_id = public.get_user_tenant_id() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "Users can only insert SMS campaigns for their tenant" ON sms_campaigns;
CREATE POLICY "Users can only insert SMS campaigns for their tenant"
  ON sms_campaigns FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id());

-- Expenses
DROP POLICY IF EXISTS "Users can only see their tenant's expenses" ON expenses;
CREATE POLICY "Users can only see their tenant's expenses"
  ON expenses FOR SELECT
  USING (tenant_id = public.get_user_tenant_id() OR tenant_id IS NULL);

DROP POLICY IF EXISTS "Users can only insert expenses for their tenant" ON expenses;
CREATE POLICY "Users can only insert expenses for their tenant"
  ON expenses FOR INSERT
  WITH CHECK (tenant_id = public.get_user_tenant_id());

-- Profiles (users can see their own profile and profiles in their tenant)
DROP POLICY IF EXISTS "Users can see their own profile and tenant profiles" ON profiles;
CREATE POLICY "Users can see their own profile and tenant profiles"
  ON profiles FOR SELECT
  USING (
    id = auth.uid() 
    OR tenant_id = public.get_user_tenant_id() 
    OR tenant_id IS NULL
  );

DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
CREATE POLICY "Users can update their own profile"
  ON profiles FOR UPDATE
  USING (id = auth.uid())
  WITH CHECK (id = auth.uid());

-- ============================================================================
-- STEP 4: Verify policies were created
-- ============================================================================

SELECT 
  tablename,
  policyname,
  cmd as command
FROM pg_policies
WHERE schemaname = 'public'
  AND tablename IN (
    'products', 'customers', 'sales', 'sale_items', 
    'invoices', 'invoice_items', 'profiles', 
    'categories', 'suppliers', 'stock_movements',
    'business_settings', 'sms_campaigns', 'expenses'
  )
ORDER BY tablename, policyname;

