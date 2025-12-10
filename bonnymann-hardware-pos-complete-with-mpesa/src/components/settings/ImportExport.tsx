// FILE: src/components/settings/ImportExport.tsx
// COMPLETE IMPORT/EXPORT COMPONENT - FIXED TYPE ERRORS

'use client'

import { useState } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import {
  Upload,
  Download,
  FileText,
  Database,
  CheckCircle,
  AlertTriangle,
  Loader2,
  Package,
  Users,
  ShoppingCart,
  FileSpreadsheet
} from 'lucide-react'

interface ImportExportProps {
  onImportComplete: (message: string) => void
  onExportComplete: (message: string) => void
}

interface ImportResult {
  success: boolean
  message: string
  imported: {
    products: number
    customers: number
    sales: number
    categories: number
  }
  errors?: string[]
}

interface ExportData {
  products: any[]
  customers: any[]
  sales: any[]
  categories: any[]
  export_info: {
    timestamp: string
    version: string
    total_records: number
  }
}

export function ImportExport({ onImportComplete, onExportComplete }: ImportExportProps) {
  const [importing, setImporting] = useState(false)
  const [exporting, setExporting] = useState(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [selectedExportTables, setSelectedExportTables] = useState({
    products: true,
    customers: true,
    sales: false,
    categories: true
  })

  const supabase = createClient()

  const exportData = async () => {
    try {
      setExporting(true)
      setImportResult(null)

      const exportData: ExportData = {
        products: [],
        customers: [],
        sales: [],
        categories: [],
        export_info: {
          timestamp: new Date().toISOString(),
          version: '1.0',
          total_records: 0
        }
      }

      let totalRecords = 0

      // Export Products
      if (selectedExportTables.products) {
        const { data: products, error: productsError } = await (supabase as any)
          .from('products')
          .select(`
            *,
            category:categories(name),
            supplier:suppliers(name)
          `)

        if (productsError) throw productsError
        exportData.products = products || []
        totalRecords += exportData.products.length
      }

      // Export Customers
      if (selectedExportTables.customers) {
        const { data: customers, error: customersError } = await (supabase as any)
          .from('customers')
          .select('*')

        if (customersError) throw customersError
        exportData.customers = customers || []
        totalRecords += exportData.customers.length
      }

      // Export Sales (last 30 days only to keep file size manageable)
      if (selectedExportTables.sales) {
        const thirtyDaysAgo = new Date()
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30)

        const { data: sales, error: salesError } = await (supabase as any)
          .from('sales')
          .select(`
            *,
            customer:customers(name),
            sale_items(*, product:products(name, sku))
          `)
          .gte('created_at', thirtyDaysAgo.toISOString())

        if (salesError) throw salesError
        exportData.sales = sales || []
        totalRecords += exportData.sales.length
      }

      // Export Categories
      if (selectedExportTables.categories) {
        const { data: categories, error: categoriesError } = await (supabase as any)
          .from('categories')
          .select('*')

        if (categoriesError) throw categoriesError
        exportData.categories = categories || []
        totalRecords += exportData.categories.length
      }

      exportData.export_info.total_records = totalRecords

      // Create and download file
      const blob = new Blob([JSON.stringify(exportData, null, 2)], {
        type: 'application/json'
      })

      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `eldocity-export-${new Date().toISOString().split('T')[0]}.json`
      document.body.appendChild(a)
      a.click()
      document.body.removeChild(a)
      URL.revokeObjectURL(url)

      const message = `Data exported successfully! ${totalRecords} records exported.`
      toast.success(message)
      onExportComplete(message)

    } catch (error) {
      console.error('Export error:', error)
      toast.error('Failed to export data')
    } finally {
      setExporting(false)
    }
  }

  const importData = async (file: File) => {
    try {
      setImporting(true)
      setImportResult(null)

      const text = await file.text()
      const data = JSON.parse(text)

      const result: ImportResult = {
        success: false,
        message: '',
        imported: {
          products: 0,
          customers: 0,
          sales: 0,
          categories: 0
        },
        errors: []
      }

      // Ensure imported object is always defined (now guaranteed by interface)
      let totalImported = 0

      // Import Categories first (referenced by products)
      if (data.categories && Array.isArray(data.categories)) {
        try {
          const { data: insertedCategories, error: categoriesError } = await (supabase as any)
            .from('categories')
            .upsert(data.categories, { onConflict: 'name' })
            .select()

          if (categoriesError) {
            result.errors?.push(`Categories: ${categoriesError.message}`)
          } else {
            result.imported.categories = insertedCategories?.length || 0
            totalImported += result.imported.categories
          }
        } catch (error) {
          result.errors?.push(`Categories: ${error}`)
        }
      }

      // Import Customers
      if (data.customers && Array.isArray(data.customers)) {
        try {
          const { data: insertedCustomers, error: customersError } = await (supabase as any)
            .from('customers')
            .upsert(data.customers, { onConflict: 'name' })
            .select()

          if (customersError) {
            result.errors?.push(`Customers: ${customersError.message}`)
          } else {
            result.imported.customers = insertedCustomers?.length || 0
            totalImported += result.imported.customers
          }
        } catch (error) {
          result.errors?.push(`Customers: ${error}`)
        }
      }

      // Import Products
      if (data.products && Array.isArray(data.products)) {
        try {
          // Clean product data (remove relations for import)
          const cleanProducts = data.products.map((product: any) => {
            const { category, supplier, ...cleanProduct } = product
            return cleanProduct
          })

          const { data: insertedProducts, error: productsError } = await (supabase as any)
            .from('products')
            .upsert(cleanProducts, { onConflict: 'sku' })
            .select()

          if (productsError) {
            result.errors?.push(`Products: ${productsError.message}`)
          } else {
            result.imported.products = insertedProducts?.length || 0
            totalImported += result.imported.products
          }
        } catch (error) {
          result.errors?.push(`Products: ${error}`)
        }
      }

      // Set final result
      if (totalImported > 0) {
        result.success = true
        result.message = `Successfully imported ${totalImported} records`
      } else {
        result.success = false
        result.message = 'No data was imported'
      }

      setImportResult(result)

      if (result.success) {
        const message = `Import completed! ${totalImported} records imported.`
        toast.success(message)
        onImportComplete(message)
      } else {
        toast.error('Import failed or no data imported')
      }

    } catch (error) {
      console.error('Import error:', error)
      const errorResult: ImportResult = {
        success: false,
        message: 'Failed to import data. Please check the file format.',
        imported: {
          products: 0,
          customers: 0,
          sales: 0,
          categories: 0
        },
        errors: [error instanceof Error ? error.message : 'Unknown error']
      }
      setImportResult(errorResult)
      toast.error('Import failed')
    } finally {
      setImporting(false)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) {
      if (file.type !== 'application/json') {
        toast.error('Please select a JSON file')
        return
      }
      importData(file)
    }
  }

  const toggleExportTable = (table: keyof typeof selectedExportTables) => {
    setSelectedExportTables(prev => ({
      ...prev,
      [table]: !prev[table]
    }))
  }

  const exportTables = [
    { key: 'products' as const, label: 'Products', icon: Package, description: 'All product information' },
    { key: 'customers' as const, label: 'Customers', icon: Users, description: 'Customer database' },
    { key: 'categories' as const, label: 'Categories', icon: FileText, description: 'Product categories' },
    { key: 'sales' as const, label: 'Sales (30 days)', icon: ShoppingCart, description: 'Recent sales data' }
  ]

  return (
    <div className="space-y-6">
      {/* Export Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Download className="h-5 w-5 mr-2" />
            Export Data
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label className="text-base font-medium">Select data to export:</Label>
            <div className="mt-3 space-y-3">
              {exportTables.map((table) => (
                <label
                  key={table.key}
                  className="flex items-center space-x-3 p-3 border rounded-lg hover:bg-gray-50 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={selectedExportTables[table.key]}
                    onChange={() => toggleExportTable(table.key)}
                    className="rounded border-gray-300"
                  />
                  <table.icon className="h-5 w-5 text-gray-600" />
                  <div className="flex-1">
                    <div className="font-medium">{table.label}</div>
                    <div className="text-sm text-gray-500">{table.description}</div>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <Button
            onClick={exportData}
            disabled={exporting || !Object.values(selectedExportTables).some(Boolean)}
            className="w-full"
          >
            {exporting ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Download className="h-4 w-4 mr-2" />
            )}
            {exporting ? 'Exporting...' : 'Export Selected Data'}
          </Button>

          <div className="text-xs text-gray-500 space-y-1">
            <p>• Data will be exported as JSON format</p>
            <p>• File includes all selected table data</p>
            <p>• Sales data limited to last 30 days</p>
          </div>
        </CardContent>
      </Card>

      {/* Import Section */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Upload className="h-5 w-5 mr-2" />
            Import Data
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label htmlFor="import-file">Select JSON file to import</Label>
            <div className="mt-2">
              <input
                id="import-file"
                type="file"
                accept=".json"
                onChange={handleFileSelect}
                disabled={importing}
                className="hidden"
              />
              <Button
                variant="outline"
                onClick={() => document.getElementById('import-file')?.click()}
                disabled={importing}
                className="w-full"
              >
                {importing ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <FileSpreadsheet className="h-4 w-4 mr-2" />
                )}
                {importing ? 'Importing...' : 'Choose File to Import'}
              </Button>
            </div>
          </div>

          {/* Import Result */}
          {importResult && (
            <div className={`p-4 rounded-lg border-2 ${
              importResult.success 
                ? 'border-green-200 bg-green-50' 
                : 'border-red-200 bg-red-50'
            }`}>
              <div className="flex items-start space-x-3">
                {importResult.success ? (
                  <CheckCircle className="h-5 w-5 text-green-500 flex-shrink-0 mt-0.5" />
                ) : (
                  <AlertTriangle className="h-5 w-5 text-red-500 flex-shrink-0 mt-0.5" />
                )}
                <div className="flex-1">
                  <p className="font-medium text-sm">
                    {importResult.message}
                  </p>
                  
                  {importResult.imported && (
                    <div className="mt-2 space-y-1">
                      {importResult.imported.products > 0 && (
                        <p className="text-sm">• {importResult.imported.products} products imported</p>
                      )}
                      {importResult.imported.customers > 0 && (
                        <p className="text-sm">• {importResult.imported.customers} customers imported</p>
                      )}
                      {importResult.imported.categories > 0 && (
                        <p className="text-sm">• {importResult.imported.categories} categories imported</p>
                      )}
                      {importResult.imported.sales > 0 && (
                        <p className="text-sm">• {importResult.imported.sales} sales imported</p>
                      )}
                    </div>
                  )}
                  
                  {importResult.errors && importResult.errors.length > 0 && (
                    <div className="mt-2">
                      <p className="text-sm font-medium text-red-700">Errors:</p>
                      <ul className="text-sm text-red-600 mt-1 space-y-1">
                        {importResult.errors.map((error, index) => (
                          <li key={index}>• {error}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          <div className="text-xs text-gray-500 space-y-1">
            <p>• Only JSON files exported from this system are supported</p>
            <p>• Existing records with same names/SKUs will be updated</p>
            <p>• Categories are imported first, then customers and products</p>
            <p>• Large files may take a few minutes to process</p>
          </div>
        </CardContent>
      </Card>

      {/* Database Info */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center">
            <Database className="h-5 w-5 mr-2" />
            Data Management
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="text-sm text-gray-600 space-y-2">
            <p>
              <strong>Export:</strong> Download your business data as a backup or for migration purposes.
            </p>
            <p>
              <strong>Import:</strong> Restore data from a previous export or migrate from another system.
            </p>
            <p className="text-amber-600">
              <strong>Warning:</strong> Always backup your data before importing to prevent data loss.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}