// FILE: src/app/dashboard/sales/scan/page.tsx
// SALES SCAN PAGE - COMPLETE FILE WITH FIXED PROPS

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  ArrowLeft,
  Receipt,
  X
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import ProductScanner from '@/components/barcode/ProductScanner'

interface ProductWithCategory {
  id: string
  name: string
  sku: string
  barcode: string | null
  selling_price: number
  current_stock: number
  minimum_stock: number
  description: string | null
  category: {
    name: string
  } | null
}

interface CartItem {
  id: string
  name: string
  sku: string
  price: number
  quantity: number
  total: number
  stock: number
}

export default function SalesScanPage() {
  const [cart, setCart] = useState<CartItem[]>([])
  const [processing, setProcessing] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  // Handle product selection from scanner
  const handleProductSelect = (product: ProductWithCategory) => {
    if (product.current_stock <= 0) {
      toast.error('Product is out of stock')
      return
    }

    const existingItem = cart.find(item => item.id === product.id)
    
    if (existingItem) {
      if (existingItem.quantity >= product.current_stock) {
        toast.error('Cannot add more items than available stock')
        return
      }
      
      setCart(cart.map(item =>
        item.id === product.id
          ? { 
              ...item, 
              quantity: item.quantity + 1,
              total: (item.quantity + 1) * item.price 
            }
          : item
      ))
    } else {
      setCart([
        ...cart,
        {
          id: product.id,
          name: product.name,
          sku: product.sku,
          price: product.selling_price,
          quantity: 1,
          total: product.selling_price,
          stock: product.current_stock
        }
      ])
    }

    toast.success(`Added ${product.name} to cart`)
  }

  // Update cart item quantity
  const updateCartQuantity = (id: string, newQuantity: number) => {
    if (newQuantity <= 0) {
      removeFromCart(id)
      return
    }

    const item = cart.find(item => item.id === id)
    if (item && newQuantity > item.stock) {
      toast.error('Cannot exceed available stock')
      return
    }

    setCart(cart.map(item =>
      item.id === id
        ? { 
            ...item, 
            quantity: newQuantity,
            total: newQuantity * item.price 
          }
        : item
    ))
  }

  // Remove item from cart
  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id))
  }

  // Calculate cart totals
  const cartSubtotal = cart.reduce((sum, item) => sum + item.total, 0)
  const cartTax = cartSubtotal * 0.16 // 16% VAT
  const cartTotal = cartSubtotal + cartTax

  // Process sale
  const processSale = async () => {
    if (cart.length === 0) {
      toast.error('Cart is empty!')
      return
    }

    setProcessing(true)

    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        toast.error('You must be logged in to process sales')
        return
      }

      // Create the sale
      const saleData = {
        cashier_id: user.id,
        subtotal: cartSubtotal,
        tax_amount: cartTax,
        discount_amount: 0,
        total_amount: cartTotal,
        payment_method: 'cash',
        status: 'completed'
      }

      const { data: sale, error: saleError } = await (supabase as any)
        .from('sales')
        .insert(saleData)
        .select()
        .single()

      if (saleError) throw saleError

      // Create sale items
      const saleItems = cart.map(item => ({
        sale_id: sale.id,
        product_id: item.id,
        quantity: item.quantity,
        unit_price: item.price,
        line_total: item.total
      }))

      const { error: itemsError } = await (supabase as any)
        .from('sale_items')
        .insert(saleItems)

      if (itemsError) throw itemsError

      // Update product stock
      for (const item of cart) {
        const { error: stockError } = await (supabase as any)
          .from('products')
          .update({ 
            current_stock: item.stock - item.quantity 
          })
          .eq('id', item.id)

        if (stockError) throw stockError

        // Create stock movement record
        await (supabase as any)
          .from('stock_movements')
          .insert({
            product_id: item.id,
            movement_type: 'sale',
            quantity_change: -item.quantity,
            reference_id: sale.id,
            reference_type: 'sale',
            notes: `Sale ${sale.sale_number}`,
            created_by: user.id
          })
      }

      toast.success(`Sale completed successfully! Total: ${formatCurrency(cartTotal)}`)

      // Clear cart
      setCart([])

      // Navigate back to sales list after a short delay
      setTimeout(() => {
        router.push('/dashboard/sales')
      }, 2000)

    } catch (error) {
      console.error('Sale processing error:', error)
      toast.error('Failed to process sale')
    } finally {
      setProcessing(false)
    }
  }

  return (
    <div className="h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button variant="outline" onClick={() => router.back()}>
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">Scan & Sell</h1>
              <p className="text-gray-600">Scan products and process sales quickly</p>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            <Badge variant="outline" className="text-blue-600">
              <ShoppingCart className="h-3 w-3 mr-1" />
              {cart.length} items
            </Badge>
            <Badge variant="outline" className="text-green-600">
              Total: {formatCurrency(cartTotal)}
            </Badge>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex h-[calc(100vh-120px)]">
        {/* Scanner Area */}
        <div className="flex-1 p-6 overflow-y-auto">
          <ProductScanner
            onProductSelect={handleProductSelect}
            className="max-w-4xl mx-auto"
          />
        </div>

        {/* Cart Sidebar */}
        <div className="w-96 bg-white border-l">
          <div className="p-6 h-full flex flex-col">
            {/* Cart Header */}
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold">Shopping Cart</h2>
              <Badge variant="outline">
                {cart.length} {cart.length === 1 ? 'item' : 'items'}
              </Badge>
            </div>

            {/* Cart Items */}
            <div className="flex-1 overflow-y-auto mb-4">
              {cart.length === 0 ? (
                <div className="text-center text-gray-500 mt-8">
                  <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>Cart is empty</p>
                  <p className="text-sm">Scan products to add them here</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.id} className="border rounded-lg p-3">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <h4 className="font-medium text-sm">{item.name}</h4>
                          <p className="text-xs text-gray-500">{item.sku}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFromCart(item.id)}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                            className="h-6 w-6 p-0"
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-8 text-center text-sm">{item.quantity}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                            className="h-6 w-6 p-0"
                            disabled={item.quantity >= item.stock}
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        <div className="text-right">
                          <p className="text-xs text-gray-500">
                            {formatCurrency(item.price)} each
                          </p>
                          <p className="font-medium">
                            {formatCurrency(item.total)}
                          </p>
                        </div>
                      </div>
                      <div className="text-xs text-gray-400 mt-1">
                        Available: {item.stock}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Cart Summary */}
            {cart.length > 0 && (
              <div className="border-t pt-4 space-y-4">
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span>Subtotal:</span>
                    <span>{formatCurrency(cartSubtotal)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>VAT (16%):</span>
                    <span>{formatCurrency(cartTax)}</span>
                  </div>
                  <div className="flex justify-between font-bold text-lg border-t pt-2">
                    <span>Total:</span>
                    <span>{formatCurrency(cartTotal)}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  <Button 
                    className="w-full bg-green-600 hover:bg-green-700"
                    size="lg"
                    onClick={processSale}
                    disabled={processing}
                  >
                    {processing ? (
                      <>
                        <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                        Processing...
                      </>
                    ) : (
                      <>
                        <Receipt className="h-4 w-4 mr-2" />
                        Complete Sale - {formatCurrency(cartTotal)}
                      </>
                    )}
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => setCart([])}
                    disabled={processing}
                  >
                    Clear Cart
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}