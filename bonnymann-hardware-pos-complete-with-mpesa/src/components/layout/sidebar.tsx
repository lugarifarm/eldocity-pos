// FILE: src/components/layout/sidebar.tsx
// SIMPLE SOLUTION: Environment-Based Branding (No Database Calls)

'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import type { User } from '@supabase/supabase-js'
import { Profile } from '@/types'
import { cn } from '@/lib/utils'
import { createClient } from '@/lib/supabase/client'
import {
  BarChart3,
  CreditCard,
  Home,
  MessageSquare,
  Package,
  Settings,
  ShoppingCart,
  Store,
  Users,
  FileText,
  Receipt,
  TrendingUp,
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  UserCog,
  ShoppingBag,
} from 'lucide-react'
import { hasRole, type UserRole } from '@/lib/auth/roles'

interface SidebarProps {
  user: User
  profile: Profile | null
}

// Navigation items with role requirements
const navigation = [
  {
    name: 'Dashboard',
    href: '/dashboard',
    icon: Home,
    description: 'Overview and analytics',
    roles: ['admin', 'manager', 'cashier'] as UserRole[]
  },
  {
    name: 'Sales',
    href: '/dashboard/sales/new',
    icon: ShoppingCart,
    description: 'Process sales and transactions',
    roles: ['admin', 'manager', 'cashier'] as UserRole[]
  },
  {
    name: 'Inventory',
    href: '/dashboard/inventory',
    icon: Package,
    description: 'Manage products and stock',
    roles: ['admin', 'manager', 'cashier'] as UserRole[]
  },
  {
    name: 'Purchase Orders',
    href: '/dashboard/purchase-orders',
    icon: ShoppingBag,
    description: 'Create and manage purchase orders',
    roles: ['admin', 'manager'] as UserRole[]
  },
  {
    name: 'Customers',
    href: '/dashboard/customers',
    icon: Users,
    description: 'Customer management',
    roles: ['admin', 'manager', 'cashier'] as UserRole[]
  },
  {
    name: 'Invoices',
    href: '/dashboard/invoices',
    icon: FileText,
    description: 'Manage invoices and billing',
    roles: ['admin', 'manager', 'cashier'] as UserRole[]
  },
  {
    name: 'Receipts',
    href: '/dashboard/receipts',
    icon: Receipt,
    description: 'View and manage sales receipts',
    roles: ['admin', 'manager', 'cashier'] as UserRole[]
  },
  {
    name: 'Reports',
    href: '/dashboard/reports',
    icon: BarChart3,
    description: 'Financial reports and analytics',
    roles: ['admin', 'manager'] as UserRole[]
  },
  {
    name: 'Profit Analysis',
    href: '/dashboard/profit',
    icon: TrendingUp,
    description: 'Profit margin analysis and profitability',
    roles: ['admin', 'manager'] as UserRole[]
  },
  {
    name: 'SMS',
    href: '/dashboard/sms',
    icon: MessageSquare,
    description: 'Bulk SMS campaigns',
    roles: ['admin', 'manager'] as UserRole[]
  },
  {
    name: 'Expenses',
    href: '/dashboard/expenses',
    icon: CreditCard,
    description: 'Track business expenses',
    roles: ['admin', 'manager'] as UserRole[]
  },
  {
    name: 'Users',
    href: '/dashboard/users',
    icon: UserCog,
    description: 'Manage system users',
    roles: ['admin'] as UserRole[]
  },
  {
    name: 'Settings',
    href: '/dashboard/settings',
    icon: Settings,
    description: 'System configuration',
    roles: ['admin', 'manager'] as UserRole[]
  },
]

