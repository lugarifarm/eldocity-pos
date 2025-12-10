// FILE: src/app/dashboard/invoices/new/page.tsx
// COMPLETE INVOICE CREATION PAGE - FIXED tenant_id ERROR + PDF DOWNLOAD

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { 
  Plus, 
  Trash2, 
  FileText, 
  Save, 
  Send,
  Calculator,
  User,
  Package,
  Calendar,
  Eye,
  Printer,
  Download,
  X
} from 'lucide-react'
import { formatCurrency, calculateVATInclusiveTotals } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { InvoiceTemplate } from '@/components/invoices/invoice-template'
import { getBusinessSettings } from '@/lib/services/business-settings-service'
import { getUserTenantId } from '@/lib/utils/tenant-client'

interface InvoiceItem {
  id: string
  product_id?: string
  product_name: string
  product_sku?: string
  description?: string
  quantity: number
  unit_price: number
  line_total: number
}

interface Customer {
  id: string
  name: string
  phone?: string | null
  email?: string | null
  address?: string | null
}

interface Product {
  id: string
  name: string
  sku: string
  selling_price: number
  current_stock: number
}

// Helper function to generate unique IDs
const generateItemId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`

export default function NewInvoicePage() {
  const [customers, setCustomers] = useState<Customer[]>([])
  const [products, setProducts] = useState<Product[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)
  const [customerName, setCustomerName] = useState('')
  const [customerPhone, setCustomerPhone] = useState('')
  const [customerEmail, setCustomerEmail] = useState('')
  const [customerAddress, setCustomerAddress] = useState('')
  
  const [items, setItems] = useState<InvoiceItem[]>([{
    id: generateItemId(),
    product_name: '',
    quantity: 1,
    unit_price: 0,
    line_total: 0
  }])
  const [discount, setDiscount] = useState(0)
  const [taxRate, setTaxRate] = useState(16)
  const [dueDate, setDueDate] = useState('')
  const [notes, setNotes] = useState('')
  const [showPreview, setShowPreview] = useState(false)
  const [businessSettings, setBusinessSettings] = useState<any>(null)

  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    loadData()
  }, [])

  const loadData = async () => {
    try {
      setLoading(true)

      // Load business settings
      const settings = await getBusinessSettings()
      setBusinessSettings(settings)
      if (settings?.tax_rate) {
        setTaxRate(settings.tax_rate)
      }

      // Load customers
      const { data: customersData } = await supabase
        .from('customers')
        .select('*')
        .order('name')

      if (customersData) {
        setCustomers(customersData as Customer[])
      }

      // Load products
      const { data: productsData } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true)
        .order('name')

      if (productsData) {
        setProducts(productsData as Product[])
      }
    } catch (error) {
      console.error('Error loading data:', error)
      toast.error('Failed to load data')
    } finally {
      setLoading(false)
    }
  }

  const handleCustomerSelect = (customer: Customer) => {
    setSelectedCustomer(customer)
    setCustomerName(customer.name)
    setCustomerPhone(customer.phone || '')
    setCustomerEmail(customer.email || '')
    setCustomerAddress(customer.address || '')
  }

  const addItem = () => {
    const newItem: InvoiceItem = {
      id: generateItemId(),
      product_name: '',
      quantity: 1,
      unit_price: 0,
      line_total: 0
    }
    setItems(prevItems => [...prevItems, newItem])
  }

  const removeItem = (id: string) => {
    setItems(prevItems => {
      if (prevItems.length > 1) {
        return prevItems.filter(item => item.id !== id)
      } else {
        // If removing the last item, reset it to empty instead
        return [{
          id: generateItemId(),
          product_name: '',
          quantity: 1,
          unit_price: 0,
          line_total: 0
        }]
      }
    })
  }

  const updateItem = (id: string, field: keyof InvoiceItem, value: any) => {
    setItems(prevItems => prevItems.map(item => {
      if (item.id === id) {
        const updated = { ...item, [field]: value }
        if (field === 'quantity' || field === 'unit_price') {
          updated.line_total = updated.quantity * updated.unit_price
        }
        return updated
      }
      return item
    }))
  }

  const handleProductSelect = (itemId: string, productId: string) => {
    const product = products.find(p => p.id === productId)
    setItems(prevItems => prevItems.map(item => {
      if (item.id === itemId) {
        if (product) {
          // Update all fields at once when product is selected
          const quantity = item.quantity || 1
          return {
            ...item,
            product_id: product.id,
            product_name: product.name,
            product_sku: product.sku,
            unit_price: product.selling_price,
            quantity: quantity,
            line_total: quantity * product.selling_price
          }
        } else {
          // Clear product fields if no product selected
          return {
            ...item,
            product_id: undefined,
            product_sku: undefined,
            unit_price: 0,
            line_total: 0
          }
        }
      }
      return item
    }))
  }

  // Calculate totals using VAT-inclusive pricing
  // All line totals are VAT-inclusive, so we need to extract VAT
  const totals = calculateVATInclusiveTotals(items, taxRate, discount)
  const { subtotal, discount_amount: discountAmount, tax_amount: taxAmount, total_amount: total } = totals

  const saveInvoice = async (status: 'generated' | 'sent') => {
    if (!customerName.trim()) {
      toast.error('Customer name is required')
      return
    }

    if (items.every(item => !item.product_name.trim())) {
      toast.error('At least one item is required')
      return
    }

    setSaving(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        toast.error('Not authenticated. Please log in again.')
        setSaving(false)
        return
      }

      // Get tenant_id using the utility function
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        console.error('Error: Unable to determine tenant_id')
        toast.error('Unable to determine tenant. Please contact administrator to set up a tenant.')
        setSaving(false)
        return
      }

      console.log('Creating invoice with tenant_id:', tenantId)

      // Get or create customer
      let customerId: string | null = selectedCustomer?.id || null
      
      if (!customerId && customerName.trim()) {
        // Try to find existing customer by name or phone (within same tenant)
        if (customerPhone || customerName) {
          let query = (supabase as any)
            .from('customers')
            .select('id')
            .eq('tenant_id', tenantId) // Filter by tenant_id for tenant isolation
          
          if (customerPhone && customerName) {
            query = query.or(`name.eq.${customerName},phone.eq.${customerPhone}`)
          } else if (customerPhone) {
            query = query.eq('phone', customerPhone)
          } else if (customerName) {
            query = query.eq('name', customerName)
          }
          
          const { data: existingCustomer } = await query.single()

          if (existingCustomer) {
            customerId = existingCustomer.id
          }
        }

        // Create new customer if not found
        if (!customerId) {
          const { data: newCustomer, error: customerError } = await (supabase as any)
            .from('customers')
            .insert([{
              name: customerName,
              phone: customerPhone || null,
              email: customerEmail || null,
              address: customerAddress || null,
              tenant_id: tenantId, // Include tenant_id when creating customer
            }])
            .select()
            .single()

          if (customerError) {
            console.error('Error creating customer:', customerError)
            // Continue without customer_id if creation fails
          } else {
            customerId = newCustomer.id
          }
        }
      }

      // Get business settings for invoice prefix
      const settings = businessSettings || await getBusinessSettings()
      const invoicePrefix = settings?.invoice_prefix || 'ELD'

      // Generate invoice number
      const { data: lastInvoice } = await supabase
        .from('invoices')
        .select('invoice_number')
        .order('created_at', { ascending: false })
        .limit(1)
        .single()

      const typedLastInvoice = lastInvoice as any

      let nextNumber = 1
      if (typedLastInvoice?.invoice_number) {
        // Try to match the prefix from business settings
        const prefixPattern = new RegExp(`${invoicePrefix}-(\\d+)`, 'i')
        const match = typedLastInvoice.invoice_number.match(prefixPattern)
        if (match) {
          nextNumber = parseInt(match[1]) + 1
        } else {
          // Fallback: try to extract any number
          const fallbackMatch = typedLastInvoice.invoice_number.match(/(\d+)/)
          if (fallbackMatch) {
            nextNumber = parseInt(fallbackMatch[1]) + 1
          }
        }
      }

      const invoiceNumber = `${invoicePrefix}-${nextNumber.toString().padStart(4, '0')}`

      // Calculate due date
      const issueDate = new Date().toISOString().split('T')[0]
      let calculatedDueDate = dueDate
      if (!calculatedDueDate && settings?.default_due_days) {
        const due = new Date()
        due.setDate(due.getDate() + settings.default_due_days)
        calculatedDueDate = due.toISOString().split('T')[0]
      }

      // Get customer name for the invoice
      // Database may require customer_name column, so we always provide it
      let customerNameForInvoice = customerName.trim()
      
      if (!customerNameForInvoice && selectedCustomer) {
        customerNameForInvoice = selectedCustomer.name
      } else if (!customerNameForInvoice && customerId) {
        // Fetch customer name if we have customer_id but not the name
        try {
          const { data: customerData } = await supabase
            .from('customers')
            .select('name')
            .eq('id', customerId)
            .single()
          if (customerData?.name) {
            customerNameForInvoice = customerData.name
          }
        } catch (error) {
          console.warn('Could not fetch customer name:', error)
        }
      }

      // Fallback to a default name if still empty
      if (!customerNameForInvoice) {
        customerNameForInvoice = 'Walk-in Customer'
      }

      // Create invoice - Include all required fields
      const invoiceData: any = {
        invoice_number: invoiceNumber,
        customer_id: customerId,
        customer_name: customerNameForInvoice, // Include customer_name if database requires it
        issue_date: issueDate,
        due_date: calculatedDueDate || null,
        subtotal,
        tax_amount: taxAmount,
        discount_amount: discountAmount,
        total_amount: total,
        status: status || 'generated',
        notes: notes || null,
        tenant_id: tenantId, // REQUIRED - NOT NULL in database
      }

      console.log('Invoice data to save:', {
        invoice_number: invoiceData.invoice_number,
        customer_id: invoiceData.customer_id,
        customer_name: invoiceData.customer_name,
        tenant_id: invoiceData.tenant_id,
        total_amount: invoiceData.total_amount,
        status: invoiceData.status
      })

      const { data: invoice, error: invoiceError } = await (supabase as any)
        .from('invoices')
        .insert([invoiceData])
        .select()
        .single()

      if (invoiceError) {
        console.error('Invoice creation error:', invoiceError)
        console.error('Full error details:', JSON.stringify(invoiceError, null, 2))
        toast.error(`Failed to create invoice: ${invoiceError.message || 'Unknown error'}`)
        throw new Error(`Failed to create invoice: ${invoiceError.message}`)
      }

      if (!invoice || !invoice.id) {
        console.error('Invoice created but no ID returned:', invoice)
        throw new Error('Invoice was created but no ID was returned')
      }

      console.log('Invoice created successfully:', invoice.id)

      // Create invoice items
      const validItems = items.filter(item => item.product_name.trim())
      if (validItems.length === 0) {
        throw new Error('At least one valid item is required')
      }

      const invoiceItems = validItems.map(item => ({
        invoice_id: invoice.id,
        product_id: item.product_id || null,
        product_name: item.product_name,
        product_sku: item.product_sku || null,
        description: item.description || null,
        quantity: item.quantity,
        unit_price: item.unit_price,
        line_total: item.line_total,
        tenant_id: tenantId // REQUIRED - NOT NULL in database
      }))

      console.log(`Creating ${invoiceItems.length} invoice items for invoice ${invoice.id}`)

      const { data: createdItems, error: itemsError } = await (supabase as any)
        .from('invoice_items')
        .insert(invoiceItems)
        .select()

      if (itemsError) {
        console.error('Invoice items creation error:', itemsError)
        console.error('Full error details:', JSON.stringify(itemsError, null, 2))
        // Try to delete the invoice if items creation fails
        try {
          await (supabase as any).from('invoices').delete().eq('id', invoice.id)
          console.log('Cleaned up invoice after items creation failure')
        } catch (cleanupError) {
          console.error('Error cleaning up invoice:', cleanupError)
        }
        toast.error(`Failed to create invoice items: ${itemsError.message || 'Unknown error'}`)
        throw new Error(`Failed to create invoice items: ${itemsError.message}`)
      }

      console.log(`Successfully created ${createdItems?.length || invoiceItems.length} invoice items`)

      toast.success(`Invoice ${invoiceNumber} saved successfully!`)
      // Redirect to invoices list page so the invoice appears in the list
      router.push('/dashboard/invoices')

    } catch (error: any) {
      console.error('Error saving invoice:', error)
      toast.error(error.message || 'Failed to save invoice')
    } finally {
      setSaving(false)
    }
  }

  // Helper function to generate preview invoice number
  function generatePreviewInvoiceNumber(): string {
    const prefix = businessSettings?.invoice_prefix || 'ELD'
    return `${prefix}-${Math.floor(Math.random() * 1000).toString().padStart(4, '0')}`
  }

  function createPreviewInvoice(): any {
    const previewInvoiceNumber = generatePreviewInvoiceNumber()
    const today = new Date().toISOString().split('T')[0]
    
    // Ensure customer object is always present (even if empty)
    const customerData = selectedCustomer ? {
      name: customerName || selectedCustomer.name || 'Sample Customer',
      phone: customerPhone || selectedCustomer.phone || null,
      email: customerEmail || selectedCustomer.email || null,
      address: customerAddress || selectedCustomer.address || null
    } : {
      name: customerName || 'Sample Customer',
      phone: customerPhone || null,
      email: customerEmail || null,
      address: customerAddress || null
    }
    
    return {
      id: 'preview',
      invoice_number: previewInvoiceNumber,
      customer: customerData,
      subtotal,
      tax_amount: taxAmount,
      discount_amount: discountAmount,
      total_amount: total,
      status: 'generated',
      issue_date: today,
      due_date: dueDate || null,
      notes: notes || null,
      invoice_items: items.filter(item => item.product_name.trim()).map(item => ({
        id: item.id,
        product_name: item.product_name,
        product: item.product_id ? { sku: item.product_sku || null } : null,
        quantity: item.quantity,
        unit_price: item.unit_price,
        total: item.line_total
      }))
    }
  }

  // Helper function to get default business settings
  // This will be loaded from the database or use defaults
  const [defaultBusinessSettings, setDefaultBusinessSettings] = useState<any>({
    id: 'default',
    business_name: 'Eldocity Paints & Hardware',
    business_address: 'P.O Box 7973-30100 Eldoret',
    business_phone: '0769890350',
    business_email: 'eldocitypaintsandhardware@gmail.com',
    business_website: 'www.eldocity.shop',
    logo_url: null,
    primary_color: '#059669',
    secondary_color: '#047857',
    invoice_prefix: 'ELD',
    invoice_terms: 'Payment is due within 30 days of invoice date.\nLate payments may incur additional charges.\nThank you for choosing Eldocity Paints & Hardware.',
    tax_rate: 16,
    default_due_days: 30,
    currency: 'KES',
    date_format: 'DD/MM/YYYY',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString()
  })

  useEffect(() => {
    // Load business settings on mount
    const loadBusinessSettings = async () => {
      try {
        const settings = await getBusinessSettings()
        if (settings && settings.id !== 'default') {
          setDefaultBusinessSettings(settings)
          setBusinessSettings(settings)
          if (settings.tax_rate) {
            setTaxRate(settings.tax_rate)
          }
        }
      } catch (error) {
        console.error('Error loading business settings:', error)
        // Keep default settings on error
      }
    }
    loadBusinessSettings()
  }, [])

  function getDefaultBusinessSettings(): any {
    // Return loaded settings or fallback defaults
    return businessSettings || defaultBusinessSettings
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-green-600 mx-auto mb-4"></div>
          <p>Loading invoice form...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-6">
          <h1 className="text-3xl font-bold text-gray-900">Create New Invoice</h1>
          <p className="text-gray-600 mt-1">Fill in the details to create a new invoice</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Form */}
          <div className="lg:col-span-2 space-y-6">
            {/* Customer Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <User className="h-5 w-5 mr-2" />
                  Customer Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label>Select Customer (Optional)</Label>
                  <select
                    className="w-full p-2 border rounded-md"
                    value={selectedCustomer?.id || ''}
                    onChange={(e) => {
                      const customer = customers.find(c => c.id === e.target.value)
                      if (customer) handleCustomerSelect(customer)
                    }}
                  >
                    <option value="">-- Select Customer --</option>
                    {customers.map(customer => (
                      <option key={customer.id} value={customer.id}>
                        {customer.name} {customer.phone ? `(${customer.phone})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label htmlFor="customerName">Customer Name *</Label>
                  <Input
                    id="customerName"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="Enter customer name"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="customerPhone">Phone</Label>
                    <Input
                      id="customerPhone"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="Phone number"
                    />
                  </div>

                  <div>
                    <Label htmlFor="customerEmail">Email</Label>
                    <Input
                      id="customerEmail"
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="Email address"
                    />
                  </div>
                </div>

                <div>
                  <Label htmlFor="customerAddress">Address</Label>
                  <Textarea
                    id="customerAddress"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Customer address"
                    rows={2}
                  />
                </div>
              </CardContent>
            </Card>

            {/* Invoice Items */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center">
                    <Package className="h-5 w-5 mr-2" />
                    Invoice Items
                  </span>
                  <Button onClick={addItem} size="sm">
                    <Plus className="h-4 w-4 mr-1" />
                    Add Item
                  </Button>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {items.map((item, index) => (
                    <div key={item.id} className="border rounded-lg p-4 space-y-3">
                      <div className="flex justify-between items-start">
                        <span className="text-sm font-medium text-gray-700">Item {index + 1}</span>
                        {items.length > 1 && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => removeItem(item.id)}
                            className="text-red-600 hover:text-red-700"
                            title="Remove item"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                        {items.length === 1 && (
                          <span className="text-xs text-gray-400" title="At least one item is required">
                            Required
                          </span>
                        )}
                      </div>

                      <div>
                        <Label>Product</Label>
                        <select
                          className="w-full p-2 border rounded-md"
                          value={item.product_id || ''}
                          onChange={(e) => handleProductSelect(item.id, e.target.value)}
                        >
                          <option value="">-- Select Product --</option>
                          {products.map(product => (
                            <option key={product.id} value={product.id}>
                              {product.name} - {formatCurrency(product.selling_price)}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <Label>Product Name</Label>
                        <Input
                          value={item.product_name}
                          onChange={(e) => updateItem(item.id, 'product_name', e.target.value)}
                          placeholder="Enter product name"
                        />
                      </div>

                      <div className="grid grid-cols-3 gap-4">
                        <div>
                          <Label>Quantity</Label>
                          <Input
                            type="number"
                            min="1"
                            value={item.quantity}
                            onChange={(e) => updateItem(item.id, 'quantity', parseFloat(e.target.value) || 1)}
                          />
                        </div>

                        <div>
                          <Label>Unit Price</Label>
                          <Input
                            type="number"
                            min="0"
                            step="0.01"
                            value={item.unit_price}
                            onChange={(e) => updateItem(item.id, 'unit_price', parseFloat(e.target.value) || 0)}
                          />
                        </div>

                        <div>
                          <Label>Total</Label>
                          <Input
                            value={formatCurrency(item.line_total)}
                            disabled
                            className="bg-gray-50"
                          />
                        </div>
                      </div>
                    </div>
                  ))}

                </div>
              </CardContent>
            </Card>

            {/* Additional Information */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Calendar className="h-5 w-5 mr-2" />
                  Additional Information
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label htmlFor="dueDate">Due Date</Label>
                  <Input
                    id="dueDate"
                    type="date"
                    value={dueDate}
                    onChange={(e) => setDueDate(e.target.value)}
                    min={new Date().toISOString().split('T')[0]}
                  />
                </div>

                <div>
                  <Label htmlFor="notes">Notes</Label>
                  <Textarea
                    id="notes"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Additional notes or terms"
                    rows={3}
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Invoice Summary */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Calculator className="h-5 w-5 mr-2" />
                  Invoice Summary
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-gray-600">Subtotal:</span>
                  <span className="font-medium">{formatCurrency(subtotal)}</span>
                </div>

                <div>
                  <Label htmlFor="discount">Discount (%)</Label>
                  <Input
                    id="discount"
                    type="number"
                    min="0"
                    max="100"
                    value={discount}
                    onChange={(e) => setDiscount(parseFloat(e.target.value) || 0)}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Discount: {formatCurrency(discountAmount)}
                  </p>
                </div>

                <div>
                  <Label htmlFor="taxRate">Tax Rate (%)</Label>
                  <Input
                    id="taxRate"
                    type="number"
                    min="0"
                    max="100"
                    value={taxRate}
                    onChange={(e) => setTaxRate(parseFloat(e.target.value) || 0)}
                  />
                  <p className="text-sm text-gray-500 mt-1">
                    Tax: {formatCurrency(taxAmount)}
                  </p>
                </div>

                <div className="border-t pt-4">
                  <div className="flex justify-between items-center">
                    <span className="text-lg font-bold">Total:</span>
                    <span className="text-2xl font-bold text-green-600">
                      {formatCurrency(total)}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Actions */}
            <div className="space-y-3">
              <Button
                onClick={() => setShowPreview(true)}
                className="w-full"
                variant="outline"
              >
                <Eye className="h-4 w-4 mr-2" />
                Preview Invoice
              </Button>

              <Button
                onClick={() => saveInvoice('generated')}
                disabled={saving}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                {saving ? (
                  <>
                    <FileText className="h-4 w-4 mr-2 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="h-4 w-4 mr-2" />
                    Save Invoice
                  </>
                )}
              </Button>

              <Button
                onClick={() => saveInvoice('sent')}
                disabled={saving}
                className="w-full bg-blue-600 hover:bg-blue-700"
              >
                {saving ? (
                  <>
                    <Send className="h-4 w-4 mr-2 animate-spin" />
                    Sending...
                  </>
                ) : (
                  <>
                    <Send className="h-4 w-4 mr-2" />
                    Save & Mark as Sent
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Preview Dialog */}
      <Dialog open={showPreview} onOpenChange={setShowPreview}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Invoice Preview</DialogTitle>
          </DialogHeader>
          <div className="mt-4">
            <InvoiceTemplate
              invoice={createPreviewInvoice()}
              businessSettings={getDefaultBusinessSettings()}
            />
          </div>
        </DialogContent>
      </Dialog>
    </div>
  )
}
