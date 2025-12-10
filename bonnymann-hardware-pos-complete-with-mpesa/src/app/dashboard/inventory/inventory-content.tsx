// FILE: src/app/dashboard/inventory/inventory-content.tsx
// COMPLETE INVENTORY CONTENT - NO SYNTAX ERRORS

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
  description: string | null
  sku: string
  barcode: string | null
  category_id: string | null
  supplier_id: string | null
  cost_price: number
  selling_price: number
  current_stock: number
  minimum_stock: number
  maximum_stock: number | null
  unit: string
  status: string
  image_url: string | null
  is_active: boolean
  created_at: string
  updated_at: string
  category?: {
    id: string
    name: string
  } | null
  supplier?: {
    id: string
    name: string
  } | null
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

export default function InventoryContent() {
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

  const router = useRouter()
  const supabase = createClient()

  useEffect(() => {
    loadData()
    
    // Set up real-time subscription for products
    const subscription = supabase
      .channel('products-changes')
      .on('postgres_changes', 
        { event: '*', schema: 'public', table: 'products' },
        (payload) => {
          console.log('Real-time update received:', payload)
          loadData() // Reload data when changes occur
        }
      )
      .subscribe()

    return () => {
      subscription.unsubscribe()
    }
  }, [])

  useEffect(() => {
    applyFilters()
  }, [products, searchQuery, categoryFilter, supplierFilter, statusFilter])

  const loadData = async () => {
    try {
      console.log('Loading inventory data...')
      
      // Load products with relations - ORDER BY created_at DESC to show newest first
      const { data: productsData, error: productsError } = await supabase
        .from('products')
        .select(`
          *,
          category:categories(id, name),
          supplier:suppliers(id, name)
        `)
        .eq('is_active', true)
        .order('created_at', { ascending: false }) // Newest first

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
      } else {
        console.log('Categories loaded:', categoriesResult.data?.length || 0)
        setCategories(categoriesResult.data || [])
      }

      if (suppliersResult.error) {
        console.error('Suppliers error:', suppliersResult.error)
      } else {
        console.log('Suppliers loaded:', suppliersResult.data?.length || 0)
        setSuppliers(suppliersResult.data || [])
      }

      // Set products data
      const typedProducts: Product[] = (productsData || []).map((product: any) => ({
        ...product,
        description: product.description || null,
        barcode: product.barcode || null,
        category_id: product.category_id || null,
        supplier_id: product.supplier_id || null,
        maximum_stock: product.maximum_stock || null,
        image_url: product.image_url || null,
        category: product.category || null,
        supplier: product.supplier || null,
      }))

      setProducts(typedProducts)
      calculateStats(typedProducts)

      console.log('Inventory data loaded successfully')

    } catch (error) {
      console.error('Error loading inventory data:', error)
      toast.error('Failed to load inventory data')
    } finally {
      setLoading(false)
      setRefreshing(false)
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

  const applyFilters = () => {
    let filtered = [...products]

    // Search filter
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase()
      filtered = filtered.filter(product =>
        product.name.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        (product.barcode && product.barcode.toLowerCase().includes(query)) ||
        (product.description && product.description.toLowerCase().includes(query))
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
      filtered = filtered.filter(product => {
        switch (statusFilter) {
          case 'in_stock':
            return product.current_stock > product.minimum_stock
          case 'low_stock':
            return product.current_stock > 0 && product.current_stock <= product.minimum_stock
          case 'out_of_stock':
            return product.current_stock === 0
          default:
            return true
        }
      })
    }

    setFilteredProducts(filtered)
  }

  const handleRefresh = async () => {
    setRefreshing(true)
    await loadData()
    toast.success(`Refreshed! Loaded ${products.length} products`)
  }

  const handleDeleteProduct = async (productId: string, productName: string) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${productName}"? This action cannot be undone.`
    )

    if (!confirmed) return

    try {
      console.log('Deleting product:', productId)
      
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', productId)

      if (error) {
        console.error('Delete error:', error)
        throw error
      }

      toast.success(`Product "${productName}" deleted successfully`)
      console.log('Product deleted successfully')
      
      // Data will refresh automatically via real-time subscription

    } catch (error) {
      console.error('Error deleting product:', error)
      toast.error('Failed to delete product')
    }
  }

  const getStatusBadge = (product: Product) => {
    if (product.current_stock === 0) {
      return (
        <span className="px-2 py-1 text-xs rounded bg-red-100 text-red-800">
          Out
        </span>
      )
    } else if (product.current_stock <= product.minimum_stock) {
      return (
        <span className="px-2 py-1 text-xs rounded bg-yellow-100 text-yellow-800">
          Low
        </span>
      )
    } else {
      return (
        <span className="px-2 py-1 text-xs rounded bg-green-100 text-green-800">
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
      <div className="min-h-screen bg-gray-50">
        <div className="bg-white border-b px-6 py-4">
          <h1 className="text-2xl font-bold text-gray-900">Inventory Management</h1>
          <p className="text-gray-600">Loading your products...</p>
        </div>
        <div className="flex items-center justify-center h-64">
          <div className="text-center">
            <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4" />
            <p className="text-gray-600">Loading inventory...</p>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-4">
      {/* Header */}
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
          <Button 
            variant="outline" 
            size="sm" 
            onClick={handleRefresh}
            disabled={refreshing}
          >
            <RefreshCw className={`h-4 w-4 mr-1 ${refreshing ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
          <Button
            size="sm"
            onClick={() => router.push('/dashboard/inventory/new')}
            className="bg-blue-600 hover:bg-blue-700"
          >
            <Plus className="h-4 w-4 mr-1" />
            Add
          </Button>
        </div>
      </div>

      {/* Statistics Cards */}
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

      {/* Filters */}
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

      {/* Products Table */}
      <Card>
        <CardHeader className="py-3">
          <CardTitle className="text-lg">Products ({filteredProducts.length})</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          {filteredProducts.length === 0 ? (
            <div className="text-center py-8">
              <Package className="h-10 w-10 mx-auto mb-3 text-gray-400" />
              <h3 className="text-base font-medium text-gray-900 mb-2">
                {products.length === 0 ? 'No products found' : 'No products match your filters'}
              </h3>
              <p className="text-sm text-gray-600 mb-4">
                {products.length === 0 
                  ? 'Get started by adding your first product.' 
                  : 'Try adjusting your search or filter criteria.'
                }
              </p>
              {products.length === 0 && (
                <Button
                  size="sm"
                  onClick={() => router.push('/dashboard/inventory/new')}
                  className="bg-blue-600 hover:bg-blue-700"
                >
                  <Plus className="h-4 w-4 mr-1" />
                  Add Product
                </Button>
              )}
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
                  {filteredProducts.map((product) => (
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