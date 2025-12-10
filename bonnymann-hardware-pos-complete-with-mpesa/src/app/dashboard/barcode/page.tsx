// FILE: src/app/dashboard/barcode/page.tsx  
// ENHANCED BARCODE SCANNER PAGE WITH CAMERA INTEGRATION

'use client'

import { useState, useEffect, useRef } from 'react'
import { Scan, Search, Package, AlertTriangle, CheckCircle, X, Camera, Keyboard } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { CameraScanner } from '@/components/barcode/camera-scanner'
import { formatCurrency } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { toast } from 'react-hot-toast'

interface Product {
  id: string
  name: string
  description: string | null
  sku: string
  barcode: string | null
  category_id: string | null
  supplier_id: string | null
  cost_price: number
  selling_price: number
  current_stock: number
  minimum_stock: number
  maximum_stock: number | null
  unit: string
  is_active: boolean
  created_at: string
  updated_at: string
}

export default function BarcodePage() {
  const [products, setProducts] = useState<Product[]>([])
  const [currentProduct, setCurrentProduct] = useState<Product | null>(null)
  const [scanInput, setScanInput] = useState('')
  const [searchTerm, setSearchTerm] = useState('')
  const [isScanning, setIsScanning] = useState(false)
  const [showCameraScanner, setShowCameraScanner] = useState(false)
  const [scanHistory, setScanHistory] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [scanMode, setScanMode] = useState<'camera' | 'keyboard'>('camera')
  const scanInputRef = useRef<HTMLInputElement>(null)

  const supabase = createClient()

  useEffect(() => {
    fetchProducts()
  }, [])

  useEffect(() => {
    // Auto-focus scan input when keyboard scanning mode is active
    if (isScanning && scanMode === 'keyboard' && scanInputRef.current) {
      scanInputRef.current.focus()
    }
  }, [isScanning, scanMode])

  const fetchProducts = async () => {
    try {
      setLoading(true)
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (error) {
        throw error
      }

      setProducts(data || [])
    } catch (err: any) {
      console.error('Error fetching products:', err)
      setError('Failed to load products: ' + err.message)
    } finally {
      setLoading(false)
    }
  }

  const handleScan = async (scannedCode: string) => {
    if (!scannedCode.trim()) return

    try {
      // First try to find by barcode
      let product = products.find(p => p.barcode === scannedCode)
      
      // If not found by barcode, try by SKU
      if (!product) {
        product = products.find(p => p.sku === scannedCode)
      }

      if (product) {
        setCurrentProduct(product)
        setScanHistory(prev => {
          const newHistory = [product!, ...prev.filter(p => p.id !== product!.id)]
          return newHistory.slice(0, 10) // Keep only last 10 scans
        })
        setScanInput('')
        
        // Show success feedback
        toast.success(`Product found: ${product.name}`)
        
        if (scanInputRef.current) {
          scanInputRef.current.style.borderColor = '#10B981'
          setTimeout(() => {
            if (scanInputRef.current) {
              scanInputRef.current.style.borderColor = ''
            }
          }, 1000)
        }
      } else {
        // Product not found
        const errorMsg = `Product not found: ${scannedCode}`
        setError(errorMsg)
        toast.error(errorMsg)
        setScanInput('')
        
        // Show error feedback
        if (scanInputRef.current) {
          scanInputRef.current.style.borderColor = '#EF4444'
          setTimeout(() => {
            if (scanInputRef.current) {
              scanInputRef.current.style.borderColor = ''
            }
          }, 1000)
        }
        
        // Clear error after 3 seconds
        setTimeout(() => setError(null), 3000)
      }
    } catch (err: any) {
      console.error('Error during scan:', err)
      setError('Scan error: ' + err.message)
    }
  }

  const handleCameraScan = (scannedCode: string) => {
    handleScan(scannedCode)
    setShowCameraScanner(false)
  }

  const handleScanInputSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    handleScan(scanInput)
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      handleScan(scanInput)
    }
  }

  const toggleScanning = () => {
    if (scanMode === 'camera') {
      setShowCameraScanner(!showCameraScanner)
    } else {
      setIsScanning(!isScanning)
    }
    setScanInput('')
    setError(null)
  }

  const clearCurrentProduct = () => {
    setCurrentProduct(null)
  }

  const getStockStatusColor = (current: number, min: number) => {
    if (current === 0) return 'text-red-600'
    if (current <= min) return 'text-yellow-600'
    return 'text-green-600'
  }

  const getStockStatusText = (current: number, min: number) => {
    if (current === 0) return 'Out of Stock'
    if (current <= min) return 'Low Stock'
    return 'In Stock'
  }

  // Filter products for search
  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchTerm.toLowerCase()) ||
    (product.barcode && product.barcode.toLowerCase().includes(searchTerm.toLowerCase()))
  )

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading products...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Barcode Scanner</h1>
            <p className="text-gray-600">Scan products using camera or keyboard input</p>
          </div>
          <div className="flex items-center space-x-4">
            {/* Scan Mode Toggle */}
            <div className="flex bg-gray-100 rounded-lg p-1">
              <Button
                variant={scanMode === 'camera' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setScanMode('camera')}
                className="text-xs"
              >
                <Camera className="w-4 h-4 mr-1" />
                Camera
              </Button>
              <Button
                variant={scanMode === 'keyboard' ? 'default' : 'ghost'}
                size="sm"
                onClick={() => setScanMode('keyboard')}
                className="text-xs"
              >
                <Keyboard className="w-4 h-4 mr-1" />
                Keyboard
              </Button>
            </div>

            {/* Scan Button */}
            <Button
              onClick={toggleScanning}
              className={`${
                (isScanning || showCameraScanner)
                  ? 'bg-red-600 hover:bg-red-700'
                  : 'bg-blue-600 hover:bg-blue-700'
              }`}
            >
              <Scan className="w-5 h-5 mr-2" />
              {(isScanning || showCameraScanner) ? 'Stop Scanning' : 'Start Scanning'}
            </Button>
          </div>
        </div>

        {/* Error Alert */}
        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-center space-x-3">
            <AlertTriangle className="w-5 h-5 text-red-600 flex-shrink-0" />
            <p className="text-red-800 flex-1">{error}</p>
            <Button
              variant="ghost"
              size="sm"
              onClick={() => setError(null)}
              className="text-red-600 hover:text-red-800 p-1"
            >
              <X className="w-4 h-4" />
            </Button>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Scanning Section */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Scan className="w-5 h-5 mr-2" />
                Scanner Input
                <Badge variant="outline" className="ml-2">
                  {scanMode === 'camera' ? 'Camera Mode' : 'Keyboard Mode'}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {scanMode === 'keyboard' ? (
                // Keyboard Input Mode
                <>
                  {isScanning ? (
                    <form onSubmit={handleScanInputSubmit} className="space-y-4">
                      <div>
                        <label htmlFor="scanInput" className="block text-sm font-medium text-gray-700 mb-2">
                          Scan or Type Barcode/SKU
                        </label>
                        <Input
                          ref={scanInputRef}
                          id="scanInput"
                          type="text"
                          value={scanInput}
                          onChange={(e) => setScanInput(e.target.value)}
                          onKeyPress={handleKeyPress}
                          className="text-lg"
                          placeholder="Scan barcode or enter SKU..."
                          autoComplete="off"
                        />
                      </div>
                      <Button
                        type="submit"
                        disabled={!scanInput.trim()}
                        className="w-full"
                        size="lg"
                      >
                        Search Product
                      </Button>
                    </form>
                  ) : (
                    <div className="text-center py-8">
                      <Keyboard className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                      <p className="text-gray-600">Click "Start Scanning" to use keyboard input</p>
                    </div>
                  )}
                </>
              ) : (
                // Camera Mode
                <div className="text-center py-8">
                  <Camera className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600 mb-4">
                    {showCameraScanner ? 'Camera scanner is active' : 'Click "Start Scanning" to use camera'}
                  </p>
                  <p className="text-sm text-gray-500">
                    Camera mode works on mobile devices and computers with cameras
                  </p>
                </div>
              )}

              {/* Scan History */}
              {scanHistory.length > 0 && (
                <div>
                  <h3 className="text-lg font-medium mb-4">Recent Scans</h3>
                  <div className="space-y-2">
                    {scanHistory.slice(0, 5).map((product) => (
                      <div
                        key={product.id}
                        onClick={() => setCurrentProduct(product)}
                        className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 cursor-pointer transition-colors"
                      >
                        <div>
                          <p className="font-medium text-sm">{product.name}</p>
                          <p className="text-xs text-gray-500">SKU: {product.sku}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm font-medium">{formatCurrency(product.selling_price)}</p>
                          <p className={`text-xs ${getStockStatusColor(product.current_stock, product.minimum_stock)}`}>
                            {product.current_stock} in stock
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Product Details Section */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center">
                  <Package className="w-5 h-5 mr-2" />
                  Product Details
                </CardTitle>
                {currentProduct && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={clearCurrentProduct}
                  >
                    <X className="w-4 h-4" />
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {currentProduct ? (
                <div className="space-y-6">
                  {/* Basic Info */}
                  <div>
                    <h3 className="text-2xl font-bold text-gray-900 mb-2">{currentProduct.name}</h3>
                    {currentProduct.description && (
                      <p className="text-gray-600 mb-4">{currentProduct.description}</p>
                    )}
                  </div>

                  {/* Status Badge */}
                  <div className="flex items-center space-x-3">
                    <Badge
                      variant={currentProduct.current_stock === 0 ? "destructive" : 
                              currentProduct.current_stock <= currentProduct.minimum_stock ? "secondary" : "default"}
                      className="flex items-center space-x-1"
                    >
                      {currentProduct.current_stock === 0 ? (
                        <AlertTriangle className="w-4 h-4" />
                      ) : (
                        <CheckCircle className="w-4 h-4" />
                      )}
                      <span>{getStockStatusText(currentProduct.current_stock, currentProduct.minimum_stock)}</span>
                    </Badge>
                  </div>

                  {/* Product Info Grid */}
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-gray-600">SKU</p>
                        <p className="font-medium">{currentProduct.sku}</p>
                      </div>
                      
                      <div>
                        <p className="text-xs text-gray-600">Barcode</p>
                        <p className="font-medium">{currentProduct.barcode || 'Not set'}</p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-600">Unit</p>
                        <p className="font-medium">{currentProduct.unit}</p>
                      </div>
                    </div>

                    <div className="space-y-4">
                      <div>
                        <p className="text-xs text-gray-600">Cost Price</p>
                        <p className="font-medium">{formatCurrency(currentProduct.cost_price)}</p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-600">Selling Price</p>
                        <p className="font-medium text-lg text-blue-600">{formatCurrency(currentProduct.selling_price)}</p>
                      </div>

                      <div>
                        <p className="text-xs text-gray-600">Current Stock</p>
                        <p className={`font-bold text-lg ${getStockStatusColor(currentProduct.current_stock, currentProduct.minimum_stock)}`}>
                          {currentProduct.current_stock}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Action Buttons */}
                  <div className="flex space-x-3 pt-4">
                    <Button className="flex-1" size="lg">
                      Add to Sale
                    </Button>
                    <Button variant="outline" className="flex-1" size="lg">
                      Edit Product
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="text-center py-12">
                  <Package className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Scan a barcode to view product details</p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Product Search/Browse Section */}
        <Card className="mt-8">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Search className="w-5 h-5 mr-2" />
              Browse Products
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="mb-6">
              <Input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full"
                placeholder="Search products by name, SKU, or barcode..."
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
              {filteredProducts.slice(0, 12).map((product) => (
                <div
                  key={product.id}
                  onClick={() => setCurrentProduct(product)}
                  className="border border-gray-200 rounded-lg p-4 hover:shadow-md cursor-pointer transition-shadow"
                >
                  <h3 className="font-medium text-gray-900 mb-1 truncate">{product.name}</h3>
                  <p className="text-sm text-gray-500 mb-2">SKU: {product.sku}</p>
                  <div className="flex items-center justify-between">
                    <p className="font-semibold text-blue-600">{formatCurrency(product.selling_price)}</p>
                    <span className={`text-xs font-medium ${getStockStatusColor(product.current_stock, product.minimum_stock)}`}>
                      {product.current_stock} in stock
                    </span>
                  </div>
                </div>
              ))}
            </div>

            {filteredProducts.length === 0 && searchTerm && (
              <div className="text-center py-8">
                <p className="text-gray-600">No products found matching "{searchTerm}"</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Camera Scanner Modal */}
      <CameraScanner
        isOpen={showCameraScanner}
        onScan={handleCameraScan}
        onClose={() => setShowCameraScanner(false)}
        onError={(error) => {
          setError(error)
          toast.error(error)
        }}
      />
    </div>
  )
}