'use client'

import { useRef } from 'react'
import { InvoiceTemplate } from '@/components/invoices/invoice-template'
import { InvoiceActions } from '@/components/invoices/invoice-actions'
import { InvoiceWithRelations, BusinessSettings } from '@/types'

interface InvoiceClientWrapperProps {
  invoice: InvoiceWithRelations
  businessSettings: BusinessSettings
}

export function InvoiceClientWrapper({ invoice, businessSettings }: InvoiceClientWrapperProps) {
  const invoiceRef = useRef<HTMLDivElement>(null)

  return (
    <>
      {/* Invoice Template - Wrapped for PDF generation */}
      <div ref={invoiceRef} data-invoice-content className="bg-white">
        <InvoiceTemplate
          invoice={invoice}
          businessSettings={businessSettings}
        />
      </div>

      {/* Invoice Actions - Client Component */}
      <div className="mt-6 no-print">
        <InvoiceActions 
          invoice={invoice}
          invoiceElementRef={invoiceRef}
        />
      </div>
    </>
  )
}

