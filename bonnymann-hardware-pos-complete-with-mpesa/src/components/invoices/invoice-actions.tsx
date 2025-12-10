// FILE: src/components/invoices/invoice-actions.tsx
// CLIENT COMPONENT FOR INVOICE ACTIONS WITH PDF DOWNLOAD

'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Send, Printer, Edit, Download, Loader2 } from 'lucide-react'
import { toast } from 'react-hot-toast'
import { InvoiceWithRelations } from '@/types'
import { generatePDFFromElement } from '@/lib/utils/pdf-generator'

interface InvoiceActionsProps {
  invoice: InvoiceWithRelations
  invoiceElementRef?: React.RefObject<HTMLDivElement | null>
}

export function InvoiceActions({ invoice, invoiceElementRef }: InvoiceActionsProps) {
  const router = useRouter()
  const [downloadingPDF, setDownloadingPDF] = useState(false)
  const [printing, setPrinting] = useState(false)

  const handlePrint = () => {
    setPrinting(true)
    try {
      // Use the invoice element if provided, otherwise find it
      const invoiceElement = invoiceElementRef?.current || 
        document.querySelector('[data-invoice-content]') as HTMLElement ||
        document.querySelector('.invoice-container') as HTMLElement

      if (!invoiceElement) {
        // Fallback to window print
        window.print()
        return
      }

      // Create a new window for printing
      const printWindow = window.open('', '_blank')
      if (!printWindow) {
        window.print()
        return
      }

      // Clone the invoice element
      const clonedElement = invoiceElement.cloneNode(true) as HTMLElement
      
      // Remove any no-print elements
      const noPrintElements = clonedElement.querySelectorAll('.no-print')
      noPrintElements.forEach(el => el.remove())

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Invoice ${invoice.invoice_number}</title>
            <style>
              * {
                margin: 0;
                padding: 0;
                box-sizing: border-box;
              }
              body {
                font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif;
                padding: 20px;
                color: #333;
                background: white;
              }
              @media print {
                body { padding: 0; }
                @page { margin: 0; }
              }
            </style>
          </head>
          <body>
            ${clonedElement.outerHTML}
          </body>
        </html>
      `)
      
      printWindow.document.close()
      
      // Wait for content to load, then print
      printWindow.onload = () => {
        setTimeout(() => {
          printWindow.print()
          printWindow.close()
        }, 250)
      }
    } catch (error) {
      console.error('Error printing invoice:', error)
      toast.error('Failed to print invoice')
      // Fallback to window print
      window.print()
    } finally {
      setPrinting(false)
    }
  }

  const handleDownloadPDF = async () => {
    setDownloadingPDF(true)
    try {
      // Find the invoice element
      const invoiceElement = invoiceElementRef?.current || 
        document.querySelector('[data-invoice-content]') as HTMLElement ||
        document.querySelector('.invoice-container') as HTMLElement

      if (!invoiceElement) {
        toast.error('Invoice content not found')
        return
      }

      // Generate PDF filename
      const filename = `Invoice-${invoice.invoice_number}-${new Date().toISOString().split('T')[0]}.pdf`

      // Generate and download PDF
      await generatePDFFromElement(invoiceElement, filename, {
        format: 'a4',
        orientation: 'portrait',
        margin: 10,
        quality: 2
      })

      toast.success('PDF downloaded successfully!')
    } catch (error) {
      console.error('Error downloading PDF:', error)
      toast.error('Failed to download PDF. Please try printing instead.')
    } finally {
      setDownloadingPDF(false)
    }
  }

  const handleSendEmail = () => {
    if (invoice.customer?.email) {
      // TODO: Implement email sending
      toast.success('Email sending feature coming soon!')
    } else {
      toast.error('Customer email not available')
    }
  }

  const handleEdit = () => {
    // For now, redirect to create new invoice (edit functionality can be added later)
    router.push(`/dashboard/invoices/new`)
    toast('Edit functionality: Create a new invoice for now', {
      icon: 'ℹ️',
      style: {
        background: '#3b82f6',
        color: '#fff',
      },
    })
  }

  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant="outline"
        onClick={handleEdit}
      >
        <Edit className="h-4 w-4 mr-2" />
        Edit Invoice
      </Button>
      
      <Button
        onClick={handleSendEmail}
        className="bg-blue-600 hover:bg-blue-700"
      >
        <Send className="h-4 w-4 mr-2" />
        Send Invoice
      </Button>
      
      <Button 
        onClick={handlePrint}
        disabled={printing}
        className="bg-gray-600 hover:bg-gray-700"
      >
        {printing ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Printing...
          </>
        ) : (
          <>
            <Printer className="h-4 w-4 mr-2" />
            Print Invoice
          </>
        )}
      </Button>

      <Button 
        onClick={handleDownloadPDF}
        disabled={downloadingPDF}
        className="bg-green-600 hover:bg-green-700"
      >
        {downloadingPDF ? (
          <>
            <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            Generating PDF...
          </>
        ) : (
          <>
            <Download className="h-4 w-4 mr-2" />
            Download PDF
          </>
        )}
      </Button>
    </div>
  )
}