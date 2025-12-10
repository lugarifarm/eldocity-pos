'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { 
  Receipt, 
  Save, 
  X, 
  Upload, 
  Calendar,
  DollarSign,
  FileText,
  Building,
  CreditCard,
  Smartphone,
  AlertTriangle,
  CheckCircle,
  Camera,
  Hash,
  Users,
  Plus
} from 'lucide-react'
import { formatCurrency } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { QuickAddSupplier } from '@/components/inventory/QuickAddSupplier'
import { toast } from 'react-hot-toast'

// Expense categories with descriptions
const expenseCategories = [
  { 
    id: 'rent-utilities', 
    name: 'Rent & Utilities', 
    description: 'Office rent, electricity, water, internet',
    examples: 'Office rent, electricity bills, internet charges'
  },
  { 
    id: 'transportation', 
    name: 'Transportation', 
    description: 'Fuel, vehicle maintenance, delivery costs',
    examples: 'Fuel, vehicle repairs, delivery charges'
  },
  { 
    id: 'marketing', 
    name: 'Marketing & Advertising', 
    description: 'Promotional materials, advertisements',
    examples: 'Banners, radio ads, social media promotion'
  },
  { 
    id: 'office-supplies', 
    name: 'Office Supplies', 
    description: 'Stationery, equipment, software',
    examples: 'Paper, pens, computer equipment'
  },
  { 
    id: 'meals-entertainment', 
    name: 'Meals & Entertainment', 
    description: 'Business meals, client entertainment',
    examples: 'Client lunches, team meals, business events'
  },
  { 
    id: 'maintenance', 
    name: 'Maintenance & Repairs', 
    description: 'Equipment maintenance, building repairs',
    examples: 'Computer repairs, building maintenance'
  },
  { 
    id: 'banking-fees', 
    name: 'Banking & Fees', 
    description: 'Bank charges, transaction fees',
    examples: 'Account fees, transfer charges'
  },
  { 
    id: 'insurance', 
    name: 'Insurance', 
    description: 'Business insurance premiums',
    examples: 'General liability, vehicle insurance'
  },
  { 
    id: 'training', 
    name: 'Training & Development', 
    description: 'Staff training, professional development',
    examples: 'Training courses, seminars, certifications'
  },
  { 
    id: 'legal-professional', 
    name: 'Legal & Professional Services', 
    description: 'Legal fees, accounting services',
    examples: 'Lawyer fees, audit costs, consultancy'
  },
  { 
    id: 'travel', 
    name: 'Travel & Accommodation', 
    description: 'Business travel expenses',
    examples: 'Hotel stays, flight tickets, per diem'
  },
  { 
    id: 'other', 
    name: 'Other Expenses', 
    description: 'Miscellaneous business expenses',
    examples: 'Miscellaneous operational costs'
  }
]

// Payment methods
const paymentMethods = [
  { id: 'cash', name: 'Cash', description: 'Cash payment' },
  { id: 'mpesa', name: 'M-Pesa', description: 'Mobile money payment' },
  { id: 'card', name: 'Debit/Credit Card', description: 'Bank card payment' },
  { id: 'bank', name: 'Bank Transfer', description: 'Direct bank transfer' },
  { id: 'cheque', name: 'Cheque', description: 'Cheque payment' }
]

// Common vendors for quick selection
const commonVendors = [
  'Kenya Power & Lighting',
  'Safaricom Business',
  'KCB Bank',
  'Equity Bank',
  'Total Petrol Station',
  'Shell Kenya',
  'Java House',
  'Text Book Centre',
  'Nakumatt Supermarket',
  'Quickmart Supermarket'
]

interface ExpenseFormData {
  description: string
  amount: number
  category: string
  vendor: string
  paymentMethod: string
  reference: string
  receiptNumber: string
  date: string
  receiptImage: string
  notes: string
  isRecurring: boolean
  recurringFrequency: string
  tags: string
}

