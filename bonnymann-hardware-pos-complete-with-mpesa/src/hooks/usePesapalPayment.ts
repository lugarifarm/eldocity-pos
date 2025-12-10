// FILE: src/hooks/usePesapalPayment.ts
// IMPROVED PESAPAL PAYMENT HOOK - FIXED AUTH

'use client'

import { useState, useCallback } from 'react'
import { toast } from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import type { CreateOrderRequest, CreateOrderResponse } from '@/types/pesapal'

interface UsePesapalPaymentReturn {
  loading: boolean
  paymentData: CreateOrderResponse | null
  createPayment: (orderData: CreateOrderRequest) => Promise<CreateOrderResponse>
  checkPaymentStatus: (orderTrackingId: string) => Promise<any>
}

export function usePesapalPayment(): UsePesapalPaymentReturn {
  const [loading, setLoading] = useState(false)
  const [paymentData, setPaymentData] = useState<CreateOrderResponse | null>(null)
  
  const supabase = createClient()

  const createPayment = useCallback(async (orderData: CreateOrderRequest): Promise<CreateOrderResponse> => {
    setLoading(true)
    
    try {
      console.log('Creating payment with data:', orderData)
      
      // Get auth token for API call
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      
      console.log('Auth token available:', !!token)
      
      // Prepare headers
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
      
      console.log('Making API call to create-order...')
      
      const response = await fetch('/api/pesapal/create-order', {
        method: 'POST',
        headers,
        body: JSON.stringify(orderData)
      })

      console.log('API response status:', response.status)
      
      if (!response.ok) {
        const errorText = await response.text()
        console.error('API error response:', errorText)
        throw new Error(`API Error: ${response.status} - ${errorText}`)
      }

      const result = await response.json()
      console.log('API success response:', result)
      
      // Log the exact structure we received
      console.log('Response structure check:', {
        hasRedirectUrl: !!result.redirect_url,
        hasOrderTrackingId: !!result.order_tracking_id,
        hasMerchantReference: !!result.merchant_reference,
        allKeys: Object.keys(result),
        fullResponse: result
      })
      
      if (!result.success) {
        throw new Error(result.error || 'Payment creation failed')
      }
      
      setPaymentData(result)
      return result
      
    } catch (error) {
      console.error('Payment creation error:', error)
      const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred'
      toast.error(`Payment setup failed: ${errorMessage}`)
      throw error
    } finally {
      setLoading(false)
    }
  }, [supabase])

  const checkPaymentStatus = useCallback(async (orderTrackingId: string) => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      const token = session?.access_token
      
      const headers: Record<string, string> = {
        'Content-Type': 'application/json'
      }
      
      if (token) {
        headers['Authorization'] = `Bearer ${token}`
      }
      
      const response = await fetch(`/api/pesapal/status?orderTrackingId=${orderTrackingId}`, {
        headers
      })

      if (!response.ok) {
        throw new Error('Failed to check payment status')
      }

      return await response.json()
    } catch (error) {
      console.error('Status check error:', error)
      throw error
    }
  }, [supabase])

  return {
    loading,
    paymentData,
    createPayment,
    checkPaymentStatus
  }
}