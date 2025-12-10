// FILE: src/app/dashboard/sms/new/page.tsx
// FIXED BOOLEAN NULL/UNDEFINED TYPE ISSUE

'use client'

import { useState, useEffect } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { Label } from '@/components/ui/label'
import { 
  MessageSquare, 
  Users, 
  Send, 
  Plus, 
  Trash2, 
  Upload, 
  Download,
  AlertCircle,
  CheckCircle,
  Clock,
  Phone
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { formatKenyanPhone, validateKenyanPhone } from '@/lib/utils'

interface Customer {
  id: string
  name: string
  phone: string | undefined
  email: string | undefined
  address: string | undefined
  is_active: boolean
}

interface RecipientGroup {
  id: string
  name: string
  count: number
  selected: boolean
}

export default function NewSMSCampaignPage() {
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState('')
  const [scheduledAt, setScheduledAt] = useState('')
  const [recipients, setRecipients] = useState<string[]>([])
  const [manualPhone, setManualPhone] = useState('')
  const [customers, setCustomers] = useState<Customer[]>([])
  const [selectedCustomers, setSelectedCustomers] = useState<string[]>([])
  const [recipientGroups] = useState<RecipientGroup[]>([
    { id: 'all', name: 'All Customers', count: 0, selected: false },
    { id: 'active', name: 'Active Customers', count: 0, selected: false },
    { id: 'recent', name: 'Recent Customers', count: 0, selected: false },
  ])
  const [loading, setLoading] = useState(true)
  const [sending, setSending] = useState(false)
  const [previewMode, setPreviewMode] = useState(false)

  const router = useRouter()
  const searchParams = useSearchParams()
  const supabase = createClient()

  // Get customer ID from URL params (if navigated from customer page)
  const preselectedCustomerId = searchParams.get('customer')

  useEffect(() => {
    loadCustomers()
  }, [])

  useEffect(() => {
    // Preselect customer if coming from customer page
    if (preselectedCustomerId && customers.length > 0) {
      const customer = customers.find(c => c.id === preselectedCustomerId)
      if (customer && customer.phone) {
        setSelectedCustomers([customer.id])
        setRecipients([customer.phone])
      }
    }
  }, [preselectedCustomerId, customers])

  const loadCustomers = async () => {
    try {
      setLoading(true)
      // Use proper tenant isolation
      const { getUserTenantId } = await import('@/lib/utils/tenant-client')
      const tenantId = await getUserTenantId()

      if (!tenantId) {
        toast.error('Unable to determine tenant. Please log in again.')
        setLoading(false)
        return
      }

      const { data, error } = await supabase
        .from('customers')
        .select('id, name, phone, email, address, is_active')
        .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
        .order('name')

      if (error) {
        throw error
      }

      // Convert null to undefined and filter customers with phone numbers
      const convertedCustomers: Customer[] = ((data || []) as any)
        .map((customer: any) => ({
          ...customer,
          phone: customer.phone || undefined,
          email: customer.email || undefined,
          address: customer.address || undefined,
        }))
        .filter((customer: any) => customer.phone) // Only customers with phone numbers

      setCustomers(convertedCustomers)
    } catch (error) {
      console.error('Error loading customers:', error)
      toast.error('Failed to load customers')
    } finally {
      setLoading(false)
    }
  }

  const handleAddManualPhone = () => {
    if (!manualPhone.trim()) {
      toast.error('Please enter a phone number')
      return
    }

    if (!validateKenyanPhone(manualPhone)) {
      toast.error('Please enter a valid Kenyan phone number')
      return
    }

    const formattedPhone = formatKenyanPhone(manualPhone)
    
    if (recipients.includes(formattedPhone)) {
      toast.error('Phone number already added')
      return
    }

    setRecipients(prev => [...prev, formattedPhone])
    setManualPhone('')
    toast.success('Phone number added')
  }

  const handleRemoveRecipient = (phone: string) => {
    setRecipients(prev => prev.filter(p => p !== phone))
    
    // Also remove from selected customers if it matches
    const customer = customers.find(c => c.phone === phone)
    if (customer) {
      setSelectedCustomers(prev => prev.filter(id => id !== customer.id))
    }
  }

  const handleCustomerSelect = (customerId: string, selected: boolean) => {
    const customer = customers.find(c => c.id === customerId)
    if (!customer || !customer.phone) return

    if (selected) {
      setSelectedCustomers(prev => [...prev, customerId])
      setRecipients(prev => {
        if (!prev.includes(customer.phone!)) {
          return [...prev, customer.phone!]
        }
        return prev
      })
    } else {
      setSelectedCustomers(prev => prev.filter(id => id !== customerId))
      setRecipients(prev => prev.filter(phone => phone !== customer.phone))
    }
  }

  const handleSelectAllCustomers = () => {
    const activeCustomers = customers.filter(c => c.is_active && c.phone)
    const customerIds = activeCustomers.map(c => c.id)
    const phoneNumbers = activeCustomers.map(c => c.phone!).filter(Boolean)

    setSelectedCustomers(customerIds)
    setRecipients(phoneNumbers)
    toast.success(`Selected ${activeCustomers.length} customers`)
  }

  const handleClearRecipients = () => {
    setRecipients([])
    setSelectedCustomers([])
    toast.success('Recipients cleared')
  }

  const validateCampaign = () => {
    if (!title.trim()) {
      toast.error('Campaign title is required')
      return false
    }

    if (!message.trim()) {
      toast.error('Message content is required')
      return false
    }

    // Support concatenated SMS (up to 918 characters = 6 SMS messages)
    if (message.length > 918) {
      toast.error('Message cannot exceed 918 characters (6 SMS messages)')
      return false
    }

    if (recipients.length === 0) {
      toast.error('At least one recipient is required')
      return false
    }

    return true
  }

  const handleSendCampaign = async () => {
    if (!validateCampaign()) return

    setSending(true)

    try {
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        toast.error('You must be logged in to send campaigns')
        return
      }

      // Use proper tenant isolation
      const { getUserTenantId } = await import('@/lib/utils/tenant-client')
      const tenantId = await getUserTenantId()

      if (!tenantId) {
        toast.error('Unable to determine tenant. Please log in again.')
        setSending(false)
        return
      }

      // Create SMS campaign record
      const campaignData = {
        title: title.trim(),
        message: message.trim(),
        recipient_count: recipients.length,
        sent_count: 0,
        status: 'pending',
        scheduled_at: scheduledAt || null,
        created_by: user.id,
        tenant_id: tenantId // CRITICAL: Always include tenant_id
      }

      const { data: campaign, error: campaignError } = await (supabase as any)
        .from('sms_campaigns')
        .insert([campaignData])
        .select()
        .single()

      if (campaignError) throw campaignError

      // Create SMS logs for each recipient
      const smsLogs = recipients.map(phone => ({
        campaign_id: (campaign as any).id,
        phone: phone,
        message: message.trim(),
        status: 'queued'
      }))

      const { error: logsError } = await (supabase as any)
        .from('sms_logs')
        .insert(Array.isArray(smsLogs) ? smsLogs : [smsLogs])

      if (logsError) throw logsError

      // Send SMS messages in bulk (much more efficient than one-by-one)
      try {
        console.log('📤 Frontend: Sending SMS campaign...', {
          campaignId: (campaign as any).id,
          recipientCount: recipients.length,
          messageLength: message.trim().length
        })

        const response = await fetch('/api/sms/send', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            recipients: recipients, // Send all recipients at once
            message: message.trim(),
            campaignId: (campaign as any).id,
            testMode: false
          }),
        })

        console.log('📥 Frontend: Response status:', response.status, response.statusText)

        if (!response.ok) {
          const errorText = await response.text()
          console.error('❌ Frontend: HTTP error response:', errorText)
          throw new Error(`HTTP error! status: ${response.status} - ${errorText}`)
        }

        const result = await response.json()
        console.log('📥 Frontend: SMS result received:', result)
        console.log('📥 Frontend: Full result details:', JSON.stringify(result, null, 2))

        if (result.success) {
          console.log('✅ Frontend: Campaign sent successfully!', {
            sentCount: result.sentCount,
            errorCount: result.errorCount
          })
          toast.success(`Campaign sent successfully! ${result.sentCount} messages delivered.`)
          if (result.errorCount > 0) {
            toast.error(`${result.errorCount} messages failed to deliver.`)
          }
          router.push('/dashboard/sms')
        } else {
          console.error('❌ Frontend: Campaign failed:', {
            message: result.message,
            error: result.error,
            errorDetails: result.errorDetails,
            results: result.results
          })
          
          // Show detailed error message
          let errorMessage = result.message || 'Unknown error'
          
          // Special handling for 401 authentication errors
          if (result.error?.includes('401') || result.error?.includes('INVALID_CREDENTIALS_401') || result.message?.includes('Authentication failed')) {
            errorMessage = 'Authentication failed: Invalid Africa\'s Talking API credentials. Please check your environment variables (AFRICASTALKING_API_KEY and AFRICASTALKING_USERNAME) in Vercel settings.'
            toast.error(errorMessage, {
              duration: 8000, // Show longer for important errors
            })
          } else if (result.error?.includes('HTTP_503') || result.message?.includes('503 Service Unavailable')) {
            // Special handling for transient 503 errors
            errorMessage = 'SMS service temporarily unavailable (503). Please try again shortly.'
            toast.error(errorMessage, { duration: 8000 })
            console.error('❌ Frontend: 503 Service Unavailable', {
              error: result.error,
              message: result.message,
              results: result.results
            })
          } else if (result.error?.includes('INVALID_SENDER_ID') || result.message?.includes('Invalid Sender ID') || result.message?.includes('Invalid sender ID')) {
            // Special handling for INVALID_SENDER_ID errors
            errorMessage = 'Invalid Sender ID: The sender ID is not registered or approved in your Africa\'s Talking account. To fix this:\n\n' +
              '1. Go to https://account.africastalking.com/ and register/approve a sender ID, OR\n' +
              '2. Remove the AFRICASTALKING_SENDER_ID environment variable in Vercel to use the default numeric sender ID.\n\n' +
              'See console for more details.'
            toast.error('Invalid Sender ID - Check console for fix instructions', {
              duration: 10000, // Show longer for important errors
            })
            console.error('❌ Frontend: INVALID_SENDER_ID Error Details:', {
              error: result.error,
              message: result.message,
              help: 'To fix: Register a sender ID at https://account.africastalking.com/ or remove AFRICASTALKING_SENDER_ID from Vercel to use default numeric sender ID'
            })
          } else {
            // Show detailed error for failed recipients
            if (result.results && result.results.length > 0) {
              const failedResults = result.results.filter((r: any) => r.status === 'failed')
              
              if (failedResults.length > 0) {
                // Show first error as main message
                const firstError = failedResults[0]
                if (firstError.error) {
                  errorMessage = firstError.error
                }
                
                // Show toast with summary
                if (failedResults.length === 1) {
                  toast.error(`Failed to send: ${firstError.error}`, {
                    duration: 6000
                  })
                } else {
                  toast.error(`Failed to send to ${failedResults.length} recipients. See console for details.`, {
                    duration: 6000
                  })
                  
                  // Log all failed recipients
                  console.error('❌ Frontend: All failed recipients:', failedResults.map((r: any) => ({
                    phone: r.phone,
                    error: r.error,
                    statusCode: r.statusCode
                  })))
                }
              } else {
                toast.error(`Failed to send campaign: ${errorMessage}`)
              }
            } else {
              if (result.error) {
                errorMessage += ` (${result.error})`
              }
              toast.error(`Failed to send campaign: ${errorMessage}`)
            }
          }
          
          // Log full error for debugging
          console.error('❌ Frontend: Full error details:', {
            result,
            firstFailedResult: result.results?.find((r: any) => r.status === 'failed')
          })
        }
      } catch (error) {
        console.error('❌ Frontend: Error sending SMS campaign:', error)
        toast.error(`Failed to send campaign: ${error instanceof Error ? error.message : 'Unknown error'}`)
        
        // Update campaign status to failed
        await (supabase as any)
          .from('sms_campaigns')
          .update({
            status: 'failed',
            updated_at: new Date().toISOString()
          })
          .eq('id', (campaign as any).id)
      }

    } catch (error) {
      console.error('Error creating campaign:', error)
      toast.error('Failed to create campaign')
    } finally {
      setSending(false)
    }
  }

  const getCharacterCount = () => {
    return message.length
  }

  const getMessageCount = () => {
    // For concatenated SMS, each part is 153 characters (not 160)
    if (message.length <= 160) return 1
    return Math.ceil(message.length / 153)
  }

  const estimatedCost = recipients.length * 1.50 * getMessageCount() // KES 1.50 per SMS

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500 mx-auto"></div>
          <p className="mt-2 text-gray-500">Loading customers...</p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">New SMS Campaign</h1>
            <p className="text-gray-600">Create and send bulk SMS messages to customers</p>
          </div>
          <Button
            variant="outline"
            onClick={() => router.push('/dashboard/sms')}
          >
            Cancel
          </Button>
        </div>
      </div>

      <div className="max-w-4xl mx-auto p-6 space-y-6">
        {/* Campaign Details */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <MessageSquare className="h-5 w-5 mr-2" />
              Campaign Details
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="title">Campaign Title</Label>
              <Input
                id="title"
                type="text"
                placeholder="e.g. Monthly Promotion, Stock Update"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                maxLength={100}
              />
            </div>

            <div>
              <Label htmlFor="message">Message Content</Label>
              <Textarea
                id="message"
                placeholder="Enter your SMS message here..."
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                maxLength={320}
                rows={4}
              />
              <div className="flex justify-between text-sm text-gray-500 mt-1">
                <span>
                  {getCharacterCount()}/160 characters • {getMessageCount()} SMS
                </span>
                <span
                  className={getCharacterCount() > 160 ? 'text-orange-600' : 'text-gray-500'}
                >
                  {getCharacterCount() > 160 && 'Long message will be split into multiple SMS'}
                </span>
              </div>
            </div>

            <div>
              <Label htmlFor="scheduledAt">Schedule (Optional)</Label>
              <Input
                id="scheduledAt"
                type="datetime-local"
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                min={new Date().toISOString().slice(0, 16)}
              />
              <p className="text-sm text-gray-500 mt-1">
                Leave empty to send immediately
              </p>
            </div>
          </CardContent>
        </Card>

        {/* Recipients */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <div className="flex items-center">
                <Users className="h-5 w-5 mr-2" />
                Recipients ({recipients.length})
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleSelectAllCustomers}
                  disabled={customers.length === 0}
                >
                  Select All
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleClearRecipients}
                  disabled={recipients.length === 0}
                >
                  Clear All
                </Button>
              </div>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Manual Phone Entry */}
            <div>
              <Label>Add Phone Number Manually</Label>
              <div className="flex space-x-2">
                <Input
                  type="tel"
                  placeholder="e.g. 0700123456"
                  value={manualPhone}
                  onChange={(e) => setManualPhone(e.target.value)}
                  onKeyPress={(e) => e.key === 'Enter' && handleAddManualPhone()}
                />
                <Button
                  onClick={handleAddManualPhone}
                  disabled={!manualPhone.trim()}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  Add
                </Button>
              </div>
            </div>

            {/* Customer Selection */}
            <div>
              <Label>Select from Customers</Label>
              {customers.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Users className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                  <p>No customers with phone numbers found</p>
                  <Button
                    onClick={() => router.push('/dashboard/customers/new')}
                    className="mt-4"
                    size="sm"
                  >
                    Add Customer
                  </Button>
                </div>
              ) : (
                <div className="max-h-64 overflow-y-auto border rounded-lg">
                  {customers.map((customer) => (
                    <div
                      key={customer.id}
                      className="flex items-center space-x-3 p-3 hover:bg-gray-50 border-b last:border-b-0"
                    >
                      <input
                        type="checkbox"
                        checked={selectedCustomers.includes(customer.id)}
                        onChange={(e) => handleCustomerSelect(customer.id, e.target.checked)}
                        className="rounded"
                      />
                      <div className="flex-1">
                        <div className="flex items-center space-x-2">
                          <span className="font-medium">{customer.name}</span>
                          {!customer.is_active && (
                            <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                              Inactive
                            </span>
                          )}
                        </div>
                        <div className="flex items-center text-sm text-gray-500">
                          <Phone className="h-3 w-3 mr-1" />
                          {customer.phone}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recipients List */}
            {recipients.length > 0 && (
              <div>
                <Label>Selected Recipients ({recipients.length})</Label>
                <div className="max-h-32 overflow-y-auto border rounded-lg p-2">
                  <div className="flex flex-wrap gap-2">
                    {recipients.map((phone, index) => (
                      <div
                        key={index}
                        className="flex items-center space-x-2 bg-blue-100 text-blue-800 px-2 py-1 rounded text-sm"
                      >
                        <span>{phone}</span>
                        <button
                          onClick={() => handleRemoveRecipient(phone)}
                          className="text-blue-600 hover:text-blue-800"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Preview & Cost */}
        <Card>
          <CardHeader>
            <CardTitle>Preview & Cost Estimate</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Message Preview */}
            <div className="p-4 border rounded-lg bg-gray-50">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium">Message Preview</span>
                <span className="text-xs text-gray-500">
                  {getCharacterCount()} chars • {getMessageCount()} SMS
                </span>
              </div>
              <div className="bg-white p-3 rounded border text-sm">
                {message || 'Your message will appear here...'}
              </div>
            </div>

            {/* Cost Breakdown */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="text-center p-4 bg-blue-50 rounded-lg">
                <div className="text-2xl font-bold text-blue-600">{recipients.length}</div>
                <div className="text-sm text-blue-600">Recipients</div>
              </div>
              <div className="text-center p-4 bg-green-50 rounded-lg">
                <div className="text-2xl font-bold text-green-600">{getMessageCount()}</div>
                <div className="text-sm text-green-600">SMS per recipient</div>
              </div>
              <div className="text-center p-4 bg-purple-50 rounded-lg">
                <div className="text-2xl font-bold text-purple-600">
                  KES {estimatedCost.toFixed(2)}
                </div>
                <div className="text-sm text-purple-600">Estimated cost</div>
              </div>
            </div>

            {/* Cost Warning */}
            {estimatedCost > 100 && (
              <div className="p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center">
                  <AlertCircle className="h-5 w-5 text-yellow-600 mr-2" />
                  <span className="text-yellow-800">
                    High cost campaign: KES {estimatedCost.toFixed(2)}. Please verify your recipients and message.
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Send Campaign */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center space-y-4 sm:space-y-0">
              <div>
                <h3 className="font-medium">Ready to send?</h3>
                <p className="text-sm text-gray-600">
                  {scheduledAt 
                    ? `Campaign will be sent on ${new Date(scheduledAt).toLocaleString()}`
                    : 'Campaign will be sent immediately'
                  }
                </p>
              </div>
              <div className="flex space-x-3">
                <Button
                  variant="outline"
                  onClick={() => setPreviewMode(!previewMode)}
                >
                  Preview
                </Button>
                <Button
                  onClick={handleSendCampaign}
                  disabled={
                    sending || 
                    !title.trim() || 
                    !message.trim() || 
                    recipients.length === 0
                  }
                  className="bg-green-600 hover:bg-green-700"
                >
                  {sending ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                      Sending...
                    </>
                  ) : scheduledAt ? (
                    <>
                      <Clock className="h-4 w-4 mr-2" />
                      Schedule Campaign
                    </>
                  ) : (
                    <>
                      <Send className="h-4 w-4 mr-2" />
                      Send Now
                    </>
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* SMS Balance Warning */}
        <Card className="bg-orange-50 border-orange-200">
          <CardContent className="pt-6">
            <div className="flex items-center">
              <AlertCircle className="h-5 w-5 text-orange-600 mr-2" />
              <div>
                <p className="font-medium text-orange-900">SMS Balance Required</p>
                <p className="text-orange-700 text-sm">
                  Ensure you have sufficient SMS balance before sending. Cost: KES 1.50 per SMS.
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}