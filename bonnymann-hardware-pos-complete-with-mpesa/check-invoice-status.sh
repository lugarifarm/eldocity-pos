#!/bin/bash
# FILE: check-invoice-status.sh
# Script to check what invoice functionality exists

echo "🔍 CHECKING INVOICE SYSTEM STATUS"
echo "=================================="

# Check if invoice pages exist
echo "📁 Checking Invoice Pages:"
if [ -d "src/app/dashboard/invoices" ]; then
    echo "✅ Invoice directory exists"
    ls -la src/app/dashboard/invoices/
else
    echo "❌ Invoice directory missing: src/app/dashboard/invoices/"
fi

# Check invoice components
echo -e "\n📦 Checking Invoice Components:"
if [ -d "src/components/invoices" ]; then
    echo "✅ Invoice components directory exists"
    ls -la src/components/invoices/
else
    echo "❌ Invoice components missing: src/components/invoices/"
fi

# Check invoice API routes
echo -e "\n🔌 Checking Invoice API Routes:"
if [ -d "src/app/api/invoices" ]; then
    echo "✅ Invoice API directory exists"
    ls -la src/app/api/invoices/
else
    echo "❌ Invoice API routes missing: src/app/api/invoices/"
fi

# Check invoice types
echo -e "\n📝 Checking Invoice Types:"
if grep -q "Invoice" src/types/index.ts 2>/dev/null; then
    echo "✅ Invoice types found in index.ts"
    grep -A 5 -B 5 "Invoice" src/types/index.ts
else
    echo "❌ Invoice types missing from src/types/index.ts"
fi

# Check database schema
echo -e "\n🗄️ Checking Database Schema:"
if grep -q "invoices" src/types/database.ts 2>/dev/null; then
    echo "✅ Invoice tables found in database.ts"
else
    echo "❌ Invoice tables missing from database.ts"
fi

# Check sidebar navigation
echo -e "\n📋 Checking Sidebar Navigation:"
if grep -q -i "invoice" src/components/layout/sidebar.tsx 2>/dev/null; then
    echo "✅ Invoice navigation found in sidebar"
else
    echo "❌ Invoice navigation missing from sidebar"
fi

echo -e "\n✅ Status check complete!"
echo "Run this script from your project root directory."
