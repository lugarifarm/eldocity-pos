'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { Loader2, X } from 'lucide-react'

interface QuickAddSupplierProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (supplierId: string) => void
}

export function QuickAddSupplier({ isOpen, onClose, onSuccess }: QuickAddSupplierProps) {
  const [name, setName] = useState('')
  const [contactPerson, setContactPerson] = useState('')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const supabase = createClient()

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.error('Supplier name is required')
      return
    }

    setIsSaving(true)

    try {
      // Get tenant_id for tenant isolation
      const tenantId = await getUserTenantId()
      if (!tenantId) {
        toast.error('Unable to determine tenant. Please log in again.')
        return
      }

      // Check if supplier already exists (case-insensitive)
      const trimmedName = name.trim()
      const { data: existingSuppliers, error: checkError } = await supabase
        .from('suppliers')
        .select('id, name')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .ilike('name', trimmedName)
        .limit(1)

      // If check query fails due to RLS or other issues, log but continue
      if (checkError) {
        console.warn('Error checking for existing supplier:', checkError)
        // Continue with insert - let the database handle uniqueness
      } else if (existingSuppliers && existingSuppliers.length > 0) {
        toast.error(`A supplier named "${existingSuppliers[0].name}" already exists`)
        setIsSaving(false)
        return
      }

      const { data, error } = await supabase
        .from('suppliers')
        .insert([{
          name: trimmedName,
          contact_person: contactPerson.trim() || null,
          phone: phone.trim() || null,
          email: email.trim() || null,
          is_active: true,
          tenant_id: tenantId
        }])
        .select('id, name')
        .single()

      if (error) {
        console.error('Supplier creation error:', error)
        
        // Handle different error types
        if (error.code === '23505') {
          // Check if it's the old constraint (name only) or new constraint (name + tenant_id)
          if (error.message?.includes('suppliers_name_key')) {
            toast.error(
              'A supplier with this name already exists. This may be due to a database constraint issue. ' +
              'Please contact support or try a different name.'
            )
            console.error(
              '⚠️ Database constraint issue: suppliers_name_key constraint prevents multi-tenant supplier names. ' +
              'Run scripts/fix-categories-unique-constraint.sql to fix this.'
            )
          } else {
            toast.error(`A supplier with this name already exists in your tenant`)
          }
        } else if (error.message?.includes('unique') || error.message?.includes('duplicate') || error.message?.includes('already exists')) {
          toast.error(`A supplier with this name already exists in your tenant`)
        } else if (error.code === '23503') {
          toast.error('Invalid tenant. Please log in again.')
        } else if (error.message) {
          toast.error(`Failed to create supplier: ${error.message}`)
        } else {
          toast.error('Failed to create supplier. Please try again.')
        }
        setIsSaving(false)
        return
      }

      if (data) {
        toast.success(`Supplier "${data.name}" created successfully!`)
        setName('')
        setContactPerson('')
        setPhone('')
        setEmail('')
        onSuccess(data.id)
        onClose()
      }
    } catch (error: any) {
      console.error('Error creating supplier:', error)
      toast.error('An unexpected error occurred')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Add New Supplier</h2>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600"
            disabled={isSaving}
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 space-y-4">
          <div>
            <Label htmlFor="supplier-name">Supplier Name *</Label>
            <Input
              id="supplier-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., ABC Hardware Supplies"
              disabled={isSaving}
              autoFocus
            />
          </div>

          <div>
            <Label htmlFor="contact-person">Contact Person (Optional)</Label>
            <Input
              id="contact-person"
              value={contactPerson}
              onChange={(e) => setContactPerson(e.target.value)}
              placeholder="Contact person name"
              disabled={isSaving}
            />
          </div>

          <div>
            <Label htmlFor="supplier-phone">Phone (Optional)</Label>
            <Input
              id="supplier-phone"
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="Phone number"
              disabled={isSaving}
            />
          </div>

          <div>
            <Label htmlFor="supplier-email">Email (Optional)</Label>
            <Input
              id="supplier-email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email address"
              disabled={isSaving}
            />
          </div>

          <div className="flex justify-end space-x-2 pt-4">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </Button>
            <Button
              type="submit"
              disabled={isSaving}
              className="bg-green-600 hover:bg-green-700"
            >
              {isSaving ? (
                <>
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  Creating...
                </>
              ) : (
                'Create Supplier'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

