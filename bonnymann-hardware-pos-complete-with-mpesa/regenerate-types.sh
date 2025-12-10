#!/bin/bash
# Script to regenerate Supabase TypeScript types

set -e

echo "🔄 Regenerating Supabase TypeScript types..."

# Check if Supabase CLI is available (try npx first, then local, then global)
if ! npx supabase --version &> /dev/null 2>&1 && [ ! -f node_modules/.bin/supabase ] && ! command -v supabase &> /dev/null; then
    echo "📦 Installing Supabase CLI locally..."
    npm install --save-dev supabase --legacy-peer-deps
fi

# Check if .env.local exists
if [ ! -f .env.local ]; then
    echo "⚠️  .env.local not found. Please create it with:"
    echo "   NEXT_PUBLIC_SUPABASE_URL=your-url"
    echo "   NEXT_PUBLIC_SUPABASE_ANON_KEY=your-key"
    exit 1
fi

# Load environment variables
export $(cat .env.local | grep -v '^#' | xargs)

# Use npx if available, otherwise try local or global
SUPABASE_CMD="npx supabase"
if ! npx supabase --version &> /dev/null 2>&1; then
    if [ -f node_modules/.bin/supabase ]; then
        SUPABASE_CMD="node_modules/.bin/supabase"
    elif command -v supabase &> /dev/null; then
        SUPABASE_CMD="supabase"
    else
        echo "❌ Supabase CLI not found. Please install it:"
        echo "   npm install --save-dev supabase"
        exit 1
    fi
fi

# Check if project is linked
if [ ! -f .supabase/config.toml ]; then
    echo "📋 Linking Supabase project..."
    echo "Please enter your project reference (find it in your Supabase dashboard URL):"
    read -r PROJECT_REF
    $SUPABASE_CMD link --project-ref "$PROJECT_REF"
fi

# Generate types
echo "📝 Generating types from Supabase..."
$SUPABASE_CMD gen types typescript --linked > src/types/database.ts

if [ $? -eq 0 ]; then
    echo "✅ Types generated successfully!"
    echo "📁 Saved to: src/types/database.ts"
    echo ""
    echo "Next steps:"
    echo "1. Restart TypeScript server in your IDE"
    echo "2. Run: npm run build"
    echo "3. Review and remove temporary 'as any' casts where types now work"
else
    echo "❌ Failed to generate types"
    echo "Try manual method from regenerate-types.md"
    exit 1
fi

