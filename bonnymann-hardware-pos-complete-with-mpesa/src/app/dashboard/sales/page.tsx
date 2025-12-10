// FILE: src/app/dashboard/sales/page.tsx
// SALES OVERVIEW PAGE

'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import {
  ShoppingCart,
  Plus,
  Search,
  Filter,
  Download,
  Eye,
  Edit,
  Trash2,
  Calendar,
  DollarSign,
  TrendingUp
} from 'lucide-react'

interface Sale {
  id: string
  sale_number: string
  customer_name?: string
  total_amount: number
  payment_method: string
  status: string
  created_at: string
  items_count: number
}

export default function SalesPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [stats, setStats] = useState({
    todaySales: 0,
    totalSales: 0,
    averageOrder: 0,
    totalTransactions: 0
  })

  useEffect(() => {
    fetchSales()
    fetchStats()
  }, [])

  const fetchSales = async () => {
    try {
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()

      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        console.error('Error: Unable to determine tenant')
        setSales([])
        return
      }

      const { data: salesData, error } = await supabase
        .from('sales')
        .select(`
          id,
          sale_number,
          total_amount,
          payment_method,
          status,
          created_at,
          customer:customers(name),
          sale_items(id)
        `)
        .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id for tenant isolation
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error fetching sales:', error)
        return
      }

      const formattedSales = (salesData as any)?.map((sale: any) => ({
        id: sale.id,
        sale_number: sale.sale_number || `SALE-${sale.id.slice(0, 8)}`,
        customer_name: sale.customer?.name || 'Walk-in Customer',
        total_amount: sale.total_amount,
        payment_method: sale.payment_method,
        status: sale.status || 'completed',
        created_at: sale.created_at,
        items_count: sale.sale_items?.length || 0
      })) || []

      setSales(formattedSales)
    } catch (error) {
      console.error('Error fetching sales:', error)
    } finally {
      setLoading(false)
    }
  }

  const fetchStats = async () => {
    try {
      const { createClient } = await import('@/lib/supabase/client')
      const supabase = createClient()

      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        console.error('Error: Unable to determine tenant')
        return
      }

      // Today's sales - filtered by tenant_id
      const today = new Date().toISOString().split('T')[0]
      const { data: todayData } = await supabase
        .from('sales')
        .select('total_amount')
        .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
        .gte('created_at', today)

      const todaySales = todayData?.reduce((sum: number, sale: any) => sum + sale.total_amount, 0) || 0

      // Total sales - filtered by tenant_id
      const { data: totalData } = await supabase
        .from('sales')
        .select('total_amount')
        .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id

      const totalSales = totalData?.reduce((sum: number, sale: any) => sum + sale.total_amount, 0) || 0
      const totalTransactions = totalData?.length || 0
      const averageOrder = totalTransactions > 0 ? totalSales / totalTransactions : 0

      setStats({
        todaySales,
        totalSales,
        averageOrder,
        totalTransactions
      })
    } catch (error) {
      console.error('Error fetching stats:', error)
    }
  }

  const filteredSales = sales.filter(sale =>
    sale.sale_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sale.customer_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sale.payment_method.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  const getStatusColor = (status: string) => {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'text-green-600 bg-green-100'
      case 'pending':
        return 'text-yellow-600 bg-yellow-100'
      case 'cancelled':
        return 'text-red-600 bg-red-100'
      default:
        return 'text-gray-600 bg-gray-100'
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-2">Loading sales...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Sales</h1>
          <p className="text-gray-600">Manage your sales transactions</p>
        </div>
        <div className="flex space-x-3 mt-4 sm:mt-0">
          <Button asChild>
            <Link href="/dashboard/sales/new">
              <Plus className="h-4 w-4 mr-2" />
              New Sale
            </Link>
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <Calendar className="h-6 w-6 text-blue-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Today's Sales</p>
                <p className="text-2xl font-bold text-gray-900">
                  KES {stats.todaySales.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <DollarSign className="h-6 w-6 text-green-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Sales</p>
                <p className="text-2xl font-bold text-gray-900">
                  KES {stats.totalSales.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-6 w-6 text-purple-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Average Order</p>
                <p className="text-2xl font-bold text-gray-900">
                  KES {stats.averageOrder.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <ShoppingCart className="h-6 w-6 text-orange-600" />
              </div>
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Transactions</p>
                <p className="text-2xl font-bold text-gray-900">
                  {stats.totalTransactions.toLocaleString()}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sales Table */}
      <Card>
        <CardHeader>
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between">
            <CardTitle>Recent Sales</CardTitle>
            <div className="flex space-x-2 mt-4 sm:mt-0">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 h-4 w-4" />
                <Input
                  placeholder="Search sales..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 w-64"
                />
              </div>
              <Button variant="outline" size="sm">
                <Filter className="h-4 w-4 mr-2" />
                Filter
              </Button>
              <Button variant="outline" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Export
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b">
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Sale #</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Customer</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Items</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Total</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Payment</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Status</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Date</th>
                  <th className="text-left py-3 px-4 font-medium text-gray-500">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredSales.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-8 text-gray-500">
                      {searchQuery ? 'No sales found matching your search.' : 'No sales found.'}
                    </td>
                  </tr>
                ) : (
                  filteredSales.map((sale) => (
                    <tr key={sale.id} className="border-b hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="font-medium">{sale.sale_number}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-gray-900">{sale.customer_name}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-gray-600">{sale.items_count} items</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium">KES {sale.total_amount.toLocaleString()}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="capitalize text-gray-600">{sale.payment_method}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-1 rounded-full text-xs font-medium capitalize ${getStatusColor(sale.status)}`}>
                          {sale.status}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-gray-600 text-sm">{formatDate(sale.created_at)}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex space-x-2">
                          <Button variant="ghost" size="sm" asChild>
                            <Link href={`/dashboard/sales/${sale.id}`}>
                              <Eye className="h-4 w-4" />
                            </Link>
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}