'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { 
  DollarSign, 
  Calendar, 
  TrendingUp, 
  TrendingDown, 
  Search, 
  Plus,
  Filter,
  Download,
  Eye,
  Edit,
  Trash2
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { formatCurrency, formatDateTime } from '@/lib/utils'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'

interface Expense {
  id: string
  category: string
  amount: number
  description: string | null
  created_at: string
  updated_at: string
  payment_method: string
  reference: string | null
  tenant_id: string | null
}

export default function ExpensesPage() {
  const [expenses, setExpenses] = useState<Expense[]>([])
  const [filteredExpenses, setFilteredExpenses] = useState<Expense[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [stats, setStats] = useState({
    totalExpenses: 0,
    thisMonth: 0,
    lastMonth: 0,
    trend: 0
  })

  const router = useRouter()
  const supabase = createClient()

  const loadExpenses = async () => {
    try {
      setLoading(true)
      
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant. Please log in again.')
        return
      }
      
      const { data, error } = await supabase
        .from('expenses')
        .select('*')
        .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
        .order('created_at', { ascending: false })

      if (error) throw error

      const typedExpenses: Expense[] = (data || []) as any

      setExpenses(typedExpenses)
      setFilteredExpenses(typedExpenses)
      calculateStats(typedExpenses)
    } catch (error) {
      console.error('Error loading expenses:', error)
      toast.error('Failed to load expenses')
    } finally {
      setLoading(false)
    }
  }

  const calculateStats = (expensesData: Expense[]) => {
    const now = new Date()
    const thisMonth = now.getMonth()
    const thisYear = now.getFullYear()
    const lastMonth = thisMonth === 0 ? 11 : thisMonth - 1
    const lastMonthYear = thisMonth === 0 ? thisYear - 1 : thisYear

    const total = expensesData.reduce((sum, exp) => sum + exp.amount, 0)
    
    const thisMonthTotal = expensesData
      .filter(exp => {
        const date = new Date(exp.created_at || '')
        return date.getMonth() === thisMonth && date.getFullYear() === thisYear
      })
      .reduce((sum, exp) => sum + exp.amount, 0)

    const lastMonthTotal = expensesData
      .filter(exp => {
        const date = new Date(exp.created_at || '')
        return date.getMonth() === lastMonth && date.getFullYear() === lastMonthYear
      })
      .reduce((sum, exp) => sum + exp.amount, 0)

    const trend = lastMonthTotal === 0 ? 0 : ((thisMonthTotal - lastMonthTotal) / lastMonthTotal) * 100

    setStats({
      totalExpenses: total,
      thisMonth: thisMonthTotal,
      lastMonth: lastMonthTotal,
      trend
    })
  }

  useEffect(() => {
    loadExpenses()
  }, [])

  useEffect(() => {
    let filtered = expenses

    if (searchQuery) {
      filtered = filtered.filter(exp =>
        exp.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        exp.category.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    if (categoryFilter) {
      filtered = filtered.filter(exp => exp.category === categoryFilter)
    }

    setFilteredExpenses(filtered)
  }, [searchQuery, categoryFilter, expenses])

  const categories = Array.from(new Set(expenses.map(exp => exp.category)))

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500 mx-auto"></div>
          <p className="mt-2 text-gray-500">Loading expenses...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Expenses</h1>
            <p className="text-gray-600">Track and manage business expenses</p>
          </div>
          <div className="flex space-x-3">
            <Button 
              variant="outline" 
              onClick={() => {
                // Export expenses to CSV
                const csvContent = [
                  ['Date', 'Description', 'Category', 'Amount', 'Payment Method', 'Reference'].join(','),
                  ...filteredExpenses.map(exp => [
                    new Date(exp.created_at).toLocaleDateString(),
                    `"${(exp.description || '').replace(/"/g, '""')}"`,
                    exp.category,
                    exp.amount,
                    exp.payment_method,
                    exp.reference || ''
                  ].join(','))
                ].join('\n')
                
                const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
                const link = document.createElement('a')
                link.href = URL.createObjectURL(blob)
                link.download = `expenses-${new Date().toISOString().split('T')[0]}.csv`
                document.body.appendChild(link)
                link.click()
                document.body.removeChild(link)
                URL.revokeObjectURL(link.href)
                toast.success('Expenses exported successfully!')
              }}
            >
              <Download className="h-4 w-4 mr-2" />
              Export CSV
            </Button>
            <Button onClick={() => router.push('/dashboard/expenses/new')}>
              <Plus className="h-4 w-4 mr-2" />
              Add Expense
            </Button>
          </div>
        </div>
      </div>

      <div className="p-6">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Expenses</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.totalExpenses)}</p>
                </div>
                <DollarSign className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">This Month</p>
                  <p className="text-2xl font-bold text-gray-900">{formatCurrency(stats.thisMonth)}</p>
                </div>
                <Calendar className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Trend</p>
                  <p className={`text-2xl font-bold ${stats.trend >= 0 ? 'text-red-500' : 'text-green-500'}`}>
                    {stats.trend >= 0 ? '+' : ''}{stats.trend.toFixed(1)}%
                  </p>
                </div>
                {stats.trend >= 0 ? (
                  <TrendingUp className="h-8 w-8 text-red-500" />
                ) : (
                  <TrendingDown className="h-8 w-8 text-green-500" />
                )}
              </div>
            </CardContent>
          </Card>
        </div>

        <Card className="mb-6">
          <CardContent className="p-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search expenses..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">All Categories</option>
                {categories.map(cat => (
                  <option key={cat} value={cat}>{cat}</option>
                ))}
              </select>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Recent Expenses</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {filteredExpenses.length === 0 ? (
                <p className="text-center text-gray-500 py-8">No expenses found</p>
              ) : (
                filteredExpenses.map((expense) => (
                  <div
                    key={expense.id}
                    className="flex items-center justify-between p-4 border border-gray-200 rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <Badge variant="outline">{expense.category}</Badge>
                        <p className="font-medium text-gray-900">{expense.description || 'No description'}</p>
                      </div>
                      <p className="text-sm text-gray-500 mt-1">
                        {new Date(expense.created_at || '').toLocaleDateString()}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold text-gray-900">{formatCurrency(expense.amount)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
