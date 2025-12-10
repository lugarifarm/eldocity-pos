// FILE: src/lib/utils.ts
// UPDATED UTILS WITH DD/MM/YYYY DATE FORMAT

import { type ClassValue, clsx } from "clsx"
import { twMerge } from "tailwind-merge"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Format currency in KES
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('en-KE', {
    style: 'currency',
    currency: 'KES',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount)
}

// Format date in DD/MM/YYYY format (British/European style)
export function formatDate(date: string | Date | null | undefined): string {
  // Handle null/undefined
  if (!date) {
    return 'N/A'
  }
  
  const dateObj = typeof date === 'string' ? new Date(date) : date
  
  // Check if date is valid
  if (!(dateObj instanceof Date) || isNaN(dateObj.getTime())) {
    return 'Invalid Date'
  }
  
  // Format as DD/MM/YYYY
  return dateObj.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  })
}

// Format date and time in DD/MM/YYYY HH:MM format
export function formatDateTime(date: string | Date): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  
  // Check if date is valid
  if (isNaN(dateObj.getTime())) {
    return 'Invalid Date'
  }
  
  // Format as DD/MM/YYYY HH:MM
  return dateObj.toLocaleDateString('en-GB', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false // Use 24-hour format
  })
}

// Format date for display (e.g., "22 Aug 2025")
export function formatDateLong(date: string | Date): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  
  // Check if date is valid
  if (isNaN(dateObj.getTime())) {
    return 'Invalid Date'
  }
  
  // Format as "22 Aug 2025"
  return dateObj.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}

// Format date for input fields (YYYY-MM-DD)
export function formatDateForInput(date: string | Date): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  
  // Check if date is valid
  if (isNaN(dateObj.getTime())) {
    return ''
  }
  
  // Format as YYYY-MM-DD for HTML date inputs
  return dateObj.toISOString().split('T')[0]
}

// Format time only (HH:MM)
export function formatTime(date: string | Date): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  
  // Check if date is valid
  if (isNaN(dateObj.getTime())) {
    return 'Invalid Time'
  }
  
  // Format as HH:MM (24-hour format)
  return dateObj.toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  })
}

// Format time with AM/PM
export function formatTime12Hour(date: string | Date): string {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  
  // Check if date is valid
  if (isNaN(dateObj.getTime())) {
    return 'Invalid Time'
  }
  
  // Format as HH:MM AM/PM
  return dateObj.toLocaleTimeString('en-GB', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true
  })
}

// Calculate days between two dates
export function daysBetween(date1: string | Date, date2: string | Date): number {
  const d1 = typeof date1 === 'string' ? new Date(date1) : date1
  const d2 = typeof date2 === 'string' ? new Date(date2) : date2
  
  const diffTime = Math.abs(d2.getTime() - d1.getTime())
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24))
  
  return diffDays
}

// Check if date is today
export function isToday(date: string | Date): boolean {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  const today = new Date()
  
  return dateObj.toDateString() === today.toDateString()
}

// Check if date is yesterday
export function isYesterday(date: string | Date): boolean {
  const dateObj = typeof date === 'string' ? new Date(date) : date
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  
  return dateObj.toDateString() === yesterday.toDateString()
}

// Get relative date string (Today, Yesterday, or DD/MM/YYYY)
export function getRelativeDateString(date: string | Date): string {
  if (isToday(date)) return 'Today'
  if (isYesterday(date)) return 'Yesterday'
  return formatDate(date)
}

// Email validation
export function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  return emailRegex.test(email)
}

// Kenyan phone number validation (+254 format)
export function validateKenyanPhone(phone: string): boolean {
  // Remove spaces and common separators
  const cleanPhone = phone.replace(/[\s\-\(\)]/g, '')
  
  // Check for valid Kenyan formats
  const kenyaRegex = /^(\+254|254|0)?[17]\d{8}$/
  return kenyaRegex.test(cleanPhone)
}

// Format Kenyan phone number to +254 format
export function formatKenyanPhone(phone: string): string {
  // Remove spaces and common separators
  const cleanPhone = phone.replace(/[\s\-\(\)]/g, '')
  
  // Convert to +254 format
  if (cleanPhone.startsWith('+254')) {
    return cleanPhone
  } else if (cleanPhone.startsWith('254')) {
    return '+' + cleanPhone
  } else if (cleanPhone.startsWith('0')) {
    return '+254' + cleanPhone.substring(1)
  } else if (cleanPhone.length === 9) {
    return '+254' + cleanPhone
  }
  
  return phone // Return original if format not recognized
}

// Generate SKU for products
export function generateSKU(name: string, category?: string): string {
  const namePrefix = name.substring(0, 3).toUpperCase()
  const categoryPrefix = category ? category.substring(0, 2).toUpperCase() : 'GN'
  const timestamp = Date.now().toString().slice(-4)
  const random = Math.floor(Math.random() * 100).toString().padStart(2, '0')
  
  return `${namePrefix}-${categoryPrefix}-${timestamp}${random}`
}

