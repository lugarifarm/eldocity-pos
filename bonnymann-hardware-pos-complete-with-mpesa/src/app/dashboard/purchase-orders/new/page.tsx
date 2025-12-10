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
  Plus,
  Trash2,
  ArrowLeft,
  Save,
  Send,
  Loader2,
  Package
} from 'lucide-react'

interface PurchaseOrderItem {
  id: string
  product_id?: string
  product_name: string
  product_sku?: string
  description?: string
  quantity_ordered: number
  unit_cost: number
  line_total: number
}

interface Supplier {
  id: string
  name: string
}

interface Product {
  id: string
  name: string
  sku: string
  cost_price: number
  current_stock: number
  minimum_stock: number
}

export default function NewPurchaseOrderPage() {
  const router = useRouter()
  const supabase = createClient()
  
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  
  const [formData, setFormData] = useState({
    supplier_id: '',
    order_date: new Date().toISOString().split('T')[0],
    expected_delivery_date: '',
    notes: ''
  })
  
  const [items, setItems] = useState<PurchaseOrderItem[]>([])
  const [taxRate, setTaxRate] = useState(0)

  useEffect(() => {
    loadData()
  }, [])

  useEffect(() => {
    // Check for pre-filled product from reorder alert after products are loaded
    if (products.length > 0) {
      const urlParams = new URLSearchParams(window.location.search)
      const productId = urlParams.get('product')
      if (productId) {
        prefillProduct(productId)
      }
    }
  }, [products])

  const prefillProduct = (productId: string) => {
    const product = products.find(p => p.id === productId)
    if (product && !items.some(item => item.product_id === productId)) {
      // Add item with suggested reorder quantity
      const suggestedQty = Math.max(
        (product.minimum_stock || 10) * 2 - product.current_stock,
        product.minimum_stock || 10
      )
      const newItem: PurchaseOrderItem = {
        id: `item-${Date.now()}`,
        product_id: product.id,
        product_name: product.name,
        product_sku: product.sku,
        quantity_ordered: suggestedQty,
        unit_cost: product.cost_price || 0,
        line_total: suggestedQty * (product.cost_price || 0)
      }
      setItems([...items, newItem])
      toast.success(`Added ${product.name} with suggested reorder quantity: ${suggestedQty}`)
    }
  }

  const loadData = async () => {
    try {
      setLoading(true)
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant')
        return
      }

      // Load suppliers
      const { data: suppliersData, error: suppliersError } = await (supabase as any)
        .from('suppliers')
        .select('id, name')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .order('name')

      if (suppliersError) throw suppliersError
      setSuppliers(suppliersData || [])

      // Load products
      const { data: productsData, error: productsError } = await (supabase as any)
        .from('products')
        .select('id, name, sku, cost_price, current_stock, minimum_stock')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .order('name')

      if (productsError) throw productsError
      setProducts(productsData || [])

      // Load tax rate from business settings
      const { data: settings } = await (supabase as any)
        .from('business_settings')
        .select('tax_rate')
        .eq('tenant_id', tenantId)
        .single()

      if (settings?.tax_rate) {
        setTaxRate(settings.tax_rate)
      }
    } catch (error: any) {
      console.error('Error loading data:', error)
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const addItem = () => {
    const newItem: PurchaseOrderItem = {
      id: `item-${Date.now()}`,
      product_id: '',
      product_name: '',
      product_sku: '',
      quantity_ordered: 1,
      unit_cost: 0,
      line_total: 0
    }
    setItems([...items, newItem])
  }

  const removeItem = (id: string) => {
    setItems(items.filter(item => item.id !== id))
  }

  const updateItem = (id: string, field: keyof PurchaseOrderItem, value: any) => {
    setItems(items.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value }
        
        // If product is selected, update product details
        if (field === 'product_id' && value) {
          const product = products.find(p => p.id === value)
          if (product) {
            updated.product_name = product.name
            updated.product_sku = product.sku
            updated.unit_cost = product.cost_price || 0
          }
        }
        
        // Calculate line total
        if (field === 'quantity_ordered' || field === 'unit_cost') {
          updated.line_total = updated.quantity_ordered * updated.unit_cost
        } else if (field === 'line_total') {
          // If line total is manually changed, recalculate unit cost
          if (updated.quantity_ordered > 0) {
            updated.unit_cost = value / updated.quantity_ordered
          }
        }
        
        return updated
      }
      return item
    }))
  }

  const calculateTotals = () => {
    const subtotal = items.reduce((sum, item) => sum + item.line_total, 0)
    const tax = subtotal * (taxRate / 100)
    const total = subtotal + tax
    return { subtotal, tax, total }
  }

  const generatePONumber = async (): Promise<string> => {
    const tenantId = await getUserTenantId()
    if (!tenantId) throw new Error('Unable to determine tenant')

    const { data: lastPO } = await (supabase as any)
      .from('purchase_orders')
      .select('po_number')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    let nextNumber = 1
    if (lastPO?.po_number) {
      const match = lastPO.po_number.match(/PO-(\d+)/)
      if (match) {
        nextNumber = parseInt(match[1]) + 1
      }
    }

    return `PO-${nextNumber.toString().padStart(4, '0')}`
  }

  const savePurchaseOrder = async (status: 'draft' | 'sent' = 'draft') => {
    if (!formData.supplier_id) {
      toast.error('Please select a supplier')
      return
    }

    if (items.length === 0) {
      toast.error('Please add at least one item')
      return
    }

    if (items.some(item => !item.product_name || item.quantity_ordered <= 0 || item.unit_cost <= 0)) {
      toast.error('Please fill in all item details correctly')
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

      const poNumber = await generatePONumber()
      const { subtotal, tax, total } = calculateTotals()

      // Create purchase order
      const { data: purchaseOrder, error: poError } = await (supabase as any)
        .from('purchase_orders')
        .insert([{
          po_number: poNumber,
          supplier_id: formData.supplier_id,
          order_date: formData.order_date,
          expected_delivery_date: formData.expected_delivery_date || null,
          status: status,
          subtotal: subtotal,
          tax_amount: tax,
          total_amount: total,
          notes: formData.notes || null,
          created_by: user.id,
          tenant_id: tenantId
        }])
        .select()
        .single()

      if (poError) {
        console.error('Purchase order creation error:', poError)
        throw new Error(`Failed to create purchase order: ${poError.message}`)
      }

      // Create purchase order items
      const orderItems = items.map(item => ({
        purchase_order_id: purchaseOrder.id,
        product_id: item.product_id || null,
        product_name: item.product_name,
        product_sku: item.product_sku || null,
        description: item.description || null,
        quantity_ordered: item.quantity_ordered,
        unit_cost: item.unit_cost,
        line_total: item.line_total,
        tenant_id: tenantId
      }))

      const { error: itemsError } = await (supabase as any)
        .from('purchase_order_items')
        .insert(orderItems)

      if (itemsError) {
        console.error('Purchase order items creation error:', itemsError)
        // Try to delete the purchase order if items creation fails
        await (supabase as any).from('purchase_orders').delete().eq('id', purchaseOrder.id)
        throw new Error(`Failed to create purchase order items: ${itemsError.message}`)
      }

      toast.success(`Purchase order ${poNumber} ${status === 'draft' ? 'saved' : 'sent'} successfully!`)
      router.push('/dashboard/purchase-orders')
    } catch (error: any) {
      console.error('Error saving purchase order:', error)
      toast.error(error.message || 'Failed to save purchase order')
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

  const { subtotal, tax, total } = calculateTotals()

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center space-x-4 mb-4">
            <Button
              variant="outline"
              onClick={() => router.back()}
              className="flex items-center"
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-3xl font-bold text-gray-900">New Purchase Order</h1>
              <p className="text-gray-600 mt-1">Create a new purchase order for stock procurement</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Supplier & Dates */}
            <Card>
              <CardHeader>
                <CardTitle>Order Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="supplier">Supplier *</Label>
                  <Select
                    id="supplier"
                    value={formData.supplier_id}
                    onChange={(e) => setFormData({ ...formData, supplier_id: e.target.value })}
                  >
                    <option value="">Select supplier</option>
                    {suppliers.map((supplier) => (
                      <option key={supplier.id} value={supplier.id}>
                        {supplier.name}
                      </option>
                    ))}
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="order_date">Order Date *</Label>
                    <Input
                      id="order_date"
                      type="date"
                      value={formData.order_date}
                      onChange={(e) => setFormData({ ...formData, order_date: e.target.value })}
                    />
                  </div>
                  <div>
                    <Label htmlFor="expected_delivery_date">Expected Delivery Date</Label>
                    <Input
                      id="expected_delivery_date"
                      type="date"
                      value={formData.expected_delivery_date}
                      onChange={(e) => setFormData({ ...formData, expected_delivery_date: e.target.value })}
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Additional notes or instructions..."
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Items */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle>Items</CardTitle>
                  <Button onClick={addItem} size="sm">
                    <Plus className="h-4 w-4 mr-2" />
                    Add Item
                  </Button>
                </div>
              </CardHeader>
              <CardContent>
                {items.length === 0 ? (
                  <div className="text-center py-8 text-gray-500">
                    <Package className="h-12 w-12 mx-auto mb-4 text-gray-400" />
                    <p>No items added yet</p>
                    <Button onClick={addItem} variant="outline" className="mt-4">
                      <Plus className="h-4 w-4 mr-2" />
                      Add First Item
                    </Button>
                  </div>
                ) : (
                  <div className="space-y-4">
                    {items.map((item, index) => (
                      <div key={item.id} className="border rounded-lg p-4 space-y-3">
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-medium text-gray-700">Item {index + 1}</span>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeItem(item.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>

                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                          <div>
                            <Label>Product *</Label>
                            <Select
                              value={item.product_id || ''}
                              onChange={(e) => updateItem(item.id, 'product_id', e.target.value)}
                            >
                              <option value="">Select product</option>
                              {products.map((product) => (
                                <option key={product.id} value={product.id}>
                                  {product.name} ({product.sku})
                                </option>
                              ))}
                            </Select>
                          </div>

                          <div>
                            <Label>Quantity *</Label>
                            <Input
                              type="number"
                              min="1"
                              value={item.quantity_ordered}
                              onChange={(e) => updateItem(item.id, 'quantity_ordered', parseInt(e.target.value) || 0)}
                            />
                          </div>

                          <div>
                            <Label>Unit Cost *</Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.unit_cost}
                              onChange={(e) => updateItem(item.id, 'unit_cost', parseFloat(e.target.value) || 0)}
                            />
                          </div>

                          <div>
                            <Label>Line Total</Label>
                            <Input
                              type="number"
                              min="0"
                              step="0.01"
                              value={item.line_total.toFixed(2)}
                              readOnly
                              className="bg-gray-50"
                            />
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Summary */}
          <div className="lg:col-span-1">
            <Card className="sticky top-6">
              <CardHeader>
                <CardTitle>Summary</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Subtotal:</span>
                    <span className="font-medium">{formatCurrency(subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Tax ({taxRate}%):</span>
                    <span className="font-medium">{formatCurrency(tax)}</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between font-semibold">
                    <span>Total:</span>
                    <span>{formatCurrency(total)}</span>
                  </div>
                </div>

                <div className="pt-4 space-y-2">
                  <Button
                    onClick={() => savePurchaseOrder('draft')}
                    variant="outline"
                    className="w-full"
                    disabled={saving}
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 mr-2" />
                    )}
                    Save as Draft
                  </Button>
                  <Button
                    onClick={() => savePurchaseOrder('sent')}
                    className="w-full"
                    disabled={saving}
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4 mr-2" />
                    )}
                    Send Purchase Order
                  </Button>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}

