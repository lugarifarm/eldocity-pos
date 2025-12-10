# Regenerating Supabase Types

This guide helps you regenerate TypeScript types from your Supabase database schema to fix type inference issues.

## Method 1: Using npx (Easiest - No Installation)

### Steps

1. **Generate types using npx** (no installation needed)
```bash
# If you have a project ID
npx supabase gen types typescript --project-id YOUR_PROJECT_ID > src/types/database.ts

# Or if project is linked
npx supabase gen types typescript --linked > src/types/database.ts
```

**Or use the provided script:**
```bash
./regenerate-types-npx.sh
```

## Method 1b: Using Local Supabase CLI

### Prerequisites
```bash
npm install --save-dev supabase --legacy-peer-deps
```

### Steps

1. **Link your project** (if not already linked)
```bash
npx supabase link --project-ref YOUR_PROJECT_REF
```

2. **Generate types**
```bash
# Generate types from your remote database
npx supabase gen types typescript --linked > src/types/database.ts
```

**Or use the provided script:**
```bash
./regenerate-types.sh
```

## Method 2: Using Supabase Dashboard

1. Go to your Supabase project dashboard
2. Navigate to **Settings** → **API**
3. Scroll down to **TypeScript types**
4. Copy the generated types
5. Paste into `src/types/database.ts`

## Method 3: Using API (Automated)

Create a script to fetch types from Supabase API:

```bash
# Save your project URL and anon key
export SUPABASE_URL="https://your-project.supabase.co"
export SUPABASE_ANON_KEY="your-anon-key"

# Generate types
curl -X GET "${SUPABASE_URL}/rest/v1/" \
  -H "apikey: ${SUPABASE_ANON_KEY}" \
  -H "Authorization: Bearer ${SUPABASE_ANON_KEY}" | \
  supabase gen types typescript --stdin > src/types/database.ts
```

## Method 4: Using @supabase/supabase-js with introspection

If you have database access, you can use the Supabase management API:

```typescript
// scripts/generate-types.ts
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

// Use Supabase CLI or API to generate types
```

## Quick Fix Script

Run this script to regenerate types:

```bash
chmod +x regenerate-types.sh
./regenerate-types.sh
```

## After Regenerating Types

1. **Restart TypeScript server** in your IDE
2. **Run build** to check for remaining errors:
   ```bash
   npm run build
   ```
3. **Update imports** if type paths changed
4. **Remove temporary `as any` casts** where types now work correctly

## Troubleshooting

### Types not updating?
- Clear `.next` cache: `rm -rf .next`
- Restart TypeScript server in VS Code: `Cmd/Ctrl + Shift + P` → "TypeScript: Restart TS Server"
- Check `tsconfig.json` includes the types file

### Still getting `never` types?
- Ensure your database schema matches what's in Supabase
- Check that all tables have proper primary keys
- Verify RLS policies aren't blocking type generation
- Try using the typed client wrapper instead: `getTypedClient()`

## Best Practices

1. **Regenerate types after schema changes**
2. **Commit types file** to version control
3. **Use typed client wrapper** for new code
4. **Gradually migrate** from `as any` to proper types

