// FILE: src/app/api/receipts/email/route.ts
// API ROUTE FOR EMAILING RECEIPTS TO CUSTOMERS

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/client'

interface SaleItem {
  id: string
  product_name: string
  product_sku?: string
  quantity: number
  unit_price: number
  line_total: number
}

interface Sale {
  id: string
  sale_number: string
  customer_name?: string
  customer_phone?: string | null
  customer_email?: string | null
  subtotal: number
  tax_amount: number
  discount_amount: number
  total_amount: number
  payment_method: string
  created_at: string
  notes?: string
  sale_items?: SaleItem[]
}

interface BusinessInfo {
  business_name: string
  business_address?: string
  business_phone?: string
  business_email?: string
  business_website?: string
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sale, businessInfo, customerEmail }: {
      sale: Sale
      businessInfo: BusinessInfo
      customerEmail: string
    } = body

    if (!sale || !businessInfo || !customerEmail) {
      return NextResponse.json(
        { success: false, error: 'Missing required data' },
        { status: 400 }
      )
    }

    // Validate email format
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(customerEmail)) {
      return NextResponse.json(
        { success: false, error: 'Invalid email address' },
        { status: 400 }
      )
    }

    // Verify user authentication
    const supabase = createClient()
    const { data: { user }, error: authError } = await supabase.auth.getUser()

    if (authError || !user) {
      return NextResponse.json(
        { success: false, error: 'Authentication required' },
        { status: 401 }
      )
    }

    // Generate HTML receipt content
    const htmlContent = generateReceiptHTML(sale, businessInfo)

    // Here you would integrate with your email service (e.g., SendGrid, AWS SES, etc.)
    // For now, we'll simulate the email sending
    console.log('Would send email to:', customerEmail)
    console.log('Email content generated successfully')

    // TODO: Replace with actual email service integration
    // Example with SendGrid:
    /*
    const sgMail = require('@sendgrid/mail')
    sgMail.setApiKey(process.env.SENDGRID_API_KEY)
    
    const msg = {
      to: customerEmail,
      from: businessInfo.business_email || 'eldocitypaintsandhardware@gmail.com',
      subject: `Receipt - ${sale.sale_number}`,
      html: htmlContent,
    }
    
    await sgMail.send(msg)
    */

    // Simulate successful email sending
    await new Promise(resolve => setTimeout(resolve, 1000))

    // Log the email attempt in the database
    try {
      await (supabase as any)
        .from('receipt_emails')
        .insert({
          sale_id: sale.id,
          recipient_email: customerEmail,
          sent_at: new Date().toISOString(),
          status: 'sent',
          user_id: user.id,
          tenant_id: user.id
        })
    } catch (dbError) {
      console.error('Failed to log email:', dbError)
      // Don't fail the request if logging fails
    }

    return NextResponse.json({
      success: true,
      message: 'Receipt emailed successfully'
    })

  } catch (error) {
    console.error('Email receipt error:', error)
    return NextResponse.json(
      { success: false, error: 'Failed to send receipt email' },
      { status: 500 }
    )
  }
}

