# Fix Business Settings Issue

## Problem
The settings page shows "Settings Not Found" error because:
1. The `business_settings` table might not exist
2. The table might not have a `tenant_id` column
3. Settings might not be initialized
4. Settings are not being used consistently throughout the app

## Solution

### Step 1: Create/Verify Business Settings Table

Run this SQL in Supabase SQL Editor:

```sql
-- See: scripts/create-business-settings-table.sql
```

Or run the script directly:
```bash
# Copy the SQL from scripts/create-business-settings-table.sql
# Paste it in Supabase SQL Editor and run it
```

This will:
- Create the `business_settings` table if it doesn't exist
- Add all required columns
- Insert default Eldocity settings
- Set up automatic `updated_at` trigger

### Step 2: Verify Table Structure

Run this query to check if the table exists:

```sql
SELECT * FROM business_settings;
```

If no rows exist, the table will be created with default values when you first access the settings page.

### Step 3: Access Settings Page

1. Go to `/dashboard/settings`
2. The page will automatically:
   - Load existing settings if they exist
   - Create default settings if none exist
   - Display all settings fields

### Step 4: Save Settings

1. Update any settings you want to change
2. Click "Save Settings"
3. Settings will be saved to the database
4. These settings will now be used throughout the app:
   - Invoices
   - Receipts
   - Email templates
   - Business information displays

## How Settings Are Used

### In Invoices
- Business name, address, phone, email, website
- Invoice prefix (e.g., "ELD-001")
- Invoice terms & conditions
- Tax rate
- Currency
- Date format

### In Receipts
- Business name, address, phone, email
- Brand colors

### In Email Templates
- Business name, email
- Logo (if uploaded)

## Settings Fields

### Business Information
- **Business Name** (required)
- **Phone Number**
- **Email Address**
- **Physical Address**
- **Website**

### Branding
- **Primary Color** (hex code)
- **Secondary Color** (hex code)

### Invoice Settings
- **Invoice Prefix** (e.g., "ELD")
- **Default Due Days** (number of days)
- **Invoice Terms & Conditions** (text)

### Tax & Currency
- **Tax Rate** (percentage, e.g., 16.00)
- **Currency** (3-letter code, e.g., "KES")
- **Date Format** (e.g., "DD/MM/YYYY")

## Files Changed

1. **`src/lib/services/business-settings-service.ts`** (NEW)
   - Service for loading/saving business settings
   - Handles fallbacks and defaults
   - Works with or without tenant_id

2. **`src/app/dashboard/settings/page.tsx`** (UPDATED)
   - Uses the new business settings service
   - No longer requires tenant_id
   - Automatically initializes default settings
   - Full settings form with all fields

3. **`src/app/dashboard/invoices/[id]/page.tsx`** (UPDATED)
   - Uses business settings service
   - Proper fallback to defaults

4. **`src/app/dashboard/invoices/new/page.tsx`** (UPDATED)
   - Loads business settings on mount
   - Uses settings for invoice preview

## Troubleshooting

### Settings Still Not Found

1. **Check if table exists:**
   ```sql
   SELECT * FROM information_schema.tables 
   WHERE table_name = 'business_settings';
   ```

2. **Create table manually:**
   - Run `scripts/create-business-settings-table.sql` in Supabase SQL Editor

3. **Check RLS policies:**
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename = 'business_settings';
   ```
   - If RLS is enabled, make sure policies allow SELECT/INSERT/UPDATE

4. **Initialize settings:**
   - Go to `/dashboard/settings`
   - Click "Retry" if settings don't load
   - Settings will be automatically created

### Settings Not Saving

1. **Check browser console for errors**
2. **Check Supabase logs for database errors**
3. **Verify RLS policies allow UPDATE:**
   ```sql
   SELECT * FROM pg_policies 
   WHERE tablename = 'business_settings' 
   AND cmd = 'UPDATE';
   ```

### Settings Not Used in Invoices/Receipts

1. **Clear browser cache**
2. **Restart the development server**
3. **Check that settings are saved in database:**
   ```sql
   SELECT * FROM business_settings;
   ```

## Multi-Tenant Support

If you're using multi-tenant setup:

1. **Add tenant_id column** (if not exists):
   ```sql
   ALTER TABLE business_settings 
   ADD COLUMN IF NOT EXISTS tenant_id UUID;
   
   CREATE INDEX IF NOT EXISTS idx_business_settings_tenant_id 
   ON business_settings(tenant_id);
   ```

2. **Update service to filter by tenant_id:**
   - Modify `getBusinessSettings()` in `business-settings-service.ts`
   - Add tenant_id filter when querying

3. **Update settings page:**
   - Get tenant_id from user profile
   - Filter settings by tenant_id

## Default Settings

If no settings exist, the app uses these defaults:

- **Business Name**: Eldocity Paints & Hardware
- **Address**: P.O Box 7973-30100 Eldoret
- **Phone**: 0769890350
- **Email**: eldocitypaintsandhardware@gmail.com
- **Website**: www.eldocity.shop
- **Primary Color**: #059669
- **Secondary Color**: #047857
- **Invoice Prefix**: ELD
- **Tax Rate**: 16%
- **Currency**: KES
- **Default Due Days**: 30

## Testing

1. **Test Settings Page:**
   - Go to `/dashboard/settings`
   - Verify all fields are visible
   - Update a field and save
   - Verify success message

2. **Test Settings Usage:**
   - Create a new invoice
   - Verify business information is correct
   - Check invoice preview
   - Verify invoice terms are correct

3. **Test Defaults:**
   - Delete settings from database
   - Reload settings page
   - Verify defaults are loaded
   - Verify settings can be saved

## Next Steps

1. Run the SQL script to create/verify table
2. Access settings page to initialize defaults
3. Update settings with your business information
4. Verify settings are used in invoices/receipts
5. Test all functionality

