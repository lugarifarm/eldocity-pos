// Role-based access control utilities

export type UserRole = 'admin' | 'manager' | 'cashier'

export const ROLES = {
  ADMIN: 'admin' as const,
  MANAGER: 'manager' as const,
  CASHIER: 'cashier' as const,
} as const

// Role hierarchy (higher number = more permissions)
export const ROLE_HIERARCHY: Record<UserRole, number> = {
  admin: 3,
  manager: 2,
  cashier: 1,
}

// Check if user has required role or higher
export function hasRole(userRole: UserRole | null | undefined, requiredRole: UserRole): boolean {
  if (!userRole) return false
  return ROLE_HIERARCHY[userRole] >= ROLE_HIERARCHY[requiredRole]
}

// Check if user has exact role
export function isRole(userRole: UserRole | null | undefined, role: UserRole): boolean {
  return userRole === role
}

// Check if user is admin
export function isAdmin(userRole: UserRole | null | undefined): boolean {
  return userRole === ROLES.ADMIN
}

// Check if user is manager or admin
export function isManagerOrAdmin(userRole: UserRole | null | undefined): boolean {
  return hasRole(userRole, ROLES.MANAGER)
}

// Validate username format: username@eldocity.shop
export function isValidEldocityUsername(username: string): boolean {
  const pattern = /^[a-zA-Z0-9._-]+@eldocity\.shop$/
  return pattern.test(username)
}

// Extract username from email
export function extractUsername(email: string): string {
  return email.split('@')[0]
}

