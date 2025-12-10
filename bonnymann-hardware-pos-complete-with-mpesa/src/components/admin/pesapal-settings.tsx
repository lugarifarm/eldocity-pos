// FILE: src/components/admin/pesapal-settings.tsx
// ADMIN PESAPAL CONFIGURATION COMPONENT

'use client'

import { useState, useEffect } from 'react'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Badge } from '@/components/ui/badge'
import { 
  Settings, 
  Key, 
  Globe, 
  Shield, 
  CheckCircle, 
  XCircle,
  Loader2,
  ExternalLink,
  AlertTriangle
} from 'lucide-react'
import { toast } from 'react-hot-toast'
import { createClient } from '@/lib/supabase/client'
import { encrypt } from '@/lib/utils/encryption'

interface PesapalSettings {
  id?: string
  consumer_key_encrypted?: string
  consumer_secret_encrypted?: string
  environment: 'sandbox' | 'production'
  ipn_url?: string
  callback_url?: string
  notification_id?: string
  is_active: boolean
}

export function PesapalSettingsAdmin() {
  const [settings, setSettings] = useState<PesapalSettings>({
    environment: 'sandbox',
    is_active: false
  })
  const [formData, setFormData] = useState({
    consumer_key: '',
    consumer_secret: '',
    environment: 'sandbox' as 'sandbox' | 'production',
    is_active: false
  })
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [testing, setTesting] = useState(false)
  const [connectionStatus, setConnectionStatus] = useState<'unknown' | 'connected' | 'failed'>('unknown')

  const supabase = createClient()

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      setLoading(true)
      
      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) return

      // For now, use user.id as tenant_id until proper tenant setup
      const tenantId = user.id

      // Load Pesapal settings
      const { data, error } = await (supabase as any)
        .from('pesapal_settings')
        .select('*')
        .eq('tenant_id', tenantId)
        .single()

      if (error && error.code !== 'PGRST116') {
        console.error('Error loading settings:', error)
        return
      }

      if (data) {
        setSettings(data)
        setFormData({
          consumer_key: '', // Don't show encrypted keys
          consumer_secret: '',
          environment: data.environment,
          is_active: data.is_active
        })
      }

    } catch (error) {
      console.error('Failed to load settings:', error)
      toast.error('Failed to load Pesapal settings')
    } finally {
      setLoading(false)
    }
  }

  const saveSettings = async () => {
    try {
      setSaving(true)

      // Get current user
      const { data: { user } } = await supabase.auth.getUser()
      if (!user) {
        toast.error('You must be logged in')
        return
      }

      // For now, use user.id as tenant_id until proper tenant setup
      const tenantId = user.id

      // Validate required fields
      if (formData.is_active && (!formData.consumer_key || !formData.consumer_secret)) {
        toast.error('Consumer key and secret are required')
        return
      }

      // Prepare settings data
      const settingsData = {
        tenant_id: tenantId,
        environment: formData.environment,
        is_active: formData.is_active,
        callback_url: `${window.location.origin}/api/pesapal/callback`,
        updated_at: new Date().toISOString()
      }

      // Encrypt credentials if provided
      if (formData.consumer_key && formData.consumer_secret) {
        Object.assign(settingsData, {
          consumer_key_encrypted: encrypt(formData.consumer_key),
          consumer_secret_encrypted: encrypt(formData.consumer_secret)
        })
      }

      // Upsert settings
      const { data, error } = await (supabase as any)
        .from('pesapal_settings')
        .upsert(settingsData, {
          onConflict: 'tenant_id'
        })
        .select()
        .single()

      if (error) throw error

      setSettings(data)
      toast.success('Pesapal settings saved successfully')

      // Register IPN URL if active
      if (formData.is_active && formData.consumer_key && formData.consumer_secret) {
        await registerIPN()
      }

    } catch (error) {
      console.error('Save settings error:', error)
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const registerIPN = async () => {
    try {
      const ipnUrl = `${window.location.origin}/api/pesapal/ipn`
      
      const response = await fetch('/api/pesapal/register-ipn', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify({ ipnUrl })
      })

      if (!response.ok) {
        throw new Error('IPN registration failed')
      }

      const result = await response.json()
      toast.success('IPN URL registered successfully')
      
      // Reload settings to get the notification_id
      await loadSettings()

    } catch (error) {
      console.error('IPN registration error:', error)
      toast.error('Failed to register IPN URL')
    }
  }

  const testConnection = async () => {
    try {
      setTesting(true)
      setConnectionStatus('unknown')

      const response = await fetch('/api/pesapal/test-connection', {
        method: 'POST'
      })

      const result = await response.json()

      if (result.success) {
        setConnectionStatus('connected')
        toast.success('Connection successful!')
      } else {
        setConnectionStatus('failed')
        toast.error('Connection failed: ' + result.message)
      }

    } catch (error) {
      setConnectionStatus('failed')
      toast.error('Connection test failed')
    } finally {
      setTesting(false)
    }
  }

  if (loading) {
    return (
      <Card>
        <CardContent className="flex items-center justify-center py-8">
          <Loader2 className="h-6 w-6 animate-spin mr-2" />
          Loading Pesapal settings...
        </CardContent>
      </Card>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Pesapal Payment Configuration
          </CardTitle>
          <p className="text-sm text-gray-600">
            Configure Pesapal integration for secure payments via M-Pesa, Visa, and Mastercard
          </p>
        </CardHeader>
      </Card>

      {/* Settings Form */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Key className="h-5 w-5" />
            API Credentials
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Environment Selection */}
          <div className="space-y-2">
            <Label>Environment</Label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="sandbox"
                  checked={formData.environment === 'sandbox'}
                  onChange={(e) => setFormData({ ...formData, environment: 'sandbox' })}
                />
                <Badge variant="secondary">Sandbox (Testing)</Badge>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="radio"
                  value="production"
                  checked={formData.environment === 'production'}
                  onChange={(e) => setFormData({ ...formData, environment: 'production' })}
                />
                <Badge variant="default">Production (Live)</Badge>
              </label>
            </div>
          </div>

          {/* Consumer Key */}
          <div className="space-y-2">
            <Label htmlFor="consumer_key">Consumer Key</Label>
            <Input
              id="consumer_key"
              type="password"
              placeholder={settings.consumer_key_encrypted ? '••••••••••••••••' : 'Enter consumer key'}
              value={formData.consumer_key}
              onChange={(e) => setFormData({ ...formData, consumer_key: e.target.value })}
            />
          </div>

          {/* Consumer Secret */}
          <div className="space-y-2">
            <Label htmlFor="consumer_secret">Consumer Secret</Label>
            <Input
              id="consumer_secret"
              type="password"
              placeholder={settings.consumer_secret_encrypted ? '••••••••••••••••' : 'Enter consumer secret'}
              value={formData.consumer_secret}
              onChange={(e) => setFormData({ ...formData, consumer_secret: e.target.value })}
            />
          </div>

          {/* Active Status */}
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label>Enable Pesapal Payments</Label>
              <p className="text-sm text-gray-600">
                Allow customers to pay using M-Pesa, Visa, and Mastercard
              </p>
            </div>
            <Switch
              checked={formData.is_active}
              onCheckedChange={(checked) => setFormData({ ...formData, is_active: checked })}
            />
          </div>

          {/* Save Button */}
          <Button
            onClick={saveSettings}
            disabled={saving}
            className="w-full"
          >
            {saving ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Saving...
              </>
            ) : (
              <>
                <Shield className="h-4 w-4 mr-2" />
                Save Configuration
              </>
            )}
          </Button>
        </CardContent>
      </Card>

      {/* Status & Testing */}
      {settings.id && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Globe className="h-5 w-5" />
              Connection Status
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Current Status */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label>Status</Label>
                <div className="flex items-center gap-2 mt-1">
                  {settings.is_active ? (
                    <>
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-green-600">Active</span>
                    </>
                  ) : (
                    <>
                      <XCircle className="h-4 w-4 text-gray-400" />
                      <span className="text-gray-600">Inactive</span>
                    </>
                  )}
                </div>
              </div>
              
              <div>
                <Label>Environment</Label>
                <div className="mt-1">
                  <Badge variant={settings.environment === 'production' ? 'default' : 'secondary'}>
                    {settings.environment}
                  </Badge>
                </div>
              </div>
            </div>

            {/* IPN Status */}
            {settings.notification_id && (
              <div>
                <Label>IPN Status</Label>
                <div className="flex items-center gap-2 mt-1">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-green-600">Configured</span>
                  <code className="text-xs bg-gray-100 px-2 py-1 rounded">
                    {settings.notification_id}
                  </code>
                </div>
              </div>
            )}

            {/* Test Connection */}
            <div className="flex items-center justify-between pt-4 border-t">
              <div>
                <Label>Test Connection</Label>
                <p className="text-sm text-gray-600">
                  Verify your credentials work with Pesapal
                </p>
              </div>
              <div className="flex items-center gap-2">
                {connectionStatus === 'connected' && (
                  <Badge className="bg-green-600">
                    <CheckCircle className="h-3 w-3 mr-1" />
                    Connected
                  </Badge>
                )}
                {connectionStatus === 'failed' && (
                  <Badge variant="destructive">
                    <XCircle className="h-3 w-3 mr-1" />
                    Failed
                  </Badge>
                )}
                <Button
                  onClick={testConnection}
                  disabled={testing || !settings.is_active}
                  variant="outline"
                  size="sm"
                >
                  {testing ? (
                    <>
                      <Loader2 className="h-3 w-3 animate-spin mr-1" />
                      Testing...
                    </>
                  ) : (
                    'Test Connection'
                  )}
                </Button>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Help & Documentation */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ExternalLink className="h-5 w-5" />
            Help & Documentation
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium">Getting Started</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Sign up at pesapal.com</li>
                <li>• Get your API credentials</li>
                <li>• Test in sandbox mode first</li>
                <li>• Switch to production when ready</li>
              </ul>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium">Supported Methods</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• M-Pesa (Kenya)</li>
                <li>• Visa & Mastercard</li>
                <li>• Bank transfers</li>
                <li>• Mobile money</li>
              </ul>
            </div>
          </div>

          {formData.environment === 'production' && (
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertTriangle className="h-5 w-5 text-yellow-600 mt-0.5" />
                <div>
                  <h4 className="font-medium text-yellow-800">Production Mode</h4>
                  <p className="text-sm text-yellow-700">
                    You're configuring production credentials. Ensure your Pesapal account is approved for live transactions.
                  </p>
                </div>
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}