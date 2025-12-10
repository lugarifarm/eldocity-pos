// FILE: src/lib/africastalking/sms.ts
// FIXED SMS SERVICE WITH PROPER TYPE HANDLING

import { smsService, applicationService, hasValidCredentials, getSenderId } from './client'
import { 
  SMSOptions, 
  SMSResponse, 
  SMSSendResult, 
  SMSBalance,
  SMSCostEstimate,
  SMSRecipient
} from './types'

// Configuration
const MAX_RECIPIENTS_PER_BATCH = 1000
const MAX_MESSAGE_LENGTH = 918 // For concatenated SMS
const COST_PER_SMS = 1.50 // KES per SMS

/**
 * Get user-friendly error message for Africa's Talking status codes
 */
export function getErrorMessageForStatusCode(statusCode: number, status: string): string {
  const errorMessages: Record<number, string> = {
    101: 'SMS sent successfully',
    102: 'SMS queued for sending',
    401: 'Invalid credentials',
    402: 'Invalid sender ID - The sender ID is not registered or approved in your Africa\'s Talking account. Please register and approve your sender ID in the dashboard.',
    403: 'Insufficient balance',
    404: 'Invalid phone number',
    405: 'Invalid sender ID - The sender ID is not registered or approved in your Africa\'s Talking account. Please register and approve your sender ID in the dashboard.',
    406: 'Phone number is blacklisted or opted out',
    407: 'Invalid message content',
    500: 'Internal server error - The Africa\'s Talking API encountered an error. Please check your API credentials and try again later.',
    501: 'Service unavailable - The Africa\'s Talking service is temporarily unavailable. Please try again later.',
    503: 'Service unavailable (503) - Temporary issue on SMS provider. Please try again shortly.'
  }
  
  // Check for specific error patterns in status message
  if (status.includes('UserInBlacklist') || statusCode === 406) {
    return 'This phone number is blacklisted or has opted out of SMS. Please contact the recipient to opt back in.'
  }
  
  if (status.includes('InsufficientBalance') || statusCode === 403) {
    return 'Insufficient balance in your Africa\'s Talking account. Please top up your account.'
  }
  
  if (status.includes('InvalidPhoneNumber') || statusCode === 404) {
    return 'Invalid phone number format. Please check the number and try again.'
  }
  
  if (status.includes('InvalidSenderId') || statusCode === 402 || statusCode === 405) {
    return 'Invalid sender ID - The sender ID is not registered or approved in your Africa\'s Talking account. Please register and approve your sender ID in the dashboard at https://account.africastalking.com/, or remove the AFRICASTALKING_SENDER_ID environment variable to use the default numeric sender ID.'
  }
  
  if (statusCode === 500) {
    // Provide more detailed error message for 500 errors
    if (status && status.toLowerCase().includes('balance')) {
      return 'Insufficient balance in your Africa\'s Talking account. Please top up your account.'
    }
    if (status && status.toLowerCase().includes('credential') || status.toLowerCase().includes('auth')) {
      return 'Authentication failed: Invalid Africa\'s Talking API credentials. Please verify your API key and username.'
    }
  }
  
  if (statusCode === 503) {
    return 'Service unavailable (503) - Temporary issue on SMS provider. Please try again shortly.'
  }
  
  return errorMessages[statusCode] || status || 'Unknown error'
}

/**
 * Validate a single phone number (Kenyan format)
 */
export function validatePhoneNumber(phone: string): boolean {
  if (!phone || typeof phone !== 'string') return false
  
  // Remove all spaces and special characters except +
  const cleaned = phone.replace(/[\s\-\(\)]/g, '')
  
  // Kenyan phone number patterns
  const patterns = [
    /^\+254[17]\d{8}$/, // +254 format
    /^254[17]\d{8}$/, // 254 format
    /^0[17]\d{8}$/, // 0 format
    /^[17]\d{8}$/, // without country code
  ]
  
  return patterns.some(pattern => pattern.test(cleaned))
}

/**
 * Format phone number to international format
 */
