// FILE: src/app/payment/success/page.tsx
// ENHANCED PAYMENT SUCCESS PAGE WITH AUTOMATIC RECEIPT GENERATION - FIXED

'use client'

import { Suspense, useEffect, useState, useRef } from 'react'
import { CheckCircle, Printer, Download, ArrowLeft } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { formatCurrency } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { PrintableReceipt } from '@/components/receipts/printable-receipt'

interface PaymentSuccessProps {
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>
}

interface Sale {
  id: string
  sale_number: string
  customer_name?: string
  customer_phone?: string
  customer_email?: string
  subtotal: number
  tax_amount: number
  discount_amount: number
  total_amount: number
  payment_method: string
  created_at: string
  confirmation_code?: string
  sale_items?: Array<{
    id: string
    product_name: string
    product_sku?: string
    quantity: number
    unit_price: number
    line_total: number
  }>
}

export default function PaymentSuccessPage({ searchParams }: PaymentSuccessProps) {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
    }>
      <PaymentSuccessWrapper searchParams={searchParams} />
    </Suspense>
  )
}

function PaymentSuccessWrapper({ searchParams }: PaymentSuccessProps) {
  const [params, setParams] = useState<{ [key: string]: string | string[] | undefined } | null>(null)

  useEffect(() => {
    searchParams.then(setParams)
  }, [searchParams])

  if (!params) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
    )
  }

  return <PaymentSuccessContent params={params} />
}

