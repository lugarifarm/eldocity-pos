'use client'

import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { SaleWithRelations } from '@/types'
import { formatCurrency, formatDateTime } from '@/lib/utils'
import { Eye, User, ShoppingCart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRouter } from 'next/navigation'

interface RecentSalesProps {
  sales: SaleWithRelations[]
}

export function RecentSales({ sales }: RecentSalesProps) {
  const router = useRouter()

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg font-semibold">Recent Sales</CardTitle>
        <Button
          variant="outline"
          size="sm"
          onClick={() => router.push('/dashboard/sales')}
        >
          View All
        </Button>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {sales.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <ShoppingCart className="h-12 w-12 mx-auto mb-4 text-gray-300" />
              <p>No sales recorded yet</p>
              <Button
                onClick={() => router.push('/dashboard/sales/new')}
                className="mt-4"
                size="sm"
              >
                Create First Sale
              </Button>
            </div>
          ) : (
            sales.map((sale) => (
              <div
                key={sale.id}
                className="flex items-center justify-between p-3 rounded-lg hover:bg-gray-50 transition-colors"
              >
                <div className="flex items-center space-x-3">
                  <div className="bg-brand-100 p-2 rounded-full">
                    <User className="h-4 w-4 text-brand-600" />
                  </div>
                  <div>
                    <p className="font-medium text-sm">
                      {sale.customer?.name || 'Walk-in Customer'}
                    </p>
                    <p className="text-xs text-gray-500">
                      {sale.sale_number} • {formatDateTime(sale.created_at)}
                    </p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="font-medium text-sm">
                    {formatCurrency(sale.total_amount)}
                  </p>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => router.push(`/dashboard/sales/${sale.id}`)}
                    className="text-xs h-auto p-1"
                  >
                    <Eye className="h-3 w-3 mr-1" />
                    View
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </CardContent>
    </Card>
  )
}