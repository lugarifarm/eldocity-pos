// Admin Supabase client with service role key
// Use this for admin operations that require elevated permissions

import { createClient } from '@supabase/supabase-js'
import { Database } from '@/types/database'

/**
 * Create an admin Supabase client with service role key
 * This bypasses RLS and has full admin access
 * WARNING: Only use in server-side API routes with proper authorization checks
 */
export function createAdminSupabaseClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
  const supabaseServiceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY

  if (!supabaseUrl || !supabaseServiceRoleKey) {
    throw new Error(
      'Missing Supabase admin credentials. NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.'
    )
  }

  return createClient<Database>(supabaseUrl, supabaseServiceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  })
}

