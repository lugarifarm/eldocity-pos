// FILE: src/app/dashboard/admin/pesapal/page.tsx
// ADMIN PESAPAL CONFIGURATION PAGE

import { Metadata } from 'next'
import { PesapalSettingsAdmin } from '@/components/admin/pesapal-settings'

export const metadata: Metadata = {
  title: 'Pesapal Settings | Bonnymann POS',
  description: 'Configure Pesapal payment integration settings'
}

export default function PesapalAdminPage() {
  return (
    <div className="container mx-auto p-6">
      <div className="mb-6">
        <h1 className="text-3xl font-bold text-gray-900">Payment Settings</h1>
        <p className="text-gray-600 mt-2">
          Configure Pesapal integration to accept M-Pesa, Visa, and Mastercard payments
        </p>
      </div>
      
      <PesapalSettingsAdmin />
    </div>
  )
}