export function Sidebar({ user, profile }: SidebarProps) {
  const pathname = usePathname()
  const [isCollapsed, setIsCollapsed] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [quickStats, setQuickStats] = useState({
    lowStock: 0,
    todaySales: 0,
    pendingInvoices: 0
  })
  const [loading, setLoading] = useState(true)

  const supabase = createClient()
  
  // Get user role
  const userRole = (profile?.role as UserRole) || null
  
  // Filter navigation based on user role
  const filteredNavigation = navigation.filter(item => {
    if (!userRole) return false
    return item.roles.includes(userRole)
  })

  // Get branding from environment - instant, no database calls
  const businessName = process.env.NEXT_PUBLIC_BUSINESS_NAME || 'POS System'
  const businessTagline = process.env.NEXT_PUBLIC_BUSINESS_TAGLINE || 'Business Solutions'

  useEffect(() => {
    setMounted(true)
    loadQuickStats()
    
    // Refresh stats every 5 minutes
    const interval = setInterval(loadQuickStats, 5 * 60 * 1000)
    return () => clearInterval(interval)
  }, [])

  const loadQuickStats = async () => {
    try {
      // Get today's date range
      const today = new Date()
      const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate())
      const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate() + 1)

      // Load all products first, then filter for low stock on client side
      const { data: allProducts, error: productsError } = await supabase
        .from('products')
        .select('id, current_stock, minimum_stock')
        .eq('is_active', true)

      if (productsError) throw productsError

      // Filter low stock products on client side
      const lowStockProducts = allProducts?.filter(
        product => product.current_stock <= product.minimum_stock
      ) || []

      // Load today's sales total
      const { data: salesData, error: salesError } = await supabase
        .from('sales')
        .select('total_amount')
        .gte('created_at', startOfDay.toISOString())
        .lt('created_at', endOfDay.toISOString())
        .eq('status', 'completed')

      if (salesError) throw salesError

      // Load pending invoices count
      const { data: invoicesData } = await supabase
        .from('invoices')
        .select('id')
        .in('status', ['generated', 'sent'])

      const todaySalesTotal = salesData?.reduce((sum, sale) => sum + sale.total_amount, 0) || 0

      setQuickStats({
        lowStock: lowStockProducts.length,
        todaySales: todaySalesTotal,
        pendingInvoices: invoicesData?.length || 0
      })

    } catch (error) {
      console.error('Error loading quick stats:', error)
      setQuickStats({
        lowStock: 0,
        todaySales: 0,
        pendingInvoices: 0
      })
    } finally {
      setLoading(false)
    }
  }

  // Quick stats for sidebar
  const sidebarStats = [
    {
      name: 'Low Stock',
      value: loading ? '...' : quickStats.lowStock.toString(),
      icon: AlertTriangle,
      color: 'text-orange-600 bg-orange-100',
      href: '/dashboard/inventory?filter=low_stock'
    },
    {
      name: 'Today Sales',
      value: loading ? '...' : `KES ${quickStats.todaySales.toLocaleString()}`,
      icon: TrendingUp,
      color: 'text-green-600 bg-green-100',
      href: '/dashboard/reports?period=today'
    },
    {
      name: 'Pending Invoices',
      value: loading ? '...' : quickStats.pendingInvoices.toString(),
      icon: FileText,
      color: 'text-blue-600 bg-blue-100',
      href: '/dashboard/invoices?status=generated,sent'
    },
  ]

  if (!mounted) {
    return null
  }

  return (
    <>
      {/* Mobile sidebar backdrop */}
      <div className="lg:hidden fixed inset-0 bg-gray-900 bg-opacity-50 z-40" />

      {/* Sidebar */}
      <div
        className={cn(
          'fixed inset-y-0 left-0 z-50 bg-white shadow-xl transition-all duration-300 ease-in-out',
          isCollapsed ? 'w-16' : 'w-64'
        )}
      >
        {/* Sidebar header - BRANDING FROM ENVIRONMENT */}
        <div className="flex h-16 items-center justify-between px-4 border-b border-gray-200">
          {!isCollapsed && (
            <div className="flex items-center space-x-3">
              <div className="bg-green-600 p-2 rounded-lg">
                <Store className="h-6 w-6 text-white" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">{businessName}</h1>
                <p className="text-xs text-gray-500">{businessTagline}</p>
              </div>
            </div>
          )}
          
          {isCollapsed && (
            <div className="bg-green-600 p-2 rounded-lg mx-auto">
              <Store className="h-6 w-6 text-white" />
            </div>
          )}

          <button
            onClick={() => setIsCollapsed(!isCollapsed)}
            className="hidden lg:flex p-1.5 rounded-md hover:bg-gray-100 transition-colors"
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* User info */}
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="bg-green-100 p-2 rounded-full">
              <span className="text-green-600 font-medium text-sm">
                {profile?.full_name?.charAt(0) || user.email?.charAt(0).toUpperCase()}
              </span>
            </div>
            {!isCollapsed && (
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-gray-900 truncate">
                  {profile?.full_name || user.email}
                </p>
                <p className="text-xs text-gray-500 capitalize">
                  {userRole || 'User'}
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Quick stats */}
        {!isCollapsed && (
          <div className="p-4 border-b border-gray-200">
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Quick Stats
            </h3>
            <div className="space-y-2">
              {sidebarStats.map((stat) => (
                <Link
                  key={stat.name}
                  href={stat.href}
                  className="flex items-center justify-between p-2 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  <div className="flex items-center space-x-2">
                    <div className={cn('p-1 rounded', stat.color)}>
                      <stat.icon className="h-3 w-3" />
                    </div>
                    <span className="text-xs text-gray-600">{stat.name}</span>
                  </div>
                  <span className="text-xs font-medium text-gray-900">
                    {stat.value}
                  </span>
                </Link>
              ))}
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {!isCollapsed && (
            <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
              Navigation
            </h3>
          )}
          
          {filteredNavigation.map((item) => {
            const isActive = pathname === item.href || 
              (item.href !== '/dashboard' && pathname.startsWith(item.href))
            
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'group flex items-center px-3 py-2 text-sm font-medium rounded-lg transition-all duration-200',
                  isActive
                    ? 'bg-green-50 text-green-700 border-l-4 border-green-600'
                    : 'text-gray-700 hover:bg-gray-50 hover:text-gray-900'
                )}
                title={isCollapsed ? item.description : undefined}
              >
                <item.icon
                  className={cn(
                    'flex-shrink-0 h-5 w-5',
                    isCollapsed ? 'mx-auto' : 'mr-3',
                    isActive ? 'text-green-600' : 'text-gray-400 group-hover:text-gray-600'
                  )}
                />
                {!isCollapsed && (
                  <span className="truncate">{item.name}</span>
                )}
              </Link>
            )
          })}
        </nav>
      </div>
    </>
  )
}