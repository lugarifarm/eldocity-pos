'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { formatCurrency } from '@/lib/utils'
import {
  ArrowLeft,
  Package,
  CheckCircle,
  Clock,
  XCircle,
  FileText,
  Loader2,
  Printer,
  History
} from 'lucide-react'

interface PurchaseOrder {
  id: string
  po_number: string
  supplier_id: string | null
  supplier?: { name: string } | null
  order_date: string
  expected_delivery_date: string | null
  status: string
  subtotal: number
  tax_amount: number
  total_amount: number
  notes: string | null
  created_at: string
  items: PurchaseOrderItem[]
}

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

export default function PurchaseOrderDetailPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const poId = params.id as string

  const [order, setOrder] = useState<PurchaseOrder | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (poId) {
      loadPurchaseOrder()
    }
  }, [poId])

  const loadPurchaseOrder = async () => {
    try {
      setLoading(true)
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant')
        return
      }

      const { data, error } = await (supabase as any)
        .from('purchase_orders')
        .select(`
          *,
          supplier:suppliers(id, name),
          items:purchase_order_items(*)
        `)
        .eq('id', poId)
        .eq('tenant_id', tenantId)
        .single()

      if (error) throw error
      setOrder(data)
    } catch (error: any) {
      console.error('Error loading purchase order:', error)
      toast.error('Failed to load purchase order')
    } finally {
      setLoading(false)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-800'
      case 'sent': return 'bg-blue-100 text-blue-800'
      case 'partial': return 'bg-yellow-100 text-yellow-800'
      case 'received': return 'bg-green-100 text-green-800'
      case 'cancelled': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'draft': return <FileText className="h-4 w-4" />
      case 'sent': return <Clock className="h-4 w-4" />
      case 'partial': return <Package className="h-4 w-4" />
      case 'received': return <CheckCircle className="h-4 w-4" />
      case 'cancelled': return <XCircle className="h-4 w-4" />
      default: return <FileText className="h-4 w-4" />
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    )
  }

  if (!order) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <Card>
          <CardContent className="p-12 text-center">
            <p className="text-gray-600">Purchase order not found</p>
            <Button onClick={() => router.back()} className="mt-4">
              <ArrowLeft className="h-4 w-4 mr-2" />
              Go Back
            </Button>
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center justify-between">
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
                <h1 className="text-3xl font-bold text-gray-900">{order.po_number}</h1>
                <p className="text-gray-600 mt-1">Purchase Order Details</p>
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <span className={`px-3 py-1 rounded-full text-sm font-medium flex items-center space-x-1 ${getStatusColor(order.status)}`}>
                {getStatusIcon(order.status)}
                <span className="ml-1 capitalize">{order.status}</span>
              </span>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  onClick={() => router.push(`/dashboard/purchase-orders/${order.id}/history`)}
                >
                  <History className="h-4 w-4 mr-2" />
                  History
                </Button>
                {order.status !== 'received' && order.status !== 'cancelled' && (
                  <Button
                    onClick={() => router.push(`/dashboard/purchase-orders/${order.id}/receive`)}
                  >
                    <Package className="h-4 w-4 mr-2" />
                    Receive Stock
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Order Info */}
            <Card>
              <CardHeader>
                <CardTitle>Order Information</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Supplier</p>
                    <p className="font-medium">{order.supplier?.name || 'N/A'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Order Date</p>
                    <p className="font-medium">{new Date(order.order_date).toLocaleDateString()}</p>
                  </div>
                  {order.expected_delivery_date && (
                    <div>
                      <p className="text-sm text-gray-600">Expected Delivery</p>
                      <p className="font-medium">{new Date(order.expected_delivery_date).toLocaleDateString()}</p>
                    </div>
                  )}
                  <div>
                    <p className="text-sm text-gray-600">Status</p>
                    <p className="font-medium capitalize">{order.status}</p>
                  </div>
                </div>
                {order.notes && (
                  <div className="mt-4 pt-4 border-t">
                    <p className="text-sm text-gray-600 mb-1">Notes</p>
                    <p className="text-sm">{order.notes}</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Items */}
            <Card>
              <CardHeader>
                <CardTitle>Items ({order.items.length})</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b">
                        <th className="text-left p-2 text-sm font-medium text-gray-600">Product</th>
                        <th className="text-right p-2 text-sm font-medium text-gray-600">Ordered</th>
                        <th className="text-right p-2 text-sm font-medium text-gray-600">Received</th>
                        <th className="text-right p-2 text-sm font-medium text-gray-600">Unit Cost</th>
                        <th className="text-right p-2 text-sm font-medium text-gray-600">Total</th>
                      </tr>
                    </thead>
                    <tbody>
                      {order.items.map((item) => (
                        <tr key={item.id} className="border-b">
                          <td className="p-2">
                            <div>
                              <p className="font-medium">{item.product_name}</p>
                              {item.product_sku && (
                                <p className="text-xs text-gray-500">SKU: {item.product_sku}</p>
                              )}
                            </div>
                          </td>
                          <td className="p-2 text-right">{item.quantity_ordered}</td>
                          <td className="p-2 text-right">
                            <span className={item.quantity_received < item.quantity_ordered ? 'text-yellow-600' : 'text-green-600'}>
                              {item.quantity_received}
                            </span>
                          </td>
                          <td className="p-2 text-right">{formatCurrency(item.unit_cost)}</td>
                          <td className="p-2 text-right font-medium">{formatCurrency(item.line_total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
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
                    <span className="font-medium">{formatCurrency(order.subtotal)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-600">Tax:</span>
                    <span className="font-medium">{formatCurrency(order.tax_amount)}</span>
                  </div>
                  <div className="border-t pt-2 flex justify-between font-semibold">
                    <span>Total:</span>
                    <span>{formatCurrency(order.total_amount)}</span>
                  </div>
                </div>

                <div className="pt-4 space-y-2">
                  <Button
                    variant="outline"
                    className="w-full"
                    onClick={() => window.print()}
                  >
                    <Printer className="h-4 w-4 mr-2" />
                    Print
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

