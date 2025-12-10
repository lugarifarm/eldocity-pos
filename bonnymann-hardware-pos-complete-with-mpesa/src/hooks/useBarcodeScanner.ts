// FILE: src/hooks/useBarcodeScanner.ts
// ENHANCED BARCODE SCANNER WITH UPC/EAN VALIDATION

import { useEffect, useRef, useState, useCallback } from 'react'

interface BarcodeScannerOptions {
  onScan: (barcode: string, type: BarcodeType) => void
  onError?: (error: string) => void
  minLength?: number
  timeout?: number
}

export type BarcodeType = 'UPC-A' | 'EAN-13' | 'EAN-8' | 'CODE128' | 'INTERNAL' | 'UNKNOWN'

interface BarcodeValidation {
  isValid: boolean
  type: BarcodeType
  formatted: string
  checkDigit?: number
}

export function useBarcodeScanner({ onScan, onError, minLength = 4, timeout = 100 }: BarcodeScannerOptions) {
  const [scanning, setScanning] = useState(false)
  const [lastScan, setLastScan] = useState('')
  const [scanCount, setScanCount] = useState(0)
  const [mounted, setMounted] = useState(false)
  
  const bufferRef = useRef('')
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)

  useEffect(() => {
    setMounted(true)
    return () => setMounted(false)
  }, [])

  // Validate and identify barcode type
  const validateBarcode = useCallback((code: string): BarcodeValidation => {
    const cleaned = code.replace(/\D/g, '') // Remove non-digits
    
    // UPC-A (12 digits)
    if (cleaned.length === 12) {
      const checkDigit = calculateUPCCheckDigit(cleaned.slice(0, 11))
      const isValid = checkDigit === parseInt(cleaned[11])
      return {
        isValid,
        type: 'UPC-A',
        formatted: formatUPC(cleaned),
        checkDigit
      }
    }
    
    // EAN-13 (13 digits)
    if (cleaned.length === 13) {
      const checkDigit = calculateEAN13CheckDigit(cleaned.slice(0, 12))
      const isValid = checkDigit === parseInt(cleaned[12])
      return {
        isValid,
        type: 'EAN-13',
        formatted: formatEAN13(cleaned),
        checkDigit
      }
    }
    
    // EAN-8 (8 digits)
    if (cleaned.length === 8) {
      const checkDigit = calculateEAN8CheckDigit(cleaned.slice(0, 7))
      const isValid = checkDigit === parseInt(cleaned[7])
      return {
        isValid,
        type: 'EAN-8',
        formatted: formatEAN8(cleaned),
        checkDigit
      }
    }
    
    // CODE128 or other formats (variable length)
    if (cleaned.length >= 6 && cleaned.length <= 20) {
      return {
        isValid: true,
        type: 'CODE128',
        formatted: code.trim()
      }
    }
    
    // Internal codes (shorter or non-numeric)
    if (code.length >= 3) {
      return {
        isValid: true,
        type: 'INTERNAL',
        formatted: code.trim().toUpperCase()
      }
    }
    
    return {
      isValid: false,
      type: 'UNKNOWN',
      formatted: code
    }
  }, [])

  // UPC-A check digit calculation
  const calculateUPCCheckDigit = (code: string): number => {
    let sum = 0
    for (let i = 0; i < code.length; i++) {
      const digit = parseInt(code[i])
      sum += (i % 2 === 0) ? digit * 3 : digit
    }
    return (10 - (sum % 10)) % 10
  }

  // EAN-13 check digit calculation
  const calculateEAN13CheckDigit = (code: string): number => {
    let sum = 0
    for (let i = 0; i < code.length; i++) {
      const digit = parseInt(code[i])
      sum += (i % 2 === 0) ? digit : digit * 3
    }
    return (10 - (sum % 10)) % 10
  }

  // EAN-8 check digit calculation
  const calculateEAN8CheckDigit = (code: string): number => {
    let sum = 0
    for (let i = 0; i < code.length; i++) {
      const digit = parseInt(code[i])
      sum += (i % 2 === 0) ? digit * 3 : digit
    }
    return (10 - (sum % 10)) % 10
  }

  // Format UPC-A: 0-12345-67890-5
  const formatUPC = (code: string): string => {
    return `${code[0]}-${code.slice(1, 6)}-${code.slice(6, 11)}-${code[11]}`
  }

  // Format EAN-13: 123-4567890123
  const formatEAN13 = (code: string): string => {
    return `${code.slice(0, 3)}-${code.slice(3)}`
  }

  // Format EAN-8: 1234-5678
  const formatEAN8 = (code: string): string => {
    return `${code.slice(0, 4)}-${code.slice(4)}`
  }

  const processBuffer = useCallback(() => {
    if (bufferRef.current.length >= minLength) {
      const validation = validateBarcode(bufferRef.current)
      
      if (validation.isValid) {
        setLastScan(validation.formatted)
        setScanCount(prev => prev + 1)
        onScan(validation.formatted, validation.type)
      } else {
        onError?.(`Invalid barcode format: ${bufferRef.current}`)
      }
    }
    bufferRef.current = ''
    setScanning(false)
  }, [minLength, onScan, onError, validateBarcode])

  useEffect(() => {
    if (!mounted) return

    const handleKeyPress = (event: KeyboardEvent) => {
      // Ignore if user is typing in an input field
      const target = event.target as HTMLElement
      if (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA') {
        return
      }

      const { key } = event
      
      if (key === 'Enter') {
        // Process the buffer when Enter is pressed
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current)
        }
        processBuffer()
      } else if (key.length === 1) {
        // Add character to buffer
        if (!scanning) {
          setScanning(true)
          bufferRef.current = ''
        }
        
        bufferRef.current += key
        
        // Reset timeout
        if (timeoutRef.current) {
          clearTimeout(timeoutRef.current)
        }
        
        timeoutRef.current = setTimeout(() => {
          processBuffer()
        }, timeout)
      }
    }

    document.addEventListener('keypress', handleKeyPress)
    
    return () => {
      document.removeEventListener('keypress', handleKeyPress)
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
    }
  }, [mounted, scanning, timeout, processBuffer])

  return {
    scanning,
    lastScan,
    scanCount,
    validateBarcode
  }
}