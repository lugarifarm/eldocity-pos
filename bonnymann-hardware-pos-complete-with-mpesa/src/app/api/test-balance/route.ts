import { NextResponse } from 'next/server'
import AfricasTalking from 'africastalking'

export async function GET() {
  try {
    console.log('🧪 Testing Africa\'s Talking balance...')
    
    const apiKey = process.env.AFRICASTALKING_API_KEY
    const username = process.env.AFRICASTALKING_USERNAME
    
    console.log('🔑 Using credentials:', {
      username: username,
      hasApiKey: !!apiKey
    })
    
    if (!apiKey || !username) {
      return NextResponse.json({
        success: false,
        error: 'Missing credentials',
        details: {
          hasApiKey: !!apiKey,
          hasUsername: !!username
        }
      })
    }
    
    const client = AfricasTalking({
      apiKey: apiKey,
      username: username
    })
    const application = (client as any).APPLICATION || (client as any).application
    
    console.log('📱 Fetching balance...')
    const data = await application.fetchApplicationData()
    
    console.log('💰 Balance data:', data)
    
    return NextResponse.json({
      success: true,
      balance: data.UserData?.balance || 'Unknown',
      data
    })
    
  } catch (error: any) {
    console.error('❌ Balance test error:', error)
    return NextResponse.json(
      { 
        success: false,
        error: error.message || 'Unknown error',
        details: error.toString()
      },
      { status: 500 }
    )
  }
}
