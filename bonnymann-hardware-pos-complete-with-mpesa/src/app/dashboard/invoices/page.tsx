// FILE: src/app/dashboard/invoices/page.tsx
// COMPLETE INVOICES LIST PAGE FOR BONNYMANN

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  FileText, 
  Plus, 
  Search, 
  Filter,
  Eye,
  Send,
  Download,
  MoreVertical,
  Calendar,
  DollarSign,
  Users,
  CheckCircle,
  Clock,
  AlertCircle,
  XCircle,
  Loader2
} from 'lucide-react'
import { formatCurrency, formatDate } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'

interface Invoice {
  id: string
  invoice_number: string
  customer_id: string | null
  customer?: {
    id: string
    name: string
    email: string | null
    phone: string | null
  } | null
  total_amount: number
  status: string
  issue_date: string
  due_date: string | null
  created_at: string
}

interface InvoiceStats {
  total: number
  generated: number
  sent: number
  paid: number
  overdue: number
  totalAmount: number
  paidAmount: number
  pendingAmount: number
}

export default function InvoicesPage() {
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [filteredInvoices, setFilteredInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [stats, setStats] = useState<InvoiceStats>({
    total: 0,
    generated: 0,
    sent: 0,
    paid: 0,
    overdue: 0,
    totalAmount: 0,
    paidAmount: 0,
    pendingAmount: 0
  })

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadInvoices()
  }, [])

  useEffect(() => {
    filterInvoices()
  }, [invoices, searchQuery, statusFilter])

  const loadInvoices = async () => {
    try {
      setLoading(true)
      
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        console.error('Error: Unable to determine tenant')
        toast.error('Unable to determine tenant. Please log in again.')
        setInvoices([])
        return
      }
      
      // Load invoices with customer information - filtered by tenant_id
      const { data, error } = await (supabase as any)
        .from('invoices')
        .select(`
          *,
          customer:customers(id, name, email, phone)
        `)
        .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id for tenant isolation
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error loading invoices:', error)
        throw error
      }

      const invoicesData = (data || []).map((invoice: any) => ({
        ...invoice,
        // Ensure customer is properly structured
        customer: invoice.customer || null
      }))
      
      setInvoices(invoicesData as Invoice[])
      calculateStats(invoicesData as Invoice[])
      
    } catch (error) {
      console.error('Error loading invoices:', error)
      toast.error('Failed to load invoices')
      setInvoices([])
    } finally {
      setLoading(false)
    }
  }

  const calculateStats = (invoicesData: any[]) => {
    const now = new Date()
    
    const stats: InvoiceStats = {
      total: invoicesData.length,
      generated: invoicesData.filter(inv => inv.status === 'generated').length,
      sent: invoicesData.filter(inv => inv.status === 'sent').length,
      paid: invoicesData.filter(inv => inv.status === 'paid').length,
      overdue: invoicesData.filter(inv => {
        return inv.status !== 'paid' && inv.due_date && new Date(inv.due_date) < now
      }).length,
      totalAmount: invoicesData.reduce((sum, inv) => sum + inv.total_amount, 0),
      paidAmount: invoicesData
        .filter(inv => inv.status === 'paid')
        .reduce((sum, inv) => sum + inv.total_amount, 0),
      pendingAmount: invoicesData
        .filter(inv => inv.status !== 'paid')
        .reduce((sum, inv) => sum + inv.total_amount, 0)
    }
    
    setStats(stats)
  }

  const filterInvoices = () => {
    let filtered = invoices

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(invoice =>
        invoice.invoice_number.toLowerCase().includes(searchQuery.toLowerCase()) ||
        invoice.customer?.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        invoice.customer?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        invoice.customer?.phone?.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Status filter
    if (statusFilter) {
      if (statusFilter === 'overdue') {
        const now = new Date()
        filtered = filtered.filter(invoice => 
          invoice.status !== 'paid' && 
          invoice.due_date && 
          new Date(invoice.due_date) < now
        )
      } else {
        filtered = filtered.filter(invoice => invoice.status === statusFilter)
      }
    }

    setFilteredInvoices(filtered)
  }

  const getStatusBadge = (invoice: Invoice) => {
    const now = new Date()
    const isOverdue = invoice.status !== 'paid' && invoice.due_date && new Date(invoice.due_date) < now

    if (isOverdue) {
      return (
        <span className="inline-flex items-center px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">
          <AlertCircle className="h-3 w-3 mr-1" />
          Overdue
        </span>
      )
    }

    const statusConfig = {
      generated: { icon: Clock, color: 'yellow', label: 'Draft' },
      sent: { icon: Send, color: 'blue', label: 'Sent' },
      paid: { icon: CheckCircle, color: 'green', label: 'Paid' },
      cancelled: { icon: XCircle, color: 'gray', label: 'Cancelled' }
    }

    const config = statusConfig[invoice.status as keyof typeof statusConfig] || statusConfig.generated
    const Icon = config.icon

    return (
      <span className={`inline-flex items-center px-2 py-1 bg-${config.color}-100 text-${config.color}-800 text-xs rounded-full`}>
        <Icon className="h-3 w-3 mr-1" />
        {config.label}
      </span>
    )
  }

  const updateInvoiceStatus = async (invoiceId: string, status: string) => {
    try {
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant')
        return
      }
      
      const { error } = await (supabase as any)
        .from('invoices')
        .update({ 
          status,
          paid_date: status === 'paid' ? new Date().toISOString() : null
        })
        .eq('id', invoiceId)
        .eq('tenant_id', tenantId) // CRITICAL: Ensure we only update invoices from this tenant

      if (error) throw error

      toast.success(`Invoice marked as ${status}`)
      loadInvoices()
    } catch (error) {
      console.error('Error updating invoice:', error)
      toast.error('Failed to update invoice')
    }
  }

  const deleteInvoice = async (invoiceId: string, invoiceNumber: string) => {
    if (!confirm(`Are you sure you want to delete invoice ${invoiceNumber}? This action cannot be undone.`)) {
      return
    }

    try {
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant')
        return
      }
      
      const { error } = await supabase
        .from('invoices')
        .delete()
        .eq('id', invoiceId)
        .eq('tenant_id', tenantId) // CRITICAL: Ensure we only delete invoices from this tenant

      if (error) throw error

      toast.success('Invoice deleted successfully')
      loadInvoices()
    } catch (error) {
      console.error('Error deleting invoice:', error)
      toast.error('Failed to delete invoice')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading invoices...</p>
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
            <h1 className="text-2xl font-bold text-gray-900">Invoices</h1>
            <p className="text-gray-600">Manage your invoices and billing</p>
          </div>
          <Button
            onClick={() => router.push('/dashboard/invoices/new')}
            className="bg-green-600 hover:bg-green-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            Create Invoice
          </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Invoices</p>
                  <div className="text-2xl font-bold">{stats.total}</div>
                </div>
                <FileText className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Revenue</p>
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(stats.totalAmount)}
                  </div>
                </div>
                <DollarSign className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Paid Amount</p>
                  <div className="text-2xl font-bold text-blue-600">
                    {formatCurrency(stats.paidAmount)}
                  </div>
                </div>
                <CheckCircle className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Pending Amount</p>
                  <div className="text-2xl font-bold text-orange-600">
                    {formatCurrency(stats.pendingAmount)}
                  </div>
                </div>
                <Clock className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Status Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-lg font-bold text-yellow-600">{stats.generated}</div>
              <p className="text-sm text-gray-600">Draft</p>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-lg font-bold text-blue-600">{stats.sent}</div>
              <p className="text-sm text-gray-600">Sent</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-lg font-bold text-green-600">{stats.paid}</div>
              <p className="text-sm text-gray-600">Paid</p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4 text-center">
              <div className="text-lg font-bold text-red-600">{stats.overdue}</div>
              <p className="text-sm text-gray-600">Overdue</p>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search invoices by number, customer name, or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-green-500"
              >
                <option value="">All Status</option>
                <option value="generated">Draft</option>
                <option value="sent">Sent</option>
                <option value="paid">Paid</option>
                <option value="overdue">Overdue</option>
                <option value="cancelled">Cancelled</option>
              </select>

              {/* Clear Filters */}
              {(searchQuery || statusFilter) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery('')
                    setStatusFilter('')
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Invoices Table */}
        <Card>
          <CardHeader>
            <CardTitle>Invoices ({filteredInvoices.length})</CardTitle>
          </CardHeader>
          <CardContent>
            {filteredInvoices.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {invoices.length === 0 ? 'No invoices yet' : 'No invoices found'}
                </h3>
                <p className="text-gray-500 mb-4">
                  {invoices.length === 0 
                    ? 'Create your first invoice to get started'
                    : 'Try adjusting your search or filter criteria'
                  }
                </p>
                {invoices.length === 0 && (
                  <Button
                    onClick={() => router.push('/dashboard/invoices/new')}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create First Invoice
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Invoice
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Customer
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Amount
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Due Date
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredInvoices.map((invoice) => (
                      <tr key={invoice.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {invoice.invoice_number}
                            </div>
                            <div className="text-sm text-gray-500">
                              {formatDate(invoice.issue_date)}
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {invoice.customer?.name || 'No customer'}
                            </div>
                            {invoice.customer?.email && (
                              <div className="text-sm text-gray-500">
                                {invoice.customer.email}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm font-medium text-gray-900">
                            {formatCurrency(invoice.total_amount)}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(invoice)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {invoice.due_date ? formatDate(invoice.due_date) : 'No due date'}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/dashboard/invoices/${invoice.id}`)}
                              title="View invoice"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            
                            {invoice.status !== 'paid' && (
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => updateInvoiceStatus(invoice.id, 'paid')}
                                className="text-green-600 hover:text-green-800"
                                title="Mark as paid"
                              >
                                <CheckCircle className="h-4 w-4" />
                              </Button>
                            )}
                            
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteInvoice(invoice.id, invoice.invoice_number)}
                              className="text-red-600 hover:text-red-800"
                              title="Delete invoice"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Quick Actions */}
        <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Quick Actions</h3>
                <p className="text-gray-600">
                  Streamline your invoicing workflow
                </p>
              </div>
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => router.push('/dashboard/customers/new')}
                >
                  <Users className="h-4 w-4 mr-2" />
                  Add Customer
                </Button>
                <Button
                  onClick={() => router.push('/dashboard/invoices/new')}
                  className="bg-green-600 hover:bg-green-700"
                >
                  <Plus className="h-4 w-4 mr-2" />
                  New Invoice
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Debug Info (Development Only) */}
        {process.env.NODE_ENV === 'development' && (
          <Card className="bg-gray-100">
            <CardHeader>
              <CardTitle className="text-sm">Debug Info</CardTitle>
            </CardHeader>
            <CardContent className="text-xs">
              <p>Total invoices loaded: {invoices.length}</p>
              <p>Filtered invoices: {filteredInvoices.length}</p>
              <p>Search query: "{searchQuery}"</p>
              <p>Status filter: "{statusFilter}"</p>
              <p>Last updated: {new Date().toLocaleTimeString()}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}