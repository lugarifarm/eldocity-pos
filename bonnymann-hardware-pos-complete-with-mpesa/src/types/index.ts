// FILE: src/types/index.ts
// COMPLETE TYPES INDEX WITH INVOICE TYPES - FIXED INVOICE STATUS

import { Database } from './database'

// Utility types for easier database access
export type Tables<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row']
export type Enums<T extends keyof Database['public']['Enums']> = Database['public']['Enums'][T]

// Main entity types
export type Profile = Tables<'profiles'>
export type Product = Tables<'products'>
export type Category = Tables<'categories'>
export type Supplier = Tables<'suppliers'>
export type Customer = Tables<'customers'>
export type Sale = Tables<'sales'>
export type SaleItem = Tables<'sale_items'>
export type Purchase = Tables<'purchases'>
export type PurchaseItem = Tables<'purchase_items'>
export type StockMovement = Tables<'stock_movements'>
export type Expense = Tables<'expenses'>
export type SMSCampaign = Tables<'sms_campaigns'>
export type SMSLog = Tables<'sms_logs'>

// Invoice types
export type Invoice = Tables<'invoices'>
export type InvoiceItem = Tables<'invoice_items'>
export type BusinessSettings = Tables<'business_settings'>

// Enum types
export type UserRole = Enums<'user_role'>
export type PaymentMethod = Enums<'payment_method'>
export type TransactionStatus = Enums<'transaction_status'>
export type StockStatus = Enums<'stock_status'>
export type InvoiceStatus = 'generated' | 'sent' | 'paid' | 'overdue' | 'cancelled'

// Extended types with relationships
export type ProductWithRelations = Product & {
  category?: Category
  supplier?: Supplier
}

export type SaleWithRelations = Sale & {
  customer?: Customer
  cashier?: Profile
  sale_items?: (SaleItem & {
    product?: Product
  })[]
}

export type PurchaseWithRelations = Purchase & {
  supplier?: Supplier
  created_by?: Profile
  purchase_items?: (PurchaseItem & {
    product?: Product
  })[]
}

// Invoice with relationships
export type InvoiceWithRelations = Invoice & {
  customer?: Customer
  created_by?: Profile
  invoice_items?: (InvoiceItem & {
    product?: Product
  })[]
}

// Form types for creating/updating entities
export type CreateProductData = {
  name: string
  description?: string
  sku: string
  barcode?: string
  category_id?: string
  supplier_id?: string
  cost_price: number
  selling_price: number
  current_stock: number
  minimum_stock: number
  maximum_stock?: number
  unit: string
  image_url?: string
}

export type UpdateProductData = Partial<CreateProductData>

export type CreateCustomerData = {
  name: string
  phone?: string
  email?: string
  address?: string
  credit_limit?: number
}

export type UpdateCustomerData = Partial<CreateCustomerData>

export type CreateSaleData = {
  customer_id?: string
  payment_method: PaymentMethod
  payment_reference?: string
  mpesa_receipt_number?: string
  discount_amount?: number
  notes?: string
  items: {
    product_id: string
    quantity: number
    unit_price: number
  }[]
}

// Invoice creation types
export type CreateInvoiceData = {
  customer_id?: string
  customer_name: string
  customer_phone?: string
  customer_email?: string
  customer_address?: string
  discount_amount?: number
  notes?: string
  terms_conditions?: string
  due_date?: string
  items: {
    product_id?: string
    product_name: string
    product_sku?: string
    description?: string
    quantity: number
    unit_price: number
  }[]
}

export type UpdateInvoiceData = Partial<CreateInvoiceData> & {
  status?: InvoiceStatus
  paid_date?: string
}

export type CreatePurchaseData = {
  supplier_id?: string
  notes?: string
  items: {
    product_id: string
    quantity: number
    unit_cost: number
  }[]
}

export type CreateExpenseData = {
  description: string
  amount: number
  category: string
  payment_method: PaymentMethod
  reference?: string
}

export type CreateSMSCampaignData = {
  title: string
  message: string
  recipients: string[] // phone numbers
  scheduled_at?: string
}

// Business settings update type
export type UpdateBusinessSettingsData = Partial<{
  business_name: string
  business_address: string
  business_phone: string
  business_email: string
  business_website: string
  logo_url: string
  primary_color: string
  secondary_color: string
  invoice_prefix: string
  invoice_terms: string
  tax_rate: number
  default_due_days: number
  currency: string
  date_format: string
}>

