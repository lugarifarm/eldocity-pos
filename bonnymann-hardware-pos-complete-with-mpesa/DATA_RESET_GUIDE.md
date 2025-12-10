# Data Reset Guide - Starting Fresh

This guide explains how to safely reset all data in your POS system while preserving the database structure, constraints, and security policies.

## ⚠️ Important Notes

- **This will DELETE all data** (products, sales, invoices, customers, etc.)
- **Schema is preserved** (tables, columns, constraints, RLS policies)
- **Users and tenants are preserved**
- **This cannot be undone** - make a backup if you need to keep any data

## Quick Start

### Option 1: Safe Preview (Recommended First)

1. Open **Supabase Dashboard** → **SQL Editor**
2. Open `scripts/reset-all-data-safe.sql`
3. Review the script (it shows counts but doesn't delete)
4. Uncomment the DELETE statements if you want to proceed

### Option 2: Execute Immediately

1. Open **Supabase Dashboard** → **SQL Editor**
2. Open `scripts/reset-all-data-execute.sql`
3. **Review carefully** - this deletes immediately
4. Click **Run**

## What Gets Deleted

### Transactional Data
- ✅ All sales and sale items
- ✅ All invoices and invoice items
- ✅ All receipts
- ✅ All expenses
- ✅ All SMS campaigns
- ✅ All payment transactions (M-Pesa, Pesapal)
- ✅ All stock movements

### Master Data
- ✅ All products
- ✅ All customers
- ✅ All categories
- ✅ All suppliers

## What Gets Preserved

### Database Structure
- ✅ All tables and columns
- ✅ All data types
- ✅ All indexes
- ✅ All sequences

### Constraints & Relationships
- ✅ All foreign key constraints
- ✅ All unique constraints
- ✅ All check constraints
- ✅ All default values

### Security
- ✅ All RLS (Row Level Security) policies
- ✅ All user permissions
- ✅ All tenant configurations

### Users & Configuration
- ✅ All user accounts (profiles)
- ✅ All tenants
- ✅ Business settings (optional - can be reset)

## Step-by-Step Process

### Step 1: Backup (Optional but Recommended)

If you want to keep a backup of your data:

```sql
-- Export data to CSV (run in Supabase SQL Editor)
COPY (SELECT * FROM products) TO STDOUT WITH CSV HEADER;
COPY (SELECT * FROM sales) TO STDOUT WITH CSV HEADER;
-- etc.
```

Or use Supabase Dashboard → Table Editor → Export

### Step 2: Run Reset Script

Choose one:

**A. Safe Preview Script** (`reset-all-data-safe.sql`)
- Shows current data counts
- Shows what would be deleted
- Requires uncommenting DELETE statements to execute

**B. Execute Script** (`reset-all-data-execute.sql`)
- Deletes immediately
- Shows before/after counts
- Transaction-safe (all or nothing)

### Step 3: Verify Reset

After running, check:
- Products table is empty
- Sales table is empty
- Invoices table is empty
- Categories and suppliers are empty

### Step 4: Seed Sample Data (Optional)

If you want some initial data to get started:

1. Run `scripts/seed-sample-data.sql`
2. This creates:
   - 5 sample categories (Hardware, Paints, Tools, Accessories, Brushes)
   - 3 sample suppliers
   - Uses your first active tenant

## After Reset

### 1. Add Categories

Use the quick-add feature in the product form, or manually:
- Hardware
- Paints
- Tools
- Accessories
- Brushes
- etc.

### 2. Add Suppliers

Add your suppliers with contact information.

### 3. Add Products

Start adding products with:
- Categories
- Suppliers
- Prices
- Stock levels

### 4. Add Customers

Add your customer database.

### 5. Start Operations

Begin processing:
- Sales
- Invoices
- Receipts

## Troubleshooting

### Error: Foreign Key Constraint

If you get foreign key errors:
1. Check the deletion order in the script
2. Make sure child tables are deleted before parent tables
3. The script handles this automatically

### Error: RLS Policy

If RLS blocks deletion:
1. Check that you're running as a user with proper permissions
2. Verify RLS policies allow DELETE operations
3. Temporarily disable RLS if needed (not recommended for production)

### Some Data Remains

If some data isn't deleted:
1. Check for orphaned records
2. Verify tenant_id matches
3. Check for soft-deleted records (is_active = false)

## Safety Features

### Transaction Safety
- All deletions are wrapped in a transaction
- If any error occurs, all changes are rolled back
- Database remains in consistent state

### Order of Operations
- Child records deleted first (sale_items, invoice_items)
- Parent records deleted second (sales, invoices)
- Master data deleted last (products, customers)

### Verification
- Script shows before/after counts
- Verifies successful deletion
- Warns if data remains

## Best Practices

1. **Test First**: Run the safe preview script first
2. **Backup**: Export important data before resetting
3. **Verify**: Check counts after deletion
4. **Seed Data**: Use seed script for quick start
5. **Document**: Note what data was reset and when

## Files

- `scripts/reset-all-data-safe.sql` - Preview script (safe, no deletion)
- `scripts/reset-all-data-execute.sql` - Execute script (deletes immediately)
- `scripts/seed-sample-data.sql` - Optional sample data

## Need Help?

If you encounter issues:
1. Check the error message in Supabase SQL Editor
2. Verify your user has DELETE permissions
3. Check RLS policies
4. Review foreign key relationships

