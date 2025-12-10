// FILE: src/app/dashboard/sms/page.tsx
// COMPLETE CLEAN SMS LIST PAGE - NO DEMO DATA

'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  MessageSquare, 
  Plus, 
  Search, 
  Send, 
  Clock, 
  CheckCircle, 
  XCircle,
  Eye,
  BarChart3,
  RefreshCw,
  ExternalLink
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { formatDateTime, formatCurrency } from '@/lib/utils'
import { toast } from 'react-hot-toast'

interface SMSCampaign {
  id: string
  title: string
  message: string
  recipient_count: number
  sent_count: number
  status: string
  created_at: string
  updated_at: string
}

interface SMSStats {
  totalCampaigns: number
  totalSent: number
  totalRecipients: number
  successRate: number
}

export default function SMSCampaignsPage() {
  const [campaigns, setCampaigns] = useState<SMSCampaign[]>([])
  const [filteredCampaigns, setFilteredCampaigns] = useState<SMSCampaign[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [stats, setStats] = useState<SMSStats>({
    totalCampaigns: 0,
    totalSent: 0,
    totalRecipients: 0,
    successRate: 0
  })
  const [smsBalance, setSmsBalance] = useState<string>('0.00')
  const [balanceLoading, setBalanceLoading] = useState(false)

  const router = useRouter()
  const supabase = createClient()

  // Load SMS campaigns from database
  const loadCampaigns = async () => {
    try {
      setLoading(true)
      console.log('Loading SMS campaigns from database...')

      // Use proper tenant isolation
      const { getUserTenantId } = await import('@/lib/utils/tenant-client')
      const tenantId = await getUserTenantId()

      if (!tenantId) {
        console.error('Unable to determine tenant')
        toast.error('Unable to determine tenant. Please log in again.')
        setLoading(false)
        return
      }

      console.log('Loading campaigns for tenant:', tenantId)

      const { data, error } = await supabase
        .from('sms_campaigns')
        .select('*')
        .eq('tenant_id', tenantId) // CRITICAL: Filter by tenant_id
        .order('created_at', { ascending: false })

      if (error) {
        console.error('Error loading SMS campaigns:', error)
        toast.error('Failed to load SMS campaigns')
        return
      }

      console.log('SMS campaigns loaded:', data?.length || 0)
      setCampaigns(data || [])

      // Calculate stats
      if (data && data.length > 0) {
        const campaigns = data as Array<{ sent_count: number; recipient_count: number; status: string }>
        const newStats = {
          totalCampaigns: campaigns.length,
          totalSent: campaigns.reduce((sum, campaign) => sum + (campaign.sent_count || 0), 0),
          totalRecipients: campaigns.reduce((sum, campaign) => sum + (campaign.recipient_count || 0), 0),
          successRate: campaigns.length > 0 ? 
            (campaigns.filter(c => c.status === 'completed').length / campaigns.length) * 100 : 0
        }
        setStats(newStats)
      } else {
        setStats({
          totalCampaigns: 0,
          totalSent: 0,
          totalRecipients: 0,
          successRate: 0
        })
      }

    } catch (error) {
      console.error('Error in loadCampaigns:', error)
      toast.error('Failed to load SMS campaigns')
    } finally {
      setLoading(false)
    }
  }

  // Load SMS balance
  const loadSMSBalance = async () => {
    try {
      setBalanceLoading(true)
      const response = await fetch('/api/sms/balance')
      if (response.ok) {
        const data = await response.json()
        if (data.balance) {
          // Extract numeric value from balance string (e.g., "KES 100.00" -> "100.00")
          const balanceValue = data.balance.replace(/[^\d.]/g, '') || '0.00'
          setSmsBalance(balanceValue)
        }
      }
    } catch (error) {
      console.error('Error loading SMS balance:', error)
      // Keep default 0.00 on error
    } finally {
      setBalanceLoading(false)
    }
  }

  // Load campaigns on component mount
  useEffect(() => {
    loadCampaigns()
    loadSMSBalance()
    
    // Refresh balance every 30 seconds
    const balanceInterval = setInterval(() => {
      loadSMSBalance()
    }, 30000)
    
    return () => clearInterval(balanceInterval)
  }, [])

  const handleTopUpBalance = async () => {
    try {
      setBalanceLoading(true)
      const response = await fetch('/api/sms/topup')
      if (!response.ok) {
        throw new Error(`Failed to get top-up URL (${response.status})`)
      }
      const data = await response.json()
      if (data?.url) {
        window.open(data.url, '_blank')
        toast.success('Opening Africa\'s Talking top-up page in a new tab.')
        // Refresh balance after a delay in case the user tops up
        setTimeout(() => {
          loadSMSBalance()
        }, 10000)
      } else {
        throw new Error('Top-up URL not available')
      }
    } catch (error: any) {
      console.error('Error opening top-up page:', error)
      toast.error('Could not open top-up page. Please log in to Africa\'s Talking dashboard and top up manually.')
      // As a fallback, open the generic apps page
      window.open('https://account.africastalking.com/apps', '_blank')
    } finally {
      setBalanceLoading(false)
    }
  }

  // Filter campaigns based on search and status
  useEffect(() => {
    let filtered = campaigns

    // Search filter
    if (searchQuery) {
      filtered = filtered.filter(campaign =>
        campaign.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
        campaign.message.toLowerCase().includes(searchQuery.toLowerCase())
      )
    }

    // Status filter
    if (statusFilter) {
      filtered = filtered.filter(campaign => campaign.status === statusFilter)
    }

    setFilteredCampaigns(filtered)
  }, [campaigns, searchQuery, statusFilter])

  // Delete campaign
  const deleteCampaign = async (id: string, title: string) => {
    if (!confirm(`Are you sure you want to delete "${title}"? This action cannot be undone.`)) return

    try {
      // Get tenant_id for tenant isolation
      const { getUserTenantId } = await import('@/lib/utils/tenant-client')
      const tenantId = await getUserTenantId()

      if (!tenantId) {
        toast.error('Unable to determine tenant. Please log in again.')
        return
      }

      const { error } = await supabase
        .from('sms_campaigns')
        .delete()
        .eq('id', id)
        .eq('tenant_id', tenantId) // CRITICAL: Ensure tenant isolation

      if (error) throw error

      toast.success('SMS campaign deleted successfully')
      loadCampaigns()
    } catch (error) {
      console.error('Error deleting SMS campaign:', error)
      toast.error('Failed to delete SMS campaign')
    }
  }

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800',
      sending: 'bg-blue-100 text-blue-800',
      completed: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800'
    }
    
    const labels = {
      pending: 'Pending',
      sending: 'Sending',
      completed: 'Completed',
      failed: 'Failed'
    }

    const icons = {
      pending: Clock,
      sending: Send,
      completed: CheckCircle,
      failed: XCircle
    }

    const Icon = icons[status as keyof typeof icons] || Clock

    return (
      <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${styles[status as keyof typeof styles] || styles.pending}`}>
        <Icon className="h-3 w-3 mr-1" />
        {labels[status as keyof typeof labels] || status}
      </span>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">SMS Campaigns</h1>
            <p className="text-gray-600">Manage your SMS marketing campaigns</p>
          </div>
          <Button
            onClick={() => router.push('/dashboard/sms/new')}
            className="bg-green-600 hover:bg-green-700"
          >
            <Plus className="h-4 w-4 mr-2" />
            New Campaign
          </Button>
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Campaigns</p>
                  <div className="text-2xl font-bold">{stats.totalCampaigns}</div>
                </div>
                <MessageSquare className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Messages Sent</p>
                  <div className="text-2xl font-bold text-green-600">{stats.totalSent.toLocaleString()}</div>
                </div>
                <Send className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Recipients</p>
                  <div className="text-2xl font-bold text-purple-600">{stats.totalRecipients.toLocaleString()}</div>
                </div>
                <div className="h-8 w-8 bg-purple-100 rounded-full flex items-center justify-center">
                  <span className="text-purple-600 font-bold text-sm">R</span>
                </div>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Success Rate</p>
                  <div className="text-2xl font-bold text-orange-600">{stats.successRate.toFixed(1)}%</div>
                </div>
                <BarChart3 className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="p-6">
            <div className="flex flex-col md:flex-row gap-4">
              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Search campaigns by title or message..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10"
                />
              </div>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-brand-500"
              >
                <option value="">All Status</option>
                <option value="pending">Pending</option>
                <option value="sending">Sending</option>
                <option value="completed">Completed</option>
                <option value="failed">Failed</option>
              </select>

              {/* Clear Filters */}
              {(searchQuery || statusFilter) && (
                <Button
                  variant="outline"
                  onClick={() => {
                    setSearchQuery('')
                    setStatusFilter('')
                  }}
                >
                  Clear Filters
                </Button>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Campaigns Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>SMS Campaigns ({filteredCampaigns.length})</span>
              {loading && (
                <span className="text-sm text-gray-500 flex items-center">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-brand-500 mr-2"></div>
                  Loading...
                </span>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center py-8">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500 mx-auto"></div>
                <p className="mt-2 text-gray-500">Loading SMS campaigns...</p>
              </div>
            ) : filteredCampaigns.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <MessageSquare className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p className="text-lg">
                  {campaigns.length === 0 ? 'No SMS campaigns found' : 'No campaigns match your filters'}
                </p>
                <p className="text-sm mt-2">
                  {campaigns.length === 0 
                    ? "Create your first SMS campaign to reach your customers"
                    : "Try adjusting your search or filter criteria"
                  }
                </p>
                <div className="mt-4">
                  <Button
                    onClick={() => router.push('/dashboard/sms/new')}
                    className="bg-green-600 hover:bg-green-700"
                  >
                    <Plus className="h-4 w-4 mr-2" />
                    Create First Campaign
                  </Button>
                </div>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Campaign
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Recipients
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Sent
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Created
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredCampaigns.map((campaign) => (
                      <tr key={campaign.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div>
                            <div className="text-sm font-medium text-gray-900">
                              {campaign.title}
                            </div>
                            <div className="text-sm text-gray-500">
                              {campaign.message.length > 50 
                                ? `${campaign.message.substring(0, 50)}...`
                                : campaign.message
                              }
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {campaign.recipient_count.toLocaleString()}
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="text-sm text-gray-900">
                            {campaign.sent_count.toLocaleString()}
                          </div>
                          <div className="text-sm text-gray-500">
                            {campaign.recipient_count > 0 
                              ? `${((campaign.sent_count / campaign.recipient_count) * 100).toFixed(1)}%`
                              : '0%'
                            }
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getStatusBadge(campaign.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDateTime(campaign.created_at)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex space-x-2">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => router.push(`/dashboard/sms/${campaign.id}`)}
                              title="View campaign details"
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => deleteCampaign(campaign.id, campaign.title)}
                              className="text-red-600 hover:text-red-900"
                              title="Delete campaign"
                            >
                              <XCircle className="h-4 w-4" />
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* SMS Balance Info */}
        <Card className="bg-gradient-to-r from-green-50 to-blue-50 border-green-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-lg font-semibold text-gray-900">SMS Balance</h3>
                <p className="text-gray-600">
                  Current balance: <span className="font-bold text-green-600">
                    {balanceLoading ? (
                      <span className="text-gray-400">Loading...</span>
                    ) : (
                      `KES ${parseFloat(smsBalance).toLocaleString('en-KE', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`
                    )}
                  </span>
                </p>
                <p className="text-sm text-gray-500 mt-1">
                  Cost per SMS: KES 1.50 | {parseFloat(smsBalance) < 10 && 'Low balance - '}Top up your balance to send campaigns
                </p>
              </div>
              <div className="flex space-x-2">
                <Button 
                  variant="outline"
                  size="sm"
                  onClick={loadSMSBalance}
                  disabled={balanceLoading}
                  title="Refresh balance"
                >
                  <RefreshCw className={`h-4 w-4 mr-2 ${balanceLoading ? 'animate-spin' : ''}`} />
                  Refresh
                </Button>
                <Button 
                  variant="outline"
                  onClick={() => {
                    // Open Africa's Talking pricing page
                    window.open('https://account.africastalking.com/apps/sandbox/sms/pricing', '_blank')
                  }}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  View Pricing
                </Button>
                <Button 
                  className="bg-green-600 hover:bg-green-700"
                  onClick={handleTopUpBalance}
                >
                  <ExternalLink className="h-4 w-4 mr-2" />
                  Top Up Balance
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Debug Info (Development Only) */}
        {process.env.NODE_ENV === 'development' && (
          <Card className="bg-gray-100">
            <CardHeader>
              <CardTitle className="text-sm">Debug Info</CardTitle>
            </CardHeader>
            <CardContent className="text-xs">
              <p>Total campaigns loaded: {campaigns.length}</p>
              <p>Filtered campaigns: {filteredCampaigns.length}</p>
              <p>Search query: "{searchQuery}"</p>
              <p>Status filter: "{statusFilter}"</p>
              <p>Last updated: {new Date().toLocaleTimeString()}</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  )
}