export default function AddExpensePage() {
  const router = useRouter()
  const [isLoading, setIsLoading] = useState(false)
  const [errors, setErrors] = useState<Record<string, string>>({})
  const [showAdvanced, setShowAdvanced] = useState(false)
  const [suppliers, setSuppliers] = useState<Array<{ id: string; name: string }>>([])
  const [showSupplierModal, setShowSupplierModal] = useState(false)
  const [vendorInputType, setVendorInputType] = useState<'select' | 'text'>('select')
  const supabase = createClient()
  
  const [formData, setFormData] = useState<ExpenseFormData>({
    description: '',
    amount: 0,
    category: '',
    vendor: '',
    paymentMethod: 'cash',
    reference: '',
    receiptNumber: '',
    date: new Date().toISOString().split('T')[0],
    receiptImage: '',
    notes: '',
    isRecurring: false,
    recurringFrequency: 'monthly',
    tags: ''
  })

  // Load suppliers from database
  useEffect(() => {
    loadSuppliers()
  }, [])

  const loadSuppliers = async () => {
    try {
      const tenantId = await getUserTenantId()
      if (!tenantId) return

      const { data, error } = await supabase
        .from('suppliers')
        .select('id, name')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .order('name')

      if (error) {
        console.error('Error loading suppliers:', error)
        return
      }

      setSuppliers(data || [])
    } catch (error) {
      console.error('Error loading suppliers:', error)
    }
  }

  const handleSupplierAdded = (supplierId: string) => {
    // Reload suppliers to include the new one
    loadSuppliers().then(() => {
      // Find the newly added supplier and set it as selected
      supabase
        .from('suppliers')
        .select('id, name')
        .eq('id', supplierId)
        .single()
        .then(({ data }) => {
          if (data) {
            handleInputChange('vendor', data.name)
            setVendorInputType('select')
          }
        })
    })
  }

  // Handle input changes
  const handleInputChange = (field: keyof ExpenseFormData, value: string | number | boolean) => {
    setFormData(prev => ({ ...prev, [field]: value }))
    
    // Clear error when user starts typing
    if (errors[field]) {
      setErrors(prev => ({ ...prev, [field]: '' }))
    }
  }

  // Auto-suggest description based on category
  const handleCategoryChange = (categoryId: string) => {
    const category = expenseCategories.find(c => c.id === categoryId)
    handleInputChange('category', categoryId)
    
    // Auto-suggest description if empty
    if (!formData.description && category) {
      const suggestions = {
        'rent-utilities': 'Monthly office rent',
        'transportation': 'Fuel for delivery vehicle',
        'marketing': 'Marketing materials',
        'office-supplies': 'Office supplies purchase',
        'meals-entertainment': 'Business meal',
        'maintenance': 'Equipment maintenance',
        'banking-fees': 'Bank charges',
        'insurance': 'Insurance premium',
        'training': 'Staff training',
        'legal-professional': 'Professional services',
        'travel': 'Business travel',
        'other': 'Business expense'
      }
      
      const suggestion = suggestions[categoryId as keyof typeof suggestions]
      if (suggestion) {
        handleInputChange('description', suggestion)
      }
    }
  }

  // Generate reference number
  const generateReference = () => {
    const prefix = formData.category ? formData.category.substring(0, 3).toUpperCase() : 'EXP'
    const timestamp = Date.now().toString().slice(-6)
    const reference = `${prefix}-${timestamp}`
    handleInputChange('reference', reference)
  }

  // Validate form
  const validateForm = (): boolean => {
    const newErrors: Record<string, string> = {}

    if (!formData.description.trim()) {
      newErrors.description = 'Expense description is required'
    } else if (formData.description.length < 5) {
      newErrors.description = 'Description must be at least 5 characters'
    }

    if (!formData.amount || formData.amount <= 0) {
      newErrors.amount = 'Amount must be greater than 0'
    } else if (formData.amount > 10000000) {
      newErrors.amount = 'Amount seems too large. Please verify.'
    }

    if (!formData.category) {
      newErrors.category = 'Please select an expense category'
    }

    if (!formData.vendor.trim()) {
      newErrors.vendor = 'Vendor/supplier name is required'
    }

    if (!formData.date) {
      newErrors.date = 'Expense date is required'
    } else {
      const expenseDate = new Date(formData.date)
      const today = new Date()
      const oneYearAgo = new Date()
      oneYearAgo.setFullYear(today.getFullYear() - 1)
      
      if (expenseDate > today) {
        newErrors.date = 'Expense date cannot be in the future'
      } else if (expenseDate < oneYearAgo) {
        newErrors.date = 'Expense date cannot be more than 1 year ago'
      }
    }

    if (formData.receiptImage && !isValidUrl(formData.receiptImage)) {
      newErrors.receiptImage = 'Please enter a valid image URL'
    }

    setErrors(newErrors)
    return Object.keys(newErrors).length === 0
  }

  // URL validation helper
  const isValidUrl = (url: string): boolean => {
    try {
      new URL(url)
      return true
    } catch {
      return false
    }
  }

  // Handle form submission
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (!validateForm()) {
      const firstError = Object.values(errors)[0]
      toast.error(`Please fix the following error: ${firstError}`)
      return
    }

    setIsLoading(true)

    try {
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant. Please log in again.')
        setIsLoading(false)
        return
      }

      // Map form data to database schema
      // Database fields: id, description, amount, category, payment_method, reference, tenant_id, created_at, updated_at
      const expenseData: any = {
        description: formData.description.trim(),
        amount: formData.amount,
        category: formData.category,
        payment_method: formData.paymentMethod,
        reference: formData.reference.trim() || null,
        tenant_id: tenantId // CRITICAL: Always include tenant_id
        // Note: vendor, receiptNumber, date, notes, receiptImage are not in current schema
        // These can be added to schema later or stored in description/reference
      }

      // If vendor is provided, include it in description or reference
      if (formData.vendor.trim()) {
        // Append vendor to description if not already there
        if (!expenseData.description.toLowerCase().includes(formData.vendor.toLowerCase())) {
          expenseData.description = `${expenseData.description} - ${formData.vendor}`
        }
      }

      // If receipt number is provided, include it in reference
      if (formData.receiptNumber.trim() && !expenseData.reference) {
        expenseData.reference = formData.receiptNumber.trim()
      }

      console.log('Saving expense with data:', expenseData)

      const { data, error } = await supabase
        .from('expenses')
        .insert([expenseData])
        .select()
        .single()

      if (error) {
        console.error('Expense creation error:', error)
        toast.error(`Failed to create expense: ${error.message}`)
        setIsLoading(false)
        return
      }

      if (data) {
        toast.success('Expense added successfully!')
        router.push('/dashboard/expenses')
      }
      
    } catch (error: any) {
      console.error('Error adding expense:', error)
      toast.error(`Failed to add expense: ${error.message || 'Please try again.'}`)
    } finally {
      setIsLoading(false)
    }
  }

  // Get selected category details
  const selectedCategory = expenseCategories.find(c => c.id === formData.category)
  const selectedPaymentMethod = paymentMethods.find(p => p.id === formData.paymentMethod)

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 flex items-center">
                <Receipt className="h-8 w-8 mr-3 text-brand-600" />
                Add New Expense
              </h1>
              <p className="text-gray-600 mt-2">
                Record a new business expense
              </p>
            </div>
            <div className="flex space-x-3">
              <Button
                type="button"
                onClick={() => setShowAdvanced(!showAdvanced)}
                variant="outline"
                className="flex items-center"
              >
                {showAdvanced ? 'Simple View' : 'Advanced Options'}
              </Button>
              <Button
                onClick={() => router.back()}
                variant="outline"
                className="flex items-center"
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
            </div>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="space-y-8">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {/* Main Expense Information */}
            <div className="lg:col-span-2 space-y-6">
              {/* Basic Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <FileText className="h-5 w-5 mr-2" />
                    Expense Details
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="description">Expense Description *</Label>
                    <Input
                      id="description"
                      placeholder="e.g. Office rent for January 2024"
                      value={formData.description}
                      onChange={(e) => handleInputChange('description', e.target.value)}
                      className={errors.description ? 'border-red-500' : ''}
                    />
                    {errors.description && (
                      <p className="text-red-500 text-sm mt-1">{errors.description}</p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="amount">Amount (KES) *</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          id="amount"
                          type="number"
                          min="0.01"
                          step="0.01"
                          placeholder="0.00"
                          value={formData.amount || ''}
                          onChange={(e) => handleInputChange('amount', parseFloat(e.target.value) || 0)}
                          className={`pl-10 ${errors.amount ? 'border-red-500' : ''}`}
                        />
                      </div>
                      {errors.amount && (
                        <p className="text-red-500 text-sm mt-1">{errors.amount}</p>
                      )}
                    </div>

                    <div>
                      <Label htmlFor="date">Expense Date *</Label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                        <Input
                          id="date"
                          type="date"
                          value={formData.date}
                          onChange={(e) => handleInputChange('date', e.target.value)}
                          className={`pl-10 ${errors.date ? 'border-red-500' : ''}`}
                          max={new Date().toISOString().split('T')[0]}
                        />
                      </div>
                      {errors.date && (
                        <p className="text-red-500 text-sm mt-1">{errors.date}</p>
                      )}
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="category">Expense Category *</Label>
                    <select
                      id="category"
                      value={formData.category}
                      onChange={(e) => handleCategoryChange(e.target.value)}
                      className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                        errors.category ? 'border-red-500' : ''
                      }`}
                    >
                      <option value="">Select Category</option>
                      {expenseCategories.map(category => (
                        <option key={category.id} value={category.id}>
                          {category.name}
                        </option>
                      ))}
                    </select>
                    {errors.category && (
                      <p className="text-red-500 text-sm mt-1">{errors.category}</p>
                    )}
                    {selectedCategory && (
                      <p className="text-xs text-gray-500 mt-1">
                        {selectedCategory.description}
                      </p>
                    )}
                  </div>

                  <div>
                    <Label htmlFor="vendor">Vendor/Supplier *</Label>
                    <div className="flex space-x-2">
                      {vendorInputType === 'select' ? (
                        <select
                          id="vendor"
                          value={formData.vendor}
                          onChange={(e) => {
                            const value = e.target.value
                            if (value === '__add_new__') {
                              setShowSupplierModal(true)
                            } else if (value === '__custom__') {
                              setVendorInputType('text')
                              handleInputChange('vendor', '')
                            } else {
                              handleInputChange('vendor', value)
                            }
                          }}
                          className={`flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                            errors.vendor ? 'border-red-500' : ''
                          }`}
                        >
                          <option value="">Select a supplier or add new...</option>
                          {suppliers.map(supplier => (
                            <option key={supplier.id} value={supplier.name}>
                              {supplier.name}
                            </option>
                          ))}
                          <option value="__add_new__">+ Add New Supplier</option>
                          <option value="__custom__">+ Enter Custom Vendor</option>
                        </select>
                      ) : (
                        <div className="flex-1 flex space-x-2">
                          <Input
                            id="vendor"
                            placeholder="e.g. Kenya Power & Lighting"
                            value={formData.vendor}
                            onChange={(e) => handleInputChange('vendor', e.target.value)}
                            className={errors.vendor ? 'border-red-500' : ''}
                            list="vendors"
                          />
                          <datalist id="vendors">
                            {commonVendors.map(vendor => (
                              <option key={vendor} value={vendor} />
                            ))}
                          </datalist>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => {
                              setVendorInputType('select')
                              if (!suppliers.some(s => s.name === formData.vendor)) {
                                handleInputChange('vendor', '')
                              }
                            }}
                            title="Switch to supplier list"
                          >
                            <Building className="h-4 w-4" />
                          </Button>
                        </div>
                      )}
                      {vendorInputType === 'select' && (
                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setShowSupplierModal(true)}
                          title="Add new supplier"
                        >
                          <Plus className="h-4 w-4" />
                        </Button>
                      )}
                    </div>
                    {errors.vendor && (
                      <p className="text-red-500 text-sm mt-1">{errors.vendor}</p>
                    )}
                    <p className="text-xs text-gray-500 mt-1">
                      {vendorInputType === 'select' 
                        ? 'Select from your suppliers or add a new one'
                        : 'Enter a custom vendor name or switch to supplier list'}
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Payment Information */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <CreditCard className="h-5 w-5 mr-2" />
                    Payment Information
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="paymentMethod">Payment Method</Label>
                    <select
                      id="paymentMethod"
                      value={formData.paymentMethod}
                      onChange={(e) => handleInputChange('paymentMethod', e.target.value)}
                      className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {paymentMethods.map(method => (
                        <option key={method.id} value={method.id}>
                          {method.name}
                        </option>
                      ))}
                    </select>
                    {selectedPaymentMethod && (
                      <p className="text-xs text-gray-500 mt-1">
                        {selectedPaymentMethod.description}
                      </p>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="reference">Reference Number</Label>
                      <div className="flex space-x-2">
                        <Input
                          id="reference"
                          placeholder="e.g. REF-123456"
                          value={formData.reference}
                          onChange={(e) => handleInputChange('reference', e.target.value)}
                        />
                        <Button
                          type="button"
                          onClick={generateReference}
                          variant="outline"
                          size="sm"
                          title="Generate reference"
                        >
                          <Hash className="h-4 w-4" />
                        </Button>
                      </div>
                      <p className="text-xs text-gray-500 mt-1">
                        Internal reference for tracking
                      </p>
                    </div>

                    <div>
                      <Label htmlFor="receiptNumber">Receipt Number</Label>
                      <Input
                        id="receiptNumber"
                        placeholder="e.g. RCT-789456"
                        value={formData.receiptNumber}
                        onChange={(e) => handleInputChange('receiptNumber', e.target.value)}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Number from vendor receipt
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Receipt Upload */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Camera className="h-5 w-5 mr-2" />
                    Receipt Attachment
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
                    {formData.receiptImage ? (
                      <div className="space-y-3">
                        <img
                          src={formData.receiptImage}
                          alt="Receipt preview"
                          className="w-full h-40 object-cover rounded-lg"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement
                            target.src = '/api/placeholder/400/300'
                          }}
                        />
                        <Button
                          type="button"
                          onClick={() => handleInputChange('receiptImage', '')}
                          variant="outline"
                          size="sm"
                          className="w-full"
                        >
                          Remove Receipt
                        </Button>
                      </div>
                    ) : (
                      <div className="space-y-3">
                        <div className="flex flex-col items-center">
                          <Upload className="h-12 w-12 text-gray-400 mb-2" />
                          <Camera className="h-6 w-6 text-gray-300" />
                        </div>
                        <div>
                          <p className="text-sm text-gray-600 font-medium">
                            Upload Receipt Image
                          </p>
                          <p className="text-xs text-gray-500">
                            Take a photo or upload receipt
                          </p>
                        </div>
                        <Input
                          type="url"
                          placeholder="https://example.com/receipt.jpg"
                          value={formData.receiptImage}
                          onChange={(e) => handleInputChange('receiptImage', e.target.value)}
                          className={`mt-3 ${errors.receiptImage ? 'border-red-500' : ''}`}
                        />
                        {errors.receiptImage && (
                          <p className="text-red-500 text-xs mt-1">{errors.receiptImage}</p>
                        )}
                        <p className="text-xs text-gray-400">
                          Supported: JPG, PNG, PDF
                        </p>
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Advanced Options */}
              {showAdvanced && (
                <Card>
                  <CardHeader>
                    <CardTitle>Additional Information</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div>
                      <Label htmlFor="notes">Notes</Label>
                      <textarea
                        id="notes"
                        placeholder="Additional notes about this expense..."
                        value={formData.notes}
                        onChange={(e) => handleInputChange('notes', e.target.value)}
                        className="flex min-h-[80px] w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
                        rows={3}
                      />
                    </div>

                    <div>
                      <Label htmlFor="tags">Tags</Label>
                      <Input
                        id="tags"
                        placeholder="e.g. monthly, urgent, tax-deductible"
                        value={formData.tags}
                        onChange={(e) => handleInputChange('tags', e.target.value)}
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Separate tags with commas
                      </p>
                    </div>

                    <div className="space-y-3">
                      <div className="flex items-center space-x-2">
                        <input
                          type="checkbox"
                          id="isRecurring"
                          checked={formData.isRecurring}
                          onChange={(e) => handleInputChange('isRecurring', e.target.checked)}
                          className="rounded border-gray-300"
                        />
                        <Label htmlFor="isRecurring">Recurring Expense</Label>
                      </div>

                      {formData.isRecurring && (
                        <div>
                          <Label htmlFor="recurringFrequency">Frequency</Label>
                          <select
                            id="recurringFrequency"
                            value={formData.recurringFrequency}
                            onChange={(e) => handleInputChange('recurringFrequency', e.target.value)}
                            className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                          >
                            <option value="weekly">Weekly</option>
                            <option value="monthly">Monthly</option>
                            <option value="quarterly">Quarterly</option>
                            <option value="annually">Annually</option>
                          </select>
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>

            {/* Sidebar */}
            <div className="lg:col-span-1 space-y-6">
              {/* Expense Summary */}
              <Card className="bg-red-50 border-red-200">
                <CardHeader>
                  <CardTitle className="text-red-800 text-sm">Expense Summary</CardTitle>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-red-700">
                      {formatCurrency(formData.amount)}
                    </div>
                    <div className="text-sm text-red-600">
                      {selectedCategory?.name || 'Select Category'}
                    </div>
                  </div>

                  {formData.vendor && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-red-600">Vendor:</span>
                      <span className="text-red-800 truncate">{formData.vendor}</span>
                    </div>
                  )}

                  {formData.date && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-red-600">Date:</span>
                      <span className="text-red-800">
                        {new Date(formData.date).toLocaleDateString()}
                      </span>
                    </div>
                  )}

                  {formData.paymentMethod && (
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-red-600">Payment:</span>
                      <span className="text-red-800">
                        {paymentMethods.find(p => p.id === formData.paymentMethod)?.name}
                      </span>
                    </div>
                  )}

                  {formData.reference && (
                    <div className="flex justify-between items-center text-sm border-t border-red-200 pt-2">
                      <span className="text-red-600">Reference:</span>
                      <span className="text-red-800 font-mono text-xs">
                        {formData.reference}
                      </span>
                    </div>
                  )}
                </CardContent>
              </Card>

              {/* Action Buttons */}
              <Card>
                <CardContent className="pt-6">
                  <div className="space-y-3">
                    <Button
                      type="submit"
                      className="w-full bg-brand-600 hover:bg-brand-700 text-white font-medium py-3"
                      disabled={isLoading}
                    >
                      {isLoading ? (
                        <>
                          <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                          Recording Expense...
                        </>
                      ) : (
                        <>
                          <Save className="h-4 w-4 mr-2" />
                          Record Expense
                        </>
                      )}
                    </Button>
                    
                    <Button
                      type="button"
                      onClick={() => router.back()}
                      variant="outline"
                      className="w-full py-3"
                      disabled={isLoading}
                    >
                      <X className="h-4 w-4 mr-2" />
                      Cancel
                    </Button>

                    {showAdvanced && (
                      <Button
                        type="button"
                        onClick={() => {
                          setFormData({
                            description: '',
                            amount: 0,
                            category: '',
                            vendor: '',
                            paymentMethod: 'cash',
                            reference: '',
                            receiptNumber: '',
                            date: new Date().toISOString().split('T')[0],
                            receiptImage: '',
                            notes: '',
                            isRecurring: false,
                            recurringFrequency: 'monthly',
                            tags: ''
                          })
                          setErrors({})
                        }}
                        variant="ghost"
                        className="w-full text-gray-500 hover:text-gray-700"
                        disabled={isLoading}
                      >
                        Clear All Fields
                      </Button>
                    )}
                  </div>

                  {/* Form Progress */}
                  <div className="mt-4 pt-4 border-t border-gray-200">
                    <div className="text-xs text-gray-500 mb-2">Form Completion</div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div 
                        className="bg-brand-600 h-2 rounded-full transition-all duration-300"
                        style={{
                          width: `${Math.min(100, (
                            (formData.description ? 25 : 0) +
                            (formData.amount > 0 ? 25 : 0) +
                            (formData.category ? 25 : 0) +
                            (formData.vendor ? 25 : 0)
                          ))}%`
                        }}
                      ></div>
                    </div>
                    <div className="text-xs text-gray-400 mt-1">
                      {formData.description && formData.amount > 0 && formData.category && formData.vendor
                        ? 'Ready to submit!'
                        : 'Fill required fields to continue'
                      }
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Expense Tips */}
              <Card className="bg-amber-50 border-amber-200">
                <CardHeader>
                  <CardTitle className="text-amber-800 text-sm flex items-center">
                    <AlertTriangle className="h-4 w-4 mr-2" />
                    Expense Tips
                  </CardTitle>
                </CardHeader>
                <CardContent className="text-sm text-amber-700 space-y-2">
                  <div>• Always keep original receipts</div>
                  <div>• Categorize expenses properly for taxes</div>
                  <div>• Record expenses promptly</div>
                  <div>• Use descriptive expense descriptions</div>
                  <div>• Set up recurring expenses for regulars</div>
                </CardContent>
              </Card>
            </div>
          </div>
        </form>

        {/* Quick Add Supplier Modal */}
        <QuickAddSupplier
          isOpen={showSupplierModal}
          onClose={() => setShowSupplierModal(false)}
          onSuccess={handleSupplierAdded}
        />
      </div>
    </div>
  )
}