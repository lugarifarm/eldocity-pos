// FILE: src/components/invoices/invoice-template.tsx
// BONNYMANN BRANDED INVOICE TEMPLATE - FIXED FOR CLIENT COMPONENTS

'use client'

import React from 'react'
import { InvoiceWithRelations, BusinessSettings } from '@/types'
import { formatCurrency, formatDate } from '@/lib/utils'
import { Wrench } from 'lucide-react'

interface InvoiceTemplateProps {
  invoice: InvoiceWithRelations
  businessSettings: BusinessSettings
}

export function InvoiceTemplate({ invoice, businessSettings }: InvoiceTemplateProps) {
  return (
    <div className="max-w-4xl mx-auto bg-white p-8 print:p-4 invoice-container" data-invoice-content>
      <style jsx>{`
        @media print {
          .no-print { display: none !important; }
          .print-only { display: block !important; }
          body { margin: 0; }
          .page-break { page-break-before: always; }
        }
        @media screen {
          .print-only { display: none; }
        }
      `}</style>

      {/* Invoice Header */}
      <div className="flex justify-between items-start mb-8">
        {/* Business Info */}
        <div className="flex items-start space-x-4">
          <div className="bg-green-600 p-3 rounded-xl">
            <Wrench className="h-8 w-8 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              {businessSettings.business_name}
            </h1>
            <p className="text-green-600 font-medium">Hardware Solutions Provider</p>
            <div className="mt-2 text-sm text-gray-600 space-y-1">
              {businessSettings.business_address && (
                <p className="whitespace-pre-line">{businessSettings.business_address}</p>
              )}
              {businessSettings.business_phone && (
                <p>Tel: {businessSettings.business_phone}</p>
              )}
              {businessSettings.business_email && (
                <p>Email: {businessSettings.business_email}</p>
              )}
              {businessSettings.business_website && (
                <p>Web: {businessSettings.business_website}</p>
              )}
            </div>
          </div>
        </div>

        {/* Invoice Details */}
        <div className="text-right">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">INVOICE</h2>
          <div className="text-sm space-y-1">
            <div className="flex justify-end">
              <span className="w-20 text-gray-600">Number:</span>
              <span className="font-medium">{invoice.invoice_number}</span>
            </div>
            <div className="flex justify-end">
              <span className="w-20 text-gray-600">Date:</span>
              <span>{formatDate(invoice.issue_date)}</span>
            </div>
            {invoice.due_date && (
              <div className="flex justify-end">
                <span className="w-20 text-gray-600">Due Date:</span>
                <span>{formatDate(invoice.due_date)}</span>
              </div>
            )}
            <div className="flex justify-end">
              <span className="w-20 text-gray-600">Status:</span>
              <span className={`px-2 py-1 rounded text-xs font-medium ${
                invoice.status === 'paid' 
                  ? 'bg-green-100 text-green-800' 
                  : invoice.status === 'sent'
                  ? 'bg-blue-100 text-blue-800'
                  : 'bg-yellow-100 text-yellow-800'
              }`}>
                {invoice.status.charAt(0).toUpperCase() + invoice.status.slice(1)}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Bill To Section */}
      <div className="mb-8">
        <div className="bg-gray-50 p-4 rounded-lg">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Bill To:</h3>
          <div className="space-y-1">
            <p className="font-medium text-gray-900">{invoice.customer?.name || 'N/A'}</p>
            {invoice.customer?.phone && (
              <p className="text-gray-600">Phone: {invoice.customer.phone}</p>
            )}
            {invoice.customer?.email && (
              <p className="text-gray-600">Email: {invoice.customer.email}</p>
            )}
            {invoice.customer?.address && (
              <p className="text-gray-600 whitespace-pre-line">{invoice.customer.address}</p>
            )}
          </div>
        </div>
      </div>

      {/* Invoice Items */}
      <div className="mb-8">
        <table className="w-full border-collapse">
          <thead>
            <tr className="bg-green-600 text-white">
              <th className="border border-green-700 px-4 py-3 text-left">Description</th>
              <th className="border border-green-700 px-4 py-3 text-center w-20">Qty</th>
              <th className="border border-green-700 px-4 py-3 text-right w-24">Unit Price (VAT-Incl.)</th>
              <th className="border border-green-700 px-4 py-3 text-right w-24">Total (VAT-Incl.)</th>
            </tr>
          </thead>
          <tbody>
            {invoice.invoice_items?.map((item, index) => (
              <tr key={item.id || index} className="border-b border-gray-200">
                <td className="border border-gray-200 px-4 py-3">
                  <div>
                    <div className="font-medium text-gray-900">{item.product_name}</div>
                    {item.product?.sku && (
                      <div className="text-sm text-gray-500">SKU: {item.product.sku}</div>
                    )}
                    {item.product?.description && (
                      <div className="text-sm text-gray-600 mt-1">{item.product.description}</div>
                    )}
                  </div>
                </td>
                <td className="border border-gray-200 px-4 py-3 text-center">
                  {item.quantity}
                </td>
                <td className="border border-gray-200 px-4 py-3 text-right">
                  {formatCurrency(item.unit_price)}
                </td>
                <td className="border border-gray-200 px-4 py-3 text-right font-medium">
                  {formatCurrency(item.total)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Totals Section */}
      <div className="flex justify-end mb-8">
        <div className="w-80">
          <div className="space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-gray-600">Subtotal (Ex-VAT):</span>
              <span className="font-medium">{formatCurrency(invoice.subtotal)}</span>
            </div>
            
            {invoice.discount_amount > 0 && (
              <div className="flex justify-between text-green-600">
                <span>Discount:</span>
                <span>-{formatCurrency(invoice.discount_amount)}</span>
              </div>
            )}
            
            <div className="flex justify-between">
              <span className="text-gray-600">VAT ({businessSettings.tax_rate}%):</span>
              <span className="font-medium">{formatCurrency(invoice.tax_amount)}</span>
            </div>
            
            <div className="border-t-2 border-green-600 pt-2">
              <div className="flex justify-between text-lg font-bold">
                <span>Total Amount (VAT-Inclusive):</span>
                <span className="text-green-600">{formatCurrency(invoice.total_amount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Payment Information */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
        {/* Payment Terms */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Payment Terms</h3>
          <div className="text-sm text-gray-600 space-y-2">
            {invoice.notes ? (
              <p className="whitespace-pre-line">{invoice.notes}</p>
            ) : (
              <p>Payment is due within 30 days of invoice date.</p>
            )}
          </div>
        </div>

        {/* Payment Methods */}
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Payment Options</h3>
          <div className="text-sm text-gray-600 space-y-2">
            <p><strong>Bank Transfer:</strong></p>
            <p>Account Name: ELDOCITY PAINTS HARDWARE LTD</p>
            <p>Bank: Equity Bank</p>
            <p>Account: 1090286793195</p>
            <p className="mt-3"><strong>M-Pesa:</strong></p>
            <p>Paybill: 247247</p>
            <p>Account: 793195</p>
          </div>
        </div>
      </div>

      {/* Notes */}
      {invoice.notes && (
        <div className="mb-8">
          <h3 className="text-lg font-semibold text-gray-900 mb-3">Notes</h3>
          <div className="bg-gray-50 p-4 rounded-lg">
            <p className="text-sm text-gray-600 whitespace-pre-line">{invoice.notes}</p>
          </div>
        </div>
      )}

      {/* Footer */}
      <div className="border-t-2 border-gray-200 pt-6">
        <div className="text-center text-sm text-gray-600">
          <p className="font-medium text-green-600">Thank you for your business!</p>
          <p className="mt-2">
            {businessSettings.business_name} - Your trusted partner for quality hardware solutions
          </p>
          <p className="mt-1">
            {businessSettings.business_phone} | {businessSettings.business_email} | {businessSettings.business_website}
          </p>
        </div>
      </div>

      {/* Watermark for unpaid invoices */}
      {invoice.status !== 'paid' && (
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-10 print:opacity-20">
          <div className="transform rotate-45 text-6xl font-bold text-gray-400">
            {invoice.status === 'generated' ? 'DRAFT' : 'UNPAID'}
          </div>
        </div>
      )}
    </div>
  )
}