function PaymentSuccessContent({ params }: { params: { [key: string]: string | string[] | undefined } }) {
  const [sale, setSale] = useState<Sale | null>(null)
  const [businessInfo, setBusinessInfo] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [receiptPrinted, setReceiptPrinted] = useState(false)
  const printRef = useRef<HTMLDivElement>(null)
  
  const router = useRouter()
  
  const orderTrackingId = typeof params['orderTrackingId'] === 'string' ? params['orderTrackingId'] : null
  const amount = typeof params['amount'] === 'string' ? params['amount'] : null  
  const currency = typeof params['currency'] === 'string' ? params['currency'] : 'KES'
  const confirmationCode = typeof params['confirmationCode'] === 'string' ? params['confirmationCode'] : null

  const formatAmount = (amount: string, currency: string) => {
    const numAmount = parseFloat(amount || '0')
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency
    }).format(numAmount)
  }

  useEffect(() => {
    if (orderTrackingId) {
      loadSaleData()
      loadBusinessInfo()
    }
  }, [orderTrackingId])

  const loadSaleData = async () => {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) {
        console.error('User not authenticated')
        return
      }

      // Find sale by Pesapal order tracking ID
      const { data: saleData, error } = await (supabase as any)
        .from('sales')
        .select(`
          *,
          sale_items (
            id,
            quantity,
            unit_price,
            line_total,
            products (name, sku)
          )
        `)
        .eq('pesapal_order_id', orderTrackingId)
        .eq('user_id', user.id)
        .single()

      if (error) {
        console.error('Error loading sale:', error)
        return
      }

      if (saleData) {
        // Transform the data to match our interface
        const transformedSale: Sale = {
          id: saleData.id,
          sale_number: saleData.sale_number,
          customer_name: saleData.customer_name,
          customer_phone: saleData.customer_phone,
          customer_email: saleData.customer_email,
          subtotal: saleData.subtotal,
          tax_amount: saleData.tax_amount || 0,
          discount_amount: saleData.discount_amount || 0,
          total_amount: saleData.total_amount,
          payment_method: saleData.payment_method,
          created_at: saleData.created_at,
          confirmation_code: confirmationCode || saleData.confirmation_code,
          sale_items: saleData.sale_items?.map((item: any) => ({
            id: item.id,
            product_name: item.products?.name || 'Unknown Product',
            product_sku: item.products?.sku,
            quantity: item.quantity,
            unit_price: item.unit_price,
            line_total: item.line_total
          })) || []
        }

        setSale(transformedSale)
      }
    } catch (error) {
      console.error('Error loading sale data:', error)
      toast.error('Failed to load sale details')
    } finally {
      setLoading(false)
    }
  }

  const loadBusinessInfo = async () => {
    try {
      const supabase = createClient()
      const { data: { user } } = await supabase.auth.getUser()
      
      if (!user) return

      const { data, error } = await supabase
        .from('business_settings')
        .select('*')
        .eq('user_id', user.id)
        .single()

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading business info:', error)
        return
      }

      setBusinessInfo(data || {
        business_name: 'Hardware Store',
        business_address: 'Nairobi, Kenya',
        business_phone: '+254700000000',
        business_email: 'info@store.com'
      })
    } catch (error) {
      console.error('Error loading business info:', error)
    }
  }

  const handlePrintReceipt = async () => {
    if (!sale || !businessInfo) {
      toast.error('Receipt data not available')
      return
    }

    try {
      const printWindow = window.open('', '_blank', 'width=400,height=600')
      
      if (!printWindow) {
        toast.error('Please allow popups to print receipts')
        return
      }

      const receiptElement = printRef.current
      if (!receiptElement) {
        toast.error('Receipt not found')
        return
      }

      printWindow.document.write(`
        <!DOCTYPE html>
        <html>
          <head>
            <title>Receipt - ${sale.sale_number}</title>
            <style>
              body { margin: 0; padding: 0; font-family: 'Courier New', monospace; font-size: 12px; line-height: 1.2; }
              .receipt-container { width: 80mm; margin: 0; padding: 8px; }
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
      
      setTimeout(() => {
        printWindow.focus()
        printWindow.print()
        printWindow.close()
      }, 250)

      setReceiptPrinted(true)
      toast.success('Receipt printed successfully')
    } catch (error) {
      console.error('Print error:', error)
      toast.error('Failed to print receipt')
    }
  }

  const handleDownloadReceipt = () => {
    handlePrintReceipt()
    toast.success('Receipt downloaded (printed)')
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600"></div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-2xl mx-auto px-4">
        <Card className="border-green-200 shadow-lg">
          <CardHeader className="text-center pb-4">
            <div className="flex justify-center mb-4">
              <div className="rounded-full bg-green-100 p-3">
                <CheckCircle className="h-12 w-12 text-green-600" />
              </div>
            </div>
            <CardTitle className="text-2xl font-bold text-green-800">
              Payment Successful!
            </CardTitle>
            <p className="text-green-600 mt-2">
              Your payment has been processed successfully
            </p>
          </CardHeader>
          
          <CardContent className="space-y-6">
            {/* Payment Details */}
            <div className="bg-green-50 rounded-lg p-4 space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Amount Paid:</span>
                <span className="text-lg font-bold text-green-800">
                  {amount ? formatAmount(amount, currency) : 'N/A'}
                </span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm font-medium text-gray-700">Transaction ID:</span>
                <span className="text-sm font-mono bg-white px-2 py-1 rounded">
                  {orderTrackingId || 'N/A'}
                </span>
              </div>

              {confirmationCode && (
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium text-gray-700">Confirmation Code:</span>
                  <span className="text-sm font-mono bg-white px-2 py-1 rounded">
                    {confirmationCode}
                  </span>
                </div>
              )}

              {sale && (
                <>
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">Receipt Number:</span>
                    <span className="text-sm font-medium text-gray-900">
                      {sale.sale_number}
                    </span>
                  </div>
                  
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium text-gray-700">Payment Method:</span>
                    <Badge variant="secondary" className="uppercase">
                      {sale.payment_method}
                    </Badge>
                  </div>
                </>
              )}
            </div>

            {/* Receipt Actions */}
            {sale && businessInfo && (
              <div className="space-y-4">
                <div className="text-center">
                  <p className="text-sm font-medium text-gray-700 mb-3">
                    Your Receipt is Ready
                  </p>
                  <div className="flex flex-col sm:flex-row gap-3 justify-center">
                    <Button
                      onClick={handlePrintReceipt}
                      className="bg-green-600 hover:bg-green-700 text-white"
                    >
                      <Printer className="h-4 w-4 mr-2" />
                      Print Receipt
                    </Button>
                    
                    <Button
                      onClick={handleDownloadReceipt}
                      variant="outline"
                    >
                      <Download className="h-4 w-4 mr-2" />
                      Download Receipt
                    </Button>
                  </div>
                </div>

                {receiptPrinted && (
                  <div className="text-center p-3 bg-blue-50 rounded-lg">
                    <p className="text-sm text-blue-800">
                      ✓ Receipt has been printed successfully
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Navigation */}
            <div className="flex flex-col sm:flex-row gap-3 pt-6 border-t">
              <Link href="/dashboard/sales/new" className="flex-1">
                <Button variant="outline" className="w-full">
                  Make Another Sale
                </Button>
              </Link>
              
              <Link href="/dashboard/sales" className="flex-1">
                <Button className="w-full">
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Back to Sales
                </Button>
              </Link>
            </div>

            {/* Additional Info */}
            <div className="text-center text-sm text-gray-600 space-y-1">
              <p>Thank you for your business!</p>
              {sale?.customer_email && (
                <p>A receipt copy will be sent to {sale.customer_email}</p>
              )}
            </div>
          </CardContent>
        </Card>
        
        <div className="text-center mt-6">
          <p className="text-xs text-gray-500">
            🔒 Payment processed securely through Pesapal
          </p>
        </div>
      </div>

      {/* Hidden Receipt for Printing */}
      {sale && businessInfo && (
        <div ref={printRef} className="hidden">
          <PrintableReceipt sale={sale} businessInfo={businessInfo} />
        </div>
      )}
    </div>
  )
}