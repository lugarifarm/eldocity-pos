// FILE: src/app/api/pesapal/create-order/route.ts
// ENHANCED CREATE ORDER API WITH DETAILED DEBUGGING FOR PRODUCTION

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('🔄 Received order request:', body)
    
    // Get Pesapal credentials from environment variables
    const consumerKey = process.env.PESAPAL_CONSUMER_KEY
    const consumerSecret = process.env.PESAPAL_CONSUMER_SECRET
    const environment = process.env.PESAPAL_ENVIRONMENT || 'production'
    
    // Use production URL for production environment
    const baseUrl = environment === 'production' 
      ? 'https://pay.pesapal.com/v3' 
      : 'https://cybqa.pesapal.com/pesapalv3'

    console.log('🌐 Using environment:', environment)
    console.log('🔗 Base URL:', baseUrl)
    console.log('🔑 Consumer key available:', !!consumerKey)
    console.log('🔑 Consumer key length:', consumerKey?.length || 0)
    console.log('🔑 Consumer secret available:', !!consumerSecret)
    console.log('🔑 Consumer secret length:', consumerSecret?.length || 0)

    if (!consumerKey || !consumerSecret) {
      return NextResponse.json(
        { 
          success: false, 
          error: 'Pesapal credentials not configured in environment variables',
          debug: {
            hasConsumerKey: !!consumerKey,
            hasConsumerSecret: !!consumerSecret,
            environment,
            baseUrl
          }
        }, 
        { status: 500 }
      )
    }

    // Step 1: Get access token
    console.log('🔐 Getting Pesapal access token...')
    
    const authPayload = {
      consumer_key: consumerKey,
      consumer_secret: consumerSecret
    }
    
    console.log('🔐 Auth payload structure:', {
      has_consumer_key: !!authPayload.consumer_key,
      has_consumer_secret: !!authPayload.consumer_secret
    })

    try {
      const authResponse = await fetch(`${baseUrl}/api/Auth/RequestToken`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
          'User-Agent': 'Bonnymann-POS/1.0'
        },
        body: JSON.stringify(authPayload)
      })

      console.log('🔐 Auth response status:', authResponse.status)
      console.log('🔐 Auth response headers:', Object.fromEntries(authResponse.headers.entries()))

      if (!authResponse.ok) {
        const authError = await authResponse.text()
        console.error('❌ Pesapal auth failed:', authError)
        console.error('❌ Auth response status:', authResponse.status)
        console.error('❌ Auth response statusText:', authResponse.statusText)
        
        return NextResponse.json({
          success: false,
          error: `Pesapal authentication failed: ${authResponse.status}`,
          pesapal_response: {
            status: authResponse.status.toString(),
            error: authError,
            url: `${baseUrl}/api/Auth/RequestToken`,
            method: 'POST'
          }
        })
      }

      const authData = await authResponse.json()
      console.log('✅ Pesapal auth successful')
      console.log('🔐 Auth data structure:', {
        hasToken: !!authData.token,
        hasError: !!authData.error,
        tokenLength: authData.token?.length || 0
      })

      if (!authData.token) {
        console.error('❌ No access token received from Pesapal')
        return NextResponse.json({
          success: false,
          error: 'No access token received from Pesapal',
          pesapal_response: {
            status: '401',
            error: 'Missing access token',
            auth_data: authData
          }
        })
      }

      // Step 2: Register IPN if needed (for production)
      const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'https://bonnymann.shop'
      let ipnId = null
      
      try {
        console.log('📡 Checking/registering IPN URL...')
        const ipnUrl = `${appUrl}/api/pesapal/ipn`
        
        // Try to register IPN URL
        const ipnResponse = await fetch(`${baseUrl}/api/URLSetup/RegisterIPN`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${authData.token}`,
            'Accept': 'application/json',
            'User-Agent': 'Bonnymann-POS/1.0'
          },
          body: JSON.stringify({
            url: ipnUrl,
            ipn_notification_type: 'GET'
          })
        })

        if (ipnResponse.ok) {
          const ipnData = await ipnResponse.json()
          ipnId = ipnData.ipn_id
          console.log('✅ IPN registered successfully:', ipnId)
        } else {
          const ipnError = await ipnResponse.text()
          console.log('⚠️ IPN registration failed (might already exist):', ipnError)
          
          // Try to get existing IPNs
          const listIpnResponse = await fetch(`${baseUrl}/api/URLSetup/GetIpnList`, {
            method: 'GET',
            headers: {
              'Authorization': `Bearer ${authData.token}`,
              'Accept': 'application/json'
            }
          })
          
          if (listIpnResponse.ok) {
            const ipnList = await listIpnResponse.json()
            console.log('📋 Existing IPNs:', ipnList)
            
            // Use the first available IPN ID if exists
            if (ipnList && ipnList.length > 0) {
              ipnId = ipnList[0].ipn_id
              console.log('✅ Using existing IPN ID:', ipnId)
            }
          }
        }
      } catch (ipnError) {
        console.error('❌ IPN setup error:', ipnError)
        // Continue without IPN for now
      }

      // Step 3: Create payment order
      console.log('🌐 App URL for callbacks:', appUrl)
      
      const orderPayload: any = {
        id: body.merchantReference,
        currency: body.currency || 'KES',
        amount: body.amount,
        description: body.description,
        callback_url: `${appUrl}/payment/pending?orderTrackingId={OrderTrackingId}&amount=${body.amount}&currency=${body.currency}`,
        redirect_mode: '',
        branch: process.env.NEXT_PUBLIC_BUSINESS_NAME || 'Hardware Store',
        billing_address: {
          email_address: body.customerEmail || 'eldocitypaintsandhardware@gmail.com',
          phone_number: body.customerPhone || '254700000000',
          country_code: 'KE',
          first_name: body.customerName?.split(' ')[0] || 'Customer',
          last_name: body.customerName?.split(' ').slice(1).join(' ') || 'Customer',
          line_1: 'Hardware Store',
          line_2: '',
          city: 'Nairobi',
          state: 'Nairobi',
          postal_code: '00100',
          zip_code: '00100'
        }
      }

      // Add notification_id if we have one
      if (ipnId) {
        orderPayload.notification_id = ipnId
        console.log('📡 Using IPN ID:', ipnId)
      } else {
        console.log('⚠️ No IPN ID available - proceeding without notifications')
      }

      console.log('📦 Creating Pesapal order with payload:', {
        ...orderPayload,
        amount: orderPayload.amount,
        currency: orderPayload.currency,
        id: orderPayload.id
      })

      const orderResponse = await fetch(`${baseUrl}/api/Transactions/SubmitOrderRequest`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${authData.token}`,
          'Accept': 'application/json',
          'User-Agent': 'Bonnymann-POS/1.0'
        },
        body: JSON.stringify(orderPayload)
      })

      console.log('📦 Order response status:', orderResponse.status)
      console.log('📦 Order response headers:', Object.fromEntries(orderResponse.headers.entries()))

      if (!orderResponse.ok) {
        const orderError = await orderResponse.text()
        console.error('❌ Pesapal order creation failed:', orderError)
        console.error('❌ Order response status:', orderResponse.status)
        console.error('❌ Order response statusText:', orderResponse.statusText)
        
        return NextResponse.json({
          success: false,
          error: `Failed to create order: ${orderResponse.status}`,
          pesapal_response: {
            status: orderResponse.status.toString(),
            error: orderError,
            url: `${baseUrl}/api/Transactions/SubmitOrderRequest`,
            method: 'POST',
            auth_token_available: !!authData.token
          }
        })
      }

      const orderData = await orderResponse.json()
      console.log('✅ Pesapal order created successfully:', orderData)
      console.log('📦 Order data structure:', {
        hasOrderTrackingId: !!orderData.order_tracking_id,
        hasRedirectUrl: !!orderData.redirect_url,
        hasMerchantReference: !!orderData.merchant_reference,
        hasError: !!orderData.error,
        allKeys: Object.keys(orderData)
      })

      // Check for errors in the response
      if (orderData.error) {
        console.error('❌ Pesapal returned an error:', orderData.error)
        return NextResponse.json({
          success: false,
          error: `Pesapal error: ${orderData.error}`,
          pesapal_response: {
            status: '400',
            error: orderData.error,
            full_response: orderData
          }
        })
      }

      // Validate required fields
      if (!orderData.order_tracking_id || !orderData.redirect_url) {
        console.error('❌ Missing required fields in Pesapal response')
        return NextResponse.json({
          success: false,
          error: 'Invalid response from Pesapal - missing required fields',
          pesapal_response: {
            status: '422',
            error: 'Missing order_tracking_id or redirect_url',
            received_data: orderData
          }
        })
      }

      // Step 3: Store payment record in database
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (user) {
        const tenantId = process.env.NEXT_PUBLIC_TENANT_ID || user.id
        
        const paymentRecord = {
          tenant_id: tenantId,
          merchant_reference: body.merchantReference,
          order_tracking_id: orderData.order_tracking_id,
          amount: body.amount,
          currency: body.currency || 'KES',
          description: body.description,
          customer_name: body.customerName,
          customer_email: body.customerEmail,
          customer_phone: body.customerPhone,
          status: 'pending',
          pesapal_merchant_reference: orderData.merchant_reference,
          redirect_url: orderData.redirect_url,
          created_at: new Date().toISOString()
        }

        const { error: insertError } = await (supabase as any)
          .from('pesapal_payments')
          .insert(paymentRecord)

        if (insertError) {
          console.error('⚠️ Failed to store payment record:', insertError)
          // Don't throw here - order was created successfully
        } else {
          console.log('✅ Payment record stored in database')
        }
      }

      // Return successful response
      return NextResponse.json({
        success: true,
        order_tracking_id: orderData.order_tracking_id,
        merchant_reference: orderData.merchant_reference,
        redirect_url: orderData.redirect_url,
        environment: environment,
        pesapal_response: orderData
      })

    } catch (fetchError) {
      console.error('❌ Network error during Pesapal request:', fetchError)
      return NextResponse.json({
        success: false,
        error: 'Network error communicating with Pesapal',
        pesapal_response: {
          status: '500',
          error: fetchError instanceof Error ? fetchError.message : 'Network error',
          type: 'NETWORK_ERROR'
        }
      })
    }

  } catch (error) {
    console.error('❌ Create order error:', error)
    
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      pesapal_response: {
        status: '500',
        error: 'Internal server error',
        details: error instanceof Error ? error.message : 'Unknown error'
      }
    }, { status: 500 })
  }
}