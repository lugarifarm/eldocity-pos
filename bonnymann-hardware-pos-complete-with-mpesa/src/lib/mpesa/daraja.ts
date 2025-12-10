// FILE: src/lib/mpesa/daraja.ts
// Complete M-Pesa Daraja API Integration Service

import {
  MpesaConfig,
  MpesaAccessTokenResponse,
  STKPushRequest,
  STKPushResponse,
  STKQueryRequest,
  STKQueryResponse,
  PaymentRequest,
  PaymentResponse,
  PaymentStatus,
  PhoneNumberValidation,
  TransactionValidation,
  MpesaError,
  MpesaEnvironmentUrls,
  MPESA_CONSTANTS
} from './types'

export class DarajaService {
  private config: MpesaConfig
  private accessToken: string | null = null
  private tokenExpiry: Date | null = null

  // Environment URLs
  private readonly urls: MpesaEnvironmentUrls = {
    sandbox: {
      baseUrl: 'https://sandbox.safaricom.co.ke',
      authUrl: 'https://sandbox.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
      stkPushUrl: 'https://sandbox.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      stkQueryUrl: 'https://sandbox.safaricom.co.ke/mpesa/stkpushquery/v1/query'
    },
    production: {
      baseUrl: 'https://api.safaricom.co.ke',
      authUrl: 'https://api.safaricom.co.ke/oauth/v1/generate?grant_type=client_credentials',
      stkPushUrl: 'https://api.safaricom.co.ke/mpesa/stkpush/v1/processrequest',
      stkQueryUrl: 'https://api.safaricom.co.ke/mpesa/stkpushquery/v1/query'
    }
  }

  constructor() {
    this.config = this.loadConfig()
  }

  /**
   * Load M-Pesa configuration from environment variables
   */
  private loadConfig(): MpesaConfig {
    const environment = (process.env.MPESA_ENVIRONMENT as 'sandbox' | 'production') || 'sandbox'
    
    return {
      consumerKey: process.env.MPESA_CONSUMER_KEY || '',
      consumerSecret: process.env.MPESA_CONSUMER_SECRET || '',
      businessShortCode: process.env.MPESA_BUSINESS_SHORT_CODE || '',
      passkey: process.env.MPESA_PASSKEY || '',
      environment,
      callbackUrl: process.env.MPESA_CALLBACK_URL || `${process.env.NEXT_PUBLIC_APP_URL}/api/mpesa/callback`,
      confirmationUrl: process.env.MPESA_CONFIRMATION_URL || '',
      validationUrl: process.env.MPESA_VALIDATION_URL || ''
    }
  }

  /**
   * Generate timestamp in the format required by M-Pesa
   */
  private generateTimestamp(): string {
    const date = new Date()
    const year = date.getFullYear()
    const month = String(date.getMonth() + 1).padStart(2, '0')
    const day = String(date.getDate()).padStart(2, '0')
    const hour = String(date.getHours()).padStart(2, '0')
    const minute = String(date.getMinutes()).padStart(2, '0')
    const second = String(date.getSeconds()).padStart(2, '0')
    
    return `${year}${month}${day}${hour}${minute}${second}`
  }

  /**
   * Generate password for STK push
   */
  private generatePassword(timestamp: string): string {
    const concatenated = `${this.config.businessShortCode}${this.config.passkey}${timestamp}`
    return Buffer.from(concatenated).toString('base64')
  }

  /**
   * Format and validate Kenyan phone number
   */
  public formatPhoneNumber(phone: string): PhoneNumberValidation {
    // Remove all non-digit characters
    const cleaned = phone.replace(/\D/g, '')
    
    // Validate length and format
    if (cleaned.length < 9) {
      return { isValid: false, formatted: phone, error: 'Phone number too short' }
    }
    
    if (cleaned.length > 12) {
      return { isValid: false, formatted: phone, error: 'Phone number too long' }
    }
    
    // Handle different formats
    let formatted: string
    
    if (cleaned.startsWith('254')) {
      // Already in international format
      formatted = cleaned
    } else if (cleaned.startsWith('0')) {
      // Local format (0712345678)
      formatted = '254' + cleaned.slice(1)
    } else if (cleaned.length === 9) {
      // Without leading zero (712345678)
      formatted = '254' + cleaned
    } else {
      return { isValid: false, formatted: phone, error: 'Invalid phone number format' }
    }
    
    // Validate Kenyan mobile prefixes
    const validPrefixes = ['2547', '2541', '2570'] // Safaricom, Airtel, etc.
    const prefix = formatted.slice(0, 4)
    
    if (!validPrefixes.includes(prefix)) {
      return { isValid: false, formatted: phone, error: 'Invalid Kenyan mobile number' }
    }
    
    return { isValid: true, formatted }
  }

