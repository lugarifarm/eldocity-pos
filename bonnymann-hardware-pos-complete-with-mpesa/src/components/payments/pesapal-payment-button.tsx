// FILE: src/components/payments/pesapal-payment-button.tsx
// COMPLETE PESAPAL PAYMENT BUTTON COMPONENT - FIXED

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { CreditCard, Smartphone, DollarSign, Clock, CheckCircle } from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { usePesapalPayment } from '@/hooks/usePesapalPayment'
import { toast } from 'react-hot-toast'

interface PesapalPaymentButtonProps {
  amount: number
  currency?: string
  description: string
  customerName?: string
  customerEmail?: string
  customerPhone?: string
  merchantReference: string
  onSuccess?: (data: any) => void
  onError?: (error: any) => void
  onCancel?: () => void
  disabled?: boolean
  className?: string
}

export function PesapalPaymentButton({
  amount,
  currency = 'KES',
  description,
  customerName = 'Customer',
  customerEmail = 'eldocitypaintsandhardware@gmail.com',
  customerPhone = '254700000000',
  merchantReference,
  onSuccess,
  onError,
  onCancel,
  disabled = false,
  className = ''
}: PesapalPaymentButtonProps) {
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'creating' | 'redirecting' | 'checking'>('idle')
  
  const { loading, createPayment } = usePesapalPayment()

  const handlePayment = async () => {
    try {
      setPaymentStatus('creating')
      
      const paymentData = {
        amount,
        currency,
        description,
        merchantReference,
        customerName,
        customerEmail,
        customerPhone
      }

      console.log('Creating payment with data:', paymentData)
      
      const response = await createPayment(paymentData)
      
      // FIXED: Check response without .success property
      if (response && response.redirect_url) {
        setPaymentStatus('redirecting')
        
        if (onSuccess) {
          onSuccess(response)
        }
        
        window.location.href = response.redirect_url
      } else {
        throw new Error('Failed to create payment order')
      }
      
    } catch (error) {
      console.error('Payment error:', error)
      setPaymentStatus('idle')
      
      const errorMessage = error instanceof Error ? error.message : 'Payment setup failed'
      toast.error(errorMessage)
      
      if (onError) {
        onError(error)
      }
    }
  }

  const getButtonContent = () => {
    switch (paymentStatus) {
      case 'creating':
        return (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            Setting up payment...
          </>
        )
      case 'redirecting':
        return (
          <>
            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
            Redirecting to payment...
          </>
        )
      default:
        return (
          <>
            <CreditCard className="h-4 w-4 mr-2" />
            Pay {formatCurrency(amount)} via Digital Payment
          </>
        )
    }
  }

  const isLoading = loading || paymentStatus !== 'idle'

  return (
    <div className={`space-y-4 ${className}`}>
      <Card className="border-blue-200">
        <CardHeader className="pb-3">
          <CardTitle className="text-lg flex items-center">
            <CreditCard className="h-5 w-5 mr-2 text-blue-600" />
            Digital Payment Options
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="flex items-center space-x-2 p-3 bg-green-50 rounded-lg">
              <Smartphone className="h-5 w-5 text-green-600" />
              <div>
                <p className="font-medium text-sm">M-Pesa</p>
                <p className="text-xs text-gray-600">Mobile Money</p>
              </div>
            </div>
            
            <div className="flex items-center space-x-2 p-3 bg-blue-50 rounded-lg">
              <CreditCard className="h-5 w-5 text-blue-600" />
              <div>
                <p className="font-medium text-sm">Cards</p>
                <p className="text-xs text-gray-600">Visa, Mastercard</p>
              </div>
            </div>
          </div>
          
          <div className="bg-gray-50 p-3 rounded-lg mb-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600">Amount to Pay:</span>
              <span className="font-bold text-lg text-green-600">
                {formatCurrency(amount)}
              </span>
            </div>
            <div className="flex justify-between items-center mt-1">
              <span className="text-xs text-gray-500">Currency:</span>
              <Badge variant="outline">{currency}</Badge>
            </div>
          </div>
          
          <Button
            onClick={handlePayment}
            disabled={disabled || isLoading}
            className="w-full bg-blue-600 hover:bg-blue-700 text-white"
            size="lg"
          >
            {getButtonContent()}
          </Button>
          
          {paymentStatus === 'creating' && (
            <div className="mt-3 p-3 bg-blue-50 rounded-lg">
              <div className="flex items-center text-blue-800">
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-600 mr-2"></div>
                <span className="text-sm">Creating secure payment link...</span>
              </div>
            </div>
          )}
          
          {paymentStatus === 'redirecting' && (
            <div className="mt-3 p-3 bg-green-50 rounded-lg">
              <div className="flex items-center text-green-800">
                <CheckCircle className="h-4 w-4 mr-2" />
                <span className="text-sm">Payment link created! Redirecting...</span>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
      
      <div className="text-center">
        <p className="text-xs text-gray-500">
          🔒 Payments processed securely through Pesapal
        </p>
      </div>
    </div>
  )
}
