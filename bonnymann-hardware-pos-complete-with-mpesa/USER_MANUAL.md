# Ombisi POS Systems - User Manual

**Version 1.0**  
**Last Updated: November 2025**

---

## Table of Contents

1. [Introduction](#introduction)
2. [Getting Started](#getting-started)
3. [User Roles & Permissions](#user-roles--permissions)
4. [Dashboard Overview](#dashboard-overview)
5. [Sales Management](#sales-management)
6. [Inventory Management](#inventory-management)
7. [Customer Management](#customer-management)
8. [Invoice Management](#invoice-management)
9. [Receipts](#receipts)
10. [Reports & Analytics](#reports--analytics)
11. [Profit Analysis](#profit-analysis)
12. [SMS Campaigns](#sms-campaigns)
13. [Expense Tracking](#expense-tracking)
14. [User Management](#user-management)
15. [Settings](#settings)
16. [Troubleshooting](#troubleshooting)

---

## Introduction

### About Ombisi POS Systems

Ombisi POS Systems is a comprehensive Point of Sale (POS) solution designed for hardware stores and retail businesses. The system helps you manage sales, inventory, customers, invoices, and financial reporting all in one place.

### Key Features

- **Sales Processing**: Process transactions with multiple payment methods (Cash, M-Pesa, Pesapal, Bank Transfer)
- **Inventory Management**: Track products, stock levels, and low stock alerts
- **Customer Management**: Maintain customer database with contact information
- **Invoice Generation**: Create and manage professional invoices
- **Receipt Management**: View and print sales receipts
- **Financial Reports**: Comprehensive reports including tax reports, sales trends, and profitability analysis
- **SMS Campaigns**: Send bulk SMS to customers via Africa's Talking
- **Expense Tracking**: Record and categorize business expenses
- **Multi-tenant Support**: Secure data isolation for multiple businesses

---

## Getting Started

### System Requirements

- Modern web browser (Chrome, Firefox, Safari, Edge)
- Internet connection
- Valid user account with appropriate role permissions

### Logging In

1. Navigate to the login page
2. Enter your username (format: `username@eldocity.shop`)
3. Enter your password
4. Click **"Sign In"**

### First Time Setup

If you're an administrator setting up the system for the first time:

1. **Configure Business Settings**:
   - Go to **Settings** → **Business Information**
   - Enter your business name, address, contact details
   - Set up payment options (Bank account, M-Pesa details)
   - Configure tax rate (default: 16% VAT)

2. **Add Initial Inventory**:
   - Go to **Inventory** → **Add Product**
   - Enter product details, pricing, and stock levels

3. **Create User Accounts**:
   - Go to **Users** → **Add User**
   - Create accounts for managers and cashiers

---

## User Roles & Permissions

The system supports three user roles with different access levels:

### Admin
- Full system access
- Can manage users, settings, and all business operations
- Access to all reports and analytics

### Manager
- Can process sales, manage inventory, and view reports
- Can manage expenses and SMS campaigns
- Cannot manage users or system settings

### Cashier
- Can process sales and view inventory
- Can manage customers and invoices
- Limited access to reports (view only)

---

## Dashboard Overview

The Dashboard provides a quick overview of your business performance.

### Key Metrics Displayed

1. **Today's Revenue**: Total sales revenue for today
2. **Month Revenue**: Total revenue for the current month
3. **Monthly Expenses**: Total expenses for the current month
4. **Net Profit**: Revenue minus expenses (with profit margin percentage)
5. **Total Products**: Number of active products in inventory
6. **Low Stock Alerts**: Products that need restocking

### Quick Actions

The dashboard includes quick action buttons for:
- New Sale
- Add Product
- Add Customer
- Scan Barcode
- Send SMS
- View Reports
- Stock Take
- Add Expense

---

## Sales Management

### Processing a Sale

1. Navigate to **Sales** → **New Sale**
2. **Add Products**:
   - Search for products by name or SKU
   - Or scan barcode using the barcode scanner
   - Click **"Add to Cart"** for each product
   - Adjust quantities as needed

3. **Select Customer** (Optional):
   - Search for existing customer
   - Or click **"Add New Customer"** to create one on the fly

4. **Apply Discount** (Optional):
   - Enter discount percentage if applicable

5. **Select Payment Method**:
   - **Cash**: Immediate payment, receipt generated
   - **M-Pesa**: STK Push payment via M-Pesa
   - **Pesapal**: Online payment gateway
   - **Bank Transfer**: Manual bank transfer

6. **Complete Sale**:
   - Review the order summary
   - Click **"Complete Sale"**
   - Receipt will be generated automatically

### Viewing Sales History

1. Go to **Sales** (from sidebar)
2. View list of all sales with:
   - Sale date and time
   - Customer name
   - Total amount
   - Payment method
   - Status

3. Use filters to:
   - Search by customer name
   - Filter by date range
   - Filter by payment method
   - Filter by status

### Barcode Scanning

1. Go to **Sales** → **Scan Barcode**
2. Use your device camera to scan product barcodes
3. Product will be automatically added to cart
4. Continue scanning or proceed to checkout

---

## Inventory Management

### Adding a New Product

1. Navigate to **Inventory** → **Add Product**
2. Fill in product details:
   - **Product Name** (required)
   - **SKU** (Stock Keeping Unit - optional but recommended)
   - **Description** (optional)
   - **Category**: Select from existing categories or click **"+"** to add new
   - **Supplier**: Select from existing suppliers or click **"+"** to add new
   - **Cost Price**: Purchase cost (VAT-inclusive)
   - **Selling Price**: Retail price (VAT-inclusive)
   - **Current Stock**: Initial quantity
   - **Minimum Stock**: Alert threshold
   - **Unit**: Measurement unit (e.g., pcs, kg, m)

3. Click **"Save Product"**

### Quick Add Category/Supplier

When adding a product, you can quickly add categories or suppliers:

1. Click the **"+"** button next to Category or Supplier dropdown
2. Enter the name
3. Click **"Add"**
4. The new category/supplier will be automatically selected

### Viewing Inventory

1. Go to **Inventory** from the sidebar
2. View all products in a table format with:
   - Product name and SKU
   - Category and Supplier
   - Current stock level
   - Selling price
   - Status (In Stock / Low Stock / Out of Stock)

3. **Filters Available**:
   - Search by product name or SKU
   - Filter by Category
   - Filter by Supplier
   - Filter by Status (All / In Stock / Low Stock / Out of Stock)

### Editing a Product

1. Go to **Inventory**
2. Click on the product you want to edit
3. Click **"Edit"** button
4. Update the fields
5. Click **"Save Changes"**

### Stock Management

#### Stock Take

1. Go to **Inventory** → **Stock Take**
2. Select products to update
3. Enter new stock quantities
4. Save changes

#### Low Stock Alerts

- Products with stock below minimum threshold are highlighted
- Dashboard shows count of low stock items
- Filter inventory by "Low Stock" status to see all items needing restocking

### Importing Products (CSV)

1. Go to **Inventory** → **Import**
2. Download the CSV template
3. Fill in product data following the template format
4. Upload the CSV file
5. Review and confirm import

---

## Customer Management

### Adding a New Customer

1. Navigate to **Customers** → **Add Customer**
2. Fill in customer details:
   - **Name** (required)
   - **Email** (optional)
   - **Phone** (optional)
   - **Address** (optional)
   - **Notes** (optional)

3. Click **"Save Customer"**

### Viewing Customers

1. Go to **Customers** from the sidebar
2. View customer list with:
   - Customer name
   - Contact information
   - Total purchases
   - Last purchase date

3. **Search and Filter**:
   - Search by name, email, or phone
   - Filter by active/inactive status

### Editing Customer Information

1. Go to **Customers**
2. Click on the customer you want to edit
3. Update information
4. Click **"Save Changes"**

### Customer Purchase History

- View all sales transactions for a specific customer
- Access from customer detail page or sales history

---

## Invoice Management

### Creating an Invoice

1. Navigate to **Invoices** → **New Invoice**
2. **Select or Create Customer**:
   - Search for existing customer
   - Or create new customer on the fly

3. **Add Invoice Items**:
   - Search and select products
   - Enter quantities
   - Prices are automatically calculated (VAT-inclusive)

4. **Set Invoice Details**:
   - Invoice date (defaults to today)
   - Due date
   - Discount (if applicable)
   - Payment terms

5. **Review Totals**:
   - Subtotal (Ex-VAT)
   - VAT amount
   - Total amount (VAT-inclusive)

6. **Save Invoice**:
   - Click **"Save as Draft"** to save for later
   - Click **"Generate Invoice"** to finalize

### Viewing Invoices

1. Go to **Invoices** from the sidebar
2. View invoice list with:
   - Invoice number
   - Customer name
   - Invoice date
   - Due date
   - Total amount
   - Status (Draft / Generated / Sent / Paid)

3. **Filters**:
   - Search by invoice number or customer
   - Filter by status
   - Filter by date range

### Invoice Actions

- **View**: View invoice details
- **Download PDF**: Download invoice as PDF
- **Send**: Email invoice to customer
- **Mark as Paid**: Update invoice status
- **Delete**: Remove invoice (only for drafts)

### Invoice Template

Invoices include:
- Business information (from settings)
- Customer details
- Invoice number and dates
- Itemized list with VAT breakdown
- Payment instructions (configurable in settings)

---

## Receipts

### Viewing Receipts

1. Go to **Receipts** from the sidebar
2. View all completed sales receipts with:
   - Receipt number
   - Sale date
   - Customer name
   - Total amount
   - Payment method

3. **Filters**:
   - Search by receipt number or customer
   - Filter by date range
   - Filter by payment method

### Receipt Actions

- **View**: Preview receipt in modal
- **Print**: Print receipt
- **Download PDF**: Download receipt as PDF
- **Email**: Send receipt to customer via email

### Receipt Information

Receipts display:
- Business information
- Receipt number and date
- Customer details (if available)
- Itemized list with quantities and prices
- Subtotal (Ex-VAT)
- VAT amount
- Total amount (VAT-inclusive)
- Payment method
- "Powered by Ombisi POS Systems" branding

---

## Reports & Analytics

Reports are available to **Admin** and **Manager** roles only.

### Overview Report

1. Go to **Reports** → **Overview** tab
2. View key metrics:
   - Total sales and revenue
   - Total expenses
   - Net profit
   - Total customers and products
   - Monthly revenue, expenses, and net profit
   - Expense categories breakdown
   - Top selling products

### Tax Report (VAT)

1. Go to **Reports** → **Tax Report** tab
2. Select period:
   - Current Month
   - Last Month
   - Current Quarter
   - Current Year

3. View:
   - **VAT Collected**: VAT from sales
   - **VAT Paid**: VAT on expenses
   - **Net VAT Payable**: VAT collected minus VAT paid
   - Monthly tax summary (last 6 months)

### Sales Trends

1. Go to **Reports** → **Sales Trends** tab
2. Select trend period:
   - Daily
   - Weekly
   - Monthly

3. View:
   - Current period vs previous period comparison
   - Growth percentage
   - Day-of-week performance analysis
   - Visual charts and graphs

### Slow-Moving Stock Report

1. Go to **Reports** → **Slow-Moving Stock** tab
2. View:
   - Items not sold in 30/60/90+ days
   - Total quantity of slow-moving stock
   - Value tied up in slow items
   - Aging analysis breakdown

---

## Profit Analysis

Available to **Admin** and **Manager** roles.

### Accessing Profit Analysis

1. Go to **Profit Analysis** from the sidebar
2. View comprehensive profitability metrics

### Key Metrics

- **Gross Profit per Product**: Revenue minus cost for each product
- **Profit Margin Percentage**: Profit as percentage of revenue
- **Most Profitable Items**: Top products by profit margin
- **Least Profitable Items**: Products with lowest margins
- **Overall Store Profitability**: Total profit and margin

### Features

- **Search**: Search products by name
- **Sort**: Sort by profit, margin, or revenue
- **Export**: Export data to CSV for further analysis

---

## SMS Campaigns

Available to **Admin** and **Manager** roles.

### Creating an SMS Campaign

1. Navigate to **SMS** → **New Campaign**
2. **Compose Message**:
   - Enter your message (max 160 characters per SMS)
   - Preview message length and cost

3. **Select Recipients**:
   - Select customers from the list
   - Or manually enter phone numbers
   - Phone numbers are automatically validated and formatted

4. **Review**:
   - Check recipient count
   - Review total cost
   - Preview message

5. **Send**:
   - Click **"Send SMS"**
   - Campaign will be created and messages sent

### Viewing SMS Campaigns

1. Go to **SMS** from the sidebar
2. View campaign list with:
   - Campaign name/date
   - Recipient count
   - Sent/Failed counts
   - Total cost
   - Status

### Campaign Details

1. Click **"View Details"** on any campaign
2. View:
   - Campaign overview
   - Delivery statistics
   - Individual SMS delivery logs with status

### SMS Balance

- Current balance displayed on SMS page
- **Refresh** button to update balance
- **Top Up Balance** links to Africa's Talking top-up page
- Balance auto-refreshes every 30 seconds

### SMS Configuration

SMS functionality requires:
- Africa's Talking API credentials
- Valid sender ID
- Sufficient account balance

Contact your administrator for SMS setup.

---

## Expense Tracking

Available to **Admin** and **Manager** roles.

### Adding an Expense

1. Navigate to **Expenses** → **Add Expense**
2. Fill in expense details:
   - **Description** (required): What the expense is for
   - **Amount** (required): Expense amount
   - **Category** (required): Select from:
     - Rent & Utilities
     - Office Supplies
     - Marketing & Advertising
     - Travel & Transportation
     - Professional Services
     - Equipment & Maintenance
     - Other
   - **Vendor/Supplier** (required):
     - Select from existing suppliers
     - Or click **"+"** to add new supplier
     - Or enter custom vendor name
   - **Payment Method**: Cash, Bank Transfer, M-Pesa, Credit Card
   - **Reference**: Receipt number or transaction reference
   - **Date**: Expense date (defaults to today)

3. Click **"Save Expense"**

### Viewing Expenses

1. Go to **Expenses** from the sidebar
2. View expense list with:
   - Expense date
   - Description
   - Category
   - Amount
   - Payment method

3. **Statistics Displayed**:
   - Total expenses (all time)
   - This month's expenses
   - Last month's expenses
   - Month-over-month trend

4. **Filters**:
   - Search by description or category
   - Filter by category
   - Filter by payment method
   - Filter by date range

### Exporting Expenses

1. Go to **Expenses**
2. Apply any filters you want
3. Click **"Export CSV"**
4. CSV file will download with:
   - Date
   - Description
   - Category
   - Amount
   - Payment Method
   - Reference

### Expense Categories in Reports

Expenses are automatically included in:
- **Dashboard**: Monthly expenses and net profit calculations
- **Reports → Overview**: Expense breakdown by category
- **Reports → Tax Report**: VAT paid on expenses

---

## User Management

Available to **Admin** role only.

### Adding a New User

1. Navigate to **Users** → **Add User**
2. Fill in user details:
   - **Username** (required): Format `username@eldocity.shop`
   - **Password** (required): Minimum 6 characters
   - **Full Name** (optional): Will use username if not provided
   - **Role** (required): Admin, Manager, or Cashier

3. Click **"Create User"**

### Viewing Users

1. Go to **Users** from the sidebar
2. View user list with:
   - Username/Email
   - Full Name
   - Role
   - Created date
   - Last sign-in
   - Email confirmation status

### Managing Users

- **Edit**: Update user information (role, name)
- **Delete**: Remove user account (use with caution)
- **Reset Password**: Reset user password (admin only)

---

## Settings

Available to **Admin** and **Manager** roles.

### Business Information

1. Go to **Settings** → **Business Information**
2. Configure:
   - Business name
   - Business address
   - Contact information (phone, email)
   - Tax identification number
   - Logo (if applicable)

### Payment Options

Configure payment method details:

1. **Bank Transfer**:
   - Bank name
   - Account name
   - Account number
   - Enable/disable option

2. **M-Pesa**:
   - M-Pesa number
   - Business name
   - Enable/disable option

3. **Cash**:
   - Always enabled

These settings appear on invoices and receipts.

### Tax Settings

- Set default VAT rate (default: 16%)
- Tax rate is used in all calculations

### System Settings

- Currency settings
- Date format
- Other system preferences

---

## Troubleshooting

### Common Issues

#### Cannot Log In

- Verify username format: `username@eldocity.shop`
- Check password is correct
- Contact administrator if account is locked

#### Products Not Showing

- Check if product is marked as "Active"
- Verify stock level is above 0 (if filtering by availability)
- Check category/supplier filters

#### Sales Not Recording

- Ensure sale status is "Completed"
- Check internet connection
- Verify payment was successful

#### Receipts Not Generating

- Only "Completed" sales generate receipts
- Check if sale was processed successfully
- Verify customer email if emailing receipt

#### SMS Not Sending

- Check SMS account balance
- Verify Africa's Talking credentials are configured
- Check phone number format (must include country code)
- Some numbers may be blacklisted (contact recipient)

#### Reports Not Loading

- Ensure you have appropriate role (Admin or Manager)
- Check date range selection
- Verify there is data for the selected period

### Getting Help

- Contact your system administrator
- Check error messages for specific details
- Review this manual for step-by-step instructions

---

## Best Practices

### Daily Operations

1. **Start of Day**:
   - Review dashboard for low stock alerts
   - Check pending invoices
   - Verify cash float

2. **During Day**:
   - Process sales accurately
   - Update inventory as needed
   - Record expenses immediately

3. **End of Day**:
   - Review daily sales report
   - Reconcile cash and payments
   - Check for any discrepancies

### Inventory Management

- Set realistic minimum stock levels
- Update stock after receiving deliveries
- Use stock take feature regularly
- Review slow-moving stock report monthly

### Financial Management

- Record all expenses promptly
- Review tax reports monthly
- Export expense data for accounting
- Monitor profit margins regularly

### Customer Management

- Keep customer information up to date
- Use customer selection for all sales
- Send receipts via email when possible
- Use SMS campaigns for promotions

---

## Appendix

### Keyboard Shortcuts

- **Ctrl/Cmd + K**: Quick search (where available)
- **Esc**: Close modals/dialogs

### Data Export Formats

- **CSV**: Expenses, Profit Analysis
- **PDF**: Invoices, Receipts

### Browser Compatibility

- Chrome (recommended)
- Firefox
- Safari
- Edge

### Mobile Access

The system is responsive and can be accessed on tablets and smartphones for:
- Sales processing
- Inventory viewing
- Receipt viewing
- Basic reporting

---

## Version History

- **Version 1.0** (November 2025): Initial release
  - Sales management
  - Inventory management
  - Customer management
  - Invoice and receipt generation
  - Financial reports
  - Profit analysis
  - SMS campaigns
  - Expense tracking
  - Multi-tenant support

---

## Support

For technical support or questions:
- Contact your system administrator
- Refer to this user manual
- Check system settings for contact information

---

**© 2025 Ombisi POS Systems. All rights reserved.**

*This manual is subject to updates as new features are added to the system.*

