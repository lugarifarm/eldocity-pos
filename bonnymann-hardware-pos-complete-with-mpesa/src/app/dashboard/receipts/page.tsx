// FILE: src/app/dashboard/receipts/page.tsx
// RECEIPTS MANAGEMENT PAGE
// PATH: src/app/dashboard/receipts/page.tsx
// URL: /dashboard/receipts

'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Search, 
  Receipt, 
  Calendar,
  CreditCard,
  Printer,
  Mail,
  Eye,
  Download,
  Filter,
  RefreshCw
} from 'lucide-react'
import { formatCurrency, formatDate, startOfDay, startOfWeek, startOfMonth, debounce } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { PrintReceiptButton } from '@/components/receipts/print-receipt-button'
import { PrintableReceipt } from '@/components/receipts/printable-receipt'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { getBusinessSettings } from '@/lib/services/business-settings-service'

interface SaleItem {
  id: string
  product_id: string
  quantity: number
  unit_price: number
  line_total: number
  products: {
    name: string
    sku: string
  } | null
}

interface Sale {
  id: string
  sale_number: string
  customer_id: string | null
  subtotal: number
  tax_amount: number
  discount_amount: number
  total_amount: number
  payment_method: 'cash' | 'mpesa' | 'card' | 'credit'
  status: string
  created_at: string
  sale_items: SaleItem[]
  customers: Customer | null
}

interface Customer {
  id: string
  name: string
  phone: string | null
  email: string | null
}

