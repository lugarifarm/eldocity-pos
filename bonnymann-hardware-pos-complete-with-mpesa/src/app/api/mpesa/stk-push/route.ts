// FILE: src/app/api/mpesa/stk-push/route.ts
// Complete M-Pesa STK Push API Route - Fixed for 400 errors

import { NextRequest, NextResponse } from 'next/server'

interface STKPushRequest {
  amount: number
  phoneNumber: string
  accountReference: string
  transactionDescription: string
  customerName: string
}

// Helper function to generate timestamp in required format: YYYYMMDDHHMMSS
function generateTimestamp(): string {
  const date = new Date()
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  
  return `${year}${month}${day}${hours}${minutes}${seconds}`
}

// Helper function to generate password
function generatePassword(businessShortCode: string, passkey: string, timestamp: string): string {
  const dataToEncode = businessShortCode + passkey + timestamp
  return Buffer.from(dataToEncode).toString('base64')
}

// Helper function to format phone number - critical for avoiding 400 errors
function formatPhoneNumber(phoneNumber: string): string {
  // Remove any whitespace
  let formatted = phoneNumber.replace(/\s/g, '')
  
  // Remove + if present
  if (formatted.startsWith('+')) {
    formatted = formatted.slice(1)
  }
  
  // Handle Kenyan numbers starting with 0
  if (formatted.startsWith('0')) {
    formatted = '254' + formatted.slice(1)
  }
  
  // Ensure it starts with 254
  if (!formatted.startsWith('254')) {
    formatted = '254' + formatted
  }
  
  // Validate format: should be 254XXXXXXXXX (12 digits total)
  if (!/^254[0-9]{9}$/.test(formatted)) {
    throw new Error(`Invalid phone number format: ${formatted}. Must be in format 254XXXXXXXXX`)
  }
  
  return formatted
}

// Function to get access token
async function getAccessToken(): Promise<string> {
  const consumerKey = process.env.MPESA_CONSUMER_KEY
  const consumerSecret = process.env.MPESA_CONSUMER_SECRET
  
  if (!consumerKey || !consumerSecret) {
    throw new Error('M-Pesa consumer key and secret are required')
  }
  
  // Create basic auth token
  const auth = Buffer.from(`${consumerKey}:${consumerSecret}`).toString('base64')
  
  // Determine API URL based on environment
  const baseUrl = process.env.MPESA_ENVIRONMENT === 'production' 
    ? 'https://api.safaricom.co.ke' 
    : 'https://sandbox.safaricom.co.ke'
  
  console.log('🔐 Getting M-Pesa access token from:', `${baseUrl}/oauth/v1/generate`)
  
  try {
    const response = await fetch(`${baseUrl}/oauth/v1/generate?grant_type=client_credentials`, {
      method: 'GET',
      headers: {
        'Authorization': `Basic ${auth}`,
        'Content-Type': 'application/json'
      }
    })
    
    if (!response.ok) {
      const errorText = await response.text()
      console.error('❌ Access token error:', response.status, errorText)
      throw new Error(`Failed to get access token: ${response.status} ${errorText}`)
    }
    
    const data = await response.json()
    console.log('✅ Access token obtained successfully')
    return data.access_token
    
  } catch (error: any) {
    console.error('❌ Access token request failed:', error)
    throw new Error(`Access token request failed: ${error.message}`)
  }
}

