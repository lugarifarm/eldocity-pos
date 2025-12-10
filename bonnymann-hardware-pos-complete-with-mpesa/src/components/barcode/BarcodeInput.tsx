// FILE: src/components/barcode/BarcodeInput.tsx
// ENHANCED BARCODE INPUT WITH AUTOMATIC PRODUCT LOOKUP

'use client'

import { useState, useRef, useEffect } from 'react'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { useBarcodeScanner, BarcodeType } from '@/hooks/useBarcodeScanner'
import { productLookupService, ProductLookupResult } from '@/services/productLookup'
import {
  Scan,
  Check,
  X,
  Info,
  Keyboard,
  Zap,
  Search,
  Package,
  ExternalLink
} from 'lucide-react'

interface BarcodeInputProps {
  onScan: (barcode: string, type?: BarcodeType, productInfo?: ProductLookupResult) => void
  placeholder?: string
  className?: string
  showValidation?: boolean
  enableProductLookup?: boolean
}

export function BarcodeInput({ 
  onScan, 
  placeholder = "Scan or enter barcode...", 
  className = "",
  showValidation = true,
  enableProductLookup = true
}: BarcodeInputProps) {
  const [manualInput, setManualInput] = useState('')
  const [inputMode, setInputMode] = useState<'scanner' | 'manual'>('scanner')
  const [validationResult, setValidationResult] = useState<{
    isValid: boolean
    type: BarcodeType
    formatted: string
    message?: string
  } | null>(null)
  const [productLookup, setProductLookup] = useState<ProductLookupResult | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [isLookingUp, setIsLookingUp] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)

  const { scanning, lastScan, validateBarcode } = useBarcodeScanner({
    onScan: async (barcode, type) => {
      const validation = {
        isValid: true,
        type,
        formatted: barcode,
        message: `Valid ${type} barcode detected`
      }
      setValidationResult(validation)

      // Perform product lookup for UPC/EAN codes
      if (enableProductLookup && (type === 'UPC-A' || type === 'EAN-13' || type === 'EAN-8')) {
        await performProductLookup(barcode, type, validation)
      } else {
        onScan(barcode, type)
      }
    },
    onError: (error) => {
      setValidationResult({
        isValid: false,
        type: 'UNKNOWN',
        formatted: '',
        message: error
      })
      setProductLookup(null)
    }
  })

  const performProductLookup = async (barcode: string, type: BarcodeType, validation: any) => {
    setIsLookingUp(true)
    setProductLookup(null)

    try {
      console.log(`🔍 Looking up ${type} barcode: ${barcode}`)
      const result = await productLookupService.lookupProduct(barcode)
      
      setProductLookup(result)
      
      if (result.found && result.product) {
        console.log('✅ Product found:', result.product.name)
        setValidationResult({
          ...validation,
          message: `${type} barcode: ${result.product.name} (${result.source})`
        })
      } else {
        console.log('❌ Product not found in database')
        setValidationResult({
          ...validation,
          message: `Valid ${type} barcode but product not found in database`
        })
      }

      // Always call onScan with the lookup result
      onScan(barcode, type, result)
    } catch (error) {
      console.error('Product lookup failed:', error)
      setProductLookup({
        found: false,
        error: 'Lookup service unavailable'
      })
      // Still call onScan even if lookup fails
      onScan(barcode, type)
    } finally {
      setIsLookingUp(false)
    }
  }

  const handleManualInput = async (value: string) => {
    setManualInput(value)
    setProductLookup(null)
    
    if (value.length >= 8) {
      const validation = validateBarcode(value)
      setValidationResult({
        isValid: validation.isValid,
        type: validation.type,
        formatted: validation.formatted,
        message: validation.isValid 
          ? `Valid ${validation.type} barcode` 
          : `Invalid barcode format`
      })

      // Auto-lookup for valid UPC/EAN codes
      if (validation.isValid && enableProductLookup && 
          (validation.type === 'UPC-A' || validation.type === 'EAN-13' || validation.type === 'EAN-8')) {
        await performProductLookup(validation.formatted, validation.type, validation)
      }
    } else {
      setValidationResult(null)
    }
  }

  const handleSubmit = () => {
    if (validationResult?.isValid) {
      setIsLoading(true)
      onScan(validationResult.formatted, validationResult.type, productLookup || undefined)
      setManualInput('')
      setValidationResult(null)
      setProductLookup(null)
      setTimeout(() => setIsLoading(false), 500)
    }
  }

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && validationResult?.isValid) {
      handleSubmit()
    }
  }

  const getBarcodeTypeColor = (type: BarcodeType) => {
    switch (type) {
      case 'UPC-A': return 'bg-blue-100 text-blue-800'
      case 'EAN-13': return 'bg-green-100 text-green-800'
      case 'EAN-8': return 'bg-purple-100 text-purple-800'
      case 'CODE128': return 'bg-orange-100 text-orange-800'
      case 'INTERNAL': return 'bg-gray-100 text-gray-800'
      default: return 'bg-red-100 text-red-800'
    }
  }

  return (
    <div className={`space-y-3 ${className}`}>
      {/* Mode Toggle */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <Button
            type="button"
            variant={inputMode === 'scanner' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setInputMode('scanner')}
            className="text-xs"
          >
            <Scan className="h-3 w-3 mr-1" />
            Scanner
          </Button>
          <Button
            type="button"
            variant={inputMode === 'manual' ? 'default' : 'outline'}
            size="sm"
            onClick={() => setInputMode('manual')}
            className="text-xs"
          >
            <Keyboard className="h-3 w-3 mr-1" />
            Manual
          </Button>
        </div>
        
        {(scanning || isLookingUp) && (
          <div className="flex items-center space-x-2 text-blue-600">
            <Zap className="h-4 w-4 animate-pulse" />
            <span className="text-sm font-medium">
              {isLookingUp ? 'Looking up product...' : 'Scanning...'}
            </span>
          </div>
        )}
      </div>

      {/* Input Field */}
      {inputMode === 'scanner' ? (
        <div className="relative">
          <div className="border-2 border-dashed border-blue-300 rounded-lg p-6 text-center bg-blue-50">
            <Scan className="h-8 w-8 text-blue-600 mx-auto mb-2" />
            <p className="text-sm font-medium text-blue-900">Ready to Scan</p>
            <p className="text-xs text-blue-700">
              Scan UPC/EAN barcode for automatic product lookup
            </p>
            {lastScan && (
              <div className="mt-2 text-xs text-blue-800">
                Last scan: {lastScan}
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="flex space-x-2">
            <Input
              ref={inputRef}
              type="text"
              value={manualInput}
              onChange={(e) => handleManualInput(e.target.value)}
              onKeyPress={handleKeyPress}
              placeholder={placeholder}
              className="flex-1"
              disabled={isLookingUp}
            />
            <Button
              type="button"
              onClick={handleSubmit}
              disabled={!validationResult?.isValid || isLoading || isLookingUp}
              className="px-4"
            >
              {isLoading || isLookingUp ? (
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
              ) : validationResult?.isValid ? (
                <Check className="h-4 w-4" />
              ) : (
                '✓'
              )}
            </Button>
          </div>
        </div>
      )}

      {/* Product Lookup Results */}
      {productLookup && productLookup.found && productLookup.product && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <div className="flex items-start space-x-3">
            <Package className="h-5 w-5 text-green-600 mt-0.5" />
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-2">
                <h4 className="font-medium text-green-900">{productLookup.product.name}</h4>
                <Badge variant="outline" className="text-xs">
                  {productLookup.source}
                </Badge>
              </div>
              
              {productLookup.product.brand && (
                <p className="text-sm text-green-700 mb-1">
                  <strong>Brand:</strong> {productLookup.product.brand}
                </p>
              )}
              
              {productLookup.product.description && (
                <p className="text-sm text-green-700 mb-1">
                  <strong>Description:</strong> {productLookup.product.description}
                </p>
              )}
              
              {productLookup.product.category && (
                <p className="text-sm text-green-700 mb-2">
                  <strong>Category:</strong> {productLookup.product.category}
                </p>
              )}
              
              <div className="flex items-center space-x-2">
                <Badge className="bg-green-100 text-green-800">
                  UPC: {productLookup.product.upc}
                </Badge>
                {productLookup.product.ean && (
                  <Badge className="bg-blue-100 text-blue-800">
                    EAN: {productLookup.product.ean}
                  </Badge>
                )}
              </div>
            </div>
            
            {productLookup.product.image && (
              <img 
                src={productLookup.product.image} 
                alt={productLookup.product.name}
                className="w-16 h-16 object-cover rounded-md"
                onError={(e) => {
                  (e.target as HTMLImageElement).style.display = 'none'
                }}
              />
            )}
          </div>
        </div>
      )}

      {/* Product Not Found */}
      {productLookup && !productLookup.found && validationResult?.isValid && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <Search className="h-4 w-4 text-yellow-600" />
            <div>
              <p className="text-sm font-medium text-yellow-900">Product Not Found</p>
              <p className="text-xs text-yellow-700">
                Valid barcode but not found in product databases
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Validation Display */}
      {showValidation && validationResult && (
        <div className={`flex items-center space-x-2 p-3 rounded-lg border ${
          validationResult.isValid 
            ? 'bg-blue-50 border-blue-200' 
            : 'bg-red-50 border-red-200'
        }`}>
          {validationResult.isValid ? (
            <Check className="h-4 w-4 text-blue-600" />
          ) : (
            <X className="h-4 w-4 text-red-600" />
          )}
          
          <div className="flex-1">
            <div className="flex items-center space-x-2">
              <Badge className={getBarcodeTypeColor(validationResult.type)}>
                {validationResult.type}
              </Badge>
              {validationResult.formatted && (
                <span className="text-sm font-mono text-gray-700">
                  {validationResult.formatted}
                </span>
              )}
            </div>
            {validationResult.message && (
              <p className={`text-xs mt-1 ${
                validationResult.isValid ? 'text-blue-700' : 'text-red-700'
              }`}>
                {validationResult.message}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Format Information */}
      <div className="bg-gray-50 rounded-lg p-3">
        <div className="flex items-start space-x-2">
          <Info className="h-4 w-4 text-gray-500 mt-0.5" />
          <div className="text-xs text-gray-600">
            <p className="font-medium mb-1">Automatic Product Lookup:</p>
            <div className="grid grid-cols-1 gap-1">
              <span>• UPC-A, EAN-13, EAN-8 → Product database lookup</span>
              <span>• CODE128, Internal → Direct inventory search</span>
              <span>• Real product names and details displayed</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}