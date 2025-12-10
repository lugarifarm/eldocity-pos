import { NextResponse } from 'next/server'

export async function GET() {
  try {
    const env = process.env.AFRICASTALKING_ENV || 'sandbox'
    const username = process.env.AFRICASTALKING_USERNAME || 'sandbox'
    // In production, the app name is typically the username
    const appName = env === 'sandbox' ? 'sandbox' : username
    const topUpUrl = `https://account.africastalking.com/apps/${encodeURIComponent(appName)}/sms/credit`

    return NextResponse.json({ url: topUpUrl })
  } catch (error: any) {
    console.error('❌ Top-up URL error:', error)
    return NextResponse.json(
      { error: 'Failed to build top-up URL' },
      { status: 500 }
    )
  }
}