// Dashboard statistics types
export type DashboardStats = {
  totalSales: number
  totalRevenue: number
  totalProducts: number
  lowStockCount: number
  todaySales: number
  todayRevenue: number
  monthlyGrowth: number
  topSellingProducts: {
    product: Product
    totalSold: number
    revenue: number
  }[]
  recentSales: SaleWithRelations[]
  stockAlerts: Product[]
  // Invoice stats
  totalInvoices: number
  pendingInvoices: number
  overdueInvoices: number
  monthlyInvoiceRevenue: number
}

// Chart data types
export type ChartData = {
  name: string
  value: number
  color?: string
}

export type SalesChartData = {
  date: string
  sales: number
  revenue: number
}

export type CategorySalesData = {
  category: string
  sales: number
  revenue: number
  percentage: number
}

// Invoice chart data
export type InvoiceChartData = {
  date: string
  invoices: number
  revenue: number
}

export type InvoiceStatusData = {
  status: InvoiceStatus
  count: number
  amount: number
  percentage: number
}

// M-Pesa specific types
export type MPesaSTKPushRequest = {
  phone: string
  amount: number
  reference: string
  description: string
}

export type MPesaSTKPushResponse = {
  MerchantRequestID: string
  CheckoutRequestID: string
  ResponseCode: string
  ResponseDescription: string
  CustomerMessage: string
}

export type MPesaCallbackData = {
  Body: {
    stkCallback: {
      MerchantRequestID: string
      CheckoutRequestID: string
      ResultCode: number
      ResultDesc: string
      CallbackMetadata?: {
        Item: {
          Name: string
          Value: string | number
        }[]
      }
    }
  }
}

// SMS Gateway types
export type SMSRequest = {
  to: string[]
  message: string
  from?: string
}

export type SMSResponse = {
  success: boolean
  messageId?: string
  cost?: number
  error?: string
}

// API Response types
export type ApiResponse<T = any> = {
  success: boolean
  data?: T
  error?: string
  message?: string
}

// Filter and pagination types
export type PaginationParams = {
  page: number
  limit: number
  search?: string
  sortBy?: string
  sortOrder?: 'asc' | 'desc'
}

export type ProductFilters = {
  category_id?: string
  supplier_id?: string
  status?: StockStatus
  min_price?: number
  max_price?: number
}

export type SaleFilters = {
  customer_id?: string
  payment_method?: PaymentMethod
  status?: TransactionStatus
  start_date?: string
  end_date?: string
}

// Invoice filters
export type InvoiceFilters = {
  customer_id?: string
  status?: InvoiceStatus
  start_date?: string
  end_date?: string
  min_amount?: number
  max_amount?: number
}

// Notification types
export type NotificationType = 'success' | 'error' | 'warning' | 'info'

export type Notification = {
  id: string
  type: NotificationType
  title: string
  message: string
  timestamp: Date
  read: boolean
}

// Barcode scanning types
export type BarcodeResult = {
  code: string
  format: string
}

// Print receipt types
export type ReceiptData = {
  sale: SaleWithRelations
  business: BusinessSettings
  printDate: Date
}

// Print invoice types
export type InvoiceData = {
  invoice: InvoiceWithRelations
  business: BusinessSettings
  printDate: Date
}

// Invoice email types
export type InvoiceEmailData = {
  invoice: InvoiceWithRelations
  business: BusinessSettings
  recipientEmail: string
  subject?: string
  message?: string
}

// Invoice reminder types
export type InvoiceReminder = {
  invoice: Invoice
  daysPastDue: number
  reminderType: 'gentle' | 'firm' | 'final'
}

// Invoice analytics types
export type InvoiceAnalytics = {
  totalInvoices: number
  totalRevenue: number
  paidInvoices: number
  paidRevenue: number
  pendingInvoices: number
  pendingRevenue: number
  overdueInvoices: number
  overdueRevenue: number
  averageInvoiceValue: number
  averagePaymentTime: number
  topCustomers: {
    customer: Customer
    invoiceCount: number
    totalRevenue: number
  }[]
}

// Invoice template types
export type InvoiceTemplate = {
  id: string
  name: string
  description: string
  template: 'standard' | 'modern' | 'minimal' | 'professional'
  colors: {
    primary: string
    secondary: string
    accent: string
  }
  layout: {
    header: boolean
    logo: boolean
    footer: boolean
    watermark: boolean
  }
}