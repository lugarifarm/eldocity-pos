# Fix Invoice Saving and PDF Download

## Problem
Invoices were not being saved because:
1. Invoice creation code was using fields that don't exist in the database (`customer_name`, `customer_phone`, `customer_email`, `customer_address`, `terms_conditions`, `created_by`)
2. The database schema only has `customer_id` (foreign key to `customers` table)
3. No PDF download functionality

## Solution

### 1. Fixed Invoice Creation

The invoice creation now:
- **Creates or finds customer** before creating invoice
- **Uses only valid database fields**:
  - `invoice_number`
  - `customer_id` (foreign key)
  - `issue_date`
  - `due_date`
  - `subtotal`
  - `tax_amount`
  - `discount_amount`
  - `total_amount`
  - `status`
  - `notes`

- **Removed invalid fields**:
  - `customer_name` (stored in `customers` table)
  - `customer_phone` (stored in `customers` table)
  - `customer_email` (stored in `customers` table)
  - `customer_address` (stored in `customers` table)
  - `terms_conditions` (not in schema)
  - `created_by` (not in schema)

### 2. Customer Management

When creating an invoice:
1. **If customer is selected**: Uses existing `customer_id`
2. **If customer is not selected but name is provided**:
   - Tries to find existing customer by name or phone
   - If not found, creates new customer
   - Uses the `customer_id` in the invoice

### 3. Invoice Number Generation

- Uses business settings `invoice_prefix` (default: "ELD")
- Format: `{PREFIX}-{NUMBER}` (e.g., "ELD-0001")
- Automatically increments from last invoice
- Falls back to "ELD" if no prefix is set

### 4. PDF Download Functionality

Added PDF download using `jspdf` and `html2canvas`:
- **Download PDF button** on invoice detail page
- **High-quality PDF generation** from invoice HTML
- **Automatic filename**: `Invoice-{INVOICE_NUMBER}-{DATE}.pdf`
- **Print functionality** also improved

## Files Changed

1. **`src/app/dashboard/invoices/new/page.tsx`** (UPDATED)
   - Fixed invoice creation to use only valid database fields
   - Added customer creation/finding logic
   - Uses business settings for invoice prefix
   - Improved error handling

2. **`src/components/invoices/invoice-actions.tsx`** (UPDATED)
   - Added PDF download functionality
   - Improved print functionality
   - Added loading states

3. **`src/app/dashboard/invoices/[id]/invoice-client-wrapper.tsx`** (NEW)
   - Client wrapper for invoice display
   - Enables PDF generation from server-rendered content

4. **`src/lib/utils/pdf-generator.ts`** (NEW)
   - PDF generation utility using jsPDF and html2canvas
   - Handles multi-page documents
   - High-quality rendering

5. **`package.json`** (UPDATED)
   - Added `jspdf` and `html2canvas` dependencies

## How to Use

### Creating an Invoice

1. Go to `/dashboard/invoices/new`
2. Fill in customer information (or select existing customer)
3. Add invoice items
4. Set discount and tax rate (defaults from business settings)
5. Click "Save Invoice" or "Save & Mark as Sent"
6. Invoice will be saved and you'll be redirected to the invoice detail page

### Downloading PDF

1. Go to invoice detail page (`/dashboard/invoices/{id}`)
2. Click "Download PDF" button
3. PDF will be generated and downloaded automatically
4. Filename: `Invoice-{INVOICE_NUMBER}-{DATE}.pdf`

### Printing Invoice

1. Go to invoice detail page
2. Click "Print Invoice" button
3. Browser print dialog will open
4. You can save as PDF from the print dialog

## Database Schema

### Invoices Table
- `id` (UUID, primary key)
- `invoice_number` (string, required)
- `customer_id` (UUID, foreign key to `customers`)
- `issue_date` (date, required)
- `due_date` (date, nullable)
- `subtotal` (decimal, required)
- `tax_amount` (decimal, required)
- `discount_amount` (decimal, required)
- `total_amount` (decimal, required)
- `status` (string, required)
- `notes` (text, nullable)
- `tenant_id` (UUID, nullable)
- `created_at` (timestamp)
- `updated_at` (timestamp)

### Invoice Items Table
- `id` (UUID, primary key)
- `invoice_id` (UUID, foreign key to `invoices`)
- `product_id` (UUID, nullable, foreign key to `products`)
- `product_name` (string, required)
- `product_sku` (string, nullable)
- `description` (text, nullable)
- `quantity` (decimal, required)
- `unit_price` (decimal, required)
- `line_total` (decimal, required)

## Troubleshooting

### Invoice Not Saving

1. **Check browser console for errors**
2. **Verify customer is created/found**:
   - Check if customer exists in `customers` table
   - Verify `customer_id` is set correctly

3. **Check database constraints**:
   - Run `scripts/check-invoices-table-schema.sql` to verify table structure
   - Ensure all required fields are provided

4. **Check RLS policies**:
   - Verify RLS policies allow INSERT on `invoices` and `invoice_items` tables
   - Check if `tenant_id` is required

### PDF Download Not Working

1. **Check browser console for errors**
2. **Verify packages are installed**:
   ```bash
   npm install jspdf html2canvas
   ```

3. **Check if invoice element is found**:
   - Invoice template should have `data-invoice-content` attribute
   - Check browser console for "Invoice content not found" error

4. **Try printing instead**:
   - Use "Print Invoice" button
   - Save as PDF from browser print dialog

### Invoice Number Not Generating

1. **Check business settings**:
   - Verify `invoice_prefix` is set in business settings
   - Default is "ELD" if not set

2. **Check existing invoices**:
   - Verify invoices table has data
   - Check if invoice numbers are in correct format

## Testing

### Test Invoice Creation

1. Create a new invoice with:
   - Customer name: "Test Customer"
   - At least one item
   - Save invoice

2. Verify:
   - Invoice is saved in database
   - Invoice number is generated (e.g., "ELD-0001")
   - Customer is created/found
   - Invoice items are saved

### Test PDF Download

1. Open an invoice detail page
2. Click "Download PDF"
3. Verify:
   - PDF is downloaded
   - PDF contains all invoice information
   - PDF is readable and formatted correctly

## Next Steps

1. **Test invoice creation** - Create a test invoice and verify it's saved
2. **Test PDF download** - Download a PDF and verify it's correct
3. **Verify invoices list** - Check that saved invoices appear in the invoices list
4. **Test customer creation** - Verify customers are created when creating invoices

