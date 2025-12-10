// FILE: src/lib/pesapal/client.ts
// Complete Pesapal API client implementation

export interface PesapalConfig {
  consumerKey: string
  consumerSecret: string
  environment: 'sandbox' | 'production'
  ipnUrl: string
  callbackUrl: string
}

export interface PesapalOrderRequest {
  id: string
  currency: string
  amount: number
  description: string
  callback_url: string
  notification_id: string
  billing_address: {
    phone_number: string
    email_address: string
    country_code: string
    first_name: string
    last_name: string
  }
}

export interface PesapalOrderResponse {
  order_tracking_id: string
  merchant_reference: string
  redirect_url: string
  error?: string
  status?: string
}

export interface PesapalTransactionStatus {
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
  account_number: string
  status: string
}

export class PesapalClient {
  private config: PesapalConfig
  private baseUrl: string
  private accessToken: string | null = null
  private tokenExpiry: Date | null = null

  constructor(config: PesapalConfig) {
    this.config = config
    this.baseUrl = config.environment === 'production' 
      ? 'https://pay.pesapal.com/v3/api'
      : 'https://cybqa.pesapal.com/pesapalv3/api'
  }

  // Authenticate and get access token
  async authenticate(): Promise<string> {
    // Return cached token if still valid
    if (this.accessToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.accessToken
    }

    console.log('🔐 Authenticating with Pesapal...')
    
    try {
      const response = await fetch(`${this.baseUrl}/Auth/RequestToken`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          consumer_key: this.config.consumerKey,
          consumer_secret: this.config.consumerSecret
        })
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Authentication failed: ${response.status} - ${errorText}`)
      }

      const data = await response.json()
      
      if (!data.token) {
        throw new Error('No token received from Pesapal')
      }

      this.accessToken = data.token
      this.tokenExpiry = new Date(Date.now() + 4 * 60 * 1000) // 4 minutes (token expires in 5)
      
      console.log('✅ Pesapal authentication successful')
      
      if (!this.accessToken) {
        throw new Error('Failed to set access token')
      }
      
      return this.accessToken

    } catch (error) {
      console.error('❌ Pesapal authentication failed:', error)
      throw error
    }
  }

  // Register IPN URL
  async registerIPN(): Promise<string> {
    const token = await this.authenticate()
    
    console.log('📡 Registering IPN URL:', this.config.ipnUrl)
    
    try {
      const response = await fetch(`${this.baseUrl}/URLSetup/RegisterIPN`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify({
          url: this.config.ipnUrl,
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

      console.log('✅ IPN registered successfully:', data.ipn_id)
      return data.ipn_id

    } catch (error) {
      console.error('❌ IPN registration failed:', error)
      throw error
    }
  }

  // Get list of registered IPNs
  async getIPNList(): Promise<any[]> {
    const token = await this.authenticate()
    
    try {
      const response = await fetch(`${this.baseUrl}/URLSetup/GetIpnList`, {
        method: 'GET',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Accept': 'application/json'
        }
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Get IPN list failed: ${response.status} - ${errorText}`)
      }

      const data = await response.json()
      return data || []

    } catch (error) {
      console.error('❌ Get IPN list failed:', error)
      throw error
    }
  }

  // Submit order request
  async submitOrder(orderData: PesapalOrderRequest): Promise<PesapalOrderResponse> {
    const token = await this.authenticate()
    
    console.log('🛒 Submitting order to Pesapal:', orderData.id)
    
    try {
      const response = await fetch(`${this.baseUrl}/Transactions/SubmitOrderRequest`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Accept': 'application/json'
        },
        body: JSON.stringify(orderData)
      })

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Order submission failed: ${response.status} - ${errorText}`)
      }

      const data = await response.json()
      
      if (data.error) {
        throw new Error(`Pesapal error: ${data.error}`)
      }

      console.log('✅ Order submitted successfully:', data.order_tracking_id)
      return data

    } catch (error) {
      console.error('❌ Order submission failed:', error)
      throw error
    }
  }

  // Get transaction status
  async getTransactionStatus(orderTrackingId: string): Promise<PesapalTransactionStatus> {
    const token = await this.authenticate()
    
    console.log('🔍 Getting transaction status:', orderTrackingId)
    
    try {
      const response = await fetch(
        `${this.baseUrl}/Transactions/GetTransactionStatus?orderTrackingId=${orderTrackingId}`,
        {
          method: 'GET',
          headers: {
            'Authorization': `Bearer ${token}`,
            'Accept': 'application/json'
          }
        }
      )

      if (!response.ok) {
        const errorText = await response.text()
        throw new Error(`Get transaction status failed: ${response.status} - ${errorText}`)
      }

      const data = await response.json()
      console.log('✅ Transaction status retrieved:', data.status)
      return data

    } catch (error) {
      console.error('❌ Get transaction status failed:', error)
      throw error
    }
  }

  // Test connection
  async testConnection(): Promise<{ success: boolean; message: string }> {
    try {
      await this.authenticate()
      const ipnList = await this.getIPNList()
      
      return {
        success: true,
        message: `Connected successfully! Found ${ipnList.length} registered IPNs.`
      }
    } catch (error) {
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      }
    }
  }
}

// Factory function to create Pesapal client
export function createPesapalClient(): PesapalClient {
  const config: PesapalConfig = {
    consumerKey: process.env.PESAPAL_CONSUMER_KEY!,
    consumerSecret: process.env.PESAPAL_CONSUMER_SECRET!,
    environment: (process.env.PESAPAL_ENVIRONMENT as 'sandbox' | 'production') || 'sandbox',
    ipnUrl: process.env.PESAPAL_IPN_URL!,
    callbackUrl: process.env.PESAPAL_CALLBACK_URL!
  }

  // Validate required environment variables
  if (!config.consumerKey || !config.consumerSecret) {
    throw new Error('Missing required Pesapal credentials. Check PESAPAL_CONSUMER_KEY and PESAPAL_CONSUMER_SECRET.')
  }

  if (!config.ipnUrl || !config.callbackUrl) {
    throw new Error('Missing required Pesapal URLs. Check PESAPAL_IPN_URL and PESAPAL_CALLBACK_URL.')
  }

  return new PesapalClient(config)
}