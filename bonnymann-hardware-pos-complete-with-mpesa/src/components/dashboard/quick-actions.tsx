'use client'

import { useRouter } from 'next/navigation'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  ShoppingCart,
  Plus,
  Users,
  Package,
  MessageSquare,
  BarChart3,
  Scan,
  CreditCard
} from 'lucide-react'

export function QuickActions() {
  const router = useRouter()

  const actions = [
    {
      title: 'New Sale',
      description: 'Process a new transaction',
      icon: ShoppingCart,
      href: '/dashboard/sales/new',
      color: 'bg-green-500 hover:bg-green-600'
    },
    {
      title: 'Add Product',
      description: 'Add new inventory item',
      icon: Plus,
      href: '/dashboard/inventory/new',
      color: 'bg-blue-500 hover:bg-blue-600'
    },
    {
      title: 'Add Customer',
      description: 'Register new customer',
      icon: Users,
      href: '/dashboard/customers/new',
      color: 'bg-purple-500 hover:bg-purple-600'
    },
    {
      title: 'Scan Barcode',
      description: 'Quick product lookup',
      icon: Scan,
      href: '/dashboard/sales/scan',
      color: 'bg-indigo-500 hover:bg-indigo-600'
    },
    {
      title: 'Send SMS',
      description: 'Bulk SMS campaign',
      icon: MessageSquare,
      href: '/dashboard/sms/new',
      color: 'bg-pink-500 hover:bg-pink-600'
    },
    {
      title: 'View Reports',
      description: 'Sales & inventory reports',
      icon: BarChart3,
      href: '/dashboard/reports',
      color: 'bg-orange-500 hover:bg-orange-600'
    },
    {
      title: 'Stock Take',
      description: 'Update inventory counts',
      icon: Package,
      href: '/dashboard/inventory/stock-take',
      color: 'bg-teal-500 hover:bg-teal-600'
    },
    {
      title: 'Add Expense',
      description: 'Record business expense',
      icon: CreditCard,
      href: '/dashboard/expenses/new',
      color: 'bg-red-500 hover:bg-red-600'
    },
  ]

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Quick Actions</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-8 gap-4">
          {actions.map((action) => (
            <Button
              key={action.title}
              onClick={() => router.push(action.href)}
              variant="outline"
              className="h-auto p-4 flex flex-col items-center space-y-2 hover:shadow-md transition-all"
            >
              <div className={`p-2 rounded-lg ${action.color} text-white`}>
                <action.icon className="h-5 w-5" />
              </div>
              <div className="text-center">
                <div className="font-medium text-sm">{action.title}</div>
                <div className="text-xs text-gray-500 mt-1">{action.description}</div>
              </div>
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}