  /**
   * Validate payment request
   */
  public validatePaymentRequest(request: PaymentRequest): TransactionValidation {
    const errors: string[] = []
    
    // Validate amount
    if (!request.amount || request.amount < MPESA_CONSTANTS.MIN_AMOUNT) {
      errors.push(`Amount must be at least KES ${MPESA_CONSTANTS.MIN_AMOUNT}`)
    }
    
    if (request.amount > MPESA_CONSTANTS.MAX_AMOUNT) {
      errors.push(`Amount cannot exceed KES ${MPESA_CONSTANTS.MAX_AMOUNT}`)
    }
    
    // Validate phone number
    const phoneValidation = this.formatPhoneNumber(request.phoneNumber)
    if (!phoneValidation.isValid) {
      errors.push(phoneValidation.error || 'Invalid phone number')
    }
    
    // Validate account reference
    if (!request.accountReference || request.accountReference.length < 3) {
      errors.push('Account reference must be at least 3 characters')
    }
    
    if (request.accountReference && request.accountReference.length > 20) {
      errors.push('Account reference cannot exceed 20 characters')
    }
    
    // Validate transaction description
    if (!request.transactionDesc || request.transactionDesc.length < 5) {
      errors.push('Transaction description must be at least 5 characters')
    }
    
    if (request.transactionDesc && request.transactionDesc.length > 100) {
      errors.push('Transaction description cannot exceed 100 characters')
    }
    
    return {
      isValid: errors.length === 0,
      errors
    }
  }

  /**
   * Get access token from M-Pesa API
   */
  private async getAccessToken(): Promise<string> {
    // Return cached token if still valid
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken
    }

