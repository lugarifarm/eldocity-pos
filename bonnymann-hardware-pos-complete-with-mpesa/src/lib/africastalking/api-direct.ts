// FILE: src/lib/africastalking/api-direct.ts
// Direct API implementation using official Africa's Talking bulk SMS endpoint

import { hasValidCredentials, getSenderId, hasSenderId } from './client'

const API_BASE_URL = 'https://api.africastalking.com/version1/messaging'

interface BulkSMSRequest {
  username: string
  message: string
  phoneNumbers: string[]
  senderId?: string
  maskedNumber?: string
  telco?: string
}

interface BulkSMSResponse {
  SMSMessageData: {
    Message: string
    Recipients: Array<{
      statusCode: number
      number: string
      status: string
      cost: string
      messageId: string
    }>
  }
}

/**
 * Send bulk SMS using direct API call (official endpoint)
 */
export async function sendBulkSMSDirect(
  message: string,
  phoneNumbers: string[],
  options: {
    senderId?: string
    maskedNumber?: string
    telco?: string
  } = {}
): Promise<{
  success: boolean
  message: string
  data?: BulkSMSResponse
  error?: string
}> {
  try {
    console.log('📤 Direct API: Starting bulk SMS send...')
    
    // Check credentials
    if (!hasValidCredentials()) {
      return {
        success: false,
        message: 'SMS service not configured. Please check AFRICASTALKING_API_KEY and AFRICASTALKING_USERNAME environment variables.',
        error: 'INVALID_CREDENTIALS'
      }
    }

    const apiKey = process.env.AFRICASTALKING_API_KEY
    const username = process.env.AFRICASTALKING_USERNAME
    
    // Validate credentials exist
    if (!apiKey || !username) {
      console.error('❌ Direct API: Missing credentials', {
        hasApiKey: !!apiKey,
        hasUsername: !!username
      })
      return {
        success: false,
        message: 'Missing Africa\'s Talking credentials. Please set AFRICASTALKING_API_KEY and AFRICASTALKING_USERNAME environment variables.',
        error: 'MISSING_CREDENTIALS'
      }
    }
    
    // Get sender ID (optional - can be undefined to use API default numeric sender ID)
    const senderId = options.senderId || getSenderId()
    
    // Log sender ID status
    if (senderId) {
      console.log('📤 Direct API: Using custom sender ID:', senderId)
      if (!hasSenderId() && senderId === options.senderId) {
        console.log('📤 Direct API: Sender ID provided via options parameter')
      } else if (hasSenderId()) {
        console.log('📤 Direct API: Sender ID from AFRICASTALKING_SENDER_ID environment variable')
      }
    } else {
      console.log('📤 Direct API: No sender ID configured - Africa\'s Talking will use default numeric sender ID')
      console.log('ℹ️ Direct API: To use a custom sender ID, set AFRICASTALKING_SENDER_ID environment variable with your approved sender ID')
    }

    // Africa's Talking bulk SMS API accepts JSON requests
    // Prepare JSON request body according to official documentation
    // Note: phoneNumbers should be an array of strings
    // Remove '+' prefix from phone numbers as some APIs expect numbers without it
    const formattedPhoneNumbers = phoneNumbers.map(phone => {
      // Remove + prefix if present, as some APIs expect numbers without it
      return phone.startsWith('+') ? phone.substring(1) : phone
    })
    
    const requestBody: any = {
      username: username,
      phoneNumbers: formattedPhoneNumbers, // Array of phone numbers
      message: message.trim(),
      enqueue: true // Enable queuing (boolean: true = enable, false = disable)
    }
    
    // Only include senderId if explicitly set (optional field)
    // If omitted, Africa's Talking API will use default numeric sender ID
    if (senderId) {
      requestBody.senderId = senderId
    }
    
    // Add optional fields for hashed numbers if provided
    if (options.maskedNumber) {
      requestBody.maskedNumber = options.maskedNumber
      requestBody.phoneNumbers = [] // Must be empty array for hashed numbers
    }
    if (options.telco) {
      requestBody.telco = options.telco
    }

    console.log('📤 Direct API: Request details:', {
      username: username,
      apiKeyLength: apiKey.length,
      apiKeyPrefix: apiKey.substring(0, 8) + '...',
      messageLength: message.trim().length,
      phoneCount: phoneNumbers.length,
      phoneNumbersSample: phoneNumbers.slice(0, 3),
      senderId: senderId || '(using default numeric sender ID)',
      hasCustomSenderId: !!senderId,
      endpoint: `${API_BASE_URL}/bulk`
    })

    // Make API call
    // Retry logic for transient errors (e.g., 503)
    const maxAttempts = 3
    const backoffMs = [0, 2000, 4000] // 0s, 2s, 4s
    let response: Response | undefined
    let lastError: any
    
    for (let attempt = 0; attempt < maxAttempts; attempt++) {
      const waitMs = backoffMs[attempt] || 0
      if (waitMs > 0) {
        console.log(`⏳ Direct API: Waiting ${waitMs}ms before retry attempt ${attempt + 1}`)
        await new Promise(resolve => setTimeout(resolve, waitMs))
      }
      
      console.log('📤 Direct API: Making request to:', `${API_BASE_URL}/bulk`, { attempt: attempt + 1, maxAttempts })
      console.log('📤 Direct API: Headers:', {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
        'apiKey': `${apiKey.substring(0, 8)}...` // Log partial key for debugging
      })
      console.log('📤 Direct API: Request body structure:', {
        hasUsername: !!requestBody.username,
        phoneNumbersCount: requestBody.phoneNumbers?.length || 0,
        hasMessage: !!requestBody.message,
        hasSenderId: !!requestBody.senderId,
        enqueue: requestBody.enqueue
      })
      
      try {
        response = await fetch(`${API_BASE_URL}/bulk`, {
          method: 'POST',
          headers: {
            'Accept': 'application/json',
            'Content-Type': 'application/json',
            'apiKey': apiKey
          },
          body: JSON.stringify(requestBody)
        })
        
        console.log('📨 Direct API: Response status:', response.status, response.statusText, { attempt: attempt + 1 })
        console.log('📨 Direct API: Response headers:', Object.fromEntries(response.headers.entries()))
        
        // Retry on 503 Service Unavailable
        if (response.status === 503 && attempt < maxAttempts - 1) {
          console.warn('⚠️ Direct API: Received 503 Service Unavailable, will retry with backoff', { attempt: attempt + 1 })
          lastError = `503 Service Unavailable (attempt ${attempt + 1})`
          continue
        }
        
        // Break out if not retrying
        break
      } catch (err) {
        lastError = err
        console.error('❌ Direct API: Fetch error on attempt', attempt + 1, err)
        // Retry on network errors if attempts remain
        if (attempt < maxAttempts - 1) {
          continue
        }
        throw err
      }
    }
    
    if (!response) {
      throw new Error(`Failed to contact SMS API after ${maxAttempts} attempts: ${lastError}`)
    }

    console.log('📨 Direct API: Response status:', response.status, response.statusText)
    console.log('📨 Direct API: Response headers:', Object.fromEntries(response.headers.entries()))

    if (!response.ok) {
      const errorText = await response.text()
      let errorData: any = {}
      try {
        errorData = JSON.parse(errorText)
      } catch {
        errorData = { raw: errorText }
      }
      
      console.error('❌ Direct API: Error response:', {
        status: response.status,
        statusText: response.statusText,
        body: errorText,
        parsed: errorData
      })
      
      // Log the request that was sent for debugging
      console.error('❌ Direct API: Request that failed:', {
        url: `${API_BASE_URL}/bulk`,
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'apiKey': `${apiKey.substring(0, 8)}...`
        },
        body: JSON.stringify(requestBody, null, 2)
      })

      if (response.status === 400) {
        console.error('❌ Direct API: 400 Bad Request - Invalid request format or parameters')
        console.error('❌ Direct API: Error details:', errorData)
        console.error('❌ Direct API: Request body sent:', JSON.stringify(requestBody, null, 2))
        
        return {
          success: false,
          message: `Bad request (400): ${errorData?.error || errorData?.message || errorText || 'Invalid request format. Please check your request parameters.'}`,
          error: 'HTTP_400',
          data: errorData
        }
      }

      if (response.status === 503) {
        const retryNote = lastError ? ` Retry attempts exhausted. Last error: ${lastError}` : ''
        const message = `SMS service temporarily unavailable (503). Please try again shortly.${retryNote ? ' ' + retryNote : ''}`
        return {
          success: false,
          message,
          error: 'HTTP_503',
          data: errorData
        }
      }

      if (response.status === 401) {
        console.error('❌ Direct API: 401 Unauthorized - Credential details:', {
          hasApiKey: !!apiKey,
          hasUsername: !!username,
          apiKeyLength: apiKey?.length || 0,
          username: username || 'not set',
          apiKeyPrefix: apiKey?.substring(0, 8) || 'not set'
        })
        
        return {
          success: false,
          message: `Authentication failed (401): Invalid Africa's Talking API credentials. ${errorData?.error || errorData?.message || 'Please verify your API key and username in environment variables.'}`,
          error: 'INVALID_CREDENTIALS_401'
        }
      }

      if (response.status === 415) {
        console.error('❌ Direct API: 415 Unsupported Media Type - Request format issue')
        console.error('❌ Direct API: Content-Type used: application/json')
        console.error('❌ Direct API: Error response body:', errorText)
        console.error('❌ Direct API: Request body:', JSON.stringify(requestBody, null, 2))
        
        return {
          success: false,
          message: `Unsupported request format (415): The API rejected the request format. Please check the API documentation. Error: ${errorData?.error || errorData?.message || errorText}`,
          error: 'HTTP_415',
          data: errorData
        }
      }

      return {
        success: false,
        message: `SMS API error: ${response.status} ${response.statusText} - ${errorData?.error || errorData?.message || errorText}`,
        error: `HTTP_${response.status}`
      }
    }

    const data: BulkSMSResponse = await response.json()
    console.log('📨 Direct API: Success response:', JSON.stringify(data, null, 2))

    // Check if we have recipients in response
    if (!data.SMSMessageData) {
      console.error('❌ Direct API: No SMSMessageData in response')
      return {
        success: false,
        message: 'Invalid response format from SMS API - no SMSMessageData',
        error: 'INVALID_RESPONSE',
        data: data
      }
    }

    // Check for error messages in the response
    const responseMessage = data.SMSMessageData.Message || ''
    
    // Handle specific error cases
    if (responseMessage.includes('InvalidSenderId') || responseMessage.includes('Invalid Sender ID')) {
      console.error('❌ Direct API: Invalid Sender ID error')
      console.error('❌ Direct API: Sender ID used:', senderId || '(none - should use default)')
      console.error('❌ Direct API: Full response:', JSON.stringify(data, null, 2))
      
      const errorMessage = senderId 
        ? `Invalid Sender ID: "${senderId}" is not registered or approved in your Africa's Talking account. Please register and approve your sender ID in the Africa's Talking dashboard at https://account.africastalking.com/, or remove the AFRICASTALKING_SENDER_ID environment variable to use the default numeric sender ID.`
        : `Invalid Sender ID error occurred even though no custom sender ID was set. This may indicate an issue with your Africa's Talking account. Please contact Africa's Talking support or try setting a valid, approved sender ID in the AFRICASTALKING_SENDER_ID environment variable.`
      
      return {
        success: false,
        message: errorMessage,
        error: 'INVALID_SENDER_ID',
        data: data
      }
    }
    
    const recipients = data.SMSMessageData.Recipients || []
    
    // Check if all recipients have InvalidSenderId errors (status codes 402, 405, or 500 with InvalidSenderId message)
    if (recipients.length > 0) {
      const allInvalidSenderId = recipients.every((r: any) => 
        r.statusCode === 402 || 
        r.statusCode === 405 || 
        (r.statusCode === 500 && (r.status?.includes('InvalidSenderId') || r.status?.includes('Invalid Sender ID'))) ||
        r.status?.includes('InvalidSenderId') || 
        r.status?.includes('Invalid Sender ID')
      )
      
      // Also check if response message indicates InvalidSenderId even if recipients have 500 errors
      const hasInvalidSenderIdMessage = responseMessage.includes('InvalidSenderId') || 
                                        responseMessage.includes('Invalid Sender ID')
      
      if (allInvalidSenderId || hasInvalidSenderIdMessage) {
        console.error('❌ Direct API: Invalid Sender ID error detected')
        console.error('❌ Direct API: Sender ID used:', senderId || '(none - should use default)')
        console.error('❌ Direct API: Response message:', responseMessage)
        console.error('❌ Direct API: Recipient errors:', recipients.map((r: any) => ({
          phone: r.number,
          statusCode: r.statusCode,
          status: r.status
        })))
        
        const errorMessage = senderId
          ? `Invalid Sender ID: "${senderId}" is not registered or approved in your Africa's Talking account. ${hasInvalidSenderIdMessage ? 'The API returned an InvalidSenderId error.' : 'All recipients failed with InvalidSenderId error.'} Please register and approve your sender ID in the Africa's Talking dashboard at https://account.africastalking.com/, or remove the AFRICASTALKING_SENDER_ID environment variable to use the default numeric sender ID.`
          : `Invalid Sender ID error occurred even though no custom sender ID was set. This may indicate an issue with your Africa's Talking account. Please contact Africa's Talking support or try setting a valid, approved sender ID in the AFRICASTALKING_SENDER_ID environment variable.`
        
        return {
          success: false,
          message: errorMessage,
          error: 'INVALID_SENDER_ID',
          data: data
        }
      }
    }
    
    if (recipients.length === 0) {
      console.error('❌ Direct API: No recipients in response')
      console.error('❌ Direct API: Response message:', responseMessage)
      console.error('❌ Direct API: Full response:', JSON.stringify(data, null, 2))
      
      // Provide more helpful error message based on the response message
      let errorMessage = 'No recipients returned from SMS API.'
      if (responseMessage) {
        errorMessage = `SMS API error: ${responseMessage}. Check server logs for details.`
      }
      
      const errorType = responseMessage.includes('InvalidSenderId') ? 'INVALID_SENDER_ID' : 'NO_RECIPIENTS_RETURNED'
      const enhancedMessage = responseMessage.includes('InvalidSenderId')
        ? `${errorMessage} Sender ID used: ${senderId || '(none - should use default)'}. Please check your Africa's Talking dashboard at https://account.africastalking.com/ to register and approve a sender ID, or remove AFRICASTALKING_SENDER_ID to use the default numeric sender ID.`
        : errorMessage
      
      return {
        success: false,
        message: enhancedMessage,
        error: errorType,
        data: data
      }
    }

    // Log each recipient's status
    recipients.forEach((recipient, index) => {
      console.log(`📱 Direct API: Recipient ${index + 1}:`, {
        phone: recipient.number,
        statusCode: recipient.statusCode,
        status: recipient.status,
        cost: recipient.cost,
        messageId: recipient.messageId
      })
    })

    const successful = recipients.filter(r => r.statusCode === 101 || r.statusCode === 102).length
    const failed = recipients.filter(r => r.statusCode !== 101 && r.statusCode !== 102).length

    console.log('📊 Direct API: Results summary:', {
      total: recipients.length,
      successful,
      failed
    })

    // Log failed recipients with details
    if (failed > 0) {
      const failedRecipients = recipients.filter(r => r.statusCode !== 101 && r.statusCode !== 102)
      console.error('❌ Direct API: Failed recipients:', failedRecipients.map(r => ({
        phone: r.number,
        statusCode: r.statusCode,
        status: r.status
      })))
    }

    return {
      success: successful > 0,
      message: `Bulk SMS completed: ${successful} sent, ${failed} failed`,
      data: data
    }

  } catch (error) {
    console.error('❌ Direct API: Exception:', error)
    return {
      success: false,
      message: `Failed to send SMS: ${error instanceof Error ? error.message : 'Unknown error'}`,
      error: error instanceof Error ? error.message : 'UNKNOWN_ERROR'
    }
  }
}

