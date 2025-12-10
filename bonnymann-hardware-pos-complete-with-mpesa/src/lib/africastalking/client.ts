// FILE: src/lib/africastalking/client.ts
// Africa's Talking client initialization and configuration

import AfricasTalking from 'africastalking'

// Initialize the Africa's Talking client
const credentials = {
  apiKey: process.env.AFRICASTALKING_API_KEY || '',
  username: process.env.AFRICASTALKING_USERNAME || '',
}

// Check if we're in sandbox or production
const isProduction = process.env.AFRICASTALKING_ENV === 'production'

// Log credential status (without exposing actual values)
if (credentials.apiKey && credentials.username) {
  console.log('🔑 Africa\'s Talking credentials found:', {
    hasApiKey: true,
    hasUsername: true,
    apiKeyLength: credentials.apiKey.length,
    usernamePrefix: credentials.username.substring(0, 3),
    environment: isProduction ? 'production' : 'sandbox'
  })
} else {
  console.warn('⚠️ Africa\'s Talking credentials missing:', {
    hasApiKey: !!credentials.apiKey,
    hasUsername: !!credentials.username
  })
}

// Initialize client
let africastalking: any

try {
  if (!credentials.apiKey || !credentials.username) {
    throw new Error('Missing Africa\'s Talking credentials')
  }
  
  africastalking = AfricasTalking(credentials)
  console.log('✅ Africa\'s Talking client initialized successfully')
} catch (error) {
  console.error('❌ Failed to initialize Africa\'s Talking client:', error)
  // Create a mock client for development if credentials are missing
  africastalking = {
    SMS: {
      send: async () => {
        console.warn('⚠️ Using mock SMS client - credentials not configured')
        return { 
          SMSMessageData: { 
            Recipients: [], 
            Message: 'Mock response - configure Africa\'s Talking credentials' 
          } 
        }
      },
    },
    APPLICATION: {
      fetchApplicationData: async () => {
        console.warn('⚠️ Using mock Application client - credentials not configured')
        return { 
          UserData: { 
            balance: 'KES 0.00' 
          } 
        }
      },
    },
  }
}

// Get SMS service
export const smsService = africastalking.SMS

// Get Application service (for balance checking)
export const applicationService = africastalking.APPLICATION

// Get Payments service (optional, for airtime/mobile money)
export const paymentsService = africastalking.PAYMENTS

// Export the full client if needed
export default africastalking

// Utility function to validate credentials
export function hasValidCredentials(): boolean {
  return !!(
    process.env.AFRICASTALKING_API_KEY && 
    process.env.AFRICASTALKING_USERNAME
  )
}

// Get sender ID (optional)
// Returns undefined if not set, allowing Africa's Talking API to use default numeric sender ID
// Note: If you have an approved sender ID, set AFRICASTALKING_SENDER_ID environment variable
export function getSenderId(): string | undefined {
  const senderId = process.env.AFRICASTALKING_SENDER_ID
  // Return undefined if not set or empty, allowing API to use default numeric sender ID
  return senderId && senderId.trim().length > 0 ? senderId.trim() : undefined
}

// Check if sender ID is explicitly configured
export function hasSenderId(): boolean {
  const senderId = process.env.AFRICASTALKING_SENDER_ID
  return !!(senderId && senderId.trim().length > 0)
}

// Check if in production mode
export function isProductionMode(): boolean {
  return isProduction
}