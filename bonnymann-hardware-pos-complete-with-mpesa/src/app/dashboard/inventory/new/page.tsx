// FILE: src/app/dashboard/inventory/new/page.tsx
// FINAL FIX - CORRECT STATUS ENUM TYPE

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { ArrowLeft, Loader2, Package, Plus } from 'lucide-react'
import { generateSKU } from '@/lib/utils'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { QuickAddCategory } from '@/components/inventory/QuickAddCategory'
import { QuickAddSupplier } from '@/components/inventory/QuickAddSupplier'

interface Category {
  id: string
  name: string
  description: string | undefined
}

interface Supplier {
  id: string
  name: string
  contact_person: string | undefined
}

interface ProductFormData {
  name: string
  description: string
  sku: string
  barcode: string
  categoryId: string
  supplierId: string
  costPrice: number
  sellingPrice: number
  currentStock: number
  minimumStock: number
  maximumStock: number | undefined
  unit: string
}

interface FormErrors {
  name?: string
  sku?: string
  costPrice?: string
  sellingPrice?: string
  currentStock?: string
  minimumStock?: string
  unit?: string
}

export default function NewProductPage() {
  const [formData, setFormData] = useState<ProductFormData>({
    name: '',
    description: '',
    sku: '',
    barcode: '',
    categoryId: '',
    supplierId: '',
    costPrice: 0,
    sellingPrice: 0,
    currentStock: 0,
    minimumStock: 0,
    maximumStock: undefined,
    unit: 'pieces'
  })
  const [categories, setCategories] = useState<Category[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})
  const [showCategoryModal, setShowCategoryModal] = useState(false)
  const [showSupplierModal, setShowSupplierModal] = useState(false)

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setIsLoading(true)

      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        console.error('Error: Unable to determine tenant')
        toast.error('Unable to determine tenant. Please log in again.')
        setCategories([])
        setSuppliers([])
        return
      }

      // Load categories and suppliers - filtered by tenant_id
      const [categoriesResult, suppliersResult] = await Promise.all([
        supabase
          .from('categories')
          .select('id, name, description')
          .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
          .eq('is_active', true)
          .order('name'),
        supabase
          .from('suppliers')
          .select('id, name, contact_person')
          .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
          .eq('is_active', true)
          .order('name')
      ])

      if (categoriesResult.error) {
        console.error('Error loading categories:', categoriesResult.error)
        toast.error('Failed to load categories')
      } else {
        // Convert null to undefined for categories with explicit typing
        const cats = (categoriesResult.data || []) as Array<{ id: string; name: string; description: string | null }>
        const convertedCategories: Category[] = cats.map(cat => ({
          id: cat.id,
          name: cat.name,
          description: cat.description ?? undefined
        }))
        setCategories(convertedCategories)
      }

      if (suppliersResult.error) {
        console.error('Error loading suppliers:', suppliersResult.error)
        toast.error('Failed to load suppliers')
      } else {
        // Convert null to undefined for suppliers with explicit typing
        const sups = (suppliersResult.data || []) as Array<{ id: string; name: string; contact_person: string | null }>
        const convertedSuppliers: Supplier[] = sups.map(sup => ({
          id: sup.id,
          name: sup.name,
          contact_person: sup.contact_person ?? undefined
        }))
        setSuppliers(convertedSuppliers)
      }

    } catch (error) {
      console.error('Error loading data:', error)
      toast.error('Failed to load form data')
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: keyof ProductFormData, value: any) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Auto-generate SKU when name changes
    if (field === 'name' && value.trim()) {
      const autoSKU = generateSKU(value)
      setFormData(prev => ({ ...prev, sku: autoSKU }))
    }
    
    // Clear error for this field when user starts typing
    if (errors[field as keyof FormErrors]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
  }

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Product name is required'
    }

    // SKU validation
    if (!formData.sku.trim()) {
      newErrors.sku = 'SKU is required'
    }

    // Cost price validation
    if (formData.costPrice <= 0) {
      newErrors.costPrice = 'Cost price must be greater than 0'
    }

    // Selling price validation
    if (formData.sellingPrice <= 0) {
      newErrors.sellingPrice = 'Selling price must be greater than 0'
    }

    // Current stock validation
    if (formData.currentStock < 0) {
      newErrors.currentStock = 'Current stock cannot be negative'
    }

    // Minimum stock validation
    if (formData.minimumStock < 0) {
      newErrors.minimumStock = 'Minimum stock cannot be negative'
    }

    // Unit validation
    if (!formData.unit.trim()) {
      newErrors.unit = 'Unit is required'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const getStockStatus = (currentStock: number, minimumStock: number): 'in_stock' | 'low_stock' | 'out_of_stock' => {
    if (currentStock === 0) return 'out_of_stock'
    if (currentStock <= minimumStock) return 'low_stock'
    return 'in_stock'
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      toast.error('Please fix the form errors before submitting')
      return
    }

    setIsSaving(true)

    try {
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant. Please log in again.')
        return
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
        setErrors({ name: 'Product name already exists' })
        setIsSaving(false)
        return
      }

      // Check for duplicate SKU (within same tenant)
      const { data: existingSKU } = await (supabase as any)
        .from('products')
        .select('id, sku')
        .eq('tenant_id', tenantId)
        .eq('sku', formData.sku.trim())
        .eq('is_active', true)
        .single()

      if (existingSKU) {
        toast.error(`A product with the SKU "${formData.sku.trim()}" already exists. Please use a different SKU.`)
        setErrors({ sku: 'SKU already exists' })
        setIsSaving(false)
        return
      }

      // Calculate status based on stock levels
      const status = getStockStatus(formData.currentStock, formData.minimumStock)

      const productData = {
        name: formData.name.trim(),
        description: formData.description.trim() || null,
        sku: formData.sku.trim(),
        barcode: formData.barcode.trim() || null,
        category_id: formData.categoryId || null,
        supplier_id: formData.supplierId || null,
        cost_price: formData.costPrice,
        selling_price: formData.sellingPrice,
        current_stock: formData.currentStock,
        minimum_stock: formData.minimumStock,
        maximum_stock: formData.maximumStock || null,
        unit: formData.unit.trim(),
        status: status, // Now using proper enum type
        is_active: true,
        tenant_id: tenantId // CRITICAL: Always include tenant_id
      }

      console.log('Creating product with data:', productData)

      const { data, error } = await (supabase as any)
        .from('products')
        .insert([productData])
        .select()
        .single()

      if (error) {
        console.error('Supabase error:', error)
        if (error.code === '23505') {
          // Handle unique constraint violations
          if (error.message.includes('name')) {
            toast.error(`A product with the name "${formData.name.trim()}" already exists. Please use a different name.`)
            setErrors({ name: 'Product name already exists' })
          } else if (error.message.includes('sku')) {
            toast.error(`A product with the SKU "${formData.sku.trim()}" already exists. Please use a different SKU.`)
            setErrors({ sku: 'SKU already exists' })
          } else {
            toast.error('A product with this information already exists. Please check the name and SKU.')
          }
        } else {
          toast.error(`Failed to create product: ${error.message}`)
        }
        return
      }

      if (data) {
        console.log('✅ Product created successfully:', data)
        toast.success(`Product "${formData.name}" created successfully!`)
        router.push('/dashboard/inventory')
      } else {
        console.warn('⚠️ No data returned but no error')
        toast.error('Something went wrong - no data returned')
      }

    } catch (err: any) {
      console.error('❌ Unexpected error:', err)
      toast.error('An unexpected error occurred. Please try again.')
    } finally {
      setIsSaving(false)
    }
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading form data...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="flex items-center"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Add New Product</h1>
            <p className="text-gray-600">Create a new product in your inventory</p>
          </div>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6">
        <form onSubmit={handleSubmit}>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Basic Information */}
            <Card>
              <CardHeader>
                <CardTitle>Basic Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Product Name */}
                <div>
                  <Label htmlFor="name">Product Name *</Label>
                  <Input
                    id="name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    placeholder="Enter product name"
                    className={errors.name ? 'border-red-500' : ''}
                    disabled={isSaving}
                  />
                  {errors.name && (
                    <p className="text-sm text-red-600 mt-1">{errors.name}</p>
                  )}
                </div>

                {/* Description */}
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={formData.description}
                    onChange={(e) => handleInputChange('description', e.target.value)}
                    placeholder="Product description (optional)"
                    rows={3}
                    disabled={isSaving}
                  />
                </div>

                {/* SKU */}
                <div>
                  <Label htmlFor="sku">SKU *</Label>
                  <Input
                    id="sku"
                    value={formData.sku}
                    onChange={(e) => handleInputChange('sku', e.target.value)}
                    placeholder="Stock Keeping Unit"
                    className={errors.sku ? 'border-red-500' : ''}
                    disabled={isSaving}
                  />
                  {errors.sku && (
                    <p className="text-sm text-red-600 mt-1">{errors.sku}</p>
                  )}
                  <p className="text-xs text-gray-500 mt-1">
                    Auto-generated from product name, or enter custom SKU
                  </p>
                </div>

                {/* Barcode */}
                <div>
                  <Label htmlFor="barcode">Barcode</Label>
                  <Input
                    id="barcode"
                    value={formData.barcode}
                    onChange={(e) => handleInputChange('barcode', e.target.value)}
                    placeholder="Product barcode (optional)"
                    disabled={isSaving}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Category and Supplier */}
            <Card>
              <CardHeader>
                <CardTitle>Category & Supplier</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Category */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label htmlFor="category">Category</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowCategoryModal(true)}
                      disabled={isSaving}
                      className="h-7 text-xs"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Add
                    </Button>
                  </div>
                  <select
                    id="category"
                    value={formData.categoryId}
                    onChange={(e) => handleInputChange('categoryId', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
                    disabled={isSaving}
                  >
                    <option value="">Select category (optional)</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                  {categories.length === 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      No categories yet. Click "Add" to create one.
                    </p>
                  )}
                </div>

                {/* Supplier */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <Label htmlFor="supplier">Supplier</Label>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => setShowSupplierModal(true)}
                      disabled={isSaving}
                      className="h-7 text-xs"
                    >
                      <Plus className="h-3 w-3 mr-1" />
                      Add
                    </Button>
                  </div>
                  <select
                    id="supplier"
                    value={formData.supplierId}
                    onChange={(e) => handleInputChange('supplierId', e.target.value)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
                    disabled={isSaving}
                  >
                    <option value="">Select supplier (optional)</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                  {suppliers.length === 0 && (
                    <p className="text-xs text-gray-500 mt-1">
                      No suppliers yet. Click "Add" to create one.
                    </p>
                  )}
                </div>

                {/* Unit */}
                <div>
                  <Label htmlFor="unit">Unit *</Label>
                  <Input
                    id="unit"
                    value={formData.unit}
                    onChange={(e) => handleInputChange('unit', e.target.value)}
                    placeholder="e.g., pieces, kg, liters"
                    className={errors.unit ? 'border-red-500' : ''}
                    disabled={isSaving}
                  />
                  {errors.unit && (
                    <p className="text-sm text-red-600 mt-1">{errors.unit}</p>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Pricing */}
            <Card>
              <CardHeader>
                <CardTitle>Pricing</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Cost Price */}
                <div>
                  <Label htmlFor="costPrice">Cost Price (KES) *</Label>
                  <Input
                    id="costPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.costPrice}
                    onChange={(e) => handleInputChange('costPrice', Number(e.target.value))}
                    placeholder="0.00"
                    className={errors.costPrice ? 'border-red-500' : ''}
                    disabled={isSaving}
                  />
                  {errors.costPrice && (
                    <p className="text-sm text-red-600 mt-1">{errors.costPrice}</p>
                  )}
                </div>

                {/* Selling Price */}
                <div>
                  <Label htmlFor="sellingPrice">Selling Price (KES) *</Label>
                  <Input
                    id="sellingPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.sellingPrice}
                    onChange={(e) => handleInputChange('sellingPrice', Number(e.target.value))}
                    placeholder="0.00"
                    className={errors.sellingPrice ? 'border-red-500' : ''}
                    disabled={isSaving}
                  />
                  {errors.sellingPrice && (
                    <p className="text-sm text-red-600 mt-1">{errors.sellingPrice}</p>
                  )}
                </div>

                {/* Profit Margin */}
                {formData.costPrice > 0 && formData.sellingPrice > 0 && (
                  <div className="p-3 bg-gray-50 rounded-md">
                    <div className="text-sm text-gray-600">
                      Profit Margin: KES {(formData.sellingPrice - formData.costPrice).toFixed(2)} 
                      ({(((formData.sellingPrice - formData.costPrice) / formData.costPrice) * 100).toFixed(1)}%)
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Stock Management */}
            <Card>
              <CardHeader>
                <CardTitle>Stock Management</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Current Stock */}
                <div>
                  <Label htmlFor="currentStock">Current Stock *</Label>
                  <Input
                    id="currentStock"
                    type="number"
                    min="0"
                    value={formData.currentStock}
                    onChange={(e) => handleInputChange('currentStock', Number(e.target.value))}
                    placeholder="0"
                    className={errors.currentStock ? 'border-red-500' : ''}
                    disabled={isSaving}
                  />
                  {errors.currentStock && (
                    <p className="text-sm text-red-600 mt-1">{errors.currentStock}</p>
                  )}
                </div>

                {/* Minimum Stock */}
                <div>
                  <Label htmlFor="minimumStock">Minimum Stock *</Label>
                  <Input
                    id="minimumStock"
                    type="number"
                    min="0"
                    value={formData.minimumStock}
                    onChange={(e) => handleInputChange('minimumStock', Number(e.target.value))}
                    placeholder="0"
                    className={errors.minimumStock ? 'border-red-500' : ''}
                    disabled={isSaving}
                  />
                  {errors.minimumStock && (
                    <p className="text-sm text-red-600 mt-1">{errors.minimumStock}</p>
                  )}
                </div>

                {/* Maximum Stock */}
                <div>
                  <Label htmlFor="maximumStock">Maximum Stock</Label>
                  <Input
                    id="maximumStock"
                    type="number"
                    min="0"
                    value={formData.maximumStock || ''}
                    onChange={(e) => handleInputChange('maximumStock', e.target.value ? Number(e.target.value) : undefined)}
                    placeholder="Optional"
                    disabled={isSaving}
                  />
                </div>

                {/* Stock Status Preview */}
                <div className="p-3 bg-gray-50 rounded-md">
                  <div className="text-sm">
                    <span className="text-gray-600">Stock Status: </span>
                    <span className={`font-medium ${
                      formData.currentStock === 0 ? 'text-red-600' :
                      formData.currentStock <= formData.minimumStock ? 'text-orange-600' :
                      'text-green-600'
                    }`}>
                      {formData.currentStock === 0 ? 'Out of Stock' :
                       formData.currentStock <= formData.minimumStock ? 'Low Stock' :
                       'In Stock'}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Form Actions */}
          <div className="mt-6 flex justify-end space-x-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => router.back()}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-brand-600 hover:bg-brand-700"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating Product...
                </>
              ) : (
                <>
                  <Plus className="h-4 w-4 mr-2" />
                  Create Product
                </>
              )}
            </Button>
          </div>
        </form>

        {/* Quick Add Modals */}
        <QuickAddCategory
          isOpen={showCategoryModal}
          onClose={() => setShowCategoryModal(false)}
          onSuccess={(categoryId) => {
            // Reload categories and select the new one
            loadData().then(() => {
              handleInputChange('categoryId', categoryId)
            })
          }}
        />

        <QuickAddSupplier
          isOpen={showSupplierModal}
          onClose={() => setShowSupplierModal(false)}
          onSuccess={(supplierId) => {
            // Reload suppliers and select the new one
            loadData().then(() => {
              handleInputChange('supplierId', supplierId)
            })
          }}
        />
      </div>
    </div>
  )
}