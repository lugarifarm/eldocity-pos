// FILE: src/app/dashboard/inventory/[id]/edit/page.tsx
// FIXED SUPABASE QUERY CHAINING

'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { ArrowLeft, Loader2, Package, Save } from 'lucide-react'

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

interface Product {
  id: string
  name: string
  description: string | undefined
  sku: string
  barcode: string | undefined
  category_id: string | undefined
  supplier_id: string | undefined
  cost_price: number
  selling_price: number
  current_stock: number
  minimum_stock: number
  maximum_stock: number | undefined
  unit: string
  is_active: boolean
}

export default function EditProductPage() {
  const [product, setProduct] = useState<Product | null>(null)
  const [categories, setCategories] = useState<Category[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [isLoading, setIsLoading] = useState(true)
  const [isSaving, setIsSaving] = useState(false)

  const router = useRouter()
  const params = useParams()
  const productId = params.id as string
  const supabase = createClient()

  useEffect(() => {
    if (productId) {
      loadProductData()
    }
  }, [productId])

  const loadProductData = async () => {
    try {
      setIsLoading(true)

      // Get tenant ID from environment
      const tenantId = process.env.NEXT_PUBLIC_TENANT_ID

      // Load product data - FIXED: tenant filter before .single()
      let productQuery = supabase
        .from('products')
        .select('*')
        .eq('id', productId)

      if (tenantId) {
        productQuery = productQuery.eq('tenant_id', tenantId)
      }

      const productResult: any = await productQuery.single()

      if (productResult.error) {
        console.error('Error loading product:', productResult.error)
        toast.error('Failed to load product')
        router.push('/dashboard/inventory')
        return
      }

      // Convert null to undefined for product data
      if (!productResult.data) {
        toast.error('Product not found')
        router.push('/dashboard/inventory')
        return
      }
      const productData = productResult.data as Product
      const convertedProduct: Product = {
        ...productData,
        description: productData.description ?? undefined,
        barcode: productData.barcode ?? undefined,
        category_id: productData.category_id ?? undefined,
        supplier_id: productData.supplier_id ?? undefined,
        maximum_stock: productData.maximum_stock ?? undefined
      }
      setProduct(convertedProduct)

      // Load categories and suppliers - FIXED: tenant filter before other operations
      let categoriesQuery = supabase
        .from('categories')
        .select('id, name, description')
        .eq('is_active', true)

      let suppliersQuery = supabase
        .from('suppliers')
        .select('id, name, contact_person')
        .eq('is_active', true)

      if (tenantId) {
        categoriesQuery = categoriesQuery.eq('tenant_id', tenantId)
        suppliersQuery = suppliersQuery.eq('tenant_id', tenantId)
      }

      categoriesQuery = categoriesQuery.order('name')
      suppliersQuery = suppliersQuery.order('name')

      const [categoriesResult, suppliersResult] = await Promise.all([
        categoriesQuery,
        suppliersQuery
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
      console.error('Error loading product data:', error)
      toast.error('Failed to load product data')
      router.push('/dashboard/inventory')
    } finally {
      setIsLoading(false)
    }
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!product) return

    setIsSaving(true)

    try {
      // Get tenant ID from environment
      const tenantId = process.env.NEXT_PUBLIC_TENANT_ID

      // Prepare update data (convert undefined back to null for database)
      const updateData = {
        name: product.name.trim(),
        description: product.description || null,
        sku: product.sku.trim(),
        barcode: product.barcode || null,
        category_id: product.category_id || null,
        supplier_id: product.supplier_id || null,
        cost_price: product.cost_price,
        selling_price: product.selling_price,
        current_stock: product.current_stock,
        minimum_stock: product.minimum_stock,
        maximum_stock: product.maximum_stock || null,
        unit: product.unit,
        is_active: product.is_active,
        updated_at: new Date().toISOString(),
        ...(tenantId && { tenant_id: tenantId })
      }

      let updateQuery = (supabase as any)
        .from('products')
        .update(updateData)
        .eq('id', productId)

      if (tenantId) {
        updateQuery = updateQuery.eq('tenant_id', tenantId)
      }

      const { error } = await updateQuery

      if (error) {
        console.error('Error updating product:', error)
        if (error.code === '23505') {
          toast.error('A product with this SKU already exists')
        } else {
          toast.error(`Failed to update product: ${error.message}`)
        }
        return
      }

      toast.success('Product updated successfully!')
      router.push('/dashboard/inventory')

    } catch (error) {
      console.error('Error updating product:', error)
      toast.error('An unexpected error occurred')
    } finally {
      setIsSaving(false)
    }
  }

  const updateProduct = (field: keyof Product, value: any) => {
    if (!product) return
    setProduct({
      ...product,
      [field]: value
    })
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading product...</p>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Package className="h-16 w-16 mx-auto text-gray-300 mb-4" />
          <h2 className="text-xl font-semibold text-gray-900 mb-2">Product Not Found</h2>
          <p className="text-gray-600 mb-4">The product you're looking for doesn't exist.</p>
          <Button onClick={() => router.push('/dashboard/inventory')}>
            Back to Inventory
          </Button>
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
            <h1 className="text-2xl font-bold text-gray-900">Edit Product</h1>
            <p className="text-gray-600">Update product information</p>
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
                    value={product.name}
                    onChange={(e) => updateProduct('name', e.target.value)}
                    placeholder="Enter product name"
                    required
                  />
                </div>

                {/* Description */}
                <div>
                  <Label htmlFor="description">Description</Label>
                  <Textarea
                    id="description"
                    value={product.description || ''}
                    onChange={(e) => updateProduct('description', e.target.value || undefined)}
                    placeholder="Product description (optional)"
                    rows={3}
                  />
                </div>

                {/* SKU */}
                <div>
                  <Label htmlFor="sku">SKU *</Label>
                  <Input
                    id="sku"
                    value={product.sku}
                    onChange={(e) => updateProduct('sku', e.target.value)}
                    placeholder="Stock Keeping Unit"
                    required
                  />
                </div>

                {/* Barcode */}
                <div>
                  <Label htmlFor="barcode">Barcode</Label>
                  <Input
                    id="barcode"
                    value={product.barcode || ''}
                    onChange={(e) => updateProduct('barcode', e.target.value || undefined)}
                    placeholder="Product barcode (optional)"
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
                  <Label htmlFor="category">Category</Label>
                  <select
                    id="category"
                    value={product.category_id || ''}
                    onChange={(e) => updateProduct('category_id', e.target.value || undefined)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">Select category</option>
                    {categories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Supplier */}
                <div>
                  <Label htmlFor="supplier">Supplier</Label>
                  <select
                    id="supplier"
                    value={product.supplier_id || ''}
                    onChange={(e) => updateProduct('supplier_id', e.target.value || undefined)}
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="">Select supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Unit */}
                <div>
                  <Label htmlFor="unit">Unit *</Label>
                  <Input
                    id="unit"
                    value={product.unit}
                    onChange={(e) => updateProduct('unit', e.target.value)}
                    placeholder="e.g., pieces, kg, liters"
                    required
                  />
                </div>

                {/* Status */}
                <div>
                  <Label htmlFor="status">Status</Label>
                  <select
                    id="status"
                    value={product.is_active ? 'active' : 'inactive'}
                    onChange={(e) => updateProduct('is_active', e.target.value === 'active')}
                    className="w-full p-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
                  >
                    <option value="active">Active</option>
                    <option value="inactive">Inactive</option>
                  </select>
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
                    value={product.cost_price}
                    onChange={(e) => updateProduct('cost_price', Number(e.target.value))}
                    placeholder="0.00"
                    required
                  />
                </div>

                {/* Selling Price */}
                <div>
                  <Label htmlFor="sellingPrice">Selling Price (KES) *</Label>
                  <Input
                    id="sellingPrice"
                    type="number"
                    min="0"
                    step="0.01"
                    value={product.selling_price}
                    onChange={(e) => updateProduct('selling_price', Number(e.target.value))}
                    placeholder="0.00"
                    required
                  />
                </div>

                {/* Profit Margin */}
                {product.cost_price > 0 && (
                  <div className="p-3 bg-gray-50 rounded-md">
                    <div className="text-sm text-gray-600">
                      Profit Margin: KES {(product.selling_price - product.cost_price).toFixed(2)} 
                      ({(((product.selling_price - product.cost_price) / product.cost_price) * 100).toFixed(1)}%)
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
                    value={product.current_stock}
                    onChange={(e) => updateProduct('current_stock', Number(e.target.value))}
                    placeholder="0"
                    required
                  />
                </div>

                {/* Minimum Stock */}
                <div>
                  <Label htmlFor="minimumStock">Minimum Stock *</Label>
                  <Input
                    id="minimumStock"
                    type="number"
                    min="0"
                    value={product.minimum_stock}
                    onChange={(e) => updateProduct('minimum_stock', Number(e.target.value))}
                    placeholder="0"
                    required
                  />
                </div>

                {/* Maximum Stock */}
                <div>
                  <Label htmlFor="maximumStock">Maximum Stock</Label>
                  <Input
                    id="maximumStock"
                    type="number"
                    min="0"
                    value={product.maximum_stock || ''}
                    onChange={(e) => updateProduct('maximum_stock', e.target.value ? Number(e.target.value) : undefined)}
                    placeholder="Optional"
                  />
                </div>

                {/* Stock Status */}
                <div className="p-3 bg-gray-50 rounded-md">
                  <div className="text-sm">
                    <span className="text-gray-600">Stock Status: </span>
                    <span className={`font-medium ${
                      product.current_stock === 0 ? 'text-red-600' :
                      product.current_stock <= product.minimum_stock ? 'text-orange-600' :
                      'text-green-600'
                    }`}>
                      {product.current_stock === 0 ? 'Out of Stock' :
                       product.current_stock <= product.minimum_stock ? 'Low Stock' :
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
                  Updating Product...
                </>
              ) : (
                <>
                  <Save className="h-4 w-4 mr-2" />
                  Update Product
                </>
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}