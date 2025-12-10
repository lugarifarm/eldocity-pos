// FILE: src/lib/utils/tenant.ts
// RE-EXPORT FILE - Use tenant-client.ts for client components, tenant-server.ts for server components

// Re-export client-side functions (safe for client components)
export {
  getUserTenantId,
  validateTenantId,
  getUserTenant
} from './tenant-client'

// Re-export server-side functions (for server components and API routes)
export {
  getServerUserTenantId
} from './tenant-server'
