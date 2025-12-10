// FILE: src/types/pesapal.ts
// PESAPAL TYPE DEFINITIONS

export interface PesapalPayment {
  id: string
  tenant_id: string
  sale_id?: string
  merchant_reference: string
  order_tracking_id?: string
  amount: number
  currency: string
  status: 'pending' | 'completed' | 'failed' | 'cancelled'
  payment_method?: string
  confirmation_code?: string
  pesapal_data?: any
  created_at: string
  updated_at: string
}

export interface PesapalSettings {
  id: string
  tenant_id: string
  consumer_key_encrypted: string
  consumer_secret_encrypted: string
  environment: 'sandbox' | 'production'
  ipn_url?: string
  callback_url?: string
  notification_id?: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface PesapalIPNLog {
  id: string
  order_tracking_id?: string
  merchant_reference?: string
  notification_type?: string
  raw_data: any
  processed: boolean
  processed_at?: string
  error_message?: string
  created_at: string
}

export interface CreateOrderRequest {
  amount: number
  currency?: string
  description: string
  callback_url?: string
  notification_id?: string
  billing_address?: {
    email_address?: string
    phone_number?: string
    country_code?: string
    first_name?: string
    middle_name?: string
    last_name?: string
    line_1?: string
    line_2?: string
    city?: string
    state?: string
    postal_code?: string
    zip_code?: string
  }
}

export interface CreateOrderResponse {
  order_tracking_id: string
  merchant_reference: string
  redirect_url: string
}

export interface PaymentStatusResponse {
  payment_method: string
  amount: number
  created_date: string
  confirmation_code: string
  payment_status_description: string
  description: string
  message: string
  payment_account: string
  call_back_url: string
  status_code: number
  merchant_reference: string
  payment_status_code: string
  currency: string
}