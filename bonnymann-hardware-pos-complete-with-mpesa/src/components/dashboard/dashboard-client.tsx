// FILE: src/components/dashboard/dashboard-client.tsx
// CLIENT COMPONENT FOR DATE DISPLAY - PREVENTS HYDRATION ERRORS

'use client'

import { useState, useEffect } from 'react'

export function DashboardClient() {
  const [currentDate, setCurrentDate] = useState<string>('')
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
    setCurrentDate(new Date().toLocaleDateString('en-KE', { 
      weekday: 'long', 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    }))
  }, [])

  if (!mounted) {
    return <div className="text-sm text-gray-500">Loading...</div>
  }

  return (
    <div className="text-sm text-gray-500">
      {currentDate}
    </div>
  )
}