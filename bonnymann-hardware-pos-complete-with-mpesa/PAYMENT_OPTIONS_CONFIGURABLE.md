# Payment Options Now Configurable

## Summary

Payment options for invoices are now fully configurable through the business settings page. No more hardcoded values!

## What Changed

### 1. Database Schema
Added payment option columns to `business_settings` table:
- `bank_account_name` (TEXT)
- `bank_name` (TEXT)
- `bank_account_number` (TEXT)
- `bank_swift_code` (TEXT, optional)
- `bank_branch` (TEXT, optional)
- `mpesa_paybill_number` (TEXT)
- `mpesa_business_number` (TEXT, optional)
- `payment_options_enabled` (BOOLEAN)
- `show_bank_transfer` (BOOLEAN)
- `show_mpesa` (BOOLEAN)

### 2. Invoice Template
Updated `src/components/invoices/invoice-template.tsx` to:
- Read payment options from `businessSettings` instead of hardcoded values
- Conditionally show/hide payment options based on settings
- Display bank transfer and M-Pesa options based on configuration

### 3. Settings Page
Added new "Payment Options" section to settings page (`src/app/dashboard/settings/page.tsx`):
- Toggle to enable/disable payment options on invoices
- Bank Transfer configuration:
  - Bank Name (required)
  - Account Name
  - Account Number
  - Branch
  - SWIFT Code
- M-Pesa configuration:
  - Paybill Number (required)
  - Business Number (optional)
- Toggle to show/hide each payment method

### 4. Types Updated
- Updated `BusinessSettingsRow` interface
- Updated `UpdateBusinessSettingsData` type
- Updated database types in `src/types/database.ts`

## How to Use

### Step 1: Run Database Migration
Run the SQL script to add payment option columns:

```sql
-- Run: scripts/add-payment-options-to-business-settings.sql
```

### Step 2: Configure Payment Options
1. Go to Settings page (`/dashboard/settings`)
2. Scroll to "Payment Options" section
3. Configure your payment details:
   - Enable/disable payment options on invoices
   - Enter bank transfer details
   - Enter M-Pesa paybill number
   - Toggle which payment methods to show
4. Click "Save Settings"

### Step 3: Verify on Invoice
1. Create or view an invoice
2. Check the "Payment Options" section
3. Verify your configured payment details are displayed

## Features

### ✅ Configurable Bank Transfer
- Bank name (required)
- Account name
- Account number
- Branch name
- SWIFT code (optional)
- Can be shown/hidden independently

### ✅ Configurable M-Pesa
- Paybill number (required)
- Business number (optional)
- Account number uses invoice number (automatic)
- Can be shown/hidden independently

### ✅ Flexible Display
- Enable/disable payment options entirely
- Show/hide bank transfer independently
- Show/hide M-Pesa independently
- Only shows configured payment methods

## Default Values

If not configured, the system uses these defaults:
- **Bank Account Name**: Eldocity Paints & Hardware
- **Bank Name**: KCB Bank Kenya
- **Account Number**: 1234567890
- **M-Pesa Paybill**: 522533
- **Payment Options Enabled**: true
- **Show Bank Transfer**: true
- **Show M-Pesa**: true

## Files Modified

1. ✅ `scripts/add-payment-options-to-business-settings.sql` - Database migration
2. ✅ `src/types/database.ts` - Updated BusinessSettings type
3. ✅ `src/types/index.ts` - Updated UpdateBusinessSettingsData type
4. ✅ `src/components/invoices/invoice-template.tsx` - Read from settings
5. ✅ `src/app/dashboard/settings/page.tsx` - Added payment options UI
6. ✅ `src/lib/services/business-settings-service.ts` - Updated interface and defaults

## Migration Steps

1. **Run SQL Script**:
   ```sql
   -- Run in Supabase SQL Editor
   -- scripts/add-payment-options-to-business-settings.sql
   ```

2. **Update Existing Settings** (optional):
   ```sql
   -- Update existing business_settings with your payment details
   UPDATE business_settings
   SET 
     bank_account_name = 'Your Account Name',
     bank_name = 'Your Bank Name',
     bank_account_number = 'Your Account Number',
     mpesa_paybill_number = 'Your Paybill Number',
     payment_options_enabled = true,
     show_bank_transfer = true,
     show_mpesa = true
   WHERE id = 'your-settings-id';
   ```

3. **Test Configuration**:
   - Go to Settings page
   - Configure payment options
   - Save settings
   - View an invoice to verify

## Benefits

1. ✅ **No Code Changes Required** - Update payment details through UI
2. ✅ **Flexible Configuration** - Show/hide payment methods as needed
3. ✅ **Multi-Tenant Support** - Each tenant can have different payment options
4. ✅ **Easy Updates** - Change payment details without deploying code
5. ✅ **Professional** - Payment options are properly configured and displayed

## Notes

- M-Pesa account number on invoices automatically uses the invoice number
- Only configured payment methods are displayed on invoices
- Payment options can be completely disabled if not needed
- Bank transfer and M-Pesa can be shown/hidden independently
- All payment fields are optional except bank_name and mpesa_paybill_number (when enabled)

## Troubleshooting

### Payment Options Not Showing on Invoice
1. Check if `payment_options_enabled` is set to `true` in settings
2. Verify at least one payment method is enabled (bank transfer or M-Pesa)
3. For bank transfer: ensure `bank_name` is set
4. For M-Pesa: ensure `mpesa_paybill_number` is set

### Settings Not Saving
1. Check browser console for errors
2. Verify database columns were added successfully
3. Check RLS policies allow UPDATE on business_settings
4. Verify user has permission to update settings

### Default Values Not Working
1. Check if business_settings record exists
2. Verify default values in `business-settings-service.ts`
3. Run the SQL script to update existing records with defaults

## Status

✅ **Complete** - Payment options are now fully configurable!

You can now manage all payment options through the settings page without any code changes.