    try {
      const credentials = Buffer.from(
        `${this.config.consumerKey}:${this.config.consumerSecret}`
      ).toString('base64')

      const response = await fetch(this.urls[this.config.environment].authUrl, {
        method: 'GET',
        headers: {
          'Authorization': `Basic ${credentials}`,
          'Content-Type': 'application/json'
        }
      })

      if (!response.ok) {
        throw new Error(`Failed to get access token: ${response.status} ${response.statusText}`)
      }

      const data: MpesaAccessTokenResponse = await response.json()
      
      this.accessToken = data.access_token
      // Token expires in 1 hour, cache for 55 minutes
      this.tokenExpiry = new Date(Date.now() + 55 * 60 * 1000)
      
      return this.accessToken

    } catch (error) {
      console.error('Error getting M-Pesa access token:', error)
      throw new MpesaError('AUTH_ERROR', 'Failed to authenticate with M-Pesa API', error)
    }
  }

  /**
   * Initiate STK Push payment
   */
  public async initiatePayment(request: PaymentRequest): Promise<PaymentResponse> {
    try {
      // Validate request
      const validation = this.validatePaymentRequest(request)
      if (!validation.isValid) {
        return {
          success: false,
          message: `Validation failed: ${validation.errors.join(', ')}`
        }
      }

      // Format phone number
      const phoneValidation = this.formatPhoneNumber(request.phoneNumber)
      if (!phoneValidation.isValid) {
        return {
          success: false,
          message: phoneValidation.error || 'Invalid phone number'
        }
      }

      // Get access token
      const accessToken = await this.getAccessToken()
      
      // Generate timestamp and password
      const timestamp = this.generateTimestamp()
      const password = this.generatePassword(timestamp)

      // Prepare STK push request
      const stkRequest: STKPushRequest = {
        BusinessShortCode: this.config.businessShortCode,
        Password: password,
        Timestamp: timestamp,
        TransactionType: MPESA_CONSTANTS.TRANSACTION_TYPE,
        Amount: Math.round(request.amount),
        PartyA: phoneValidation.formatted,
        PartyB: this.config.businessShortCode,
        PhoneNumber: phoneValidation.formatted,
        CallBackURL: this.config.callbackUrl,
        AccountReference: request.accountReference,
        TransactionDesc: request.transactionDesc
      }

      // Make STK push request
      const response = await fetch(this.urls[this.config.environment].stkPushUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(stkRequest)
      })

      const responseData: STKPushResponse = await response.json()

      if (!response.ok || responseData.ResponseCode !== '0') {
        return {
          success: false,
          message: responseData.ResponseDescription || 'Failed to initiate payment'
        }
      }

      // Save transaction to database
      await this.saveTransactionToDatabase({
        merchantRequestId: responseData.MerchantRequestID,
        checkoutRequestId: responseData.CheckoutRequestID,
        phoneNumber: phoneValidation.formatted,
        amount: request.amount,
        accountReference: request.accountReference,
        transactionDesc: request.transactionDesc,
        saleId: request.saleId
      })

      return {
        success: true,
        message: responseData.CustomerMessage,
        merchantRequestId: responseData.MerchantRequestID,
        checkoutRequestId: responseData.CheckoutRequestID,
        customerMessage: responseData.CustomerMessage
      }

    } catch (error) {
      console.error('Error initiating M-Pesa payment:', error)
      return {
        success: false,
        message: 'Failed to initiate payment. Please try again.'
      }
    }
  }

  /**
   * Query STK push status
   */
  public async queryPaymentStatus(checkoutRequestId: string): Promise<PaymentStatus> {
    try {
      const accessToken = await this.getAccessToken()
      const timestamp = this.generateTimestamp()
      const password = this.generatePassword(timestamp)

      const queryRequest: STKQueryRequest = {
        BusinessShortCode: this.config.businessShortCode,
        Password: password,
        Timestamp: timestamp,
        CheckoutRequestID: checkoutRequestId
      }

      const response = await fetch(this.urls[this.config.environment].stkQueryUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(queryRequest)
      })

      const data: STKQueryResponse = await response.json()

      // Map result codes to status
      let status: PaymentStatus['status'] = 'pending'
      
      if (data.ResultCode === '0') {
        status = 'completed'
      } else if (data.ResultCode === '1032') {
        status = 'cancelled'
      } else if (data.ResultCode === '1037') {
        status = 'timeout'
      } else if (data.ResultCode && data.ResultCode !== '0') {
        status = 'failed'
      }

      return {
        transactionId: checkoutRequestId,
        status,
        resultDesc: data.ResultDesc
      }

    } catch (error) {
      console.error('Error querying payment status:', error)
      return {
        transactionId: checkoutRequestId,
        status: 'failed',
        resultDesc: 'Failed to query payment status'
      }
    }
  }

  /**
   * Save transaction to database
   */
  private async saveTransactionToDatabase(data: {
    merchantRequestId: string
    checkoutRequestId: string
    phoneNumber: string
    amount: number
    accountReference: string
    transactionDesc: string
    saleId?: string
  }): Promise<void> {
    try {
      // Import Supabase client dynamically to avoid SSR issues
      const { createClient } = await import('@supabase/supabase-js')
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      )

      const { error } = await supabase
        .from('mpesa_transactions')
        .insert({
          merchant_request_id: data.merchantRequestId,
          checkout_request_id: data.checkoutRequestId,
          phone_number: data.phoneNumber,
          amount: data.amount,
          account_reference: data.accountReference,
          transaction_desc: data.transactionDesc,
          status: 'pending',
          sale_id: data.saleId || null
        })

      if (error) {
        console.error('Error saving M-Pesa transaction:', error)
      }

    } catch (error) {
      console.error('Error connecting to database:', error)
    }
  }

  /**
   * Update transaction status in database
   */
  public async updateTransactionStatus(
    checkoutRequestId: string,
    status: string,
    mpesaReceiptNumber?: string,
    transactionDate?: string,
    resultCode?: number,
    resultDesc?: string
  ): Promise<void> {
    try {
      const { createClient } = await import('@supabase/supabase-js')
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      )

      const updateData: any = {
        status,
        updated_at: new Date().toISOString()
      }

      if (mpesaReceiptNumber) updateData.mpesa_receipt_number = mpesaReceiptNumber
      if (transactionDate) updateData.transaction_date = transactionDate
      if (resultCode !== undefined) updateData.result_code = resultCode
      if (resultDesc) updateData.result_desc = resultDesc

      const { error } = await supabase
        .from('mpesa_transactions')
        .update(updateData)
        .eq('checkout_request_id', checkoutRequestId)

      if (error) {
        console.error('Error updating M-Pesa transaction:', error)
      }

    } catch (error) {
      console.error('Error updating transaction status:', error)
    }
  }

  /**
   * Get transaction by checkout request ID
   */
  public async getTransaction(checkoutRequestId: string): Promise<any> {
    try {
      const { createClient } = await import('@supabase/supabase-js')
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      )

      const { data, error } = await supabase
        .from('mpesa_transactions')
        .select('*')
        .eq('checkout_request_id', checkoutRequestId)
        .single()

      if (error) {
        console.error('Error fetching M-Pesa transaction:', error)
        return null
      }

      return data

    } catch (error) {
      console.error('Error getting transaction:', error)
      return null
    }
  }

  /**
   * Get all transactions for a sale
   */
  public async getTransactionsBySaleId(saleId: string): Promise<any[]> {
    try {
      const { createClient } = await import('@supabase/supabase-js')
      const supabase = createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL!,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
      )

      const { data, error } = await supabase
        .from('mpesa_transactions')
        .select('*')
        .eq('sale_id', saleId)
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching M-Pesa transactions for sale:', error)
        return []
      }

      return data || []

    } catch (error) {
      console.error('Error getting transactions by sale ID:', error)
      return []
    }
  }

  /**
   * Check if configuration is valid
   */
  public isConfigured(): boolean {
    return !!(
      this.config.consumerKey &&
      this.config.consumerSecret &&
      this.config.businessShortCode &&
      this.config.passkey &&
      this.config.callbackUrl
    )
  }

  /**
   * Get configuration status
   */
  public getConfigurationStatus(): {
    isConfigured: boolean
    missing: string[]
  } {
    const missing: string[] = []

    if (!this.config.consumerKey) missing.push('Consumer Key')
    if (!this.config.consumerSecret) missing.push('Consumer Secret')
    if (!this.config.businessShortCode) missing.push('Business Short Code')
    if (!this.config.passkey) missing.push('Passkey')
    if (!this.config.callbackUrl) missing.push('Callback URL')

    return {
      isConfigured: missing.length === 0,
      missing
    }
  }

  /**
   * Format amount for display
   */
  public formatAmount(amount: number): string {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(amount)
  }

  /**
   * Generate account reference for sale
   */
  public generateAccountReference(saleId?: string): string {
    if (saleId) {
      return `SALE-${saleId.slice(-8)}`
    }
    return `REF-${Date.now().toString().slice(-8)}`
  }

  /**
   * Generate transaction description
   */
  public generateTransactionDescription(items: string[] = []): string {
    if (items.length === 0) {
      return 'Payment for goods and services'
    }
    
    if (items.length === 1) {
      return `Payment for ${items[0]}`
    }
    
    if (items.length <= 3) {
      return `Payment for ${items.join(', ')}`
    }
    
    return `Payment for ${items.slice(0, 2).join(', ')} and ${items.length - 2} more items`
  }

  /**
   * Validate environment variables
   */
  public static validateEnvironment(): {
    isValid: boolean
    errors: string[]
  } {
    const errors: string[] = []
    const requiredVars = [
      'MPESA_CONSUMER_KEY',
      'MPESA_CONSUMER_SECRET', 
      'MPESA_BUSINESS_SHORT_CODE',
      'MPESA_PASSKEY',
      'NEXT_PUBLIC_APP_URL'
    ]

    for (const varName of requiredVars) {
      if (!process.env[varName]) {
        errors.push(`Missing environment variable: ${varName}`)
      }
    }

    // Validate environment type
    const environment = process.env.MPESA_ENVIRONMENT
    if (environment && !['sandbox', 'production'].includes(environment)) {
      errors.push('MPESA_ENVIRONMENT must be either "sandbox" or "production"')
    }

    // Validate callback URL format
    const callbackUrl = process.env.MPESA_CALLBACK_URL || `${process.env.NEXT_PUBLIC_APP_URL}/api/mpesa/callback`
    try {
      new URL(callbackUrl)
    } catch {
      errors.push('Invalid callback URL format')
    }

    return {
      isValid: errors.length === 0,
      errors
    }
  }
}

// Re-export MPESA_CONSTANTS for easy access
export { MPESA_CONSTANTS } from './types'

// Create singleton instance
export const mpesaService = new DarajaService()

// Helper functions for easy access
export const formatPhoneNumber = (phone: string): PhoneNumberValidation => {
  return mpesaService.formatPhoneNumber(phone)
}

export const validatePaymentRequest = (request: PaymentRequest): TransactionValidation => {
  return mpesaService.validatePaymentRequest(request)
}

export const formatAmount = (amount: number): string => {
  return mpesaService.formatAmount(amount)
}

export const generateAccountReference = (saleId?: string): string => {
  return mpesaService.generateAccountReference(saleId)
}

export const generateTransactionDescription = (items: string[] = []): string => {
  return mpesaService.generateTransactionDescription(items)
}