# Purchase Orders and Inventory Flow System

## Overview

This document describes the new purchase order and inventory management flow that mirrors real business processes. The system supports both formal purchase order workflows and manual stock additions.

## Business Flow

### Standard Flow (Purchase Order Based)

1. **Create Purchase Order** → Create a purchase order with items from suppliers
2. **Receive Stock** → Receive items from the purchase order
3. **Items Added to Inventory** → Stock is automatically added to product inventory
4. **Track Costs** → Cost prices are updated and tracked for accounting

### Hybrid Flow (Manual Addition)

- **Manual Stock Addition** → Add items directly to inventory without a purchase order
- Useful for: found stock, returned goods, adjustments, or when purchase orders weren't created

## Database Schema

### Tables Created

1. **purchase_orders** - Main purchase order records
   - Tracks PO number, supplier, dates, status, totals
   - Status: draft, sent, partial, received, cancelled

2. **purchase_order_items** - Items in each purchase order
   - Tracks quantity ordered vs quantity received
   - Links to products and tracks unit costs

3. **stock_receivings** - Receiving records
   - Records when stock is received from purchase orders
   - Tracks receiving number, date, supplier, totals

4. **stock_receiving_items** - Items received
   - Links receiving records to specific items
   - Tracks actual quantities and costs received

### Key Features

- **Automatic Status Updates**: Purchase order status updates automatically based on received quantities
- **Cost Tracking**: Unit costs are tracked and product cost_price is updated on receiving
- **Stock Movements**: All stock additions create movement records for audit trail
- **Tenant Isolation**: All tables support multi-tenant architecture

## User Interface

### Purchase Orders Page (`/dashboard/purchase-orders`)

- Lists all purchase orders with status indicators
- Shows statistics: Total, Draft, Sent, Partial, Received
- Quick actions: View, Receive Stock
- Search by PO number or supplier

### Create Purchase Order (`/dashboard/purchase-orders/new`)

- Select supplier
- Add multiple items with quantities and unit costs
- Calculate subtotal, tax, and total
- Save as draft or send immediately
- Auto-generates PO numbers (PO-0001, PO-0002, etc.)

### Purchase Order Detail (`/dashboard/purchase-orders/[id]`)

- View complete purchase order details
- See all items with ordered vs received quantities
- View supplier information and dates
- Print purchase order
- Access "Receive Stock" button

### Receive Stock (`/dashboard/purchase-orders/[id]/receive`)

- Select quantities to receive for each item
- Cannot receive more than ordered
- Shows remaining quantities
- Updates product stock automatically
- Updates product cost_price
- Creates stock movement records
- Updates purchase order item quantities
- Auto-generates receiving numbers (REC-0001, REC-0002, etc.)

### Manual Stock Addition (`/dashboard/inventory/add-stock`)

- Search and select existing products
- Add quantity and unit cost
- Select reason (Manual Addition, Found Stock, Returned Goods, Adjustment, Other)
- Add notes
- Updates product stock and cost_price
- Creates stock movement records
- Useful when purchase orders weren't created

### Inventory Page Updates

- Added "Add Stock" button for quick access to manual stock addition
- Existing "Add Product" button for creating new products

## Navigation

- **Purchase Orders** menu item added to sidebar (Admin & Manager only)
- Located between Inventory and Customers
- Uses ShoppingBag icon

## Workflow Examples

### Example 1: Standard Purchase Order Flow

1. Manager creates Purchase Order PO-0001 for Supplier ABC
   - Adds 100 units of Product X at $10/unit
   - Adds 50 units of Product Y at $20/unit
   - Total: $2,000
   - Status: Sent

2. Stock arrives from supplier
   - Manager goes to PO-0001 → Receive Stock
   - Receives all 100 units of Product X
   - Receives 30 units of Product Y (partial)
   - Status updates to: Partial

3. Remaining stock arrives
   - Manager receives remaining 20 units of Product Y
   - Status updates to: Received

4. Inventory automatically updated
   - Product X: +100 units, cost_price = $10
   - Product Y: +50 units, cost_price = $20
   - Stock movements created for audit trail

### Example 2: Manual Stock Addition

1. Store finds 25 units of Product Z in back room
2. Manager goes to Inventory → Add Stock
3. Searches for Product Z
4. Adds 25 units at $15/unit
5. Reason: "Found Stock"
6. Notes: "Found in back storage room"
7. Product Z stock updated: +25 units, cost_price = $15
8. Stock movement record created

## Cost Tracking

- **Purchase Orders**: Cost tracked per item in purchase_order_items
- **Receiving**: Actual cost recorded in stock_receiving_items
- **Product Updates**: cost_price updated to latest received cost
- **Stock Movements**: All additions tracked with costs

## Integration with Existing Systems

### Stock Movements
- All stock additions create records in `stock_movements` table
- Movement types: 'purchase' (from PO), 'adjustment' (manual)
- Reference types: 'purchase_order', 'manual_addition'

### Products Table
- `current_stock` updated automatically
- `cost_price` updated to latest received cost
- Stock status (in_stock, low_stock, out_of_stock) recalculated

### Expenses (Future Integration)
- Purchase orders can be linked to expenses for accounting
- Receiving records can create expense entries

## Security & Permissions

- **Purchase Orders**: Admin and Manager roles only
- **Manual Stock Addition**: Admin and Manager roles only
- **Tenant Isolation**: All operations filtered by tenant_id
- **RLS Policies**: Row-level security enabled on all tables

## Database Setup

Run the SQL script to create tables:

```bash
# In Supabase SQL Editor, run:
scripts/create-purchase-orders-tables.sql
```

This script creates:
- All required tables
- Indexes for performance
- Triggers for auto-updating timestamps
- Triggers for auto-updating PO status
- RLS policies for tenant isolation

## Benefits

1. **Proper Business Process**: Mirrors real-world procurement workflows
2. **Cost Tracking**: Accurate cost tracking for profitability analysis
3. **Audit Trail**: Complete history of stock additions
4. **Flexibility**: Supports both formal POs and manual additions
5. **Inventory Accuracy**: Automatic stock updates reduce errors
6. **Multi-tenant**: Fully supports tenant isolation

## Next Steps (Optional Enhancements)

1. **Email Notifications**: Send POs to suppliers via email
2. **PO Approval Workflow**: Multi-level approval for large orders
3. **Expected vs Actual Costs**: Track cost variances
4. **Supplier Performance**: Track delivery times and accuracy
5. **Reorder Points**: Auto-generate POs when stock is low
6. **Expense Integration**: Link POs to expense records automatically

