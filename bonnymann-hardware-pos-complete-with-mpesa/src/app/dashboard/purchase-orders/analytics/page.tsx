'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { createClient } from '@/lib/supabase/client'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { formatCurrency } from '@/lib/utils'
import {
  TrendingUp,
  TrendingDown,
  Package,
  DollarSign,
  Clock,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  BarChart3
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'

interface SupplierStats {
  supplier_id: string
  supplier_name: string
  total_orders: number
  total_value: number
  average_order_value: number
  on_time_deliveries: number
  late_deliveries: number
  on_time_rate: number
  last_order_date: string | null
}

interface ProductCostTrend {
  product_id: string
  product_name: string
  current_cost: number
  previous_cost: number
  cost_change: number
  cost_change_percent: number
  purchase_count: number
  last_purchase_date: string | null
}

export default function PurchaseOrderAnalyticsPage() {
  const router = useRouter()
  const supabase = createClient()
  const [loading, setLoading] = useState(true)
  const [supplierStats, setSupplierStats] = useState<SupplierStats[]>([])
  const [costTrends, setCostTrends] = useState<ProductCostTrend[]>([])
  const [reorderAlerts, setReorderAlerts] = useState<any[]>([])
  const [period, setPeriod] = useState<'30' | '90' | '365' | 'all'>('90')

  useEffect(() => {
    loadAnalytics()
  }, [period])

  const loadAnalytics = async () => {
    try {
      setLoading(true)
      const tenantId = await getUserTenantId()
      if (!tenantId) return

      // Load supplier performance
      await loadSupplierStats(tenantId)
      
      // Load cost trends
      await loadCostTrends(tenantId)
      
      // Load reorder alerts
      await loadReorderAlerts(tenantId)
    } catch (error: any) {
      console.error('Error loading analytics:', error)
    } finally {
      setLoading(false)
    }
  }

  const loadSupplierStats = async (tenantId: string) => {
    const daysAgo = period === 'all' ? 0 : parseInt(period)
    const dateFilter = daysAgo > 0 
      ? new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString()
      : null

    let query = (supabase as any)
      .from('purchase_orders')
      .select(`
        id,
        supplier_id,
        supplier:suppliers(id, name),
        total_amount,
        status,
        expected_delivery_date,
        created_at
      `)
      .eq('tenant_id', tenantId)
      .in('status', ['sent', 'partial', 'received'])

    if (dateFilter) {
      query = query.gte('created_at', dateFilter)
    }

    const { data: orders } = await query

    // Calculate supplier statistics
    const supplierMap = new Map<string, SupplierStats>()

    orders?.forEach((order: any) => {
      const supplierId = order.supplier_id || 'unknown'
      const supplierName = order.supplier?.name || 'Unknown Supplier'

      if (!supplierMap.has(supplierId)) {
        supplierMap.set(supplierId, {
          supplier_id: supplierId,
          supplier_name: supplierName,
          total_orders: 0,
          total_value: 0,
          average_order_value: 0,
          on_time_deliveries: 0,
          late_deliveries: 0,
          on_time_rate: 0,
          last_order_date: null
        })
      }

      const stats = supplierMap.get(supplierId)!
      stats.total_orders++
      stats.total_value += order.total_amount || 0

      // Check delivery timing
      if (order.status === 'received' && order.expected_delivery_date) {
        const expectedDate = new Date(order.expected_delivery_date)
        const receivedDate = new Date(order.created_at)
        if (receivedDate <= expectedDate) {
          stats.on_time_deliveries++
        } else {
          stats.late_deliveries++
        }
      }

      if (!stats.last_order_date || new Date(order.created_at) > new Date(stats.last_order_date)) {
        stats.last_order_date = order.created_at
      }
    })

    // Calculate averages and rates
    const stats = Array.from(supplierMap.values()).map(s => ({
      ...s,
      average_order_value: s.total_orders > 0 ? s.total_value / s.total_orders : 0,
      on_time_rate: (s.on_time_deliveries + s.late_deliveries) > 0
        ? (s.on_time_deliveries / (s.on_time_deliveries + s.late_deliveries)) * 100
        : 0
    }))

    setSupplierStats(stats.sort((a, b) => b.total_value - a.total_value))
  }

  const loadCostTrends = async (tenantId: string) => {
    // Get products with purchase history
    const { data: products } = await (supabase as any)
      .from('products')
      .select('id, name, cost_price')
      .eq('tenant_id', tenantId)
      .eq('is_active', true)

    // Get recent purchase order items
    const daysAgo = period === 'all' ? 0 : parseInt(period)
    const dateFilter = daysAgo > 0 
      ? new Date(Date.now() - daysAgo * 24 * 60 * 60 * 1000).toISOString()
      : null

    let query = (supabase as any)
      .from('purchase_order_items')
      .select(`
        product_id,
        unit_cost,
        purchase_order:purchase_orders(created_at)
      `)
      .eq('tenant_id', tenantId)

    if (dateFilter) {
      query = query.gte('purchase_order.created_at', dateFilter)
    }

    const { data: poItems } = await query

    // Calculate cost trends
    const productMap = new Map<string, ProductCostTrend>()

    products?.forEach((product: any) => {
      productMap.set(product.id, {
        product_id: product.id,
        product_name: product.name,
        current_cost: product.cost_price || 0,
        previous_cost: product.cost_price || 0,
        cost_change: 0,
        cost_change_percent: 0,
        purchase_count: 0,
        last_purchase_date: null
      })
    })

    // Group PO items by product and find previous cost
    const productCosts = new Map<string, number[]>()
    poItems?.forEach((item: any) => {
      if (!productCosts.has(item.product_id)) {
        productCosts.set(item.product_id, [])
      }
      productCosts.get(item.product_id)!.push(item.unit_cost)
    })

    // Calculate trends
    productCosts.forEach((costs, productId) => {
      const trend = productMap.get(productId)
      if (trend) {
        trend.purchase_count = costs.length
        const sortedCosts = [...costs].sort((a, b) => b - a) // Most recent first
        if (sortedCosts.length > 1) {
          trend.previous_cost = sortedCosts[1] // Second most recent
          trend.cost_change = sortedCosts[0] - sortedCosts[1]
          trend.cost_change_percent = sortedCosts[1] > 0 
            ? ((trend.cost_change / sortedCosts[1]) * 100)
            : 0
        }
      }
    })

    setCostTrends(Array.from(productMap.values())
      .filter(p => p.purchase_count > 0)
      .sort((a, b) => Math.abs(b.cost_change_percent) - Math.abs(a.cost_change_percent))
      .slice(0, 20))
  }

  const loadReorderAlerts = async (tenantId: string) => {
    const { data: products } = await (supabase as any)
      .from('products')
      .select(`
        id,
        name,
        sku,
        current_stock,
        minimum_stock,
        cost_price,
        supplier:suppliers(name)
      `)
      .eq('tenant_id', tenantId)
      .eq('is_active', true)

    const alerts = (products || [])
      .filter((p: any) => p.current_stock <= p.minimum_stock)
      .map((p: any) => ({
        ...p,
        reorder_quantity: Math.max(p.minimum_stock * 2 - p.current_stock, p.minimum_stock),
        estimated_cost: (Math.max(p.minimum_stock * 2 - p.current_stock, p.minimum_stock)) * (p.cost_price || 0)
      }))
      .sort((a: any, b: any) => a.current_stock - b.current_stock)

    setReorderAlerts(alerts)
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
      <div className="max-w-7xl mx-auto">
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
              <h1 className="text-3xl font-bold text-gray-900">Purchase Analytics</h1>
              <p className="text-gray-600 mt-1">Supplier performance, cost trends, and reorder insights</p>
            </div>
          </div>

          {/* Period Selector */}
          <div className="flex space-x-2">
            {(['30', '90', '365', 'all'] as const).map((p) => (
              <Button
                key={p}
                variant={period === p ? 'default' : 'outline'}
                size="sm"
                onClick={() => setPeriod(p)}
              >
                {p === 'all' ? 'All Time' : `Last ${p} Days`}
              </Button>
            ))}
          </div>
        </div>

        {/* Supplier Performance */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <BarChart3 className="h-5 w-5 mr-2" />
              Supplier Performance
            </CardTitle>
          </CardHeader>
          <CardContent>
            {supplierStats.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No supplier data available</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2 text-sm font-medium">Supplier</th>
                      <th className="text-right p-2 text-sm font-medium">Orders</th>
                      <th className="text-right p-2 text-sm font-medium">Total Value</th>
                      <th className="text-right p-2 text-sm font-medium">Avg Order</th>
                      <th className="text-right p-2 text-sm font-medium">On-Time Rate</th>
                      <th className="text-right p-2 text-sm font-medium">Last Order</th>
                    </tr>
                  </thead>
                  <tbody>
                    {supplierStats.map((supplier) => (
                      <tr key={supplier.supplier_id} className="border-b">
                        <td className="p-2 font-medium">{supplier.supplier_name}</td>
                        <td className="p-2 text-right">{supplier.total_orders}</td>
                        <td className="p-2 text-right">{formatCurrency(supplier.total_value)}</td>
                        <td className="p-2 text-right">{formatCurrency(supplier.average_order_value)}</td>
                        <td className="p-2 text-right">
                          <span className={supplier.on_time_rate >= 80 ? 'text-green-600' : 'text-yellow-600'}>
                            {supplier.on_time_rate.toFixed(1)}%
                          </span>
                        </td>
                        <td className="p-2 text-right text-sm text-gray-600">
                          {supplier.last_order_date 
                            ? new Date(supplier.last_order_date).toLocaleDateString()
                            : 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Cost Trends */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="h-5 w-5 mr-2" />
              Cost Trends
            </CardTitle>
          </CardHeader>
          <CardContent>
            {costTrends.length === 0 ? (
              <p className="text-center text-gray-500 py-8">No cost trend data available</p>
            ) : (
              <div className="space-y-2">
                {costTrends.map((trend) => (
                  <div key={trend.product_id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <p className="font-medium">{trend.product_name}</p>
                      <p className="text-sm text-gray-600">
                        Current: {formatCurrency(trend.current_cost)} | 
                        Previous: {formatCurrency(trend.previous_cost)} | 
                        Purchases: {trend.purchase_count}
                      </p>
                    </div>
                    <div className="text-right">
                      {trend.cost_change !== 0 ? (
                        <div className={`flex items-center ${trend.cost_change > 0 ? 'text-red-600' : 'text-green-600'}`}>
                          {trend.cost_change > 0 ? (
                            <TrendingUp className="h-4 w-4 mr-1" />
                          ) : (
                            <TrendingDown className="h-4 w-4 mr-1" />
                          )}
                          <span className="font-medium">
                            {trend.cost_change > 0 ? '+' : ''}{formatCurrency(trend.cost_change)}
                          </span>
                          <span className="ml-2 text-sm">
                            ({trend.cost_change_percent > 0 ? '+' : ''}{trend.cost_change_percent.toFixed(1)}%)
                          </span>
                        </div>
                      ) : (
                        <span className="text-gray-500">No change</span>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Reorder Alerts */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <AlertTriangle className="h-5 w-5 mr-2 text-yellow-600" />
              Reorder Alerts
            </CardTitle>
          </CardHeader>
          <CardContent>
            {reorderAlerts.length === 0 ? (
              <p className="text-center text-gray-500 py-8">All products are well stocked</p>
            ) : (
              <div className="space-y-2">
                {reorderAlerts.map((alert) => (
                  <div key={alert.id} className="flex items-center justify-between p-3 border rounded-lg bg-yellow-50">
                    <div className="flex-1">
                      <p className="font-medium">{alert.name}</p>
                      <p className="text-sm text-gray-600">
                        SKU: {alert.sku} | 
                        Current: {alert.current_stock} | 
                        Min: {alert.minimum_stock} | 
                        Supplier: {alert.supplier?.name || 'N/A'}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm text-gray-600">Reorder Qty: {alert.reorder_quantity}</p>
                      <p className="font-medium">{formatCurrency(alert.estimated_cost)}</p>
                      <Button
                        size="sm"
                        variant="outline"
                        className="mt-2"
                        onClick={() => router.push(`/dashboard/purchase-orders/new?product=${alert.id}`)}
                      >
                        Create PO
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

