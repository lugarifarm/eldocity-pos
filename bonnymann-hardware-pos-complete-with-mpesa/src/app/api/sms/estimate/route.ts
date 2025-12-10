// FILE: src/app/api/sms/estimate/route.ts
// FIXED SMS COST ESTIMATION API ROUTE

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    console.log('💰 SMS cost estimation request received')
    
    const body = await request.json()
    const { message, recipients } = body
    
    console.log('📊 Estimation data:', {
      messageLength: message?.length,
      recipientCount: recipients?.length
    })
    
    // Validate inputs
    if (!message || typeof message !== 'string') {
      return NextResponse.json(
        { success: false, error: 'Message is required' },
        { status: 400 }
      )
    }
    
    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Recipients array is required' },
        { status: 400 }
      )
    }

    // Verify user authentication
    const supabase = await createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Import the correct function from SMS service
    const { calculateSMSCost } = await import('@/lib/africastalking/sms')
    
    // Calculate cost estimate
    const estimate = calculateSMSCost(message.trim(), recipients.length)
    console.log('💰 Cost estimate:', estimate)
    
    // Return cost estimate
    return NextResponse.json({
      success: true,
      data: {
        cost: estimate.cost,
        currency: estimate.currency,
        messageCount: estimate.messageCount,
        recipientCount: recipients.length,
        costPerSMS: 1.50,
        messageLength: message.length,
        smsPerRecipient: Math.ceil(message.length / 160)
      }
    })
    
  } catch (error) {
    console.error('💥 SMS estimation error:', error)
    
    return NextResponse.json(
      { 
        success: false, 
        error: 'Failed to estimate SMS cost',
        details: error instanceof Error ? error.message : 'Unknown error'
      },
      { status: 500 }
    )
  }
}