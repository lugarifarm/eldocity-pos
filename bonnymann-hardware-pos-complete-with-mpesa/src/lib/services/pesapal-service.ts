// FILE: src/lib/services/pesapal-service.ts
// COMPLETE MULTI-TENANT PESAPAL SERVICE

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createClient } from '@/lib/supabase/client'
import { decrypt } from '@/lib/utils/encryption'
import type { 
  PesapalSettings, 
  CreateOrderRequest, 
  CreateOrderResponse, 
  PaymentStatusResponse 
} from '@/types/pesapal'

export class PesapalService {
  private tenantId: string
  private settings: PesapalSettings | null = null
  private accessToken: string | null = null
  private tokenExpiry: Date | null = null

  constructor(tenantId: string) {
    this.tenantId = tenantId
  }

  // Load tenant-specific Pesapal settings
  async loadSettings(): Promise<void> {
    const supabase = createClient()
    
    const { data, error } = await (supabase as any)
      .from('pesapal_settings')
      .select('*')
      .eq('tenant_id', this.tenantId)
      .eq('is_active', true)
      .single()

    if (error || !data) {
      throw new Error(`Pesapal settings not found for tenant: ${this.tenantId}`)
    }

    this.settings = data
  }

  // Get decrypted API credentials
  private getCredentials() {
    if (!this.settings) {
      throw new Error('Pesapal settings not loaded')
    }

    return {
      consumer_key: decrypt(this.settings.consumer_key_encrypted),
      consumer_secret: decrypt(this.settings.consumer_secret_encrypted),
      environment: this.settings.environment
    }
  }

  // Get Pesapal base URL
  private getBaseUrl(): string {
    if (!this.settings) {
      throw new Error('Pesapal settings not loaded')
    }
    
    return this.settings.environment === 'production'
      ? 'https://pay.pesapal.com/v3/api'
      : 'https://cybqa.pesapal.com/pesapalv3/api'
  }

  // Authenticate with Pesapal API
  async authenticate(): Promise<string> {
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken
    }

    await this.loadSettings()
    const credentials = this.getCredentials()
    const baseUrl = this.getBaseUrl()

    const response = await fetch(`${baseUrl}/Auth/RequestToken`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        consumer_key: credentials.consumer_key,
        consumer_secret: credentials.consumer_secret
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Pesapal authentication failed: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    
    if (!data.token) {
      throw new Error('No token received from Pesapal')
    }

    this.accessToken = data.token
    // Set expiry to 59 minutes from now (tokens last 1 hour)
    this.tokenExpiry = new Date(Date.now() + 59 * 60 * 1000)

    if (!this.accessToken) {
      throw new Error('Failed to set access token')
    }

    return this.accessToken
  }

