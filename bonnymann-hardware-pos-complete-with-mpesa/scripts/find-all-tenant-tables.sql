-- ============================================================================
-- FIND ALL TABLES WITH TENANT_ID COLUMN
-- ============================================================================
-- This query identifies all tables that reference tenant_id
-- This is important for safely swapping tenant IDs
-- ============================================================================

-- Find all tables with tenant_id column
SELECT 
    table_name,
    column_name,
    data_type,
    is_nullable
FROM information_schema.columns
WHERE table_schema = 'public'
  AND column_name = 'tenant_id'
ORDER BY table_name;

-- Find all foreign key constraints on tenant_id
SELECT
    tc.table_name,
    kcu.column_name,
    ccu.table_name AS foreign_table_name,
    ccu.column_name AS foreign_column_name,
    tc.constraint_name
FROM information_schema.table_constraints AS tc
JOIN information_schema.key_column_usage AS kcu
  ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage AS ccu
  ON ccu.constraint_name = tc.constraint_name
WHERE tc.constraint_type = 'FOREIGN KEY'
  AND tc.table_schema = 'public'
  AND kcu.column_name = 'tenant_id'
ORDER BY tc.table_name;

