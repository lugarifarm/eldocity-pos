// FILE: src/lib/businessSettings.ts
// FIXED BUSINESS SETTINGS WITH ELDOCITY DEFAULTS

export interface BusinessSettings {
  business_name: string
  business_address: string
  business_phone: string
  business_email: string
  business_website: string
  logo_url?: string
  primary_color: string
  invoice_prefix: string
  invoice_terms: string
  tax_rate: number
  currency: string
  default_due_days: number
}

// Default Eldocity business settings
export const DEFAULT_BUSINESS_SETTINGS: BusinessSettings = {
  business_name: 'Eldocity Paints & Hardware',
  business_address: 'P.O Box 7973-30100 Eldoret',
  business_phone: '0769890350',
  business_email: 'eldocitypaintsandhardware@gmail.com',
  business_website: 'www.eldocity.shop',
  logo_url: undefined,
  primary_color: '#059669',
  invoice_prefix: 'ELD',
  invoice_terms: 'Payment is due within 30 days of invoice date.\nLate payments may incur additional charges.\nThank you for choosing Eldocity Paints & Hardware.',
  tax_rate: 16,
  currency: 'KES',
  default_due_days: 30
}

// Function to get business settings with Eldocity fallback
export function getDefaultBusinessSettings(): BusinessSettings {
  return DEFAULT_BUSINESS_SETTINGS
}
