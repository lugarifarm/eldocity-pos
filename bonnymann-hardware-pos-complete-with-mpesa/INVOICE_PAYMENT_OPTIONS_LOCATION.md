# Invoice Payment Options Location

## Current Location

Payment options are **hardcoded** in the invoice template file:
- **File**: `src/components/invoices/invoice-template.tsx`
- **Lines**: 198-210

## Current Payment Options (Hardcoded)

```typescript
{/* Payment Methods */}
<div>
  <h3 className="text-lg font-semibold text-gray-900 mb-3">Payment Options</h3>
  <div className="text-sm text-gray-600 space-y-2">
    <p><strong>Bank Transfer:</strong></p>
    <p>Account Name: Eldocity Paints & Hardware</p>
    <p>Bank: KCB Bank Kenya</p>
    <p>Account: 1234567890</p>
    <p className="mt-3"><strong>M-Pesa:</strong></p>
    <p>Paybill: 522533</p>
    <p>Account: {invoice.invoice_number}</p>
  </div>
</div>
```

## How to Change Payment Options

### Option 1: Direct Edit (Quick Fix)
1. Open `src/components/invoices/invoice-template.tsx`
2. Find lines 198-210
3. Update the hardcoded values:
   - Account Name
   - Bank Name
   - Account Number
   - M-Pesa Paybill Number

### Option 2: Make Configurable (Recommended)
Add payment options to business settings so they can be configured through the UI:

1. **Add columns to business_settings table**:
   - `bank_account_name` (TEXT)
   - `bank_name` (TEXT)
   - `bank_account_number` (TEXT)
   - `mpesa_paybill_number` (TEXT)

2. **Update BusinessSettings type** to include these fields

3. **Update invoice template** to read from `businessSettings` instead of hardcoded values

4. **Add UI in settings page** to configure payment options

## Files to Modify

### For Quick Edit:
- `src/components/invoices/invoice-template.tsx` (lines 198-210)

### For Making Configurable:
- `scripts/create-business-settings-table.sql` - Add payment option columns
- `src/types/database.ts` - Update BusinessSettings type
- `src/types/index.ts` - Update BusinessSettings type
- `src/components/invoices/invoice-template.tsx` - Read from businessSettings
- `src/app/dashboard/settings/page.tsx` - Add UI for payment options

## Example: Making Payment Options Configurable

### Step 1: Add Columns to Database
```sql
ALTER TABLE business_settings
ADD COLUMN IF NOT EXISTS bank_account_name TEXT,
ADD COLUMN IF NOT EXISTS bank_name TEXT,
ADD COLUMN IF NOT EXISTS bank_account_number TEXT,
ADD COLUMN IF NOT EXISTS mpesa_paybill_number TEXT;
```

### Step 2: Update Template to Use Settings
```typescript
{/* Payment Methods */}
<div>
  <h3 className="text-lg font-semibold text-gray-900 mb-3">Payment Options</h3>
  <div className="text-sm text-gray-600 space-y-2">
    {businessSettings.bank_name && (
      <>
        <p><strong>Bank Transfer:</strong></p>
        {businessSettings.bank_account_name && (
          <p>Account Name: {businessSettings.bank_account_name}</p>
        )}
        <p>Bank: {businessSettings.bank_name}</p>
        {businessSettings.bank_account_number && (
          <p>Account: {businessSettings.bank_account_number}</p>
        )}
      </>
    )}
    {businessSettings.mpesa_paybill_number && (
      <>
        <p className="mt-3"><strong>M-Pesa:</strong></p>
        <p>Paybill: {businessSettings.mpesa_paybill_number}</p>
        <p>Account: {invoice.invoice_number}</p>
      </>
    )}
  </div>
</div>
```

## Current Values

- **Account Name**: Eldocity Paints & Hardware
- **Bank**: KCB Bank Kenya
- **Account Number**: 1234567890
- **M-Pesa Paybill**: 522533
- **M-Pesa Account**: Uses invoice number (dynamic)

## Notes

- The M-Pesa account number uses the invoice number dynamically (already configurable)
- Bank transfer details are completely hardcoded
- Payment options are displayed on every invoice
- Consider making them configurable for multi-tenant setups or if business details change frequently

