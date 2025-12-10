'use client'

import { useState, useEffect } from 'react'
import { Smartphone, Clock, CheckCircle, XCircle, AlertCircle, Loader2, RefreshCw } from 'lucide-react'

// Import from types directly to avoid circular imports
const TIMEOUT_SECONDS = 120
const MIN_AMOUNT = 1
const MAX_AMOUNT = 300000

interface PaymentRequest {
  amount: number
  phoneNumber: string
  accountReference: string
  transactionDesc: string
  saleId?: string
}

interface PaymentResponse {
  success: boolean
  message: string
  merchantRequestId?: string
  checkoutRequestId?: string
  customerMessage?: string
}

interface PaymentStatus {
  transactionId: string
  status: 'pending' | 'completed' | 'failed' | 'cancelled' | 'timeout'
  mpesaReceiptNumber?: string
  amount?: number
  phoneNumber?: string
  transactionDate?: string
  resultDesc?: string
}

interface MpesaPaymentProps {
  amount: number
  accountReference: string
  transactionDesc: string
  saleId?: string
  onSuccess: (transactionData: any) => void
  onError: (error: string) => void
  onCancel: () => void
  customerPhone?: string
}

export default function MpesaPayment({
  amount,
  accountReference,
  transactionDesc,
  saleId,
  onSuccess,
  onError,
  onCancel,
  customerPhone = ''
}: MpesaPaymentProps) {
  const [phoneNumber, setPhoneNumber] = useState(customerPhone)
  const [isProcessing, setIsProcessing] = useState(false)
  const [paymentStatus, setPaymentStatus] = useState<'idle' | 'initiating' | 'waiting' | 'completed' | 'failed' | 'cancelled'>('idle')
  const [checkoutRequestId, setCheckoutRequestId] = useState<string | null>(null)
  const [timer, setTimer] = useState(0)
  const [errorMessage, setErrorMessage] = useState('')
  const [customerMessage, setCustomerMessage] = useState('')

  useEffect(() => {
    let interval: NodeJS.Timeout
    
    if (paymentStatus === 'waiting' && timer > 0) {
      interval = setInterval(() => {
        setTimer(prev => {
          if (prev <= 1) {
            setPaymentStatus('failed')
            setErrorMessage('Payment request timed out. Please try again.')
            return 0
          }
          return prev - 1
        })
      }, 1000)
    }

    return () => {
      if (interval) clearInterval(interval)
    }
  }, [paymentStatus, timer])

  useEffect(() => {
    let pollInterval: NodeJS.Timeout

    if (paymentStatus === 'waiting' && checkoutRequestId) {
      pollInterval = setInterval(async () => {
        await checkPaymentStatus()
      }, 3000)
    }

    return () => {
      if (pollInterval) clearInterval(pollInterval)
    }
  }, [paymentStatus, checkoutRequestId])

  const formatPhoneNumber = (phone: string) => {
    const cleaned = phone.replace(/\D/g, '')
    
    if (cleaned.length < 9) {
      return { isValid: false, formatted: phone, error: 'Phone number too short' }
    }
    
    if (cleaned.length > 12) {
      return { isValid: false, formatted: phone, error: 'Phone number too long' }
    }
    
    let formatted: string
    
    if (cleaned.startsWith('254')) {
      formatted = cleaned
    } else if (cleaned.startsWith('0')) {
      formatted = '254' + cleaned.slice(1)
    } else if (cleaned.length === 9) {
      formatted = '254' + cleaned
    } else {
      return { isValid: false, formatted: phone, error: 'Invalid phone number format' }
    }
    
    const validPrefixes = ['2547', '2541', '2570']
    const prefix = formatted.slice(0, 4)
    
    if (!validPrefixes.includes(prefix)) {
      return { isValid: false, formatted: phone, error: 'Invalid Kenyan mobile number' }
    }
    
    return { isValid: true, formatted }
  }

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('en-KE', {
      style: 'currency',
      currency: 'KES',
      minimumFractionDigits: 0,
      maximumFractionDigits: 2
    }).format(amount)
  }

  const formatPhoneNumberInput = (value: string) => {
    const cleaned = value.replace(/\D/g, '')
    
    if (cleaned.length === 0) return ''
    if (cleaned.startsWith('254')) return '+' + cleaned
    if (cleaned.startsWith('0')) return '+254' + cleaned.slice(1)
    if (cleaned.length <= 9) return '+254' + cleaned
    
    return value
  }

  const validatePhoneNumber = () => {
    const validation = formatPhoneNumber(phoneNumber)
    if (!validation.isValid) {
      setErrorMessage(validation.error || 'Invalid phone number')
      return false
    }
    return true
  }

  const initiatePayment = async () => {
    if (!validatePhoneNumber()) return

    setIsProcessing(true)
    setPaymentStatus('initiating')
    setErrorMessage('')
    setCustomerMessage('')

    try {
      const paymentRequest: PaymentRequest = {
        amount,
        phoneNumber,
        accountReference,
        transactionDesc,
        saleId
      }

      const response = await fetch('/api/mpesa/stk-push', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(paymentRequest)
      })

      const data: PaymentResponse = await response.json()

      if (data.success && data.checkoutRequestId) {
        setCheckoutRequestId(data.checkoutRequestId)
        setCustomerMessage(data.customerMessage || 'Please check your phone for M-Pesa prompt')
        setPaymentStatus('waiting')
        setTimer(TIMEOUT_SECONDS)
      } else {
        setPaymentStatus('failed')
        setErrorMessage(data.message || 'Failed to initiate payment')
      }
    } catch (error) {
      console.error('Error initiating M-Pesa payment:', error)
      setPaymentStatus('failed')
      setErrorMessage('Network error. Please check your connection and try again.')
    } finally {
      setIsProcessing(false)
    }
  }

  const checkPaymentStatus = async () => {
    if (!checkoutRequestId) return

    try {
      const response = await fetch('/api/mpesa/status', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ checkoutRequestId })
      })

      const data: PaymentStatus = await response.json()

      if (data.status === 'completed') {
        setPaymentStatus('completed')
        setTimer(0)
        onSuccess({
          checkoutRequestId: data.transactionId,
          mpesaReceiptNumber: data.mpesaReceiptNumber,
          amount: data.amount,
          phoneNumber: data.phoneNumber,
          transactionDate: data.transactionDate
        })
      } else if (data.status === 'failed' || data.status === 'cancelled') {
        setPaymentStatus('failed')
        setTimer(0)
        setErrorMessage(data.resultDesc || 'Payment failed')
      }
    } catch (error) {
      console.error('Error checking payment status:', error)
    }
  }

  const retryPayment = () => {
    setPaymentStatus('idle')
    setCheckoutRequestId(null)
    setTimer(0)
    setErrorMessage('')
    setCustomerMessage('')
  }

  const cancelPayment = () => {
    setPaymentStatus('cancelled')
    setTimer(0)
    onCancel()
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  const renderPaymentForm = () => (
    <div className="space-y-6">
      <div className="text-center">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Smartphone className="w-8 h-8 text-green-600" />
        </div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Pay with M-Pesa</h3>
        <p className="text-gray-600">
          Amount: <span className="font-semibold text-green-600">{formatAmount(amount)}</span>
        </p>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-2">
          M-Pesa Phone Number
        </label>
        <div className="relative">
          <input
            type="tel"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(formatPhoneNumberInput(e.target.value))}
            placeholder="+254712345678"
            className="w-full p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-green-500 pl-10"
            maxLength={13}
          />
          <Smartphone className="w-5 h-5 text-gray-400 absolute left-3 top-3.5" />
        </div>
        <p className="text-xs text-gray-500 mt-1">
          Enter the phone number registered with M-Pesa
        </p>
      </div>

      {errorMessage && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-3">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-red-600" />
            <p className="text-red-700 text-sm">{errorMessage}</p>
          </div>
        </div>
      )}

      <div className="flex gap-3">
        <button
          onClick={cancelPayment}
          className="flex-1 px-4 py-3 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={initiatePayment}
          disabled={!phoneNumber || isProcessing}
          className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center justify-center gap-2"
        >
          {isProcessing ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              Initiating...
            </>
          ) : (
            'Pay Now'
          )}
        </button>
      </div>
    </div>
  )

  const renderWaitingScreen = () => (
    <div className="text-center space-y-6">
      <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <div className="relative">
          <Smartphone className="w-10 h-10 text-green-600" />
          <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 rounded-full animate-pulse"></div>
        </div>
      </div>

      <div>
        <h3 className="text-xl font-semibold text-gray-900 mb-2">Payment Request Sent</h3>
        <p className="text-gray-600 mb-4">{customerMessage}</p>
        
        <div className="flex items-center justify-center gap-2 text-lg font-mono">
          <Clock className="w-5 h-5 text-green-600" />
          <span className="text-green-600">{formatTime(timer)}</span>
        </div>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <h4 className="font-medium text-green-800 mb-2">Complete your payment:</h4>
        <ol className="text-sm text-green-700 space-y-1 list-decimal list-inside">
          <li>Check your phone for M-Pesa notification</li>
          <li>Enter your M-Pesa PIN</li>
          <li>Confirm the payment</li>
        </ol>
      </div>

      <div className="flex gap-3">
        <button
          onClick={cancelPayment}
          className="flex-1 px-4 py-3 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={checkPaymentStatus}
          className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Check Status
        </button>
      </div>
    </div>
  )

  const renderSuccessScreen = () => (
    <div className="text-center space-y-6">
      <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto">
        <CheckCircle className="w-10 h-10 text-green-600" />
      </div>

      <div>
        <h3 className="text-xl font-semibold text-green-600 mb-2">Payment Successful!</h3>
        <p className="text-gray-600">
          {formatAmount(amount)} has been received via M-Pesa
        </p>
      </div>

      <div className="bg-green-50 border border-green-200 rounded-lg p-4">
        <h4 className="font-medium text-green-800 mb-2">Payment Details:</h4>
        <div className="text-sm text-green-700 space-y-1">
          <div>Amount: {formatAmount(amount)}</div>
          <div>Phone: {phoneNumber}</div>
          <div>Reference: {accountReference}</div>
        </div>
      </div>
    </div>
  )

  const renderFailedScreen = () => (
    <div className="text-center space-y-6">
      <div className="w-20 h-20 bg-red-100 rounded-full flex items-center justify-center mx-auto">
        <XCircle className="w-10 h-10 text-red-600" />
      </div>

      <div>
        <h3 className="text-xl font-semibold text-red-600 mb-2">Payment Failed</h3>
        <p className="text-gray-600">{errorMessage}</p>
      </div>

      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <h4 className="font-medium text-red-800 mb-2">Common Issues:</h4>
        <ul className="text-sm text-red-700 space-y-1 list-disc list-inside">
          <li>Insufficient M-Pesa balance</li>
          <li>Invalid phone number</li>
          <li>Request timed out</li>
          <li>Transaction cancelled by user</li>
        </ul>
      </div>

      <div className="flex gap-3">
        <button
          onClick={cancelPayment}
          className="flex-1 px-4 py-3 text-gray-600 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
        >
          Cancel
        </button>
        <button
          onClick={retryPayment}
          className="flex-1 px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </button>
      </div>
    </div>
  )

  return (
    <div className="bg-white rounded-lg border p-6 max-w-md mx-auto">
      {paymentStatus === 'idle' && renderPaymentForm()}
      {(paymentStatus === 'initiating' || paymentStatus === 'waiting') && renderWaitingScreen()}
      {paymentStatus === 'completed' && renderSuccessScreen()}
      {(paymentStatus === 'failed' || paymentStatus === 'cancelled') && renderFailedScreen()}
    </div>
  )
}