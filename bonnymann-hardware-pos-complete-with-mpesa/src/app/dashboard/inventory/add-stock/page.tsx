'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Select } from '@/components/ui/select'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { formatCurrency } from '@/lib/utils'
import {
  ArrowLeft,
  Package,
  Plus,
  Save,
  Loader2,
  Search
} from 'lucide-react'

interface Product {
  id: string
  name: string
  sku: string
  current_stock: number
  cost_price: number
  selling_price: number
  unit: string
}

interface StockAddition {
  product_id: string
  product_name: string
  quantity: number
  unit_cost: number
  reason: string
  notes: string
}

export default function AddStockPage() {
  const router = useRouter()
  const supabase = createClient()

  const [products, setProducts] = useState<Product[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null)
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  const [formData, setFormData] = useState<StockAddition>({
    product_id: '',
    product_name: '',
    quantity: 1,
    unit_cost: 0,
    reason: 'manual_addition',
    notes: ''
  })

  useEffect(() => {
    loadProducts()
  }, [])

  useEffect(() => {
    if (selectedProduct) {
      setFormData({
        ...formData,
        product_id: selectedProduct.id,
        product_name: selectedProduct.name,
        unit_cost: selectedProduct.cost_price || 0
      })
    }
  }, [selectedProduct])

  const loadProducts = async () => {
    try {
      setLoading(true)
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant')
        return
      }

      const { data, error } = await (supabase as any)
        .from('products')
        .select('id, name, sku, current_stock, cost_price, selling_price, unit')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .order('name')

      if (error) throw error
      setProducts(data || [])
    } catch (error: any) {
      console.error('Error loading products:', error)
      toast.error('Failed to load products')
    } finally {
      setLoading(false)
    }
  }

  const filteredProducts = products.filter(product =>
    product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    product.sku.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const saveStockAddition = async () => {
    if (!formData.product_id) {
      toast.error('Please select a product')
      return
    }

    if (formData.quantity <= 0) {
      toast.error('Quantity must be greater than 0')
      return
    }

    if (formData.unit_cost < 0) {
      toast.error('Unit cost cannot be negative')
      return
    }

    setSaving(true)

    try {
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant')
        return
      }

      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        toast.error('Not authenticated')
        return
      }

      // Get current product
      const { data: product, error: productError } = await (supabase as any)
        .from('products')
        .select('current_stock, cost_price')
        .eq('id', formData.product_id)
        .single()

      if (productError) throw productError

      const newStock = product.current_stock + formData.quantity

      // Update product stock and cost
      const { error: updateError } = await (supabase as any)
        .from('products')
        .update({
          current_stock: newStock,
          cost_price: formData.unit_cost // Update to new cost
        })
        .eq('id', formData.product_id)

      if (updateError) {
        console.error('Product update error:', updateError)
        throw new Error(`Failed to update product stock: ${updateError.message}`)
      }

      // Create stock movement record
      const { error: movementError } = await (supabase as any)
        .from('stock_movements')
        .insert([{
          product_id: formData.product_id,
          movement_type: 'adjustment',
          quantity_change: formData.quantity,
          notes: `Manual stock addition: ${formData.notes || formData.reason}`,
          reference_type: 'manual_addition',
          reference_id: null,
          created_by: user.id
        }])

      if (movementError) {
        console.error('Stock movement creation error:', movementError)
        // Don't throw - stock was already updated
        console.warn('Stock updated but movement record failed')
      }

      toast.success(`Added ${formData.quantity} ${selectedProduct?.unit || 'units'} to ${formData.product_name}`)
      
      // Reset form
      setFormData({
        product_id: '',
        product_name: '',
        quantity: 1,
        unit_cost: 0,
        reason: 'manual_addition',
        notes: ''
      })
      setSelectedProduct(null)
      setSearchQuery('')
      
      // Reload products to get updated stock
      await loadProducts()
    } catch (error: any) {
      console.error('Error adding stock:', error)
      toast.error(error.message || 'Failed to add stock')
    } finally {
      setSaving(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <div className="mb-6">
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
              <h1 className="text-3xl font-bold text-gray-900">Add Stock Manually</h1>
              <p className="text-gray-600 mt-1">Add items directly to inventory without a purchase order</p>
            </div>
          </div>
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Stock Addition</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Product Selection */}
            <div>
              <Label htmlFor="product_search">Search Product *</Label>
              <div className="relative mt-1">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  id="product_search"
                  placeholder="Search by name or SKU..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              {searchQuery && filteredProducts.length > 0 && (
                <div className="mt-2 border rounded-lg max-h-60 overflow-y-auto">
                  {filteredProducts.map((product) => (
                    <div
                      key={product.id}
                      className="p-3 hover:bg-gray-50 cursor-pointer border-b last:border-b-0"
                      onClick={() => {
                        setSelectedProduct(product)
                        setSearchQuery('')
                      }}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <p className="font-medium">{product.name}</p>
                          <p className="text-sm text-gray-500">SKU: {product.sku} | Current Stock: {product.current_stock} {product.unit}</p>
                        </div>
                        <Package className="h-5 w-5 text-gray-400" />
                      </div>
                    </div>
                  ))}
                </div>
              )}
              {selectedProduct && (
                <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="font-medium text-blue-900">{selectedProduct.name}</p>
                      <p className="text-sm text-blue-700">SKU: {selectedProduct.sku} | Current: {selectedProduct.current_stock} {selectedProduct.unit}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSelectedProduct(null)
                        setFormData({ ...formData, product_id: '', product_name: '' })
                      }}
                    >
                      Clear
                    </Button>
                  </div>
                </div>
              )}
            </div>

            {selectedProduct && (
              <>
                {/* Quantity */}
                <div>
                  <Label htmlFor="quantity">Quantity to Add *</Label>
                  <Input
                    id="quantity"
                    type="number"
                    min="1"
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 0 })}
                    placeholder="Enter quantity"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Current stock: {selectedProduct.current_stock} {selectedProduct.unit} | 
                    After addition: {selectedProduct.current_stock + formData.quantity} {selectedProduct.unit}
                  </p>
                </div>

                {/* Unit Cost */}
                <div>
                  <Label htmlFor="unit_cost">Unit Cost *</Label>
                  <Input
                    id="unit_cost"
                    type="number"
                    min="0"
                    step="0.01"
                    value={formData.unit_cost}
                    onChange={(e) => setFormData({ ...formData, unit_cost: parseFloat(e.target.value) || 0 })}
                    placeholder="Enter unit cost"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Current cost: {formatCurrency(selectedProduct.cost_price || 0)} | 
                    New cost: {formatCurrency(formData.unit_cost)} | 
                    Total: {formatCurrency(formData.quantity * formData.unit_cost)}
                  </p>
                </div>

                {/* Reason */}
                <div>
                  <Label htmlFor="reason">Reason</Label>
                  <Select
                    id="reason"
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  >
                    <option value="manual_addition">Manual Addition</option>
                    <option value="found_stock">Found Stock</option>
                    <option value="returned_goods">Returned Goods</option>
                    <option value="adjustment">Stock Adjustment</option>
                    <option value="other">Other</option>
                  </Select>
                </div>

                {/* Notes */}
                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Additional notes about this stock addition..."
                    rows={3}
                  />
                </div>

                {/* Summary */}
                <div className="border-t pt-4">
                  <div className="flex justify-between items-center mb-4">
                    <span className="text-sm text-gray-600">Total Cost:</span>
                    <span className="text-lg font-semibold">{formatCurrency(formData.quantity * formData.unit_cost)}</span>
                  </div>
                  <Button
                    onClick={saveStockAddition}
                    className="w-full"
                    disabled={saving}
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Add Stock to Inventory
                  </Button>
                </div>
              </>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

