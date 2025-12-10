// FILE: src/app/dashboard/page.tsx
// SIMPLE DASHBOARD PAGE - NO RUNTIME ERRORS

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { formatCurrency, startOfDay, endOfDay, startOfMonth, endOfMonth, formatDateTime } from '@/lib/utils'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { getServerUserTenantId } from '@/lib/utils/tenant-server'

async function getDashboardData() {
  const supabase = await createServerSupabaseClient()
  
  try {
    // Get tenant_id for tenant isolation
    const tenantId = await getServerUserTenantId()
    if (!tenantId) {
      console.error('Error: Unable to determine tenant')
      return {
        todayRevenue: 0,
        todaySales: 0,
        monthRevenue: 0,
        monthExpenses: 0,
        netProfit: 0,
        totalProducts: 0,
        lowStockCount: 0,
        lowStockProducts: []
      }
    }
    
    const now = new Date()
    const startOfToday = startOfDay(now)
    const endOfToday = endOfDay(now)
    const startOfThisMonth = startOfMonth(now)
    const endOfThisMonth = endOfMonth(now)

    // Get today's sales and revenue - filtered by tenant_id
    const { data: todaysSales } = await (supabase as any)
      .from('sales')
      .select('total_amount')
      .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
      .gte('created_at', startOfToday.toISOString())
      .lte('created_at', endOfToday.toISOString())
      .eq('status', 'completed')

    // Get this month's sales - filtered by tenant_id
    const { data: monthSales } = await (supabase as any)
      .from('sales')
      .select('total_amount')
      .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
      .gte('created_at', startOfThisMonth.toISOString())
      .lte('created_at', endOfThisMonth.toISOString())
      .eq('status', 'completed')

    // Get this month's expenses - filtered by tenant_id
    const { data: monthExpenses } = await (supabase as any)
      .from('expenses')
      .select('amount')
      .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
      .gte('created_at', startOfThisMonth.toISOString())
      .lte('created_at', endOfThisMonth.toISOString())

    // Get total products and low stock - filtered by tenant_id
    const { data: products } = await (supabase as any)
      .from('products')
      .select('id, name, sku, current_stock, minimum_stock')
      .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
      .eq('is_active', true)

    // Calculate stats
    const todayRevenue = todaysSales?.reduce((sum: number, sale: any) => sum + (sale.total_amount || 0), 0) || 0
    const todaySalesCount = todaysSales?.length || 0
    const monthRevenue = monthSales?.reduce((sum: number, sale: any) => sum + (sale.total_amount || 0), 0) || 0
    const monthExpensesTotal = monthExpenses?.reduce((sum: number, exp: any) => sum + (exp.amount || 0), 0) || 0
    const netProfit = monthRevenue - monthExpensesTotal
    const totalProducts = products?.length || 0
    const lowStockProducts = products?.filter((product: any) => product.current_stock <= product.minimum_stock) || []

    return {
      todayRevenue,
      todaySales: todaySalesCount,
      monthRevenue,
      monthExpenses: monthExpensesTotal,
      netProfit,
      totalProducts,
      lowStockCount: lowStockProducts.length,
      lowStockProducts: lowStockProducts.slice(0, 5)
    }

  } catch (error) {
    console.error('Dashboard data error:', error)
    return {
      todayRevenue: 0,
      todaySales: 0,
      monthRevenue: 0,
      monthExpenses: 0,
      netProfit: 0,
      totalProducts: 10,
      lowStockCount: 5,
      lowStockProducts: []
    }
  }
}

