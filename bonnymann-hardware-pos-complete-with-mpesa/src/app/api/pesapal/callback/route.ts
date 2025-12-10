// FILE: src/app/api/pesapal/callback/route.ts
// ENHANCED PESAPAL CALLBACK HANDLER WITH RECEIPT GENERATION

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/client'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const orderTrackingId = searchParams.get('OrderTrackingId')
    const merchantReference = searchParams.get('OrderMerchantReference')

    console.log('Pesapal callback received:', { orderTrackingId, merchantReference })

    if (!orderTrackingId) {
      console.error('Missing OrderTrackingId in callback')
      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/payment/error?message=Invalid callback data`)
    }

    // Check payment status with Pesapal
    const statusResponse = await fetch(
      `${process.env.NEXT_PUBLIC_APP_URL}/api/pesapal/status?orderTrackingId=${orderTrackingId}`
    )

    if (!statusResponse.ok) {
      console.error('Failed to check payment status:', statusResponse.status)
      return NextResponse.redirect(`${process.env.NEXT_PUBLIC_APP_URL}/payment/error?message=Failed to verify payment`)
    }

    const payment = await statusResponse.json()
    console.log('Payment status from Pesapal:', payment)

    // Update database based on payment status
    const supabase = createClient()
    const redirectUrl = new URL(process.env.NEXT_PUBLIC_APP_URL!)

    switch (payment.status) {
      case 'completed':
        // Update sale status to completed
        if (merchantReference) {
          try {
            const { data: sale, error: saleError } = await (supabase as any)
              .from('sales')
              .update({ 
                status: 'completed',
                pesapal_order_id: orderTrackingId,
                pesapal_merchant_reference: merchantReference,
                confirmation_code: payment.confirmation_code || null,
                updated_at: new Date().toISOString()
              })
              .eq('sale_number', merchantReference)
              .select('*, sale_items(*)')
              .single()

            if (saleError) {
              console.error('Failed to update sale:', saleError)
            } else if (sale) {
              // Update product stock for completed sale
              for (const item of sale.sale_items) {
                await (supabase as any)
                  .from('products')
                  .update({ 
                    quantity: (supabase as any).raw(`quantity - ${item.quantity}`) 
                  })
                  .eq('id', item.product_id)
              }
              console.log('Sale completed and stock updated:', sale.sale_number)
            }
          } catch (error) {
            console.error('Error updating sale:', error)
          }
        }

        redirectUrl.pathname = '/payment/success'
        redirectUrl.searchParams.set('orderTrackingId', orderTrackingId)
        redirectUrl.searchParams.set('amount', payment.amount?.toString() || '0')
        redirectUrl.searchParams.set('currency', payment.currency || 'KES')
        redirectUrl.searchParams.set('confirmationCode', payment.confirmation_code || '')
        break
        
      case 'failed':
        redirectUrl.pathname = '/payment/failed'
        redirectUrl.searchParams.set('orderTrackingId', orderTrackingId)
        redirectUrl.searchParams.set('message', payment.message || 'Payment was declined')
        break
        
      case 'cancelled':
        redirectUrl.pathname = '/payment/failed'
        redirectUrl.searchParams.set('orderTrackingId', orderTrackingId)
        redirectUrl.searchParams.set('message', 'Payment was cancelled')
        break
        
      default:
        redirectUrl.pathname = '/payment/pending'
        redirectUrl.searchParams.set('orderTrackingId', orderTrackingId)
        if (payment.amount) redirectUrl.searchParams.set('amount', payment.amount.toString())
        if (payment.currency) redirectUrl.searchParams.set('currency', payment.currency)
        break
    }

    console.log('Redirecting to:', redirectUrl.toString())
    return NextResponse.redirect(redirectUrl.toString())

  } catch (error) {
    console.error('Callback error:', error)
    return NextResponse.redirect(
      `${process.env.NEXT_PUBLIC_APP_URL}/payment/error?message=Callback processing failed`
    )
  }
}