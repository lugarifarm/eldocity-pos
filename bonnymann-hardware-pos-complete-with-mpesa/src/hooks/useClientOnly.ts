// FILE: src/hooks/useClientOnly.ts
// CUSTOM HOOK TO ENSURE CLIENT-ONLY RENDERING

'use client'

import { useState, useEffect } from 'react'

export function useClientOnly() {
  const [hasMounted, setHasMounted] = useState(false)

  useEffect(() => {
    setHasMounted(true)
  }, [])

  return hasMounted
}