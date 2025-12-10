import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { getServerUserTenantId } from '@/lib/utils/tenant-server'

/**
 * Determine if an SMS recipient succeeded based on statusCode and status field
 * Checks multiple indicators to handle edge cases where statusCode and status don't align
 */
function isRecipientSuccess(recipient: any): boolean {
  const statusCode = recipient.statusCode
  const status = recipient.status || ''
  const statusLower = status.toLowerCase()
  
  // Known success status codes
  if (statusCode === 101 || statusCode === 102) {
    return true
  }
  
  // Check status field for success indicators
  const successIndicators = ['success', 'sent', 'queued', 'delivered', 'accepted']
  if (successIndicators.some(indicator => statusLower.includes(indicator))) {
    // If status indicates success AND we have a messageId, it's likely successful
    if (recipient.messageId) {
      return true
    }
  }
  
  // If we have a messageId and cost but no error status, likely successful
  if (recipient.messageId && recipient.cost && !statusLower.includes('fail') && !statusLower.includes('error')) {
    return true
  }
  
  return false
}

export async function POST(request: NextRequest) {
  try {
    console.log('📤 SMS Send API: Request received')
    const body = await request.json()
    const { recipients, message, campaignId, testMode = false } = body

    console.log('📋 SMS Send API: Request data:', {
      recipientCount: recipients?.length || 0,
      messageLength: message?.length || 0,
      campaignId: campaignId || 'none',
      testMode
    })

    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      console.error('❌ SMS Send API: No recipients provided')
      return NextResponse.json({ error: 'Recipients array is required' }, { status: 400 })
    }

    if (!message || message.trim().length === 0) {
      console.error('❌ SMS Send API: No message provided')
      return NextResponse.json({ error: 'Message is required' }, { status: 400 })
    }

    const supabase = await createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      console.error('❌ SMS Send API: Authentication failed', authError)
      return NextResponse.json({ success: false, error: 'Unauthorized' }, { status: 401 })
    }

    console.log('✅ SMS Send API: User authenticated:', user.id)

    // Get tenant_id for tenant isolation
    const tenantId = await getServerUserTenantId()
    if (!tenantId) {
      console.error('❌ SMS Send API: Unable to determine tenant')
      return NextResponse.json({ success: false, error: 'Unable to determine tenant' }, { status: 401 })
    }

    console.log('✅ SMS Send API: Tenant ID:', tenantId)

    let result
    if (testMode) {
      console.log('🧪 SMS Send API: Test mode - simulating SMS send')
      result = {
        success: true,
        sentCount: recipients.length,
        errorCount: 0,
        results: recipients.map((phone: string, index: number) => ({
          phone, status: 'success', messageId: `TEST_${Date.now()}_${index}`, cost: '1.50'
        })),
        testMode: true,
        message: 'Test mode - SMS not actually sent'
      }
      console.log('✅ SMS Send API: Test mode result:', result)
    } else {
      try {
        console.log('📱 SMS Send API: Importing sendBulkSMS...')
        const { sendBulkSMS } = await import('@/lib/africastalking/sms')
        const { getSenderId, hasSenderId } = await import('@/lib/africastalking/client')
        
        // Log sender ID status for debugging
        const senderId = getSenderId()
        if (hasSenderId()) {
          console.log('📱 SMS Send API: Using custom sender ID:', senderId)
        } else {
          console.log('📱 SMS Send API: No custom sender ID configured - API will use default numeric sender ID')
          console.log('ℹ️ SMS Send API: To use a custom sender ID, set AFRICASTALKING_SENDER_ID in Vercel environment variables')
        }
        
        console.log('📱 SMS Send API: Sending SMS via Africa\'s Talking...')
        const smsResult = await sendBulkSMS(message.trim(), recipients, {})
        console.log('📨 SMS Send API: SMS result received:', {
          success: smsResult.success,
          message: smsResult.message,
          error: smsResult.error,
          recipientCount: smsResult.data?.SMSMessageData?.Recipients?.length || 0
        })
        
        const responseRecipients = smsResult.data?.SMSMessageData?.Recipients || []
        
        // Handle case where no recipients are returned
        if (responseRecipients.length === 0 && !smsResult.success) {
          // No recipients returned - create results array for each input recipient with error
          console.error('❌ SMS Send API: No recipients returned from SMS service')
          console.error('❌ SMS Send API: Input recipients count:', recipients.length)
          console.error('❌ SMS Send API: SMS result:', {
            success: smsResult.success,
            message: smsResult.message,
            error: smsResult.error,
            hasData: !!smsResult.data
          })
          
          result = {
            success: false,
            sentCount: 0,
            errorCount: recipients.length,
            results: recipients.map((phone: string) => ({
              phone,
              status: 'failed',
              error: smsResult.error || smsResult.message || 'No recipients returned from SMS service',
              statusCode: undefined,
              statusMessage: undefined
            })),
            testMode: false,
            message: smsResult.message || 'Failed to send SMS. No recipients returned from SMS service.',
            error: smsResult.error || 'NO_RECIPIENTS_RETURNED',
            errorDetails: smsResult.errorDetails
          }
        } else {
          // Process recipients that were returned
          // Use helper function to determine success based on both statusCode and status field
          const successCount = responseRecipients.filter((r: any) => isRecipientSuccess(r)).length
          const failCount = responseRecipients.filter((r: any) => !isRecipientSuccess(r)).length
          
          console.log('📊 SMS Send API: Results summary:', {
            successCount,
            failCount,
            total: responseRecipients.length,
            inputTotal: recipients.length
          })
          
          // Import error message helper
          const { getErrorMessageForStatusCode } = await import('@/lib/africastalking/sms')
          
          // Log detailed results if there are failures
          if (failCount > 0 || !smsResult.success || responseRecipients.length === 0) {
            const failedRecipients = responseRecipients.filter((r: any) => !isRecipientSuccess(r)) || []
            console.error('❌ SMS Send API: Failed recipients:', failedRecipients.map((r: any) => ({
              phone: r.number,
              statusCode: r.statusCode,
              status: r.status,
              messageId: r.messageId,
              cost: r.cost,
              errorMessage: getErrorMessageForStatusCode(r.statusCode, r.status)
            })))
            console.error('❌ SMS Send API: SMS result error:', smsResult.error)
          }
          
          // Log any recipients that might be incorrectly classified
          responseRecipients.forEach((r: any) => {
            const isSuccess = isRecipientSuccess(r)
            const hasMessageId = !!r.messageId
            const hasCost = !!r.cost
            const statusLower = (r.status || '').toLowerCase()
            
            // Warn if we're marking as failed but have success indicators
            if (!isSuccess && hasMessageId && hasCost && (statusLower.includes('success') || statusLower.includes('sent'))) {
              console.warn('⚠️ SMS Send API: Potential misclassification:', {
                phone: r.number,
                statusCode: r.statusCode,
                status: r.status,
                messageId: r.messageId,
                cost: r.cost,
                note: 'Has messageId and cost with success status, but marked as failed'
              })
            }
          })
          
          const recipientsToProcess = responseRecipients.length > 0 ? responseRecipients : []
          result = {
            success: smsResult.success || successCount > 0, // Consider successful if any recipients succeeded
            sentCount: successCount,
            errorCount: failCount,
            results: recipientsToProcess.map((r: any) => {
              const isSuccess = isRecipientSuccess(r)
              const errorMessage = isSuccess ? undefined : getErrorMessageForStatusCode(r.statusCode, r.status)
              
              // Don't use success messages as error messages
              const statusLower = (r.status || '').toLowerCase()
              const finalError = errorMessage && !statusLower.includes('success') && !statusLower.includes('sent') 
                ? errorMessage 
                : undefined
              
              return {
                phone: r.number,
                status: isSuccess ? 'success' : 'failed',
                messageId: r.messageId,
                cost: r.cost,
                error: finalError,
                statusCode: r.statusCode,
                statusMessage: r.status
              }
            }),
            testMode: false,
            message: smsResult.message,
            error: smsResult.error || (failCount > 0 && successCount === 0 ? `Failed to send to ${failCount} recipient(s). See details below.` : undefined),
            errorDetails: smsResult.errorDetails
          }
        }
      } catch (smsError) {
        console.error('❌ SMS Send API: Error sending SMS:', smsError)
        const errorMessage = smsError instanceof Error ? smsError.message : 'Unknown error'
        const errorStack = smsError instanceof Error ? smsError.stack : undefined
        console.error('❌ SMS Send API: Error details:', {
          message: errorMessage,
          stack: errorStack,
          error: smsError
        })
        result = {
          success: false,
          sentCount: 0,
          errorCount: recipients.length,
          results: recipients.map((phone: string) => ({
            phone, 
            status: 'failed', 
            error: errorMessage,
            errorDetails: smsError
          })),
          testMode: false,
          message: `SMS sending failed: ${errorMessage}`,
          error: errorMessage,
          errorDetails: process.env.NODE_ENV === 'development' ? {
            message: errorMessage,
            stack: errorStack
          } : undefined
        }
      }
    }

    if (campaignId && !testMode && result.success) {
      try {
        console.log('📝 SMS Send API: Updating campaign status...')
        const supabase = await createServerSupabaseClient()
        // CRITICAL: Add tenant isolation when updating campaign
        const { error: updateError } = await (supabase as any)
          .from('sms_campaigns')
          .update({
            sent_count: result.sentCount,
            status: result.sentCount > 0 ? 'completed' : 'failed',
            updated_at: new Date().toISOString()
          })
          .eq('id', campaignId)
          .eq('tenant_id', tenantId) // CRITICAL: Ensure tenant isolation
        
        if (updateError) {
          console.error('❌ SMS Send API: Campaign update error:', updateError)
        } else {
          console.log('✅ SMS Send API: Campaign updated successfully')
        }
      } catch (campaignError) {
        console.error('❌ SMS Send API: Campaign update error:', campaignError)
      }
    }

    if (campaignId && !testMode) {
      try {
        console.log('📋 SMS Send API: Creating SMS logs...')
        const supabase = await createServerSupabaseClient()
        const logEntries = result.results.map((smsResult: any) => ({
          campaign_id: campaignId,
          phone: smsResult.phone,
          message: message,
          status: smsResult.status,
          response_data: { messageId: smsResult.messageId, cost: smsResult.cost, error: smsResult.error }
        }))
        // Note: sms_logs should have tenant_id via campaign_id foreign key, but we can add it explicitly if needed
        const { error: logError } = await (supabase as any)
          .from('sms_logs')
          .insert(Array.isArray(logEntries) ? logEntries : [logEntries])
        
        if (logError) {
          console.error('❌ SMS Send API: SMS logging error:', logError)
        } else {
          console.log('✅ SMS Send API: SMS logs created:', logEntries.length)
        }
      } catch (logError) {
        console.error('❌ SMS Send API: SMS logging error:', logError)
      }
    }

    console.log('✅ SMS Send API: Returning result:', {
      success: result.success,
      sentCount: result.sentCount,
      errorCount: result.errorCount
    })

    return NextResponse.json(result)
  } catch (error) {
    console.error('❌ SMS Send API: Unexpected error:', error)
    return NextResponse.json({
      error: 'SMS sending failed',
      message: error instanceof Error ? error.message : 'Unknown error',
      success: false,
      sentCount: 0,
      errorCount: 0,
      results: []
    }, { status: 500 })
  }
}
