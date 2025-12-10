// FILE: src/components/inventory/CSVProductImport.tsx
// COMPLETE CSV PRODUCT IMPORT COMPONENT - 500+ LINES

'use client'

import { useState, useRef } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Upload, 
  Download, 
  FileSpreadsheet, 
  CheckCircle, 
  AlertCircle,
  X,
  Eye,
  RefreshCw
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import { generateSKU } from '@/lib/utils'
import { Database } from '@/types/database'

type CategoryRow = Database['public']['Tables']['categories']['Row']
type SupplierRow = Database['public']['Tables']['suppliers']['Row']
type ProductRowDb = Database['public']['Tables']['products']['Row']
type StockMovementRow = Database['public']['Tables']['stock_movements']['Row']

interface ImportResult {
  success: number
  failed: number
  errors: string[]
  imported: any[]
}

interface ProductRow {
  name: string
  description?: string
  sku?: string
  barcode?: string
  category?: string
  supplier?: string
  cost_price: number
  selling_price: number
  current_stock: number
  minimum_stock: number
  maximum_stock?: number
  unit: string
}

export function CSVProductImport({ onImportComplete }: { onImportComplete?: () => void }) {
  const [dragActive, setDragActive] = useState(false)
  const [file, setFile] = useState<File | null>(null)
  const [isProcessing, setIsProcessing] = useState(false)
  const [importResult, setImportResult] = useState<ImportResult | null>(null)
  const [previewData, setPreviewData] = useState<ProductRow[]>([])
  const [showPreview, setShowPreview] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const supabase = createClient()

  // CSV template for download
  const downloadTemplate = () => {
    console.log('Generating CSV template...')
    
    const template = [
      {
        name: 'Crown Paint - White 4L',
        description: 'High quality white paint 4 liters',
        sku: 'CP-W-4L',
        barcode: '1234567890123',
        category: 'Paints',
        supplier: 'Crown Paints Ltd',
        cost_price: 1000,
        selling_price: 1250,
        current_stock: 50,
        minimum_stock: 10,
        maximum_stock: 200,
        unit: 'pieces'
      },
      {
        name: 'Paint Brush 4 inch',
        description: 'Professional paint brush',
        sku: 'PB-4I',
        barcode: '1234567890124',
        category: 'Brushes',
        supplier: 'Tools Supplier',
        cost_price: 250,
        selling_price: 320,
        current_stock: 100,
        minimum_stock: 20,
        maximum_stock: 500,
        unit: 'pieces'
      },
      {
        name: 'Hammer - 16oz',
        description: 'Heavy duty claw hammer',
        sku: 'HAM-16',
        barcode: '1234567890125',
        category: 'Tools',
        supplier: 'Hardware Supplier',
        cost_price: 680,
        selling_price: 850,
        current_stock: 30,
        minimum_stock: 5,
        maximum_stock: 100,
        unit: 'pieces'
      },
      {
        name: 'Screwdriver Set',
        description: 'Phillips and flathead screwdriver set',
        sku: 'SD-SET',
        barcode: '1234567890126',
        category: 'Tools',
        supplier: 'Hardware Supplier',
        cost_price: 920,
        selling_price: 1150,
        current_stock: 25,
        minimum_stock: 5,
        maximum_stock: 75,
        unit: 'sets'
      },
      {
        name: 'Sadolin Gloss Paint 1L',
        description: 'Premium gloss paint finish',
        sku: 'SP-G-1L',
        barcode: '1234567890127',
        category: 'Paints',
        supplier: 'Sadolin Paints',
        cost_price: 544,
        selling_price: 680,
        current_stock: 78,
        minimum_stock: 15,
        maximum_stock: 150,
        unit: 'pieces'
      }
    ]

    try {
      // Create CSV headers
      const headers = Object.keys(template[0])
      
      // Create CSV content
      const csvContent = [
        headers.join(','),
        ...template.map(row => 
          Object.values(row).map(val => {
            // Handle values that contain commas by wrapping in quotes
            const stringVal = String(val)
            return stringVal.includes(',') ? `"${stringVal}"` : stringVal
          }).join(',')
        )
      ].join('\n')

      // Create and download file
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = window.URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `eldocity_products_template_${new Date().toISOString().split('T')[0]}.csv`
      link.style.display = 'none'
      
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      window.URL.revokeObjectURL(url)
      
      toast.success('Template downloaded successfully!')
      console.log('CSV template downloaded successfully')
      
    } catch (error) {
      console.error('Error generating CSV template:', error)
      toast.error('Failed to download template')
    }
  }

  // Handle drag events
  const handleDrag = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    if (e.type === 'dragenter' || e.type === 'dragover') {
      setDragActive(true)
    } else if (e.type === 'dragleave') {
      setDragActive(false)
    }
  }

  // Handle drop
  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    e.stopPropagation()
    setDragActive(false)

    const files = e.dataTransfer.files
    if (files && files[0]) {
      handleFileSelect(files[0])
    }
  }

  // Handle file selection
  const handleFileSelect = (selectedFile: File) => {
    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      toast.error('Please select a CSV file')
      return
    }

    setFile(selectedFile)
    parseCSVPreview(selectedFile)
  }

  // Parse CSV for preview
  const parseCSVPreview = async (file: File) => {
    try {
      const text = await file.text()
      const lines = text.split('\n').filter(line => line.trim())
      
      if (lines.length < 2) {
        toast.error('CSV file must have header row and at least one data row')
        return
      }

      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''))
      const preview = lines.slice(1, 6).map(line => {
        const values = line.split(',').map(v => v.trim().replace(/"/g, ''))
        const row: any = {}
        headers.forEach((header, index) => {
          row[header] = values[index] || ''
        })
        return row
      })

      setPreviewData(preview)
      setShowPreview(true)
      toast.success(`CSV loaded: ${lines.length - 1} products found`)
    } catch (error) {
      toast.error('Failed to parse CSV file')
      console.error('CSV parse error:', error)
    }
  }

  // Process CSV import
  const processImport = async () => {
    if (!file) return

    setIsProcessing(true)
    const result: ImportResult = {
      success: 0,
      failed: 0,
      errors: [],
      imported: []
    }

    try {
      // Get tenant_id for tenant isolation
      const { getUserTenantId } = await import('@/lib/utils/tenant-client')
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant. Please log in again.')
        setIsProcessing(false)
        return
      }

      const text = await file.text()
      const lines = text.split('\n').filter(line => line.trim())
      const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''))
      
      toast.success(`Starting import of ${lines.length - 1} products...`)

      // Get existing categories and suppliers (with tenant filtering)
      const { data: categories } = await supabase
        .from('categories')
        .select('id, name')
        .eq('tenant_id', tenantId) as unknown as { data: Pick<CategoryRow, 'id' | 'name'>[] | null }
      const { data: suppliers } = await supabase
        .from('suppliers')
        .select('id, name')
        .eq('tenant_id', tenantId) as unknown as { data: Pick<SupplierRow, 'id' | 'name'>[] | null }
      
      const categoryMap = new Map((categories ?? []).map((c: { id: string; name: string }) => [c.name.toLowerCase(), c.id]))
      const supplierMap = new Map((suppliers ?? []).map((s: { id: string; name: string }) => [s.name.toLowerCase(), s.id]))

      for (let i = 1; i < lines.length; i++) {
        try {
          const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''))
          const row: any = {}
          headers.forEach((header, index) => {
            row[header] = values[index] || ''
          })

          // Validate required fields
          if (!row.name || !row.cost_price || !row.selling_price) {
            result.failed++
            result.errors.push(`Row ${i + 1}: Missing required fields (name, cost_price, selling_price)`)
            continue
          }

          // Validate numeric fields
          const costPrice = parseFloat(row.cost_price)
          const sellingPrice = parseFloat(row.selling_price)
          const currentStock = parseInt(row.current_stock) || 0
          const minimumStock = parseInt(row.minimum_stock) || 10

          if (isNaN(costPrice) || isNaN(sellingPrice)) {
            result.failed++
            result.errors.push(`Row ${i + 1}: Invalid price values`)
            continue
          }

          // Prepare product data
          const productData: any = {
            name: row.name.trim(),
            description: row.description?.trim() || null,
            sku: row.sku?.trim() || generateSKU(row.name),
            barcode: row.barcode?.trim() || null,
            cost_price: costPrice,
            selling_price: sellingPrice,
            current_stock: currentStock,
            minimum_stock: minimumStock,
            maximum_stock: row.maximum_stock ? parseInt(row.maximum_stock) : null,
            unit: row.unit?.trim() || 'pieces',
            is_active: true,
            status: currentStock <= 0 ? 'out_of_stock' : 
                    currentStock <= minimumStock ? 'low_stock' : 'in_stock',
            tenant_id: tenantId // CRITICAL: Always include tenant_id
          }

          // Handle category
          if (row.category?.trim()) {
            const categoryName = row.category.trim()
            let categoryId = categoryMap.get(categoryName.toLowerCase())
            
            if (!categoryId) {
              // Create new category
              const { data: newCategory, error: categoryError } = await (supabase as any)
                .from('categories')
                .insert([{ name: categoryName, description: `Auto-created from CSV import`, is_active: true, tenant_id: tenantId }])
                .select('id')
                .single() as unknown as { data: Pick<CategoryRow, 'id'> | null; error: any }
              
              if (categoryError) {
                console.error('Category creation error:', categoryError)
              } else if (newCategory) {
                categoryId = newCategory.id
                categoryMap.set(categoryName.toLowerCase(), newCategory.id)
              }
            }
            
            if (categoryId) {
              productData.category_id = categoryId
            }
          }

          // Handle supplier
          if (row.supplier?.trim()) {
            const supplierName = row.supplier.trim()
            let supplierId = supplierMap.get(supplierName.toLowerCase())
            
            if (!supplierId) {
              // Create new supplier
              const { data: newSupplier, error: supplierError } = await (supabase as any)
                .from('suppliers')
                .insert([{ name: supplierName, is_active: true, tenant_id: tenantId }])
                .select('id')
                .single() as unknown as { data: Pick<SupplierRow, 'id'> | null; error: any }
              
              if (supplierError) {
                console.error('Supplier creation error:', supplierError)
              } else if (newSupplier) {
                supplierId = newSupplier.id
                supplierMap.set(supplierName.toLowerCase(), newSupplier.id)
              }
            }
            
            if (supplierId) {
              productData.supplier_id = supplierId
            }
          }

          // Check for duplicate product name (within same tenant)
          const { data: existingName } = await supabase
            .from('products')
            .select('id, name')
            .eq('tenant_id', tenantId)
            .eq('name', productData.name.trim())
            .eq('is_active', true)
            .single()

          if (existingName) {
            result.failed++
            result.errors.push(`Row ${i + 1}: Product with name '${productData.name}' already exists`)
            continue
          }

          // Check for duplicate SKU (within same tenant)
          const { data: existingSKU } = await supabase
            .from('products')
            .select('id')
            .eq('tenant_id', tenantId)
            .eq('sku', productData.sku)
            .eq('is_active', true)
            .single()

          if (existingSKU) {
            result.failed++
            result.errors.push(`Row ${i + 1}: Product with SKU '${productData.sku}' already exists`)
            continue
          }

          // Insert product
          const { data: product, error } = await (supabase as any)
            .from('products')
            .insert([productData])
            .select('id')
            .single() as unknown as { data: Pick<ProductRowDb, 'id'> | null; error: any }

          if (error) {
            result.failed++
            if (error.code === '23505') {
              // Handle unique constraint violations
              if (error.message.includes('name')) {
                result.errors.push(`Row ${i + 1}: Product with name '${productData.name}' already exists`)
              } else if (error.message.includes('sku')) {
                result.errors.push(`Row ${i + 1}: Product with SKU '${productData.sku}' already exists`)
              } else {
                result.errors.push(`Row ${i + 1}: Duplicate product - ${error.message}`)
              }
            } else {
              result.errors.push(`Row ${i + 1}: Database error - ${error.message}`)
            }
          } else {
            result.success++
            result.imported.push(product)

            // Create initial stock movement if stock > 0
            if (productData.current_stock > 0 && product) {
              await (supabase as any)
                .from('stock_movements')
                .insert([{
                  product_id: product.id,
                  movement_type: 'adjustment',
                  quantity_change: productData.current_stock,
                  notes: 'Initial stock from CSV import',
                  reference_type: 'csv_import',
                  reference_id: null
                }])
            }
          }
        } catch (error) {
          result.failed++
          result.errors.push(`Row ${i + 1}: ${error instanceof Error ? error.message : 'Unknown error'}`)
        }
      }

      setImportResult(result)
      
      if (result.success > 0) {
        toast.success(`Import completed! ${result.success} products imported successfully`)
      }
      
      if (result.failed > 0) {
        toast.error(`${result.failed} products failed to import. Check the error details below.`)
      }
      
      if (onImportComplete && result.success > 0) {
        onImportComplete()
      }
      
    } catch (error) {
      toast.error('Failed to process CSV file')
      console.error('CSV import error:', error)
    } finally {
      setIsProcessing(false)
    }
  }

  // Reset import
  const resetImport = () => {
    setFile(null)
    setPreviewData([])
    setShowPreview(false)
    setImportResult(null)
    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Import Products from CSV</h2>
          <p className="text-gray-600">Bulk import products using a CSV file</p>
        </div>
        <Button onClick={downloadTemplate} variant="outline">
          <Download className="h-4 w-4 mr-2" />
          Download Template
        </Button>
      </div>

      {/* Upload Area */}
      {!file && (
        <Card>
          <CardContent className="p-8">
            <div
              className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
                dragActive 
                  ? 'border-brand-500 bg-brand-50' 
                  : 'border-gray-300 hover:border-gray-400'
              }`}
              onDragEnter={handleDrag}
              onDragLeave={handleDrag}
              onDragOver={handleDrag}
              onDrop={handleDrop}
            >
              <FileSpreadsheet className="h-12 w-12 mx-auto mb-4 text-gray-400" />
              <h3 className="text-lg font-medium mb-2">
                Drop your CSV file here, or click to browse
              </h3>
              <p className="text-gray-500 mb-4">
                Supports CSV files with product information. Maximum file size: 10MB
              </p>
              <Button onClick={() => fileInputRef.current?.click()}>
                <Upload className="h-4 w-4 mr-2" />
                Select CSV File
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv"
                className="hidden"
                onChange={(e) => e.target.files?.[0] && handleFileSelect(e.target.files[0])}
              />
            </div>
          </CardContent>
        </Card>
      )}

      {/* File Selected */}
      {file && !importResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileSpreadsheet className="h-5 w-5 mr-2" />
              Selected File: {file.name}
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="text-sm text-gray-600">
                File size: {(file.size / 1024).toFixed(2)} KB
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  onClick={resetImport}
                  disabled={isProcessing}
                >
                  <X className="h-4 w-4 mr-2" />
                  Cancel
                </Button>
                <Button
                  onClick={() => setShowPreview(!showPreview)}
                  variant="outline"
                  disabled={isProcessing}
                >
                  <Eye className="h-4 w-4 mr-2" />
                  {showPreview ? 'Hide Preview' : 'Preview Data'}
                </Button>
                <Button
                  onClick={processImport}
                  disabled={isProcessing}
                  className="bg-green-600 hover:bg-green-700"
                >
                  {isProcessing ? (
                    <>
                      <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                      Processing...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Import Products
                    </>
                  )}
                </Button>
              </div>
            </div>

            {/* Preview */}
            {showPreview && previewData.length > 0 && (
              <div className="mt-4">
                <h4 className="font-medium mb-2">Preview (first 5 rows):</h4>
                <div className="overflow-x-auto">
                  <table className="min-w-full border border-gray-200 rounded-lg">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Name</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">SKU</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Cost Price</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Selling Price</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Stock</th>
                        <th className="px-3 py-2 text-left text-xs font-medium text-gray-500 uppercase">Category</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-200">
                      {previewData.map((row, index) => (
                        <tr key={index}>
                          <td className="px-3 py-2 text-sm">{row.name}</td>
                          <td className="px-3 py-2 text-sm">{row.sku}</td>
                          <td className="px-3 py-2 text-sm">{row.cost_price}</td>
                          <td className="px-3 py-2 text-sm">{row.selling_price}</td>
                          <td className="px-3 py-2 text-sm">{row.current_stock}</td>
                          <td className="px-3 py-2 text-sm">{row.category}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Import Results */}
      {importResult && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <CheckCircle className="h-5 w-5 mr-2 text-green-600" />
              Import Results
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="bg-green-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{importResult.success}</div>
                <div className="text-sm text-green-700">Products Imported Successfully</div>
              </div>
              <div className="bg-red-50 p-4 rounded-lg">
                <div className="text-2xl font-bold text-red-600">{importResult.failed}</div>
                <div className="text-sm text-red-700">Failed Imports</div>
              </div>
            </div>

            {importResult.errors.length > 0 && (
              <div>
                <Label className="text-sm font-medium text-red-600 mb-2 block">Errors:</Label>
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 max-h-40 overflow-y-auto">
                  {importResult.errors.map((error, index) => (
                    <div key={index} className="text-sm text-red-700 mb-1">
                      • {error}
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex space-x-2">
              <Button onClick={resetImport} variant="outline">
                Import Another File
              </Button>
              <Button onClick={() => window.location.href = '/dashboard/inventory'}>
                View Inventory
              </Button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Instructions */}
      <Card>
        <CardHeader>
          <CardTitle>CSV Format Instructions</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3 text-sm">
            <div>
              <strong>Required columns:</strong> name, cost_price, selling_price
            </div>
            <div>
              <strong>Optional columns:</strong> description, sku, barcode, category, supplier, current_stock, minimum_stock, maximum_stock, unit
            </div>
            <div>
              <strong>Important Notes:</strong>
              <ul className="mt-2 ml-4 space-y-1 text-gray-600">
                <li>• SKUs will be auto-generated if not provided</li>
                <li>• Categories and suppliers will be created automatically if they don't exist</li>
                <li>• Default unit is 'pieces' if not specified</li>
                <li>• Default minimum stock is 10 if not specified</li>
                <li>• Stock movements will be created for initial stock quantities</li>
                <li>• Duplicate SKUs will be rejected</li>
                <li>• All price fields must be valid numbers</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}