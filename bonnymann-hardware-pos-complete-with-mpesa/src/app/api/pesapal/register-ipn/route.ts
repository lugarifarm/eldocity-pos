// FILE: src/app/api/pesapal/register-ipn/route.ts
// REGISTER IPN URL WITH PESAPAL

import { NextRequest, NextResponse } from 'next/server'
import { createPesapalService } from '@/lib/services/pesapal-service'
import { createClient } from '@/lib/supabase/client'

export async function POST(request: NextRequest) {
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

    const { ipnUrl } = await request.json()
    
    if (!ipnUrl) {
      return NextResponse.json({ 
        success: false, 
        message: 'IPN URL is required' 
      }, { status: 400 })
    }

    // Create Pesapal service for tenant
    const pesapalService = createPesapalService(profile.tenant_id)
    
    // Register IPN URL
    const ipnId = await pesapalService.registerIPN(ipnUrl)
    
    return NextResponse.json({
      success: true,
      data: {
        ipn_id: ipnId,
        ipn_url: ipnUrl
      },
      message: 'IPN URL registered successfully'
    })

  } catch (error) {
    console.error('IPN registration error:', error)
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'IPN registration failed'
    }, { status: 500 })
  }
}