// FILE: src/app/payment/pending/page.tsx
// PAYMENT PENDING PAGE - FIXED

'use client'

import { Suspense, useEffect, useState } from 'react'
import { Clock, RefreshCw, ArrowLeft, CheckCircle, XCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import Link from 'next/link'
import { useRouter, useSearchParams } from 'next/navigation'

interface PaymentStatus {
  status: 'pending' | 'completed' | 'failed'
  message?: string
  confirmationCode?: string
}

function PaymentPendingContent() {
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>({ status: 'pending' })
  const [checking, setChecking] = useState(false)
  const [autoCheck, setAutoCheck] = useState(true)
  const router = useRouter()
  const searchParams = useSearchParams()
  
  const orderTrackingId = searchParams.get('orderTrackingId')
  const amount = searchParams.get('amount')
  const currency = searchParams.get('currency') || 'KES'

  const formatAmount = (amount: string, currency: string) => {
    const numAmount = parseFloat(amount || '0')
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: currency
    }).format(numAmount)
  }

  const checkPaymentStatus = async () => {
    if (!orderTrackingId) return

    setChecking(true)
    try {
      const response = await fetch(`/api/pesapal/status?orderTrackingId=${orderTrackingId}`)
      
      if (!response.ok) {
        throw new Error('Failed to check status')
      }

      const result = await response.json()
      const data = result.data

      if (data.payment_status_code === '1') {
        setPaymentStatus({ 
          status: 'completed', 
          confirmationCode: data.confirmation_code 
        })
        setAutoCheck(false)
        
        setTimeout(() => {
          router.push(`/payment/success?orderTrackingId=${orderTrackingId}&amount=${amount}&currency=${currency}&confirmationCode=${data.confirmation_code}`)
        }, 2000)
        
      } else if (data.payment_status_code === '2' || data.payment_status_code === '3') {
        setPaymentStatus({ 
          status: 'failed', 
          message: data.payment_status_description 
        })
        setAutoCheck(false)
        
        setTimeout(() => {
          router.push(`/payment/failed?orderTrackingId=${orderTrackingId}&message=${encodeURIComponent(data.payment_status_description)}&errorCode=${data.payment_status_code}`)
        }, 2000)
      }

    } catch (error) {
      console.error('Status check error:', error)
    } finally {
      setChecking(false)
    }
  }

  useEffect(() => {
    if (!autoCheck || !orderTrackingId) return

    const interval = setInterval(checkPaymentStatus, 5000)
    checkPaymentStatus()

    const timeout = setTimeout(() => {
      setAutoCheck(false)
      clearInterval(interval)
    }, 600000)

    return () => {
      clearInterval(interval)
      clearTimeout(timeout)
    }
  }, [autoCheck, orderTrackingId])

  const getStatusIcon = () => {
    switch (paymentStatus.status) {
      case 'completed':
        return <CheckCircle className="w-8 h-8 text-green-600" />
      case 'failed':
        return <XCircle className="w-8 h-8 text-red-600" />
      default:
        return <Clock className="w-8 h-8 text-blue-600 animate-pulse" />
    }
  }

  const getStatusColor = () => {
    switch (paymentStatus.status) {
      case 'completed':
        return 'text-green-800'
      case 'failed':
        return 'text-red-800'
      default:
        return 'text-blue-800'
    }
  }

  const getStatusTitle = () => {
    switch (paymentStatus.status) {
      case 'completed':
        return 'Payment Completed!'
      case 'failed':
        return 'Payment Failed'
      default:
        return 'Payment Pending'
    }
  }

  const getStatusMessage = () => {
    switch (paymentStatus.status) {
      case 'completed':
        return 'Your payment has been processed successfully'
      case 'failed':
        return paymentStatus.message || 'Payment could not be completed'
      default:
        return 'We\'re waiting for your payment to be confirmed'
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4">
            <div className={`w-16 h-16 ${
              paymentStatus.status === 'completed' ? 'bg-green-100' :
              paymentStatus.status === 'failed' ? 'bg-red-100' : 'bg-blue-100'
            } rounded-full flex items-center justify-center`}>
              {getStatusIcon()}
            </div>
          </div>
          <CardTitle className={`text-2xl font-bold ${getStatusColor()}`}>
            {getStatusTitle()}
          </CardTitle>
          <p className="text-gray-600">
            {getStatusMessage()}
          </p>
        </CardHeader>

        <CardContent className="space-y-6">
          <div className={`${
            paymentStatus.status === 'completed' ? 'bg-green-50' :
            paymentStatus.status === 'failed' ? 'bg-red-50' : 'bg-blue-50'
          } rounded-lg p-4 space-y-3`}>
            
            {amount && (
              <div className="text-center">
                <p className="text-sm text-gray-600">Amount</p>
                <p className="text-2xl font-bold">
                  {formatAmount(amount, currency)}
                </p>
              </div>
            )}

            {orderTrackingId && (
              <div>
                <p className="text-sm text-gray-600">Order ID</p>
                <p className="font-mono text-sm bg-white px-3 py-2 rounded border">
                  {orderTrackingId}
                </p>
              </div>
            )}

            {paymentStatus.confirmationCode && (
              <div>
                <p className="text-sm text-gray-600">Confirmation Code</p>
                <p className="font-mono text-sm bg-white px-3 py-2 rounded border">
                  {paymentStatus.confirmationCode}
                </p>
              </div>
            )}

            <div className="flex justify-center">
              <Badge className={
                paymentStatus.status === 'completed' ? 'bg-green-600' :
                paymentStatus.status === 'failed' ? 'bg-red-600' : 'bg-blue-600'
              }>
                {paymentStatus.status === 'completed' && <CheckCircle className="w-3 h-3 mr-1" />}
                {paymentStatus.status === 'failed' && <XCircle className="w-3 h-3 mr-1" />}
                {paymentStatus.status === 'pending' && <Clock className="w-3 h-3 mr-1" />}
                {paymentStatus.status === 'completed' ? 'Completed' :
                 paymentStatus.status === 'failed' ? 'Failed' : 'Pending'}
              </Badge>
            </div>
          </div>

          {paymentStatus.status === 'pending' && (
            <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
              <div className="text-center space-y-2">
                <Clock className="w-6 h-6 text-amber-600 mx-auto" />
                <h4 className="font-medium text-amber-800">Waiting for Payment</h4>
                <p className="text-sm text-amber-700">
                  Complete your payment in the payment window. This page will update automatically when payment is confirmed.
                </p>
                {autoCheck && (
                  <p className="text-xs text-amber-600">
                    Checking status every 5 seconds...
                  </p>
                )}
              </div>
            </div>
          )}

          <div className="space-y-3">
            {paymentStatus.status === 'pending' && (
              <Button 
                className="w-full" 
                onClick={checkPaymentStatus}
                disabled={checking}
              >
                {checking ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                    Checking Status...
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Check Status Now
                  </>
                )}
              </Button>
            )}

            {paymentStatus.status === 'completed' && (
              <Button className="w-full" asChild>
                <Link href="/dashboard/sales">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  View Sales
                </Link>
              </Button>
            )}

            {paymentStatus.status === 'failed' && (
              <Button className="w-full" onClick={() => window.history.back()}>
                <RefreshCw className="w-4 h-4 mr-2" />
                Try Again
              </Button>
            )}
            
            <Button variant="outline" className="w-full" asChild>
              <Link href="/dashboard">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Dashboard
              </Link>
            </Button>
          </div>

          {paymentStatus.status === 'pending' && (
            <div className="text-center text-sm text-gray-600">
              <p>Don't close this page. We'll redirect you automatically when payment is complete.</p>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}

export default function PaymentPendingPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    }>
      <PaymentPendingContent />
    </Suspense>
  )
}