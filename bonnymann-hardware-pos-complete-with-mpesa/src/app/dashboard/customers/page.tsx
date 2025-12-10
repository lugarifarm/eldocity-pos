'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Users, 
  Plus, 
  Search, 
  Filter,
  Phone,
  Mail,
  MapPin,
  CreditCard,
  MoreVertical,
  Edit,
  Trash2,
  MessageSquare,
  Loader2,
  RefreshCw,
  UserPlus
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'

interface Customer {
  id: string
  name: string
  phone: string | null
  email: string | null
  address: string | null
  credit_limit: number
  current_credit: number
  is_active: boolean
  created_at: string
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [filteredCustomers, setFilteredCustomers] = useState<Customer[]>([])
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [isLoading, setIsLoading] = useState(true)
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    vip: 0,
    overdue: 0,
    totalCredit: 0,
    totalSales: 0
  })

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadCustomers()
  }, [])

  useEffect(() => {
    filterCustomers()
  }, [customers, searchQuery, statusFilter])

  const loadCustomers = async () => {
    try {
      setIsLoading(true)
      
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        console.error('Error: Unable to determine tenant')
        toast.error('Unable to determine tenant. Please log in again.')
        setCustomers([])
        return
      }
      
      const { data, error } = await supabase
        .from('customers')
        .select('*')
        .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id for tenant isolation
        .order('name')

      if (error) throw error

      setCustomers(data || [])
      calculateStats(data || [])
    } catch (error) {
      console.error('Error loading customers:', error)
      toast.error('Failed to load customers')
    } finally {
      setIsLoading(false)
    }
  }

  const calculateStats = (customers: Customer[]) => {
    const stats = {
      total: customers.length,
      active: customers.filter(c => c.is_active).length,
      vip: customers.filter(c => c.credit_limit > 10000).length,
      overdue: customers.filter(c => c.current_credit > c.credit_limit).length,
      totalCredit: customers.reduce((sum, c) => sum + c.current_credit, 0),
      totalSales: 0 // This would need to be calculated from sales table
    }
    setStats(stats)
  }

  const filterCustomers = () => {
    let filtered = customers

    // Search filter
    if (searchQuery.trim()) {
      filtered = filtered.filter(customer =>
        customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (customer.phone?.includes(searchQuery)) ||
        (customer.email?.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (customer.address?.toLowerCase().includes(searchQuery.toLowerCase()))
      )
    }

    // Status filter
    if (statusFilter !== 'all') {
      switch (statusFilter) {
        case 'active':
          filtered = filtered.filter(c => c.is_active)
          break
        case 'inactive':
          filtered = filtered.filter(c => !c.is_active)
          break
        case 'vip':
          filtered = filtered.filter(c => c.credit_limit > 10000)
          break
        case 'overdue':
          filtered = filtered.filter(c => c.current_credit > c.credit_limit)
          break
      }
    }

    setFilteredCustomers(filtered)
  }

  const handleDeleteCustomer = async (customerId: string) => {
    if (!confirm('Are you sure you want to delete this customer?')) return

    try {
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant')
        return
      }
      
      const { error } = await supabase
        .from('customers')
        .delete()
        .eq('id', customerId)
        .eq('tenant_id', tenantId) // CRITICAL: Ensure we only delete customers from this tenant

      if (error) throw error

      toast.success('Customer deleted successfully')
      loadCustomers()
    } catch (error) {
      console.error('Error deleting customer:', error)
      toast.error('Failed to delete customer')
    }
  }

  const getStatusBadge = (customer: Customer) => {
    if (!customer.is_active) {
      return <span className="px-2 py-1 bg-gray-100 text-gray-800 text-xs rounded-full">Inactive</span>
    }
    if (customer.current_credit > customer.credit_limit) {
      return <span className="px-2 py-1 bg-red-100 text-red-800 text-xs rounded-full">Overdue</span>
    }
    if (customer.credit_limit > 10000) {
      return <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">VIP</span>
    }
    return <span className="px-2 py-1 bg-green-100 text-green-800 text-xs rounded-full">Active</span>
  }

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Loading customers...</p>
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
            <h1 className="text-2xl font-bold text-gray-900">Customer Management</h1>
            <p className="text-gray-600">Manage your customer database</p>
          </div>
          <div className="flex space-x-3">
            <Button variant="outline" onClick={loadCustomers}>
              <RefreshCw className="h-4 w-4 mr-2" />
              Refresh
            </Button>
            <Button onClick={() => router.push('/dashboard/customers/new')}>
              <Plus className="h-4 w-4 mr-2" />
              Add Customer
            </Button>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Statistics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-4">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Customers</CardTitle>
              <Users className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{stats.total}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Active</CardTitle>
              <Users className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">{stats.active}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">VIP</CardTitle>
              <Users className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-purple-600">{stats.vip}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Overdue</CardTitle>
              <Users className="h-4 w-4 text-red-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">{stats.overdue}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Credit</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.totalCredit)}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Sales</CardTitle>
              <CreditCard className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{formatCurrency(stats.totalSales)}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters and Search */}
        <Card>
          <CardHeader>
            <CardTitle>Customer Database</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="flex flex-col md:flex-row gap-4 mb-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search customers by name, phone, email, or address..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="all">All Customers</option>
                <option value="active">Active</option>
                <option value="inactive">Inactive</option>
                <option value="vip">VIP</option>
                <option value="overdue">Overdue</option>
              </select>
            </div>

            {/* Customers Table */}
            {filteredCustomers.length === 0 ? (
              <div className="text-center py-12">
                <UserPlus className="h-16 w-16 mx-auto text-gray-300 mb-4" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {searchQuery || statusFilter !== 'all' ? 'No customers found' : 'No customers yet'}
                </h3>
                <p className="text-gray-500 mb-4">
                  {searchQuery || statusFilter !== 'all' 
                    ? 'Try adjusting your search or filters'
                    : 'Add your first customer to start building your database'
                  }
                </p>
                {!searchQuery && statusFilter === 'all' && (
                  <Button onClick={() => router.push('/dashboard/customers/new')}>
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Customer
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-4 font-medium">Customer</th>
                      <th className="text-left p-4 font-medium">Contact</th>
                      <th className="text-left p-4 font-medium">Address</th>
                      <th className="text-left p-4 font-medium">Credit</th>
                      <th className="text-left p-4 font-medium">Status</th>
                      <th className="text-left p-4 font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredCustomers.map((customer) => (
                      <tr key={customer.id} className="border-b hover:bg-gray-50">
                        <td className="p-4">
                          <div className="font-medium">{customer.name}</div>
                          <div className="text-sm text-gray-500">
                            Customer since {new Date(customer.created_at).toLocaleDateString()}
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="space-y-1">
                            {customer.phone && (
                              <div className="flex items-center text-sm">
                                <Phone className="h-3 w-3 mr-1" />
                                {customer.phone}
                              </div>
                            )}
                            {customer.email && (
                              <div className="flex items-center text-sm">
                                <Mail className="h-3 w-3 mr-1" />
                                {customer.email}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          {customer.address ? (
                            <div className="flex items-center text-sm">
                              <MapPin className="h-3 w-3 mr-1" />
                              {customer.address}
                            </div>
                          ) : (
                            <span className="text-gray-500">No address</span>
                          )}
                        </td>
                        <td className="p-4">
                          <div className="text-sm">
                            <div>Used: {formatCurrency(customer.current_credit)}</div>
                            <div className="text-gray-500">
                              Limit: {formatCurrency(customer.credit_limit)}
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          {getStatusBadge(customer)}
                        </td>
                        <td className="p-4">
                          <div className="flex space-x-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/dashboard/customers/${customer.id}/edit`)}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => router.push(`/dashboard/sms/new?customer=${customer.id}`)}
                            >
                              <MessageSquare className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleDeleteCustomer(customer.id)}
                              className="text-red-600 hover:text-red-700"
                            >
                              <Trash2 className="h-3 w-3" />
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
      </div>
    </div>
  )
}