-- ============================================================================
-- CREATE PURCHASE ORDERS AND RECEIVING SYSTEM
-- ============================================================================
-- This script creates tables for:
-- 1. purchase_orders - Main purchase order records
-- 2. purchase_order_items - Items in each purchase order
-- 3. Receiving functionality (receiving stock from purchase orders)
-- 4. Manual stock additions (direct inventory updates)
-- ============================================================================

-- ============================================================================
-- 1. PURCHASE ORDERS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS purchase_orders (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  po_number VARCHAR(50) UNIQUE NOT NULL,
  supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  order_date DATE NOT NULL DEFAULT CURRENT_DATE,
  expected_delivery_date DATE,
  status VARCHAR(20) NOT NULL DEFAULT 'draft' CHECK (status IN ('draft', 'sent', 'partial', 'received', 'cancelled')),
  subtotal NUMERIC(12, 2) NOT NULL DEFAULT 0,
  tax_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  total_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
  notes TEXT,
  created_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- 2. PURCHASE ORDER ITEMS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS purchase_order_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID NOT NULL REFERENCES purchase_orders(id) ON DELETE CASCADE,
  product_id UUID REFERENCES products(id) ON DELETE SET NULL,
  product_name VARCHAR(255) NOT NULL,
  product_sku VARCHAR(100),
  description TEXT,
  quantity_ordered INTEGER NOT NULL CHECK (quantity_ordered > 0),
  quantity_received INTEGER NOT NULL DEFAULT 0 CHECK (quantity_received >= 0),
  unit_cost NUMERIC(12, 2) NOT NULL CHECK (unit_cost >= 0),
  line_total NUMERIC(12, 2) NOT NULL CHECK (line_total >= 0),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  CONSTRAINT quantity_received_not_exceed_ordered CHECK (quantity_received <= quantity_ordered)
);

