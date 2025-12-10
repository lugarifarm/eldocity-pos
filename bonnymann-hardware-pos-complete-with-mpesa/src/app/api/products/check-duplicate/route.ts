// FILE: src/app/api/products/check-duplicate/route.ts
// FIXED API ROUTE WITH PROPER SUPABASE IMPORT

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const sku = searchParams.get('sku')
    const barcode = searchParams.get('barcode')
    const excludeId = searchParams.get('excludeId')

    if (!sku && !barcode) {
      return NextResponse.json(
        { error: 'SKU or barcode is required' },
        { status: 400 }
      )
    }

    const supabase = await createServerSupabaseClient()

    let query = supabase
      .from('products')
      .select('id, name, sku, barcode')
      .eq('is_active', true)

    // Add tenant filtering
    const tenantId = process.env.NEXT_PUBLIC_TENANT_ID
    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    if (sku) {
      query = query.eq('sku', sku)
    }

    if (barcode) {
      query = query.eq('barcode', barcode)
    }

    if (excludeId) {
      query = query.neq('id', excludeId)
    }

    const { data, error } = await query.limit(1)

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json(
        { error: 'Database query failed' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      exists: data && data.length > 0,
      product: data && data.length > 0 ? data[0] : null
    })

  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { sku, barcode, excludeId } = body

    if (!sku && !barcode) {
      return NextResponse.json(
        { error: 'SKU or barcode is required' },
        { status: 400 }
      )
    }

    const supabase = await createServerSupabaseClient()

    let query = supabase
      .from('products')
      .select('id, name, sku, barcode')
      .eq('is_active', true)

    // Add tenant filtering
    const tenantId = process.env.NEXT_PUBLIC_TENANT_ID
    if (tenantId) {
      query = query.eq('tenant_id', tenantId)
    }

    if (sku) {
      query = query.eq('sku', sku)
    }

    if (barcode) {
      query = query.eq('barcode', barcode)
    }

    if (excludeId) {
      query = query.neq('id', excludeId)
    }

    const { data, error } = await query.limit(1)

    if (error) {
      console.error('Database error:', error)
      return NextResponse.json(
        { error: 'Database query failed' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      exists: data && data.length > 0,
      product: data && data.length > 0 ? data[0] : null
    })

  } catch (error) {
    console.error('API error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}