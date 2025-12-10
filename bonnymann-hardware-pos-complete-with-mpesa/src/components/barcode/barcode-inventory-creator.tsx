// FILE: src/components/barcode/barcode-inventory-creator.tsx
// BARCODE-TO-INVENTORY CREATOR COMPONENT

'use client'

import React, { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Package, 
  Scan, 
  Plus, 
  Search,
  AlertTriangle,
  CheckCircle,
  Loader2,
  X,
  Globe
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { CameraScanner } from './camera-scanner'

interface BarcodeInventoryCreatorProps {
  onProductCreated?: (product: any) => void
  onClose?: () => void
  className?: string
}

interface ProductData {
  barcode: string
  name: string
  description: string
  sku: string
  cost_price: number
  selling_price: number
  current_stock: number
  minimum_stock: number
  unit: string
  category_id?: string
}

// Mock barcode lookup service (replace with real API)
const lookupBarcodeData = async (barcode: string): Promise<any> => {
  // In a real implementation, you'd call APIs like:
  // - UPCDatabase.org
  // - Open Food Facts
  // - Barcode Lookup
  // - Your supplier's API
  
  // Mock response for demonstration
  await new Promise(resolve => setTimeout(resolve, 1500))
  
  // Simulate some known barcodes including real hardware items
  const mockDatabase: Record<string, any> = {
    '123456789012': {
      name: 'Sample Hardware Tool',
      description: 'Professional grade tool for construction',
      manufacturer: 'Quality Tools Ltd',
      category: 'Hand Tools'
    },
    '987654321098': {
      name: 'Universal Bolt Set',
      description: 'Assorted bolts and screws pack',
      manufacturer: 'FastenCorp',
      category: 'Fasteners'
    },
    '076174300017': {
      name: 'Stanley PowerLock Tape Measure 30ft',
      description: 'Stanley 30-Foot PowerLock Tape Measure with Standout',
      manufacturer: 'Stanley Tools',
      category: 'Hand Tools'
    },
    '885911396516': {
      name: 'DeWalt 20V MAX Cordless Drill',
      description: 'DeWalt 20V MAX Cordless Drill/Driver Kit',
      manufacturer: 'DeWalt',
      category: 'Power Tools'
    },
    '051131070769': {
      name: '3M Command Strips Heavy Duty',
      description: '3M Command Large Picture Hanging Strips',
      manufacturer: '3M',
      category: 'Fasteners'
    },
    '885911393737': {
      name: 'Black & Decker 12V Drill Driver',
      description: 'Black & Decker 12V MAX Cordless Drill/Driver',
      manufacturer: 'Black & Decker',
      category: 'Power Tools'
    },
    '052427601018': {
      name: 'Gorilla Glue Original 2oz',
      description: 'Gorilla Glue Original Waterproof Polyurethane Glue',
      manufacturer: 'Gorilla Glue Company',
      category: 'Adhesives'
    }
  }
  
  return mockDatabase[barcode] || null
}

export function BarcodeInventoryCreator({ 
  onProductCreated, 
  onClose, 
  className = '' 
}: BarcodeInventoryCreatorProps) {
  const [showScanner, setShowScanner] = useState(false)
  const [scannedBarcode, setScannedBarcode] = useState('')
  const [isLookingUp, setIsLookingUp] = useState(false)
  const [lookupData, setLookupData] = useState<any>(null)
  const [isCreating, setIsCreating] = useState(false)
  
  const [formData, setFormData] = useState<ProductData>({
    barcode: '',
    name: '',
    description: '',
    sku: '',
    cost_price: 0,
    selling_price: 0,
    current_stock: 0,
    minimum_stock: 10,
    unit: 'pcs'
  })

  const supabase = createClient()

  // Generate SKU from name
  const generateSKU = (name: string, barcode: string): string => {
    const namePrefix = name.split(' ').map(word => word.substring(0, 2)).join('').toUpperCase()
    const barcodePrefix = barcode.substring(barcode.length - 4)
    return `${namePrefix}-${barcodePrefix}`
  }

  // Handle barcode scan
  const handleBarcodeScan = async (barcode: string) => {
    console.log('Barcode scanned:', barcode) // Debug log
    setScannedBarcode(barcode)
    setFormData(prev => ({ ...prev, barcode }))
    setShowScanner(false)
    
    // Check if product already exists
    try {
      const { data: existingProduct } = await supabase
        .from('products')
        .select('id, name')
        .or(`barcode.eq.${barcode},sku.eq.${barcode}`)
        .single() as { data: { id: string; name: string } | null; error: any }

      if (existingProduct) {
        toast.error(`Product already exists: ${existingProduct.name}`)
        return
      }
    } catch (error) {
      // No existing product found, continue with creation process
      console.log('No existing product found, proceeding with lookup')
    }

    // Show immediate feedback
    toast('Barcode captured! Looking up product information...')

    // Lookup barcode in external databases
    setIsLookingUp(true)
    try {
      const productData = await lookupBarcodeData(barcode)
      
      if (productData) {
        setLookupData(productData)
        setFormData(prev => ({
          ...prev,
          name: productData.name || '',
          description: productData.description || '',
          sku: generateSKU(productData.name || 'PRODUCT', barcode),
          selling_price: 0, // You'll need to set prices manually
          cost_price: 0
        }))
        toast.success('Product information found! Review and complete the details.')
      } else {
        setLookupData(null)
        setFormData(prev => ({
          ...prev,
          name: `Hardware Item ${barcode.slice(-4)}`, // Default name with barcode suffix
          sku: generateSKU('HARDWARE', barcode),
          selling_price: 0,
          cost_price: 0
        }))
        toast('No product information found. Please enter details manually.')
      }
    } catch (error) {
      console.error('Barcode lookup error:', error)
      toast.error('Failed to lookup barcode information')
      setLookupData(null)
      // Set default values even on error
      setFormData(prev => ({
        ...prev,
        name: `Hardware Item ${barcode.slice(-4)}`,
        sku: generateSKU('HARDWARE', barcode),
        selling_price: 0,
        cost_price: 0
      }))
    } finally {
      setIsLookingUp(false)
    }
  }

  // Handle form input changes
  const handleInputChange = (field: keyof ProductData, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Auto-generate SKU when name changes
    if (field === 'name' && typeof value === 'string' && scannedBarcode) {
      setFormData(prev => ({ ...prev, sku: generateSKU(value, scannedBarcode) }))
    }
  }

  // Create product in inventory
  const createProduct = async () => {
    if (!formData.name || !formData.barcode) {
      toast.error('Product name and barcode are required')
      return
    }

    setIsCreating(true)
    
    try {
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        throw new Error('User not authenticated')
      }

      // Get tenant_id for tenant isolation
      const { getUserTenantId } = await import('@/lib/utils/tenant-client')
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        throw new Error('Unable to determine tenant')
      }

      // Check for duplicate product name (within same tenant)
      const { data: existingName } = await (supabase as any)
        .from('products')
        .select('id, name')
        .eq('tenant_id', tenantId)
        .eq('name', formData.name.trim())
        .eq('is_active', true)
        .single()

      if (existingName) {
        toast.error(`A product with the name "${formData.name.trim()}" already exists. Please use a different name.`)
        setIsCreating(false)
        return
      }

      // Check for duplicate SKU if provided (within same tenant)
      if (formData.sku) {
        const { data: existingSKU } = await (supabase as any)
          .from('products')
          .select('id, sku')
          .eq('tenant_id', tenantId)
          .eq('sku', formData.sku.trim())
          .eq('is_active', true)
          .single()

        if (existingSKU) {
          toast.error(`A product with the SKU "${formData.sku.trim()}" already exists. Please use a different SKU.`)
          setIsCreating(false)
          return
        }
      }

      // Create the product
      const { data: product, error } = await (supabase as any)
        .from('products')
        .insert([{
          name: formData.name.trim(),
          description: formData.description || null,
          sku: formData.sku || null,
          barcode: formData.barcode,
          cost_price: formData.cost_price,
          selling_price: formData.selling_price,
          current_stock: formData.current_stock,
          minimum_stock: formData.minimum_stock,
          unit: formData.unit,
          is_active: true,
          tenant_id: tenantId
        }])
        .select()
        .single()

      if (error) {
        console.error('Product creation error:', error)
        if (error.code === '23505') {
          // Handle unique constraint violations
          if (error.message.includes('name')) {
            toast.error(`A product with the name "${formData.name.trim()}" already exists. Please use a different name.`)
          } else if (error.message.includes('sku')) {
            toast.error(`A product with the SKU "${formData.sku || ''}" already exists. Please use a different SKU.`)
          } else {
            toast.error('A product with this information already exists. Please check the name and SKU.')
          }
        } else {
          toast.error('Failed to create product: ' + error.message)
        }
        throw error
      }

      // Create initial stock movement if stock > 0
      if (formData.current_stock > 0 && product) {
        await (supabase as any)
          .from('stock_movements')
          .insert([{
            product_id: (product as any).id,
            movement_type: 'initial',
            quantity_change: formData.current_stock,
            notes: 'Initial stock from barcode scan',
            created_by: user.id
          }])
      }

      toast.success(`Product "${formData.name}" created successfully!`)
      
      // Reset form
      setFormData({
        barcode: '',
        name: '',
        description: '',
        sku: '',
        cost_price: 0,
        selling_price: 0,
        current_stock: 0,
        minimum_stock: 10,
        unit: 'pcs'
      })
      setScannedBarcode('')
      setLookupData(null)
      
      // Callback to parent
      onProductCreated?.(product)

    } catch (error: any) {
      console.error('Product creation error:', error)
      toast.error('Failed to create product: ' + error.message)
    } finally {
      setIsCreating(false)
    }
  }

  return (
    <Card className={className}>
      <CardHeader>
        <div className="flex items-center justify-between">
          <CardTitle className="flex items-center">
            <Package className="w-5 h-5 mr-2" />
            Add Product by Barcode
          </CardTitle>
          {onClose && (
            <Button variant="ghost" size="sm" onClick={onClose}>
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </CardHeader>
      
      <CardContent className="space-y-6">
        {/* Barcode Input Section */}
        <div className="space-y-4">
          <div className="flex items-center space-x-4">
            <Button
              onClick={() => setShowScanner(true)}
              variant="outline"
              className="flex-shrink-0"
            >
              <Scan className="w-4 h-4 mr-2" />
              Scan Barcode
            </Button>
            
            <div className="flex-1">
              <Label htmlFor="manual-barcode">Or Enter Manually</Label>
              <Input
                id="manual-barcode"
                placeholder="Enter barcode number..."
                value={scannedBarcode}
                onChange={(e) => {
                  setScannedBarcode(e.target.value)
                  setFormData(prev => ({ ...prev, barcode: e.target.value }))
                }}
                onBlur={(e) => {
                  if (e.target.value && e.target.value !== scannedBarcode) {
                    handleBarcodeScan(e.target.value)
                  }
                }}
              />
            </div>
          </div>

          {/* Lookup Status */}
          {isLookingUp && (
            <div className="flex items-center space-x-2 p-3 bg-blue-50 rounded-lg">
              <Loader2 className="w-4 h-4 animate-spin text-blue-600" />
              <span className="text-blue-800">Looking up barcode information...</span>
            </div>
          )}

          {/* Lookup Results */}
          {lookupData && (
            <div className="p-4 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center space-x-2 mb-2">
                <Globe className="w-4 h-4 text-green-600" />
                <span className="font-medium text-green-800">Product Information Found</span>
              </div>
              <div className="text-sm text-green-700">
                <p><strong>Name:</strong> {lookupData.name}</p>
                <p><strong>Description:</strong> {lookupData.description}</p>
                {lookupData.manufacturer && <p><strong>Manufacturer:</strong> {lookupData.manufacturer}</p>}
                {lookupData.category && <p><strong>Category:</strong> {lookupData.category}</p>}
              </div>
            </div>
          )}
        </div>

        {/* Product Form */}
        {scannedBarcode && (
          <div className="space-y-4 border-t pt-6">
            <h3 className="font-semibold text-lg">Product Details</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="product-name">Product Name *</Label>
                <Input
                  id="product-name"
                  placeholder="Enter product name..."
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="product-sku">SKU</Label>
                <Input
                  id="product-sku"
                  placeholder="Auto-generated from name"
                  value={formData.sku}
                  onChange={(e) => handleInputChange('sku', e.target.value)}
                />
              </div>

              <div className="md:col-span-2">
                <Label htmlFor="product-description">Description</Label>
                <Input
                  id="product-description"
                  placeholder="Enter product description..."
                  value={formData.description}
                  onChange={(e) => handleInputChange('description', e.target.value)}
                />
              </div>

              <div>
                <Label htmlFor="cost-price">Cost Price (KES)</Label>
                <Input
                  id="cost-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.cost_price}
                  onChange={(e) => handleInputChange('cost_price', parseFloat(e.target.value) || 0)}
                />
              </div>

              <div>
                <Label htmlFor="selling-price">Selling Price (KES)</Label>
                <Input
                  id="selling-price"
                  type="number"
                  min="0"
                  step="0.01"
                  value={formData.selling_price}
                  onChange={(e) => handleInputChange('selling_price', parseFloat(e.target.value) || 0)}
                />
              </div>

              <div>
                <Label htmlFor="current-stock">Initial Stock</Label>
                <Input
                  id="current-stock"
                  type="number"
                  min="0"
                  value={formData.current_stock}
                  onChange={(e) => handleInputChange('current_stock', parseInt(e.target.value) || 0)}
                />
              </div>

              <div>
                <Label htmlFor="minimum-stock">Minimum Stock</Label>
                <Input
                  id="minimum-stock"
                  type="number"
                  min="0"
                  value={formData.minimum_stock}
                  onChange={(e) => handleInputChange('minimum_stock', parseInt(e.target.value) || 0)}
                />
              </div>

              <div>
                <Label htmlFor="unit">Unit</Label>
                <select
                  id="unit"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                  value={formData.unit}
                  onChange={(e) => handleInputChange('unit', e.target.value)}
                >
                  <option value="pcs">Pieces</option>
                  <option value="kg">Kilograms</option>
                  <option value="m">Meters</option>
                  <option value="l">Liters</option>
                  <option value="box">Box</option>
                  <option value="pack">Pack</option>
                </select>
              </div>
            </div>

            {/* Create Button */}
            <div className="flex space-x-4 pt-4">
              <Button
                onClick={createProduct}
                disabled={isCreating || !formData.name || !formData.barcode}
                className="flex-1"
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
              
              {onClose && (
                <Button variant="outline" onClick={onClose} size="lg">
                  Cancel
                </Button>
              )}
            </div>
          </div>
        )}
      </CardContent>

      {/* Camera Scanner Modal */}
      <CameraScanner
        isOpen={showScanner}
        onScan={handleBarcodeScan}
        onClose={() => setShowScanner(false)}
        onError={(error) => toast.error(error)}
      />
    </Card>
  )
}