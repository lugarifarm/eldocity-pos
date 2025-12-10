// FILE: src/components/sales/pesapal-payment-button.tsx
// PESAPAL PAYMENT BUTTON FOR MPESA AND CARD PAYMENTS ONLY

'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { CreditCard, Smartphone } from 'lucide-react'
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
  paymentType: 'mpesa' | 'card'
  onSuccess?: (data: any) => void
  onError?: (error: any) => void
  disabled?: boolean
  className?: string
  loading?: boolean
}

type PaymentStatus = 'idle' | 'creating' | 'redirecting'

export function PesapalPaymentButton({
  amount,
  currency = 'KES',
  description,
  customerName = 'Customer',
  customerEmail = 'eldocitypaintsandhardware@gmail.com',
  customerPhone = '254700000000',
  merchantReference,
  paymentType,
  onSuccess,
  onError,
  disabled = false,
  className = '',
  loading = false
}: PesapalPaymentButtonProps) {
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>('idle')
  const { createPayment } = usePesapalPayment()

  const handlePayment = async () => {
    if (disabled || loading || paymentStatus !== 'idle') return

    setPaymentStatus('creating')

    try {
      const paymentData = {
        amount,
        currency,
        description,
        merchantReference,
        customerName,
        customerEmail,
        customerPhone
      }

      console.log('Creating Pesapal payment:', paymentData)
      
      const response = await createPayment(paymentData)
      
      console.log('Pesapal response:', response)
      
      if (response && response.redirect_url) {
        setPaymentStatus('redirecting')
        
        if (onSuccess) {
          onSuccess(response)
        }
        
        // Small delay before redirect to show status
        setTimeout(() => {
          window.location.href = response.redirect_url
        }, 1000)
        
      } else {
        throw new Error('No redirect URL received from Pesapal')
      }
      
    } catch (error) {
      console.error('Pesapal payment error:', error)
      setPaymentStatus('idle')
      
      const errorMessage = error instanceof Error 
        ? error.message 
        : 'Payment setup failed'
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
            Redirecting to {paymentType === 'mpesa' ? 'M-Pesa' : 'Card'} payment...
          </>
        )
      default:
        return (
          <>
            {paymentType === 'mpesa' ? (
              <Smartphone className="h-4 w-4 mr-2" />
            ) : (
              <CreditCard className="h-4 w-4 mr-2" />
            )}
            Pay {formatCurrency(amount)} via {paymentType === 'mpesa' ? 'M-Pesa' : 'Card'}
          </>
        )
    }
  }

  const getButtonColor = () => {
    if (paymentType === 'mpesa') {
      return 'bg-green-600 hover:bg-green-700 text-white'
    }
    return 'bg-blue-600 hover:bg-blue-700 text-white'
  }

  const isLoading = loading || paymentStatus !== 'idle'

  return (
    <Button
      onClick={handlePayment}
      disabled={disabled || isLoading}
      className={`${getButtonColor()} ${className}`}
      size="lg"
    >
      {getButtonContent()}
    </Button>
  )
}