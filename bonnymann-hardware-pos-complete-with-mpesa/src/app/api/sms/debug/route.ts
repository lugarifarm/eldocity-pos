// FILE: src/app/api/sms/debug/route.ts
// Debug endpoint to check Africa's Talking credentials

import { NextResponse } from 'next/server'

export async function GET() {
  try {
    console.log('🔍 Debugging Africa\'s Talking credentials...')
    
    // Check environment variables (without exposing sensitive data)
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
      usernameLength: username?.length || 0,
      apiKeyLength: apiKey?.length || 0
    }
    
    console.log('🔍 Credentials check:', debug)
    
    // Test Africa's Talking client initialization
    try {
      const { hasValidCredentials } = await import('@/lib/africastalking/client')
      const validCredentials = hasValidCredentials()
      
      console.log('🔍 Valid credentials:', validCredentials)
      
      return NextResponse.json({
        success: true,
        debug,
        validCredentials,
        message: 'Credentials debug complete'
      })
    } catch (error: any) {
      console.error('🔍 Client initialization error:', error)
      
      return NextResponse.json({
        success: false,
        debug,
        validCredentials: false,
        error: error.message,
        message: 'Client initialization failed'
      })
    }
    
  } catch (error: any) {
    console.error('🔍 Debug error:', error)
    return NextResponse.json({
      success: false,
      error: error.message
    }, { status: 500 })
  }
}