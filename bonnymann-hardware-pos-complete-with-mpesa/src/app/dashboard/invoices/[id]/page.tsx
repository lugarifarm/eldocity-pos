// FILE: src/app/dashboard/invoices/[id]/page.tsx
// FIXED FOR NEXT.JS 15 ASYNC PARAMS + ELDOCITY BRANDING + CLIENT ACTIONS

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { notFound } from 'next/navigation'
import { InvoiceWithRelations, BusinessSettings } from '@/types'
import { InvoiceClientWrapper } from './invoice-client-wrapper'

// Next.js 15 requires async params
interface PageProps {
  params: Promise<{ id: string }>
}

async function getInvoiceData(invoiceId: string): Promise<{
  invoice: InvoiceWithRelations
  businessSettings: BusinessSettings
}> {
  const supabase = await createServerSupabaseClient()

  try {
    // Get invoice with customer and items
    const { data: invoice, error: invoiceError } = await supabase
      .from('invoices')
      .select(`
        *,
        customer:customers(*),
        invoice_items(
          *,
          product:products(*)
        )
      `)
      .eq('id', invoiceId)
      .single()

    if (invoiceError || !invoice) throw (invoiceError || new Error('Invoice not found'))

    // Get business settings with fallback
    const { data: businessSettings, error: settingsError } = await (supabase as any)
      .from('business_settings')
      .select('*')
      .limit(1)
      .single()

    // Use defaults if no settings found
    const defaultBusinessSettings: BusinessSettings = {
      id: 'default',
      business_name: 'Eldocity Paints & Hardware',
      business_address: 'P.O Box 7973-30100 Eldoret',
      business_phone: '0769890350',
      business_email: 'eldocitypaintsandhardware@gmail.com',
      business_website: 'www.eldocity.shop',
      logo_url: null,
      primary_color: '#059669',
      secondary_color: '#047857',
      invoice_prefix: 'ELD',
      invoice_terms: 'Payment is due within 30 days of invoice date.\nLate payments may incur additional charges.\nThank you for choosing Eldocity Paints & Hardware.',
      tax_rate: 16,
      default_due_days: 30,
      currency: 'KES',
      date_format: 'DD/MM/YYYY',
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    }

    const finalSettings = (businessSettings || defaultBusinessSettings) as BusinessSettings

    return {
      invoice: invoice as unknown as InvoiceWithRelations,
      businessSettings: finalSettings
    }
  } catch (error) {
    console.error('Error fetching invoice data:', error)
    throw error
  }
}

export default async function InvoiceDetailPage({ params }: PageProps) {
  // Await the params object in Next.js 15
  const resolvedParams = await params
  const invoiceId = resolvedParams.id

  try {
    const { invoice, businessSettings } = await getInvoiceData(invoiceId)

    if (!invoice) {
      notFound()
    }

    return (
      <div className="container mx-auto py-8 px-4">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Invoice Details</h1>
          <p className="text-gray-600 mt-2">
            Invoice #{invoice.invoice_number}
          </p>
        </div>

        {/* Invoice Client Wrapper - Handles PDF and print */}
        <InvoiceClientWrapper
          invoice={invoice}
          businessSettings={businessSettings}
        />
      </div>
    )
  } catch (error) {
    console.error('Error loading invoice:', error)
    notFound()
  }
}
