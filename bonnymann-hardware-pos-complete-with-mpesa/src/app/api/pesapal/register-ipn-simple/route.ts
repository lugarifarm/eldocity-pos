// FILE: src/app/api/pesapal/register-ipn-simple/route.ts
// SIMPLE IPN REGISTRATION API

import { NextRequest, NextResponse } from 'next/server'

export async function POST(request: NextRequest) {
  try {
    // Get Pesapal credentials from environment
    const consumerKey = process.env.PESAPAL_CONSUMER_KEY
    const consumerSecret = process.env.PESAPAL_CONSUMER_SECRET
    const environment = process.env.PESAPAL_ENVIRONMENT || 'sandbox'
    const baseUrl = environment === 'production' 
      ? 'https://pay.pesapal.com/v3' 
      : 'https://cybqa.pesapal.com/pesapalv3'

    if (!consumerKey || !consumerSecret) {
      return NextResponse.json({ 
        success: false, 
        error: 'Pesapal credentials not configured' 
      }, { status: 500 })
    }

    // Step 1: Get access token
    console.log('Getting access token for IPN registration...')
    const authResponse = await fetch(`${baseUrl}/api/Auth/RequestToken`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Accept': 'application/json'
      },
      body: JSON.stringify({
        consumer_key: consumerKey,
        consumer_secret: consumerSecret
      })
    })

    if (!authResponse.ok) {
      throw new Error(`Auth failed: ${authResponse.status}`)
    }

    const authData = await authResponse.json()
    if (!authData.token) {
      throw new Error('No access token received')
    }

    // Step 2: Register IPN URL
    const ipnUrl = 'https://bonnymann.shop/api/pesapal/ipn'
    const ipnPayload = {
      url: ipnUrl,
      ipn_notification_type: 'GET'
    }

    console.log('Registering IPN URL:', ipnPayload)

    const ipnResponse = await fetch(`${baseUrl}/api/URLSetup/RegisterIPN`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${authData.token}`,
        'Accept': 'application/json'
      },
      body: JSON.stringify(ipnPayload)
    })

    if (!ipnResponse.ok) {
      const ipnError = await ipnResponse.text()
      throw new Error(`IPN registration failed: ${ipnResponse.status} ${ipnError}`)
    }

    const ipnData = await ipnResponse.json()
    console.log('IPN registration response:', ipnData)

    return NextResponse.json({
      success: true,
      notification_id: ipnData.ipn_id,
      ipn_url: ipnUrl,
      response: ipnData
    })

  } catch (error) {
    console.error('IPN registration error:', error)
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error',
      details: error
    }, { status: 500 })
  }
}