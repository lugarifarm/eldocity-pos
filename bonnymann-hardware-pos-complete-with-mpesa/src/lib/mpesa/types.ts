// FILE: src/lib/mpesa/types.ts
// M-Pesa Daraja API TypeScript Interfaces

export interface MpesaConfig {
  consumerKey: string
  consumerSecret: string
  businessShortCode: string
  passkey: string
  environment: 'sandbox' | 'production'
  callbackUrl: string
  confirmationUrl: string
  validationUrl: string
}

export interface MpesaAccessTokenResponse {
  access_token: string
  expires_in: string
}

export interface STKPushRequest {
  BusinessShortCode: string
  Password: string
  Timestamp: string
  TransactionType: string
  Amount: number
  PartyA: string
  PartyB: string
  PhoneNumber: string
  CallBackURL: string
  AccountReference: string
  TransactionDesc: string
}

export interface STKPushResponse {
  MerchantRequestID: string
  CheckoutRequestID: string
  ResponseCode: string
  ResponseDescription: string
  CustomerMessage: string
}

export interface STKPushCallbackRequest {
  Body: {
    stkCallback: {
      MerchantRequestID: string
      CheckoutRequestID: string
      ResultCode: number
      ResultDesc: string
      CallbackMetadata?: {
        Item: Array<{
          Name: string
          Value: string | number
        }>
      }
    }
  }
}

export interface STKQueryRequest {
  BusinessShortCode: string
  Password: string
  Timestamp: string
  CheckoutRequestID: string
}

export interface STKQueryResponse {
  ResponseCode: string
  ResponseDescription: string
  MerchantRequestID: string
  CheckoutRequestID: string
  ResultCode: string
  ResultDesc: string
}

export interface MpesaTransaction {
  id: string
  sale_id?: string
  merchant_request_id: string
  checkout_request_id: string
  phone_number: string
  amount: number
  account_reference: string
  transaction_desc: string
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'timeout'
  mpesa_receipt_number?: string
  transaction_date?: string
  result_code?: number
  result_desc?: string
  created_at: string
  updated_at: string
}

export interface PaymentRequest {
  amount: number
  phoneNumber: string
  accountReference: string
  transactionDesc: string
  saleId?: string
}

export interface PaymentResponse {
  success: boolean
  message: string
  merchantRequestId?: string
  checkoutRequestId?: string
  customerMessage?: string
  transactionId?: string
}

export interface PaymentStatus {
  transactionId: string
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'timeout'
  mpesaReceiptNumber?: string
  amount?: number
  phoneNumber?: string
  transactionDate?: string
  resultDesc?: string
}

export interface MpesaCallbackMetadata {
  amount?: number
  mpesaReceiptNumber?: string
  balance?: string
  transactionDate?: string
  phoneNumber?: string
}

export interface MpesaEnvironmentUrls {
  sandbox: {
    baseUrl: string
    authUrl: string
    stkPushUrl: string
    stkQueryUrl: string
  }
  production: {
    baseUrl: string
    authUrl: string
    stkPushUrl: string
    stkQueryUrl: string
  }
}

export interface PhoneNumberValidation {
  isValid: boolean
  formatted: string
  error?: string
}

export interface TransactionValidation {
  isValid: boolean
  errors: string[]
}

// Error types for better error handling
export class MpesaError extends Error {
  public code: string
  public details?: any

  constructor(code: string, message: string, details?: any) {
    super(message)
    this.name = 'MpesaError'
    this.code = code
    this.details = details
  }
}

export interface DarajaErrorResponse {
  requestId: string
  errorCode: string
  errorMessage: string
}

// Database schema interface for mpesa_transactions table
export interface MpesaTransactionDB {
  id: string
  sale_id?: string
  merchant_request_id: string
  checkout_request_id: string
  phone_number: string
  amount: number
  account_reference: string
  transaction_desc: string
  status: string
  mpesa_receipt_number?: string
  transaction_date?: string
  result_code?: number
  result_desc?: string
  callback_data?: any
  created_at: string
  updated_at: string
}

// Environment configuration
export interface MpesaEnvironment {
  MPESA_ENVIRONMENT: 'sandbox' | 'production'
  MPESA_CONSUMER_KEY: string
  MPESA_CONSUMER_SECRET: string
  MPESA_BUSINESS_SHORT_CODE: string
  MPESA_PASSKEY: string
  MPESA_CALLBACK_URL: string
  MPESA_CONFIRMATION_URL?: string
  MPESA_VALIDATION_URL?: string
}

// Constants for M-Pesa
export const MPESA_CONSTANTS = {
  TRANSACTION_TYPE: 'CustomerPayBillOnline',
  RESULT_CODES: {
    SUCCESS: 0,
    INSUFFICIENT_FUNDS: 1,
    LESS_THAN_MINIMUM: 2,
    MORE_THAN_MAXIMUM: 3,
    WOULD_EXCEED_DAILY_LIMIT: 4,
    WOULD_EXCEED_MINIMUM_BALANCE: 5,
    UNRESOLVED_PRIMARY_PARTY: 6,
    RECONCILIATION_ERROR: 7,
    INTERNAL_FAILURE: 8,
    UNRESOLVED_RECEIVER_PARTY: 9,
    WOULD_EXCEED_MAXIUMUM_BALANCE: 10,
    INVALID_TRANSACTION: 11,
    USER_CANCELLED: 1032,
    TIMEOUT: 1037
  },
  TIMEOUT_SECONDS: 120, // 2 minutes default timeout
  MIN_AMOUNT: 1,
  MAX_AMOUNT: 300000 // KES 300,000 typical limit
} as const

export type MpesaResultCode = keyof typeof MPESA_CONSTANTS.RESULT_CODES

// Helper function types
export type FormatPhoneNumber = (phone: string) => PhoneNumberValidation
export type ValidateTransaction = (request: PaymentRequest) => TransactionValidation
export type GeneratePassword = (shortCode: string, passkey: string, timestamp: string) => string
export type GenerateTimestamp = () => string