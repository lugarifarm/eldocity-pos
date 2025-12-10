// FILE: src/contexts/TenantContext.tsx
// RESTORED DATABASE-BASED TENANT CONTEXT WITH PROPER TYPES

'use client'

import { createContext, useContext, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'

// Tenant interface matching your actual database structure
interface Tenant {
  id: string
  name: string
  slug: string
  business_name: string
  business_email: string | null
  business_phone: string | null
  business_address: string | null
  logo_url: string | null
  primary_color: string | null
  currency: string | null
  tax_rate: number | null
  is_active: boolean | null
  subscription_plan: string | null
  created_at: string | null
  updated_at: string | null
  domain: string | null
  settings: any | null
}

interface TenantContextType {
  tenant: Tenant | null
  loading: boolean
  error: string | null
}

const TenantContext = createContext<TenantContextType>({
  tenant: null,
  loading: true,
  error: null,
})

export function TenantProvider({ children }: { children: React.ReactNode }) {
  const [tenant, setTenant] = useState<Tenant | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const supabase = createClient()

  useEffect(() => {
    loadTenant()
  }, [])

  const loadTenant = async () => {
    try {
      setLoading(true)
      setError(null)

      // Get tenant ID from environment
      const tenantId = process.env.NEXT_PUBLIC_TENANT_ID
      
      if (!tenantId) {
        throw new Error('Tenant ID not found in environment variables')
      }

      // Query the tenants table using tenant ID
      const { data, error: fetchError } = await supabase
        .from('tenants')
        .select('*')
        .eq('id', tenantId)
        .eq('is_active', true)
        .single()

      if (fetchError) {
        if (fetchError.code === 'PGRST116') {
          throw new Error('Tenant not found or inactive')
        }
        throw fetchError
      }

      if (!data) {
        throw new Error('No tenant data returned')
      }

      setTenant(data)

      // Apply tenant branding
      applyTenantBranding(data)

    } catch (err) {
      console.error('Error loading tenant:', err)
      setError(err instanceof Error ? err.message : 'Failed to load tenant')
      
      // Fallback to environment variables if database query fails
      const fallbackTenant: Tenant = {
        id: process.env.NEXT_PUBLIC_TENANT_ID || '',
        name: process.env.NEXT_PUBLIC_BUSINESS_NAME || 'POS System',
        slug: process.env.NEXT_PUBLIC_BUSINESS_NAME?.toLowerCase().replace(/[^a-z0-9]/g, '-') || 'pos',
        business_name: process.env.NEXT_PUBLIC_BUSINESS_NAME || 'POS System',
        business_email: null,
        business_phone: null,
        business_address: null,
        logo_url: null,
        primary_color: process.env.NEXT_PUBLIC_PRIMARY_COLOR || '#0ea5e9',
        currency: 'KES',
        tax_rate: 16,
        is_active: true,
        subscription_plan: 'basic',
        created_at: null,
        updated_at: null,
        domain: null,
        settings: null
      }
      
      setTenant(fallbackTenant)
      applyTenantBranding(fallbackTenant)
    } finally {
      setLoading(false)
    }
  }

  return (
    <TenantContext.Provider value={{ tenant, loading, error }}>
      {children}
    </TenantContext.Provider>
  )
}

export function useTenant() {
  const context = useContext(TenantContext)
  if (!context) {
    throw new Error('useTenant must be used within a TenantProvider')
  }
  return context
}

// Helper hook to get current tenant ID
export function useTenantId() {
  const { tenant } = useTenant()
  return tenant?.id || process.env.NEXT_PUBLIC_TENANT_ID
}

// Helper hook to check if user belongs to tenant
export function useIsTenantUser() {
  const { tenant } = useTenant()
  return Boolean(tenant?.is_active)
}

// Helper function to apply tenant branding
export function applyTenantBranding(tenant: Tenant | null) {
  if (!tenant || typeof document === 'undefined') return

  // Apply primary color to CSS custom properties
  const root = document.documentElement
  if (tenant.primary_color) {
    root.style.setProperty('--primary-color', tenant.primary_color)
  }
  
  // Update page title
  document.title = `${tenant.business_name || tenant.name} - POS System`
  
  // Update meta theme color for mobile browsers
  let themeColorMeta = document.querySelector('meta[name="theme-color"]')
  if (!themeColorMeta) {
    themeColorMeta = document.createElement('meta')
    themeColorMeta.setAttribute('name', 'theme-color')
    document.head.appendChild(themeColorMeta)
  }
  themeColorMeta.setAttribute('content', tenant.primary_color || '#0ea5e9')
}