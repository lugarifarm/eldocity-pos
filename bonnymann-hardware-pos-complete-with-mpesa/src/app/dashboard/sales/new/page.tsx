// FILE: src/app/dashboard/sales/new/page.tsx
// ENHANCED SALES PAGE WITH INTEGRATED PAYMENT AND TENANT SUPPORT - COMPLETE FIXED

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { 
  ShoppingCart, 
  Plus, 
  Minus, 
  Trash2, 
  Search,
  User,
  UserPlus,
  Package,
  Calculator,
  ArrowLeft,
  CheckCircle
} from 'lucide-react'
import { formatCurrency, calculateVATInclusiveTotals } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import SalesWithPayment from '@/components/sales/sales-with-payment'

interface Product {
  id: string
  name: string
  sku: string
  selling_price: number
  current_stock: number
  category_id?: string | null
  description?: string | null
}

interface CartItem {
  id: string
  name: string
  sku: string
  price: number
  quantity: number
  total: number
  available_stock: number
}

interface Customer {
  id: string
  name: string
  phone?: string | null
  email?: string | null
  address?: string | null
}

export default function NewSalePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [customers, setCustomers] = useState<Customer[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [cart, setCart] = useState<CartItem[]>([])
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [discount, setDiscount] = useState(0)
  const [showPayment, setShowPayment] = useState(false)
  
  const router = useRouter()
  const supabase = createClient()
  const taxRate = 16 // 16% VAT

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)

      // Load products
      const { data: productsData, error: productsError } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (productsError) throw productsError

      // Load customers
      const { data: customersData, error: customersError } = await supabase
        .from('customers')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (customersError) throw customersError

      setProducts(productsData || [])
      setCustomers(customersData || [])
    } catch (error) {
      console.error('Error loading data:', error)
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const addToCart = (product: Product) => {
    const existingItem = cart.find(item => item.id === product.id)

    if (existingItem) {
      if (existingItem.quantity >= product.current_stock) {
        toast.error('Not enough stock available')
        return
      }
      updateQuantity(product.id, existingItem.quantity + 1)
    } else {
      if (product.current_stock < 1) {
        toast.error('Product out of stock')
        return
      }
      const newItem: CartItem = {
        id: product.id,
        name: product.name,
        sku: product.sku,
        price: product.selling_price,
        quantity: 1,
        total: product.selling_price,
        available_stock: product.current_stock
      }
      setCart([...cart, newItem])
      toast.success(`${product.name} added to cart`)
    }
  }

  const updateQuantity = (productId: string, newQuantity: number) => {
    setCart(cart.map(item => {
      if (item.id === productId) {
        if (newQuantity > item.available_stock) {
          toast.error('Not enough stock available')
          return item
        }
        if (newQuantity < 1) {
          return item
        }
        return {
          ...item,
          quantity: newQuantity,
          total: item.price * newQuantity
        }
      }
      return item
    }))
  }

  const removeFromCart = (productId: string) => {
    setCart(cart.filter(item => item.id !== productId))
    toast.success('Item removed from cart')
  }

  const clearCart = () => {
    setCart([])
    setSelectedCustomer(null)
    setDiscount(0)
    toast.success('Cart cleared')
  }

  const handleSaleComplete = () => {
    clearCart()
    setShowPayment(false)
    toast.success('Sale completed successfully!')
    router.push('/dashboard/sales')
  }

  const handleBackFromPayment = () => {
    setShowPayment(false)
  }

  // Calculate totals using VAT-inclusive pricing
  // All cart item totals are VAT-inclusive, so we need to extract VAT
  const totals = calculateVATInclusiveTotals(
    cart.map(item => ({ line_total: item.total })),
    taxRate,
    discount
  )
  const { subtotal, discount_amount: discountAmount, tax_amount: taxAmount, total_amount: total } = totals

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchQuery.toLowerCase())
  )

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-green-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Loading...</p>
        </div>
      </div>
    )
  }

  // Show payment component if showPayment is true
  if (showPayment) {
    return (
      <div className="container mx-auto p-4 max-w-4xl">
        <div className="flex items-center gap-4 mb-6">
          <Button
            variant="outline"
            onClick={handleBackFromPayment}
            className="flex items-center gap-2"
          >
            <ArrowLeft className="h-4 w-4" />
            Back to Cart
          </Button>
          <h1 className="text-2xl font-bold">Complete Payment</h1>
        </div>

        <SalesWithPayment
          cart={cart}
          customer={selectedCustomer}
          discount={discount}
          taxRate={taxRate}
          onSaleComplete={handleSaleComplete}
        />
      </div>
    )
  }

  return (
    <div className="container mx-auto p-4 max-w-7xl">
      <div className="flex items-center justify-between mb-6">
        <h1 className="text-3xl font-bold">New Sale</h1>
        <Button
          variant="outline"
          onClick={() => router.push('/dashboard/sales')}
          className="flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Sales
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Products Section */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Package className="h-5 w-5" />
                Products
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Search */}
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  type="text"
                  placeholder="Search products by name or SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Products Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-96 overflow-y-auto">
                {filteredProducts.length === 0 ? (
                  <div className="col-span-2 text-center py-8 text-gray-500">
                    {searchQuery ? 'No products found' : 'No products available'}
                  </div>
                ) : (
                  filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className="p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                      onClick={() => addToCart(product)}
                    >
                      <div className="flex justify-between items-start">
                        <div className="flex-1">
                          <h4 className="font-medium">{product.name}</h4>
                          <p className="text-sm text-gray-600">{product.sku}</p>
                          <p className="text-lg font-bold text-green-600 mt-1">
                            {formatCurrency(product.selling_price)}
                          </p>
                        </div>
                        <Badge
                          variant={product.current_stock > 10 ? "default" : "destructive"}
                          className="ml-2"
                        >
                          {product.current_stock} in stock
                        </Badge>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Cart Section */}
        <div className="space-y-6">
          {/* Customer Selection */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Customer
              </CardTitle>
            </CardHeader>
            <CardContent>
              <select
                className="w-full p-2 border rounded-lg"
                value={selectedCustomer?.id || ''}
                onChange={(e) => {
                  const customer = customers.find(c => c.id === e.target.value)
                  setSelectedCustomer(customer || null)
                }}
              >
                <option value="">Walk-in Customer</option>
                {customers.map((customer) => (
                  <option key={customer.id} value={customer.id}>
                    {customer.name}
                  </option>
                ))}
              </select>
              
              {selectedCustomer && (
                <div className="mt-3 p-3 bg-gray-50 rounded-lg">
                  <p className="text-sm text-gray-600">
                    <strong>Phone:</strong> {selectedCustomer.phone || 'N/A'}
                  </p>
                  <p className="text-sm text-gray-600">
                    <strong>Email:</strong> {selectedCustomer.email || 'N/A'}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Cart Items */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <ShoppingCart className="h-5 w-5" />
                  Cart ({cart.length})
                </span>
                {cart.length > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearCart}
                    className="text-red-600 hover:text-red-700"
                  >
                    Clear
                  </Button>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent>
              {cart.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <ShoppingCart className="h-12 w-12 mx-auto mb-2 opacity-50" />
                  <p>Cart is empty</p>
                  <p className="text-sm">Add products to get started</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map((item) => (
                    <div key={item.id} className="p-3 border rounded-lg">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <h5 className="font-medium text-sm">{item.name}</h5>
                          <p className="text-xs text-gray-600">{item.sku}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFromCart(item.id)}
                          className="text-red-600 hover:text-red-700 h-6 w-6 p-0"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="h-7 w-7 p-0"
                          >
                            <Minus className="h-3 w-3" />
                          </Button>
                          <span className="w-12 text-center font-medium">
                            {item.quantity}
                          </span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="h-7 w-7 p-0"
                          >
                            <Plus className="h-3 w-3" />
                          </Button>
                        </div>
                        <span className="font-bold text-green-600">
                          {formatCurrency(item.total)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Summary */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Calculator className="h-5 w-5" />
                Summary
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Subtotal:</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>

                <div className="flex justify-between items-center">
                  <span className="text-sm">Discount:</span>
                  <div className="flex items-center gap-2">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={discount}
                      onChange={(e) => setDiscount(Number(e.target.value))}
                      className="w-16 h-8 text-sm"
                    />
                    <span className="text-sm">%</span>
                  </div>
                </div>

                {discount > 0 && (
                  <div className="flex justify-between text-sm text-green-600">
                    <span>Discount ({discount}%):</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}

                <div className="flex justify-between text-sm">
                  <span>Tax ({taxRate}%):</span>
                  <span className="font-medium">{formatCurrency(taxAmount)}</span>
                </div>

                <div className="border-t pt-2 flex justify-between">
                  <span className="font-bold">Total:</span>
                  <span className="font-bold text-lg text-green-600">
                    {formatCurrency(total)}
                  </span>
                </div>
              </div>

              <Button
                onClick={() => setShowPayment(true)}
                disabled={cart.length === 0}
                className="w-full bg-green-600 hover:bg-green-700"
                size="lg"
              >
                <CheckCircle className="h-5 w-5 mr-2" />
                Proceed to Payment
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
