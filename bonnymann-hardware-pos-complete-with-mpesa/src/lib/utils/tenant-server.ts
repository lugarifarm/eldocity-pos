// FILE: src/lib/utils/tenant-server.ts
// SERVER-SIDE ONLY - For use in API routes and server components

import { createServerSupabaseClient } from '@/lib/supabase/server'

/**
 * Get the current user's tenant_id (for API routes and server components)
 * Tries environment variable first, then falls back to user session
 * @returns tenant_id string or null if not found
 */
export async function getServerUserTenantId(): Promise<string | null> {
  // PRIORITY 1: Check environment variable first (fastest and most reliable)
  const envTenantId = process.env.NEXT_PUBLIC_TENANT_ID
  if (envTenantId) {
    console.log('[Tenant] Using tenant ID from environment:', envTenantId)
    return envTenantId
  }

  // PRIORITY 2: Try to get from user session/profile
  try {
    const supabase = await createServerSupabaseClient()
    
    const { data: { user }, error: userError } = await supabase.auth.getUser()
    
    if (userError || !user) {
      console.error('[Tenant] Error getting user:', userError)
      return null
    }

    const { data: profile, error: profileError } = await (supabase as any)
      .from('profiles')
      .select('tenant_id')
      .eq('id', user.id)
      .single()

    if (profileError) {
      console.error('[Tenant] Error getting profile:', profileError)
      // If no profile, try using user.id as tenant_id (fallback)
      console.log('[Tenant] Using user.id as tenant_id fallback:', user.id)
      return user.id
    }

    const tenantId = profile?.tenant_id || user.id
    console.log('[Tenant] Using tenant ID from profile:', tenantId)
    return tenantId
  } catch (error) {
    console.error('[Tenant] Error in getServerUserTenantId:', error)
    return null
  }
}

