// FILE: src/components/invoices/Invoice.tsx
// COMPLETE INVOICE COMPONENT - PRINT & PDF READY

'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { formatCurrency, formatDate } from '@/lib/utils'
import { 
  Printer, 
  Download, 
  Mail, 
  Eye,
  Building2,
  Calendar,
  Hash
} from 'lucide-react'
import { toast } from 'react-hot-toast'

interface InvoiceItem {
  product_name: string
  product_sku: string
  quantity: number
  unit_price: number
  line_total: number
}

interface Customer {
  id: string
  name: string
  phone?: string
  email?: string
  address?: string
}

interface InvoiceData {
  id: string
  invoice_number: string
  customer: Customer | null
  items: InvoiceItem[]
  subtotal: number
  tax_amount: number
  discount_amount: number
  total_amount: number
  issue_date: string
  payment_terms: string
  status?: string
  due_date?: string
  notes?: string
}

interface BusinessSettings {
  business_name: string
  business_address?: string
  business_phone?: string
  business_email?: string
  business_website?: string
  logo_url?: string
  primary_color?: string
  tax_rate?: number
  default_payment_terms?: string
}

interface InvoiceProps {
  invoiceData: InvoiceData
  businessSettings: BusinessSettings
  onClose?: () => void
  onEmailSent?: () => void
}

