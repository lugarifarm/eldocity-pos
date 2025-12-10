// FILE: src/components/receipts/printable-receipt.tsx
// ENHANCED PRINTABLE RECEIPT COMPONENT WITH PROPER FORMATTING

'use client'

import React from 'react'
import { formatCurrency, formatDate } from '@/lib/utils'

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

interface PrintableReceiptProps {
  sale: Sale
  businessInfo: BusinessInfo
  className?: string
}

export function PrintableReceipt({ sale, businessInfo, className = '' }: PrintableReceiptProps) {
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

  return (
    <div className={`max-w-sm mx-auto bg-white text-black font-mono ${className}`}>
      <style jsx>{`
        @media print {
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          body { margin: 0; padding: 0; }
          .receipt-container { 
            width: 80mm !important; 
            margin: 0 !important;
            padding: 8px !important;
            font-size: 12px !important;
          }
          .receipt-header { text-align: center; margin-bottom: 8px; }
          .receipt-line { border-bottom: 1px dashed #000; margin: 4px 0; }
          .receipt-total { font-weight: bold; font-size: 14px; }
        }
        @media screen {
          .print-only { display: none; }
        }
      `}</style>

      <div className="receipt-container p-4 text-sm">
        {/* Business Header */}
        <div className="receipt-header text-center mb-4">
          <h1 className="text-lg font-bold mb-1">{businessInfo.business_name}</h1>
          {businessInfo.business_address && (
            <p className="text-xs leading-tight mb-1">{businessInfo.business_address}</p>
          )}
          <div className="space-y-1">
            {businessInfo.business_phone && (
              <p className="text-xs">Tel: {businessInfo.business_phone}</p>
            )}
            {businessInfo.business_email && (
              <p className="text-xs">Email: {businessInfo.business_email}</p>
            )}
            {businessInfo.business_website && (
              <p className="text-xs">Web: {businessInfo.business_website}</p>
            )}
          </div>
        </div>

        {/* Separator Line */}
        <div className="receipt-line"></div>

        {/* Receipt Info */}
        <div className="mb-4 space-y-1">
          <div className="flex justify-between">
            <span className="text-xs">Receipt:</span>
            <span className="text-xs font-medium">{sale.sale_number}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-xs">Date:</span>
            <span className="text-xs">{formatDateTime(sale.created_at)}</span>
          </div>
          {sale.customer_name && sale.customer_name !== 'Walk-in Customer' && (
            <div className="flex justify-between">
              <span className="text-xs">Customer:</span>
              <span className="text-xs">{sale.customer_name}</span>
            </div>
          )}
          {sale.customer_phone && (
            <div className="flex justify-between">
              <span className="text-xs">Phone:</span>
              <span className="text-xs">{sale.customer_phone}</span>
            </div>
          )}
          <div className="flex justify-between">
            <span className="text-xs">Payment:</span>
            <span className="text-xs font-medium uppercase">{sale.payment_method}</span>
          </div>
        </div>

        {/* Separator Line */}
        <div className="receipt-line"></div>

        {/* Items */}
        <div className="mb-4">
          <div className="text-xs font-bold mb-2">ITEMS</div>
          {sale.sale_items?.map((item, index) => (
            <div key={index} className="mb-2">
              <div className="flex justify-between">
                <span className="text-xs font-medium">{item.product_name}</span>
              </div>
              {item.product_sku && (
                <div className="text-xs text-gray-600 ml-2">SKU: {item.product_sku}</div>
              )}
              <div className="flex justify-between text-xs">
                <span>{item.quantity} x {formatCurrency(item.unit_price)}</span>
                <span className="font-medium">{formatCurrency(item.line_total)}</span>
              </div>
            </div>
          ))}
        </div>

        {/* Separator Line */}
        <div className="receipt-line"></div>

        {/* Totals */}
        <div className="mb-4 space-y-1">
          <div className="flex justify-between text-xs">
            <span>Subtotal (Ex-VAT):</span>
            <span>{formatCurrency(sale.subtotal)}</span>
          </div>
          
          {sale.discount_amount > 0 && (
            <div className="flex justify-between text-xs">
              <span>Discount:</span>
              <span>-{formatCurrency(sale.discount_amount)}</span>
            </div>
          )}
          
          {sale.tax_amount > 0 && (
            <div className="flex justify-between text-xs">
              <span>VAT:</span>
              <span>{formatCurrency(sale.tax_amount)}</span>
            </div>
          )}
          
          <div className="receipt-line"></div>
          
          <div className="flex justify-between text-sm font-bold receipt-total">
            <span>TOTAL (VAT-Inclusive):</span>
            <span>{formatCurrency(sale.total_amount)}</span>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center space-y-1">
          <div className="receipt-line"></div>
          
          <p className="text-xs">Thank you for your business!</p>
          <p className="text-xs">Goods sold are not returnable</p>
          
          {businessInfo.business_phone && (
            <div className="text-xs">For inquiries call {businessInfo.business_phone}</div>
          )}
        </div>

        <div className="text-center text-xs mt-3 text-gray-500">
          Powered by Ombisi POS Systems
        </div>

        {/* Print timestamp */}
        <div className="print-only text-center text-xs mt-2">
          Printed: {new Date().toLocaleString()}
        </div>
      </div>
    </div>
  )
}