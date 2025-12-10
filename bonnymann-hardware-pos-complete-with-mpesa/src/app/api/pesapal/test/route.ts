// FILE: src/app/api/pesapal/test/route.ts
// Test route to verify Pesapal credentials and connection

import { NextRequest, NextResponse } from 'next/server'
import { createPesapalClient } from '@/lib/pesapal/client'

export async function GET(request: NextRequest) {
  try {
    console.log('🧪 Testing Pesapal connection...')
    
    // Create Pesapal client
    const pesapal = createPesapalClient()
    
    // Test the connection
    const result = await pesapal.testConnection()
    
    if (result.success) {
      console.log('✅ Pesapal test successful')
      return NextResponse.json({
        success: true,
        message: result.message,
        environment: process.env.PESAPAL_ENVIRONMENT || 'sandbox',
        ipnUrl: process.env.PESAPAL_IPN_URL,
        callbackUrl: process.env.PESAPAL_CALLBACK_URL
      })
    } else {
      console.log('❌ Pesapal test failed')
      return NextResponse.json({
        success: false,
        error: result.message
      }, { status: 400 })
    }
    
  } catch (error) {
    console.error('❌ Pesapal test error:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      details: 'Check your PESAPAL_CONSUMER_KEY and PESAPAL_CONSUMER_SECRET environment variables'
    }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { action } = body
    
    const pesapal = createPesapalClient()
    
    switch (action) {
      case 'authenticate':
        const token = await pesapal.authenticate()
        return NextResponse.json({
          success: true,
          message: 'Authentication successful',
          tokenLength: token.length,
          expiresIn: '5 minutes'
        })
        
      case 'register_ipn':
        const ipnId = await pesapal.registerIPN()
        return NextResponse.json({
          success: true,
          message: 'IPN registered successfully',
          ipnId
        })
        
      case 'get_ipns':
        const ipns = await pesapal.getIPNList()
        return NextResponse.json({
          success: true,
          message: `Found ${ipns.length} registered IPNs`,
          ipns
        })
        
      case 'test_order':
        // Create a test order
        const ipnId2 = await pesapal.registerIPN()
        
        const testOrder = {
          id: `TEST-${Date.now()}`,
          currency: 'KES',
          amount: 100,
          description: 'Test payment from Bonnymann POS',
          callback_url: process.env.PESAPAL_CALLBACK_URL!,
          notification_id: ipnId2,
          billing_address: {
            phone_number: '+254700000000',
            email_address: 'test@bonnymann.co.ke',
            country_code: 'KE',
            first_name: 'Test',
            last_name: 'Customer'
          }
        }
        
        const orderResponse = await pesapal.submitOrder(testOrder)
        
        return NextResponse.json({
          success: true,
          message: 'Test order created successfully',
          orderTrackingId: orderResponse.order_tracking_id,
          redirectUrl: orderResponse.redirect_url,
          merchantReference: orderResponse.merchant_reference
        })
        
      default:
        return NextResponse.json({
          success: false,
          error: 'Invalid action'
        }, { status: 400 })
    }
    
  } catch (error) {
    console.error('❌ Pesapal test action error:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500 })
  }
}