// FILE: src/app/dashboard/profit/page.tsx
// PROFIT MARGIN ANALYSIS PAGE

'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  Percent,
  Package,
  BarChart3,
  Download,
  RefreshCw,
  AlertCircle,
  CheckCircle
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'

interface Product {
  id: string
  name: string
  sku: string
  cost_price: number
  selling_price: number
  current_stock: number
  category?: {
    name: string
  } | null
}

interface ProductProfit {
  product: Product
  grossProfit: number
  profitMargin: number
  totalStockValue: number
  potentialProfit: number
}

interface SalesProfit {
  totalRevenue: number
  totalCost: number
  grossProfit: number
  profitMargin: number
  salesCount: number
}

export default function ProfitAnalysisPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [productProfits, setProductProfits] = useState<ProductProfit[]>([])
  const [salesProfit, setSalesProfit] = useState<SalesProfit | null>(null)
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [sortBy, setSortBy] = useState<'profit' | 'margin' | 'name'>('profit')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  const supabase = createClient()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)

      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        console.error('Error: Unable to determine tenant')
        toast.error('Unable to determine tenant. Please log in again.')
        return
      }

      // Load products with categories
      const { data: productsData, error: productsError } = await (supabase as any)
        .from('products')
        .select(`
          *,
          category:categories(name)
        `)
        .eq('tenant_id', tenantId)
        .eq('is_active', true)

      if (productsError) throw productsError

      // Load sales data for actual profit calculation
      const { data: salesData, error: salesError } = await (supabase as any)
        .from('sales')
        .select(`
          *,
          sale_items (
            quantity,
            unit_price,
            products (
              cost_price
            )
          )
        `)
        .eq('tenant_id', tenantId)
        .eq('status', 'completed')

      if (salesError) throw salesError

      setProducts(productsData || [])

      // Calculate product profits
      const profits: ProductProfit[] = (productsData || []).map((product: Product) => {
        const grossProfit = product.selling_price - product.cost_price
        const profitMargin = product.cost_price > 0 
          ? ((grossProfit / product.cost_price) * 100) 
          : 0
        const totalStockValue = product.current_stock * product.selling_price
        const potentialProfit = product.current_stock * grossProfit

        return {
          product,
          grossProfit,
          profitMargin,
          totalStockValue,
          potentialProfit
        }
      })

      setProductProfits(profits)

      // Calculate sales-based profit
      let totalRevenue = 0
      let totalCost = 0

      salesData?.forEach((sale: any) => {
        sale.sale_items?.forEach((item: any) => {
          const revenue = item.quantity * item.unit_price
          const cost = item.quantity * (item.products?.cost_price || 0)
          totalRevenue += revenue
          totalCost += cost
        })
      })

      const grossProfit = totalRevenue - totalCost
      const profitMargin = totalRevenue > 0 ? ((grossProfit / totalRevenue) * 100) : 0

      setSalesProfit({
        totalRevenue,
        totalCost,
        grossProfit,
        profitMargin,
        salesCount: salesData?.length || 0
      })

    } catch (error) {
      console.error('Error loading profit data:', error)
      toast.error('Failed to load profit analysis data')
    } finally {
      setLoading(false)
    }
  }

  // Filter and sort products
  const filteredAndSorted = productProfits
    .filter(pp => {
      const query = searchQuery.toLowerCase()
      return pp.product.name.toLowerCase().includes(query) ||
             pp.product.sku.toLowerCase().includes(query)
    })
    .sort((a, b) => {
      let aValue: number | string
      let bValue: number | string

      switch (sortBy) {
        case 'profit':
          aValue = a.grossProfit
          bValue = b.grossProfit
          break
        case 'margin':
          aValue = a.profitMargin
          bValue = b.profitMargin
          break
        case 'name':
          aValue = a.product.name.toLowerCase()
          bValue = b.product.name.toLowerCase()
          break
        default:
          aValue = a.grossProfit
          bValue = b.grossProfit
      }

      if (typeof aValue === 'string') {
        return sortOrder === 'asc' 
          ? aValue.localeCompare(bValue as string)
          : (bValue as string).localeCompare(aValue)
      }

      return sortOrder === 'asc' 
        ? (aValue as number) - (bValue as number)
        : (bValue as number) - (aValue as number)
    })

  const mostProfitable = [...filteredAndSorted]
    .sort((a, b) => b.grossProfit - a.grossProfit)
    .slice(0, 5)

  const leastProfitable = [...filteredAndSorted]
    .filter(pp => pp.grossProfit >= 0)
    .sort((a, b) => a.grossProfit - b.grossProfit)
    .slice(0, 5)

  const highestMargin = [...filteredAndSorted]
    .sort((a, b) => b.profitMargin - a.profitMargin)
    .slice(0, 5)

  const overallProfitability = {
    totalPotentialProfit: productProfits.reduce((sum, pp) => sum + pp.potentialProfit, 0),
    totalStockValue: productProfits.reduce((sum, pp) => sum + pp.totalStockValue, 0),
    averageMargin: productProfits.length > 0
      ? productProfits.reduce((sum, pp) => sum + pp.profitMargin, 0) / productProfits.length
      : 0,
    productsWithProfit: productProfits.filter(pp => pp.grossProfit > 0).length,
    productsWithLoss: productProfits.filter(pp => pp.grossProfit < 0).length
  }

  const exportData = () => {
    const csvData = filteredAndSorted.map(pp => ({
      'Product Name': pp.product.name,
      'SKU': pp.product.sku,
      'Category': pp.product.category?.name || 'N/A',
      'Cost Price': pp.product.cost_price,
      'Selling Price': pp.product.selling_price,
      'Gross Profit': pp.grossProfit.toFixed(2),
      'Profit Margin %': pp.profitMargin.toFixed(2),
      'Current Stock': pp.product.current_stock,
      'Potential Profit': pp.potentialProfit.toFixed(2)
    }))

    const headers = Object.keys(csvData[0] || {})
    const csvContent = [
      headers.join(','),
      ...csvData.map(row => headers.map(header => `"${row[header as keyof typeof row]}"`).join(','))
    ].join('\n')

    const blob = new Blob([csvContent], { type: 'text/csv' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `profit-analysis-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)

    toast.success('Profit analysis exported successfully!')
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading profit analysis...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Profit Margin Analysis</h1>
          <p className="text-gray-600">Analyze profitability across your products</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" size="sm" onClick={exportData}>
            <Download className="h-4 w-4 mr-1" />
            Export
          </Button>
          <Button variant="outline" size="sm" onClick={loadData}>
            <RefreshCw className="h-4 w-4 mr-1" />
            Refresh
          </Button>
        </div>
      </div>

      {/* Overall Profitability Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <DollarSign className="h-6 w-6 text-green-600" />
              <div className="ml-3">
                <p className="text-xs text-gray-600">Total Potential Profit</p>
                <p className="text-lg font-bold text-green-600">
                  {formatCurrency(overallProfitability.totalPotentialProfit)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <Percent className="h-6 w-6 text-blue-600" />
              <div className="ml-3">
                <p className="text-xs text-gray-600">Average Margin</p>
                <p className="text-lg font-bold text-blue-600">
                  {overallProfitability.averageMargin.toFixed(1)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <CheckCircle className="h-6 w-6 text-green-600" />
              <div className="ml-3">
                <p className="text-xs text-gray-600">Profitable Products</p>
                <p className="text-lg font-bold text-green-600">
                  {overallProfitability.productsWithProfit}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center">
              <AlertCircle className="h-6 w-6 text-red-600" />
              <div className="ml-3">
                <p className="text-xs text-gray-600">Loss-Making Products</p>
                <p className="text-lg font-bold text-red-600">
                  {overallProfitability.productsWithLoss}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Sales-Based Profit */}
      {salesProfit && (
        <Card>
          <CardHeader>
            <CardTitle>Actual Sales Profitability</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div>
                <p className="text-sm text-gray-600">Total Revenue</p>
                <p className="text-xl font-bold">{formatCurrency(salesProfit.totalRevenue)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Total Cost</p>
                <p className="text-xl font-bold text-red-600">{formatCurrency(salesProfit.totalCost)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Gross Profit</p>
                <p className="text-xl font-bold text-green-600">{formatCurrency(salesProfit.grossProfit)}</p>
              </div>
              <div>
                <p className="text-sm text-gray-600">Profit Margin</p>
                <p className="text-xl font-bold text-blue-600">{salesProfit.profitMargin.toFixed(2)}%</p>
              </div>
            </div>
            <p className="text-sm text-gray-500 mt-4">
              Based on {salesProfit.salesCount} completed sales
            </p>
          </CardContent>
        </Card>
      )}

      {/* Top/Bottom Products */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Most Profitable */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingUp className="h-5 w-5 text-green-600 mr-2" />
              Most Profitable Items (by Gross Profit)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {mostProfitable.map((pp, index) => (
                <div key={pp.product.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-500 w-6">#{index + 1}</span>
                      <div>
                        <p className="font-medium text-gray-900">{pp.product.name}</p>
                        <p className="text-xs text-gray-500">{pp.product.sku}</p>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-green-600">{formatCurrency(pp.grossProfit)}</p>
                    <p className="text-xs text-gray-500">{pp.profitMargin.toFixed(1)}% margin</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Highest Margin */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Percent className="h-5 w-5 text-blue-600 mr-2" />
              Highest Margin Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {highestMargin.map((pp, index) => (
                <div key={pp.product.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-500 w-6">#{index + 1}</span>
                      <div>
                        <p className="font-medium text-gray-900">{pp.product.name}</p>
                        <p className="text-xs text-gray-500">{pp.product.sku}</p>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-blue-600">{pp.profitMargin.toFixed(1)}%</p>
                    <p className="text-xs text-gray-500">{formatCurrency(pp.grossProfit)} profit</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Least Profitable */}
      {leastProfitable.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <TrendingDown className="h-5 w-5 text-orange-600 mr-2" />
              Least Profitable Items
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {leastProfitable.map((pp, index) => (
                <div key={pp.product.id} className="flex items-center justify-between p-3 bg-orange-50 rounded-lg">
                  <div className="flex-1">
                    <div className="flex items-center">
                      <span className="text-sm font-medium text-gray-500 w-6">#{index + 1}</span>
                      <div>
                        <p className="font-medium text-gray-900">{pp.product.name}</p>
                        <p className="text-xs text-gray-500">{pp.product.sku}</p>
                      </div>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-orange-600">{formatCurrency(pp.grossProfit)}</p>
                    <p className="text-xs text-gray-500">{pp.profitMargin.toFixed(1)}% margin</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* All Products Table */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle>All Products Profit Analysis</CardTitle>
            <div className="flex items-center space-x-2">
              <Input
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-64"
              />
              <select
                value={sortBy}
                onChange={(e) => setSortBy(e.target.value as 'profit' | 'margin' | 'name')}
                className="px-3 py-2 text-sm border border-gray-300 rounded-md"
              >
                <option value="profit">Sort by Profit</option>
                <option value="margin">Sort by Margin</option>
                <option value="name">Sort by Name</option>
              </select>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc')}
              >
                {sortOrder === 'asc' ? '↑' : '↓'}
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Cost Price</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Selling Price</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Gross Profit</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Margin %</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Stock</th>
                  <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Potential Profit</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredAndSorted.map((pp) => (
                  <tr key={pp.product.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">
                      <div>
                        <p className="font-medium text-gray-900">{pp.product.name}</p>
                        <p className="text-xs text-gray-500">{pp.product.sku}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {formatCurrency(pp.product.cost_price)}
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {formatCurrency(pp.product.selling_price)}
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-medium ${
                        pp.grossProfit >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatCurrency(pp.grossProfit)}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <span className={`font-medium ${
                        pp.profitMargin >= 0 ? 'text-blue-600' : 'text-red-600'
                      }`}>
                        {pp.profitMargin.toFixed(1)}%
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-gray-900">
                      {pp.product.current_stock}
                    </td>
                    <td className="px-4 py-3">
                      <span className="font-medium text-green-600">
                        {formatCurrency(pp.potentialProfit)}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

