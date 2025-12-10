import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/client'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    console.log('📱 SMS Delivery Report received:', body)

    const supabase = createClient()

    if (body.id && body.phoneNumber && body.status) {
      console.log(`🔥 Updating SMS log for ${body.phoneNumber} with status: ${body.status}`)
      
      const { error } = await (supabase as any)
        .from('sms_logs')
        .update({
          status: body.status.toLowerCase(),
          response_data: {
            ...body,
            deliveredAt: new Date().toISOString()
          }
        })
        .eq('phone', body.phoneNumber)
        .or(`response_data->>messageId.eq.${body.id},response_data->>id.eq.${body.id}`)

      if (error) {
        console.error('❌ Failed to update SMS log:', error)
      } else {
        console.log('✅ SMS log updated successfully')
      }
    }

    return NextResponse.json({ 
      success: true, 
      message: 'Delivery report processed',
      timestamp: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('❌ Webhook processing error:', error)
    
    return NextResponse.json(
      { 
        success: false,
        error: 'Internal server error',
        message: 'Failed to process webhook but acknowledged'
      },
      { status: 200 }
    )
  }
}
