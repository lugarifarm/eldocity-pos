// Business Settings Service (CLIENT-SIDE ONLY)
// Handles loading and saving business settings with proper fallbacks

import { createClient } from '@/lib/supabase/client'
import { DEFAULT_BUSINESS_SETTINGS } from '@/lib/businessSettings'

export interface BusinessSettingsRow {
  id: string
  business_name: string
  business_address: string | null
  business_phone: string | null
  business_email: string | null
  business_website: string | null
  logo_url: string | null
  primary_color: string
  secondary_color: string
  invoice_prefix: string
  invoice_terms: string
  tax_rate: number
  default_due_days: number
  currency: string
  date_format: string
  tenant_id?: string | null
  created_at: string
  updated_at: string
}

/**
 * Get business settings (client-side)
 * Returns default settings if none found in database
 */
export async function getBusinessSettings(): Promise<BusinessSettingsRow> {
  try {
    const supabase = createClient()
    
    // Try to get settings - use first record if multiple exist
    const { data, error } = await (supabase as any)
      .from('business_settings')
      .select('*')
      .limit(1)
      .single()

    if (error && error.code !== 'PGRST116') {
      console.error('Error loading business settings:', error)
      // Return defaults on error
      return getDefaultSettings()
    }

    if (data) {
      return data as BusinessSettingsRow
    }

    // No settings found, return defaults
    return getDefaultSettings()
  } catch (error) {
    console.error('Error in getBusinessSettings:', error)
    return getDefaultSettings()
  }
}


/**
 * Create or update business settings
 */
export async function saveBusinessSettings(
  settings: Partial<BusinessSettingsRow>
): Promise<BusinessSettingsRow> {
  try {
    const supabase = createClient()
    
    // Check if settings exist
    const { data: existing } = await (supabase as any)
      .from('business_settings')
      .select('id')
      .limit(1)
      .single()

    if (existing?.id) {
      // Update existing settings
      const { data, error } = await (supabase as any)
        .from('business_settings')
        .update({
          ...settings,
          updated_at: new Date().toISOString(),
        })
        .eq('id', existing.id)
        .select()
        .single()

      if (error) throw error
      return data as BusinessSettingsRow
    } else {
      // Create new settings
      const { data, error } = await (supabase as any)
        .from('business_settings')
        .insert([{
          ...getDefaultSettings(),
          ...settings,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        }])
        .select()
        .single()

      if (error) throw error
      return data as BusinessSettingsRow
    }
  } catch (error) {
    console.error('Error saving business settings:', error)
    throw error
  }
}

/**
 * Get default business settings
 */
function getDefaultSettings(): BusinessSettingsRow {
  return {
    id: 'default',
    business_name: DEFAULT_BUSINESS_SETTINGS.business_name,
    business_address: DEFAULT_BUSINESS_SETTINGS.business_address,
    business_phone: DEFAULT_BUSINESS_SETTINGS.business_phone,
    business_email: DEFAULT_BUSINESS_SETTINGS.business_email,
    business_website: DEFAULT_BUSINESS_SETTINGS.business_website,
    logo_url: null,
    primary_color: DEFAULT_BUSINESS_SETTINGS.primary_color,
    secondary_color: '#047857',
    invoice_prefix: DEFAULT_BUSINESS_SETTINGS.invoice_prefix,
    invoice_terms: DEFAULT_BUSINESS_SETTINGS.invoice_terms,
    tax_rate: DEFAULT_BUSINESS_SETTINGS.tax_rate,
    default_due_days: DEFAULT_BUSINESS_SETTINGS.default_due_days,
    currency: DEFAULT_BUSINESS_SETTINGS.currency,
    date_format: 'DD/MM/YYYY',
    tenant_id: null,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  }
}

/**
 * Initialize default settings if none exist
 */
export async function initializeBusinessSettings(): Promise<BusinessSettingsRow> {
  try {
    const supabase = createClient()
    
    // Check if any settings exist
    const { data: existing } = await (supabase as any)
      .from('business_settings')
      .select('id')
      .limit(1)

    if (existing && existing.length > 0) {
      // Settings exist, return them
      return await getBusinessSettings()
    }

    // No settings exist, create defaults
    const defaultSettings = getDefaultSettings()
    const { data, error } = await (supabase as any)
      .from('business_settings')
      .insert([defaultSettings])
      .select()
      .single()

    if (error) {
      console.error('Error creating default settings:', error)
      return defaultSettings
    }

    return data as BusinessSettingsRow
  } catch (error) {
    console.error('Error initializing business settings:', error)
    return getDefaultSettings()
  }
}

