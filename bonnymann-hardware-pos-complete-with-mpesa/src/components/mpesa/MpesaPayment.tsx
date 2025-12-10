// FILE: src/components/mpesa/MpesaPayment.tsx
// COMPLETE MPESA PAYMENT COMPONENT - FIXED SYNTAX ERROR

'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { 
  Smartphone, 
  CreditCard, 
  CheckCircle, 
  XCircle, 
  Clock, 
  AlertCircle,
  Loader2,
  Phone
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { formatCurrency, validateKenyanPhone, formatKenyanPhone } from '@/lib/utils'

interface MpesaPaymentProps {
  amount: number
  reference: string
  description: string
  onSuccess: (receiptNumber: string) => void
  onError: (error: string) => void
  onCancel: () => void
}

interface PaymentStatus {
  status: 'idle' | 'initiating' | 'pending' | 'success' | 'failed' | 'cancelled'
  message: string
  receiptNumber?: string
  transactionId?: string
}

export function MpesaPayment({
  amount,
  reference,
  description,
  onSuccess,
  onError,
  onCancel
}: MpesaPaymentProps) {
  const [phoneNumber, setPhoneNumber] = useState('')
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>({
    status: 'idle',
    message: ''
  })
  const [isValidPhone, setIsValidPhone] = useState(false)
  const [countdown, setCountdown] = useState(0)

  useEffect(() => {
    setIsValidPhone(validateKenyanPhone(phoneNumber))
  }, [phoneNumber])

  useEffect(() => {
    let interval: NodeJS.Timeout
    
    if (countdown > 0) {
      interval = setInterval(() => {
        setCountdown(prev => prev - 1)
      }, 1000)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [countdown])

  const initiatePayment = async () => {
    if (!isValidPhone) {
      toast.error('Please enter a valid phone number')
      return
    }

    try {
      setPaymentStatus({
        status: 'initiating',
        message: 'Initiating M-Pesa payment...'
      })

      const formattedPhone = formatKenyanPhone(phoneNumber)
      
      // In a real implementation, this would call your M-Pesa API
      // For now, we'll simulate the process
      
      const response = await simulateMpesaSTKPush({
        phone: formattedPhone,
        amount,
        reference,
        description
      })

      if (response.success) {
        setPaymentStatus({
          status: 'pending',
          message: 'Payment request sent to your phone. Please check your M-Pesa menu and enter your PIN.',
          transactionId: response.transactionId
        })
        
        setCountdown(120) // 2 minutes timeout
        
        // Start polling for payment status
        pollPaymentStatus(response.transactionId!)
        
      } else {
        throw new Error(response.error || 'Failed to initiate payment')
      }

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Payment initiation failed'
      setPaymentStatus({
        status: 'failed',
        message: errorMessage
      })
      onError(errorMessage)
    }
  }

  const pollPaymentStatus = async (transactionId: string) => {
    let attempts = 0
    const maxAttempts = 24 // Poll for 2 minutes (5s intervals)
    
    const poll = async () => {
      try {
        attempts++
        
        // In a real implementation, this would check your backend API
        const status = await simulatePaymentStatusCheck(transactionId)
        
        if (status.completed) {
          if (status.success) {
            setPaymentStatus({
              status: 'success',
              message: 'Payment completed successfully!',
              receiptNumber: status.receiptNumber,
              transactionId
            })
            onSuccess(status.receiptNumber!)
          } else {
            setPaymentStatus({
              status: 'failed',
              message: status.error || 'Payment failed'
            })
            onError(status.error || 'Payment failed')
          }
          return
        }
        
        if (attempts >= maxAttempts) {
          setPaymentStatus({
            status: 'failed',
            message: 'Payment timeout. Please try again.'
          })
          onError('Payment timeout')
          return
        }
        
        // Continue polling
        setTimeout(poll, 5000)
        
      } catch (error) {
        setPaymentStatus({
          status: 'failed',
          message: 'Error checking payment status'
        })
        onError('Error checking payment status')
      }
    }
    
    // Start polling after a short delay
    setTimeout(poll, 3000)
  }

  const cancelPayment = () => {
    setPaymentStatus({
      status: 'cancelled',
      message: 'Payment cancelled by user'
    })
    setCountdown(0)
    onCancel()
  }

  const resetPayment = () => {
    setPaymentStatus({
      status: 'idle',
      message: ''
    })
    setCountdown(0)
  }

  const getStatusIcon = () => {
    switch (paymentStatus.status) {
      case 'initiating':
        return <Loader2 className="h-5 w-5 text-blue-500 animate-spin" />
      case 'pending':
        return <Clock className="h-5 w-5 text-yellow-500" />
      case 'success':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />
      case 'cancelled':
        return <AlertCircle className="h-5 w-5 text-gray-500" />
      default:
        return <Smartphone className="h-5 w-5 text-gray-500" />
    }
  }

  const getStatusColor = () => {
    switch (paymentStatus.status) {
      case 'initiating':
        return 'border-blue-200 bg-blue-50'
      case 'pending':
        return 'border-yellow-200 bg-yellow-50'
      case 'success':
        return 'border-green-200 bg-green-50'
      case 'failed':
        return 'border-red-200 bg-red-50'
      case 'cancelled':
        return 'border-gray-200 bg-gray-50'
      default:
        return 'border-gray-200 bg-white'
    }
  }

  return (
    <Card className="w-full max-w-md">
      <CardHeader>
        <CardTitle className="flex items-center">
          <Smartphone className="h-6 w-6 mr-2 text-green-600" />
          M-Pesa Payment
        </CardTitle>
      </CardHeader>
      
      <CardContent className="space-y-4">
        {/* Payment Amount */}
        <div className="text-center p-4 bg-gray-50 rounded-lg">
          <p className="text-sm text-gray-600">Amount to Pay</p>
          <p className="text-2xl font-bold text-gray-900">
            {formatCurrency(amount)}
          </p>
          <p className="text-xs text-gray-500 mt-1">
            Reference: {reference}
          </p>
        </div>

        {/* Phone Number Input */}
        {paymentStatus.status === 'idle' && (
          <div className="space-y-2">
            <Label htmlFor="phone">M-Pesa Phone Number</Label>
            <div className="relative">
              <Phone className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
              <Input
                id="phone"
                type="tel"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value)}
                placeholder="0700123456"
                className="pl-10"
              />
            </div>
            {phoneNumber && !isValidPhone && (
              <p className="text-xs text-red-500">
                Please enter a valid Kenyan phone number
              </p>
            )}
            {phoneNumber && isValidPhone && (
              <p className="text-xs text-green-500">
                ✓ Valid phone number
              </p>
            )}
          </div>
        )}

        {/* Payment Status */}
        {paymentStatus.status !== 'idle' && (
          <div className={`p-4 rounded-lg border-2 ${getStatusColor()}`}>
            <div className="flex items-center space-x-3">
              {getStatusIcon()}
              <div className="flex-1">
                <p className="text-sm font-medium">
                  {paymentStatus.message}
                </p>
                {paymentStatus.receiptNumber && (
                  <p className="text-xs text-gray-600 mt-1">
                    Receipt: {paymentStatus.receiptNumber}
                  </p>
                )}
                {countdown > 0 && (
                  <p className="text-xs text-gray-600 mt-1">
                    Timeout in: {Math.floor(countdown / 60)}:{(countdown % 60).toString().padStart(2, '0')}
                  </p>
                )}
              </div>
            </div>
          </div>
        )}

        {/* Action Buttons */}
        <div className="space-y-2">
          {paymentStatus.status === 'idle' && (
            <Button
              onClick={initiatePayment}
              disabled={!isValidPhone}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              <CreditCard className="h-4 w-4 mr-2" />
              Pay with M-Pesa
            </Button>
          )}

          {paymentStatus.status === 'pending' && (
            <Button
              onClick={cancelPayment}
              variant="outline"
              className="w-full"
            >
              Cancel Payment
            </Button>
          )}

          {(paymentStatus.status === 'failed' || paymentStatus.status === 'cancelled') && (
            <div className="space-y-2">
              <Button
                onClick={resetPayment}
                variant="outline"
                className="w-full"
              >
                Try Again
              </Button>
              <Button
                onClick={onCancel}
                variant="ghost"
                className="w-full"
              >
                Use Different Payment Method
              </Button>
            </div>
          )}

          {paymentStatus.status === 'success' && (
            <Button
              onClick={() => onSuccess(paymentStatus.receiptNumber!)}
              className="w-full bg-green-600 hover:bg-green-700"
            >
              <CheckCircle className="h-4 w-4 mr-2" />
              Continue
            </Button>
          )}
        </div>

        {/* Help Text */}
        <div className="text-xs text-gray-500 space-y-1">
          <p>• You will receive a prompt on your phone</p>
          <p>• Enter your M-Pesa PIN to complete payment</p>
          <p>• Keep your phone nearby during payment</p>
        </div>
      </CardContent>
    </Card>
  )
}

