// FILE: src/app/dashboard/inventory/page.tsx
// OPTIMIZED INVENTORY PAGE - COMPACT UI/UX DESIGN - FIXED TYPESCRIPT

'use client'

import { useState, useEffect, useMemo } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { Product, Category, Supplier } from '@/types'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import {
  Search,
  Plus,
  Package,
  TrendingUp,
  AlertTriangle,
  DollarSign,
  BarChart3,
  Download,
  RefreshCw,
  Filter,
  Eye,
  Edit,
  Trash2,
  Loader2,
  MoreHorizontal
} from 'lucide-react'
import { formatCurrency, debounce } from '@/lib/utils'

interface InventoryStats {
  totalProducts: number
  inStock: number
  lowStock: number
  outOfStock: number
  totalValue: number
  costValue: number
  potentialProfit: number
}

export default function InventoryPage() {
  const [products, setProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<InventoryStats>({
    totalProducts: 0,
    inStock: 0,
    lowStock: 0,
    outOfStock: 0,
    totalValue: 0,
    costValue: 0,
    potentialProfit: 0
  })

  // Filters
  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('')
  const [supplierFilter, setSupplierFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [sortBy, setSortBy] = useState('name')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('asc')

  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  useEffect(() => {
    loadData()
  }, [])

  // Filter and sort products based on current filter states
  const filteredProducts = useMemo(() => {
    let filtered = [...products]

    // Search filter (name, SKU, description)
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim()
      filtered = filtered.filter(product => 
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        (product.description && product.description.toLowerCase().includes(query)) ||
        (product.barcode && product.barcode.toLowerCase().includes(query))
      )
    }

    // Category filter
    if (categoryFilter) {
      filtered = filtered.filter(product => product.category_id === categoryFilter)
    }

    // Supplier filter
    if (supplierFilter) {
      filtered = filtered.filter(product => product.supplier_id === supplierFilter)
    }

    // Status filter
    if (statusFilter) {
      if (statusFilter === 'in_stock') {
        filtered = filtered.filter(product => 
          product.current_stock > 0 && product.current_stock > product.minimum_stock
        )
      } else if (statusFilter === 'low_stock') {
        filtered = filtered.filter(product => 
          product.current_stock > 0 && product.current_stock <= product.minimum_stock
        )
      } else if (statusFilter === 'out_of_stock') {
        filtered = filtered.filter(product => product.current_stock === 0)
      }
    }

    // Sort
    filtered.sort((a, b) => {
      let aValue: any
      let bValue: any

      switch (sortBy) {
        case 'name':
          aValue = a.name.toLowerCase()
          bValue = b.name.toLowerCase()
          break
        case 'sku':
          aValue = a.sku.toLowerCase()
          bValue = b.sku.toLowerCase()
          break
        case 'price':
          aValue = a.selling_price
          bValue = b.selling_price
          break
        case 'stock':
          aValue = a.current_stock
          bValue = b.current_stock
          break
        default:
          aValue = a.name.toLowerCase()
          bValue = b.name.toLowerCase()
      }

      if (aValue < bValue) return sortOrder === 'asc' ? -1 : 1
      if (aValue > bValue) return sortOrder === 'asc' ? 1 : -1
      return 0
    })

    return filtered
  }, [products, searchQuery, categoryFilter, supplierFilter, statusFilter, sortBy, sortOrder])

  // Calculate stats based on filtered products
  useEffect(() => {
    calculateStats(filteredProducts)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filteredProducts])

  const loadData = async () => {
    try {
      setLoading(true)

      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        console.error('Error: Unable to determine tenant')
        toast.error('Unable to determine tenant. Please log in again.')
        setProducts([])
        return
      }

      // Load products with relations - filtered by tenant_id
      const { data: productsData, error: productsError } = await (supabase as any)
        .from('products')
        .select(`
          *,
          category:categories(name),
          supplier:suppliers(name)
        `)
        .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id for tenant isolation
        .eq('is_active', true)
        .order('name')

      if (productsError) throw productsError

      // Load categories and suppliers for filters - filtered by tenant_id
      const [categoriesResult, suppliersResult] = await Promise.all([
        (supabase as any)
          .from('categories')
          .select('*')
          .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
          .eq('is_active', true)
          .order('name'),
        (supabase as any)
          .from('suppliers')
          .select('*')
          .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
          .eq('is_active', true)
          .order('name')
      ])

      if (categoriesResult.error) throw categoriesResult.error
      if (suppliersResult.error) throw suppliersResult.error

      // Convert null to undefined for proper typing
      const typedProducts: Product[] = (productsData || []).map((product: any) => ({
        ...product,
        description: product.description || undefined,
        barcode: product.barcode || undefined,
        category_id: product.category_id || undefined,
        supplier_id: product.supplier_id || undefined,
        maximum_stock: product.maximum_stock || undefined,
        image_url: product.image_url || undefined,
        category: product.category || undefined,
        supplier: product.supplier || undefined,
      }))

      setProducts(typedProducts)
      setCategories(categoriesResult.data || [])
      setSuppliers(suppliersResult.data || [])
      
      // Stats will be calculated automatically by useEffect when filteredProducts updates

    } catch (error) {
      console.error('Error loading inventory data:', error)
      toast.error('Failed to load inventory data')
    } finally {
      setLoading(false)
    }
  }

  const calculateStats = (productList: Product[]) => {
    const stats: InventoryStats = {
      totalProducts: productList.length,
      inStock: 0,
      lowStock: 0,
      outOfStock: 0,
      totalValue: 0,
      costValue: 0,
      potentialProfit: 0
    }

    productList.forEach(product => {
      // Stock status counts
      if (product.current_stock === 0) {
        stats.outOfStock++
      } else if (product.current_stock <= product.minimum_stock) {
        stats.lowStock++
      } else {
        stats.inStock++
      }

      // Value calculations
      const productValue = product.current_stock * product.selling_price
      const productCost = product.current_stock * product.cost_price
      
      stats.totalValue += productValue
      stats.costValue += productCost
      stats.potentialProfit += (productValue - productCost)
    })

    setStats(stats)
  }


  const handleDeleteProduct = async (productId: string, productName: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${productName}"? This action cannot be undone.`
    )

    if (!confirmed) return

    try {
      const { error } = await (supabase as any)
        .from('products')
        .delete()
        .eq('id', productId)

      if (error) throw error

      toast.success('Product deleted successfully')
      
      // Refresh the products list
      loadData()
    } catch (error) {
      console.error('Error deleting product:', error)
      toast.error('Failed to delete product')
    }
  }

  const getStatusBadge = (product: Product) => {
    if (product.current_stock === 0) {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-red-100 text-red-700">
          Out
        </span>
      )
    } else if (product.current_stock <= product.minimum_stock) {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-yellow-100 text-yellow-700">
          Low
        </span>
      )
    } else {
      return (
        <span className="inline-flex items-center px-1.5 py-0.5 rounded text-xs font-medium bg-green-100 text-green-700">
          OK
        </span>
      )
    }
  }

  const exportData = async () => {
    try {
      const csvData = products.map((product: any) => ({
        Name: product.name,
        SKU: product.sku,
        Barcode: product.barcode || '',
        Category: product.category?.name || '',
        Supplier: product.supplier?.name || '',
        'Cost Price': product.cost_price,
        'Selling Price': product.selling_price,
        'Current Stock': product.current_stock,
        'Minimum Stock': product.minimum_stock,
        'Maximum Stock': product.maximum_stock || '',
        Unit: product.unit,
        Status: product.status
      }))

      // Convert to CSV
      const headers = Object.keys(csvData[0] || {})
      const csvContent = [
        headers.join(','),
        ...csvData.map(row => headers.map(header => `"${row[header as keyof typeof row]}"`).join(','))
      ].join('\n')

      // Download file
      const blob = new Blob([csvContent], { type: 'text/csv' })
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `inventory-${new Date().toISOString().split('T')[0]}.csv`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      toast.success('Inventory exported successfully!')
    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export inventory')
    }
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading inventory...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Compact Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold text-gray-900">Inventory</h1>
          <p className="text-sm text-gray-600">Manage products and stock</p>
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
          <Button
            variant="outline"
            size="sm"
            onClick={() => router.push('/dashboard/inventory/add-stock')}
          >
            <Package className="h-4 w-4 mr-1" />
            Add Stock
          </Button>
          <Button
            size="sm"
            onClick={() => router.push('/dashboard/inventory/new')}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add Product
          </Button>
        </div>
      </div>

      {/* Compact Statistics - 2 rows on mobile, 1 row on desktop */}
      <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-3">
        <Card className="p-3">
          <div className="flex items-center">
            <Package className="h-6 w-6 text-blue-600" />
            <div className="ml-2">
              <p className="text-xs text-gray-600">Total</p>
              <p className="text-lg font-bold">{stats.totalProducts}</p>
            </div>
          </div>
        </Card>

        <Card className="p-3">
          <div className="flex items-center">
            <TrendingUp className="h-6 w-6 text-green-600" />
            <div className="ml-2">
              <p className="text-xs text-gray-600">In Stock</p>
              <p className="text-lg font-bold text-green-600">{stats.inStock}</p>
            </div>
          </div>
        </Card>

        <Card className="p-3">
          <div className="flex items-center">
            <AlertTriangle className="h-6 w-6 text-yellow-600" />
            <div className="ml-2">
              <p className="text-xs text-gray-600">Low</p>
              <p className="text-lg font-bold text-yellow-600">{stats.lowStock}</p>
            </div>
          </div>
        </Card>

        <Card className="p-3">
          <div className="flex items-center">
            <Package className="h-6 w-6 text-red-600" />
            <div className="ml-2">
              <p className="text-xs text-gray-600">Out</p>
              <p className="text-lg font-bold text-red-600">{stats.outOfStock}</p>
            </div>
          </div>
        </Card>

        <Card className="p-3">
          <div className="flex items-center">
            <DollarSign className="h-6 w-6 text-purple-600" />
            <div className="ml-2">
              <p className="text-xs text-gray-600">Value</p>
              <p className="text-sm font-bold text-purple-600">{formatCurrency(stats.totalValue)}</p>
            </div>
          </div>
        </Card>

        <Card className="p-3">
          <div className="flex items-center">
            <BarChart3 className="h-6 w-6 text-orange-600" />
            <div className="ml-2">
              <p className="text-xs text-gray-600">Cost</p>
              <p className="text-sm font-bold text-orange-600">{formatCurrency(stats.costValue)}</p>
            </div>
          </div>
        </Card>

        <Card className="p-3">
          <div className="flex items-center">
            <TrendingUp className="h-6 w-6 text-green-600" />
            <div className="ml-2">
              <p className="text-xs text-gray-600">Profit</p>
              <p className="text-sm font-bold text-green-600">{formatCurrency(stats.potentialProfit)}</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Compact Filters */}
      <Card>
        <CardContent className="p-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Search products..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 h-9"
              />
            </div>
            
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 h-9"
            >
              <option value="">All Categories</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>

            <select
              value={supplierFilter}
              onChange={(e) => setSupplierFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 h-9"
            >
              <option value="">All Suppliers</option>
              {suppliers.map((supplier) => (
                <option key={supplier.id} value={supplier.id}>
                  {supplier.name}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 h-9"
            >
              <option value="">All Status</option>
              <option value="in_stock">In Stock</option>
              <option value="low_stock">Low Stock</option>
              <option value="out_of_stock">Out of Stock</option>
            </select>
          </div>
        </CardContent>
      </Card>

      {/* Optimized Products Table */}
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-lg">Products ({filteredProducts.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-8">
              <Package className="h-10 w-10 mx-auto mb-3 text-gray-400" />
              <h3 className="text-base font-medium text-gray-900 mb-2">No products found</h3>
              <p className="text-sm text-gray-600 mb-4">Get started by adding your first product.</p>
              <Button
                size="sm"
                onClick={() => router.push('/dashboard/inventory/new')}
                className="bg-blue-600 hover:bg-blue-700"
              >
                <Plus className="h-4 w-4 mr-1" />
                Add Product
              </Button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-1/4">
                      Product
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-20">
                      SKU
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                      Category
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-24">
                      Price
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-20">
                      Stock
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-16">
                      Status
                    </th>
                    <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase tracking-wider w-32">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {filteredProducts.map((product: any) => (
                    <tr key={product.id} className="hover:bg-gray-50">
                      <td className="px-3 py-2">
                        <div className="max-w-xs">
                          <div className="text-sm font-medium text-gray-900 break-words">
                            {product.name}
                          </div>
                          {product.description && (
                            <div className="text-xs text-gray-500 break-words">
                              {product.description.substring(0, 40)}
                              {product.description.length > 40 ? '...' : ''}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-900 font-mono">
                        {product.sku}
                      </td>
                      <td className="px-3 py-2 text-xs text-gray-900">
                        <div className="truncate max-w-24" title={product.category?.name || 'No category'}>
                          {product.category?.name || 'None'}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="text-sm font-medium text-gray-900">
                          {formatCurrency(product.selling_price)}
                        </div>
                        <div className="text-xs text-gray-500">
                          C: {formatCurrency(product.cost_price)}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        <div className="text-sm font-medium text-gray-900">
                          {product.current_stock}
                        </div>
                        <div className="text-xs text-gray-500">
                          Min: {product.minimum_stock}
                        </div>
                      </td>
                      <td className="px-3 py-2">
                        {getStatusBadge(product)}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center space-x-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/dashboard/inventory/${product.id}`)}
                            className="text-blue-600 hover:text-blue-800 h-7 w-7 p-0"
                            title="View Product"
                          >
                            <Eye className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => router.push(`/dashboard/inventory/${product.id}/edit`)}
                            className="text-green-600 hover:text-green-800 h-7 w-7 p-0"
                            title="Edit Product"
                          >
                            <Edit className="h-3 w-3" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDeleteProduct(product.id, product.name)}
                            className="text-red-600 hover:text-red-800 h-7 w-7 p-0"
                            title="Delete Product"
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
  )
}