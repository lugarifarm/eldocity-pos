// FILE: src/components/barcode/ProductScanner.tsx
// PRODUCT SCANNER COMPONENT - COMPLETE FILE WITH FIXED BADGE VARIANTS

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
  Camera,
  X,
  AlertCircle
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

interface ProductScannerProps {
  onProductSelect: (product: ProductWithCategory) => void
  onClose?: () => void
  className?: string
}

export function ProductScanner({ onProductSelect, onClose, className }: ProductScannerProps) {
  const [scanInput, setScanInput] = useState('')
  const [searchResults, setSearchResults] = useState<ProductWithCategory[]>([])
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
      const products: ProductWithCategory[] = ((data || []) as unknown as any[]).map((product: any) => ({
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
      
      setSearchResults(products)
      
      // If exact barcode match found, auto-select product
      const exactMatch = products.find(product => product.barcode === query)
      if (exactMatch && products.length === 1) {
        handleProductSelect(exactMatch)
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

  // Handle product selection
  const handleProductSelect = (product: ProductWithCategory) => {
    if (product.current_stock <= 0) {
      toast.error('Product is out of stock')
      return
    }

    onProductSelect(product)
    setScanInput('')
    setSearchResults([])
    
    if (onClose) {
      onClose()
    }
  }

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
    <div className={`bg-white rounded-lg shadow-lg ${className}`}>
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b">
        <div className="flex items-center gap-2">
          <Scan className="h-5 w-5" />
          <h2 className="text-lg font-semibold">Product Scanner</h2>
        </div>
        {onClose && (
          <Button variant="ghost" size="sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </Button>
        )}
      </div>

      {/* Scanner Input */}
      <div className="p-4 border-b">
        <div className="flex space-x-2">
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
            variant="outline"
          >
            <Search className="h-4 w-4" />
          </Button>
          <Button
            onClick={cameraActive ? stopCamera : startCamera}
            variant={cameraActive ? "destructive" : "outline"}
          >
            {cameraActive ? (
              <X className="h-4 w-4" />
            ) : (
              <Camera className="h-4 w-4" />
            )}
          </Button>
        </div>

        {/* Camera Preview Area */}
        {cameraActive && (
          <div className="mt-4 bg-gray-200 rounded-lg h-48 flex items-center justify-center">
            <div className="text-center">
              <Camera className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">Camera preview would appear here</p>
              <p className="text-sm text-gray-500">Point camera at barcode to scan</p>
            </div>
          </div>
        )}
      </div>

      {/* Search Results */}
      <div className="max-h-96 overflow-y-auto">
        {loading && (
          <div className="p-4 text-center">
            <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600 mx-auto"></div>
            <p className="text-sm text-gray-500 mt-2">Searching products...</p>
          </div>
        )}

        {searchResults.length > 0 && (
          <div className="p-4">
            <h3 className="text-sm font-medium text-gray-700 mb-3">
              Search Results ({searchResults.length})
            </h3>
            <div className="space-y-2">
              {searchResults.map((product) => (
                <div
                  key={product.id}
                  className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50 cursor-pointer transition-colors"
                  onClick={() => handleProductSelect(product)}
                >
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h4 className="font-medium text-sm">{product.name}</h4>
                      {getStockStatusBadge(product)}
                    </div>
                    <div className="text-xs text-gray-600 space-y-1">
                      <p>SKU: {product.sku}</p>
                      {product.barcode && <p>Barcode: {product.barcode}</p>}
                      {product.category && (
                        <p>Category: {product.category.name}</p>
                      )}
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">
                      {formatCurrency(product.selling_price)}
                    </p>
                    <p className="text-xs text-gray-500">
                      Stock: {product.current_stock}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {scanInput && searchResults.length === 0 && !loading && (
          <div className="p-8 text-center">
            <AlertCircle className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">No products found for "{scanInput}"</p>
            <p className="text-sm text-gray-400 mt-2">
              Try scanning a barcode or entering a different search term
            </p>
          </div>
        )}

        {!scanInput && searchResults.length === 0 && !loading && (
          <div className="p-8 text-center">
            <Package className="h-12 w-12 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500">Start typing to search for products</p>
            <p className="text-sm text-gray-400 mt-2">
              Enter barcode, SKU, or product name
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

export default ProductScanner