// Simulation functions - Replace with real M-Pesa API calls
async function simulateMpesaSTKPush(params: {
  phone: string
  amount: number
  reference: string
  description: string
}): Promise<{
  success: boolean
  transactionId?: string
  error?: string
}> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1500))
  
  // Simulate random success/failure for demo
  const success = Math.random() > 0.1 // 90% success rate
  
  if (success) {
    return {
      success: true,
      transactionId: `TXN${Date.now()}${Math.random().toString(36).substr(2, 4).toUpperCase()}`
    }
  } else {
    return {
      success: false,
      error: 'Payment request failed. Please try again.'
    }
  }
}

async function simulatePaymentStatusCheck(transactionId: string): Promise<{
  completed: boolean
  success?: boolean
  receiptNumber?: string
  error?: string
}> {
  // Simulate API delay
  await new Promise(resolve => setTimeout(resolve, 1000))
  
  // Simulate random completion
  const isCompleted = Math.random() > 0.7 // 30% chance of completion per check
  
  if (!isCompleted) {
    return { completed: false }
  }
  
  // If completed, simulate success/failure
  const isSuccessful = Math.random() > 0.15 // 85% success rate when completed
  
  if (isSuccessful) {
    return {
      completed: true,
      success: true,
      receiptNumber: `MP${Date.now().toString().slice(-8)}`
    }
  } else {
    return {
      completed: true,
      success: false,
      error: 'Payment was cancelled or failed on your phone'
    }
  }
}