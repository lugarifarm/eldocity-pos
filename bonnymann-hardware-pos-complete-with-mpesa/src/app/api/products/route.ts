// FILE: src/app/api/products/route.ts
// Complete Products API Route - WITH TENANT ISOLATION

import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@supabase/supabase-js'
import { getServerUserTenantId } from '@/lib/utils/tenant-server'

export async function GET(request: NextRequest) {
  try {
    console.log('🔍 Products API: Starting to fetch products...')

    // Get tenant_id for tenant isolation
    const tenantId = await getServerUserTenantId()
    if (!tenantId) {
      console.error('❌ Products API: Unable to determine tenant')
      return NextResponse.json(
        { error: 'Unauthorized - unable to determine tenant' },
        { status: 401 }
      )
    }

    console.log('✅ Products API: Tenant ID:', tenantId)

    // Validate environment variables
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) {
      console.error('❌ Missing NEXT_PUBLIC_SUPABASE_URL')
      return NextResponse.json(
        { error: 'Server configuration error: Missing Supabase URL' },
        { status: 500 }
      )
    }

    if (!process.env.SUPABASE_SERVICE_ROLE_KEY) {
      console.error('❌ Missing SUPABASE_SERVICE_ROLE_KEY')
      return NextResponse.json(
        { error: 'Server configuration error: Missing service role key' },
        { status: 500 }
      )
    }

    // Use service role to bypass RLS (but we filter by tenant_id for security)
    const supabase = createClient(
      process.env.NEXT_PUBLIC_SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY
    )

    console.log('📡 Products API: Querying products with service role...')

    // Query products with stock > 0 AND filter by tenant_id for tenant isolation
    const { data, error } = await supabase
      .from('products')
      .select('id, name, sku, selling_price, current_stock')
      .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
      .gt('current_stock', 0)
      .order('name')

    if (error) {
      console.error('❌ Products API: Supabase query error:', error)
      return NextResponse.json(
        { error: 'Database query failed: ' + error.message },
        { status: 500 }
      )
    }

    if (!data || data.length === 0) {
      console.log('⚠️ Products API: No products found with stock > 0')
      return NextResponse.json(
        { error: 'No products available in inventory' },
        { status: 404 }
      )
    }

    // Process and validate products data
    const products = data.map(product => {
      // Validate required fields
      if (!product.id || !product.name) {
        console.warn('⚠️ Products API: Invalid product data:', product)
        return null
      }

      return {
        id: product.id,
        name: product.name || 'Unknown Product',
        sku: product.sku || '',
        selling_price: parseFloat(product.selling_price) || 0,
        current_stock: parseInt(product.current_stock) || 0
      }
    }).filter(product => product !== null) // Remove invalid products

    console.log('✅ Products API: Successfully processed', products.length, 'products')
    console.log('📦 Products API: Sample product:', products[0])

    // Return success response
    return NextResponse.json({ 
      products,
      count: products.length,
      timestamp: new Date().toISOString()
    })

  } catch (error: any) {
    console.error('💥 Products API: Unexpected error:', error)
    return NextResponse.json(
      { error: 'Internal server error: ' + error.message },
      { status: 500 }
    )
  }
}

// Handle other HTTP methods
export async function POST() {
  return NextResponse.json(
    { error: 'Method not allowed. Use GET to fetch products.' },
    { status: 405 }
  )
}

export async function PUT() {
  return NextResponse.json(
    { error: 'Method not allowed. Use GET to fetch products.' },
    { status: 405 }
  )
}

export async function DELETE() {
  return NextResponse.json(
    { error: 'Method not allowed. Use GET to fetch products.' },
    { status: 405 }
  )
}