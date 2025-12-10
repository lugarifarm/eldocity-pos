// FILE: src/app/payment/failed/page.tsx
// PAYMENT FAILED PAGE

import { Suspense } from 'react'
import { XCircle, RefreshCw, ArrowLeft, AlertTriangle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'

interface PaymentFailedProps {
  searchParams: Promise<{
    orderTrackingId?: string
    message?: string
    errorCode?: string
  }>
}

async function PaymentFailedContent({ searchParams }: PaymentFailedProps) {
  const { orderTrackingId, message, errorCode } = await searchParams

  const getErrorMessage = (message?: string, errorCode?: string) => {
    if (message) return message
    if (errorCode) {
      switch (errorCode) {
        case '2':
          return 'Payment was declined by your bank or mobile money provider'
        case '3':
          return 'Payment was cancelled'
        default:
          return 'Payment could not be processed'
      }
    }
    return 'Payment failed for an unknown reason'
  }

  const getHelpText = (message?: string, errorCode?: string) => {
    if (message?.includes('cancelled')) {
      return 'You cancelled the payment process. You can try again when ready.'
    }
    if (errorCode === '2' || message?.includes('declined')) {
      return 'Please check your account balance or try a different payment method.'
    }
    return 'Please try again or contact support if the problem persists.'
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4">
            <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center">
              <XCircle className="w-8 h-8 text-red-600" />
            </div>
          </div>
          <CardTitle className="text-2xl font-bold text-red-800">
            Payment Failed
          </CardTitle>
          <p className="text-gray-600">
            We couldn't process your payment
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Error Details */}
          <div className="bg-red-50 rounded-lg p-4 space-y-3">
            <div>
              <p className="text-sm text-gray-600 mb-2">Error Details</p>
              <p className="text-red-700 font-medium">
                {getErrorMessage(message, errorCode)}
              </p>
              <p className="text-sm text-red-600 mt-2">
                {getHelpText(message, errorCode)}
              </p>
            </div>

            {orderTrackingId && (
              <div>
                <p className="text-sm text-gray-600">Order ID</p>
                <p className="font-mono text-sm bg-white px-3 py-2 rounded border">
                  {orderTrackingId}
                </p>
              </div>
            )}

            <div className="flex justify-center">
              <Badge variant="destructive">
                <XCircle className="w-3 h-3 mr-1" />
                Payment Failed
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
          </div>

          {/* Help Section */}
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-blue-600 mt-0.5" />
              <div>
                <h4 className="font-medium text-blue-800">Need Help?</h4>
                <p className="text-sm text-blue-700 mt-1">
                  If you continue having payment issues, please:
                </p>
                <ul className="text-sm text-blue-700 mt-2 space-y-1">
                  <li>• Check your account balance</li>
                  <li>• Ensure your card is not expired</li>
                  <li>• Try a different payment method</li>
                  <li>• Contact our support team</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Common Payment Methods */}
          <div className="text-center text-sm text-gray-600">
            <p className="mb-2">You can pay using:</p>
            <div className="flex justify-center gap-2">
              <Badge variant="secondary">M-Pesa</Badge>
              <Badge variant="secondary">Visa</Badge>
              <Badge variant="secondary">Mastercard</Badge>
              <Badge variant="secondary">Bank Transfer</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}

export default function PaymentFailedPage({ searchParams }: PaymentFailedProps) {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-red-600"></div>
      </div>
    }>
      <PaymentFailedContent searchParams={searchParams} />
    </Suspense>
  )
}