-- ============================================================================
-- 3. STOCK RECEIVING RECORDS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS stock_receivings (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id UUID REFERENCES purchase_orders(id) ON DELETE SET NULL,
  receiving_number VARCHAR(50) UNIQUE NOT NULL,
  receiving_date DATE NOT NULL DEFAULT CURRENT_DATE,
  supplier_id UUID REFERENCES suppliers(id) ON DELETE SET NULL,
  total_items INTEGER NOT NULL DEFAULT 0,
  total_cost NUMERIC(12, 2) NOT NULL DEFAULT 0,
  notes TEXT,
  received_by UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- 4. STOCK RECEIVING ITEMS TABLE
-- ============================================================================
CREATE TABLE IF NOT EXISTS stock_receiving_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  stock_receiving_id UUID NOT NULL REFERENCES stock_receivings(id) ON DELETE CASCADE,
  purchase_order_item_id UUID REFERENCES purchase_order_items(id) ON DELETE SET NULL,
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  product_name VARCHAR(255) NOT NULL,
  quantity_received INTEGER NOT NULL CHECK (quantity_received > 0),
  unit_cost NUMERIC(12, 2) NOT NULL CHECK (unit_cost >= 0),
  line_total NUMERIC(12, 2) NOT NULL CHECK (line_total >= 0),
  tenant_id UUID NOT NULL REFERENCES tenants(id) ON DELETE CASCADE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- ============================================================================
-- 5. INDEXES FOR PERFORMANCE
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_purchase_orders_tenant ON purchase_orders(tenant_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_supplier ON purchase_orders(supplier_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_date ON purchase_orders(order_date);
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_po ON purchase_order_items(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_product ON purchase_order_items(product_id);
CREATE INDEX IF NOT EXISTS idx_purchase_order_items_tenant ON purchase_order_items(tenant_id);
CREATE INDEX IF NOT EXISTS idx_stock_receivings_tenant ON stock_receivings(tenant_id);
CREATE INDEX IF NOT EXISTS idx_stock_receivings_po ON stock_receivings(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_stock_receiving_items_receiving ON stock_receiving_items(stock_receiving_id);
CREATE INDEX IF NOT EXISTS idx_stock_receiving_items_product ON stock_receiving_items(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_receiving_items_tenant ON stock_receiving_items(tenant_id);

-- ============================================================================
-- 6. FUNCTIONS FOR AUTO-UPDATING TIMESTAMPS
-- ============================================================================
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_purchase_orders_updated_at
  BEFORE UPDATE ON purchase_orders
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_purchase_order_items_updated_at
  BEFORE UPDATE ON purchase_order_items
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_stock_receivings_updated_at
  BEFORE UPDATE ON stock_receivings
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- ============================================================================
-- 7. FUNCTION TO UPDATE PURCHASE ORDER STATUS
-- ============================================================================
CREATE OR REPLACE FUNCTION update_purchase_order_status()
RETURNS TRIGGER AS $$
DECLARE
  total_ordered INTEGER;
  total_received INTEGER;
BEGIN
  -- Get totals for the purchase order
  SELECT 
    SUM(quantity_ordered),
    SUM(quantity_received)
  INTO total_ordered, total_received
  FROM purchase_order_items
  WHERE purchase_order_id = NEW.purchase_order_id;

  -- Update purchase order status
  IF total_received = 0 THEN
    UPDATE purchase_orders 
    SET status = 'sent'
    WHERE id = NEW.purchase_order_id AND status = 'draft';
  ELSIF total_received >= total_ordered THEN
    UPDATE purchase_orders 
    SET status = 'received'
    WHERE id = NEW.purchase_order_id;
  ELSIF total_received > 0 THEN
    UPDATE purchase_orders 
    SET status = 'partial'
    WHERE id = NEW.purchase_order_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_po_status_on_item_received
  AFTER UPDATE OF quantity_received ON purchase_order_items
  FOR EACH ROW
  WHEN (OLD.quantity_received IS DISTINCT FROM NEW.quantity_received)
  EXECUTE FUNCTION update_purchase_order_status();

-- ============================================================================
-- 8. RLS POLICIES (Row Level Security)
-- ============================================================================
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_receivings ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_receiving_items ENABLE ROW LEVEL SECURITY;

-- Policies for purchase_orders
CREATE POLICY "Users can view purchase orders in their tenant"
  ON purchase_orders FOR SELECT
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can insert purchase orders in their tenant"
  ON purchase_orders FOR INSERT
  WITH CHECK (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can update purchase orders in their tenant"
  ON purchase_orders FOR UPDATE
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can delete purchase orders in their tenant"
  ON purchase_orders FOR DELETE
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

-- Policies for purchase_order_items
CREATE POLICY "Users can view purchase order items in their tenant"
  ON purchase_order_items FOR SELECT
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can insert purchase order items in their tenant"
  ON purchase_order_items FOR INSERT
  WITH CHECK (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can update purchase order items in their tenant"
  ON purchase_order_items FOR UPDATE
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can delete purchase order items in their tenant"
  ON purchase_order_items FOR DELETE
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

-- Policies for stock_receivings
CREATE POLICY "Users can view stock receivings in their tenant"
  ON stock_receivings FOR SELECT
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can insert stock receivings in their tenant"
  ON stock_receivings FOR INSERT
  WITH CHECK (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can update stock receivings in their tenant"
  ON stock_receivings FOR UPDATE
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can delete stock receivings in their tenant"
  ON stock_receivings FOR DELETE
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

-- Policies for stock_receiving_items
CREATE POLICY "Users can view stock receiving items in their tenant"
  ON stock_receiving_items FOR SELECT
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can insert stock receiving items in their tenant"
  ON stock_receiving_items FOR INSERT
  WITH CHECK (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can update stock receiving items in their tenant"
  ON stock_receiving_items FOR UPDATE
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

CREATE POLICY "Users can delete stock receiving items in their tenant"
  ON stock_receiving_items FOR DELETE
  USING (tenant_id IN (
    SELECT tenant_id FROM profiles WHERE id = auth.uid()
  ));

-- ============================================================================
-- COMPLETION MESSAGE
-- ============================================================================
DO $$
BEGIN
  RAISE NOTICE '✅ Purchase Orders and Receiving tables created successfully!';
  RAISE NOTICE '📋 Tables created: purchase_orders, purchase_order_items, stock_receivings, stock_receiving_items';
  RAISE NOTICE '🔒 RLS policies enabled for tenant isolation';
END $$;