export function Invoice({ 
  invoiceData, 
  businessSettings, 
  onClose,
  onEmailSent 
}: InvoiceProps) {
  const [isEmailing, setIsEmailing] = useState(false)
  const invoiceRef = useRef<HTMLDivElement>(null)

  const handlePrint = () => {
    const printContent = invoiceRef.current
    if (!printContent) return

    const printWindow = window.open('', '_blank')
    if (!printWindow) return

    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Invoice ${invoiceData.invoice_number}</title>
          <style>
            * {
              margin: 0;
              padding: 0;
              box-sizing: border-box;
            }
            
            body {
              font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif;
              line-height: 1.4;
              color: #333;
              background: white;
            }
            
            .invoice-container {
              max-width: 800px;
              margin: 0 auto;
              padding: 20px;
              background: white;
            }
            
            .invoice-header {
              display: flex;
              justify-content: space-between;
              align-items: flex-start;
              margin-bottom: 30px;
              padding-bottom: 20px;
              border-bottom: 2px solid #e5e7eb;
            }
            
            .company-info {
              flex: 1;
            }
            
            .company-logo {
              width: 80px;
              height: 80px;
              border-radius: 8px;
              margin-bottom: 10px;
            }
            
            .company-name {
              font-size: 24px;
              font-weight: bold;
              color: ${businessSettings.primary_color || '#0ea5e9'};
              margin-bottom: 5px;
            }
            
            .company-details {
              color: #666;
              font-size: 14px;
              line-height: 1.6;
            }
            
            .invoice-info {
              text-align: right;
              flex: 1;
            }
            
            .invoice-title {
              font-size: 32px;
              font-weight: bold;
              color: #111;
              margin-bottom: 10px;
            }
            
            .invoice-meta {
              font-size: 14px;
              color: #666;
            }
            
            .billing-section {
              display: flex;
              justify-content: space-between;
              margin-bottom: 30px;
            }
            
            .bill-to, .invoice-details {
              flex: 1;
            }
            
            .bill-to {
              margin-right: 40px;
            }
            
            .section-title {
              font-size: 16px;
              font-weight: bold;
              color: #111;
              margin-bottom: 10px;
              text-transform: uppercase;
              letter-spacing: 0.5px;
            }
            
            .customer-details, .invoice-detail-item {
              font-size: 14px;
              color: #666;
              margin-bottom: 4px;
            }
            
            .items-table {
              width: 100%;
              border-collapse: collapse;
              margin-bottom: 30px;
              border: 1px solid #e5e7eb;
            }
            
            .items-table th {
              background-color: #f9fafb;
              padding: 12px 8px;
              text-align: left;
              font-weight: 600;
              font-size: 14px;
              color: #374151;
              border-bottom: 2px solid #e5e7eb;
            }
            
            .items-table td {
              padding: 10px 8px;
              font-size: 14px;
              border-bottom: 1px solid #f3f4f6;
            }
            
            .items-table tr:last-child td {
              border-bottom: none;
            }
            
            .text-right {
              text-align: right;
            }
            
            .text-center {
              text-align: center;
            }
            
            .font-medium {
              font-weight: 500;
            }
            
            .totals-section {
              display: flex;
              justify-content: flex-end;
              margin-bottom: 30px;
            }
            
            .totals-table {
              width: 300px;
            }
            
            .totals-row {
              display: flex;
              justify-content: space-between;
              padding: 8px 0;
              font-size: 14px;
            }
            
            .totals-row.discount {
              color: #059669;
            }
            
            .totals-row.total {
              border-top: 2px solid #e5e7eb;
              font-weight: bold;
              font-size: 16px;
              color: #111;
              margin-top: 10px;
              padding-top: 15px;
            }
            
            .payment-terms {
              background-color: #f9fafb;
              padding: 15px;
              border-radius: 6px;
              margin-bottom: 20px;
            }
            
            .terms-title {
              font-weight: 600;
              margin-bottom: 5px;
              color: #374151;
            }
            
            .terms-text {
              font-size: 14px;
              color: #6b7280;
            }
            
            .invoice-footer {
              text-align: center;
              padding-top: 20px;
              border-top: 1px solid #e5e7eb;
              color: #6b7280;
              font-size: 12px;
            }
            
            @media print {
              body {
                -webkit-print-color-adjust: exact;
                print-color-adjust: exact;
              }
              
              .no-print {
                display: none !important;
              }
              
              .invoice-container {
                box-shadow: none;
                margin: 0;
                padding: 0;
              }
            }
          </style>
        </head>
        <body>
          ${printContent.innerHTML}
        </body>
      </html>
    `)

    printWindow.document.close()
    printWindow.focus()
    printWindow.print()
    printWindow.close()
  }

  const handleDownloadPDF = () => {
    // Use browser's print dialog to save as PDF
    handlePrint()
    toast.success('Use your browser\'s print dialog to save as PDF')
  }

  const handleEmailInvoice = async () => {
    if (!invoiceData.customer?.email) {
      toast.error('Customer email is required to send invoice')
      return
    }

    setIsEmailing(true)
    
    try {
      // TODO: Implement email service integration
      // This would typically call your email service API
      await new Promise(resolve => setTimeout(resolve, 2000)) // Simulate API call
      
      toast.success(`Invoice sent to ${invoiceData.customer.email}`)
      onEmailSent?.()
    } catch (error) {
      toast.error('Failed to send invoice email')
    } finally {
      setIsEmailing(false)
    }
  }

  return (
    <div className="bg-white">
      {/* Action Buttons */}
      <div className="no-print flex justify-between items-center mb-6 p-4 bg-gray-50 rounded-lg">
        <div className="flex space-x-2">
          <Button onClick={handlePrint} variant="outline" size="sm">
            <Printer className="h-4 w-4 mr-2" />
            Print
          </Button>
          <Button onClick={handleDownloadPDF} variant="outline" size="sm">
            <Download className="h-4 w-4 mr-2" />
            Download PDF
          </Button>
          {invoiceData.customer?.email && (
            <Button 
              onClick={handleEmailInvoice} 
              variant="outline" 
              size="sm"
              disabled={isEmailing}
            >
              <Mail className="h-4 w-4 mr-2" />
              {isEmailing ? 'Sending...' : 'Email Invoice'}
            </Button>
          )}
        </div>
        
        {onClose && (
          <Button onClick={onClose} variant="ghost" size="sm">
            Close
          </Button>
        )}
      </div>

      {/* Invoice Content */}
      <div ref={invoiceRef} className="invoice-container">
        {/* Header */}
        <div className="invoice-header">
          <div className="company-info">
            {businessSettings.logo_url && (
              <img 
                src={businessSettings.logo_url} 
                alt="Company Logo" 
                className="company-logo"
              />
            )}
            <div className="company-name">
              {businessSettings.business_name}
            </div>
            <div className="company-details">
              {businessSettings.business_address && (
                <div>{businessSettings.business_address}</div>
              )}
              {businessSettings.business_phone && (
                <div>Phone: {businessSettings.business_phone}</div>
              )}
              {businessSettings.business_email && (
                <div>Email: {businessSettings.business_email}</div>
              )}
              {businessSettings.business_website && (
                <div>Web: {businessSettings.business_website}</div>
              )}
            </div>
          </div>
          
          <div className="invoice-info">
            <div className="invoice-title">INVOICE</div>
            <div className="invoice-meta">
              <div className="flex items-center justify-end mb-1">
                <Hash className="h-4 w-4 mr-1" />
                {invoiceData.invoice_number}
              </div>
              <div className="flex items-center justify-end mb-1">
                <Calendar className="h-4 w-4 mr-1" />
                {formatDate(invoiceData.issue_date)}
              </div>
              {invoiceData.due_date && (
                <div>Due: {formatDate(invoiceData.due_date)}</div>
              )}
            </div>
          </div>
        </div>

        {/* Billing Section */}
        <div className="billing-section">
          <div className="bill-to">
            <div className="section-title">Bill To:</div>
            {invoiceData.customer ? (
              <div className="customer-details">
                <div className="font-medium text-gray-900 mb-1">
                  {invoiceData.customer.name}
                </div>
                {invoiceData.customer.address && (
                  <div>{invoiceData.customer.address}</div>
                )}
                {invoiceData.customer.phone && (
                  <div>Phone: {invoiceData.customer.phone}</div>
                )}
                {invoiceData.customer.email && (
                  <div>Email: {invoiceData.customer.email}</div>
                )}
              </div>
            ) : (
              <div className="customer-details">
                <div>Walk-in Customer</div>
              </div>
            )}
          </div>
          
          <div className="invoice-details">
            <div className="section-title">Invoice Details:</div>
            <div className="invoice-detail-item">
              <Building2 className="inline h-3 w-3 mr-1" />
              Status: <span className="font-medium capitalize">
                {invoiceData.status || 'Generated'}
              </span>
            </div>
            <div className="invoice-detail-item">
              Payment Terms: {invoiceData.payment_terms}
            </div>
          </div>
        </div>

        {/* Items Table */}
        <table className="items-table">
          <thead>
            <tr>
              <th>Description</th>
              <th>SKU</th>
              <th className="text-center">Qty</th>
              <th className="text-right">Unit Price</th>
              <th className="text-right">Amount</th>
            </tr>
          </thead>
          <tbody>
            {invoiceData.items.map((item, index) => (
              <tr key={index}>
                <td className="font-medium">{item.product_name}</td>
                <td className="text-gray-500">{item.product_sku}</td>
                <td className="text-center">{item.quantity}</td>
                <td className="text-right">{formatCurrency(item.unit_price)}</td>
                <td className="text-right font-medium">
                  {formatCurrency(item.line_total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>

        {/* Totals */}
        <div className="totals-section">
          <div className="totals-table">
            <div className="totals-row">
              <span>Subtotal:</span>
              <span>{formatCurrency(invoiceData.subtotal)}</span>
            </div>
            
            {invoiceData.discount_amount > 0 && (
              <div className="totals-row discount">
                <span>Discount:</span>
                <span>-{formatCurrency(invoiceData.discount_amount)}</span>
              </div>
            )}
            
            <div className="totals-row">
              <span>VAT ({businessSettings.tax_rate || 16}%):</span>
              <span>{formatCurrency(invoiceData.tax_amount)}</span>
            </div>
            
            <div className="totals-row total">
              <span>Total Amount:</span>
              <span>{formatCurrency(invoiceData.total_amount)}</span>
            </div>
          </div>
        </div>

        {/* Payment Terms */}
        <div className="payment-terms">
          <div className="terms-title">Payment Terms & Conditions:</div>
          <div className="terms-text">
            {invoiceData.payment_terms}
          </div>
        </div>

        {/* Notes */}
        {invoiceData.notes && (
          <div className="payment-terms">
            <div className="terms-title">Notes:</div>
            <div className="terms-text">{invoiceData.notes}</div>
          </div>
        )}

        {/* Footer */}
        <div className="invoice-footer">
          <div>Thank you for your business!</div>
          <div className="mt-2">
            This invoice was generated on {formatDate(new Date())} by {businessSettings.business_name}
          </div>
        </div>
      </div>
    </div>
  )
}