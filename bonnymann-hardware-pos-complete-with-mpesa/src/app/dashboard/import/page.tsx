// FILE: src/app/dashboard/inventory/import/page.tsx
// COMPLETE CSV IMPORT PAGE - 60+ LINES

'use client'

import { useRouter } from 'next/navigation'
import { ArrowLeft, Upload, FileSpreadsheet } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { CSVProductImport } from '@/components/inventory/CSVProductImport'
import { toast } from 'react-hot-toast'

export default function ImportProductsPage() {
  const router = useRouter()

  const handleImportComplete = () => {
    // Show success message and redirect after delay
    toast.success('Import completed! Redirecting to inventory...')
    
    // Redirect to inventory with refresh flag after successful import
    setTimeout(() => {
      router.push('/dashboard/inventory?refresh=true')
    }, 2000) // 2 second delay to show results
  }

  const handleBackClick = () => {
    // Navigate back to inventory page
    router.push('/dashboard/inventory')
  }

  const handleQuickStart = () => {
    // Scroll to upload area or trigger file input
    const uploadArea = document.querySelector('[data-upload-area]')
    if (uploadArea) {
      uploadArea.scrollIntoView({ behavior: 'smooth' })
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center space-x-4">
          <Button
            variant="ghost"
            onClick={handleBackClick}
            className="p-2 hover:bg-gray-100"
          >
            <ArrowLeft className="h-4 w-4" />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-gray-900">Import Products</h1>
            <p className="text-gray-600">Bulk import products from CSV file</p>
          </div>
          <div className="flex space-x-2">
            <Button
              variant="outline"
              onClick={() => window.open('/api/template/products.csv', '_blank')}
              className="hidden sm:flex"
            >
              <FileSpreadsheet className="h-4 w-4 mr-2" />
              Download Template
            </Button>
            <Button
              onClick={handleQuickStart}
              className="bg-green-600 hover:bg-green-700"
            >
              <Upload className="h-4 w-4 mr-2" />
              Start Import
            </Button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-6xl mx-auto p-6">
        {/* Quick Tips */}
        <Card className="mb-6 bg-blue-50 border-blue-200">
          <CardHeader>
            <CardTitle className="text-lg text-blue-900">Quick Import Tips</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div className="flex items-start space-x-2">
                <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">1</div>
                <div>
                  <p className="font-medium text-blue-900">Download Template</p>
                  <p className="text-blue-700">Get the CSV format with sample data</p>
                </div>
              </div>
              <div className="flex items-start space-x-2">
                <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">2</div>
                <div>
                  <p className="font-medium text-blue-900">Prepare Your Data</p>
                  <p className="text-blue-700">Fill in your product information</p>
                </div>
              </div>
              <div className="flex items-start space-x-2">
                <div className="bg-blue-500 text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">3</div>
                <div>
                  <p className="font-medium text-blue-900">Upload & Import</p>
                  <p className="text-blue-700">Drag & drop or select your CSV file</p>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Import Component */}
        <div data-upload-area>
          <CSVProductImport onImportComplete={handleImportComplete} />
        </div>
      </div>
    </div>
  )
}