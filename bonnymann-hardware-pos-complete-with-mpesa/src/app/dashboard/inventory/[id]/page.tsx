// FILE: src/app/dashboard/inventory/[id]/page.tsx
// PRODUCT VIEW PAGE - VIEW INDIVIDUAL PRODUCT DETAILS

'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { createClient } from '@/lib/supabase/client'
import { Product, ProductWithRelations } from '@/types'
import { toast } from 'react-hot-toast'
import {
  ArrowLeft,
  Edit,
  Trash2,
  Package,
  DollarSign,
  Hash,
  Layers,
  Truck,
  AlertCircle,
  CheckCircle,
  XCircle,
  Loader2
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

export default function ProductViewPage() {
  const [product, setProduct] = useState<ProductWithRelations | null>(null)
  const [loading, setLoading] = useState(true)
  const [deleting, setDeleting] = useState(false)
  
  const router = useRouter()
  const params = useParams()
  const productId = params.id as string
  const supabase = createClient()

  useEffect(() => {
    if (productId) {
      loadProduct()
    }
  }, [productId])

  const loadProduct = async () => {
    try {
      setLoading(true)
      
      const { data, error } = await (supabase as any)
        .from('products')
        .select(`
          *,
          category:categories(id, name),
          supplier:suppliers(id, name)
        `)
        .eq('id', productId)
        .single()

      if (error) throw error

      // Convert null to undefined for proper typing
      const typedProduct: ProductWithRelations = {
        ...data,
        description: data.description || undefined,
        barcode: data.barcode || undefined,
        category_id: data.category_id || undefined,
        supplier_id: data.supplier_id || undefined,
        maximum_stock: data.maximum_stock || undefined,
        image_url: data.image_url || undefined,
        category: data.category || undefined,
        supplier: data.supplier || undefined,
      }

      setProduct(typedProduct)
    } catch (error) {
      console.error('Error loading product:', error)
      toast.error('Failed to load product')
      router.push('/dashboard/inventory')
    } finally {
      setLoading(false)
    }
  }

  const handleDelete = async () => {
    if (!product) return

    const confirmed = window.confirm(
      `Are you sure you want to delete "${product.name}"? This action cannot be undone.`
    )

    if (!confirmed) return

    try {
      setDeleting(true)

      const { error } = await (supabase as any)
        .from('products')
        .delete()
        .eq('id', product.id)

      if (error) throw error

      toast.success('Product deleted successfully')
      router.push('/dashboard/inventory')
    } catch (error) {
      console.error('Error deleting product:', error)
      toast.error('Failed to delete product')
    } finally {
      setDeleting(false)
    }
  }

  const handleEdit = () => {
    router.push(`/dashboard/inventory/${productId}/edit`)
  }

  const getStatusIcon = () => {
    if (!product) return null

    switch (product.status) {
      case 'in_stock':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'low_stock':
        return <AlertCircle className="h-5 w-5 text-yellow-500" />
      case 'out_of_stock':
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <Package className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusColor = () => {
    if (!product) return 'gray'

    switch (product.status) {
      case 'in_stock':
        return 'green'
      case 'low_stock':
        return 'yellow'
      case 'out_of_stock':
        return 'red'
      default:
        return 'gray'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading product...</p>
        </div>
      </div>
    )
  }

  if (!product) {
    return (
      <div className="text-center py-12">
        <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Product Not Found</h3>
        <p className="text-gray-600 mb-4">The product you're looking for doesn't exist.</p>
        <Button onClick={() => router.push('/dashboard/inventory')}>
          <ArrowLeft className="h-4 w-4 mr-2" />
          Back to Inventory
        </Button>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            onClick={() => router.push('/dashboard/inventory')}
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back to Inventory
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">{product.name}</h1>
            <p className="text-gray-600">Product Details</p>
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <Button
            onClick={handleEdit}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Edit className="h-4 w-4 mr-2" />
            Edit Product
          </Button>
          <Button
            variant="destructive"
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Trash2 className="h-4 w-4 mr-2" />
            )}
            {deleting ? 'Deleting...' : 'Delete'}
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Main Product Info */}
        <div className="lg:col-span-2 space-y-6">
          {/* Basic Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Package className="h-5 w-5 mr-2" />
                Basic Information
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Product Name</label>
                  <p className="text-lg font-semibold">{product.name}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">SKU</label>
                  <p className="font-mono text-gray-900">{product.sku}</p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Barcode</label>
                  <p className="font-mono text-gray-900">
                    {product.barcode || 'Not set'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Unit</label>
                  <p className="text-gray-900">{product.unit}</p>
                </div>
              </div>
              
              {product.description && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Description</label>
                  <p className="text-gray-900 mt-1">{product.description}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Pricing Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="h-5 w-5 mr-2" />
                Pricing Information
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Cost Price</label>
                  <p className="text-lg font-semibold text-gray-900">
                    {formatCurrency(product.cost_price)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Selling Price</label>
                  <p className="text-lg font-semibold text-green-600">
                    {formatCurrency(product.selling_price)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Profit Margin</label>
                  <p className="text-lg font-semibold text-blue-600">
                    {formatCurrency(product.selling_price - product.cost_price)}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Margin %</label>
                  <p className="text-lg font-semibold text-purple-600">
                    {product.cost_price > 0 
                      ? `${(((product.selling_price - product.cost_price) / product.cost_price) * 100).toFixed(1)}%`
                      : '0%'
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Category & Supplier */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Layers className="h-5 w-5 mr-2" />
                Category & Supplier
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Category</label>
                  <p className="text-gray-900">
                    {product.category?.name || 'No category assigned'}
                  </p>
                </div>
                <div>
                  <label className="text-sm font-medium text-gray-500">Supplier</label>
                  <p className="text-gray-900">
                    {product.supplier?.name || 'No supplier assigned'}
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Status Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Product Status</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-center space-x-2 mb-4">
                {getStatusIcon()}
                <Badge variant={getStatusColor() as any} className="capitalize">
                  {product.status.replace('_', ' ')}
                </Badge>
              </div>
              <div className="text-sm text-gray-600">
                {product.is_active ? 'Active in inventory' : 'Inactive'}
              </div>
            </CardContent>
          </Card>

          {/* Stock Information */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Hash className="h-5 w-5 mr-2" />
                Stock Levels
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Current Stock:</span>
                <span className="font-semibold">{product.current_stock} {product.unit}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-sm text-gray-500">Minimum Stock:</span>
                <span className="font-semibold">{product.minimum_stock} {product.unit}</span>
              </div>
              {product.maximum_stock && (
                <div className="flex justify-between">
                  <span className="text-sm text-gray-500">Maximum Stock:</span>
                  <span className="font-semibold">{product.maximum_stock} {product.unit}</span>
                </div>
              )}
              
              {/* Stock Level Progress */}
              <div className="mt-4">
                <div className="flex justify-between text-sm mb-1">
                  <span>Stock Level</span>
                  <span>{product.current_stock} / {product.maximum_stock || '∞'}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className={`h-2 rounded-full ${
                      product.current_stock <= product.minimum_stock
                        ? 'bg-red-500'
                        : product.current_stock <= product.minimum_stock * 2
                        ? 'bg-yellow-500'
                        : 'bg-green-500'
                    }`}
                    style={{
                      width: product.maximum_stock
                        ? `${Math.min((product.current_stock / product.maximum_stock) * 100, 100)}%`
                        : '50%'
                    }}
                  ></div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Product Image */}
          {product.image_url && (
            <Card>
              <CardHeader>
                <CardTitle>Product Image</CardTitle>
              </CardHeader>
              <CardContent>
                <img
                  src={product.image_url}
                  alt={product.name}
                  className="w-full h-48 object-cover rounded-lg"
                />
              </CardContent>
            </Card>
          )}

          {/* Quick Actions */}
          <Card>
            <CardHeader>
              <CardTitle>Quick Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => router.push(`/dashboard/inventory/${productId}/edit`)}
              >
                <Edit className="h-4 w-4 mr-2" />
                Edit Product
              </Button>
              <Button
                variant="outline"
                className="w-full justify-start"
                onClick={() => router.push('/dashboard/sales/new')}
              >
                <Package className="h-4 w-4 mr-2" />
                Sell This Product
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}