export function formatPhoneNumber(phone: string): string {
  if (!phone) return phone
  
  const cleaned = phone.replace(/[\s\-\(\)]/g, '').replace(/^\+/, '')
  
  if (cleaned.startsWith('254')) {
    return `+${cleaned}`
  } else if (cleaned.startsWith('0')) {
    return `+254${cleaned.substring(1)}`
  } else if (cleaned.length === 9 && (cleaned.startsWith('7') || cleaned.startsWith('1'))) {
    return `+254${cleaned}`
  }
  
  return phone // Return original if can't format
}

/**
 * Validate and format multiple phone numbers
 */
export function validatePhoneNumbers(recipients: string | string[]): {
  valid: string[]
  invalid: string[]
  total: number
} {
  // Convert to array if single string
  const phoneArray = Array.isArray(recipients) ? recipients : [recipients]
  
  const valid: string[] = []
  const invalid: string[] = []
  
  phoneArray.forEach(phone => {
    if (validatePhoneNumber(phone)) {
      valid.push(formatPhoneNumber(phone))
    } else {
      invalid.push(phone)
    }
  })
  
  return {
    valid: [...new Set(valid)], // Remove duplicates
    invalid,
    total: phoneArray.length
  }
}

/**
 * Calculate SMS cost estimate
 */
export function calculateSMSCost(message: string, recipientCount: number): SMSCostEstimate {
  const messageLength = message.length
  let smsCount = 1
  
  if (messageLength > 160) {
    // For concatenated SMS, each part is 153 characters
    smsCount = Math.ceil(messageLength / 153)
  }
  
  const totalSMS = smsCount * recipientCount
  const totalCost = totalSMS * COST_PER_SMS
  
  return {
    cost: totalCost.toFixed(2),
    currency: 'KES',
    messageCount: totalSMS
  }
}

/**
 * Send SMS using Africa's Talking
 */
