// FILE: src/components/inventory/inventory-client.tsx
// PURE CLIENT COMPONENT FOR INVENTORY - NO HYDRATION ISSUES

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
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
  Eye,
  Edit,
  Trash2,
  Loader2,
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'

interface Product {
  id: string
  name: string
  description?: string
  sku: string
  barcode?: string
  category_id?: string
  supplier_id?: string
  cost_price: number
  selling_price: number
  current_stock: number
  minimum_stock: number
  maximum_stock?: number
  unit: string
  status: string
  image_url?: string
  is_active: boolean
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
  }
  supplier?: {
    id: string
    name: string
  }
}

interface Category {
  id: string
  name: string
}

interface Supplier {
  id: string
  name: string
}

interface InventoryStats {
  totalProducts: number
  inStock: number
  lowStock: number
  outOfStock: number
  totalValue: number
  costValue: number
  potentialProfit: number
}

export default function InventoryClient() {
  const [products, setProducts] = useState<Product[]>([])
  const [filteredProducts, setFilteredProducts] = useState<Product[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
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
  const [sortBy, setSortBy] = useState('created_at')
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc')

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadData()
    
    // Set up real-time subscription for products
    const channel = supabase
      .channel('products_changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'products' },
        (payload) => {
          console.log('Product change detected:', payload)
          loadData()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [])

  useEffect(() => {
    applyFilters()
  }, [products, searchQuery, categoryFilter, supplierFilter, statusFilter, sortBy, sortOrder])

  const loadData = async (showRefreshingLoader = false) => {
    try {
      if (showRefreshingLoader) {
        setRefreshing(true)
      } else {
        setLoading(true)
      }

      console.log('Loading inventory data...')

      // Load products with relations
      const { data: productsData, error: productsError } = await supabase
        .from('products')
        .select(`
          *,
          category:categories(id, name),
          supplier:suppliers(id, name)
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false })

      if (productsError) {
        console.error('Products error:', productsError)
        throw productsError
      }

      console.log('Products loaded:', productsData?.length || 0)

      // Load categories and suppliers for filters
      const [categoriesResult, suppliersResult] = await Promise.all([
        supabase
          .from('categories')
          .select('id, name')
          .eq('is_active', true)
          .order('name'),
        supabase
          .from('suppliers')
          .select('id, name')
          .eq('is_active', true)
          .order('name')
      ])

      if (categoriesResult.error) {
        console.error('Categories error:', categoriesResult.error)
      }
      if (suppliersResult.error) {
        console.error('Suppliers error:', suppliersResult.error)
      }

      // Convert and set data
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
      
      // Calculate stats
      calculateStats(typedProducts)

      if (showRefreshingLoader && productsData) {
        toast.success(`Loaded ${productsData.length} products`)
      }

    } catch (error) {
      console.error('Error loading inventory data:', error)
      toast.error('Failed to load inventory data')
    } finally {
      setLoading(false)
      setRefreshing(false)
    }
  }

  const calculateStats = (productList: Product[]) => {
    const newStats: InventoryStats = {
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
        newStats.outOfStock++
      } else if (product.current_stock <= product.minimum_stock) {
        newStats.lowStock++
      } else {
        newStats.inStock++
      }

      // Value calculations
      const productValue = product.current_stock * product.selling_price
      const productCost = product.current_stock * product.cost_price
      
      newStats.totalValue += productValue
      newStats.costValue += productCost
      newStats.potentialProfit += (productValue - productCost)
    })

    setStats(newStats)
  }

  const applyFilters = () => {
    let filtered = [...products]

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase().trim()
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        (product.description && product.description.toLowerCase().includes(query)) ||
        (product.barcode && product.barcode.includes(query))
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
      switch (statusFilter) {
        case 'in_stock':
          filtered = filtered.filter(product => product.current_stock > product.minimum_stock)
          break
        case 'low_stock':
          filtered = filtered.filter(product => product.current_stock > 0 && product.current_stock <= product.minimum_stock)
          break
        case 'out_of_stock':
          filtered = filtered.filter(product => product.current_stock === 0)
          break
      }
    }

    // Client-side sorting
    filtered.sort((a, b) => {
      let aValue: any
      let bValue: any

      // Get sort values
      switch (sortBy) {
        case 'category':
          aValue = a.category?.name || ''
          bValue = b.category?.name || ''
          break
        case 'supplier':
          aValue = a.supplier?.name || ''
          bValue = b.supplier?.name || ''
          break
        default:
          aValue = a[sortBy as keyof Product] || ''
          bValue = b[sortBy as keyof Product] || ''
      }

      // Convert to strings for comparison
      const aStr = String(aValue).toLowerCase()
      const bStr = String(bValue).toLowerCase()

      // Sort
      if (sortOrder === 'asc') {
        return aStr.localeCompare(bStr)
      } else {
        return bStr.localeCompare(aStr)
      }
    })

    setFilteredProducts(filtered)
  }

  const handleDeleteProduct = async (productId: string, productName: string) => {
    if (!confirm(`Are you sure you want to delete "${productName}"? This action cannot be undone.`)) {
      return
    }

    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId)

      if (error) throw error

      toast.success('Product deleted successfully')
      loadData()
    } catch (error) {
      console.error('Error deleting product:', error)
      toast.error('Failed to delete product')
    }
  }

  const handleRefresh = () => {
    loadData(true)
  }

  const getStatusBadge = (product: Product) => {
    if (product.current_stock === 0) {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800">
          Out of Stock
        </span>
      )
    } else if (product.current_stock <= product.minimum_stock) {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-yellow-100 text-yellow-800">
          Low Stock
        </span>
      )
    } else {
      return (
        <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800">
          In Stock
        </span>
      )
    }
  }

  const exportData = async () => {
    try {
      const csvData = products.map(product => ({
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

      const headers = Object.keys(csvData[0] || {})
      const csvContent = [
        headers.join(','),
        ...csvData.map(row => 
          headers.map(header => `"${row[header as keyof typeof row]}"`).join(',')
        )
      ].join('\n')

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
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Loading inventory...</p>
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
            <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
            <p className="text-gray-600">Manage your products and stock levels</p>
          </div>
          <div className="flex items-center space-x-3">
            <Button 
              variant="outline" 
              size="sm" 
              onClick={exportData}
              disabled={refreshing}
            >
              <Download className="h-4 w-4 mr-2" />
              Export
            </Button>
            <Button 
              variant="outline" 
              size="sm" 
              onClick={handleRefresh}
              disabled={refreshing}
            >
              {refreshing ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <RefreshCw className="h-4 w-4 mr-2" />
              )}
              Refresh
            </Button>
            <Button
              size="sm"
              onClick={() => router.push('/dashboard/inventory/new')}
              className="bg-blue-600 hover:bg-blue-700"
            >
              <Plus className="h-4 w-4 mr-2" />
              Add Product
            </Button>
          </div>
        </div>
      </div>

      <div className="p-6 space-y-6">
        {/* Statistics Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-7 gap-4">
          <Card className="p-4">
            <div className="flex items-center">
              <Package className="h-6 w-6 text-blue-600" />
              <div className="ml-3">
                <p className="text-sm text-gray-600">Total Products</p>
                <p className="text-xl font-bold">{stats.totalProducts}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center">
              <TrendingUp className="h-6 w-6 text-green-600" />
              <div className="ml-3">
                <p className="text-sm text-gray-600">In Stock</p>
                <p className="text-xl font-bold text-green-600">{stats.inStock}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center">
              <AlertTriangle className="h-6 w-6 text-yellow-600" />
              <div className="ml-3">
                <p className="text-sm text-gray-600">Low Stock</p>
                <p className="text-xl font-bold text-yellow-600">{stats.lowStock}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center">
              <Package className="h-6 w-6 text-red-600" />
              <div className="ml-3">
                <p className="text-sm text-gray-600">Out of Stock</p>
                <p className="text-xl font-bold text-red-600">{stats.outOfStock}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center">
              <DollarSign className="h-6 w-6 text-purple-600" />
              <div className="ml-3">
                <p className="text-sm text-gray-600">Total Value</p>
                <p className="text-lg font-bold text-purple-600">{formatCurrency(stats.totalValue)}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center">
              <BarChart3 className="h-6 w-6 text-orange-600" />
              <div className="ml-3">
                <p className="text-sm text-gray-600">Cost Value</p>
                <p className="text-lg font-bold text-orange-600">{formatCurrency(stats.costValue)}</p>
              </div>
            </div>
          </Card>

          <Card className="p-4">
            <div className="flex items-center">
              <TrendingUp className="h-6 w-6 text-green-600" />
              <div className="ml-3">
                <p className="text-sm text-gray-600">Potential Profit</p>
                <p className="text-lg font-bold text-green-600">{formatCurrency(stats.potentialProfit)}</p>
              </div>
            </div>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-4">
            <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search products..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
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
                className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="">All Status</option>
                <option value="in_stock">In Stock</option>
                <option value="low_stock">Low Stock</option>
                <option value="out_of_stock">Out of Stock</option>
              </select>

              <select
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [newSortBy, newSortOrder] = e.target.value.split('-')
                  setSortBy(newSortBy)
                  setSortOrder(newSortOrder as 'asc' | 'desc')
                }}
                className="px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
              >
                <option value="created_at-desc">Newest First</option>
                <option value="created_at-asc">Oldest First</option>
                <option value="name-asc">Name A-Z</option>
                <option value="name-desc">Name Z-A</option>
                <option value="selling_price-desc">Price High-Low</option>
                <option value="selling_price-asc">Price Low-High</option>
                <option value="current_stock-desc">Stock High-Low</option>
                <option value="current_stock-asc">Stock Low-High</option>
              </select>
            </div>
          </CardContent>
        </Card>

        {/* Products Table */}
        <Card>
          <CardHeader className="py-4">
            <CardTitle className="text-lg flex items-center justify-between">
              <span>Products ({filteredProducts.length})</span>
              {refreshing && (
                <span className="text-sm text-gray-500 flex items-center">
                  <Loader2 className="h-4 w-4 animate-spin mr-2" />
                  Refreshing...
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            {filteredProducts.length === 0 ? (
              <div className="text-center py-12">
                <Package className="h-16 w-16 mx-auto mb-4 text-gray-300" />
                <h3 className="text-lg font-medium text-gray-900 mb-2">
                  {products.length === 0 ? 'No products found' : 'No products match your filters'}
                </h3>
                <p className="text-gray-500 mb-6">
                  {products.length === 0 
                    ? 'Get started by adding your first product to inventory.'
                    : 'Try adjusting your search or filter criteria.'
                  }
                </p>
                {products.length === 0 && (
                  <Button
                    onClick={() => router.push('/dashboard/inventory/new')}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add First Product
                  </Button>
                )}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Product
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        SKU
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Category
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Price
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Stock
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-4 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredProducts.map((product) => (
                      <tr key={product.id} className="hover:bg-gray-50">
                        <td className="px-4 py-4">
                          <div className="max-w-xs">
                            <div className="text-sm font-medium text-gray-900 break-words">
                              {product.name}
                            </div>
                            {product.description && (
                              <div className="text-xs text-gray-500 break-words">
                                {product.description.substring(0, 50)}
                                {product.description.length > 50 ? '...' : ''}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-900 font-mono">
                          {product.sku}
                        </td>
                        <td className="px-4 py-4 text-sm text-gray-900">
                          <div className="truncate max-w-32" title={product.category?.name || 'No category'}>
                            {product.category?.name || 'None'}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {formatCurrency(product.selling_price)}
                          </div>
                          <div className="text-xs text-gray-500">
                            Cost: {formatCurrency(product.cost_price)}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          <div className="text-sm font-medium text-gray-900">
                            {product.current_stock} {product.unit}
                          </div>
                          <div className="text-xs text-gray-500">
                            Min: {product.minimum_stock}
                          </div>
                        </td>
                        <td className="px-4 py-4">
                          {getStatusBadge(product)}
                        </td>
                        <td className="px-4 py-4">
                          <div className="flex items-center space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/dashboard/inventory/${product.id}`)}
                              className="text-blue-600 hover:text-blue-800 h-8 w-8 p-0"
                              title="View Product"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/dashboard/inventory/${product.id}/edit`)}
                              className="text-green-600 hover:text-green-800 h-8 w-8 p-0"
                              title="Edit Product"
                            >
                              <Edit className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleDeleteProduct(product.id, product.name)}
                              className="text-red-600 hover:text-red-800 h-8 w-8 p-0"
                              title="Delete Product"
                            >
                              <Trash2 className="h-4 w-4" />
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

        {/* Help Section for New Users */}
        {products.length === 0 && (
          <Card className="bg-blue-50 border-blue-200">
            <CardContent className="p-6">
              <div className="flex items-start space-x-4">
                <div className="bg-blue-100 p-3 rounded-full">
                  <Package className="h-6 w-6 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-blue-900 mb-2">
                    Welcome to Inventory Management
                  </h3>
                  <p className="text-blue-700 mb-4">
                    Your inventory is empty. Get started by adding your first product!
                  </p>
                  <div className="space-y-2 text-sm text-blue-700">
                    <p>✅ Click "Add Product" to create your first inventory item</p>
                    <p>✅ Fill in product details like name, SKU, pricing, and stock levels</p>
                    <p>✅ Set up categories and suppliers for better organization</p>
                    <p>✅ Monitor stock levels and get low stock alerts</p>
                  </div>
                  <Button
                    onClick={() => router.push('/dashboard/inventory/new')}
                    className="mt-4 bg-blue-600 hover:bg-blue-700"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Add Your First Product
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}