export async function POST(request: NextRequest) {
  try {
    console.log('🚀 M-Pesa STK Push API: Starting request processing...')
    
    // Parse request body
    let body: STKPushRequest
    try {
      body = await request.json()
    } catch (parseError) {
      console.error('❌ Invalid JSON in request body')
      return NextResponse.json(
        { error: 'Invalid request format' },
        { status: 400 }
      )
    }
    
    console.log('📋 STK Push request data:', {
      amount: body.amount,
      phoneNumber: body.phoneNumber,
      accountReference: body.accountReference,
      transactionDescription: body.transactionDescription
    })
    
    // Validate environment variables
    const requiredEnvVars = [
      'MPESA_CONSUMER_KEY',
      'MPESA_CONSUMER_SECRET', 
      'MPESA_BUSINESS_SHORT_CODE',
      'MPESA_PASSKEY',
      'MPESA_CALLBACK_URL'
    ]
    
    for (const envVar of requiredEnvVars) {
      if (!process.env[envVar]) {
        console.error(`❌ Missing environment variable: ${envVar}`)
        return NextResponse.json(
          { error: `Server configuration error: Missing ${envVar}` },
          { status: 500 }
        )
      }
    }
    
    // Validate request data
    if (!body.amount || body.amount <= 0) {
      console.error('❌ Invalid amount:', body.amount)
      return NextResponse.json(
        { error: 'Valid amount is required (must be greater than 0)' },
        { status: 400 }
      )
    }
    
    if (!body.phoneNumber?.trim()) {
      console.error('❌ Phone number is required')
      return NextResponse.json(
        { error: 'Phone number is required' },
        { status: 400 }
      )
    }
    
    if (!body.accountReference?.trim()) {
      console.error('❌ Account reference is required')
      return NextResponse.json(
        { error: 'Account reference is required' },
        { status: 400 }
      )
    }
    
    if (!body.transactionDescription?.trim()) {
      console.error('❌ Transaction description is required')
      return NextResponse.json(
        { error: 'Transaction description is required' },
        { status: 400 }
      )
    }
    
    // Format phone number (critical for avoiding 400 errors)
    let formattedPhoneNumber: string
    try {
      formattedPhoneNumber = formatPhoneNumber(body.phoneNumber)
      console.log('📱 Phone number formatted:', body.phoneNumber, '→', formattedPhoneNumber)
    } catch (formatError: any) {
      console.error('❌ Phone number formatting error:', formatError.message)
      return NextResponse.json(
        { error: formatError.message },
        { status: 400 }
      )
    }
    
    // Get access token
    let accessToken: string
    try {
      accessToken = await getAccessToken()
    } catch (tokenError: any) {
      console.error('❌ Failed to get access token:', tokenError.message)
      return NextResponse.json(
        { error: 'Authentication failed: ' + tokenError.message },
        { status: 500 }
      )
    }
    
    // Generate timestamp and password
    const timestamp = generateTimestamp()
    const businessShortCode = process.env.MPESA_BUSINESS_SHORT_CODE!
    const passkey = process.env.MPESA_PASSKEY!
    const password = generatePassword(businessShortCode, passkey, timestamp)
    
    console.log('🔐 Generated timestamp:', timestamp)
    console.log('🏢 Business shortcode:', businessShortCode)
    
    // Prepare STK Push request payload
    const stkPushPayload = {
      BusinessShortCode: businessShortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: 'CustomerPayBillOnline',
      Amount: Math.round(body.amount), // Ensure integer
      PartyA: formattedPhoneNumber,
      PartyB: businessShortCode,
      PhoneNumber: formattedPhoneNumber,
      CallBackURL: process.env.MPESA_CALLBACK_URL!,
      AccountReference: body.accountReference.slice(0, 50), // Limit to 50 characters
      TransactionDesc: body.transactionDescription.slice(0, 50) // Limit to 50 characters
    }
    
    console.log('📤 STK Push payload:', JSON.stringify(stkPushPayload, null, 2))
    
    // Determine API URL based on environment
    const baseUrl = process.env.MPESA_ENVIRONMENT === 'production' 
      ? 'https://api.safaricom.co.ke' 
      : 'https://sandbox.safaricom.co.ke'
    
    const stkPushUrl = `${baseUrl}/mpesa/stkpush/v1/processrequest`
    console.log('🌐 STK Push URL:', stkPushUrl)
    
    // Make STK Push request
    try {
      const stkResponse = await fetch(stkPushUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${accessToken}`,
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(stkPushPayload)
      })
      
      const responseText = await stkResponse.text()
      console.log('📥 STK Push raw response:', responseText)
      
      let responseData
      try {
        responseData = JSON.parse(responseText)
      } catch (jsonError) {
        console.error('❌ Failed to parse STK Push response as JSON:', responseText)
        return NextResponse.json(
          { error: 'Invalid response from M-Pesa API' },
          { status: 500 }
        )
      }
      
      if (!stkResponse.ok) {
        console.error('❌ STK Push request failed:', stkResponse.status, responseData)
        
        // Handle specific M-Pesa error codes
        let errorMessage = 'STK Push request failed'
        if (responseData.errorMessage) {
          errorMessage = responseData.errorMessage
        } else if (responseData.ResultDesc) {
          errorMessage = responseData.ResultDesc
        }
        
        return NextResponse.json(
          { 
            error: errorMessage,
            details: responseData
          },
          { status: stkResponse.status }
        )
      }
      
      console.log('✅ STK Push successful:', responseData)
      
      // Return success response
      return NextResponse.json({
        success: true,
        message: 'STK Push initiated successfully',
        data: {
          MerchantRequestID: responseData.MerchantRequestID,
          CheckoutRequestID: responseData.CheckoutRequestID,
          ResponseCode: responseData.ResponseCode,
          ResponseDescription: responseData.ResponseDescription,
          CustomerMessage: responseData.CustomerMessage
        }
      })
      
    } catch (networkError: any) {
      console.error('❌ Network error during STK Push:', networkError)
      return NextResponse.json(
        { error: 'Network error: ' + networkError.message },
        { status: 500 }
      )
    }
    
  } catch (error: any) {
    console.error('💥 Unexpected error in STK Push API:', error)
    return NextResponse.json(
      { error: 'Internal server error: ' + error.message },
      { status: 500 }
    )
  }
}

// Handle other HTTP methods
export async function GET() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to initiate STK Push.' },
    { status: 405 }
  )
}

export async function PUT() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to initiate STK Push.' },
    { status: 405 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to initiate STK Push.' },
    { status: 405 }
  )
}