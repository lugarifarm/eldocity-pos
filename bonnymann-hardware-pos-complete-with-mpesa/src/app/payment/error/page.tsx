// FILE: src/app/payment/error/page.tsx
// PAYMENT ERROR PAGE

import { Suspense } from 'react'
import { AlertTriangle, RefreshCw, ArrowLeft, Home } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'

interface PaymentErrorProps {
  searchParams: Promise<{
    message?: string
    orderTrackingId?: string
    error?: string
  }>
}

async function PaymentErrorContent({ searchParams }: PaymentErrorProps) {
  const { message, orderTrackingId, error } = await searchParams

  const getErrorMessage = () => {
    if (message) return decodeURIComponent(message)
    if (error) return decodeURIComponent(error)
    return 'An unexpected error occurred during payment processing'
  }

  const getHelpText = () => {
    const errorMsg = getErrorMessage().toLowerCase()
    
    if (errorMsg.includes('network') || errorMsg.includes('connection')) {
      return 'Please check your internet connection and try again.'
    }
    if (errorMsg.includes('timeout')) {
      return 'The request timed out. Please try again.'
    }
    if (errorMsg.includes('invalid') || errorMsg.includes('not found')) {
      return 'There was an issue with your payment details. Please try again.'
    }
    return 'Please try again or contact support if the problem persists.'
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4">
            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center">
              <AlertTriangle className="w-8 h-8 text-orange-600" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-orange-800">
            Payment Error
          </CardTitle>
          <p className="text-gray-600">
            Something went wrong with your payment
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Error Details */}
          <div className="bg-orange-50 rounded-lg p-4 space-y-3">
            <div>
              <p className="text-sm text-gray-600 mb-2">Error Details</p>
              <p className="text-orange-700 font-medium break-words">
                {getErrorMessage()}
              </p>
              <p className="text-sm text-orange-600 mt-2">
                {getHelpText()}
              </p>
            </div>

            {orderTrackingId && (
              <div>
                <p className="text-sm text-gray-600">Order ID</p>
                <p className="font-mono text-sm bg-white px-3 py-2 rounded border break-all">
                  {orderTrackingId}
                </p>
              </div>
            )}

            <div className="flex justify-center">
              <Badge className="bg-orange-600">
                <AlertTriangle className="w-3 h-3 mr-1" />
                System Error
              </Badge>
            </div>
          </div>

          {/* Actions */}
          <div className="space-y-3">
            <Button className="w-full" onClick={() => window.history.back()}>
              <RefreshCw className="w-4 h-4 mr-2" />
              Try Again
            </Button>
            
            <Button variant="outline" className="w-full" asChild>
              <Link href="/dashboard/sales/new">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Sales
              </Link>
            </Button>

            <Button variant="ghost" className="w-full" asChild>
              <Link href="/dashboard">
                <Home className="w-4 h-4 mr-2" />
                Go to Dashboard
              </Link>
            </Button>
          </div>

          {/* Help Section */}
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-800">Troubleshooting</h4>
                <p className="text-sm text-blue-700 mt-1">
                  If this error continues to occur:
                </p>
                <ul className="text-sm text-blue-700 mt-2 space-y-1">
                  <li>• Refresh the page and try again</li>
                  <li>• Check your internet connection</li>
                  <li>• Clear your browser cache</li>
                  <li>• Try using a different browser</li>
                  <li>• Contact technical support</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Error Code */}
          {(error || orderTrackingId) && (
            <div className="text-center">
              <p className="text-xs text-gray-500">
                Error Reference: {orderTrackingId || new Date().getTime()}
              </p>
              <p className="text-xs text-gray-400 mt-1">
                Quote this reference when contacting support
              </p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function PaymentErrorPage({ searchParams }: PaymentErrorProps) {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-orange-600"></div>
      </div>
    }>
      <PaymentErrorContent searchParams={searchParams} />
    </Suspense>
  )
}