export async function sendSMS(options: SMSOptions): Promise<SMSSendResult> {
  try {
    console.log('📱 Starting SMS send process...')
    console.log('📋 SMS Options:', {
      to: Array.isArray(options.to) ? `${options.to.length} recipients` : '1 recipient',
      messageLength: options.message.length,
      from: options.from
    })
    
    // Check credentials
    if (!hasValidCredentials()) {
      console.error('❌ Invalid or missing SMS credentials')
      console.error('Credentials check:', {
        hasApiKey: !!process.env.AFRICASTALKING_API_KEY,
        hasUsername: !!process.env.AFRICASTALKING_USERNAME,
        apiKeyLength: process.env.AFRICASTALKING_API_KEY?.length || 0,
        username: process.env.AFRICASTALKING_USERNAME || 'not set'
      })
      return {
        success: false,
        message: 'SMS service not configured. Please check AFRICASTALKING_API_KEY and AFRICASTALKING_USERNAME environment variables.',
        error: 'INVALID_CREDENTIALS'
      }
    }
    
    // Log credential info (without exposing actual values)
    console.log('✅ SMS credentials validated', {
      hasApiKey: !!process.env.AFRICASTALKING_API_KEY,
      hasUsername: !!process.env.AFRICASTALKING_USERNAME,
      apiKeyLength: process.env.AFRICASTALKING_API_KEY?.length || 0,
      usernamePrefix: process.env.AFRICASTALKING_USERNAME?.substring(0, 3) || 'not set',
      environment: process.env.AFRICASTALKING_ENV || 'not set'
    })
    
    // Validate recipients - Fix the type issue here
    const validation = validatePhoneNumbers(options.to)
    console.log('📞 Phone validation result:', validation)
    
    if (validation.valid.length === 0) {
      console.error('❌ No valid phone numbers provided')
      return {
        success: false,
        message: 'No valid phone numbers provided',
        error: 'INVALID_RECIPIENTS',
        data: {
          SMSMessageData: {
            Message: 'No valid recipients',
            Recipients: []
          }
        }
      }
    }
    
    if (validation.invalid.length > 0) {
      console.warn('⚠️ Some invalid phone numbers found:', validation.invalid)
    }
    
    // Prepare SMS options
    // Note: Africa's Talking API expects:
    // - enqueue as boolean (not number)
    // - No bulkSMSMode parameter (it's determined automatically)
    // - from/senderId is optional - if not provided, API uses default numeric sender ID
    const senderId = options.from || getSenderId()
    const smsOptions: SMSOptions = {
      to: validation.valid,
      message: options.message.trim(),
      // Only include from if sender ID is explicitly set
      ...(senderId && { from: senderId }),
      // Remove bulkSMSMode - not accepted by API
      // Convert enqueue to boolean
      enqueue: options.enqueue !== undefined ? Boolean(options.enqueue) : true
    }
    
    // Log sender ID status
    if (senderId) {
      console.log('📤 SMS: Using sender ID:', senderId)
    } else {
      console.log('📤 SMS: No sender ID configured - API will use default numeric sender ID')
    }
    
    console.log('📤 Sending SMS with options:', {
      recipients: smsOptions.to,
      from: smsOptions.from,
      messageLength: smsOptions.message.length,
      bulkMode: smsOptions.bulkSMSMode
    })
    
    // Send SMS
    console.log('📤 Calling Africa\'s Talking SMS API...')
    console.log('📤 SMS Options being sent:', {
      to: smsOptions.to,
      messageLength: smsOptions.message.length,
      from: smsOptions.from,
      bulkSMSMode: smsOptions.bulkSMSMode,
      enqueue: smsOptions.enqueue
    })
    
    let response: SMSResponse
    try {
      response = await smsService.send(smsOptions)
      console.log('📨 SMS API Response received')
      console.log('📨 SMS API Response:', JSON.stringify(response, null, 2))
    } catch (apiError: any) {
      console.error('❌ SMS API call threw an error:', apiError)
      console.error('❌ Error details:', {
        message: apiError instanceof Error ? apiError.message : 'Unknown',
        stack: apiError instanceof Error ? apiError.stack : undefined,
        statusCode: apiError?.statusCode || apiError?.status || apiError?.response?.status,
        error: apiError
      })
      
      // Check for 401 Unauthorized error
      const statusCode = apiError?.statusCode || apiError?.status || apiError?.response?.status
      if (statusCode === 401 || apiError?.message?.includes('401') || apiError?.message?.includes('Unauthorized')) {
        console.error('❌ 401 Unauthorized - Invalid Africa\'s Talking credentials')
        console.error('❌ Credentials check:', {
          hasApiKey: !!process.env.AFRICASTALKING_API_KEY,
          hasUsername: !!process.env.AFRICASTALKING_USERNAME,
          apiKeyLength: process.env.AFRICASTALKING_API_KEY?.length || 0,
          usernamePrefix: process.env.AFRICASTALKING_USERNAME?.substring(0, 3) || 'not set'
        })
        
        return {
          success: false,
          message: 'Authentication failed: Invalid Africa\'s Talking API credentials. Please check your AFRICASTALKING_API_KEY and AFRICASTALKING_USERNAME environment variables.',
          error: 'INVALID_CREDENTIALS_401'
        }
      }
      
      return {
        success: false,
        message: `SMS API call failed: ${apiError instanceof Error ? apiError.message : 'Unknown error'}`,
        error: apiError instanceof Error ? apiError.message : 'API_CALL_FAILED'
      }
    }
    
    if (!response || !response.SMSMessageData) {
      console.error('❌ Invalid response format from SMS API')
      console.error('Response received:', response)
      console.error('Response structure:', response ? Object.keys(response) : 'null/undefined')
      return {
        success: false,
        message: 'Invalid response from SMS service - no SMSMessageData',
        error: 'INVALID_RESPONSE',
        data: response
      }
    }
    
    const { SMSMessageData } = response
    const recipients = SMSMessageData.Recipients || []
    
    console.log('📋 SMS Recipients response:', recipients.length, 'recipients')
    
    // Log each recipient's status for debugging
    recipients.forEach((recipient, index) => {
      const errorMessage = getErrorMessageForStatusCode(recipient.statusCode, recipient.status)
      console.log(`📱 Recipient ${index + 1}:`, {
        phone: recipient.number,
        statusCode: recipient.statusCode,
        status: recipient.status,
        cost: recipient.cost,
        messageId: recipient.messageId,
        errorMessage
      })
    })
    
    // Count successful sends
    const successfulSends = recipients.filter(r => 
      r.statusCode === 101 || r.statusCode === 102
    ).length
    
    const failedSends = recipients.filter(r => 
      r.statusCode !== 101 && r.statusCode !== 102
    ).length
    
    console.log(`✅ SMS Results: ${successfulSends} sent, ${failedSends} failed`)
    
    // Log failed recipients with details
    if (failedSends > 0) {
      const failedRecipients = recipients.filter(r => 
        r.statusCode !== 101 && r.statusCode !== 102
      )
      console.error('❌ Failed recipients:', failedRecipients.map(r => ({
        phone: r.number,
        statusCode: r.statusCode,
        status: r.status
      })))
    }
    
    // Calculate total cost
    const totalCost = recipients.reduce((sum, recipient) => {
      const cost = parseFloat(recipient.cost.replace(/[^\d.-]/g, '')) || 0
      return sum + cost
    }, 0)
    
    const isSuccess = successfulSends > 0
    
    return {
      success: isSuccess,
      message: isSuccess 
        ? `SMS sent successfully to ${successfulSends} recipient(s)${failedSends > 0 ? `. ${failedSends} failed.` : ''}`
        : 'Failed to send SMS to any recipients',
      data: response,
      cost: totalCost.toFixed(2)
    }
    
  } catch (error) {
    console.error('💥 SMS Send Error:', error)
    console.error('💥 Error details:', {
      message: error instanceof Error ? error.message : 'Unknown error',
      stack: error instanceof Error ? error.stack : undefined,
      name: error instanceof Error ? error.name : undefined
    })
    
    return {
      success: false,
      message: `Failed to send SMS: ${error instanceof Error ? error.message : 'Unknown error'}`,
      error: error instanceof Error ? error.message : 'UNKNOWN_ERROR'
    }
  }
}

