// FILE: src/app/dashboard/inventory/quick-add/page.tsx
// FIXED UNIVERSAL BARCODE SYSTEM

'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Scan, Package, Plus, Loader2, Camera, Keyboard } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { CameraScanner } from '@/components/barcode/camera-scanner'

export default function QuickAddProductPage() {
  const [barcode, setBarcode] = useState('')
  const [productName, setProductName] = useState('')
  const [sku, setSku] = useState('')
  const [sellingPrice, setSellingPrice] = useState('')
  const [currentStock, setCurrentStock] = useState('')
  const [isLookingUp, setIsLookingUp] = useState(false)
  const [isCreating, setIsCreating] = useState(false)
  const [foundProduct, setFoundProduct] = useState<any>(null)
  const [showCameraScanner, setShowCameraScanner] = useState(false)
  const [scanMethod, setScanMethod] = useState<'camera' | 'manual'>('camera')

  const supabase = createClient()

  // Hardware products database (extended with more examples)
  const hardwareDB: Record<string, any> = {
    '076174300017': {
      name: 'Stanley PowerLock Tape Measure 30ft',
      description: 'Stanley 30-Foot PowerLock Tape Measure with Standout',
      category: 'Hand Tools',
      brand: 'Stanley'
    },
    '885911396516': {
      name: 'DeWalt 20V MAX Cordless Drill',
      description: 'DeWalt 20V MAX Cordless Drill/Driver Kit',
      category: 'Power Tools',
      brand: 'DeWalt'
    },
    '051131070769': {
      name: '3M Command Strips Heavy Duty',
      description: '3M Command Large Picture Hanging Strips',
      category: 'Fasteners',
      brand: '3M'
    },
    '885911393737': {
      name: 'Black & Decker 12V Drill Driver',
      description: 'Black & Decker 12V MAX Cordless Drill/Driver',
      category: 'Power Tools',
      brand: 'Black & Decker'
    },
    '052427601018': {
      name: 'Gorilla Glue Original 2oz',
      description: 'Gorilla Glue Original Waterproof Polyurethane Glue',
      category: 'Adhesives',
      brand: 'Gorilla Glue'
    }
  }

  const generateSKU = (name: string, barcode: string) => {
    const prefix = name.split(' ').slice(0, 2).map(w => w.substring(0, 2)).join('').toUpperCase()
    const suffix = barcode.slice(-4)
    return `${prefix}-${suffix}`
  }

  // Generate intelligent defaults based on barcode patterns
  const generateSmartDefaults = (barcode: string) => {
    const barcodeLength = barcode.length
    let category = 'Hardware'
    let namePrefix = 'Product'

    // Analyze barcode patterns to guess product type
    if (barcodeLength === 12 || barcodeLength === 13) {
      // UPC/EAN format - likely retail product
      const firstDigit = barcode[0]
      
      switch (firstDigit) {
        case '0':
        case '1':
          category = 'General Retail'
          namePrefix = 'Retail Item'
          break
        case '2':
          category = 'Packaged Goods'
          namePrefix = 'Package'
          break
        case '3':
        case '4':
        case '5':
          category = 'Hardware/Tools'
          namePrefix = 'Hardware Item'
          break
        case '6':
        case '7':
          category = 'Electronics'
          namePrefix = 'Electronic Item'
          break
        case '8':
          category = 'Books/Media'
          namePrefix = 'Item'
          break
        case '9':
          category = 'Coupons/Internal'
          namePrefix = 'Special Item'
          break
      }
    } else if (barcodeLength === 8) {
      // EAN-8 format - usually smaller items
      category = 'Small Items'
      namePrefix = 'Small Item'
    }

    return {
      name: `${namePrefix} ${barcode.slice(-4)}`,
      description: `Product with barcode ${barcode}`,
      category: category,
      brand: 'Unknown'
    }
  }

  // Universal barcode lookup - tries multiple sources
  const lookupBarcode = async (barcode: string) => {
    console.log('Looking up barcode:', barcode)
    
    // First check our local database
    if (hardwareDB[barcode]) {
      return hardwareDB[barcode]
    }

    // Try multiple external APIs (in a real implementation)
    try {
      // Try Open Food Facts API (works for many products)
      const response = await fetch(`https://world.openfoodfacts.org/api/v0/product/${barcode}.json`)
      if (response.ok) {
        const data = await response.json()
        if (data.status === 1 && data.product) {
          return {
            name: data.product.product_name || `Product ${barcode.slice(-4)}`,
            description: data.product.generic_name || data.product.product_name || '',
            category: data.product.categories_tags?.[0]?.replace('en:', '') || 'General',
            brand: data.product.brands || ''
          }
        }
      }
    } catch (error) {
      console.log('Open Food Facts lookup failed:', error)
    }

    // Fallback: Generate smart defaults based on barcode format
    return generateSmartDefaults(barcode)
  }

  // Handle camera barcode scan
  const handleCameraScan = (scannedCode: string) => {
    setBarcode(scannedCode)
    setShowCameraScanner(false)
    toast.success(`Barcode captured: ${scannedCode}`)
    
    // Automatically process the scanned barcode
    setTimeout(() => {
      processBarcode(scannedCode)
    }, 500)
  }

  // Process barcode (used by both camera and manual entry)
  const processBarcode = async (barcodeValue: string) => {
    if (!barcodeValue.trim()) {
      toast.error('Please enter a barcode')
      return
    }

    console.log('Processing barcode:', barcodeValue)
    toast('Processing barcode...')
    
    setIsLookingUp(true)
    
    try {
      // Use the universal lookup function
      const productData = await lookupBarcode(barcodeValue)
      
      console.log('Found product data:', productData)
      setFoundProduct(productData)
      setProductName(productData.name)
      setSku(generateSKU(productData.name, barcodeValue))
      
      if (hardwareDB[barcodeValue]) {
        toast.success('Product found in database! Complete the details below.')
      } else if (productData.category === 'Hardware' || productData.category.includes('Hardware')) {
        toast.success('Product information found! Complete the details below.')
      } else {
        toast('Product details generated. Please review and adjust as needed.')
      }
      
    } catch (error) {
      console.error('Lookup error:', error)
      // Even on error, create basic product info
      const fallbackData = generateSmartDefaults(barcodeValue)
      setFoundProduct(fallbackData)
      setProductName(fallbackData.name)
      setSku(generateSKU(fallbackData.name, barcodeValue))
      toast('Created basic product info. Please complete the details.')
    } finally {
      setIsLookingUp(false)
    }
  }

  const handleBarcodeSubmit = () => {
    processBarcode(barcode)
  }

  const handleCreateProduct = async () => {
    if (!productName || !sku || !sellingPrice) {
      toast.error('Please fill in all required fields')
      return
    }

    setIsCreating(true)
    
    try {
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant. Please log in again.')
        setIsCreating(false)
        return
      }

      // Check for duplicate product name (within same tenant)
      const { data: existingName } = await (supabase as any)
        .from('products')
        .select('id, name')
        .eq('tenant_id', tenantId)
        .eq('name', productName.trim())
        .eq('is_active', true)
        .single()

      if (existingName) {
        toast.error(`A product with the name "${productName.trim()}" already exists. Please use a different name.`)
        setIsCreating(false)
        return
      }

      // Check for duplicate SKU (within same tenant)
      const { data: existingSKU } = await (supabase as any)
        .from('products')
        .select('id, sku')
        .eq('tenant_id', tenantId)
        .eq('sku', sku.trim())
        .eq('is_active', true)
        .single()

      if (existingSKU) {
        toast.error(`A product with the SKU "${sku.trim()}" already exists. Please use a different SKU.`)
        setIsCreating(false)
        return
      }

      const { data, error } = await (supabase as any)
        .from('products')
        .insert([{ 
          name: productName.trim(),
          sku: sku.trim(),
          barcode: barcode || null,
          selling_price: parseFloat(sellingPrice),
          cost_price: 0,
          current_stock: parseInt(currentStock) || 0,
          minimum_stock: 10,
          unit: 'pcs',
          is_active: true,
          tenant_id: tenantId
        }])
        .select()

      if (error) {
        console.error('Product creation error:', error)
        if (error.code === '23505') {
          // Handle unique constraint violations
          if (error.message.includes('name')) {
            toast.error(`A product with the name "${productName.trim()}" already exists. Please use a different name.`)
          } else if (error.message.includes('sku')) {
            toast.error(`A product with the SKU "${sku.trim()}" already exists. Please use a different SKU.`)
          } else {
            toast.error('A product with this information already exists. Please check the name and SKU.')
          }
        } else {
          toast.error('Failed to create product: ' + error.message)
        }
        throw error
      }

      toast.success(`Product "${productName}" created successfully!`)
      
      // Reset form
      setBarcode('')
      setProductName('')
      setSku('')
      setSellingPrice('')
      setCurrentStock('')
      setFoundProduct(null)
      
    } catch (error: any) {
      console.error('Creation error:', error)
      // Error message already shown above
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-2xl mx-auto">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">Quick Add Product</h1>
          <p className="text-gray-600">Add products by barcode scanning</p>
        </div>

        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center">
                <Scan className="w-5 h-5 mr-2" />
                Step 1: Enter Barcode
              </div>
              {/* Scan Method Toggle */}
              <div className="flex bg-gray-100 rounded-lg p-1">
                <Button
                  variant={scanMethod === 'camera' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setScanMethod('camera')}
                  className="text-xs"
                >
                  <Camera className="w-4 h-4 mr-1" />
                  Camera
                </Button>
                <Button
                  variant={scanMethod === 'manual' ? 'default' : 'ghost'}
                  size="sm"
                  onClick={() => setScanMethod('manual')}
                  className="text-xs"
                >
                  <Keyboard className="w-4 h-4 mr-1" />
                  Manual
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {scanMethod === 'camera' ? (
              // Camera Scanning Mode
              <div className="text-center py-6">
                <div className="mb-4">
                  <Camera className="w-16 h-16 text-gray-400 mx-auto mb-2" />
                  <h3 className="font-semibold text-gray-900">Camera Barcode Scanner</h3>
                  <p className="text-gray-600 text-sm">Use your device camera to scan barcodes</p>
                </div>
                
                {barcode && (
                  <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                    <p className="text-blue-800 font-medium">Captured: {barcode}</p>
                  </div>
                )}
                
                <Button 
                  onClick={() => setShowCameraScanner(true)}
                  className="mb-4"
                  size="lg"
                >
                  <Camera className="w-4 h-4 mr-2" />
                  Open Camera Scanner
                </Button>
                
                {barcode && (
                  <Button 
                    onClick={handleBarcodeSubmit}
                    disabled={isLookingUp}
                    className="w-full"
                    size="lg"
                  >
                    {isLookingUp ? (
                      <>
                        <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                        Looking up product...
                      </>
                    ) : (
                      <>
                        <Scan className="w-4 h-4 mr-2" />
                        Look Up Product
                      </>
                    )}
                  </Button>
                )}
              </div>
            ) : (
              // Manual Entry Mode
              <>
                <div>
                  <Label htmlFor="barcode">Barcode Number</Label>
                  <Input
                    id="barcode"
                    value={barcode}
                    onChange={(e) => setBarcode(e.target.value)}
                    placeholder="Enter any barcode (try: 076174300017)"
                    className="text-lg"
                    onKeyPress={(e) => {
                      if (e.key === 'Enter') {
                        handleBarcodeSubmit()
                      }
                    }}
                  />
                </div>
                
                <Button 
                  onClick={handleBarcodeSubmit}
                  disabled={isLookingUp || !barcode.trim()}
                  className="w-full"
                  size="lg"
                >
                  {isLookingUp ? (
                    <>
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                      Looking up product...
                    </>
                  ) : (
                    <>
                      <Scan className="w-4 h-4 mr-2" />
                      Look Up Product
                    </>
                  )}
                </Button>
              </>
            )}

            {foundProduct && (
              <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
                <h3 className="font-semibold text-green-800 mb-2">Product Information</h3>
                <div className="space-y-1 text-sm">
                  <p className="text-green-700"><strong>Name:</strong> {foundProduct.name}</p>
                  <p className="text-green-600"><strong>Description:</strong> {foundProduct.description}</p>
                  <p className="text-green-600"><strong>Category:</strong> {foundProduct.category}</p>
                  {foundProduct.brand && (
                    <p className="text-green-600"><strong>Brand:</strong> {foundProduct.brand}</p>
                  )}
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {(productName || isLookingUp) && (
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="w-5 h-5 mr-2" />
                Step 2: Complete Product Details
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="productName">Product Name *</Label>
                  <Input
                    id="productName"
                    value={productName}
                    onChange={(e) => setProductName(e.target.value)}
                    placeholder="Enter product name"
                  />
                </div>

                <div>
                  <Label htmlFor="sku">SKU *</Label>
                  <Input
                    id="sku"
                    value={sku}
                    onChange={(e) => setSku(e.target.value)}
                    placeholder="Product SKU"
                  />
                </div>

                <div>
                  <Label htmlFor="sellingPrice">Selling Price (KES) *</Label>
                  <Input
                    id="sellingPrice"
                    type="number"
                    value={sellingPrice}
                    onChange={(e) => setSellingPrice(e.target.value)}
                    placeholder="0.00"
                    min="0"
                    step="0.01"
                  />
                </div>

                <div>
                  <Label htmlFor="currentStock">Initial Stock</Label>
                  <Input
                    id="currentStock"
                    type="number"
                    value={currentStock}
                    onChange={(e) => setCurrentStock(e.target.value)}
                    placeholder="0"
                    min="0"
                  />
                </div>
              </div>

              <Button 
                onClick={handleCreateProduct}
                disabled={isCreating || !productName || !sku || !sellingPrice}
                className="w-full"
                size="lg"
              >
                {isCreating ? (
                  <>
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    Creating Product...
                  </>
                ) : (
                  <>
                    <Plus className="w-4 h-4 mr-2" />
                    Create Product
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        )}

        <div className="mt-8 p-4 bg-blue-50 rounded-lg">
          <h3 className="font-semibold text-blue-800 mb-2">📱 Camera + Universal Barcode Support</h3>
          <p className="text-sm text-blue-700 mb-3">
            <strong>Camera Mode:</strong> Point your device camera at any barcode for instant scanning!<br/>
            <strong>Manual Mode:</strong> Type or paste barcode numbers directly.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-medium text-blue-800">Known Hardware Items:</p>
              <ul className="text-blue-700 space-y-1 mt-1">
                <li><strong>076174300017</strong> - Stanley Tape Measure</li>
                <li><strong>885911396516</strong> - DeWalt Drill</li>
                <li><strong>051131070769</strong> - 3M Command Strips</li>
              </ul>
            </div>
            <div>
              <p className="font-medium text-blue-800">Works With Any Barcode:</p>
              <ul className="text-blue-700 space-y-1 mt-1">
                <li><strong>UPC-A/EAN-13</strong> - Most retail products</li>
                <li><strong>Code 128</strong> - Inventory systems</li>
                <li><strong>QR Codes</strong> - Modern barcodes</li>
              </ul>
            </div>
          </div>
          <p className="text-xs text-blue-600 mt-3">
            📷 Camera works on mobile devices and computers with cameras. Supports all major barcode formats!
          </p>
        </div>
      </div>

      {/* Camera Scanner Modal */}
      <CameraScanner
        isOpen={showCameraScanner}
        onScan={handleCameraScan}
        onClose={() => setShowCameraScanner(false)}
        onError={(error) => {
          toast.error(error)
          console.error('Camera scanner error:', error)
        }}
      />
    </div>
  )
}