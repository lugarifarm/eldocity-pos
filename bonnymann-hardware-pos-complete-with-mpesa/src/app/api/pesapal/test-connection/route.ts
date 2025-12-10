// FILE: src/app/api/pesapal/test-connection/route.ts
// TEST PESAPAL CONNECTION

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

    // Create Pesapal service for tenant
    const pesapalService = createPesapalService(profile.tenant_id)
    
    // Test connection
    const isConnected = await pesapalService.testConnection()
    
    if (isConnected) {
      return NextResponse.json({
        success: true,
        message: 'Connection successful',
        data: {
          connected: true,
          timestamp: new Date().toISOString()
        }
      })
    } else {
      return NextResponse.json({
        success: false,
        message: 'Connection failed',
        data: {
          connected: false,
          timestamp: new Date().toISOString()
        }
      }, { status: 400 })
    }

  } catch (error) {
    console.error('Connection test error:', error)
    return NextResponse.json({
      success: false,
      message: error instanceof Error ? error.message : 'Connection test failed',
      data: {
        connected: false,
        timestamp: new Date().toISOString(),
        error: error instanceof Error ? error.message : 'Unknown error'
      }
    }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  // Allow GET requests for simple connection testing
  return POST(request)
}