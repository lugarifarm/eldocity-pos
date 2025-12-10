// FILE: src/lib/services/invoice-service.ts
// Fixed parsing error

import { createClient } from '@/lib/supabase/client'

export interface InvoiceItem {
  id?: string
  product_id: string
  product_name: string
  quantity: number
  unit_price: number
  total: number
}

export interface Invoice {
  id?: string
  invoice_number: string
  customer_id: string
  customer_name?: string
  issue_date: string
  due_date: string
  items: InvoiceItem[]
  subtotal: number
  tax_amount: number
  discount_amount: number
  total_amount: number
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled'
  notes?: string
  created_at?: string
  updated_at?: string
}

export async function createInvoice(invoice: Invoice): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const supabase = createClient()
    
    // Insert invoice
    const { data: invoiceData, error: invoiceError } = await (supabase as any)
      .from('invoices')
      .insert([{
        invoice_number: invoice.invoice_number,
        customer_id: invoice.customer_id,
        issue_date: invoice.issue_date,
        due_date: invoice.due_date,
        subtotal: invoice.subtotal,
        tax_amount: invoice.tax_amount,
        discount_amount: invoice.discount_amount,
        total_amount: invoice.total_amount,
        status: invoice.status,
        notes: invoice.notes
      }])
      .select()
      .single()
    
    if (invoiceError) throw invoiceError
    
    // Insert invoice items
    const itemsToInsert = invoice.items.map(item => ({
      invoice_id: invoiceData.id,
      product_id: item.product_id,
      product_name: item.product_name,
      quantity: item.quantity,
      unit_price: item.unit_price,
      total: item.total
    }))
    
    const { error: itemsError } = await (supabase as any)
      .from('invoice_items')
      .insert(Array.isArray(itemsToInsert) ? itemsToInsert : [itemsToInsert])
    
    if (itemsError) throw itemsError
    
    return { success: true, data: invoiceData }
  } catch (error: any) {
    console.error('Error creating invoice:', error)
    return { success: false, error: error.message }
  }
}

export async function getInvoice(id: string): Promise<{ success: boolean; data?: any; error?: string }> {
  try {
    const supabase = createClient()
    
    const { data, error } = await supabase
      .from('invoices')
      .select(`
        *,
        customer:customers(*),
        items:invoice_items(*)
      `)
      .eq('id', id)
      .single()
    
    if (error) throw error
    
    return { success: true, data }
  } catch (error: any) {
    console.error('Error fetching invoice:', error)
    return { success: false, error: error.message }
  }
}

export async function updateInvoiceStatus(
  id: string,
  status: Invoice['status']
): Promise<{ success: boolean; error?: string }> {
  try {
    const supabase = createClient()
    
    const { error } = await supabase
      .from('invoices')
      .update({ status, updated_at: new Date().toISOString() })
      .eq('id', id)
    
    if (error) throw error
    
    return { success: true }
  } catch (error: any) {
    console.error('Error updating invoice status:', error)
    return { success: false, error: error.message }
  }
}