/**
 * Get SMS account balance
 */
export async function getSMSBalance(): Promise<SMSBalance> {
  try {
    console.log('💰 Fetching SMS balance...')
    
    if (!hasValidCredentials()) {
      throw new Error('Invalid SMS credentials')
    }
    
    const data = await applicationService.fetchApplicationData()
    console.log('💳 Balance data:', data)
    
    // Africa's Talking returns balance in UserData
    const balance = data.UserData?.balance || '0.00'
    
    return {
      currency: 'KES',
      balance: balance
    }
    
  } catch (error) {
    console.error('💥 Balance fetch error:', error)
    throw new Error('Failed to fetch SMS balance')
  }
}

/**
 * Send bulk SMS with batching
 * Uses direct API call to official bulk SMS endpoint
 */
export async function sendBulkSMS(
  message: string,
  recipients: string[],
  options: Partial<SMSOptions> = {}
): Promise<SMSSendResult> {
  const parseHttpStatusFromError = (errorMsg: string | undefined): number | undefined => {
    if (!errorMsg) return undefined
    const match = errorMsg.match(/HTTP_(\d{3})/)
    if (match && match[1]) {
      return parseInt(match[1], 10)
    }
    return undefined
  }
  try {
    console.log(`📢 Starting bulk SMS to ${recipients.length} recipients`)
    
    if (recipients.length === 0) {
      return {
        success: false,
        message: 'No recipients provided',
        error: 'NO_RECIPIENTS'
      }
    }
    
    // Validate all recipients first
    const validation = validatePhoneNumbers(recipients)
    
    if (validation.valid.length === 0) {
      return {
        success: false,
        message: 'No valid phone numbers in recipient list',
        error: 'NO_VALID_RECIPIENTS'
      }
    }
    
    console.log(`📊 Bulk SMS validation: ${validation.valid.length} valid, ${validation.invalid.length} invalid`)
    
    // Use direct API implementation (official bulk SMS endpoint)
    const { sendBulkSMSDirect } = await import('./api-direct')
    
    // Process in batches (max 1000 per batch as per API limits)
    const batches: string[][] = []
    for (let i = 0; i < validation.valid.length; i += MAX_RECIPIENTS_PER_BATCH) {
      batches.push(validation.valid.slice(i, i + MAX_RECIPIENTS_PER_BATCH))
    }
    
    console.log(`📦 Processing ${batches.length} batch(es) using direct bulk SMS API`)
    
    const results: any[] = []
    const errors: string[] = []
    let totalSuccessful = 0
    let totalFailed = 0
    let totalCost = 0
    
    // Send each batch using direct API
    for (let i = 0; i < batches.length; i++) {
      const batch = batches[i]
      console.log(`📤 Sending batch ${i + 1}/${batches.length} (${batch.length} recipients) via direct bulk API`)
      
      // Get sender ID (can be undefined to use API default)
      const senderId = options.from || getSenderId()
      
      // Log sender ID status for this batch
      if (senderId) {
        console.log(`📤 Batch ${i + 1}: Using sender ID: ${senderId}`)
      } else {
        console.log(`📤 Batch ${i + 1}: No sender ID - API will use default numeric sender ID`)
      }
      
      const batchResult = await sendBulkSMSDirect(message, batch, {
        ...(senderId && { senderId }) // Only include senderId if it's set
      })
      
      console.log(`📊 Batch ${i + 1} result:`, {
        success: batchResult.success,
        message: batchResult.message,
        error: batchResult.error,
        recipientCount: batch.length,
        hasData: !!batchResult.data,
        recipientsInResponse: batchResult.data?.SMSMessageData?.Recipients?.length || 0,
        fullResponse: JSON.stringify(batchResult, null, 2)
      })
      
      // Log the full response structure for debugging
      if (batchResult.data) {
        console.log(`📋 Batch ${i + 1} response structure:`, {
          hasSMSMessageData: !!batchResult.data.SMSMessageData,
          smsMessageDataKeys: batchResult.data.SMSMessageData ? Object.keys(batchResult.data.SMSMessageData) : [],
          recipientsCount: batchResult.data.SMSMessageData?.Recipients?.length || 0,
          recipientsType: Array.isArray(batchResult.data.SMSMessageData?.Recipients) ? 'array' : typeof batchResult.data.SMSMessageData?.Recipients
        })
      }
      
      // Always check for data with recipients, regardless of success flag
      // Check multiple possible response structures
      const recipients = batchResult.data?.SMSMessageData?.Recipients || null
      
      // If we have recipients (even empty array), process them
      // If recipients array exists but is empty, we still want to create error entries
      if (recipients !== null && recipients !== undefined) {
        // If recipients array is empty, create failed entries for each phone number
        if (!Array.isArray(recipients) || recipients.length === 0) {
          console.warn(`⚠️ Batch ${i + 1}: Recipients array is empty or invalid, creating failed entries`)
          const errorMsg = batchResult.error || batchResult.message || 'No recipients returned from API'
          const httpStatus = parseHttpStatusFromError(batchResult.error || batchResult.message)
          const failedRecipients = batch.map((phone: string) => ({
            statusCode: httpStatus || 500,
            number: phone,
            status: httpStatus ? `HTTP_${httpStatus}` : errorMsg,
            cost: '0.00',
            messageId: ''
          }))
          
          totalFailed += batch.length
          errors.push(`Batch ${i + 1}: ${errorMsg}`)
          
          results.push({
            success: false,
            error: errorMsg,
            message: batchResult.message,
            data: {
              SMSMessageData: {
                Message: batchResult.message || 'Failed to send SMS',
                Recipients: failedRecipients
              }
            }
          })
        } else if (recipients.length > 0) {
        const batchRecipients = recipients
        const batchSuccessful = batchRecipients.filter((r: any) => 
          r.statusCode === 101 || r.statusCode === 102
        ).length
        const batchFailed = batchRecipients.length - batchSuccessful
        
        // Calculate cost from recipients
        const batchCost = batchRecipients.reduce((sum: number, r: any) => {
          const cost = parseFloat(r.cost?.replace(/[^\d.-]/g, '') || '0')
          return sum + cost
        }, 0)
        
        totalSuccessful += batchSuccessful
        totalFailed += batchFailed
        totalCost += batchCost
        
        results.push({
          success: batchSuccessful > 0,
          data: {
            SMSMessageData: {
              Message: batchResult.data?.SMSMessageData?.Message || batchResult.message || 'SMS sent',
              Recipients: batchRecipients
            }
          }
        })
        
        console.log(`✅ Batch ${i + 1} processed: ${batchSuccessful} successful, ${batchFailed} failed`)
        
        // Log any failed recipients with their error details
        if (batchFailed > 0) {
          const failed = batchRecipients.filter((r: any) => r.statusCode !== 101 && r.statusCode !== 102)
          console.error(`❌ Batch ${i + 1} failed recipients:`, failed.map((r: any) => ({
            phone: r.number,
            statusCode: r.statusCode,
            status: r.status,
            errorMessage: getErrorMessageForStatusCode(r.statusCode, r.status)
          })))
        }
        }
      } else {
        // Recipients is null or undefined - this is an error
        console.error(`❌ Batch ${i + 1} failed: No recipients in API response`)
        console.error(`❌ Batch ${i + 1} full batch result:`, JSON.stringify(batchResult, null, 2))
        console.error(`❌ Batch ${i + 1} error details:`, {
          message: batchResult.message,
          error: batchResult.error,
          hasData: !!batchResult.data,
          dataKeys: batchResult.data ? Object.keys(batchResult.data) : [],
          dataStructure: batchResult.data,
          success: batchResult.success
        })
        
        // If there's an HTTP error (like 400), add it to errors array
        if (batchResult.error && batchResult.error.startsWith('HTTP_')) {
          errors.push(`Batch ${i + 1}: ${batchResult.error} - ${batchResult.message}`)
        }
        
        // If we have an error message, add it to errors array
        const errorMsg = batchResult.error || batchResult.message || 'Unknown error'
        errors.push(`Batch ${i + 1}: ${errorMsg}`)
        const httpStatus = parseHttpStatusFromError(batchResult.error || batchResult.message)
        
        // Mark all batch recipients as failed
        totalFailed += batch.length
        
        // Create recipient entries for each phone number with the error
        // This ensures the frontend receives proper error information
        const failedRecipients = batch.map((phone: string) => ({
          statusCode: httpStatus || 500, // Use parsed HTTP status if available
          number: phone,
          status: httpStatus ? `HTTP_${httpStatus}` : errorMsg,
          cost: '0.00',
          messageId: ''
        }))
        
        results.push({
          success: false,
          error: errorMsg,
          message: batchResult.message,
          data: {
            SMSMessageData: {
              Message: batchResult.message || 'Failed to send SMS',
              Recipients: failedRecipients
            }
          }
        })
      }
      
      // Small delay between batches to avoid rate limiting
      if (i < batches.length - 1) {
        await new Promise(resolve => setTimeout(resolve, 1000))
      }
    }
    
    console.log(`✅ Bulk SMS completed: ${totalSuccessful} sent, ${totalFailed} failed, cost: KES ${totalCost.toFixed(2)}`)
    
    // Combine all results
    const combinedRecipients: SMSRecipient[] = []
    
    results.forEach((result, index) => {
      if (result.data?.SMSMessageData?.Recipients && Array.isArray(result.data.SMSMessageData.Recipients)) {
        combinedRecipients.push(...result.data.SMSMessageData.Recipients)
        console.log(`📋 Batch ${index + 1}: Added ${result.data.SMSMessageData.Recipients.length} recipients to combined list`)
      } else if (!result.success) {
        const errorMsg = result.error || result.message || 'Unknown error'
        // Only add to errors if not already there (avoid duplicates)
        if (!errors.includes(`Batch ${index + 1}: ${errorMsg}`)) {
          errors.push(`Batch ${index + 1}: ${errorMsg}`)
        }
        console.error(`❌ Batch ${index + 1} failed:`, errorMsg)
        console.error(`❌ Batch ${index + 1} result data:`, result.data)
        console.error(`❌ Batch ${index + 1} has recipients:`, !!result.data?.SMSMessageData?.Recipients)
        console.error(`❌ Batch ${index + 1} recipients count:`, result.data?.SMSMessageData?.Recipients?.length || 0)
      }
    })
    
    console.log(`📊 Combined recipients total: ${combinedRecipients.length} from ${results.length} batches`)
    
    // If we have no recipients at all, something went wrong
    if (combinedRecipients.length === 0 && validation.valid.length > 0) {
      console.error('❌ No recipients returned from SMS API. All batches may have failed.')
      console.error('Batch results summary:', results.map((r, i) => ({
        batch: i + 1,
        success: r.success,
        error: r.error,
        message: r.message,
        hasData: !!r.data,
        recipientCount: r.data?.SMSMessageData?.Recipients?.length || 0,
        dataStructure: r.data ? Object.keys(r.data) : []
      })))
      
      // Check if we got any data from API (even if empty recipients)
      const hasAnyResponse = results.some(r => r.data)
      const allErrors = errors.length > 0 ? errors : ['No recipients returned from SMS service. Please check your phone numbers and API credentials.']
      
      return {
        success: false,
        message: `Failed to send SMS to ${validation.valid.length} recipient(s). ${allErrors.join('; ')}`,
        error: errors.length > 0 ? errors.join('; ') : 'NO_RECIPIENTS_RETURNED',
        data: {
          SMSMessageData: {
            Message: `Failed to send to ${validation.valid.length} recipients`,
            Recipients: []
          }
        },
        cost: '0.00',
        errorDetails: {
          totalRecipients: validation.valid.length,
          invalidRecipients: validation.invalid.length,
          batchCount: batches.length,
          hasApiResponse: hasAnyResponse,
          batchErrors: results.map((r, i) => ({
            batch: i + 1,
            error: r.error,
            message: r.message
          }))
        }
      }
    }
    
    return {
      success: totalSuccessful > 0,
      message: `Bulk SMS completed: ${totalSuccessful} sent, ${totalFailed} failed`,
      error: errors.length > 0 ? errors.join('; ') : undefined,
      data: {
        SMSMessageData: {
          Message: `Bulk SMS to ${validation.valid.length} recipients`,
          Recipients: combinedRecipients
        }
      },
      cost: totalCost.toFixed(2)
    }
    
  } catch (error) {
    console.error('💥 Bulk SMS error:', error)
    return {
      success: false,
      message: 'Failed to send bulk SMS',
      error: error instanceof Error ? error.message : 'UNKNOWN_ERROR'
    }
  }
}

/**
 * Test SMS functionality (development mode)
 */
export async function testSMS(options: SMSOptions): Promise<SMSSendResult> {
  console.log('🧪 Test SMS mode - not actually sending')
  
  const validation = validatePhoneNumbers(options.to)
  const cost = calculateSMSCost(options.message, validation.valid.length)
  
  return {
    success: true,
    message: `Test SMS: Would send to ${validation.valid.length} recipient(s)`,
    data: {
      SMSMessageData: {
        Message: 'Test mode - SMS not actually sent',
        Recipients: validation.valid.map((phone, index) => ({
          statusCode: 101,
          number: phone,
          status: 'Success',
          cost: `KES ${(parseFloat(cost.cost) / validation.valid.length).toFixed(2)}`,
          messageId: `TEST_${Date.now()}_${index}`
        }))
      }
    },
    cost: cost.cost
  }
}