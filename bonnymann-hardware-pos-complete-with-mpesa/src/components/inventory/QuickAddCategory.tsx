'use client'

import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
import { createClient } from '@/lib/supabase/client'
import { toast } from 'react-hot-toast'
import { getUserTenantId } from '@/lib/utils/tenant-client'
import { Loader2, X } from 'lucide-react'

interface QuickAddCategoryProps {
  isOpen: boolean
  onClose: () => void
  onSuccess: (categoryId: string) => void
}

export function QuickAddCategory({ isOpen, onClose, onSuccess }: QuickAddCategoryProps) {
  const [name, setName] = useState('')
  const [description, setDescription] = useState('')
  const [isSaving, setIsSaving] = useState(false)
  const supabase = createClient()

  if (!isOpen) return null

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!name.trim()) {
      toast.error('Category name is required')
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

      // Check if category already exists (case-insensitive)
      const trimmedName = name.trim()
      const { data: existingCategories, error: checkError } = await supabase
        .from('categories')
        .select('id, name')
        .eq('tenant_id', tenantId)
        .eq('is_active', true)
        .ilike('name', trimmedName)
        .limit(1)

      // If check query fails due to RLS or other issues, log but continue
      if (checkError) {
        console.warn('Error checking for existing category:', checkError)
        // Continue with insert - let the database handle uniqueness
      } else if (existingCategories && existingCategories.length > 0) {
        toast.error(`A category named "${existingCategories[0].name}" already exists`)
        setIsSaving(false)
        return
      }

      const { data, error } = await supabase
        .from('categories')
        .insert([{
          name: trimmedName,
          description: description.trim() || null,
          is_active: true,
          tenant_id: tenantId
        }])
        .select('id, name')
        .single()

      if (error) {
        console.error('Category creation error:', {
          code: error.code,
          message: error.message,
          details: error.details,
          hint: error.hint,
          error
        })
        
        // Handle different error types
        if (error.code === '23505') {
          // Check if it's the old constraint (name only) or new constraint (name + tenant_id)
          if (error.message?.includes('categories_name_key')) {
            toast.error(
              'A category with this name already exists. This may be due to a database constraint issue. ' +
              'Please contact support or try a different name.'
            )
            console.error(
              '⚠️ Database constraint issue: categories_name_key constraint prevents multi-tenant category names. ' +
              'Run scripts/fix-categories-unique-constraint.sql to fix this.'
            )
          } else {
            toast.error(`A category with this name already exists in your tenant`)
          }
        } else if (error.message?.includes('unique') || error.message?.includes('duplicate') || error.message?.includes('already exists')) {
          toast.error(`A category with this name already exists in your tenant`)
        } else if (error.code === '23503') {
          toast.error('Invalid tenant. Please log in again.')
        } else if (error.code === 'PGRST116') {
          // This shouldn't happen on insert, but handle it
          toast.error('Category not found after creation')
        } else if (error.message) {
          // Show the actual error message
          const errorMsg = error.message.length > 100 
            ? error.message.substring(0, 100) + '...' 
            : error.message
          toast.error(`Failed to create category: ${errorMsg}`)
        } else {
          toast.error('Failed to create category. Please check the console for details.')
        }
        setIsSaving(false)
        return
      }

      if (data) {
        toast.success(`Category "${data.name}" created successfully!`)
        setName('')
        setDescription('')
        onSuccess(data.id)
        onClose()
      }
    } catch (error: any) {
      console.error('Error creating category:', error)
      toast.error('An unexpected error occurred')
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full mx-4">
        <div className="flex items-center justify-between p-4 border-b">
          <h2 className="text-lg font-semibold">Add New Category</h2>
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
            <Label htmlFor="category-name">Category Name *</Label>
            <Input
              id="category-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., Hardware, Paints, Tools"
              disabled={isSaving}
              autoFocus
            />
          </div>

          <div>
            <Label htmlFor="category-description">Description (Optional)</Label>
            <Textarea
              id="category-description"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Brief description of this category"
              rows={3}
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
                'Create Category'
              )}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}

