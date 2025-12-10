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
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { formatCurrency } from '@/lib/utils'
import {
  ArrowLeft,
  Package,
  Save,
  Loader2,
  CheckCircle
} from 'lucide-react'

interface PurchaseOrderItem {
  id: string
  product_id: string | null
  product_name: string
  product_sku: string | null
  quantity_ordered: number
  quantity_received: number
  unit_cost: number
  line_total: number
}

interface ReceivingItem {
  po_item_id: string
  product_id: string | null
  product_name: string
  quantity_ordered: number
  quantity_received: number
  quantity_to_receive: number
  unit_cost: number
  line_total: number
}

export default function ReceiveStockPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const poId = params.id as string

  const [poItems, setPoItems] = useState<PurchaseOrderItem[]>([])
  const [receivingItems, setReceivingItems] = useState<ReceivingItem[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [receivingDate, setReceivingDate] = useState(new Date().toISOString().split('T')[0])
  const [notes, setNotes] = useState('')

  useEffect(() => {
    if (poId) {
      loadPurchaseOrderItems()
    }
  }, [poId])

  const loadPurchaseOrderItems = async () => {
    try {
      setLoading(true)
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant')
        return
      }

      const { data, error } = await (supabase as any)
        .from('purchase_order_items')
        .select('*')
        .eq('purchase_order_id', poId)
        .eq('tenant_id', tenantId)
        .order('product_name')

      if (error) throw error

      setPoItems(data || [])

      // Initialize receiving items
      const receiving = (data || []).map((item: PurchaseOrderItem) => {
        const remaining = item.quantity_ordered - item.quantity_received
        return {
          po_item_id: item.id,
          product_id: item.product_id,
          product_name: item.product_name,
          quantity_ordered: item.quantity_ordered,
          quantity_received: item.quantity_received,
          quantity_to_receive: remaining > 0 ? remaining : 0,
          unit_cost: item.unit_cost,
          line_total: 0
        }
      })
      setReceivingItems(receiving)
    } catch (error: any) {
      console.error('Error loading purchase order items:', error)
      toast.error('Failed to load purchase order items')
    } finally {
      setLoading(false)
    }
  }

  const updateReceivingItem = (poItemId: string, quantity: number) => {
    setReceivingItems(receivingItems.map(item => {
      if (item.po_item_id === poItemId) {
        const qty = Math.max(0, Math.min(quantity, item.quantity_ordered - item.quantity_received))
        return {
          ...item,
          quantity_to_receive: qty,
          line_total: qty * item.unit_cost
        }
      }
      return item
    }))
  }

  const generateReceivingNumber = async (): Promise<string> => {
    const tenantId = await getUserTenantId()
    if (!tenantId) throw new Error('Unable to determine tenant')

    const { data: lastReceiving } = await (supabase as any)
      .from('stock_receivings')
      .select('receiving_number')
      .eq('tenant_id', tenantId)
      .order('created_at', { ascending: false })
      .limit(1)
      .single()

    let nextNumber = 1
    if (lastReceiving?.receiving_number) {
      const match = lastReceiving.receiving_number.match(/REC-(\d+)/)
      if (match) {
        nextNumber = parseInt(match[1]) + 1
      }
    }

    return `REC-${nextNumber.toString().padStart(4, '0')}`
  }

  const saveReceiving = async () => {
    const itemsToReceive = receivingItems.filter(item => item.quantity_to_receive > 0)
    
    if (itemsToReceive.length === 0) {
      toast.error('Please specify quantities to receive')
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

      // Get purchase order info
      const { data: purchaseOrder } = await (supabase as any)
        .from('purchase_orders')
        .select('supplier_id')
        .eq('id', poId)
        .single()

      const receivingNumber = await generateReceivingNumber()
      const totalCost = itemsToReceive.reduce((sum, item) => sum + item.line_total, 0)

      // Create stock receiving record
      const { data: receiving, error: receivingError } = await (supabase as any)
        .from('stock_receivings')
        .insert([{
          purchase_order_id: poId,
          receiving_number: receivingNumber,
          receiving_date: receivingDate,
          supplier_id: purchaseOrder?.supplier_id || null,
          total_items: itemsToReceive.length,
          total_cost: totalCost,
          notes: notes || null,
          received_by: user.id,
          tenant_id: tenantId
        }])
        .select()
        .single()

      if (receivingError) {
        console.error('Receiving creation error:', receivingError)
        throw new Error(`Failed to create receiving record: ${receivingError.message}`)
      }

      // Create receiving items and update inventory
      for (const item of itemsToReceive) {
        // Create receiving item
        const { error: itemError } = await (supabase as any)
          .from('stock_receiving_items')
          .insert([{
            stock_receiving_id: receiving.id,
            purchase_order_item_id: item.po_item_id,
            product_id: item.product_id,
            product_name: item.product_name,
            quantity_received: item.quantity_to_receive,
            unit_cost: item.unit_cost,
            line_total: item.line_total,
            tenant_id: tenantId
          }])

        if (itemError) {
          console.error('Receiving item creation error:', itemError)
          throw new Error(`Failed to create receiving item: ${itemError.message}`)
        }

        // Update purchase order item quantity_received
        const poItem = poItems.find(poi => poi.id === item.po_item_id)
        if (poItem) {
          const newQuantityReceived = poItem.quantity_received + item.quantity_to_receive
          const { error: updateError } = await (supabase as any)
            .from('purchase_order_items')
            .update({ quantity_received: newQuantityReceived })
            .eq('id', item.po_item_id)

          if (updateError) {
            console.error('PO item update error:', updateError)
            throw new Error(`Failed to update purchase order item: ${updateError.message}`)
          }
        }

        // Update product stock and cost using weighted average
        if (item.product_id) {
          // Get current product
          const { data: product, error: productError } = await (supabase as any)
            .from('products')
            .select('current_stock, cost_price')
            .eq('id', item.product_id)
            .single()

          if (!productError && product) {
            const currentStock = product.current_stock || 0
            const currentCost = product.cost_price || 0
            const quantityReceived = item.quantity_to_receive
            const newUnitCost = item.unit_cost

            // Calculate weighted average cost
            // Formula: ((current_stock * current_cost) + (new_quantity * new_cost)) / (current_stock + new_quantity)
            let newCostPrice = newUnitCost // Default to new cost if no existing stock
            
            if (currentStock > 0 && currentCost > 0) {
              const totalCurrentValue = currentStock * currentCost
              const totalNewValue = quantityReceived * newUnitCost
              const totalQuantity = currentStock + quantityReceived
              newCostPrice = (totalCurrentValue + totalNewValue) / totalQuantity
            }

            const newStock = currentStock + quantityReceived

            // Update product with weighted average cost
            const { error: stockError } = await (supabase as any)
              .from('products')
              .update({
                current_stock: newStock,
                cost_price: parseFloat(newCostPrice.toFixed(2)) // Weighted average cost
              })
              .eq('id', item.product_id)

            if (stockError) {
              console.error('Product stock update error:', stockError)
              throw new Error(`Failed to update product stock: ${stockError.message}`)
            }

            // Create stock movement record with cost details
            await (supabase as any)
              .from('stock_movements')
              .insert([{
                product_id: item.product_id,
                movement_type: 'purchase',
                quantity_change: quantityReceived,
                notes: `Received from ${receivingNumber} | Cost: ${formatCurrency(newUnitCost)} | Avg Cost: ${formatCurrency(newCostPrice)}`,
                reference_type: 'purchase_order',
                reference_id: poId,
                created_by: user.id
              }])
          }
        }
      }

      toast.success(`Stock received successfully! Receiving #${receivingNumber}`)
      router.push(`/dashboard/purchase-orders/${poId}`)
    } catch (error: any) {
      console.error('Error saving receiving:', error)
      toast.error(error.message || 'Failed to receive stock')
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

  const totalCost = receivingItems.reduce((sum, item) => sum + item.line_total, 0)
  const itemsToReceive = receivingItems.filter(item => item.quantity_to_receive > 0).length

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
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
              <h1 className="text-3xl font-bold text-gray-900">Receive Stock</h1>
              <p className="text-gray-600 mt-1">Receive items from purchase order</p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Receiving Details */}
            <Card>
              <CardHeader>
                <CardTitle>Receiving Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="receiving_date">Receiving Date *</Label>
                  <Input
                    id="receiving_date"
                    type="date"
                    value={receivingDate}
                    onChange={(e) => setReceivingDate(e.target.value)}
                  />
                </div>
                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Additional notes about this receiving..."
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Items to Receive */}
            <Card>
              <CardHeader>
                <CardTitle>Items to Receive</CardTitle>
              </CardHeader>
              <CardContent>
                {receivingItems.length === 0 ? (
                  <p className="text-center py-8 text-gray-500">No items to receive</p>
                ) : (
                  <div className="space-y-4">
                    {receivingItems.map((item) => {
                      const remaining = item.quantity_ordered - item.quantity_received
                      return (
                        <div key={item.po_item_id} className="border rounded-lg p-4">
                          <div className="flex items-start justify-between mb-3">
                            <div className="flex-1">
                              <h4 className="font-medium">{item.product_name}</h4>
                              <p className="text-sm text-gray-600 mt-1">
                                Ordered: {item.quantity_ordered} | 
                                Already Received: {item.quantity_received} | 
                                Remaining: {remaining}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-sm text-gray-600">Unit Cost</p>
                              <p className="font-medium">{formatCurrency(item.unit_cost)}</p>
                            </div>
                          </div>
                          <div className="grid grid-cols-2 gap-4">
                            <div>
                              <Label>Quantity to Receive</Label>
                              <Input
                                type="number"
                                min="0"
                                max={remaining}
                                value={item.quantity_to_receive}
                                onChange={(e) => updateReceivingItem(item.po_item_id, parseInt(e.target.value) || 0)}
                              />
                              <p className="text-xs text-gray-500 mt-1">
                                Max: {remaining}
                              </p>
                            </div>
                            <div>
                              <Label>Line Total</Label>
                              <Input
                                type="number"
                                value={item.line_total.toFixed(2)}
                                readOnly
                                className="bg-gray-50"
                              />
                            </div>
                          </div>
                        </div>
                      )
                    })}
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
                    <span className="text-gray-600">Items:</span>
                    <span className="font-medium">{itemsToReceive}</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between font-semibold">
                    <span>Total Cost:</span>
                    <span>{formatCurrency(totalCost)}</span>
                  </div>
                </div>

                <div className="pt-4">
                  <Button
                    onClick={saveReceiving}
                    className="w-full"
                    disabled={saving || itemsToReceive === 0}
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <CheckCircle className="h-4 w-4 mr-2" />
                    )}
                    Receive Stock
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

