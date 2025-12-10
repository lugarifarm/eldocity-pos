'use client'

import { useState, useEffect } from 'react'
import { useRouter, useParams } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { 
  ArrowLeft, 
  MessageSquare, 
  Users, 
  CheckCircle, 
  XCircle, 
  Clock,
  Phone,
  DollarSign,
  Calendar,
  User
} from 'lucide-react'
import { createClient } from '@/lib/supabase/client'
import { formatDateTime } from '@/lib/utils'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'

interface SMSCampaign {
  id: string
  title: string
  message: string
  recipient_count: number
  sent_count: number
  status: string
  scheduled_at: string | null
  created_at: string
  updated_at: string
  created_by: string
}

interface SMSLog {
  id: string
  campaign_id: string
  phone: string
  message: string
  status: string
  response_data: any
  created_at: string
}

export default function SMSCampaignDetailPage() {
  const params = useParams()
  const router = useRouter()
  const campaignId = params.id as string
  
  const [campaign, setCampaign] = useState<SMSCampaign | null>(null)
  const [logs, setLogs] = useState<SMSLog[]>([])
  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState({
    total: 0,
    sent: 0,
    failed: 0,
    delivered: 0,
    queued: 0
  })

  const supabase = createClient()

  useEffect(() => {
    if (campaignId) {
      loadCampaignData()
    }
  }, [campaignId])

  const loadCampaignData = async () => {
    try {
      setLoading(true)
      
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant. Please log in again.')
        router.push('/dashboard/sms')
        return
      }

      // Load campaign
      const { data: campaignData, error: campaignError } = await supabase
        .from('sms_campaigns')
        .select('*')
        .eq('id', campaignId)
        .eq('tenant_id', tenantId) // CRITICAL: Tenant isolation
        .single()

      if (campaignError) {
        console.error('Error loading campaign:', campaignError)
        toast.error('Campaign not found')
        router.push('/dashboard/sms')
        return
      }

      setCampaign(campaignData as SMSCampaign)

      // Load SMS logs for this campaign
      const { data: logsData, error: logsError } = await supabase
        .from('sms_logs')
        .select('*')
        .eq('campaign_id', campaignId)
        .order('created_at', { ascending: false })

      if (logsError) {
        console.error('Error loading SMS logs:', logsError)
        toast.error('Failed to load SMS logs')
      } else {
        setLogs(logsData || [])
        
        // Calculate stats
        const statsData = {
          total: logsData?.length || 0,
          sent: logsData?.filter(log => log.status === 'success' || log.status === 'sent').length || 0,
          failed: logsData?.filter(log => log.status === 'failed').length || 0,
          delivered: logsData?.filter(log => log.status === 'delivered').length || 0,
          queued: logsData?.filter(log => log.status === 'queued').length || 0
        }
        setStats(statsData)
      }

    } catch (error) {
      console.error('Error loading campaign data:', error)
      toast.error('Failed to load campaign details')
    } finally {
      setLoading(false)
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
      sending: MessageSquare,
      completed: CheckCircle,
      failed: XCircle
    }

    const Icon = icons[status as keyof typeof icons] || Clock

    return (
      <span className={`inline-flex items-center px-3 py-1 text-sm font-medium rounded-full ${styles[status as keyof typeof styles] || styles.pending}`}>
        <Icon className="h-4 w-4 mr-2" />
        {labels[status as keyof typeof labels] || status}
      </span>
    )
  }

  const getLogStatusBadge = (status: string) => {
    const styles = {
      success: 'bg-green-100 text-green-800',
      sent: 'bg-blue-100 text-blue-800',
      delivered: 'bg-green-100 text-green-800',
      failed: 'bg-red-100 text-red-800',
      queued: 'bg-yellow-100 text-yellow-800'
    }
    
    const labels = {
      success: 'Sent',
      sent: 'Sent',
      delivered: 'Delivered',
      failed: 'Failed',
      queued: 'Queued'
    }

    const icons = {
      success: CheckCircle,
      sent: CheckCircle,
      delivered: CheckCircle,
      failed: XCircle,
      queued: Clock
    }

    const Icon = icons[status as keyof typeof icons] || Clock

    return (
      <span className={`inline-flex items-center px-2 py-1 text-xs font-medium rounded-full ${styles[status as keyof typeof styles] || styles.queued}`}>
        <Icon className="h-3 w-3 mr-1" />
        {labels[status as keyof typeof labels] || status}
      </span>
    )
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-brand-500 mx-auto"></div>
          <p className="mt-2 text-gray-500">Loading campaign details...</p>
        </div>
      </div>
    )
  }

  if (!campaign) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <MessageSquare className="h-12 w-12 mx-auto text-gray-300 mb-4" />
          <p className="text-lg text-gray-500">Campaign not found</p>
          <Button
            onClick={() => router.push('/dashboard/sms')}
            className="mt-4"
          >
            Back to Campaigns
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <Button
              variant="ghost"
              size="sm"
              onClick={() => router.push('/dashboard/sms')}
            >
              <ArrowLeft className="h-4 w-4 mr-2" />
              Back
            </Button>
            <div>
              <h1 className="text-2xl font-bold text-gray-900">{campaign.title}</h1>
              <p className="text-gray-600">SMS Campaign Details</p>
            </div>
          </div>
          {getStatusBadge(campaign.status)}
        </div>
      </div>

      <div className="max-w-7xl mx-auto p-6 space-y-6">
        {/* Campaign Overview */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Total Recipients</p>
                  <div className="text-2xl font-bold">{campaign.recipient_count.toLocaleString()}</div>
                </div>
                <Users className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Messages Sent</p>
                  <div className="text-2xl font-bold text-green-600">{campaign.sent_count.toLocaleString()}</div>
                </div>
                <CheckCircle className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Failed</p>
                  <div className="text-2xl font-bold text-red-600">{stats.failed}</div>
                </div>
                <XCircle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-gray-600">Success Rate</p>
                  <div className="text-2xl font-bold text-orange-600">
                    {campaign.recipient_count > 0 
                      ? `${((campaign.sent_count / campaign.recipient_count) * 100).toFixed(1)}%`
                      : '0%'
                    }
                  </div>
                </div>
                <MessageSquare className="h-8 w-8 text-orange-500" />
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Campaign Details */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <Card>
            <CardHeader>
              <CardTitle>Campaign Information</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-700">Title</label>
                <p className="mt-1 text-gray-900">{campaign.title}</p>
              </div>
              <div>
                <label className="text-sm font-medium text-gray-700">Message</label>
                <p className="mt-1 text-gray-900 whitespace-pre-wrap">{campaign.message}</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-700 flex items-center">
                    <Calendar className="h-4 w-4 mr-1" />
                    Created
                  </label>
                  <p className="mt-1 text-sm text-gray-600">{formatDateTime(campaign.created_at)}</p>
                </div>
                {campaign.scheduled_at && (
                  <div>
                    <label className="text-sm font-medium text-gray-700 flex items-center">
                      <Clock className="h-4 w-4 mr-1" />
                      Scheduled
                    </label>
                    <p className="mt-1 text-sm text-gray-600">{formatDateTime(campaign.scheduled_at)}</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Delivery Statistics</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Total Recipients</span>
                  <span className="font-medium">{stats.total}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Successfully Sent</span>
                  <span className="font-medium text-green-600">{stats.sent}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Delivered</span>
                  <span className="font-medium text-green-600">{stats.delivered}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Failed</span>
                  <span className="font-medium text-red-600">{stats.failed}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Queued</span>
                  <span className="font-medium text-yellow-600">{stats.queued}</span>
                </div>
                <div className="pt-2 border-t">
                  <div className="flex justify-between">
                    <span className="text-sm font-medium text-gray-700">Success Rate</span>
                    <span className="font-bold text-lg">
                      {stats.total > 0 
                        ? `${((stats.sent / stats.total) * 100).toFixed(1)}%`
                        : '0%'
                      }
                    </span>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* SMS Logs */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              <span>SMS Delivery Logs ({logs.length})</span>
              <Button
                variant="outline"
                size="sm"
                onClick={loadCampaignData}
              >
                Refresh
              </Button>
            </CardTitle>
          </CardHeader>
          <CardContent>
            {logs.length === 0 ? (
              <div className="text-center py-8 text-gray-500">
                <Phone className="h-12 w-12 mx-auto mb-4 text-gray-300" />
                <p>No SMS logs found for this campaign</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Phone Number
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Status
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Message ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Cost
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Sent At
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Error
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {logs.map((log) => (
                      <tr key={log.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <Phone className="h-4 w-4 mr-2 text-gray-400" />
                            <span className="text-sm font-medium text-gray-900">{log.phone}</span>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          {getLogStatusBadge(log.status)}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-600">
                            {log.response_data?.messageId || 'N/A'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-600">
                            {log.response_data?.cost || 'N/A'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {formatDateTime(log.created_at)}
                        </td>
                        <td className="px-6 py-4">
                          {log.response_data?.error && (
                            <span className="text-xs text-red-600" title={log.response_data.error}>
                              {log.response_data.error.length > 50 
                                ? `${log.response_data.error.substring(0, 50)}...`
                                : log.response_data.error
                              }
                            </span>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  )
}

