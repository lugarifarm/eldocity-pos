import { NextResponse } from 'next/server'
import AfricasTalking from 'africastalking'

export async function GET() {
  try {
    console.log('🔍 Debugging Africa\'s Talking credentials...')
    
    const username = process.env.AFRICASTALKING_USERNAME
    const apiKey = process.env.AFRICASTALKING_API_KEY
    const senderId = process.env.AFRICASTALKING_SENDER_ID
    const environment = process.env.AFRICASTALKING_ENV
    
    const debug = {
      username: username ? `${username.substring(0, 3)}***` : 'NOT SET',
      apiKey: apiKey ? `${apiKey.substring(0, 8)}***` : 'NOT SET',
      senderId: senderId || 'NOT SET',
      environment: environment || 'NOT SET',
      hasUsername: !!username,
      hasApiKey: !!apiKey,
      hasSenderId: !!senderId,
      isConfigured: !!(username && apiKey)
    }
    
    console.log('Debug info:', debug)
    
    if (!debug.isConfigured) {
      return NextResponse.json({
        success: false,
        error: 'Africa\'s Talking credentials not configured',
        debug
      })
    }
    
    // Test initialization - only if credentials exist
    const client = AfricasTalking({
      apiKey: apiKey!,
      username: username!
    })
    
    return NextResponse.json({
      success: true,
      message: 'Africa\'s Talking client initialized successfully',
      debug
    })
    
  } catch (error: any) {
    console.error('❌ Debug error:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Unknown error',
        stack: error.stack
      },
      { status: 500 }
    )
  }
}
