#!/bin/bash
# FINAL FIX: One command to fix everything

set -e

echo "🎯 Final Build Fix - One Command Solution"
echo "=========================================="
echo ""

# Check if we're in the right directory
if [ ! -f "package.json" ]; then
  echo "❌ Error: package.json not found"
  echo "   Please run this script from your project root"
  exit 1
fi

echo "Step 1: Backing up current SMS route..."
if [ -f "src/app/api/sms/send/route.ts" ]; then
  cp src/app/api/sms/send/route.ts src/app/api/sms/send/route.ts.backup
  echo "✅ Backup created: route.ts.backup"
fi
echo ""

echo "Step 2: Fixing SMS route TypeScript error..."
cat > src/app/api/sms/send/route.ts << 'EOF'
// FILE: src/app/api/sms/send/route.ts
// FIXED SMS API ROUTE WITH PROPER TYPE CASTING

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { 
      recipients, 
      message, 
      campaignId, 
      testMode = false 
    } = body

    // Validate input
    if (!recipients || !Array.isArray(recipients) || recipients.length === 0) {
      return NextResponse.json(
        { error: 'Recipients array is required' },
        { status: 400 }
      )
    }

    if (!message || message.trim().length === 0) {
      return NextResponse.json(
        { error: 'Message is required' },
        { status: 400 }
      )
    }

    console.log('📤 SMS Send Request:', {
      recipientCount: recipients.length,
      messageLength: message.length,
      campaignId: campaignId || 'none',
      testMode
    })

    // Check authentication
    const supabase = await createServerSupabaseClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Unauthorized' },
        { status: 401 }
      )
    }

    // Send SMS using Africa's Talking
    let result
    if (testMode) {
      // Test mode - simulate sending
      console.log('🧪 Test mode - simulating SMS send')
      result = {
        success: true,
        sentCount: recipients.length,
        errorCount: 0,
        results: recipients.map((phone: string, index: number) => ({
          phone,
          status: 'success',
          messageId: `TEST_${Date.now()}_${index}`,
          cost: '1.50'
        })),
        testMode: true,
        message: 'Test mode - SMS not actually sent'
      }
    } else {
      // Production mode - actually send SMS
      try {
        const { sendBulkSMS } = await import('@/lib/africastalking/sms')
        
        console.log('📱 Sending SMS via Africa\'s Talking...')
        const smsResult = await sendBulkSMS(
          message.trim(),
          recipients,
          {}
        )

        console.log('📨 SMS sent:', smsResult)

        // Parse SMS results
        const successCount = smsResult.data?.SMSMessageData?.Recipients?.filter(
          (r: any) => r.statusCode === 101 || r.statusCode === 102
        ).length || 0

        const failCount = smsResult.data?.SMSMessageData?.Recipients?.filter(
          (r: any) => r.statusCode !== 101 && r.statusCode !== 102
        ).length || 0

        result = {
          success: smsResult.success,
          sentCount: successCount,
          errorCount: failCount,
          results: smsResult.data?.SMSMessageData?.Recipients?.map((r: any) => ({
            phone: r.number,
            status: r.statusCode === 101 || r.statusCode === 102 ? 'success' : 'failed',
            messageId: r.messageId,
            cost: r.cost,
            error: r.statusCode !== 101 && r.statusCode !== 102 ? r.status : undefined
          })) || [],
          testMode: false,
          message: smsResult.message
        }

      } catch (smsError) {
        console.error('❌ SMS sending error:', smsError)
        result = {
          success: false,
          sentCount: 0,
          errorCount: recipients.length,
          results: recipients.map((phone: string) => ({
            phone,
            status: 'failed',
            error: smsError instanceof Error ? smsError.message : 'Unknown error'
          })),
          testMode: false,
          message: `SMS sending failed: ${smsError instanceof Error ? smsError.message : 'Unknown error'}`
        }
      }
    }

    console.log('📊 SMS Result:', { 
      success: result.success, 
      sentCount: result.sentCount,
      errorCount: result.errorCount,
      testMode 
    })

    // Update campaign if provided - WITH TYPE ASSERTION
    if (campaignId && !testMode && result.success) {
      try {
        const supabase = await createServerSupabaseClient()
        
        const { error: updateError } = await supabase
          .from('sms_campaigns')
          .update({
            sent_count: result.sentCount,
            status: result.sentCount > 0 ? 'completed' : 'failed',
            updated_at: new Date().toISOString()
          } as any)
          .eq('id', campaignId)

        if (updateError) {
          console.error('❌ Campaign update error:', updateError)
        } else {
          console.log('✅ Campaign updated:', campaignId)
        }
      } catch (campaignError) {
        console.error('❌ Campaign update error:', campaignError)
      }
    }

    // Log individual SMS results to database
    if (campaignId && !testMode) {
      try {
        const supabase = await createServerSupabaseClient()
        
        const logEntries = result.results.map((smsResult: any) => ({
          campaign_id: campaignId,
          phone: smsResult.phone,
          message: message,
          status: smsResult.status,
          response_data: {
            messageId: smsResult.messageId,
            cost: smsResult.cost,
            error: smsResult.error
          }
        }))

        const { error: logError } = await supabase
          .from('sms_logs')
          .insert(logEntries as any)

        if (logError) {
          console.error('❌ SMS logging error:', logError)
        } else {
          console.log('📋 SMS logs created:', logEntries.length)
        }
      } catch (logError) {
        console.error('❌ SMS logging error:', logError)
      }
    }

    return NextResponse.json(result)

  } catch (error) {
    console.error('❌ SMS API Error:', error)
    
    return NextResponse.json(
      { 
        error: 'SMS sending failed',
        message: error instanceof Error ? error.message : 'Unknown error',
        success: false,
        sentCount: 0,
        errorCount: 0,
        results: []
      },
      { status: 500 }
    )
  }
}
EOF
echo "✅ SMS route fixed with type assertion"
echo ""

echo "Step 3: Clearing build cache..."
if [ -d ".next" ]; then
  rm -rf .next
  echo "✅ Cache cleared"
fi
echo ""

echo "Step 4: Building project..."
echo "----------------------------"
npm run build

BUILD_STATUS=$?

echo ""
echo "=========================================="
if [ $BUILD_STATUS -eq 0 ]; then
  echo "✅ BUILD SUCCESSFUL!"
  echo ""
  echo "Your application is ready to deploy."
  echo ""
  echo "Next steps:"
  echo "  npm start              # Start production server"
  echo "  vercel --prod         # Deploy to Vercel"
else
  echo "❌ Build failed. Check the errors above."
  echo ""
  echo "Your backup is at: src/app/api/sms/send/route.ts.backup"
fi
echo "=========================================="

exit $BUILD_STATUS