// Date utility functions for reports and analytics
export function startOfDay(date: string | Date): Date {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date)
  dateObj.setHours(0, 0, 0, 0)
  return dateObj
}

export function endOfDay(date: string | Date): Date {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date)
  dateObj.setHours(23, 59, 59, 999)
  return dateObj
}

export function startOfMonth(date: string | Date): Date {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date)
  return new Date(dateObj.getFullYear(), dateObj.getMonth(), 1)
}

export function endOfMonth(date: string | Date): Date {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date)
  return new Date(dateObj.getFullYear(), dateObj.getMonth() + 1, 0, 23, 59, 59, 999)
}

export function startOfWeek(date: string | Date): Date {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date)
  const day = dateObj.getDay()
  const diff = dateObj.getDate() - day + (day === 0 ? -6 : 1) // Adjust when day is Sunday
  return new Date(dateObj.setDate(diff))
}

export function endOfWeek(date: string | Date): Date {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date)
  const day = dateObj.getDay()
  const diff = dateObj.getDate() - day + (day === 0 ? 0 : 7) // Adjust when day is Sunday
  const endDate = new Date(dateObj.setDate(diff))
  endDate.setHours(23, 59, 59, 999)
  return endDate
}

export function startOfYear(date: string | Date): Date {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date)
  return new Date(dateObj.getFullYear(), 0, 1)
}

export function endOfYear(date: string | Date): Date {
  const dateObj = typeof date === 'string' ? new Date(date) : new Date(date)
  return new Date(dateObj.getFullYear(), 11, 31, 23, 59, 59, 999)
}

// Debounce function for search inputs and API calls
export function debounce<T extends (...args: any[]) => void>(
  func: T,
  delay: number
): (...args: Parameters<T>) => void {
  let timeoutId: NodeJS.Timeout | null = null
  
  return (...args: Parameters<T>) => {
    if (timeoutId) {
      clearTimeout(timeoutId)
    }
    
    timeoutId = setTimeout(() => {
      func.apply(null, args)
    }, delay)
  }
}

/**
 * VAT-INCLUSIVE PRICING UTILITIES
 * All prices entered by users are assumed to be VAT-inclusive
 */

/**
 * Calculate the ex-VAT amount from a VAT-inclusive price
 * @param vatInclusivePrice - The price including VAT (e.g., 10.00)
 * @param vatRate - The VAT rate as a percentage (e.g., 16 for 16%)
 * @returns The price excluding VAT (e.g., 8.62 for 10.00 at 16%)
 */
export function calculateExVAT(vatInclusivePrice: number, vatRate: number): number {
  if (vatRate <= 0 || vatRate >= 100) {
    return vatInclusivePrice // No VAT or invalid rate
  }
  const rate = vatRate / 100
  return vatInclusivePrice / (1 + rate)
}

/**
 * Calculate the VAT amount from a VAT-inclusive price
 * @param vatInclusivePrice - The price including VAT (e.g., 10.00)
 * @param vatRate - The VAT rate as a percentage (e.g., 16 for 16%)
 * @returns The VAT amount (e.g., 1.38 for 10.00 at 16%)
 */
export function calculateVATAmount(vatInclusivePrice: number, vatRate: number): number {
  if (vatRate <= 0 || vatRate >= 100) {
    return 0 // No VAT
  }
  const exVAT = calculateExVAT(vatInclusivePrice, vatRate)
  return vatInclusivePrice - exVAT
}

/**
 * Calculate totals for a list of items with VAT-inclusive pricing
 * @param items - Array of items with line_total (VAT-inclusive)
 * @param vatRate - The VAT rate as a percentage (e.g., 16 for 16%)
 * @param discount - Discount percentage (optional, default 0)
 * @returns Object with subtotal (ex-VAT), discount_amount, tax_amount, and total_amount (VAT-inclusive)
 */
export function calculateVATInclusiveTotals(
  items: Array<{ line_total: number }>,
  vatRate: number,
  discount: number = 0
): {
  subtotal: number // Ex-VAT subtotal
  discount_amount: number
  tax_amount: number // VAT amount
  total_amount: number // VAT-inclusive total
} {
  // Sum of all line totals (VAT-inclusive)
  const totalInclusive = items.reduce((sum, item) => sum + item.line_total, 0)
  
  // Apply discount to VAT-inclusive total
  const discountAmount = (totalInclusive * discount) / 100
  const totalAfterDiscount = totalInclusive - discountAmount
  
  // Calculate ex-VAT amount from VAT-inclusive total
  const subtotal = calculateExVAT(totalAfterDiscount, vatRate)
  
  // Calculate VAT amount
  const taxAmount = calculateVATAmount(totalAfterDiscount, vatRate)
  
  // Total amount is the VAT-inclusive total after discount
  const totalAmount = totalAfterDiscount
  
  return {
    subtotal: Math.round(subtotal * 100) / 100, // Round to 2 decimal places
    discount_amount: Math.round(discountAmount * 100) / 100,
    tax_amount: Math.round(taxAmount * 100) / 100,
    total_amount: Math.round(totalAmount * 100) / 100
  }
}