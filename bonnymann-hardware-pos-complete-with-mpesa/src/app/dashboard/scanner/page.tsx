// FILE: src/app/dashboard/scanner/page.tsx
// BARCODE SCANNER PAGE - COMPLETE FILE WITH FIXED BADGE VARIANTS

'use client'

import { useState, useEffect, useRef } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { 
  Search, 
  Scan, 
  Package, 
  Plus, 
  Minus,
  ShoppingCart,
  Eye,
  Camera,
  X
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'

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

export default function ScannerPage() {
  const [scanInput, setScanInput] = useState('')
  const [searchResults, setSearchResults] = useState<ProductWithCategory[]>([])
  const [cart, setCart] = useState<CartItem[]>([])
  const [loading, setLoading] = useState(false)
  const [cameraActive, setCameraActive] = useState(false)
  const scanInputRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  // Focus on scan input when component mounts
  useEffect(() => {
    if (scanInputRef.current) {
      scanInputRef.current.focus()
    }
  }, [])

  // Search products by barcode or SKU
  const searchProducts = async (query: string) => {
    if (!query.trim()) {
      setSearchResults([])
      return
    }

    setLoading(true)
    try {
      const { data, error } = await supabase
        .from('products')
        .select(`
          id,
          name,
          sku,
          barcode,
          selling_price,
          current_stock,
          minimum_stock,
          description,
          category:categories(name)
        `)
        .or(`barcode.eq.${query},sku.ilike.%${query}%,name.ilike.%${query}%`)
        .eq('is_active', true)
        .order('name')

      if (error) throw error

      // Transform data to match ProductWithCategory interface
      const transformedData: ProductWithCategory[] = ((data || []) as unknown as any[]).map((product: any) => ({
        id: product.id,
        name: product.name,
        sku: product.sku,
        barcode: product.barcode,
        selling_price: product.selling_price,
        current_stock: product.current_stock,
        minimum_stock: product.minimum_stock,
        description: product.description,
        category: Array.isArray(product.category) && product.category.length > 0
          ? { name: product.category[0].name }
          : null
      }))

      setSearchResults(transformedData)
      
      // If exact barcode match found, auto-add to cart
      const exactMatch = transformedData.find((product) => product.barcode === query)
      if (exactMatch && transformedData.length === 1) {
        addToCart(exactMatch)
        setScanInput('')
        setSearchResults([])
      }

    } catch (error) {
      console.error('Search error:', error)
      toast.error('Failed to search products')
    } finally {
      setLoading(false)
    }
  }

  // Handle scan input change
  const handleScanInputChange = (value: string) => {
    setScanInput(value)
    
    // Auto-search when input length is reasonable for barcode
    if (value.length >= 3) {
      searchProducts(value)
    } else {
      setSearchResults([])
    }
  }

  // Handle Enter key press for manual search
  const handleScanInputKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      searchProducts(scanInput)
    }
  }

  // Add product to cart
  const addToCart = (product: ProductWithCategory) => {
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

  // Mock camera scanner (you can integrate a real barcode scanning library here)
  const startCamera = () => {
    setCameraActive(true)
    // In a real implementation, you'd start the camera and barcode detection here
    toast('Camera scanner would start here. For now, use manual input.', {
      icon: '📷'
    })
    
    // Auto-close camera after 10 seconds for demo
    setTimeout(() => {
      setCameraActive(false)
    }, 10000)
  }

  const stopCamera = () => {
    setCameraActive(false)
  }

  // Get stock status badge with fixed variants
  const getStockStatusBadge = (product: ProductWithCategory) => {
    if (product.current_stock === 0) {
      return <Badge variant="destructive">Out of Stock</Badge>
    } else if (product.current_stock <= product.minimum_stock) {
      return <Badge variant="secondary" className="bg-yellow-100 text-yellow-800">Low Stock</Badge>
    } else {
      return <Badge variant="default" className="bg-green-100 text-green-800">In Stock</Badge>
    }
  }

  return (
    <div className="h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Barcode Scanner</h1>
            <p className="text-gray-600">Scan or search products to add to cart</p>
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
        <div className="flex-1 p-6">
          {/* Scanner Input */}
          <Card className="mb-6">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Scan className="h-5 w-5" />
                Product Scanner
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex space-x-4">
                <div className="flex-1">
                  <Input
                    ref={scanInputRef}
                    placeholder="Scan barcode or enter SKU/product name..."
                    value={scanInput}
                    onChange={(e) => handleScanInputChange(e.target.value)}
                    onKeyPress={handleScanInputKeyPress}
                    className="text-lg py-3"
                  />
                </div>
                <Button
                  onClick={() => searchProducts(scanInput)}
                  disabled={loading}
                  className="px-6"
                >
                  <Search className="h-4 w-4 mr-2" />
                  Search
                </Button>
                <Button
                  onClick={cameraActive ? stopCamera : startCamera}
                  variant={cameraActive ? "destructive" : "outline"}
                  className="px-6"
                >
                  {cameraActive ? (
                    <>
                      <X className="h-4 w-4 mr-2" />
                      Stop
                    </>
                  ) : (
                    <>
                      <Camera className="h-4 w-4 mr-2" />
                      Camera
                    </>
                  )}
                </Button>
              </div>

              {/* Camera Preview Area */}
              {cameraActive && (
                <div className="bg-gray-200 rounded-lg h-64 flex items-center justify-center">
                  <div className="text-center">
                    <Camera className="h-12 w-12 text-gray-400 mx-auto mb-4" />
                    <p className="text-gray-600">Camera preview would appear here</p>
                    <p className="text-sm text-gray-500">Point camera at barcode to scan</p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Search Results */}
          {searchResults.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Package className="h-5 w-5" />
                  Search Results ({searchResults.length})
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3 max-h-96 overflow-y-auto">
                  {searchResults.map((product) => (
                    <div
                      key={product.id}
                      className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="font-medium">{product.name}</h3>
                          {getStockStatusBadge(product)}
                        </div>
                        <div className="text-sm text-gray-600 space-y-1">
                          <p>SKU: {product.sku}</p>
                          {product.barcode && <p>Barcode: {product.barcode}</p>}
                          {product.description && <p>{product.description}</p>}
                          {product.category && (
                            <p>Category: {product.category.name}</p>
                          )}
                        </div>
                      </div>
                      <div className="text-right space-y-2">
                        <div>
                          <p className="text-lg font-bold text-green-600">
                            {formatCurrency(product.selling_price)}
                          </p>
                          <p className="text-sm text-gray-500">
                            Stock: {product.current_stock}
                          </p>
                        </div>
                        <Button
                          onClick={() => addToCart(product)}
                          disabled={product.current_stock <= 0}
                          size="sm"
                        >
                          <Plus className="h-3 w-3 mr-1" />
                          Add to Cart
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          )}

          {/* No Results */}
          {scanInput && searchResults.length === 0 && !loading && (
            <Card>
              <CardContent className="text-center py-8">
                <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
                <p className="text-gray-500">No products found for "{scanInput}"</p>
                <p className="text-sm text-gray-400 mt-2">
                  Try scanning a barcode or entering a different search term
                </p>
              </CardContent>
            </Card>
          )}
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
                          <X className="h-3 w-3" />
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
                    onClick={() => {
                      // Navigate to checkout or process sale
                      toast.success('Proceeding to checkout...')
                      // You can navigate to your sales page here
                      // router.push('/dashboard/sales/new')
                    }}
                  >
                    <ShoppingCart className="h-4 w-4 mr-2" />
                    Proceed to Checkout
                  </Button>
                  
                  <Button 
                    variant="outline" 
                    className="w-full"
                    onClick={() => setCart([])}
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