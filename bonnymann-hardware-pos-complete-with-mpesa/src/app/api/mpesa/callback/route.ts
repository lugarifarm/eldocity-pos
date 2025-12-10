// FILE: src/app/api/mpesa/callback/route.ts
// Complete M-Pesa Callback Handler for Payment Status Updates

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'

interface MpesaCallbackMetadata {
  Item: Array<{
    Name: string
    Value: string | number
  }>
}

interface MpesaCallback {
  MerchantRequestID: string
  CheckoutRequestID: string
  ResultCode: number
  ResultDesc: string
  CallbackMetadata?: MpesaCallbackMetadata
}

interface MpesaCallbackRequest {
  Body: {
    stkCallback: MpesaCallback
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('📞 M-Pesa Callback: Received callback from M-Pesa')
    
    // Parse callback data
    let callbackData: MpesaCallbackRequest
    try {
      callbackData = await request.json()
      console.log('📋 M-Pesa Callback: Raw callback data:', JSON.stringify(callbackData, null, 2))
    } catch (parseError) {
      console.error('❌ M-Pesa Callback: Failed to parse callback JSON')
      return NextResponse.json({ message: 'Invalid JSON format' }, { status: 400 })
    }
    
    // Validate callback structure
    if (!callbackData.Body?.stkCallback) {
      console.error('❌ M-Pesa Callback: Invalid callback structure')
      return NextResponse.json({ message: 'Invalid callback structure' }, { status: 400 })
    }
    
    const callback = callbackData.Body.stkCallback
    const {
      MerchantRequestID,
      CheckoutRequestID,
      ResultCode,
      ResultDesc,
      CallbackMetadata
    } = callback
    
    console.log('🔍 M-Pesa Callback: Processing callback for:', {
      MerchantRequestID,
      CheckoutRequestID,
      ResultCode,
      ResultDesc
    })
    
    // Initialize Supabase client with service role
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('❌ M-Pesa Callback: Missing Supabase configuration')
      return NextResponse.json({ message: 'Server configuration error' }, { status: 500 })
    }
    
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )
    
    // Extract callback metadata for successful transactions
    let mpesaReceiptNumber: string | null = null
    let transactionDate: string | null = null
    let phoneNumber: string | null = null
    let amount: number | null = null
    
    if (ResultCode === 0 && CallbackMetadata?.Item) {
      console.log('✅ M-Pesa Callback: Transaction successful, extracting metadata...')
      
      for (const item of CallbackMetadata.Item) {
        switch (item.Name) {
          case 'MpesaReceiptNumber':
            mpesaReceiptNumber = String(item.Value)
            break
          case 'TransactionDate':
            // Convert M-Pesa date format (YYYYMMDDHHMMSS) to ISO string
            const dateStr = String(item.Value)
            if (dateStr.length === 14) {
              const year = dateStr.substring(0, 4)
              const month = dateStr.substring(4, 6)
              const day = dateStr.substring(6, 8)
              const hour = dateStr.substring(8, 10)
              const minute = dateStr.substring(10, 12)
              const second = dateStr.substring(12, 14)
              transactionDate = `${year}-${month}-${day}T${hour}:${minute}:${second}Z`
            }
            break
          case 'PhoneNumber':
            phoneNumber = String(item.Value)
            break
          case 'Amount':
            amount = Number(item.Value)
            break
        }
      }
      
      console.log('📊 M-Pesa Callback: Extracted metadata:', {
        mpesaReceiptNumber,
        transactionDate,
        phoneNumber,
        amount
      })
    } else {
      console.log('❌ M-Pesa Callback: Transaction failed or cancelled:', ResultDesc)
    }
    
    // Update transaction status in database
    try {
      const updateData: any = {
        status: ResultCode === 0 ? 'completed' : 'failed',
        result_code: ResultCode,
        result_desc: ResultDesc,
        callback_data: callbackData,
        updated_at: new Date().toISOString()
      }
      
      // Add successful transaction data
      if (ResultCode === 0) {
        if (mpesaReceiptNumber) updateData.mpesa_receipt_number = mpesaReceiptNumber
        if (transactionDate) updateData.transaction_date = transactionDate
      }
      
      console.log('💾 M-Pesa Callback: Updating transaction with checkout request ID:', CheckoutRequestID)
      
      const { data: updatedTransaction, error: updateError } = await supabase
        .from('mpesa_transactions')
        .update(updateData)
        .eq('checkout_request_id', CheckoutRequestID)
        .select()
        .single()
      
      if (updateError) {
        console.error('❌ M-Pesa Callback: Failed to update transaction:', updateError)
        
        // Try to find the transaction to see if it exists
        const { data: existingTransaction } = await supabase
          .from('mpesa_transactions')
          .select('*')
          .eq('checkout_request_id', CheckoutRequestID)
          .single()
        
        if (!existingTransaction) {
          console.error('❌ M-Pesa Callback: Transaction not found with checkout request ID:', CheckoutRequestID)
        }
        
        return NextResponse.json({ message: 'Failed to update transaction' }, { status: 500 })
      }
      
      console.log('✅ M-Pesa Callback: Transaction updated successfully:', updatedTransaction.id)
      
      // If transaction was successful, also update the associated sale
      if (ResultCode === 0 && updatedTransaction.sale_id && mpesaReceiptNumber) {
        console.log('💰 M-Pesa Callback: Updating associated sale with M-Pesa receipt...')
        
        const { error: saleUpdateError } = await supabase
          .from('sales')
          .update({ 
            mpesa_receipt_number: mpesaReceiptNumber,
            updated_at: new Date().toISOString()
          })
          .eq('id', updatedTransaction.sale_id)
        
        if (saleUpdateError) {
          console.error('❌ M-Pesa Callback: Failed to update sale:', saleUpdateError)
        } else {
          console.log('✅ M-Pesa Callback: Sale updated with M-Pesa receipt')
        }
      }
      
    } catch (dbError: any) {
      console.error('💥 M-Pesa Callback: Database error:', dbError)
      return NextResponse.json({ message: 'Database error' }, { status: 500 })
    }
    
    // Log final status
    if (ResultCode === 0) {
      console.log('🎉 M-Pesa Callback: Payment completed successfully!')
      console.log(`💳 Receipt: ${mpesaReceiptNumber}`)
      console.log(`📱 Phone: ${phoneNumber}`)
      console.log(`💰 Amount: ${amount}`)
    } else {
      console.log('💔 M-Pesa Callback: Payment failed or was cancelled')
      console.log(`❌ Reason: ${ResultDesc}`)
    }
    
    // Return success response to M-Pesa
    return NextResponse.json({
      ResultCode: 0,
      ResultDesc: 'Callback processed successfully'
    })
    
  } catch (error: any) {
    console.error('💥 M-Pesa Callback: Unexpected error:', error)
    return NextResponse.json({ message: 'Internal server error' }, { status: 500 })
  }
}

// Handle GET requests (for testing callback URL accessibility)
export async function GET() {
  return NextResponse.json({
    message: 'M-Pesa callback endpoint is active. Only POST requests are accepted.',
    timestamp: new Date().toISOString()
  })
}

// Handle other HTTP methods
export async function PUT() {
  return NextResponse.json(
    { error: 'Method not allowed. Only POST requests are accepted.' },
    { status: 405 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Method not allowed. Only POST requests are accepted.' },
    { status: 405 }
  )
}