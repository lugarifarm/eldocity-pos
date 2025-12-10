'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { createClient } from '@/lib/supabase/client'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { formatCurrency } from '@/lib/utils'
import {
  ArrowLeft,
  Package,
  Loader2,
  Calendar,
  DollarSign,
  User
} from 'lucide-react'

interface ReceivingRecord {
  id: string
  receiving_number: string
  receiving_date: string
  total_items: number
  total_cost: number
  notes: string | null
  received_by: string | null
  receiver?: { email: string } | null
  items: ReceivingItem[]
}

interface ReceivingItem {
  id: string
  product_name: string
  quantity_received: number
  unit_cost: number
  line_total: number
}

export default function PurchaseOrderHistoryPage() {
  const router = useRouter()
  const params = useParams()
  const supabase = createClient()
  const poId = params.id as string

  const [receivings, setReceivings] = useState<ReceivingRecord[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (poId) {
      loadReceivingHistory()
    }
  }, [poId])

  const loadReceivingHistory = async () => {
    try {
      setLoading(true)
      const tenantId = await getUserTenantId()
      if (!tenantId) return

      const { data, error } = await (supabase as any)
        .from('stock_receivings')
        .select(`
          *,
          receiver:profiles(id, email),
          items:stock_receiving_items(*)
        `)
        .eq('purchase_order_id', poId)
        .eq('tenant_id', tenantId)
        .order('receiving_date', { ascending: false })

      if (error) throw error
      setReceivings(data || [])
    } catch (error: any) {
      console.error('Error loading receiving history:', error)
    } finally {
      setLoading(false)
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
              <h1 className="text-3xl font-bold text-gray-900">Receiving History</h1>
              <p className="text-gray-600 mt-1">Complete audit trail of stock received</p>
            </div>
          </div>
        </div>

        {receivings.length === 0 ? (
          <Card>
            <CardContent className="p-12 text-center">
              <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600">No receiving records found</p>
            </CardContent>
          </Card>
        ) : (
          <div className="space-y-4">
            {receivings.map((receiving) => (
              <Card key={receiving.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="flex items-center">
                        <Package className="h-5 w-5 mr-2" />
                        {receiving.receiving_number}
                      </CardTitle>
                      <div className="flex items-center space-x-4 mt-2 text-sm text-gray-600">
                        <div className="flex items-center">
                          <Calendar className="h-4 w-4 mr-1" />
                          {new Date(receiving.receiving_date).toLocaleDateString()}
                        </div>
                        <div className="flex items-center">
                          <DollarSign className="h-4 w-4 mr-1" />
                          {formatCurrency(receiving.total_cost)}
                        </div>
                        <div className="flex items-center">
                          <Package className="h-4 w-4 mr-1" />
                          {receiving.total_items} items
                        </div>
                        {receiving.receiver && (
                          <div className="flex items-center">
                            <User className="h-4 w-4 mr-1" />
                            {receiving.receiver.email}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  {receiving.items && receiving.items.length > 0 && (
                    <div className="mt-4">
                      <h4 className="font-medium mb-2">Items Received:</h4>
                      <div className="overflow-x-auto">
                        <table className="w-full text-sm">
                          <thead>
                            <tr className="border-b">
                              <th className="text-left p-2">Product</th>
                              <th className="text-right p-2">Quantity</th>
                              <th className="text-right p-2">Unit Cost</th>
                              <th className="text-right p-2">Total</th>
                            </tr>
                          </thead>
                          <tbody>
                            {receiving.items.map((item) => (
                              <tr key={item.id} className="border-b">
                                <td className="p-2">{item.product_name}</td>
                                <td className="p-2 text-right">{item.quantity_received}</td>
                                <td className="p-2 text-right">{formatCurrency(item.unit_cost)}</td>
                                <td className="p-2 text-right font-medium">{formatCurrency(item.line_total)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                  {receiving.notes && (
                    <div className="mt-4 pt-4 border-t">
                      <p className="text-sm text-gray-600">
                        <strong>Notes:</strong> {receiving.notes}
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}

