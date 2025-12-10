// FILE: src/components/sales/sales-with-payment.tsx  
// FIXED: Proper M-Pesa payment handling with API integration

'use client'

import { useState, useEffect, useRef } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {  
  CreditCard,
  DollarSign,
  Receipt,
  CheckCircle,
  AlertCircle,
  Smartphone,
  Printer,
  Banknote
} from 'lucide-react'
import { formatCurrency, calculateVATInclusiveTotals } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { usePesapalPayment } from '@/hooks/usePesapalPayment'
import { PrintableReceipt } from '@/components/receipts/printable-receipt'

interface CartItem {
  id: string
  name: string
  sku: string
  price: number
  quantity: number
  total: number
  available_stock?: number
}

interface Customer {
  id: string
  name: string
  phone?: string | null
  email?: string | null
  address?: string | null
}

interface SalesWithPaymentProps {
  cart: CartItem[]
  customer?: Customer | null
  discount: number
  taxRate: number
  onSaleComplete: () => void
}

interface CompletedSale {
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
  sale_items?: Array<{
    id: string
    product_name: string
    product_sku?: string
    quantity: number
    unit_price: number
    line_total: number
  }>
}

export default function SalesWithPayment({ 
  cart, 
  customer, 
  discount, 
  taxRate, 
  onSaleComplete 
}: SalesWithPaymentProps) {
  const [paymentMethod, setPaymentMethod] = useState<'cash' | 'mpesa' | 'card'>('cash')
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'processing' | 'completed' | 'failed'>('idle')
  const [completedSale, setCompletedSale] = useState<CompletedSale | null>(null)
  const [businessInfo, setBusinessInfo] = useState<any>(null)
  const [processing, setProcessing] = useState(false)
  const [showReceipt, setShowReceipt] = useState(false)
  const printRef = useRef<HTMLDivElement>(null)
  const { createPayment } = usePesapalPayment()
  const router = useRouter()

  // Calculate totals using VAT-inclusive pricing
  // All cart item totals are VAT-inclusive, so we need to extract VAT
  const totals = calculateVATInclusiveTotals(
    cart.map(item => ({ line_total: item.total })),
    taxRate,
    discount
  )
  const { subtotal, discount_amount: discountAmount, tax_amount: taxAmount, total_amount: total } = totals

  useEffect(() => {
    loadBusinessInfo()
  }, [])

  const loadBusinessInfo = async () => {
    try {
      const supabase = createClient()
      const { data } = await supabase
        .from('business_settings')
        .select('*')
        .single()

      setBusinessInfo(data || {
        business_name: process.env.NEXT_PUBLIC_BUSINESS_NAME || 'Hardware Store',
        business_address: 'Nairobi, Kenya',
        business_phone: '+254 700 000 000',
        business_email: 'info@store.com'
      })
    } catch (error) {
      console.error('Error loading business info:', error)
    }
  }

  const generateSaleNumber = () => {
    const timestamp = Date.now()
    const random = Math.floor(Math.random() * 1000)
    return `SALE-${timestamp}-${random}`
  }

  // FIXED: Create sale via API instead of direct database access
  const createSaleViaAPI = async (paymentMethodType: string) => {
    try {
      // Transform cart items to match API expectations
      const cartForAPI = cart.map(item => ({
        id: item.id,
        name: item.name,
        sku: item.sku,
        selling_price: item.price,
        current_stock: item.available_stock || 0,
        quantity: item.quantity
      }))

      const saleData = {
        customerName: customer?.name || 'Walk-in Customer',
        customerPhone: customer?.phone || '',
        paymentMethod: paymentMethodType,
        cart: cartForAPI,
        subtotal: subtotal,
        taxAmount: taxAmount,
        discountAmount: discountAmount,
        totalAmount: total
      }

      console.log('Creating sale via API:', saleData)

      const response = await fetch('/api/sales', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(saleData)
      })

      if (!response.ok) {
        const errorData = await response.json()
        throw new Error(errorData.error || 'Failed to create sale')
      }

      const result = await response.json()
      console.log('Sale created successfully:', result)
      
      // Fetch the complete sale data with items
      if (result.saleId) {
        try {
          const supabase = createClient()
          const { data: saleWithItems, error: fetchError } = await (supabase as any)
            .from('sales')
            .select(`
              *,
              sale_items (
                id,
                product_id,
                quantity,
                unit_price,
                line_total,
                products (
                  name,
                  sku
                )
              )
            `)
            .eq('id', result.saleId)
            .single()

          if (!fetchError && saleWithItems) {
            // Transform sale data to match receipt format
            const receiptSale: CompletedSale = {
              id: saleWithItems.id,
              sale_number: saleWithItems.sale_number,
              customer_name: customer?.name || 'Walk-in Customer',
              customer_phone: customer?.phone || null,
              customer_email: customer?.email || null,
              subtotal: saleWithItems.subtotal,
              tax_amount: saleWithItems.tax_amount,
              discount_amount: saleWithItems.discount_amount || discountAmount,
              total_amount: saleWithItems.total_amount,
              payment_method: saleWithItems.payment_method,
              created_at: saleWithItems.created_at,
              sale_items: saleWithItems.sale_items?.map((item: any) => ({
                id: item.id,
                product_name: item.products?.name || 'Unknown Product',
                product_sku: item.products?.sku,
                quantity: item.quantity,
                unit_price: item.unit_price,
                line_total: item.line_total
              })) || cart.map(item => ({
                id: item.id,
                product_name: item.name,
                product_sku: item.sku,
                quantity: item.quantity,
                unit_price: item.price,
                line_total: item.total
              }))
            }
            
            setCompletedSale(receiptSale)
            return { ...result, sale: receiptSale }
          }
        } catch (fetchErr) {
          console.error('Error fetching sale details:', fetchErr)
          // Fallback: create receipt from cart data
          const receiptSale: CompletedSale = {
            id: result.saleId,
            sale_number: result.details?.saleNumber || generateSaleNumber(),
            customer_name: customer?.name || 'Walk-in Customer',
            customer_phone: customer?.phone || null,
            customer_email: customer?.email || null,
            subtotal: subtotal,
            tax_amount: taxAmount,
            discount_amount: discountAmount,
            total_amount: total,
            payment_method: paymentMethodType,
            created_at: new Date().toISOString(),
            sale_items: cart.map(item => ({
              id: item.id,
              product_name: item.name,
              product_sku: item.sku,
              quantity: item.quantity,
              unit_price: item.price,
              line_total: item.total
            }))
          }
          setCompletedSale(receiptSale)
          return { ...result, sale: receiptSale }
        }
      } else {
        // Fallback: create receipt from cart data if no saleId
        const receiptSale: CompletedSale = {
          id: `temp-${Date.now()}`,
          sale_number: generateSaleNumber(),
          customer_name: customer?.name || 'Walk-in Customer',
          customer_phone: customer?.phone || null,
          customer_email: customer?.email || null,
          subtotal: subtotal,
          tax_amount: taxAmount,
          discount_amount: discountAmount,
          total_amount: total,
          payment_method: paymentMethodType,
          created_at: new Date().toISOString(),
          sale_items: cart.map(item => ({
            id: item.id,
            product_name: item.name,
            product_sku: item.sku,
            quantity: item.quantity,
            unit_price: item.price,
            line_total: item.total
          }))
        }
        setCompletedSale(receiptSale)
      }
      
      return result
    } catch (error) {
      console.error('Error creating sale via API:', error)
      throw error
    }
  }

  // Process Cash payment
  const handleCashPayment = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty')
      return
    }

    setProcessing(true)
    setPaymentStatus('processing')

    try {
      // Create sale via API
      const result = await createSaleViaAPI('cash')

      toast.success(`Sale completed! Total: ${formatCurrency(total)}`)
      setPaymentStatus('completed')
      
      // Auto-print receipt after 1 second
      setTimeout(() => {
        if (printRef.current) {
          window.print()
        }
      }, 1000)

      // Complete the sale
      setTimeout(() => {
        onSaleComplete()
      }, 2000)

    } catch (error: any) {
      console.error('Cash payment error:', error)
      toast.error(error.message || 'Failed to process cash payment')
      setPaymentStatus('failed')
    } finally {
      setProcessing(false)
    }
  }

  // Process M-Pesa payment
  const handleMpesaPayment = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty')
      return
    }

    setProcessing(true)
    setPaymentStatus('processing')

    try {
      const saleNumber = generateSaleNumber()
      
      // FIXED: Create sale via API first
      console.log('Creating M-Pesa sale via API...')
      const saleResult = await createSaleViaAPI('mpesa')
      console.log('Sale created, now initiating M-Pesa payment...')
      
      const paymentData = {
        amount: total,
        currency: 'KES',
        description: `Sale ${saleNumber} - ${businessInfo?.business_name || 'Hardware Store'}`,
        merchantReference: saleNumber,
        customerName: customer?.name || 'Customer',
        customerEmail: customer?.email || 'eldocitypaintsandhardware@gmail.com',
        customerPhone: customer?.phone || '254700000000'
      }

      // Process payment via Pesapal
      console.log('Creating M-Pesa payment with data:', paymentData)
      const response = await createPayment(paymentData)
      console.log('M-Pesa payment response:', response)
      
      // Get redirect URL from response
      const redirectUrl = response?.redirect_url || (response as any)?.data?.redirect_url
      
      if (redirectUrl) {
        toast.success('Redirecting to M-Pesa payment...')
        window.location.href = redirectUrl
      } else {
        console.error('No redirect URL in response:', response)
        throw new Error('Payment setup failed - no redirect URL received')
      }

    } catch (error: any) {
      console.error('M-Pesa payment error:', error)
      toast.error(error.message || 'Failed to process M-Pesa payment')
      setPaymentStatus('failed')
    } finally {
      setProcessing(false)
    }
  }

  // Process Card payment
  const handleCardPayment = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty')
      return
    }

    setProcessing(true)
    setPaymentStatus('processing')

    try {
      const saleNumber = generateSaleNumber()
      
      // FIXED: Create sale via API first
      console.log('Creating Card sale via API...')
      const saleResult = await createSaleViaAPI('card')
      console.log('Sale created, now initiating Card payment...')
      
      const paymentData = {
        amount: total,
        currency: 'KES',
        description: `Sale ${saleNumber} - ${businessInfo?.business_name || 'Hardware Store'}`,
        merchantReference: saleNumber,
        customerName: customer?.name || 'Customer',
        customerEmail: customer?.email || 'eldocitypaintsandhardware@gmail.com',
        customerPhone: customer?.phone || '254700000000'
      }

      // Process payment via Pesapal
      console.log('Creating Card payment with data:', paymentData)
      const response = await createPayment(paymentData)
      console.log('Card payment response:', response)
      
      // Get redirect URL from response
      const redirectUrl = response?.redirect_url || (response as any)?.data?.redirect_url
      
      if (redirectUrl) {
        toast.success('Redirecting to card payment...')
        window.location.href = redirectUrl
      } else {
        console.error('No redirect URL in response:', response)
        throw new Error('Payment setup failed - no redirect URL received')
      }

    } catch (error: any) {
      console.error('Card payment error:', error)
      toast.error(error.message || 'Failed to process card payment')
      setPaymentStatus('failed')
    } finally {
      setProcessing(false)
    }
  }

  const handlePayment = () => {
    switch (paymentMethod) {
      case 'cash':
        handleCashPayment()
        break
      case 'mpesa':
        handleMpesaPayment()
        break
      case 'card':
        handleCardPayment()
        break
    }
  }

  return (
    <div className="space-y-6">
      {/* Payment Method Selection */}
      <Card>
        <CardHeader>
          <CardTitle>Select Payment Method</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <button
              onClick={() => setPaymentMethod('cash')}
              className={`p-6 border-2 rounded-lg transition-all ${
                paymentMethod === 'cash'
                  ? 'border-green-600 bg-green-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Banknote className="h-12 w-12 mx-auto mb-3 text-green-600" />
              <h3 className="font-bold text-center">Cash</h3>
            </button>

            <button
              onClick={() => setPaymentMethod('mpesa')}
              className={`p-6 border-2 rounded-lg transition-all ${
                paymentMethod === 'mpesa'
                  ? 'border-green-600 bg-green-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <Smartphone className="h-12 w-12 mx-auto mb-3 text-green-600" />
              <h3 className="font-bold text-center">M-Pesa</h3>
            </button>

            <button
              onClick={() => setPaymentMethod('card')}
              className={`p-6 border-2 rounded-lg transition-all ${
                paymentMethod === 'card'
                  ? 'border-blue-600 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <CreditCard className="h-12 w-12 mx-auto mb-3 text-blue-600" />
              <h3 className="font-bold text-center">Card</h3>
            </button>
          </div>
        </CardContent>
      </Card>

      {/* Order Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Order Summary</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="flex justify-between">
            <span>Subtotal:</span>
            <span className="font-medium">{formatCurrency(subtotal)}</span>
          </div>

          {discount > 0 && (
            <div className="flex justify-between text-green-600">
              <span>Discount ({discount}%):</span>
              <span>-{formatCurrency(discountAmount)}</span>
            </div>
          )}

          <div className="flex justify-between">
            <span>Tax ({taxRate}%):</span>
            <span className="font-medium">{formatCurrency(taxAmount)}</span>
          </div>

          <div className="border-t pt-3 flex justify-between text-lg font-bold">
            <span>Total:</span>
            <span className="text-green-600">{formatCurrency(total)}</span>
          </div>

          <Button
            onClick={handlePayment}
            disabled={processing || cart.length === 0}
            className="w-full mt-4"
            size="lg"
          >
            {processing ? (
              <>
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-white mr-2"></div>
                Processing...
              </>
            ) : (
              <>
                <CheckCircle className="h-5 w-5 mr-2" />
                Complete Payment - {formatCurrency(total)}
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Payment Status */}
      {paymentStatus !== 'idle' && (
        <Card>
          <CardContent className="p-6">
            <div className="text-center">
              {paymentStatus === 'processing' && (
                <div className="space-y-3">
                  <AlertCircle className="h-12 w-12 text-blue-600 mx-auto animate-pulse" />
                  <p className="text-lg font-medium">Processing payment...</p>
                </div>
              )}

              {paymentStatus === 'completed' && (
                <div className="space-y-3">
                  <CheckCircle className="h-12 w-12 text-green-600 mx-auto" />
                  <p className="text-lg font-medium text-green-600">Payment completed!</p>
                </div>
              )}

              {paymentStatus === 'failed' && (
                <div className="space-y-3">
                  <AlertCircle className="h-12 w-12 text-red-600 mx-auto" />
                  <p className="text-lg font-medium text-red-600">Payment failed</p>
                  <Button onClick={() => setPaymentStatus('idle')} variant="outline">
                    Try Again
                  </Button>
                </div>
              )}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Receipt for printing and display */}
      {completedSale && businessInfo && (
        <div ref={printRef} className={paymentStatus === 'completed' ? 'block' : 'hidden print:block'}>
          <PrintableReceipt sale={completedSale} businessInfo={businessInfo} />
        </div>
      )}
    </div>
  )
}