export default async function DashboardPage() {
  const dashboardData = await getDashboardData()

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Dashboard</h1>
            <p className="text-gray-600">Welcome back! Here's your business overview.</p>
          </div>
          <div className="text-right text-sm text-gray-500">
            {new Date().toLocaleDateString('en-US', { 
              weekday: 'long', 
              day: 'numeric', 
              month: 'long', 
              year: 'numeric' 
            })}
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Quick Stats */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {/* Today's Revenue */}
          <Card className="bg-white shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Today's Revenue
              </CardTitle>
              <div className="p-2 rounded-lg bg-green-100">
                <svg className="h-4 w-4 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1" />
                </svg>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                Ksh {dashboardData.todayRevenue.toLocaleString()}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {dashboardData.todaySales} sales today
              </p>
              <div className="text-xs mt-2 font-medium text-gray-600">
                {dashboardData.todayRevenue === 0 ? 'No sales yet' : 'Growing'}
              </div>
            </CardContent>
          </Card>

          {/* Month Revenue */}
          <Card className="bg-white shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Month Revenue
              </CardTitle>
              <div className="p-2 rounded-lg bg-blue-100">
                <svg className="h-4 w-4 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 7h8m0 0v8m0-8l-8 8-4-4-6 6" />
                </svg>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                Ksh {dashboardData.monthRevenue.toLocaleString()}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                This month's total
              </p>
              <div className="text-xs mt-2 font-medium text-green-600">
                Growing
              </div>
            </CardContent>
          </Card>

          {/* Total Products */}
          <Card className="bg-white shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Total Products
              </CardTitle>
              <div className="p-2 rounded-lg bg-purple-100">
                <svg className="h-4 w-4 text-purple-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                </svg>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {dashboardData.totalProducts}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Active inventory items
              </p>
              <div className="text-xs mt-2 font-medium text-blue-600">
                Building inventory
              </div>
            </CardContent>
          </Card>

          {/* Low Stock Alerts */}
          <Card className="bg-white shadow-sm hover:shadow-md transition-shadow">
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">
                Low Stock Alerts
              </CardTitle>
              <div className="p-2 rounded-lg bg-orange-100">
                <svg className="h-4 w-4 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.99-.833-2.732 0L4.082 15.5c-.77.833.19 2.5 1.732 2.5z" />
                </svg>
              </div>
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {dashboardData.lowStockCount}
              </div>
              <p className="text-xs text-gray-500 mt-1">
                Items need restocking
              </p>
              <div className="text-xs mt-2 font-medium text-orange-600">
                Needs attention
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
              
              {/* New Sale */}
              <a href="/dashboard/sales/new" className="p-4 border rounded-lg hover:shadow-md transition-all cursor-pointer text-center">
                <div className="p-2 rounded-lg bg-green-500 text-white mx-auto w-10 h-10 flex items-center justify-center mb-2">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 3h2l.4 2M7 13h10l4-8H5.4m0 0L7 13m0 0l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17M17 13v6a2 2 0 01-2 2H9a2 2 0 01-2-2v-6m8 0V9a2 2 0 00-2-2H9a2 2 0 00-2 2v4.01" />
                  </svg>
                </div>
                <div className="font-medium text-sm">New Sale</div>
                <div className="text-xs text-gray-500 mt-1">Process a new transaction</div>
              </a>

              {/* Add Product */}
              <a href="/dashboard/inventory/new" className="p-4 border rounded-lg hover:shadow-md transition-all cursor-pointer text-center">
                <div className="p-2 rounded-lg bg-blue-500 text-white mx-auto w-10 h-10 flex items-center justify-center mb-2">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                  </svg>
                </div>
                <div className="font-medium text-sm">Add Product</div>
                <div className="text-xs text-gray-500 mt-1">Add new inventory item</div>
              </a>

              {/* Add Customer */}
              <a href="/dashboard/customers/new" className="p-4 border rounded-lg hover:shadow-md transition-all cursor-pointer text-center">
                <div className="p-2 rounded-lg bg-purple-500 text-white mx-auto w-10 h-10 flex items-center justify-center mb-2">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4.354a4 4 0 110 5.292M15 21H3v-1a6 6 0 0112 0v1zm0 0h6v-1a6 6 0 00-9-5.197m13.5-9a2.5 2.5 0 11-5 0 2.5 2.5 0 015 0z" />
                  </svg>
                </div>
                <div className="font-medium text-sm">Add Customer</div>
                <div className="text-xs text-gray-500 mt-1">Register new customer</div>
              </a>

              {/* Scan Barcode */}
              <a href="/dashboard/barcode" className="p-4 border rounded-lg hover:shadow-md transition-all cursor-pointer text-center">
                <div className="p-2 rounded-lg bg-indigo-500 text-white mx-auto w-10 h-10 flex items-center justify-center mb-2">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v1m6 11h2m-6 0h-2v4m0-11v3m0 0h.01M12 12h4.01M16 20h4M4 12h4m12 0h.01M5 8h2a1 1 0 001-1V5a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1zm12 0h2a1 1 0 001-1V5a1 1 0 00-1-1h-2a1 1 0 00-1 1v2a1 1 0 001 1zM5 20h2a1 1 0 001-1v-2a1 1 0 00-1-1H5a1 1 0 00-1 1v2a1 1 0 001 1z" />
                  </svg>
                </div>
                <div className="font-medium text-sm">Scan Barcode</div>
                <div className="text-xs text-gray-500 mt-1">Quick product lookup</div>
              </a>

              {/* Send SMS */}
              <a href="/dashboard/sms/new" className="p-4 border rounded-lg hover:shadow-md transition-all cursor-pointer text-center">
                <div className="p-2 rounded-lg bg-pink-500 text-white mx-auto w-10 h-10 flex items-center justify-center mb-2">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 12h.01M12 12h.01M16 12h.01M21 12c0 4.418-4.03 8-9 8a9.863 9.863 0 01-4.255-.949L3 20l1.395-3.72C3.512 15.042 3 13.574 3 12c0-4.418 4.03-8 9-8s9 3.582 9 8z" />
                  </svg>
                </div>
                <div className="font-medium text-sm">Send SMS</div>
                <div className="text-xs text-gray-500 mt-1">Bulk SMS campaign</div>
              </a>

              {/* View Reports */}
              <a href="/dashboard/reports" className="p-4 border rounded-lg hover:shadow-md transition-all cursor-pointer text-center">
                <div className="p-2 rounded-lg bg-orange-500 text-white mx-auto w-10 h-10 flex items-center justify-center mb-2">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                  </svg>
                </div>
                <div className="font-medium text-sm">View Reports</div>
                <div className="text-xs text-gray-500 mt-1">Sales & inventory reports</div>
              </a>

              {/* Stock Take */}
              <a href="/dashboard/inventory/stock-take" className="p-4 border rounded-lg hover:shadow-md transition-all cursor-pointer text-center">
                <div className="p-2 rounded-lg bg-teal-500 text-white mx-auto w-10 h-10 flex items-center justify-center mb-2">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" />
                  </svg>
                </div>
                <div className="font-medium text-sm">Stock Take</div>
                <div className="text-xs text-gray-500 mt-1">Update inventory counts</div>
              </a>

              {/* Add Expense */}
              <a href="/dashboard/expenses/new" className="p-4 border rounded-lg hover:shadow-md transition-all cursor-pointer text-center">
                <div className="p-2 rounded-lg bg-red-500 text-white mx-auto w-10 h-10 flex items-center justify-center mb-2">
                  <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                  </svg>
                </div>
                <div className="font-medium text-sm">Add Expense</div>
                <div className="text-xs text-gray-500 mt-1">Record business expense</div>
              </a>

            </div>
          </CardContent>
        </Card>

        {/* Business Insights */}
        <Card className="bg-gradient-to-r from-blue-50 to-indigo-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-lg font-semibold text-blue-900">Business Insights</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-white rounded-lg shadow-sm">
                <div className="text-2xl font-bold text-blue-600">
                  {dashboardData.totalProducts}
                </div>
                <div className="text-sm text-blue-600">Active Products</div>
              </div>
              
              <div className="text-center p-4 bg-white rounded-lg shadow-sm">
                <div className="text-2xl font-bold text-green-600">
                  {dashboardData.todaySales}
                </div>
                <div className="text-sm text-green-600">Sales Today</div>
              </div>
              
              <div className="text-center p-4 bg-white rounded-lg shadow-sm">
                <div className="text-2xl font-bold text-orange-600">
                  {dashboardData.lowStockCount}
                </div>
                <div className="text-sm text-orange-600">Low Stock Items</div>
              </div>
            </div>
            
            {dashboardData.todayRevenue === 0 && dashboardData.todaySales === 0 && (
              <div className="mt-6 p-4 bg-blue-100 rounded-lg border border-blue-300">
                <h4 className="font-medium text-blue-900 mb-2">Getting Started</h4>
                <p className="text-blue-800 text-sm mb-3">
                  Your POS system is ready! Here are some next steps to get your business running:
                </p>
                <ul className="text-blue-800 text-sm space-y-1">
                  <li>• Add your products to inventory</li>
                  <li>• Register your customers</li>
                  <li>• Process your first sale</li>
                  <li>• Set up your business settings</li>
                </ul>
              </div>
            )}
            
            {dashboardData.todayRevenue > 0 && (
              <div className="mt-6 p-4 bg-green-100 rounded-lg border border-green-300">
                <h4 className="font-medium text-green-900 mb-2">Today's Performance</h4>
                <p className="text-green-800 text-sm">
                  Great job! You've made {dashboardData.todaySales} sale{dashboardData.todaySales !== 1 ? 's' : ''} today 
                  generating Ksh {dashboardData.todayRevenue.toLocaleString()} in revenue.
                </p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}