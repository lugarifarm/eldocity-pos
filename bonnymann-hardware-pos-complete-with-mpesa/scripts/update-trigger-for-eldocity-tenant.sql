-- ============================================================================
-- UPDATE TRIGGER TO ASSIGN ELDOCITY TENANT_ID TO NEW USERS
-- ============================================================================
-- This script updates the database trigger to automatically assign
-- the Eldocity Paints & Hardware tenant_id to all newly created users
-- Tenant ID: 230850db-d528-4ed2-bc29-b786762dce8
-- ============================================================================

-- Step 1: Update the trigger function to assign Eldocity tenant_id
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger AS $$
DECLARE
  eldocity_tenant_id UUID := '230850db-d528-4ed2-bc29-b786762dce8'::uuid;
BEGIN
  INSERT INTO public.profiles (id, email, full_name, role, tenant_id)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', ''),
    'cashier'::user_role,  -- Default role
    eldocity_tenant_id     -- Always assign to Eldocity tenant
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
EXCEPTION
  WHEN OTHERS THEN
    -- Log error but don't fail user creation
    RAISE WARNING 'Error creating profile: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Step 2: Ensure the trigger exists
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- Step 3: Verify the trigger was created
SELECT 
  trigger_name,
  event_manipulation,
  action_timing,
  action_statement
FROM information_schema.triggers
WHERE event_object_table = 'users'
  AND event_object_schema = 'auth'
  AND trigger_name = 'on_auth_user_created';

-- Step 4: Show the function definition to verify tenant_id is set
SELECT 
  p.proname as function_name,
  pg_get_functiondef(p.oid) as function_definition
FROM pg_proc p
JOIN pg_namespace n ON p.pronamespace = n.oid
WHERE n.nspname = 'public'
  AND p.proname = 'handle_new_user';

