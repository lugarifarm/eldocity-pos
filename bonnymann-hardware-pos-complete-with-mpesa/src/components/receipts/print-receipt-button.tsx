// FILE: src/components/receipts/print-receipt-button.tsx
// ENHANCED PRINT RECEIPT BUTTON COMPONENT WITH MULTIPLE OPTIONS

'use client'

import React, { useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Printer, Download, Mail, Eye } from 'lucide-react'
import { PrintableReceipt } from './printable-receipt'
import { toast } from 'react-hot-toast'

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

interface PrintReceiptButtonProps {
  sale: Sale
  businessInfo: BusinessInfo
  showEmailOption?: boolean
  showPreviewOption?: boolean
  className?: string
  variant?: 'default' | 'outline' | 'ghost'
  size?: 'sm' | 'default' | 'lg'
}

export function PrintReceiptButton({ 
  sale, 
  businessInfo, 
  showEmailOption = true,
  showPreviewOption = false,
  className = '',
  variant = 'outline',
  size = 'sm'
}: PrintReceiptButtonProps) {
  const printRef = useRef<HTMLDivElement>(null)

  const handlePrint = async () => {
    try {
      // Create a new window for printing
      const printWindow = window.open('', '_blank', 'width=400,height=600')
      
      if (!printWindow) {
        toast.error('Please allow popups to print receipts')
        return
      }

      // Get the receipt HTML
      const receiptElement = printRef.current
      if (!receiptElement) {
        toast.error('Receipt not found')
        return
      }

      // Write the content to the new window
      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Receipt - ${sale.sale_number}</title>
            <style>
              body { 
                margin: 0; 
                padding: 0; 
                font-family: 'Courier New', monospace;
                font-size: 12px;
                line-height: 1.2;
              }
              .receipt-container { 
                width: 80mm; 
                margin: 0; 
                padding: 8px;
              }
              .receipt-header { 
                text-align: center; 
                margin-bottom: 8px; 
              }
              .receipt-line { 
                border-bottom: 1px dashed #000; 
                margin: 4px 0; 
                height: 1px;
              }
              .receipt-total { 
                font-weight: bold; 
                font-size: 14px; 
              }
              .text-center { text-align: center; }
              .text-xs { font-size: 10px; }
              .text-sm { font-size: 12px; }
              .text-base { font-size: 14px; }
              .text-lg { font-size: 16px; }
              .font-bold { font-weight: bold; }
              .font-medium { font-weight: 500; }
              .mb-1 { margin-bottom: 2px; }
              .mb-2 { margin-bottom: 4px; }
              .mb-3 { margin-bottom: 6px; }
              .mb-4 { margin-bottom: 8px; }
              .mt-2 { margin-top: 4px; }
              .mt-3 { margin-top: 6px; }
              .p-4 { padding: 8px; }
              .space-y-1 > * + * { margin-top: 2px; }
              .flex { display: flex; }
              .justify-between { justify-content: space-between; }
              .flex-1 { flex: 1; }
              .leading-tight { line-height: 1.1; }
              .text-gray-500 { color: #666; }
              .text-gray-600 { color: #555; }
              .ml-2 { margin-left: 4px; }
              .uppercase { text-transform: uppercase; }
              @media print {
                body { margin: 0 !important; }
              }
            </style>
          </head>
          <body>
            ${receiptElement.innerHTML}
          </body>
        </html>
      `)

      printWindow.document.close()
      
      // Wait for content to load, then print
      setTimeout(() => {
        printWindow.focus()
        printWindow.print()
        printWindow.close()
      }, 250)

      toast.success('Receipt sent to printer')
    } catch (error) {
      console.error('Print error:', error)
      toast.error('Failed to print receipt')
    }
  }

  const handleEmailReceipt = async () => {
    if (!sale.customer_email) {
      toast.error('No customer email address provided')
      return
    }

    try {
      const response = await fetch('/api/receipts/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({
          sale,
          businessInfo,
          customerEmail: sale.customer_email
        })
      })

      const result = await response.json()

      if (response.ok && result.success) {
        toast.success(`Receipt emailed to ${sale.customer_email}`)
      } else {
        throw new Error(result.error || 'Failed to send email')
      }
    } catch (error) {
      console.error('Email error:', error)
      toast.error('Failed to email receipt')
    }
  }

  const handlePreviewReceipt = () => {
    // Open receipt in new window for preview
    const previewWindow = window.open('', '_blank', 'width=400,height=600')
    
    if (!previewWindow) {
      toast.error('Please allow popups to preview receipts')
      return
    }

    const receiptElement = printRef.current
    if (!receiptElement) {
      toast.error('Receipt not found')
      return
    }

    previewWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Receipt Preview - ${sale.sale_number}</title>
          <style>
            body { 
              margin: 20px; 
              padding: 0; 
              font-family: 'Courier New', monospace;
              font-size: 12px;
              line-height: 1.2;
            }
            .receipt-container { 
              width: 80mm; 
              margin: 0 auto; 
              padding: 8px;
              border: 1px solid #ccc;
            }
            .receipt-header { text-align: center; margin-bottom: 8px; }
            .receipt-line { border-bottom: 1px dashed #000; margin: 4px 0; height: 1px; }
            .receipt-total { font-weight: bold; font-size: 14px; }
            .text-center { text-align: center; }
            .text-xs { font-size: 10px; }
            .text-sm { font-size: 12px; }
            .text-lg { font-size: 16px; }
            .font-bold { font-weight: bold; }
            .font-medium { font-weight: 500; }
            .mb-1 { margin-bottom: 2px; }
            .mb-2 { margin-bottom: 4px; }
            .mb-4 { margin-bottom: 8px; }
            .mt-3 { margin-top: 6px; }
            .space-y-1 > * + * { margin-top: 2px; }
            .flex { display: flex; }
            .justify-between { justify-content: space-between; }
            .text-gray-500 { color: #666; }
            .text-gray-600 { color: #555; }
            .ml-2 { margin-left: 4px; }
            .uppercase { text-transform: uppercase; }
          </style>
        </head>
        <body>
          <h2 style="text-align: center; margin-bottom: 20px;">Receipt Preview</h2>
          ${receiptElement.innerHTML}
          <div style="text-align: center; margin-top: 20px;">
            <button onclick="window.print()" style="padding: 8px 16px; margin-right: 8px;">Print</button>
            <button onclick="window.close()" style="padding: 8px 16px;">Close</button>
          </div>
        </body>
      </html>
    `)

    previewWindow.document.close()
  }

  const handleDownloadPDF = () => {
    // For now, just print - PDF generation can be added later with libraries like jsPDF
    handlePrint()
    toast.success('Receipt downloaded (printed)')
  }

  return (
    <div className={className}>
      {/* Hidden receipt for printing */}
      <div ref={printRef} className="hidden">
        <PrintableReceipt sale={sale} businessInfo={businessInfo} />
      </div>

      {/* Action Buttons */}
      <div className="flex flex-wrap gap-2">
        <Button
          onClick={handlePrint}
          variant={variant}
          size={size}
          className="flex items-center gap-2"
        >
          <Printer className="h-4 w-4" />
          Print Receipt
        </Button>

        <Button
          onClick={handleDownloadPDF}
          variant={variant}
          size={size}
          className="flex items-center gap-2"
        >
          <Download className="h-4 w-4" />
          Download
        </Button>

        {showPreviewOption && (
          <Button
            onClick={handlePreviewReceipt}
            variant={variant}
            size={size}
            className="flex items-center gap-2"
          >
            <Eye className="h-4 w-4" />
            Preview
          </Button>
        )}

        {showEmailOption && sale.customer_email && (
          <Button
            onClick={handleEmailReceipt}
            variant={variant}
            size={size}
            className="flex items-center gap-2"
          >
            <Mail className="h-4 w-4" />
            Email Receipt
          </Button>
        )}
      </div>
    </div>
  )
}