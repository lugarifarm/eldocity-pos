// FILE: src/lib/africastalking/types.ts
// COMPLETE SMS TYPES WITH ALL REQUIRED EXPORTS

export interface SMSCredentials {
  apiKey: string
  username: string
}

export interface SMSRequest {
  to: string | string[]
  message: string
  from?: string
  bulkSMSMode?: number
  enqueue?: number
  keyword?: string
  linkId?: string
  retryDurationInHours?: number
}

export interface SMSOptions {
  to: string | string[]
  message: string
  from?: string
  bulkSMSMode?: number  // Deprecated - not used by API, kept for backward compatibility
  enqueue?: boolean | number  // API expects boolean, but we accept number for backward compatibility
  keyword?: string
  linkId?: string
  retryDurationInHours?: number
}

export interface SMSResponse {
  SMSMessageData: {
    Message: string
    Recipients: SMSRecipient[]
  }
}

export interface SMSRecipient {
  statusCode: number
  number: string
  status: string
  cost: string
  messageId: string
}

export interface SMSResult {
  SMSMessageData: {
    Message: string
    Recipients: SMSRecipient[]
  }
}

export interface SMSSendResult {
  success: boolean
  message: string
  data?: SMSResult
  error?: string
  messageId?: string
  cost?: string
  errorDetails?: any
}

export interface SMSBalance {
  currency: string
  balance: string
}

export interface SMSCostEstimate {
  cost: string
  currency: string
  messageCount: number
}

export interface CostEstimate {
  cost: string
  currency: string
  messageCount: number
}

export interface SMSConfiguration {
  enabled: boolean
  provider: 'africastalking' | 'test'
  credentials: SMSCredentials
  defaultSender?: string
  testMode: boolean
}

export interface SMSCampaignData {
  title: string
  message: string
  recipients: string[]
  scheduledAt?: string
}

export interface SMSLog {
  id: string
  campaignId: string
  phone: string
  message: string
  status: 'queued' | 'sent' | 'delivered' | 'failed'
  sentAt?: string
  deliveredAt?: string
  failureReason?: string
  cost?: string
  messageId?: string
}

export interface SMSCampaign {
  id: string
  title: string
  message: string
  recipientCount: number
  sentCount: number
  deliveredCount: number
  failedCount: number
  status: 'draft' | 'queued' | 'sending' | 'completed' | 'failed'
  scheduledAt?: string
  startedAt?: string
  completedAt?: string
  totalCost?: string
  createdBy: string
  createdAt: string
  updatedAt: string
}

export interface SMSProvider {
  send(request: SMSRequest): Promise<SMSSendResult>
  getBalance(): Promise<SMSBalance>
  estimateCost(message: string, recipients: string[]): Promise<SMSCostEstimate>
}

// Test mode interfaces
export interface TestSMSResult {
  success: boolean
  message: string
  testMode: true
  recipients: string[]
  messageLength: number
  estimatedCost: string
}

export interface SMSError {
  code: string
  message: string
  details?: any
}

// Validation helpers
export function validatePhoneNumber(phone: string): boolean {
  // Kenyan phone number validation
  const kenyanPhoneRegex = /^(\+254|254|0)?[17]\d{8}$/
  return kenyanPhoneRegex.test(phone.replace(/\s+/g, ''))
}

export function formatPhoneNumber(phone: string): string {
  // Format to international format
  const cleaned = phone.replace(/\s+/g, '').replace(/^\+/, '')
  
  if (cleaned.startsWith('254')) {
    return `+${cleaned}`
  } else if (cleaned.startsWith('0')) {
    return `+254${cleaned.substring(1)}`
  } else if (cleaned.length === 9) {
    return `+254${cleaned}`
  }
  
  return phone // Return original if can't format
}

export function calculateSMSCost(message: string, recipientCount: number): SMSCostEstimate {
  const messageLength = message.length
  const smsCount = Math.ceil(messageLength / 160)
  const costPerSMS = 1.50 // KES per SMS
  const totalCost = smsCount * recipientCount * costPerSMS
  
  return {
    cost: totalCost.toFixed(2),
    currency: 'KES',
    messageCount: smsCount * recipientCount
  }
}