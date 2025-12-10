// FILE: src/app/dashboard/customers/new/page.tsx
// FINAL FIX - CORRECTED TYPE INTERFACES

'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { User, Phone, Mail, MapPin, CreditCard, ArrowLeft, Loader2 } from 'lucide-react'
import { validateKenyanPhone, formatKenyanPhone, isValidEmail } from '@/lib/utils'

interface CustomerFormData {
  name: string
  phone: string
  email: string
  address: string
  creditLimit: number
}

// Separate interface for form errors (all strings)
interface FormErrors {
  name?: string
  phone?: string
  email?: string
  address?: string
  creditLimit?: string
}

export default function NewCustomerPage() {
  const [formData, setFormData] = useState<CustomerFormData>({
    name: '',
    phone: '',
    email: '',
    address: '',
    creditLimit: 0
  })
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<FormErrors>({})

  const router = useRouter()
  const supabase = createClient()

  const handleInputChange = (field: keyof CustomerFormData, value: string | number) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Clear error for this field when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: undefined }))
    }
  }

  const validateForm = (): boolean => {
    const newErrors: FormErrors = {}

    // Name validation
    if (!formData.name.trim()) {
      newErrors.name = 'Customer name is required'
    }

    // Phone validation (optional but must be valid if provided)
    if (formData.phone && !validateKenyanPhone(formData.phone)) {
      newErrors.phone = 'Please enter a valid Kenyan phone number'
    }

    // Email validation (optional but must be valid if provided)
    if (formData.email && !isValidEmail(formData.email)) {
      newErrors.email = 'Please enter a valid email address'
    }

    // Credit limit validation
    if (formData.creditLimit < 0) {
      newErrors.creditLimit = 'Credit limit cannot be negative'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!validateForm()) {
      toast.error('Please fix the form errors before submitting')
      return
    }

    setIsLoading(true)

    try {
      // Get tenant ID from environment
      const tenantId = process.env.NEXT_PUBLIC_TENANT_ID

      const customerData = {
        name: formData.name.trim(),
        phone: formData.phone ? formatKenyanPhone(formData.phone) : null,
        email: formData.email.trim() || null,
        address: formData.address.trim() || null,
        credit_limit: formData.creditLimit,
        current_credit: 0,
        is_active: true,
        ...(tenantId && { tenant_id: tenantId })
      }

      console.log('Creating customer with data:', customerData)

      const { data, error } = await (supabase as any)
        .from('customers')
        .insert([customerData])
        .select()
        .single()

      if (error) {
        console.error('Supabase error:', error)
        if (error.code === '23505') {
          toast.error('A customer with this phone number already exists')
        } else {
          toast.error(`Failed to create customer: ${error.message}`)
        }
        return
      }

      if (data) {
        console.log('✅ Customer created successfully:', data)
        toast.success(`Customer "${formData.name}" created successfully!`)
        router.push('/dashboard/customers')
      } else {
        console.warn('⚠️ No data returned but no error')
        toast.error('Something went wrong - no data returned')
      }

    } catch (err: any) {
      console.error('❌ Unexpected error:', err)
      toast.error('An unexpected error occurred. Please try again.')
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            onClick={() => router.back()}
            className="flex items-center"
          >
            <ArrowLeft className="h-4 w-4 mr-2" />
            Back
          </Button>
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Add New Customer</h1>
            <p className="text-gray-600">Register a new customer in your database</p>
          </div>
        </div>
      </div>

      <div className="max-w-2xl mx-auto p-6">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <User className="h-5 w-5 mr-2" />
              Customer Information
            </CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Customer Name */}
              <div className="space-y-2">
                <Label htmlFor="name" className="text-sm font-medium">
                  Customer Name *
                </Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="name"
                    type="text"
                    placeholder="Enter customer's full name"
                    value={formData.name}
                    onChange={(e) => handleInputChange('name', e.target.value)}
                    className={`pl-10 ${errors.name ? 'border-red-500' : ''}`}
                    disabled={isLoading}
                  />
                </div>
                {errors.name && (
                  <p className="text-sm text-red-600">{errors.name}</p>
                )}
              </div>

              {/* Phone Number */}
              <div className="space-y-2">
                <Label htmlFor="phone" className="text-sm font-medium">
                  Phone Number
                </Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="phone"
                    type="tel"
                    placeholder="e.g. 0700123456 or +254700123456"
                    value={formData.phone}
                    onChange={(e) => handleInputChange('phone', e.target.value)}
                    className={`pl-10 ${errors.phone ? 'border-red-500' : ''}`}
                    disabled={isLoading}
                  />
                </div>
                {errors.phone && (
                  <p className="text-sm text-red-600">{errors.phone}</p>
                )}
                <p className="text-xs text-gray-500">
                  Optional - Enter Kenyan phone number format
                </p>
              </div>

              {/* Email Address */}
              <div className="space-y-2">
                <Label htmlFor="email" className="text-sm font-medium">
                  Email Address
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="customer@example.com"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className={`pl-10 ${errors.email ? 'border-red-500' : ''}`}
                    disabled={isLoading}
                  />
                </div>
                {errors.email && (
                  <p className="text-sm text-red-600">{errors.email}</p>
                )}
                <p className="text-xs text-gray-500">
                  Optional - For sending invoices and receipts
                </p>
              </div>

              {/* Address */}
              <div className="space-y-2">
                <Label htmlFor="address" className="text-sm font-medium">
                  Address
                </Label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <textarea
                    id="address"
                    placeholder="Enter customer's address"
                    value={formData.address}
                    onChange={(e) => handleInputChange('address', e.target.value)}
                    className={`w-full pl-10 pt-3 pb-3 pr-3 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500 focus:border-brand-500 resize-none ${
                      errors.address ? 'border-red-500' : ''
                    }`}
                    rows={3}
                    disabled={isLoading}
                  />
                </div>
                {errors.address && (
                  <p className="text-sm text-red-600">{errors.address}</p>
                )}
                <p className="text-xs text-gray-500">
                  Optional - Physical or business address
                </p>
              </div>

              {/* Credit Limit */}
              <div className="space-y-2">
                <Label htmlFor="creditLimit" className="text-sm font-medium">
                  Credit Limit (KES)
                </Label>
                <div className="relative">
                  <CreditCard className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                  <Input
                    id="creditLimit"
                    type="number"
                    min="0"
                    step="100"
                    placeholder="0"
                    value={formData.creditLimit}
                    onChange={(e) => handleInputChange('creditLimit', Number(e.target.value))}
                    className={`pl-10 ${errors.creditLimit ? 'border-red-500' : ''}`}
                    disabled={isLoading}
                  />
                </div>
                {errors.creditLimit && (
                  <p className="text-sm text-red-600">{errors.creditLimit}</p>
                )}
                <p className="text-xs text-gray-500">
                  Maximum amount customer can owe (0 = cash only)
                </p>
              </div>

              {/* Form Actions */}
              <div className="flex justify-end space-x-4 pt-6 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => router.back()}
                  disabled={isLoading}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="bg-brand-600 hover:bg-brand-700"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      Creating Customer...
                    </>
                  ) : (
                    <>
                      <User className="h-4 w-4 mr-2" />
                      Create Customer
                    </>
                  )}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Help Card */}
        <Card className="mt-6 bg-blue-50 border-blue-200">
          <CardContent className="pt-6">
            <div className="flex items-start space-x-3">
              <div className="bg-blue-100 p-2 rounded-full">
                <User className="h-4 w-4 text-blue-600" />
              </div>
              <div>
                <h3 className="font-medium text-blue-900 mb-2">Customer Tips</h3>
                <ul className="text-sm text-blue-700 space-y-1">
                  <li>• Only customer name is required - other fields are optional</li>
                  <li>• Phone numbers help with M-Pesa payments and SMS notifications</li>
                  <li>• Credit limit allows customers to buy on credit terms</li>
                  <li>• You can always edit customer information later</li>
                </ul>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}