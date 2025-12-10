# Typed Supabase Client Usage Guide

## Quick Start

### Import
```typescript
import { getTypedClient, getTypedServerClient } from '@/lib/supabase/typed-client'
```

### Client-Side Usage
```typescript
const db = getTypedClient()

// Insert
const { data, error } = await db
  .from('products')
  .insert({ name: 'Product', price: 100 })
  .select()
  .single()

// Update
const { data, error } = await db
  .from('products')
  .update({ price: 150 })
  .eq('id', productId)
  .select()
  .single()

// Select
const { data, error } = await db
  .from('products')
  .select('id, name, price')
  .eq('is_active', true)
  .order('name')
```

### Server-Side Usage
```typescript
const db = await getTypedServerClient()

// Same API as client-side
const { data, error } = await db
  .from('products')
  .select()
```

## Examples

### Insert Multiple Records
```typescript
const db = getTypedClient()

// Automatically handles arrays
const { data, error } = await db
  .from('products')
  .insert([
    { name: 'Product 1', price: 100 },
    { name: 'Product 2', price: 200 }
  ])
  .select()
```

### Complex Queries
```typescript
const db = getTypedClient()

const { data, error } = await db
  .from('products')
  .select('id, name, category:categories(name)')
  .eq('is_active', true)
  .or('price.gte.100,stock.gt.0')
  .order('name', { ascending: true })
  .limit(10)
```

### Update with Conditions
```typescript
const db = getTypedClient()

const { data, error } = await db
  .from('products')
  .update({ is_active: false })
  .eq('status', 'discontinued')
  .lt('current_stock', 1)
```

## Benefits

✅ **No more `never` type errors**
✅ **Automatic array wrapping for inserts**
✅ **Type-safe operations**
✅ **Same API as regular Supabase client**
✅ **Works with existing code patterns**

## Migration Example

### Before (with type errors):
```typescript
const { data, error } = await (supabase as any)
  .from('products')
  .insert([{ name: 'Product', price: 100 }])
  .select()
  .single()
```

### After (with typed client):
```typescript
const db = getTypedClient()
const { data, error } = await db
  .from('products')
  .insert({ name: 'Product', price: 100 })
  .select()
  .single()
```

## Quick Helpers

For simple operations, use the helper functions:

```typescript
import { typedSupabase } from '@/lib/supabase/typed-client'

// Quick insert
await typedSupabase.insert('products', { name: 'Product', price: 100 })

// Quick update
await typedSupabase.update('products', { price: 150 })

// Quick select
const { data } = await typedSupabase.select('products', 'id, name')
```

