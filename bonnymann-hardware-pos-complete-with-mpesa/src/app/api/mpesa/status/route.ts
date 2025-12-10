// FILE: src/app/api/mpesa/status/route.ts
// Complete M-Pesa Payment Status Query API

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 M-Pesa Status: Status query request received')
    
    // Get checkout request ID from URL parameters
    const url = new URL(request.url)
    const checkoutRequestId = url.searchParams.get('checkoutRequestId')
    
    if (!checkoutRequestId) {
      console.error('❌ M-Pesa Status: Missing checkoutRequestId parameter')
      return NextResponse.json(
        { error: 'checkoutRequestId parameter is required' },
        { status: 400 }
      )
    }
    
    console.log('🔍 M-Pesa Status: Querying status for:', checkoutRequestId)
    
    // Initialize Supabase client
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('❌ M-Pesa Status: Missing Supabase configuration')
      return NextResponse.json(
        { error: 'Server configuration error' },
        { status: 500 }
      )
    }
    
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )
    
    // Query transaction status from database
    const { data: transaction, error } = await supabase
      .from('mpesa_transactions')
      .select('*')
      .eq('checkout_request_id', checkoutRequestId)
      .single()
    
    if (error) {
      if (error.code === 'PGRST116') {
        console.log('❌ M-Pesa Status: Transaction not found:', checkoutRequestId)
        return NextResponse.json(
          { error: 'Transaction not found' },
          { status: 404 }
        )
      }
      
      console.error('❌ M-Pesa Status: Database error:', error)
      return NextResponse.json(
        { error: 'Database query failed' },
        { status: 500 }
      )
    }
    
    console.log('✅ M-Pesa Status: Transaction found:', transaction.id)
    
    // Prepare response data
    const response = {
      checkoutRequestId: transaction.checkout_request_id,
      merchantRequestId: transaction.merchant_request_id,
      status: transaction.status,
      amount: transaction.amount,
      phoneNumber: transaction.phone_number,
      accountReference: transaction.account_reference,
      transactionDescription: transaction.transaction_desc,
      createdAt: transaction.created_at,
      updatedAt: transaction.updated_at
    }
    
    // Add success-specific data if transaction completed
    if (transaction.status === 'completed') {
      Object.assign(response, {
        mpesaReceiptNumber: transaction.mpesa_receipt_number,
        transactionDate: transaction.transaction_date,
        resultCode: transaction.result_code,
        resultDescription: transaction.result_desc
      })
    }
    
    // Add failure-specific data if transaction failed
    if (transaction.status === 'failed' || transaction.status === 'cancelled') {
      Object.assign(response, {
        resultCode: transaction.result_code,
        resultDescription: transaction.result_desc
      })
    }
    
    console.log('📊 M-Pesa Status: Returning status:', transaction.status)
    
    return NextResponse.json({
      success: true,
      data: response
    })
    
  } catch (error: any) {
    console.error('💥 M-Pesa Status: Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error: ' + error.message },
      { status: 500 }
    )
  }
}

// Handle POST requests for transaction status queries (alternative approach)
export async function POST(request: NextRequest) {
  try {
    console.log('🔍 M-Pesa Status: POST status query request received')
    
    let body: { checkoutRequestId: string }
    try {
      body = await request.json()
    } catch (parseError) {
      return NextResponse.json(
        { error: 'Invalid JSON format' },
        { status: 400 }
      )
    }
    
    if (!body.checkoutRequestId) {
      return NextResponse.json(
        { error: 'checkoutRequestId is required' },
        { status: 400 }
      )
    }
    
    // Reuse the GET logic with the checkoutRequestId from body
    const url = new URL(request.url)
    url.searchParams.set('checkoutRequestId', body.checkoutRequestId)
    
    // Create a new request object with the modified URL
    const modifiedRequest = new NextRequest(url.toString(), {
      method: 'GET',
      headers: request.headers
    })
    
    return await GET(modifiedRequest)
    
  } catch (error: any) {
    console.error('💥 M-Pesa Status POST: Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error: ' + error.message },
      { status: 500 }
    )
  }
}

// Handle other HTTP methods
export async function PUT() {
  return NextResponse.json(
    { error: 'Method not allowed. Use GET or POST to query transaction status.' },
    { status: 405 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Method not allowed. Use GET or POST to query transaction status.' },
    { status: 405 }
  )
}