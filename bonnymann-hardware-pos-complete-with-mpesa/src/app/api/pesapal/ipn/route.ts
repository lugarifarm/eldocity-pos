// FILE: src/app/api/pesapal/ipn/route.ts
// PESAPAL IPN (INSTANT PAYMENT NOTIFICATION) HANDLER

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const orderTrackingId = searchParams.get('OrderTrackingId')
    const orderMerchantReference = searchParams.get('OrderMerchantReference')
    const orderNotificationType = searchParams.get('OrderNotificationType')

    console.log('📡 IPN notification received:', {
      orderTrackingId,
      orderMerchantReference,
      orderNotificationType
    })

    if (!orderTrackingId) {
      console.error('❌ Missing OrderTrackingId in IPN')
      return NextResponse.json({ message: 'Missing OrderTrackingId' }, { status: 400 })
    }

    // Log the IPN notification
    const supabase = createClient()
    
    try {
      await (supabase as any)
        .from('pesapal_ipn_logs')
        .insert({
          order_tracking_id: orderTrackingId,
          merchant_reference: orderMerchantReference,
          notification_type: orderNotificationType,
          raw_data: Object.fromEntries(searchParams.entries()),
          processed: false,
          created_at: new Date().toISOString()
        })
    } catch (logError) {
      console.error('⚠️ Failed to log IPN:', logError)
      // Continue processing even if logging fails
    }

    // Check payment status with Pesapal
    try {
      const statusResponse = await fetch(
        `${process.env.NEXT_PUBLIC_APP_URL}/api/pesapal/status?orderTrackingId=${orderTrackingId}`
      )

      if (statusResponse.ok) {
        const statusData = await statusResponse.json()
        console.log('✅ Payment status updated via IPN:', statusData.status)
        
        // Update the sale status if payment is completed
        if (statusData.status === 'completed') {
          // Find and update the corresponding sale
          const { data: sale } = await (supabase as any)
            .from('sales')
            .select('*')
            .eq('sale_number', orderMerchantReference)
            .single()

          if (sale && sale.status === 'pending') {
            await (supabase as any)
              .from('sales')
              .update({
                status: 'completed',
                pesapal_order_id: orderTrackingId,
                updated_at: new Date().toISOString()
              })
              .eq('id', sale.id)

            console.log('✅ Sale status updated to completed:', sale.sale_number)
          }
        }
      } else {
        console.error('❌ Failed to check payment status in IPN')
      }
    } catch (statusError) {
      console.error('❌ Error checking payment status in IPN:', statusError)
    }

    // Pesapal expects a simple response
    return NextResponse.json({ message: 'IPN received' }, { status: 200 })

  } catch (error) {
    console.error('❌ IPN processing error:', error)
    return NextResponse.json(
      { message: 'IPN processing failed' }, 
      { status: 500 }
    )
  }
}

// Handle POST requests as well (some payment processors send POST)
export async function POST(request: NextRequest) {
  return GET(request)
}