// FILE: src/lib/utils/tenant-client.ts
// CLIENT-SIDE ONLY - Safe for use in client components

import { createClient } from '@/lib/supabase/client'

/**
 * Get the current user's tenant_id (client-side)
 * @returns tenant_id string or null if not found
 */
export async function getUserTenantId(): Promise<string | null> {
  try {
    // PRIORITY 1: Check environment variable first (fastest and most reliable)
    const envTenantId = process.env.NEXT_PUBLIC_TENANT_ID
    if (envTenantId) {
      return envTenantId
    }

    // PRIORITY 2: Try to get from user profile
    const supabase = createClient()
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      console.error('[Tenant] Error getting user:', userError)
      return null
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('tenant_id')
      .eq('id', user.id)
      .single()

    if (profileError) {
      console.error('[Tenant] Error getting profile:', profileError)
      return null
    }

    return profile?.tenant_id || null
  } catch (error) {
    console.error('[Tenant] Error in getUserTenantId:', error)
    return process.env.NEXT_PUBLIC_TENANT_ID || null
  }
}

/**
 * Validate that a tenant_id exists and is valid (client-side)
 * @param tenantId - The tenant ID to validate
 * @returns boolean indicating if tenant is valid
 */
export async function validateTenantId(tenantId: string): Promise<boolean> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('tenants')
      .select('id, is_active')
      .eq('id', tenantId)
      .single()

    if (error || !data) {
      console.error('[Tenant] Validation failed:', error)
      return false
    }

    return data.is_active === true
  } catch (error) {
    console.error('[Tenant] Error validating tenant:', error)
    return false
  }
}

/**
 * Get user's tenant info (client-side)
 * @returns Tenant object or null
 */
export async function getUserTenant() {
  try {
    const supabase = createClient()
    
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      return null
    }

    // Get user's profile with tenant
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('tenant_id, tenants(*)')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      return null
    }

    return profile.tenants
  } catch (error) {
    console.error('[Tenant] Error getting user tenant:', error)
    return null
  }
}

