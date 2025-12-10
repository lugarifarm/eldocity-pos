// FILE: src/app/api/sms/balance/route.ts
// SMS Balance API Route

import { NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET() {
  try {
    console.log('💳 SMS Balance API: Request received')

    // Check authentication
    const supabase = await createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      console.error('❌ SMS Balance API: Authentication failed', authError)
      return NextResponse.json(
        { error: 'Unauthorized', success: false },
        { status: 401 }
      )
    }

    console.log('✅ SMS Balance API: User authenticated:', user.id)

    // Import Africa's Talking functions
    const { getSMSBalance } = await import('@/lib/africastalking/sms')
    
    console.log('💰 SMS Balance API: Fetching balance from Africa\'s Talking...')
    const balance = await getSMSBalance()
    console.log('💰 SMS Balance API: Balance result:', balance)
    
    return NextResponse.json(balance)

  } catch (error: any) {
    console.error('❌ SMS Balance API: Error:', error)
    return NextResponse.json(
      { 
        error: error.message || 'Failed to check balance',
        success: false,
        balance: '0.00',
        currency: 'KES'
      },
      { status: 500 }
    )
  }
}