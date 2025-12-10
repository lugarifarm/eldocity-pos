'use client'

import { useState, useEffect } from 'react'
import { createClient } from '@/lib/supabase/client'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { toast } from 'react-hot-toast'
import { useRouter } from 'next/navigation'
import {
  Building2,
  Mail,
  Phone,
  MapPin,
  Globe,
  Save,
  Loader2,
  Settings,
  RefreshCw,
  Palette,
  FileText,
  Percent,
  Calendar,
  DollarSign
} from 'lucide-react'
import { getBusinessSettings, saveBusinessSettings, initializeBusinessSettings, type BusinessSettingsRow } from '@/lib/services/business-settings-service'

export default function SettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [settings, setSettings] = useState<BusinessSettingsRow | null>(null)
  const [initializing, setInitializing] = useState(false)
  
  const supabase = createClient()
  const router = useRouter()

  useEffect(() => {
    loadSettings()
  }, [])

  const loadSettings = async () => {
    try {
      setLoading(true)
      
      // Get current user
      const { data: { user }, error: authError } = await supabase.auth.getUser()
      if (authError || !user) {
        toast.error('Please log in to access settings')
        router.push('/auth/login')
        return
      }

      // Try to load settings
      const loadedSettings = await getBusinessSettings()
      
      // If settings are defaults (id === 'default'), try to initialize
      if (loadedSettings.id === 'default') {
        setInitializing(true)
        const initialized = await initializeBusinessSettings()
        setSettings(initialized)
        setInitializing(false)
        if (initialized.id !== 'default') {
          toast.success('Default settings initialized')
        }
      } else {
        setSettings(loadedSettings)
      }
    } catch (error) {
      console.error('Error loading settings:', error)
      toast.error('Failed to load settings')
      // Set defaults as fallback
      const defaults = await getBusinessSettings()
      setSettings(defaults)
    } finally {
      setLoading(false)
    }
  }

  const handleSave = async () => {
    if (!settings) return

    try {
      setSaving(true)

      // Save settings
      const saved = await saveBusinessSettings({
        business_name: settings.business_name,
        business_address: settings.business_address,
        business_phone: settings.business_phone,
        business_email: settings.business_email,
        business_website: settings.business_website,
        logo_url: settings.logo_url,
        primary_color: settings.primary_color,
        secondary_color: settings.secondary_color,
        invoice_prefix: settings.invoice_prefix,
        invoice_terms: settings.invoice_terms,
        tax_rate: settings.tax_rate,
        default_due_days: settings.default_due_days,
        currency: settings.currency,
        date_format: settings.date_format,
      })

      setSettings(saved)
      toast.success('Settings saved successfully!')
    } catch (error) {
      console.error('Error saving settings:', error)
      toast.error('Failed to save settings')
    } finally {
      setSaving(false)
    }
  }

  const handleInputChange = (field: keyof BusinessSettingsRow, value: string | number | null) => {
    if (!settings) return
    setSettings({
      ...settings,
      [field]: value
    })
  }

  if (loading || initializing) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Loader2 className="h-8 w-8 animate-spin mx-auto mb-4 text-green-600" />
          <p className="text-gray-600">
            {initializing ? 'Initializing settings...' : 'Loading settings...'}
          </p>
        </div>
      </div>
    )
  }

  if (!settings) {
    return (
      <div className="text-center py-12">
        <Settings className="h-12 w-12 mx-auto mb-4 text-gray-400" />
        <h3 className="text-lg font-medium text-gray-900 mb-2">Settings Not Found</h3>
        <p className="text-gray-600 mb-4">Unable to load business settings.</p>
        <Button onClick={loadSettings} className="bg-green-600 hover:bg-green-700">
          <RefreshCw className="h-4 w-4 mr-2" />
          Retry
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-5xl mx-auto space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Business Settings</h1>
          <p className="text-gray-600 mt-1">Configure your business information for receipts, invoices, and branding</p>
        </div>

        {/* Business Information */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Building2 className="h-5 w-5 mr-2" />
              Business Information
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="business_name">Business Name *</Label>
              <Input
                id="business_name"
                value={settings.business_name}
                onChange={(e) => handleInputChange('business_name', e.target.value)}
                placeholder="Your Business Name"
                required
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="business_phone">
                  <Phone className="h-4 w-4 inline mr-1" />
                  Phone Number
                </Label>
                <Input
                  id="business_phone"
                  value={settings.business_phone || ''}
                  onChange={(e) => handleInputChange('business_phone', e.target.value)}
                  placeholder="0769890350"
                />
              </div>

              <div>
                <Label htmlFor="business_email">
                  <Mail className="h-4 w-4 inline mr-1" />
                  Email Address
                </Label>
                <Input
                  id="business_email"
                  type="email"
                  value={settings.business_email || ''}
                  onChange={(e) => handleInputChange('business_email', e.target.value)}
                  placeholder="eldocitypaintsandhardware@gmail.com"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="business_address">
                <MapPin className="h-4 w-4 inline mr-1" />
                Physical Address
              </Label>
              <Textarea
                id="business_address"
                value={settings.business_address || ''}
                onChange={(e) => handleInputChange('business_address', e.target.value)}
                placeholder="P.O Box 7973-30100 Eldoret"
                rows={3}
              />
            </div>

            <div>
              <Label htmlFor="business_website">
                <Globe className="h-4 w-4 inline mr-1" />
                Website
              </Label>
              <Input
                id="business_website"
                value={settings.business_website || ''}
                onChange={(e) => handleInputChange('business_website', e.target.value)}
                placeholder="www.eldocity.shop"
              />
            </div>
          </CardContent>
        </Card>

        {/* Branding */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Palette className="h-5 w-5 mr-2" />
              Branding
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label htmlFor="primary_color">Primary Brand Color</Label>
              <div className="flex gap-2">
                <Input
                  id="primary_color"
                  type="color"
                  value={settings.primary_color}
                  onChange={(e) => handleInputChange('primary_color', e.target.value)}
                  className="w-20 h-10"
                />
                <Input
                  value={settings.primary_color}
                  onChange={(e) => handleInputChange('primary_color', e.target.value)}
                  placeholder="#059669"
                  className="flex-1"
                />
              </div>
            </div>

            <div>
              <Label htmlFor="secondary_color">Secondary Brand Color</Label>
              <div className="flex gap-2">
                <Input
                  id="secondary_color"
                  type="color"
                  value={settings.secondary_color}
                  onChange={(e) => handleInputChange('secondary_color', e.target.value)}
                  className="w-20 h-10"
                />
                <Input
                  value={settings.secondary_color}
                  onChange={(e) => handleInputChange('secondary_color', e.target.value)}
                  placeholder="#047857"
                  className="flex-1"
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Invoice Settings */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="h-5 w-5 mr-2" />
              Invoice Settings
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <Label htmlFor="invoice_prefix">Invoice Prefix</Label>
                <Input
                  id="invoice_prefix"
                  value={settings.invoice_prefix}
                  onChange={(e) => handleInputChange('invoice_prefix', e.target.value)}
                  placeholder="ELD"
                />
                <p className="text-xs text-gray-500 mt-1">Prefix for invoice numbers (e.g., ELD-001)</p>
              </div>

              <div>
                <Label htmlFor="default_due_days">Default Due Days</Label>
                <Input
                  id="default_due_days"
                  type="number"
                  value={settings.default_due_days}
                  onChange={(e) => handleInputChange('default_due_days', parseInt(e.target.value) || 30)}
                  placeholder="30"
                />
                <p className="text-xs text-gray-500 mt-1">Days until invoice is due</p>
              </div>
            </div>

            <div>
              <Label htmlFor="invoice_terms">Invoice Terms & Conditions</Label>
              <Textarea
                id="invoice_terms"
                value={settings.invoice_terms}
                onChange={(e) => handleInputChange('invoice_terms', e.target.value)}
                placeholder="Payment is due within 30 days of invoice date..."
                rows={4}
              />
              <p className="text-xs text-gray-500 mt-1">Terms and conditions to display on invoices</p>
            </div>
          </CardContent>
        </Card>

        {/* Tax & Currency */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <Percent className="h-5 w-5 mr-2" />
              Tax & Currency
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <Label htmlFor="tax_rate">
                  <Percent className="h-4 w-4 inline mr-1" />
                  Tax Rate (%)
                </Label>
                <Input
                  id="tax_rate"
                  type="number"
                  step="0.01"
                  value={settings.tax_rate}
                  onChange={(e) => handleInputChange('tax_rate', parseFloat(e.target.value) || 0)}
                  placeholder="16"
                />
                <p className="text-xs text-gray-500 mt-1">Default tax rate for invoices</p>
              </div>

              <div>
                <Label htmlFor="currency">
                  <DollarSign className="h-4 w-4 inline mr-1" />
                  Currency
                </Label>
                <Input
                  id="currency"
                  value={settings.currency}
                  onChange={(e) => handleInputChange('currency', e.target.value)}
                  placeholder="KES"
                  maxLength={3}
                />
                <p className="text-xs text-gray-500 mt-1">Currency code (e.g., KES, USD)</p>
              </div>

              <div>
                <Label htmlFor="date_format">
                  <Calendar className="h-4 w-4 inline mr-1" />
                  Date Format
                </Label>
                <Input
                  id="date_format"
                  value={settings.date_format}
                  onChange={(e) => handleInputChange('date_format', e.target.value)}
                  placeholder="DD/MM/YYYY"
                />
                <p className="text-xs text-gray-500 mt-1">Date format for invoices</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Save Button */}
        <div className="flex justify-end space-x-4">
          <Button
            onClick={loadSettings}
            variant="outline"
            disabled={saving}
          >
            <RefreshCw className="h-4 w-4 mr-2" />
            Reset
          </Button>
          <Button
            onClick={handleSave}
            disabled={saving}
            className="bg-green-600 hover:bg-green-700"
          >
            {saving ? (
              <>
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                Saving...
              </>
            ) : (
              <>
                <Save className="mr-2 h-4 w-4" />
                Save Settings
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  )
}
