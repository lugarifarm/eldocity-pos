'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  BarChart3, 
  TrendingUp, 
  DollarSign, 
  Calendar,
  Download,
  RefreshCw,
  FileText,
  Loader2,
  Users,
  Package,
  ShoppingCart,
  CreditCard,
  Receipt,
  AlertTriangle,
  Clock,
  Percent
} from 'lucide-react'
import { 
  formatCurrency, 
  formatDate, 
  startOfMonth, 
  endOfMonth,
  startOfWeek,
  endOfWeek,
  startOfDay,
  endOfDay,
  startOfYear,
  endOfYear,
  calculateVATAmount
} from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { getBusinessSettings } from '@/lib/services/business-settings-service'

type TabType = 'overview' | 'tax' | 'trends' | 'slow-stock'

interface ReportData {
  totalSales: number
  totalRevenue: number
  totalExpenses: number
  totalCustomers: number
  totalProducts: number
  monthlyRevenue: number
  monthlyExpenses: number
  monthlyNetProfit: number
  monthlySales: number
  averageOrderValue: number
  topProducts: Array<{
    name: string
    total_sold: number
    revenue: number
  }>
  expenseCategories: Array<{
    category: string
    amount: number
    count: number
  }>
}

export default function ReportsPage() {
  const [activeTab, setActiveTab] = useState<TabType>('overview')
  const [isLoading, setIsLoading] = useState(true)
  const [reportData, setReportData] = useState<ReportData>({
    totalSales: 0,
    totalRevenue: 0,
    totalExpenses: 0,
    totalCustomers: 0,
    totalProducts: 0,
    monthlyRevenue: 0,
    monthlyExpenses: 0,
    monthlyNetProfit: 0,
    monthlySales: 0,
    averageOrderValue: 0,
    topProducts: [],
    expenseCategories: []
  })
  const [dateRange, setDateRange] = useState<'all' | 'month' | 'week'>('all')
  const [taxRate, setTaxRate] = useState(16)

  const supabase = createClient()

  useEffect(() => {
    loadBusinessSettings()
    loadReportData()
  }, [dateRange])

  const loadBusinessSettings = async () => {
    try {
      const settings = await getBusinessSettings()
      setTaxRate(settings.tax_rate || 16)
    } catch (error) {
      console.error('Error loading business settings:', error)
    }
  }

  const loadReportData = async () => {
    try {
      setIsLoading(true)
      
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        console.error('Error: Unable to determine tenant')
        toast.error('Unable to determine tenant. Please log in again.')
        return
      }
      
      // Calculate date ranges
      const now = new Date()
      const monthStart = startOfMonth(now)
      const monthEnd = endOfMonth(now)
      
      // Load comprehensive data from database - all filtered by tenant_id
      const [
        salesResult, 
        customersResult, 
        productsResult,
        monthlySalesResult,
        topProductsResult,
        expensesResult,
        monthlyExpensesResult
      ] = await Promise.all([
        // All-time sales - filtered by tenant_id
        supabase
          .from('sales')
          .select('total_amount')
          .eq('tenant_id', tenantId)
          .eq('status', 'completed'),
        
        // Total customers - filtered by tenant_id
        supabase
          .from('customers')
          .select('id', { count: 'exact', head: true })
          .eq('tenant_id', tenantId)
          .eq('is_active', true),
        
        // Total products - filtered by tenant_id
        supabase
          .from('products')
          .select('id', { count: 'exact', head: true })
          .eq('tenant_id', tenantId)
          .eq('is_active', true),
        
        // This month's sales - filtered by tenant_id
        supabase
          .from('sales')
          .select('total_amount')
          .eq('tenant_id', tenantId)
          .eq('status', 'completed')
          .gte('created_at', monthStart.toISOString())
          .lte('created_at', monthEnd.toISOString()),
        
        // Top products - filtered by tenant_id (via sales)
        supabase
          .from('sale_items')
          .select(`
            quantity,
            unit_price,
            product:products(name),
            sale:sales(tenant_id)
          `)
          .eq('sale.tenant_id', tenantId)
          .limit(5),
        
        // All-time expenses - filtered by tenant_id
        supabase
          .from('expenses')
          .select('amount')
          .eq('tenant_id', tenantId),
        
        // This month's expenses - filtered by tenant_id
        supabase
          .from('expenses')
          .select('amount, category')
          .eq('tenant_id', tenantId)
          .gte('created_at', monthStart.toISOString())
          .lte('created_at', monthEnd.toISOString())
      ])

      // Calculate metrics
      const allSales = salesResult.data || []
      const monthlySales = (monthlySalesResult.data || []) as any
      const allExpenses = expensesResult.data || []
      const monthlyExpensesData = monthlyExpensesResult.data || []
      
      const totalRevenue = (allSales as any).reduce((sum: number, sale: any) => sum + sale.total_amount, 0)
      const totalExpenses = (allExpenses as any).reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0)
      const monthlyRevenue = (monthlySales as any).reduce((sum: number, sale: any) => sum + sale.total_amount, 0)
      const monthlyExpenses = (monthlyExpensesData as any).reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0)
      const monthlyNetProfit = monthlyRevenue - monthlyExpenses
      const averageOrderValue = allSales.length > 0 ? totalRevenue / allSales.length : 0

      // Process top products (simplified)
      const topProducts = ((topProductsResult.data || []) as any)
        .filter((item: any) => item.product)
        .slice(0, 5)
        .map((item: any) => ({
          name: item.product.name,
          total_sold: item.quantity,
          revenue: item.quantity * item.unit_price
        }))

      // Process expense categories
      const categoryMap: Record<string, { amount: number; count: number }> = {}
      ;(monthlyExpensesData as any).forEach((exp: any) => {
        const cat = exp.category || 'Other'
        if (!categoryMap[cat]) {
          categoryMap[cat] = { amount: 0, count: 0 }
        }
        categoryMap[cat].amount += exp.amount || 0
        categoryMap[cat].count += 1
      })
      const expenseCategories = Object.entries(categoryMap)
        .map(([category, data]) => ({ category, ...data }))
        .sort((a, b) => b.amount - a.amount)

      setReportData({
        totalSales: allSales.length,
        totalRevenue,
        totalExpenses,
        totalCustomers: customersResult.count || 0,
        totalProducts: productsResult.count || 0,
        monthlyRevenue,
        monthlyExpenses,
        monthlyNetProfit,
        monthlySales: monthlySales.length,
        averageOrderValue,
        topProducts,
        expenseCategories
      })
    } catch (error) {
      console.error('Error loading report data:', error)
      toast.error('Failed to load report data')
    } finally {
      setIsLoading(false)
    }
  }

  const exportReport = () => {
    const reportText = `
Business Report
Generated: ${new Date().toLocaleDateString()}

SUMMARY METRICS:
- Total Sales: ${reportData.totalSales}
- Total Revenue: ${formatCurrency(reportData.totalRevenue)}
- Total Customers: ${reportData.totalCustomers}
- Total Products: ${reportData.totalProducts}
- Monthly Revenue: ${formatCurrency(reportData.monthlyRevenue)}
- Monthly Sales: ${reportData.monthlySales}
- Average Order Value: ${formatCurrency(reportData.averageOrderValue)}

TOP PRODUCTS:
${reportData.topProducts.map(product => 
  `- ${product.name}: ${product.total_sold} sold, ${formatCurrency(product.revenue)} revenue`
).join('\n')}
    `

    const blob = new Blob([reportText], { type: 'text/plain' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `business-report-${new Date().toISOString().split('T')[0]}.txt`
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
    
    toast.success('Report exported successfully!')
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading reports...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Business Reports</h1>
            <p className="text-gray-600">Comprehensive business analytics and insights</p>
          </div>
          <div className="flex space-x-3">
            <Button variant="outline" onClick={loadReportData}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={exportReport}>
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="bg-white border-b">
        <div className="px-6">
          <div className="flex space-x-1 overflow-x-auto">
            <button
              onClick={() => setActiveTab('overview')}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'overview'
                  ? 'border-green-600 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center space-x-2">
                <BarChart3 className="h-4 w-4" />
                <span>Overview</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('tax')}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'tax'
                  ? 'border-green-600 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Receipt className="h-4 w-4" />
                <span>Tax Report</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('trends')}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'trends'
                  ? 'border-green-600 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center space-x-2">
                <TrendingUp className="h-4 w-4" />
                <span>Sales Trends</span>
              </div>
            </button>
            <button
              onClick={() => setActiveTab('slow-stock')}
              className={`px-4 py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'slow-stock'
                  ? 'border-green-600 text-green-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center space-x-2">
                <Clock className="h-4 w-4" />
                <span>Slow-Moving Stock</span>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div className="p-6">
        {/* Overview Tab */}
        {activeTab === 'overview' && <OverviewTab reportData={reportData} />}
        
        {/* Tax Report Tab */}
        {activeTab === 'tax' && <TaxReportTab taxRate={taxRate} />}
        
        {/* Sales Trends Tab */}
        {activeTab === 'trends' && <SalesTrendsTab />}
        
        {/* Slow-Moving Stock Tab */}
        {activeTab === 'slow-stock' && <SlowMovingStockTab />}
      </div>
    </div>
  )
}

// Overview Tab Component
function OverviewTab({ reportData }: { reportData: ReportData }) {
  return (
    <div className="space-y-6">
      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
            <ShoppingCart className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">{reportData.totalSales}</div>
            <p className="text-xs text-muted-foreground mt-1">All completed transactions</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {formatCurrency(reportData.totalRevenue)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">Gross sales revenue</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
            <Users className="h-4 w-4 text-purple-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-purple-600">{reportData.totalCustomers}</div>
            <p className="text-xs text-muted-foreground mt-1">Active customer accounts</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Products</CardTitle>
            <Package className="h-4 w-4 text-orange-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">{reportData.totalProducts}</div>
            <p className="text-xs text-muted-foreground mt-1">Active inventory items</p>
          </CardContent>
        </Card>
      </div>

      {/* Financial Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Revenue</CardTitle>
            <TrendingUp className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{formatCurrency(reportData.monthlyRevenue)}</div>
            <p className="text-xs text-muted-foreground mt-1">
              {new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Expenses</CardTitle>
            <DollarSign className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{formatCurrency(reportData.monthlyExpenses)}</div>
            <p className="text-xs text-muted-foreground mt-1">This month's spending</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Net Profit</CardTitle>
            <BarChart3 className={`h-4 w-4 ${reportData.monthlyNetProfit >= 0 ? 'text-blue-600' : 'text-orange-600'}`} />
          </CardHeader>
          <CardContent>
            <div className={`text-2xl font-bold ${reportData.monthlyNetProfit >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
              {formatCurrency(reportData.monthlyNetProfit)}
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              {reportData.monthlyRevenue > 0 
                ? `${((reportData.monthlyNetProfit / reportData.monthlyRevenue) * 100).toFixed(1)}% margin`
                : 'No revenue'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Monthly Sales</CardTitle>
            <Calendar className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{reportData.monthlySales}</div>
            <p className="text-xs text-muted-foreground mt-1">Transactions this month</p>
          </CardContent>
        </Card>
      </div>

      {/* Expense Categories Breakdown */}
      {reportData.expenseCategories.length > 0 && (
        <Card className="mt-6">
          <CardHeader>
            <CardTitle>Expense Categories (This Month)</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {reportData.expenseCategories.map((cat, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="bg-red-100 text-red-600 rounded-full w-8 h-8 flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-medium">{cat.category}</div>
                      <div className="text-sm text-gray-500">{cat.count} expense{cat.count !== 1 ? 's' : ''}</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium text-red-600">{formatCurrency(cat.amount)}</div>
                    <div className="text-sm text-gray-500">
                      {reportData.monthlyExpenses > 0 
                        ? `${((cat.amount / reportData.monthlyExpenses) * 100).toFixed(1)}%`
                        : '0%'}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Top Products */}
      <Card>
        <CardHeader>
          <CardTitle>Top Selling Products</CardTitle>
        </CardHeader>
        <CardContent>
          {reportData.topProducts.length === 0 ? (
            <div className="text-center py-8">
              <BarChart3 className="h-12 w-12 mx-auto text-gray-300 mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No Sales Data Yet</h3>
              <p className="text-gray-500">
                Product performance will appear here once you start processing sales
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {reportData.topProducts.map((product, index) => (
                <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center space-x-3">
                    <div className="bg-green-100 text-green-600 rounded-full w-8 h-8 flex items-center justify-center text-sm font-medium">
                      {index + 1}
                    </div>
                    <div>
                      <div className="font-medium">{product.name}</div>
                      <div className="text-sm text-gray-500">{product.total_sold} units sold</div>
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="font-medium">{formatCurrency(product.revenue)}</div>
                    <div className="text-sm text-gray-500">Revenue</div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

// Tax Report Tab Component
function TaxReportTab({ taxRate }: { taxRate: number }) {
  const [loading, setLoading] = useState(true)
  const [taxPeriod, setTaxPeriod] = useState<'current' | 'last' | 'quarter' | 'year'>('current')
  const [taxData, setTaxData] = useState({
    vatCollected: 0,
    vatPaid: 0,
    netVATPayable: 0,
    periodSummaries: [] as Array<{
      period: string
      vatCollected: number
      vatPaid: number
      netPayable: number
    }>
  })
  const supabase = createClient()

  useEffect(() => {
    loadTaxData()
  }, [taxPeriod])

  const loadTaxData = async () => {
    try {
      setLoading(true)
      const tenantId = await getUserTenantId()
      if (!tenantId) return

      const now = new Date()
      let startDate: Date
      let endDate: Date = endOfDay(now)
      let periodLabel = ''

      switch (taxPeriod) {
        case 'current':
          startDate = startOfMonth(now)
          periodLabel = new Date().toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
          break
        case 'last':
          const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1)
          startDate = startOfMonth(lastMonth)
          endDate = endOfMonth(lastMonth)
          periodLabel = lastMonth.toLocaleDateString('en-US', { month: 'long', year: 'numeric' })
          break
        case 'quarter':
          const quarterStart = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1)
          startDate = startOfMonth(quarterStart)
          periodLabel = `Q${Math.floor(now.getMonth() / 3) + 1} ${now.getFullYear()}`
          break
        case 'year':
          startDate = startOfYear(now)
          periodLabel = now.getFullYear().toString()
          break
        default:
          startDate = startOfMonth(now)
      }

      // Get VAT collected from sales (tax_amount field)
      const { data: salesData } = await (supabase as any)
        .from('sales')
        .select('tax_amount, created_at')
        .eq('tenant_id', tenantId)
        .eq('status', 'completed')
        .gte('created_at', startDate.toISOString())
        .lte('created_at', endDate.toISOString())

      // Get VAT paid from expenses (calculate VAT on expense amounts)
      const { data: expensesData } = await (supabase as any)
        .from('expenses')
        .select('amount, expense_date, tenant_id')
        .eq('tenant_id', tenantId)
        .gte('expense_date', startDate.toISOString().split('T')[0])
        .lte('expense_date', endDate.toISOString().split('T')[0])

      // Calculate VAT collected (from sales)
      const vatCollected = (salesData || []).reduce((sum: number, sale: any) => sum + (sale.tax_amount || 0), 0)

      // Calculate VAT paid (on expenses - assuming expenses are VAT-inclusive)
      const vatPaid = (expensesData || []).reduce((sum: number, expense: any) => {
        return sum + calculateVATAmount(expense.amount || 0, taxRate)
      }, 0)

      const netVATPayable = vatCollected - vatPaid

      // Generate period summaries (last 6 months)
      const summaries: Array<{ period: string; vatCollected: number; vatPaid: number; netPayable: number }> = []
      for (let i = 5; i >= 0; i--) {
        const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
        const monthStart = startOfMonth(monthDate)
        const monthEnd = endOfMonth(monthDate)

        const { data: monthSales } = await (supabase as any)
          .from('sales')
          .select('tax_amount')
          .eq('tenant_id', tenantId)
          .eq('status', 'completed')
          .gte('created_at', monthStart.toISOString())
          .lte('created_at', monthEnd.toISOString())

        const { data: monthExpenses } = await (supabase as any)
          .from('expenses')
          .select('amount')
          .eq('tenant_id', tenantId)
          .gte('expense_date', monthStart.toISOString().split('T')[0])
          .lte('expense_date', monthEnd.toISOString().split('T')[0])

        const monthVATCollected = (monthSales || []).reduce((sum: number, s: any) => sum + (s.tax_amount || 0), 0)
        const monthVATPaid = (monthExpenses || []).reduce((sum: number, e: any) => {
          return sum + calculateVATAmount(e.amount || 0, taxRate)
        }, 0)

        summaries.push({
          period: monthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
          vatCollected: monthVATCollected,
          vatPaid: monthVATPaid,
          netPayable: monthVATCollected - monthVATPaid
        })
      }

      setTaxData({
        vatCollected,
        vatPaid,
        netVATPayable: netVATPayable,
        periodSummaries: summaries
      })
    } catch (error) {
      console.error('Error loading tax data:', error)
      toast.error('Failed to load tax report data')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Period Selector */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <Receipt className="h-5 w-5 mr-2 text-green-600" />
              Tax Report (VAT {taxRate}%)
            </CardTitle>
            <select
              value={taxPeriod}
              onChange={(e) => setTaxPeriod(e.target.value as any)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-md"
            >
              <option value="current">Current Month</option>
              <option value="last">Last Month</option>
              <option value="quarter">Current Quarter</option>
              <option value="year">Current Year</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {/* Key Tax Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Card className="bg-green-50 border-green-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">VAT Collected</p>
                    <p className="text-2xl font-bold text-green-600">
                      {formatCurrency(taxData.vatCollected)}
                    </p>
                  </div>
                  <DollarSign className="h-8 w-8 text-green-600 opacity-50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-red-50 border-red-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">VAT Paid</p>
                    <p className="text-2xl font-bold text-red-600">
                      {formatCurrency(taxData.vatPaid)}
                    </p>
                  </div>
                  <CreditCard className="h-8 w-8 text-red-600 opacity-50" />
                </div>
              </CardContent>
            </Card>

            <Card className={`${taxData.netVATPayable >= 0 ? 'bg-blue-50 border-blue-200' : 'bg-orange-50 border-orange-200'}`}>
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Net VAT Payable</p>
                    <p className={`text-2xl font-bold ${taxData.netVATPayable >= 0 ? 'text-blue-600' : 'text-orange-600'}`}>
                      {formatCurrency(taxData.netVATPayable)}
                    </p>
                  </div>
                  <Percent className={`h-8 w-8 ${taxData.netVATPayable >= 0 ? 'text-blue-600' : 'text-orange-600'} opacity-50`} />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Period Summaries */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Monthly Tax Summary (Last 6 Months)</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Period</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">VAT Collected</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">VAT Paid</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Net Payable</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {taxData.periodSummaries.map((summary, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{summary.period}</td>
                      <td className="px-4 py-3 text-sm text-right text-green-600">
                        {formatCurrency(summary.vatCollected)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-red-600">
                        {formatCurrency(summary.vatPaid)}
                      </td>
                      <td className={`px-4 py-3 text-sm text-right font-medium ${
                        summary.netPayable >= 0 ? 'text-blue-600' : 'text-orange-600'
                      }`}>
                        {formatCurrency(summary.netPayable)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// Sales Trends Tab Component
function SalesTrendsTab() {
  const [loading, setLoading] = useState(true)
  const [trendPeriod, setTrendPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly')
  const [trendData, setTrendData] = useState({
    currentPeriod: 0,
    previousPeriod: 0,
    growthPercentage: 0,
    dayOfWeekData: [] as Array<{ day: string; sales: number; revenue: number }>,
    periodData: [] as Array<{ period: string; sales: number; revenue: number }>
  })
  const supabase = createClient()

  useEffect(() => {
    loadTrendData()
  }, [trendPeriod])

  const loadTrendData = async () => {
    try {
      setLoading(true)
      const tenantId = await getUserTenantId()
      if (!tenantId) return

      const now = new Date()
      let currentStart: Date
      const currentEnd: Date = endOfDay(now)
      let previousStart: Date
      let previousEnd: Date

      if (trendPeriod === 'daily') {
        // Last 7 days vs previous 7 days
        currentStart = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000)
        previousEnd = new Date(currentStart.getTime() - 1)
        previousStart = new Date(previousEnd.getTime() - 7 * 24 * 60 * 60 * 1000)
      } else if (trendPeriod === 'weekly') {
        // Last 4 weeks vs previous 4 weeks
        currentStart = new Date(now.getTime() - 28 * 24 * 60 * 60 * 1000)
        previousEnd = new Date(currentStart.getTime() - 1)
        previousStart = new Date(previousEnd.getTime() - 28 * 24 * 60 * 60 * 1000)
      } else {
        // Last 6 months vs previous 6 months
        currentStart = new Date(now.getFullYear(), now.getMonth() - 6, 1)
        previousEnd = new Date(currentStart.getTime() - 1)
        previousStart = new Date(previousEnd.getFullYear(), previousEnd.getMonth() - 5, 1)
      }

      // Get current period sales
      const { data: currentSales } = await (supabase as any)
        .from('sales')
        .select('total_amount, created_at')
        .eq('tenant_id', tenantId)
        .eq('status', 'completed')
        .gte('created_at', currentStart.toISOString())
        .lte('created_at', currentEnd.toISOString())

      // Get previous period sales
      const { data: previousSales } = await (supabase as any)
        .from('sales')
        .select('total_amount, created_at')
        .eq('tenant_id', tenantId)
        .eq('status', 'completed')
        .gte('created_at', previousStart.toISOString())
        .lte('created_at', previousEnd.toISOString())

      const currentRevenue = (currentSales || []).reduce((sum: number, s: any) => sum + (s.total_amount || 0), 0)
      const previousRevenue = (previousSales || []).reduce((sum: number, s: any) => sum + (s.total_amount || 0), 0)
      const growthPercentage = previousRevenue > 0 ? ((currentRevenue - previousRevenue) / previousRevenue) * 100 : 0

      // Day of week analysis (last 30 days)
      const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
      const { data: recentSales } = await (supabase as any)
        .from('sales')
        .select('total_amount, created_at')
        .eq('tenant_id', tenantId)
        .eq('status', 'completed')
        .gte('created_at', thirtyDaysAgo.toISOString())

      const dayOfWeekMap: Record<string, { sales: number; revenue: number }> = {
        'Sunday': { sales: 0, revenue: 0 },
        'Monday': { sales: 0, revenue: 0 },
        'Tuesday': { sales: 0, revenue: 0 },
        'Wednesday': { sales: 0, revenue: 0 },
        'Thursday': { sales: 0, revenue: 0 },
        'Friday': { sales: 0, revenue: 0 },
        'Saturday': { sales: 0, revenue: 0 }
      }

      ;(recentSales || []).forEach((sale: any) => {
        const date = new Date(sale.created_at)
        const dayName = date.toLocaleDateString('en-US', { weekday: 'long' })
        if (dayOfWeekMap[dayName]) {
          dayOfWeekMap[dayName].sales += 1
          dayOfWeekMap[dayName].revenue += sale.total_amount || 0
        }
      })

      const dayOfWeekData = Object.entries(dayOfWeekMap).map(([day, data]) => ({
        day,
        ...data
      }))

      // Period data for chart
      const periodData: Array<{ period: string; sales: number; revenue: number }> = []
      if (trendPeriod === 'daily') {
        for (let i = 6; i >= 0; i--) {
          const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000)
          const dayStart = startOfDay(date)
          const dayEnd = endOfDay(date)
          const daySales = (currentSales || []).filter((s: any) => {
            const saleDate = new Date(s.created_at)
            return saleDate >= dayStart && saleDate <= dayEnd
          })
          periodData.push({
            period: date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
            sales: daySales.length,
            revenue: daySales.reduce((sum: number, s: any) => sum + (s.total_amount || 0), 0)
          })
        }
      } else if (trendPeriod === 'weekly') {
        for (let i = 3; i >= 0; i--) {
          const weekStart = new Date(now.getTime() - (i + 1) * 7 * 24 * 60 * 60 * 1000)
          const weekEnd = new Date(weekStart.getTime() + 6 * 24 * 60 * 60 * 1000)
          const weekSales = (currentSales || []).filter((s: any) => {
            const saleDate = new Date(s.created_at)
            return saleDate >= weekStart && saleDate <= weekEnd
          })
          periodData.push({
            period: `Week ${4 - i}`,
            sales: weekSales.length,
            revenue: weekSales.reduce((sum: number, s: any) => sum + (s.total_amount || 0), 0)
          })
        }
      } else {
        for (let i = 5; i >= 0; i--) {
          const monthDate = new Date(now.getFullYear(), now.getMonth() - i, 1)
          const monthStart = startOfMonth(monthDate)
          const monthEnd = endOfMonth(monthDate)
          const monthSales = (currentSales || []).filter((s: any) => {
            const saleDate = new Date(s.created_at)
            return saleDate >= monthStart && saleDate <= monthEnd
          })
          periodData.push({
            period: monthDate.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }),
            sales: monthSales.length,
            revenue: monthSales.reduce((sum: number, s: any) => sum + (s.total_amount || 0), 0)
          })
        }
      }

      setTrendData({
        currentPeriod: currentRevenue,
        previousPeriod: previousRevenue,
        growthPercentage,
        dayOfWeekData,
        periodData
      })
    } catch (error) {
      console.error('Error loading trend data:', error)
      toast.error('Failed to load sales trends data')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <TrendingUp className="h-5 w-5 mr-2 text-green-600" />
              Sales Trends Analysis
            </CardTitle>
            <select
              value={trendPeriod}
              onChange={(e) => setTrendPeriod(e.target.value as any)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-md"
            >
              <option value="daily">Daily</option>
              <option value="weekly">Weekly</option>
              <option value="monthly">Monthly</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {/* Growth Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Card className="bg-blue-50 border-blue-200">
              <CardContent className="p-4">
                <p className="text-sm text-gray-600 mb-1">Current Period</p>
                <p className="text-2xl font-bold text-blue-600">
                  {formatCurrency(trendData.currentPeriod)}
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {trendPeriod === 'daily' ? 'Last 7 days' : trendPeriod === 'weekly' ? 'Last 4 weeks' : 'Last 6 months'}
                </p>
              </CardContent>
            </Card>

            <Card className="bg-gray-50 border-gray-200">
              <CardContent className="p-4">
                <p className="text-sm text-gray-600 mb-1">Previous Period</p>
                <p className="text-2xl font-bold text-gray-600">
                  {formatCurrency(trendData.previousPeriod)}
                </p>
                <p className="text-xs text-gray-500 mt-1">For comparison</p>
              </CardContent>
            </Card>

            <Card className={`${trendData.growthPercentage >= 0 ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
              <CardContent className="p-4">
                <p className="text-sm text-gray-600 mb-1">Growth</p>
                <p className={`text-2xl font-bold ${trendData.growthPercentage >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {trendData.growthPercentage >= 0 ? '+' : ''}{trendData.growthPercentage.toFixed(1)}%
                </p>
                <p className="text-xs text-gray-500 mt-1">
                  {trendData.growthPercentage >= 0 ? 'Increase' : 'Decrease'}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Period Comparison Chart */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-4">
              {trendPeriod === 'daily' ? 'Daily Sales' : trendPeriod === 'weekly' ? 'Weekly Sales' : 'Monthly Sales'}
            </h3>
            <div className="space-y-3">
              {trendData.periodData.map((item, index) => (
                <div key={index} className="flex items-center space-x-4">
                  <div className="w-24 text-sm text-gray-600">{item.period}</div>
                  <div className="flex-1 bg-gray-200 rounded-full h-8 relative overflow-hidden">
                    <div
                      className="bg-green-600 h-full rounded-full flex items-center justify-end pr-2"
                      style={{ width: `${Math.max(5, (item.revenue / Math.max(...trendData.periodData.map(p => p.revenue), 1)) * 100)}%` }}
                    >
                      <span className="text-xs font-medium text-white">
                        {formatCurrency(item.revenue)}
                      </span>
                    </div>
                  </div>
                  <div className="w-20 text-sm text-right text-gray-600">{item.sales} sales</div>
                </div>
              ))}
            </div>
          </div>

          {/* Day of Week Performance */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Day of Week Performance (Last 30 Days)</h3>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Day</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Sales Count</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Revenue</th>
                    <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Avg. per Sale</th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {trendData.dayOfWeekData.map((day, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-4 py-3 text-sm font-medium text-gray-900">{day.day}</td>
                      <td className="px-4 py-3 text-sm text-right text-gray-600">{day.sales}</td>
                      <td className="px-4 py-3 text-sm text-right text-green-600">
                        {formatCurrency(day.revenue)}
                      </td>
                      <td className="px-4 py-3 text-sm text-right text-gray-600">
                        {day.sales > 0 ? formatCurrency(day.revenue / day.sales) : formatCurrency(0)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

// Slow-Moving Stock Tab Component
function SlowMovingStockTab() {
  const [loading, setLoading] = useState(true)
  const [ageFilter, setAgeFilter] = useState<'30' | '60' | '90'>('30')
  const [stockData, setStockData] = useState({
    totalSlowItems: 0,
    totalQuantity: 0,
    totalValue: 0,
    items: [] as Array<{
      id: string
      name: string
      sku: string
      current_stock: number
      cost_price: number
      selling_price: number
      lastSoldDate: string | null
      daysSinceLastSale: number
      stockValue: number
    }>
  })
  const supabase = createClient()

  useEffect(() => {
    loadSlowStockData()
  }, [ageFilter])

  const loadSlowStockData = async () => {
    try {
      setLoading(true)
      const tenantId = await getUserTenantId()
      if (!tenantId) return

      // Get all products
      const { data: products } = await (supabase as any)
        .from('products')
        .select('id, name, sku, current_stock, cost_price, selling_price')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .gt('current_stock', 0)

      if (!products || products.length === 0) {
        setStockData({ totalSlowItems: 0, totalQuantity: 0, totalValue: 0, items: [] })
        return
      }

      // Get last sale date for each product
      const productIds = products.map((p: any) => p.id)
      const cutoffDate = new Date()
      cutoffDate.setDate(cutoffDate.getDate() - parseInt(ageFilter))

      const { data: saleItems } = await (supabase as any)
        .from('sale_items')
        .select(`
          product_id,
          sale:sales(created_at, tenant_id)
        `)
        .in('product_id', productIds)
        .eq('sale.tenant_id', tenantId)
        .order('sale.created_at', { ascending: false })

      // Create a map of last sale dates
      const lastSaleMap: Record<string, Date> = {}
      ;(saleItems || []).forEach((item: any) => {
        if (item.sale && item.sale.created_at) {
          const productId = item.product_id
          const saleDate = new Date(item.sale.created_at)
          if (!lastSaleMap[productId] || saleDate > lastSaleMap[productId]) {
            lastSaleMap[productId] = saleDate
          }
        }
      })

      // Filter slow-moving items
      const slowItems = products
        .map((product: any) => {
          const lastSoldDate = lastSaleMap[product.id] || null
          const daysSinceLastSale = lastSoldDate
            ? Math.floor((new Date().getTime() - lastSoldDate.getTime()) / (1000 * 60 * 60 * 24))
            : 999 // Never sold
          
          return {
            id: product.id,
            name: product.name,
            sku: product.sku || 'N/A',
            current_stock: product.current_stock || 0,
            cost_price: product.cost_price || 0,
            selling_price: product.selling_price || 0,
            lastSoldDate: lastSoldDate ? lastSoldDate.toISOString() : null,
            daysSinceLastSale,
            stockValue: (product.cost_price || 0) * (product.current_stock || 0)
          }
        })
        .filter((item: any) => item.daysSinceLastSale >= parseInt(ageFilter))
        .sort((a: any, b: any) => b.daysSinceLastSale - a.daysSinceLastSale)

      const totalQuantity = slowItems.reduce((sum: number, item: any) => sum + item.current_stock, 0)
      const totalValue = slowItems.reduce((sum: number, item: any) => sum + item.stockValue, 0)

      setStockData({
        totalSlowItems: slowItems.length,
        totalQuantity,
        totalValue,
        items: slowItems
      })
    } catch (error) {
      console.error('Error loading slow stock data:', error)
      toast.error('Failed to load slow-moving stock data')
    } finally {
      setLoading(false)
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
      </div>
    )
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <Clock className="h-5 w-5 mr-2 text-orange-600" />
              Slow-Moving Stock Report
            </CardTitle>
            <select
              value={ageFilter}
              onChange={(e) => setAgeFilter(e.target.value as any)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-md"
            >
              <option value="30">Not sold in 30+ days</option>
              <option value="60">Not sold in 60+ days</option>
              <option value="90">Not sold in 90+ days</option>
            </select>
          </div>
        </CardHeader>
        <CardContent>
          {/* Summary Metrics */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
            <Card className="bg-orange-50 border-orange-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Slow-Moving Items</p>
                    <p className="text-2xl font-bold text-orange-600">
                      {stockData.totalSlowItems}
                    </p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-orange-600 opacity-50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-yellow-50 border-yellow-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Total Quantity</p>
                    <p className="text-2xl font-bold text-yellow-600">
                      {stockData.totalQuantity.toLocaleString()}
                    </p>
                  </div>
                  <Package className="h-8 w-8 text-yellow-600 opacity-50" />
                </div>
              </CardContent>
            </Card>

            <Card className="bg-red-50 border-red-200">
              <CardContent className="p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600">Value Tied Up</p>
                    <p className="text-2xl font-bold text-red-600">
                      {formatCurrency(stockData.totalValue)}
                    </p>
                  </div>
                  <DollarSign className="h-8 w-8 text-red-600 opacity-50" />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Aging Analysis */}
          <div className="mb-6">
            <h3 className="text-lg font-semibold mb-4">Aging Analysis</h3>
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="p-4 bg-gray-50 rounded-lg">
                <p className="text-sm text-gray-600">30-60 days</p>
                <p className="text-xl font-bold text-gray-900">
                  {stockData.items.filter(i => i.daysSinceLastSale >= 30 && i.daysSinceLastSale < 60).length}
                </p>
              </div>
              <div className="p-4 bg-yellow-50 rounded-lg">
                <p className="text-sm text-gray-600">60-90 days</p>
                <p className="text-xl font-bold text-yellow-700">
                  {stockData.items.filter(i => i.daysSinceLastSale >= 60 && i.daysSinceLastSale < 90).length}
                </p>
              </div>
              <div className="p-4 bg-orange-50 rounded-lg">
                <p className="text-sm text-gray-600">90-180 days</p>
                <p className="text-xl font-bold text-orange-700">
                  {stockData.items.filter(i => i.daysSinceLastSale >= 90 && i.daysSinceLastSale < 180).length}
                </p>
              </div>
              <div className="p-4 bg-red-50 rounded-lg">
                <p className="text-sm text-gray-600">180+ days</p>
                <p className="text-xl font-bold text-red-700">
                  {stockData.items.filter(i => i.daysSinceLastSale >= 180).length}
                </p>
              </div>
            </div>
          </div>

          {/* Slow-Moving Items Table */}
          <div>
            <h3 className="text-lg font-semibold mb-4">Slow-Moving Items</h3>
            {stockData.items.length === 0 ? (
              <div className="text-center py-8 bg-gray-50 rounded-lg">
                <Package className="h-12 w-12 mx-auto text-gray-300 mb-4" />
                <p className="text-gray-600">No slow-moving items found for the selected period</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">Product</th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Stock Qty</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Cost Price</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Stock Value</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Last Sold</th>
                      <th className="px-4 py-3 text-right text-xs font-medium text-gray-500 uppercase">Days Since</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {stockData.items.map((item) => (
                      <tr key={item.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 text-sm font-medium text-gray-900">{item.name}</td>
                        <td className="px-4 py-3 text-sm text-gray-600">{item.sku}</td>
                        <td className="px-4 py-3 text-sm text-right text-gray-600">{item.current_stock}</td>
                        <td className="px-4 py-3 text-sm text-right text-gray-600">
                          {formatCurrency(item.cost_price)}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-red-600 font-medium">
                          {formatCurrency(item.stockValue)}
                        </td>
                        <td className="px-4 py-3 text-sm text-right text-gray-600">
                          {item.lastSoldDate ? formatDate(item.lastSoldDate) : 'Never'}
                        </td>
                        <td className="px-4 py-3 text-sm text-right">
                          <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                            item.daysSinceLastSale >= 180 ? 'bg-red-100 text-red-800' :
                            item.daysSinceLastSale >= 90 ? 'bg-orange-100 text-orange-800' :
                            item.daysSinceLastSale >= 60 ? 'bg-yellow-100 text-yellow-800' :
                            'bg-gray-100 text-gray-800'
                          }`}>
                            {item.daysSinceLastSale === 999 ? 'Never' : `${item.daysSinceLastSale} days`}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
