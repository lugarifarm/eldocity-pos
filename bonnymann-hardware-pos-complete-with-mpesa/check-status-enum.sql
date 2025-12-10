-- Check what values are valid for the status enum/type
-- Run this in Supabase SQL Editor

-- Method 1: Check if it's an enum type
SELECT 
    t.typname as enum_name,
    e.enumlabel as enum_value
FROM pg_type t 
JOIN pg_enum e ON t.oid = e.enumtypid
WHERE t.typname LIKE '%status%' OR t.typname LIKE '%sale%'
ORDER BY t.typname, e.enumsortorder;

-- Method 2: Check the column definition
SELECT 
    column_name,
    data_type,
    udt_name,
    column_default
FROM information_schema.columns
WHERE table_schema = 'public' 
  AND table_name = 'sales'
  AND column_name = 'status';

-- Method 3: Check existing status values in the table
SELECT DISTINCT status, COUNT(*) as count
FROM sales
GROUP BY status
ORDER BY count DESC;

-- Method 4: Get the full type definition
SELECT 
    n.nspname as schema_name,
    t.typname as type_name,
    t.typtype as type_type,
    CASE 
        WHEN t.typtype = 'e' THEN 'ENUM'
        WHEN t.typtype = 'c' THEN 'COMPOSITE'
        WHEN t.typtype = 'd' THEN 'DOMAIN'
        ELSE 'OTHER'
    END as type_category
FROM pg_type t
JOIN pg_namespace n ON t.typnamespace = n.oid
WHERE n.nspname = 'public'
  AND t.typname LIKE '%status%'
ORDER BY t.typname;

