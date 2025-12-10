-- ============================================================================
-- ASSIGN ALL USERS TO ELDOCITY PAINTS & HARDWARE TENANT
-- ============================================================================
-- This script updates all existing users to use the Eldocity tenant_id
-- Tenant ID: 230850db-d528-4ed2-bc29-b786762dce8
-- Tenant Name: Eldocity Paints & Hardware
-- ============================================================================

UPDATE profiles
SET tenant_id = '230850db-d528-4ed2-bc29-b786762dce8'::uuid;

