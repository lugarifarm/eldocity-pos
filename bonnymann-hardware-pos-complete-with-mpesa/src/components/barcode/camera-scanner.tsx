// FILE: src/components/barcode/camera-scanner.tsx
// MODERN CAMERA BARCODE SCANNER COMPONENT

'use client'

import React, { useRef, useEffect, useState } from 'react'
import { Camera, X, Scan, AlertTriangle, Smartphone } from 'lucide-react'
import { BrowserMultiFormatReader, NotFoundException } from '@zxing/library'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'

interface CameraScannerProps {
  onScan: (result: string) => void
  onClose?: () => void
  onError?: (error: string) => void
  isOpen: boolean
  className?: string
}

export function CameraScanner({
  onScan,
  onClose,
  onError,
  isOpen,
  className = ''
}: CameraScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const [isScanning, setIsScanning] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasCamera, setHasCamera] = useState(false)
  const [reader, setReader] = useState<BrowserMultiFormatReader | null>(null)
  const [stream, setStream] = useState<MediaStream | null>(null)

  useEffect(() => {
    // Check if camera is available
    checkCameraAvailability()
    
    return () => {
      cleanup()
    }
  }, [])

  useEffect(() => {
    if (isOpen && hasCamera) {
      startScanning()
    } else {
      stopScanning()
    }
    
    return () => {
      stopScanning()
    }
  }, [isOpen, hasCamera])

  const checkCameraAvailability = async () => {
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError('Camera not supported in this browser')
        return
      }

      const devices = await navigator.mediaDevices.enumerateDevices()
      const videoInputs = devices.filter(device => device.kind === 'videoinput')
      
      if (videoInputs.length === 0) {
        setError('No camera found')
        return
      }

      setHasCamera(true)
    } catch (err) {
      console.error('Camera check error:', err)
      setError('Failed to access camera')
    }
  }

  const startScanning = async () => {
    if (!videoRef.current || isScanning) return

    try {
      setIsScanning(true)
      setError(null)

      // Create new reader instance
      const codeReader = new BrowserMultiFormatReader()
      setReader(codeReader)

      // Get camera stream
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'environment', // Use back camera if available
          width: { ideal: 1280 },
          height: { ideal: 720 }
        }
      })

      setStream(mediaStream)
      videoRef.current.srcObject = mediaStream

      // Start continuous scanning
      const scanLoop = async () => {
        if (!isScanning || !videoRef.current) return

        try {
          const result = await codeReader.decodeOnceFromVideoDevice(undefined, videoRef.current)
          
          if (result && result.getText()) {
            onScan(result.getText())
            stopScanning()
            onClose?.()
            return
          }
        } catch (err) {
          if (!(err instanceof NotFoundException)) {
            console.error('Scanning error:', err)
          }
        }

        // Continue scanning
        if (isScanning) {
          requestAnimationFrame(scanLoop)
        }
      }

      // Start scanning loop
      scanLoop()

    } catch (err: any) {
      console.error('Start scanning error:', err)
      const errorMessage = err.name === 'NotAllowedError' 
        ? 'Camera permission denied. Please allow camera access.'
        : 'Failed to start camera: ' + err.message
      
      setError(errorMessage)
      onError?.(errorMessage)
      setIsScanning(false)
    }
  }

  const stopScanning = () => {
    setIsScanning(false)
    
    // Stop video stream
    if (stream) {
      stream.getTracks().forEach(track => track.stop())
      setStream(null)
    }

    // Clear video source
    if (videoRef.current) {
      videoRef.current.srcObject = null
    }

    // Clean up reader
    if (reader) {
      reader.reset()
      setReader(null)
    }
  }

  const cleanup = () => {
    stopScanning()
  }

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
      <Card className={`w-full max-w-md bg-white rounded-lg overflow-hidden ${className}`}>
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b">
          <div className="flex items-center space-x-2">
            <Scan className="h-5 w-5 text-blue-600" />
            <h3 className="text-lg font-semibold">Scan Barcode</h3>
          </div>
          {onClose && (
            <Button
              variant="ghost"
              size="sm"
              onClick={() => {
                stopScanning()
                onClose()
              }}
              className="p-2"
            >
              <X className="h-4 w-4" />
            </Button>
          )}
        </div>

        {/* Scanner Content */}
        <div className="p-4">
          {error ? (
            <div className="text-center py-8">
              <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
              <p className="text-red-600 mb-4">{error}</p>
              <div className="space-y-2">
                <Button
                  onClick={checkCameraAvailability}
                  variant="outline"
                  className="w-full"
                >
                  Try Again
                </Button>
                {onClose && (
                  <Button
                    onClick={onClose}
                    variant="ghost"
                    className="w-full"
                  >
                    Cancel
                  </Button>
                )}
              </div>
            </div>
          ) : !hasCamera ? (
            <div className="text-center py-8">
              <Camera className="h-12 w-12 text-gray-400 mx-auto mb-4" />
              <p className="text-gray-600 mb-4">Checking camera availability...</p>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Camera View */}
              <div className="relative bg-black rounded-lg overflow-hidden">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-64 object-cover"
                />
                
                {/* Scanning Overlay */}
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-64 h-32 border-2 border-white border-dashed rounded-lg flex items-center justify-center">
                    {isScanning ? (
                      <div className="text-white text-center">
                        <div className="animate-pulse">
                          <Scan className="h-8 w-8 mx-auto mb-2" />
                          <p className="text-sm">Scanning...</p>
                        </div>
                      </div>
                    ) : (
                      <div className="text-white text-center">
                        <Scan className="h-8 w-8 mx-auto mb-2" />
                        <p className="text-sm">Position barcode here</p>
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Instructions */}
              <div className="text-center">
                <div className="flex items-center justify-center space-x-2 text-sm text-gray-600 mb-2">
                  <Smartphone className="h-4 w-4" />
                  <span>Hold steady and position barcode in the frame</span>
                </div>
                <p className="text-xs text-gray-500">
                  Scanner supports UPC, EAN, Code128, and other standard formats
                </p>
              </div>

              {/* Controls */}
              <div className="flex space-x-2">
                <Button
                  onClick={stopScanning}
                  disabled={!isScanning}
                  variant="outline"
                  className="flex-1"
                >
                  Stop
                </Button>
                <Button
                  onClick={startScanning}
                  disabled={isScanning}
                  className="flex-1"
                >
                  {isScanning ? 'Scanning...' : 'Start Scan'}
                </Button>
              </div>
            </div>
          )}
        </div>
      </Card>
    </div>
  )
}