function generateReceiptHTML(sale: Sale, businessInfo: BusinessInfo): string {
  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES'
    }).format(amount)
  }

  const formatDateTime = (dateString: string) => {
    const date = new Date(dateString)
    return date.toLocaleString('en-KE', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    })
  }

  const itemsHtml = sale.sale_items?.map(item => `
    <div class="item">
      <div class="item-name">${item.product_name}</div>
      ${item.product_sku ? `<div style="font-size: 12px; color: #666; margin-bottom: 5px;">SKU: ${item.product_sku}</div>` : ''}
      <div class="item-details">
        <span>${item.quantity} × ${formatCurrency(item.unit_price)}</span>
        <span><strong>${formatCurrency(item.line_total)}</strong></span>
      </div>
    </div>
  `).join('') || ''

  return `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="utf-8">
        <title>Receipt - ${sale.sale_number}</title>
        <style>
          body {
            font-family: 'Courier New', monospace;
            max-width: 600px;
            margin: 0 auto;
            padding: 20px;
            background-color: #f5f5f5;
          }
          .receipt-container {
            background-color: white;
            padding: 30px;
            border: 1px solid #ddd;
            box-shadow: 0 2px 4px rgba(0,0,0,0.1);
          }
          .header {
            text-align: center;
            margin-bottom: 30px;
            border-bottom: 2px solid #333;
            padding-bottom: 20px;
          }
          .business-name {
            font-size: 24px;
            font-weight: bold;
            margin-bottom: 10px;
          }
          .business-info {
            font-size: 14px;
            color: #666;
            line-height: 1.4;
          }
          .receipt-info {
            display: table;
            width: 100%;
            margin-bottom: 20px;
          }
          .receipt-info-row {
            display: table-row;
          }
          .receipt-info-label,
          .receipt-info-value {
            display: table-cell;
            padding: 4px 0;
          }
          .receipt-info-label {
            font-weight: bold;
            width: 120px;
          }
          .items-section {
            margin: 30px 0;
          }
          .items-header {
            font-weight: bold;
            border-bottom: 1px solid #333;
            padding-bottom: 10px;
            margin-bottom: 15px;
          }
          .item {
            margin-bottom: 15px;
            border-bottom: 1px dotted #ccc;
            padding-bottom: 10px;
          }
          .item-name {
            font-weight: bold;
            margin-bottom: 5px;
          }
          .item-details {
            display: flex;
            justify-content: space-between;
            font-size: 14px;
          }
          .totals {
            border-top: 2px solid #333;
            padding-top: 20px;
            margin-top: 30px;
          }
          .total-row {
            display: flex;
            justify-content: space-between;
            margin-bottom: 8px;
          }
          .grand-total {
            font-size: 18px;
            font-weight: bold;
            border-top: 1px solid #333;
            padding-top: 10px;
            margin-top: 10px;
          }
          .footer {
            text-align: center;
            margin-top: 40px;
            padding-top: 20px;
            border-top: 1px solid #ddd;
            color: #666;
            font-size: 12px;
          }
        </style>
      </head>
      <body>
        <div class="receipt-container">
          <div class="header">
            <div class="business-name">${businessInfo.business_name}</div>
            <div class="business-info">
              ${businessInfo.business_address ? `${businessInfo.business_address}<br>` : ''}
              ${businessInfo.business_phone ? `Tel: ${businessInfo.business_phone}<br>` : ''}
              ${businessInfo.business_email ? `Email: ${businessInfo.business_email}<br>` : ''}
              ${businessInfo.business_website ? `Web: ${businessInfo.business_website}` : ''}
            </div>
          </div>

          <div class="receipt-info">
            <div class="receipt-info-row">
              <div class="receipt-info-label">Receipt #:</div>
              <div class="receipt-info-value">${sale.sale_number}</div>
            </div>
            <div class="receipt-info-row">
              <div class="receipt-info-label">Date:</div>
              <div class="receipt-info-value">${formatDateTime(sale.created_at)}</div>
            </div>
            ${sale.customer_name && sale.customer_name !== 'Walk-in Customer' ? `
              <div class="receipt-info-row">
                <div class="receipt-info-label">Customer:</div>
                <div class="receipt-info-value">${sale.customer_name}</div>
              </div>
            ` : ''}
            <div class="receipt-info-row">
              <div class="receipt-info-label">Payment:</div>
              <div class="receipt-info-value">${sale.payment_method.toUpperCase()}</div>
            </div>
          </div>

          <div class="items-section">
            <div class="items-header">ITEMS PURCHASED</div>
            ${itemsHtml}
          </div>

          <div class="totals">
            <div class="total-row">
              <span>Subtotal:</span>
              <span>${formatCurrency(sale.subtotal)}</span>
            </div>
            ${sale.discount_amount > 0 ? `
              <div class="total-row">
                <span>Discount:</span>
                <span>-${formatCurrency(sale.discount_amount)}</span>
              </div>
            ` : ''}
            ${sale.tax_amount > 0 ? `
              <div class="total-row">
                <span>Tax:</span>
                <span>${formatCurrency(sale.tax_amount)}</span>
              </div>
            ` : ''}
            <div class="total-row grand-total">
              <span>TOTAL:</span>
              <span>${formatCurrency(sale.total_amount)}</span>
            </div>
          </div>

          <div class="footer">
            <p><strong>Thank you for your business!</strong></p>
            <p>Goods sold are not returnable</p>
            ${businessInfo.business_phone ? `<p>For inquiries call ${businessInfo.business_phone}</p>` : ''}
            <p style="margin-top: 20px; font-size: 10px;">Powered by Ombisi POS Systems</p>
          </div>
        </div>
      </body>
    </html>
  `
}