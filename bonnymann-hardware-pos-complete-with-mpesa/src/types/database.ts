// Database types for Supabase
// TODO: Regenerate this file using: ./regenerate-types-npx.sh
// or copy from Supabase Dashboard → Settings → API → TypeScript types

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: {
          id: string
          email: string | null
          full_name: string | null
          avatar_url: string | null
          role: Database['public']['Enums']['user_role'] | null
          created_at: string
          updated_at: string
          tenant_id: string | null
        }
        Insert: {
          id: string
          email?: string | null
          full_name?: string | null
          avatar_url?: string | null
          role?: Database['public']['Enums']['user_role'] | null
          created_at?: string
          updated_at?: string
          tenant_id?: string | null
        }
        Update: {
          id?: string
          email?: string | null
          full_name?: string | null
          avatar_url?: string | null
          role?: Database['public']['Enums']['user_role'] | null
          created_at?: string
          updated_at?: string
          tenant_id?: string | null
        }
      }
      products: {
        Row: {
          id: string
          name: string
          description: string | null
          sku: string
          barcode: string | null
          category_id: string | null
          supplier_id: string | null
          cost_price: number
          selling_price: number
          current_stock: number
          minimum_stock: number
          maximum_stock: number | null
          unit: string
          status: string
          is_active: boolean
          image_url: string | null
          tenant_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          sku: string
          barcode?: string | null
          category_id?: string | null
          supplier_id?: string | null
          cost_price: number
          selling_price: number
          current_stock?: number
          minimum_stock?: number
          maximum_stock?: number | null
          unit?: string
          status?: string
          is_active?: boolean
          image_url?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          sku?: string
          barcode?: string | null
          category_id?: string | null
          supplier_id?: string | null
          cost_price?: number
          selling_price?: number
          current_stock?: number
          minimum_stock?: number
          maximum_stock?: number | null
          unit?: string
          status?: string
          is_active?: boolean
          image_url?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      categories: {
        Row: {
          id: string
          name: string
          description: string | null
          is_active: boolean
          tenant_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          description?: string | null
          is_active?: boolean
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          description?: string | null
          is_active?: boolean
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      suppliers: {
        Row: {
          id: string
          name: string
          contact_person: string | null
          phone: string | null
          email: string | null
          address: string | null
          is_active: boolean
          tenant_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          contact_person?: string | null
          phone?: string | null
          email?: string | null
          address?: string | null
          is_active?: boolean
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          contact_person?: string | null
          phone?: string | null
          email?: string | null
          address?: string | null
          is_active?: boolean
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      customers: {
        Row: {
          id: string
          name: string
          phone: string | null
          email: string | null
          address: string | null
          credit_limit: number | null
          tenant_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          phone?: string | null
          email?: string | null
          address?: string | null
          credit_limit?: number | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          phone?: string | null
          email?: string | null
          address?: string | null
          credit_limit?: number | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      sales: {
        Row: {
          id: string
          sale_number: string | null
          customer_name: string
          customer_phone: string | null
          payment_method: string
          subtotal: number
          tax_amount: number
          total_amount: number
          sale_date: string
          status: string | null
          tenant_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          sale_number?: string | null
          customer_name: string
          customer_phone?: string | null
          payment_method: string
          subtotal: number
          tax_amount: number
          total_amount: number
          sale_date?: string
          status?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          sale_number?: string | null
          customer_name?: string
          customer_phone?: string | null
          payment_method?: string
          subtotal?: number
          tax_amount?: number
          total_amount?: number
          sale_date?: string
          status?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      sale_items: {
        Row: {
          id: string
          sale_id: string
          product_id: string
          quantity: number
          unit_price: number
          total_price: number
          tenant_id: string | null
          created_at: string
        }
        Insert: {
          id?: string
          sale_id: string
          product_id: string
          quantity: number
          unit_price: number
          total_price: number
          tenant_id?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          sale_id?: string
          product_id?: string
          quantity?: number
          unit_price?: number
          total_price?: number
          tenant_id?: string | null
          created_at?: string
        }
      }
      invoices: {
        Row: {
          id: string
          invoice_number: string
          customer_id: string | null
          issue_date: string
          due_date: string | null
          subtotal: number
          tax_amount: number
          discount_amount: number
          total_amount: number
          status: string
          notes: string | null
          tenant_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          invoice_number: string
          customer_id?: string | null
          issue_date: string
          due_date?: string | null
          subtotal: number
          tax_amount: number
          discount_amount?: number
          total_amount: number
          status?: string
          notes?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          invoice_number?: string
          customer_id?: string | null
          issue_date?: string
          due_date?: string | null
          subtotal?: number
          tax_amount?: number
          discount_amount?: number
          total_amount?: number
          status?: string
          notes?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      invoice_items: {
        Row: {
          id: string
          invoice_id: string
          product_id: string | null
          product_name: string
          quantity: number
          unit_price: number
          total: number
          created_at: string
        }
        Insert: {
          id?: string
          invoice_id: string
          product_id?: string | null
          product_name: string
          quantity: number
          unit_price: number
          total: number
          created_at?: string
        }
        Update: {
          id?: string
          invoice_id?: string
          product_id?: string | null
          product_name?: string
          quantity?: number
          unit_price?: number
          total?: number
          created_at?: string
        }
      }
      stock_movements: {
        Row: {
          id: string
          product_id: string
          movement_type: string
          quantity_change: number
          notes: string | null
          reference_type: string | null
          reference_id: string | null
          created_by: string | null
          created_at: string
        }
        Insert: {
          id?: string
          product_id: string
          movement_type: string
          quantity_change: number
          notes?: string | null
          reference_type?: string | null
          reference_id?: string | null
          created_by?: string | null
          created_at?: string
        }
        Update: {
          id?: string
          product_id?: string
          movement_type?: string
          quantity_change?: number
          notes?: string | null
          reference_type?: string | null
          reference_id?: string | null
          created_by?: string | null
          created_at?: string
        }
      }
      business_settings: {
        Row: {
          id: string
          business_name: string
          business_address: string | null
          business_phone: string | null
          business_email: string | null
          business_website: string | null
          logo_url: string | null
          primary_color: string
          secondary_color: string
          invoice_prefix: string
          invoice_terms: string
          tax_rate: number
          default_due_days: number
          currency: string
          date_format: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          business_name: string
          business_address?: string | null
          business_phone?: string | null
          business_email?: string | null
          business_website?: string | null
          logo_url?: string | null
          primary_color?: string
          secondary_color?: string
          invoice_prefix?: string
          invoice_terms?: string
          tax_rate?: number
          default_due_days?: number
          currency?: string
          date_format?: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          business_name?: string
          business_address?: string | null
          business_phone?: string | null
          business_email?: string | null
          business_website?: string | null
          logo_url?: string | null
          primary_color?: string
          secondary_color?: string
          invoice_prefix?: string
          invoice_terms?: string
          tax_rate?: number
          default_due_days?: number
          currency?: string
          date_format?: string
          created_at?: string
          updated_at?: string
        }
      }
      sms_campaigns: {
        Row: {
          id: string
          title: string
          message: string
          recipient_count: number
          sent_count: number
          status: string
          scheduled_at: string | null
          created_by: string | null
          tenant_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          title: string
          message: string
          recipient_count?: number
          sent_count?: number
          status?: string
          scheduled_at?: string | null
          created_by?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          title?: string
          message?: string
          recipient_count?: number
          sent_count?: number
          status?: string
          scheduled_at?: string | null
          created_by?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      sms_logs: {
        Row: {
          id: string
          campaign_id: string | null
          phone: string
          message: string
          status: string
          response_data: Json | null
          created_at: string
        }
        Insert: {
          id?: string
          campaign_id?: string | null
          phone: string
          message: string
          status?: string
          response_data?: Json | null
          created_at?: string
        }
        Update: {
          id?: string
          campaign_id?: string | null
          phone?: string
          message?: string
          status?: string
          response_data?: Json | null
          created_at?: string
        }
      }
      mpesa_transactions: {
        Row: {
          id: string
          sale_id: string | null
          merchant_request_id: string
          checkout_request_id: string
          phone_number: string
          amount: number
          account_reference: string
          transaction_desc: string
          status: string
          mpesa_receipt_number: string | null
          transaction_date: string | null
          result_code: number | null
          result_desc: string | null
          callback_data: Json | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          sale_id?: string | null
          merchant_request_id: string
          checkout_request_id: string
          phone_number: string
          amount: number
          account_reference: string
          transaction_desc: string
          status?: string
          mpesa_receipt_number?: string | null
          transaction_date?: string | null
          result_code?: number | null
          result_desc?: string | null
          callback_data?: Json | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          sale_id?: string | null
          merchant_request_id?: string
          checkout_request_id?: string
          phone_number?: string
          amount?: number
          account_reference?: string
          transaction_desc?: string
          status?: string
          mpesa_receipt_number?: string | null
          transaction_date?: string | null
          result_code?: number | null
          result_desc?: string | null
          callback_data?: Json | null
          created_at?: string
          updated_at?: string
        }
      }
      expenses: {
        Row: {
          id: string
          description: string
          amount: number
          category: string
          payment_method: string
          reference: string | null
          tenant_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          description: string
          amount: number
          category: string
          payment_method: string
          reference?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          description?: string
          amount?: number
          category?: string
          payment_method?: string
          reference?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      purchases: {
        Row: {
          id: string
          supplier_id: string | null
          notes: string | null
          tenant_id: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          supplier_id?: string | null
          notes?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          supplier_id?: string | null
          notes?: string | null
          tenant_id?: string | null
          created_at?: string
          updated_at?: string
        }
      }
      purchase_items: {
        Row: {
          id: string
          purchase_id: string
          product_id: string
          quantity: number
          unit_cost: number
          created_at: string
        }
        Insert: {
          id?: string
          purchase_id: string
          product_id: string
          quantity: number
          unit_cost: number
          created_at?: string
        }
        Update: {
          id?: string
          purchase_id?: string
          product_id?: string
          quantity?: number
          unit_cost?: number
          created_at?: string
        }
      }
    }
    Enums: {
      user_role: 'admin' | 'cashier' | 'manager'
      payment_method: 'cash' | 'card' | 'mpesa' | 'm-pesa'
      transaction_status: 'pending' | 'completed' | 'cancelled' | 'refunded'
      stock_status: 'in_stock' | 'low_stock' | 'out_of_stock'
    }
  }
}