export default function ReceiptsPage() {
  const [sales, setSales] = useState<Sale[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [dateFilter, setDateFilter] = useState<'today' | 'week' | 'month' | ''>('')
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'cash' | 'mpesa' | 'card'>('all')
  const [selectedSale, setSelectedSale] = useState<Sale | null>(null)
  const [showReceiptPreview, setShowReceiptPreview] = useState(false)
  const [businessInfo, setBusinessInfo] = useState<any>(null)

  const supabase = createClient()

  // Debounced search function
  const debouncedSearch = debounce((query: string) => {
    setSearchQuery(query)
  }, 300)

  useEffect(() => {
    loadSales()
    loadBusinessInfo()
  }, [searchQuery, dateFilter, paymentFilter])

  const loadBusinessInfo = async () => {
    try {
      const settings = await getBusinessSettings()
      setBusinessInfo({
        business_name: settings.business_name,
        business_address: settings.business_address || undefined,
        business_phone: settings.business_phone || undefined,
        business_email: settings.business_email || undefined,
        business_website: settings.business_website || undefined
      })
    } catch (error) {
      console.error('Error loading business info:', error)
      // Fallback to defaults
      setBusinessInfo({
        business_name: process.env.NEXT_PUBLIC_BUSINESS_NAME || 'Eldocity Paints & Hardware',
        business_address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || 'P.O Box 7973-30100 Eldoret',
        business_phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE || '0769890350',
        business_email: process.env.NEXT_PUBLIC_BUSINESS_EMAIL || 'eldocitypaintsandhardware@gmail.com',
        business_website: process.env.NEXT_PUBLIC_BUSINESS_WEBSITE || 'www.eldocity.shop'
      })
    }
  }

  const loadSales = async () => {
    try {
      setLoading(true)
      
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        console.error('Error: Unable to determine tenant')
        toast.error('Unable to determine tenant. Please log in again.')
        setSales([])
        return
      }
      
      let query = supabase
        .from('sales')
        .select(`
          *,
          sale_items (
            id,
            product_id,
            quantity,
            unit_price,
            line_total,
            products (
              name,
              sku
            )
          ),
          customers (
            id,
            name,
            phone,
            email
          )
        `)
        .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id for tenant isolation
        .eq('status', 'completed')
        .order('created_at', { ascending: false })

      if (searchQuery.trim()) {
        query = query.or(`sale_number.ilike.%${searchQuery}%`)
      }

      if (dateFilter) {
        const today = new Date()
        let startDate: Date
        
        switch (dateFilter) {
          case 'today':
            startDate = startOfDay(today)
            break
          case 'week':
            startDate = startOfWeek(today)
            break
          case 'month':
            startDate = startOfMonth(today)
            break
          default:
            startDate = startOfDay(today)
        }
        
        query = query.gte('created_at', startDate.toISOString())
      }

      if (paymentFilter && paymentFilter !== 'all') {
        query = query.eq('payment_method', paymentFilter)
      }

      const { data, error } = await query

      if (error) throw error

      setSales(data || [])
    } catch (error) {
      console.error('Error loading sales:', error)
      toast.error('Failed to load receipts')
    } finally {
      setLoading(false)
    }
  }

  const handleEmailReceipt = async (sale: Sale) => {
    if (!sale.customers?.email) {
      toast.error('No email address available for this customer')
      return
    }

    try {
      const response = await fetch('/api/receipts/email', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          customerEmail: sale.customers.email,
          sale: {
            ...sale,
            customer_name: sale.customers.name,
            customer_email: sale.customers.email || undefined,
            customer_phone: sale.customers.phone || undefined,
            sale_items: sale.sale_items.map(item => ({
              ...item,
              product_name: item.products?.name || 'Unknown Product'
            }))
          }
        })
      })

      if (response.ok) {
        toast.success(`Receipt emailed to ${sale.customers.email}`)
      } else {
        throw new Error('Failed to send email')
      }
    } catch (error) {
      console.error('Email error:', error)
      toast.error('Failed to send receipt email')
    }
  }

  const handleViewReceipt = (sale: Sale) => {
    setSelectedSale(sale)
    setShowReceiptPreview(true)
  }

  const getTotalValue = () => {
    return sales.reduce((sum, sale) => sum + sale.total_amount, 0)
  }

  const getPaymentMethodIcon = (method: string) => {
    switch (method) {
      case 'cash':
        return '💵'
      case 'mpesa':
        return '📱'
      case 'card':
        return '💳'
      default:
        return '💰'
    }
  }

  if (loading) {
    return (
      <div className="h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500 mx-auto"></div>
          <p className="mt-2 text-gray-500">Loading receipts...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Receipts Management</h1>
        <p className="text-gray-600">View, reprint, and manage all sales receipts</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Receipt className="h-8 w-8 text-blue-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Receipts</p>
                <p className="text-2xl font-bold text-gray-900">{sales.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <CreditCard className="h-8 w-8 text-green-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Total Value</p>
                <p className="text-2xl font-bold text-gray-900">
                  {formatCurrency(getTotalValue())}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <Calendar className="h-8 w-8 text-purple-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Today's Sales</p>
                <p className="text-2xl font-bold text-gray-900">
                  {sales.filter(sale => 
                    new Date(sale.created_at).toDateString() === new Date().toDateString()
                  ).length}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center">
              <RefreshCw className="h-8 w-8 text-orange-600" />
              <div className="ml-4">
                <p className="text-sm font-medium text-gray-600">Last Updated</p>
                <p className="text-sm font-bold text-gray-900">
                  {sales.length > 0 ? formatDate(sales[0].created_at) : 'No sales'}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filters */}
      <Card className="mb-6">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Filter className="h-5 w-5 mr-2" />
            Filters & Search
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            {/* Search */}
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search by receipt number..."
                onChange={(e) => debouncedSearch(e.target.value)}
                className="pl-10"
              />
            </div>

            {/* Date Filter */}
            <select
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">All Time</option>
              <option value="today">Today</option>
              <option value="week">This Week</option>
              <option value="month">This Month</option>
            </select>

            {/* Payment Method Filter */}
            <select
              value={paymentFilter}
              onChange={(e) => setPaymentFilter(e.target.value as any)}
              className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">All Payment Methods</option>
              <option value="cash">Cash</option>
              <option value="mpesa">M-Pesa</option>
              <option value="card">Card</option>
            </select>

            {/* Refresh Button */}
            <Button onClick={loadSales} variant="outline">
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Receipts List */}
      <Card>
        <CardHeader>
          <CardTitle>Sales Receipts ({sales.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {sales.length === 0 ? (
            <div className="text-center py-8">
              <Receipt className="h-12 w-12 mx-auto text-gray-300 mb-4" />
              <p className="text-gray-500">No receipts found</p>
              <p className="text-sm text-gray-400 mt-2">
                {searchQuery || dateFilter || paymentFilter !== 'all' 
                  ? 'Try adjusting your filters'
                  : 'Complete some sales to see receipts here'
                }
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {sales.map((sale) => (
                <div
                  key={sale.id}
                  className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                >
                  <div className="flex items-center space-x-4">
                    <div className="bg-blue-100 p-2 rounded-lg">
                      <Receipt className="h-5 w-5 text-blue-600" />
                    </div>
                    <div>
                      <div>
                        <p className="font-medium">
                          Receipt #{sale.sale_number}
                        </p>
                        <p className="text-sm text-gray-500">
                          Customer: {sale.customers?.name || 'Walk-in Customer'}
                        </p>
                        {sale.customers?.phone && (
                          <p className="text-sm text-gray-500">
                            Phone: {sale.customers.phone}
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex items-center space-x-4">
                    <div className="text-right">
                      <p className="font-bold text-green-600">
                        {formatCurrency(sale.total_amount)}
                      </p>
                      <p className="text-sm text-gray-500">
                        {getPaymentMethodIcon(sale.payment_method)} {sale.payment_method.toUpperCase()}
                      </p>
                      <p className="text-xs text-gray-400">
                        {formatDate(sale.created_at)}
                      </p>
                    </div>
                    
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleViewReceipt(sale)}
                        className="mr-2"
                      >
                        <Eye className="h-4 w-4 mr-1" />
                        View
                      </Button>
                      
                      <PrintReceiptButton
                        sale={{
                          ...sale,
                          customer_name: sale.customers?.name || 'Walk-in Customer',
                          customer_email: sale.customers?.email || undefined,
                          customer_phone: sale.customers?.phone || undefined,
                          sale_items: sale.sale_items.map(item => ({
                            ...item,
                            product_name: item.products?.name || 'Unknown Product'
                          }))
                        }}
                        businessInfo={{
                          business_name: process.env.NEXT_PUBLIC_BUSINESS_NAME || 'Eldocity Paints & Hardware',
                          business_address: process.env.NEXT_PUBLIC_BUSINESS_ADDRESS || 'P.O Box 7973-30100 Eldoret',
                          business_phone: process.env.NEXT_PUBLIC_BUSINESS_PHONE || '0769890350',
                          business_email: process.env.NEXT_PUBLIC_BUSINESS_EMAIL || 'eldocitypaintsandhardware@gmail.com',
                          business_website: process.env.NEXT_PUBLIC_BUSINESS_WEBSITE || 'www.eldocity.shop'
                        }}
                      />
                      
                      {sale.customers?.email && (
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEmailReceipt(sale)}
                          disabled={!sale.customers?.email}
                          className="mr-2"
                        >
                          <Mail className="h-4 w-4 mr-1" />
                          Email
                        </Button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Receipt Preview Modal */}
      {showReceiptPreview && selectedSale && businessInfo && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-center mb-6">
                <h2 className="text-2xl font-bold">Receipt Preview</h2>
                <Button
                  variant="outline"
                  onClick={() => setShowReceiptPreview(false)}
                >
                  Close
                </Button>
              </div>
              
              {/* Receipt Preview */}
              <div className="bg-gray-50 p-6 rounded-lg mb-6">
                <PrintableReceipt
                  sale={{
                    id: selectedSale.id,
                    sale_number: selectedSale.sale_number,
                    customer_name: selectedSale.customers?.name || 'Walk-in Customer',
                    customer_phone: selectedSale.customers?.phone || undefined,
                    customer_email: selectedSale.customers?.email || undefined,
                    subtotal: selectedSale.subtotal,
                    tax_amount: selectedSale.tax_amount,
                    discount_amount: selectedSale.discount_amount,
                    total_amount: selectedSale.total_amount,
                    payment_method: selectedSale.payment_method,
                    created_at: selectedSale.created_at,
                    sale_items: selectedSale.sale_items.map(item => ({
                      id: item.id,
                      product_name: item.products?.name || 'Unknown Product',
                      product_sku: item.products?.sku,
                      quantity: item.quantity,
                      unit_price: item.unit_price,
                      line_total: item.line_total
                    }))
                  }}
                  businessInfo={businessInfo}
                />
              </div>

              {/* Action Buttons */}
              <div className="flex justify-center gap-4">
                <PrintReceiptButton
                  sale={{
                    id: selectedSale.id,
                    sale_number: selectedSale.sale_number,
                    customer_name: selectedSale.customers?.name || 'Walk-in Customer',
                    customer_email: selectedSale.customers?.email || undefined,
                    customer_phone: selectedSale.customers?.phone || undefined,
                    subtotal: selectedSale.subtotal,
                    tax_amount: selectedSale.tax_amount,
                    discount_amount: selectedSale.discount_amount,
                    total_amount: selectedSale.total_amount,
                    payment_method: selectedSale.payment_method,
                    created_at: selectedSale.created_at,
                    sale_items: selectedSale.sale_items.map(item => ({
                      id: item.id,
                      product_name: item.products?.name || 'Unknown Product',
                      product_sku: item.products?.sku,
                      quantity: item.quantity,
                      unit_price: item.unit_price,
                      line_total: item.line_total
                    }))
                  }}
                  businessInfo={businessInfo}
                />
                
                {selectedSale.customers?.email && (
                  <Button
                    variant="outline"
                    onClick={() => {
                      handleEmailReceipt(selectedSale)
                      setShowReceiptPreview(false)
                    }}
                  >
                    <Mail className="h-4 w-4 mr-2" />
                    Email Receipt
                  </Button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}