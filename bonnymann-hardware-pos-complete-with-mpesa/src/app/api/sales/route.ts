// FILE: src/app/api/sales/route.ts
// COMPLETE SALES API WITH TENANT SUPPORT - FIXED

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getServerUserTenantId } from '@/lib/utils/tenant-server'

export async function POST(request: NextRequest) {
  try {
    console.log('🛒 Sales API: POST request received')

    const body = await request.json()
    console.log('📦 Sales API: Request body:', JSON.stringify(body, null, 2))

    // Validate required fields
    if (!body.customerName || !body.paymentMethod || !body.cart || body.cart.length === 0) {
      console.error('❌ Sales API: Missing required fields')
      return NextResponse.json(
        { error: 'Missing required fields: customerName, paymentMethod, and cart are required' },
        { status: 400 }
      )
    }

    // Validate payment method
    if (!['cash', 'card', 'mpesa', 'm-pesa'].includes(body.paymentMethod)) {
      console.error('❌ Sales API: Invalid payment method:', body.paymentMethod)
      return NextResponse.json(
        { error: 'Invalid payment method' },
        { status: 400 }
      )
    }

    // Validate cart items
    for (const item of body.cart) {
      if (!item.id || !item.name || item.quantity <= 0 || item.selling_price <= 0) {
        console.error('❌ Sales API: Invalid cart item:', item)
        return NextResponse.json(
          { error: 'Invalid cart item data' },
          { status: 400 }
        )
      }
    }

    // Get tenant_id
    const tenantId = await getServerUserTenantId()
    if (!tenantId) {
      console.error('❌ Sales API: Unable to determine tenant')
      return NextResponse.json(
        { error: 'Unauthorized - unable to determine tenant' },
        { status: 401 }
      )
    }

    console.log('✅ Sales API: Tenant ID:', tenantId)

    // Use service role to bypass RLS
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL!,
      process.env.SUPABASE_SERVICE_ROLE_KEY!
    )

    // Generate sale number (REQUIRED - NOT NULL in database)
    const saleNumber = `SALE-${Date.now()}-${Math.floor(Math.random() * 1000)}`

    // Find or create customer
    let customerId: string | null = null
    if (body.customerName && body.customerName.trim() !== 'Walk-in Customer') {
      // Try to find existing customer by phone or name
      if (body.customerPhone) {
        const { data: existingCustomer } = await (supabase as any)
          .from('customers')
          .select('id')
          .eq('phone', body.customerPhone.trim())
          .eq('tenant_id', tenantId)
          .single()
        
        if (existingCustomer) {
          customerId = existingCustomer.id
        }
      }

      // If not found, create new customer
      if (!customerId) {
        const { data: newCustomer, error: customerError } = await (supabase as any)
          .from('customers')
          .insert([{
            name: body.customerName.trim(),
            phone: body.customerPhone?.trim() || null,
            tenant_id: tenantId
          }])
          .select('id')
          .single()

        if (!customerError && newCustomer) {
          customerId = newCustomer.id
        }
      }
    }

    // Start transaction by creating sale record
    // Matched to actual database schema from Supabase
    // Cash sales are immediately completed, other payment methods start as pending
    const saleStatus = body.paymentMethod === 'cash' ? 'completed' : 'pending'
    
    const saleData: any = {
      sale_number: saleNumber, // REQUIRED - NOT NULL
      customer_id: customerId, // nullable
      payment_method: body.paymentMethod,
      subtotal: Number(body.subtotal.toFixed(2)),
      tax_amount: Number(body.taxAmount.toFixed(2)),
      discount_amount: Number((body.discountAmount || 0).toFixed(2)),
      total_amount: Number(body.totalAmount.toFixed(2)),
      status: saleStatus, // Cash sales are 'completed', others are 'pending'
      tenant_id: tenantId // REQUIRED - NOT NULL
      // created_at and updated_at are auto-set by database
      // Other fields like cashier_id, notes, payment_reference, pesapal_* are optional
    }

    console.log('💾 Sales API: Creating sale record:', saleData)

    const { data: sale, error: saleError } = await (supabase as any)
      .from('sales')
      .insert([saleData])
      .select()
      .single()

    if (saleError) {
      console.error('❌ Sales API: Sale creation error:', saleError)
      return NextResponse.json(
        { error: 'Failed to create sale: ' + saleError.message },
        { status: 500 }
      )
    }

    console.log('✅ Sales API: Sale created with ID:', sale.id)

    // Create sale items
    // Database uses 'line_total' (not 'total_price')
    const saleItems = body.cart.map((item: any) => ({
      sale_id: sale.id,
      product_id: item.id,
      quantity: item.quantity,
      unit_price: Number(item.selling_price.toFixed(2)),
      line_total: Number((item.selling_price * item.quantity).toFixed(2)),
      tenant_id: tenantId
    }))

    console.log('📦 Sales API: Creating', saleItems.length, 'sale items...')

    const { error: itemsError } = await (supabase as any)
      .from('sale_items')
      .insert(saleItems)

    if (itemsError) {
      console.error('❌ Sales API: Sale items creation error:', itemsError)
      
      // Rollback: Delete the sale record
      await (supabase as any).from('sales').delete().eq('id', sale.id)
      
      return NextResponse.json(
        { error: 'Failed to create sale items: ' + itemsError.message },
        { status: 500 }
      )
    }

    console.log('✅ Sales API: Sale items created successfully')

    // Update stock levels
    console.log('📊 Sales API: Updating stock levels...')
    
    const stockUpdatePromises = body.cart.map(async (item: any) => {
      const newStock = item.current_stock - item.quantity
      
      console.log(`📦 Sales API: Updating ${item.name}: ${item.current_stock} → ${newStock}`)
      
      const { error: stockError } = await (supabase as any)
        .from('products')
        .update({ current_stock: newStock })
        .eq('id', item.id)

      if (stockError) {
        console.error('❌ Sales API: Stock update error for', item.name, ':', stockError)
        throw new Error(`Failed to update stock for ${item.name}: ${stockError.message}`)
      }

      return { productId: item.id, newStock, productName: item.name }
    })

    try {
      const stockUpdates = await Promise.all(stockUpdatePromises)
      console.log('✅ Sales API: All stock levels updated:', stockUpdates)
    } catch (stockError: any) {
      console.error('❌ Sales API: Stock update failed:', stockError)
      
      // Rollback: Delete sale and sale items
      await (supabase as any).from('sale_items').delete().eq('sale_id', sale.id)
      await (supabase as any).from('sales').delete().eq('id', sale.id)
      
      return NextResponse.json(
        { error: 'Failed to update inventory: ' + stockError.message },
        { status: 500 }
      )
    }

    // Success response
    const response = {
      success: true,
      saleId: sale.id,
      message: 'Sale processed successfully',
      details: {
        customerName: body.customerName,
        paymentMethod: body.paymentMethod,
        totalAmount: body.totalAmount,
        itemCount: body.cart.length,
        saleDate: sale.sale_date
      }
    }

    console.log('🎉 Sales API: Sale completed successfully:', response)

    return NextResponse.json(response, { status: 201 })

  } catch (error: any) {
    console.error('💥 Sales API: Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error: ' + error.message },
      { status: 500 }
    )
  }
}

// Handle GET requests (optional - for retrieving sales)
export async function GET(request: NextRequest) {
  try {
    console.log('📋 Sales API: GET request received')
    
    // Optional: Implement sales retrieval logic here
    return NextResponse.json(
      { message: 'Sales retrieval not implemented yet' },
      { status: 501 }
    )
  } catch (error: any) {
    return NextResponse.json(
      { error: 'Internal server error: ' + error.message },
      { status: 500 }
    )
  }
}

// Handle other HTTP methods
export async function PUT() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to create sales.' },
    { status: 405 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Method not allowed. Use POST to create sales.' },
    { status: 405 }
  )
}