  // Register IPN URL
  async registerIPN(ipnUrl: string): Promise<string> {
    const token = await this.authenticate()
    const baseUrl = this.getBaseUrl()

    const response = await fetch(`${baseUrl}/URLSetup/RegisterIPN`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify({
        url: ipnUrl,
        ipn_notification_type: 'GET'
      })
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`IPN registration failed: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    
    if (!data.ipn_id) {
      throw new Error('No IPN ID received from Pesapal')
    }

    // Update settings with notification_id
    const supabase = createClient()
    await (supabase as any)
      .from('pesapal_settings')
      .update({ 
        notification_id: data.ipn_id,
        ipn_url: ipnUrl,
        updated_at: new Date().toISOString()
      })
      .eq('tenant_id', this.tenantId)

    return data.ipn_id
  }

  // Create payment order
  async createOrder(orderData: CreateOrderRequest): Promise<CreateOrderResponse> {
    const token = await this.authenticate()
    const baseUrl = this.getBaseUrl()
    
    // Generate unique merchant reference
    const merchantReference = `${this.tenantId}-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    
    const pesapalOrder = {
      id: merchantReference,
      currency: orderData.currency || 'KES',
      amount: orderData.amount,
      description: orderData.description,
      callback_url: orderData.callback_url || `${process.env.NEXT_PUBLIC_APP_URL}/payment/callback`,
      notification_id: this.settings?.notification_id || orderData.notification_id,
      billing_address: orderData.billing_address
    }

    const response = await fetch(`${baseUrl}/Transactions/SubmitOrderRequest`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      },
      body: JSON.stringify(pesapalOrder)
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Order creation failed: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    
    if (!data.order_tracking_id || !data.redirect_url) {
      throw new Error('Invalid response from Pesapal order creation')
    }

    // Store payment record in database
    const supabase = createClient()
    const paymentRecord = {
      tenant_id: this.tenantId,
      merchant_reference: merchantReference,
      order_tracking_id: data.order_tracking_id,
      amount: orderData.amount,
      currency: orderData.currency || 'KES',
      status: 'pending',
      pesapal_data: data
    }

    const { error: dbError } = await (supabase as any)
      .from('pesapal_payments')
      .insert(paymentRecord)

    if (dbError) {
      console.error('Failed to store payment record:', dbError)
    }

    return {
      order_tracking_id: data.order_tracking_id,
      merchant_reference: merchantReference,
      redirect_url: data.redirect_url
    }
  }

  // Get payment status
  async getPaymentStatus(orderTrackingId: string): Promise<PaymentStatusResponse> {
    const token = await this.authenticate()
    const baseUrl = this.getBaseUrl()

    const response = await fetch(`${baseUrl}/Transactions/GetTransactionStatus?orderTrackingId=${orderTrackingId}`, {
      method: 'GET',
      headers: {
        'Accept': 'application/json',
        'Authorization': `Bearer ${token}`
      }
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`Status check failed: ${response.status} - ${errorText}`)
    }

    const data = await response.json()
    
    // Update payment record in database
    const supabase = createClient()
    const updateData: any = {
      status: this.mapPesapalStatus(data.payment_status_code),
      payment_method: data.payment_method,
      confirmation_code: data.confirmation_code,
      pesapal_data: data,
      updated_at: new Date().toISOString()
    }

    await (supabase as any)
      .from('pesapal_payments')
      .update(updateData)
      .eq('order_tracking_id', orderTrackingId)
      .eq('tenant_id', this.tenantId)

    return data
  }

  // Map Pesapal status codes to our status
  private mapPesapalStatus(statusCode: string): 'pending' | 'completed' | 'failed' | 'cancelled' {
    switch (statusCode) {
      case '1': return 'completed'
      case '2': return 'failed'
      case '3': return 'cancelled'
      default: return 'pending'
    }
  }

  // Process IPN notification
  async processIPN(ipnData: any): Promise<void> {
    const supabase = createClient()
    
    // Log the IPN
    const ipnLog = {
      order_tracking_id: ipnData.OrderTrackingId,
      merchant_reference: ipnData.OrderMerchantReference,
      notification_type: ipnData.OrderNotificationType,
      raw_data: ipnData,
      processed: false
    }

    const { data: logData, error: logError } = await (supabase as any)
      .from('pesapal_ipn_logs')
      .insert(ipnLog)
      .select()
      .single()

    if (logError) {
      console.error('Failed to log IPN:', logError)
      return
    }

    try {
      // Get updated payment status
      const statusData = await this.getPaymentStatus(ipnData.OrderTrackingId)
      
      // Update payment record
      const updateData = {
        status: this.mapPesapalStatus(statusData.payment_status_code),
        payment_method: statusData.payment_method,
        confirmation_code: statusData.confirmation_code,
        pesapal_data: statusData,
        updated_at: new Date().toISOString()
      }

      await (supabase as any)
        .from('pesapal_payments')
        .update(updateData)
        .eq('order_tracking_id', ipnData.OrderTrackingId)
        .eq('tenant_id', this.tenantId)

      // Update sales record if payment is completed
      if (statusData.payment_status_code === '1') {
        const { data: payment } = await (supabase as any)
          .from('pesapal_payments')
          .select('sale_id, merchant_reference')
          .eq('order_tracking_id', ipnData.OrderTrackingId)
          .eq('tenant_id', this.tenantId)
          .single()

        if (payment?.sale_id) {
          await (supabase as any)
            .from('sales')
            .update({
              pesapal_order_id: ipnData.OrderTrackingId,
              pesapal_merchant_reference: payment.merchant_reference,
              pesapal_transaction_id: statusData.confirmation_code,
              pesapal_payment_method: statusData.payment_method,
              pesapal_payment_account: statusData.payment_account,
              status: 'completed',
              updated_at: new Date().toISOString()
            })
            .eq('id', payment.sale_id)
            .eq('tenant_id', this.tenantId)
        }
      }

      // Mark IPN as processed
      await (supabase as any)
        .from('pesapal_ipn_logs')
        .update({ 
          processed: true, 
          processed_at: new Date().toISOString() 
        })
        .eq('id', logData.id)

    } catch (error) {
      console.error('IPN processing error:', error)
      
      // Mark IPN as failed
      await (supabase as any)
        .from('pesapal_ipn_logs')
        .update({ 
          processed: false,
          error_message: error instanceof Error ? error.message : 'Unknown error',
          processed_at: new Date().toISOString()
        })
        .eq('id', logData.id)
    }
  }

  // Test connection
  async testConnection(): Promise<boolean> {
    try {
      const token = await this.authenticate()
      return !!token
    } catch (error) {
      console.error('Connection test failed:', error)
      return false
    }
  }
}

// Factory function to create service instance
export function createPesapalService(tenantId: string): PesapalService {
  return new PesapalService(tenantId)
}