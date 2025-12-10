// FILE: src/app/api/pesapal/status/route.ts
// CHECK PAYMENT STATUS API

import { NextRequest, NextResponse } from 'next/server'
import { createPesapalService } from '@/lib/services/pesapal-service'
import { createClient } from '@/lib/supabase/client'

export async function GET(request: NextRequest) {
  try {
    const supabase = createClient()
    
    // Get current user and tenant
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    if (authError || !user) {
      return NextResponse.json({ 
        success: false, 
        message: 'Unauthorized' 
      }, { status: 401 })
    }

    // Get user's tenant
    const { data: profile } = await (supabase as any)
      .from('profiles')
      .select('tenant_id')
      .eq('id', user.id)
      .single()

    if (!profile?.tenant_id) {
      return NextResponse.json({ 
        success: false, 
        message: 'Tenant not found' 
      }, { status: 400 })
    }

    const { searchParams } = new URL(request.url)
    const orderTrackingId = searchParams.get('orderTrackingId')
    
    if (!orderTrackingId) {
      return NextResponse.json({ 
        success: false, 
        message: 'Order tracking ID is required' 
      }, { status: 400 })
    }

    // Create Pesapal service for tenant
    const pesapalService = createPesapalService(profile.tenant_id)
    
    // Get payment status
    const result = await pesapalService.getPaymentStatus(orderTrackingId)
    
    return NextResponse.json({
      success: true,
      data: result
    })

  } catch (error) {
    console.error('Status check error:', error)
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'Status check failed'
    }, { status: 500 })
  }
}