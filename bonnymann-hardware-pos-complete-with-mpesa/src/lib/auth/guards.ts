// Role-based access guards for server components and API routes

import { createServerSupabaseClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import type { UserRole } from './roles'
import { hasRole, isAdmin } from './roles'

export interface AuthUser {
  id: string
  email: string | null
  role: UserRole | null
}

/**
 * Get authenticated user with role
 * Use in server components
 */
export async function getAuthUser(): Promise<AuthUser | null> {
  try {
    const supabase = await createServerSupabaseClient()
    
    const { data: { user }, error: authError } = await supabase.auth.getUser()
    
    if (authError || !user) {
      return null
    }

    // Get user profile with role
    const { data: profile } = await supabase
      .from('profiles')
      .select('role, email')
      .eq('id', user.id)
      .single()

    return {
      id: user.id,
      email: profile?.email || user.email,
      role: (profile?.role as UserRole) || null,
    }
  } catch (error) {
    console.error('Error getting auth user:', error)
    return null
  }
}

/**
 * Require authentication - redirects to login if not authenticated
 * Use in server components
 */
export async function requireAuth(): Promise<AuthUser> {
  const user = await getAuthUser()
  
  if (!user) {
    redirect('/auth/login')
  }
  
  return user
}

/**
 * Require specific role - redirects to login or unauthorized page
 * Use in server components
 */
export async function requireRole(requiredRole: UserRole): Promise<AuthUser> {
  const user = await requireAuth()
  
  if (!hasRole(user.role, requiredRole)) {
    redirect('/dashboard/unauthorized')
  }
  
  return user
}

/**
 * Require admin role
 * Use in server components
 */
export async function requireAdmin(): Promise<AuthUser> {
  return requireRole('admin')
}

/**
 * Check if user has role (for API routes)
 * Returns null if unauthorized, throws error for API routes
 */
export async function checkRole(requiredRole: UserRole): Promise<AuthUser | null> {
  const user = await getAuthUser()
  
  if (!user || !hasRole(user.role, requiredRole)) {
    return null
  }
  
  return user
}

/**
 * Check if user is admin (for API routes)
 */
export async function checkAdmin(): Promise<AuthUser | null> {
  const user = await getAuthUser()
  
  if (!user || !isAdmin(user.role)) {
    return null
  }
  
  return user
}

