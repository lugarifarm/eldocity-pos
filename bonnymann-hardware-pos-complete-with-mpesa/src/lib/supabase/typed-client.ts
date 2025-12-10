// Comprehensive Typed Supabase Helper
// This wrapper prevents 'never' type inference issues with Supabase operations

import { createClient } from './client'
import { createServerSupabaseClient } from './server'
import type { SupabaseClient } from '@supabase/supabase-js'

type TableName = string
type InsertData<T = any> = T | T[]
type UpdateData<T = any> = Partial<T>
type SelectColumns = string | string[]

interface TypedQueryBuilder<T = any> {
  select(columns?: SelectColumns): TypedQueryBuilder<T>
  insert(data: InsertData<T>): TypedQueryBuilder<T>
  update(data: UpdateData<T>): TypedQueryBuilder<T>
  delete(): TypedQueryBuilder<T>
  eq(column: string, value: any): TypedQueryBuilder<T>
  neq(column: string, value: any): TypedQueryBuilder<T>
  gt(column: string, value: any): TypedQueryBuilder<T>
  gte(column: string, value: any): TypedQueryBuilder<T>
  lt(column: string, value: any): TypedQueryBuilder<T>
  lte(column: string, value: any): TypedQueryBuilder<T>
  like(column: string, pattern: string): TypedQueryBuilder<T>
  ilike(column: string, pattern: string): TypedQueryBuilder<T>
  is(column: string, value: any): TypedQueryBuilder<T>
  in(column: string, values: any[]): TypedQueryBuilder<T>
  or(filter: string): TypedQueryBuilder<T>
  order(column: string, options?: { ascending?: boolean }): TypedQueryBuilder<T>
  limit(count: number): TypedQueryBuilder<T>
  range(from: number, to: number): TypedQueryBuilder<T>
  single(): Promise<{ data: T | null; error: any }>
  maybeSingle(): Promise<{ data: T | null; error: any }>
  then<TResult1 = { data: T[] | null; error: any }, TResult2 = never>(
    onfulfilled?: (value: { data: T[] | null; error: any }) => TResult1 | PromiseLike<TResult1>,
    onrejected?: (reason: any) => TResult2 | PromiseLike<TResult2>
  ): Promise<TResult1 | TResult2>
}

class TypedSupabaseClient {
  private client: SupabaseClient

  constructor(client: SupabaseClient) {
    this.client = client
  }

  from<T = any>(table: TableName): TypedQueryBuilder<T> {
    const builder = (this.client as any).from(table)
    
    return {
      select: (columns?: SelectColumns) => {
        const query = columns ? builder.select(columns) : builder.select('*')
        return this.wrapBuilder<T>(query)
      },
      insert: (data: InsertData<T>) => {
        const arrayData = Array.isArray(data) ? data : [data]
        const query = builder.insert(arrayData)
        return this.wrapBuilder<T>(query)
      },
      update: (data: UpdateData<T>) => {
        const query = builder.update(data)
        return this.wrapBuilder<T>(query)
      },
      delete: () => {
        const query = builder.delete()
        return this.wrapBuilder<T>(query)
      },
      eq: (column: string, value: any) => {
        const query = builder.eq(column, value)
        return this.wrapBuilder<T>(query)
      },
      neq: (column: string, value: any) => {
        const query = builder.neq(column, value)
        return this.wrapBuilder<T>(query)
      },
      gt: (column: string, value: any) => {
        const query = builder.gt(column, value)
        return this.wrapBuilder<T>(query)
      },
      gte: (column: string, value: any) => {
        const query = builder.gte(column, value)
        return this.wrapBuilder<T>(query)
      },
      lt: (column: string, value: any) => {
        const query = builder.lt(column, value)
        return this.wrapBuilder<T>(query)
      },
      lte: (column: string, value: any) => {
        const query = builder.lte(column, value)
        return this.wrapBuilder<T>(query)
      },
      like: (column: string, pattern: string) => {
        const query = builder.like(column, pattern)
        return this.wrapBuilder<T>(query)
      },
      ilike: (column: string, pattern: string) => {
        const query = builder.ilike(column, pattern)
        return this.wrapBuilder<T>(query)
      },
      is: (column: string, value: any) => {
        const query = builder.is(column, value)
        return this.wrapBuilder<T>(query)
      },
      in: (column: string, values: any[]) => {
        const query = builder.in(column, values)
        return this.wrapBuilder<T>(query)
      },
      or: (filter: string) => {
        const query = builder.or(filter)
        return this.wrapBuilder<T>(query)
      },
      order: (column: string, options?: { ascending?: boolean }) => {
        const query = builder.order(column, options)
        return this.wrapBuilder<T>(query)
      },
      limit: (count: number) => {
        const query = builder.limit(count)
        return this.wrapBuilder<T>(query)
      },
      range: (from: number, to: number) => {
        const query = builder.range(from, to)
        return this.wrapBuilder<T>(query)
      },
      single: async () => {
        const result = await builder.single()
        return { data: result.data as T | null, error: result.error }
      },
      maybeSingle: async () => {
        const result = await builder.maybeSingle()
        return { data: result.data as T | null, error: result.error }
      },
      then: async (onfulfilled?: any, onrejected?: any) => {
        const result = await builder
        const typedResult = { data: result.data as T[] | null, error: result.error }
        if (onfulfilled) {
          return onfulfilled(typedResult)
        }
        return typedResult
      }
    } as TypedQueryBuilder<T>
  }

  private wrapBuilder<T>(query: any): TypedQueryBuilder<T> {
    return {
      select: (columns?: SelectColumns) => {
        const q = columns ? query.select(columns) : query.select('*')
        return this.wrapBuilder<T>(q)
      },
      insert: (data: InsertData<T>) => {
        const arrayData = Array.isArray(data) ? data : [data]
        const q = query.insert(arrayData)
        return this.wrapBuilder<T>(q)
      },
      update: (data: UpdateData<T>) => {
        const q = query.update(data)
        return this.wrapBuilder<T>(q)
      },
      delete: () => {
        const q = query.delete()
        return this.wrapBuilder<T>(q)
      },
      eq: (column: string, value: any) => {
        const q = query.eq(column, value)
        return this.wrapBuilder<T>(q)
      },
      neq: (column: string, value: any) => {
        const q = query.neq(column, value)
        return this.wrapBuilder<T>(q)
      },
      gt: (column: string, value: any) => {
        const q = query.gt(column, value)
        return this.wrapBuilder<T>(q)
      },
      gte: (column: string, value: any) => {
        const q = query.gte(column, value)
        return this.wrapBuilder<T>(q)
      },
      lt: (column: string, value: any) => {
        const q = query.lt(column, value)
        return this.wrapBuilder<T>(q)
      },
      lte: (column: string, value: any) => {
        const q = query.lte(column, value)
        return this.wrapBuilder<T>(q)
      },
      like: (column: string, pattern: string) => {
        const q = query.like(column, pattern)
        return this.wrapBuilder<T>(q)
      },
      ilike: (column: string, pattern: string) => {
        const q = query.ilike(column, pattern)
        return this.wrapBuilder<T>(q)
      },
      is: (column: string, value: any) => {
        const q = query.is(column, value)
        return this.wrapBuilder<T>(q)
      },
      in: (column: string, values: any[]) => {
        const q = query.in(column, values)
        return this.wrapBuilder<T>(query)
      },
      or: (filter: string) => {
        const q = query.or(filter)
        return this.wrapBuilder<T>(q)
      },
      order: (column: string, options?: { ascending?: boolean }) => {
        const q = query.order(column, options)
        return this.wrapBuilder<T>(q)
      },
      limit: (count: number) => {
        const q = query.limit(count)
        return this.wrapBuilder<T>(q)
      },
      range: (from: number, to: number) => {
        const q = query.range(from, to)
        return this.wrapBuilder<T>(q)
      },
      single: async () => {
        const result = await query.single()
        return { data: result.data as T | null, error: result.error }
      },
      maybeSingle: async () => {
        const result = await query.maybeSingle()
        return { data: result.data as T | null, error: result.error }
      },
      then: async (onfulfilled?: any, onrejected?: any) => {
        const result = await query
        const typedResult = { data: result.data as T[] | null, error: result.error }
        if (onfulfilled) {
          return onfulfilled(typedResult)
        }
        return typedResult
      }
    } as TypedQueryBuilder<T>
  }

  // Auth methods
  auth = {
    getUser: async () => {
      return await this.client.auth.getUser()
    },
    signOut: async () => {
      return await this.client.auth.signOut()
    }
  }
}

// Client-side typed Supabase
export function getTypedClient() {
  const client = createClient()
  return new TypedSupabaseClient(client as any)
}

// Server-side typed Supabase
export async function getTypedServerClient() {
  const client = await createServerSupabaseClient()
  return new TypedSupabaseClient(client as any)
}

// Export for convenience
export const typedSupabase = {
  // Quick helpers
  insert: async <T = any>(table: string, data: T | T[]) => {
    const client = createClient()
    const arrayData = Array.isArray(data) ? data : [data]
    return (client as any).from(table).insert(arrayData)
  },
  
  update: async <T = any>(table: string, data: Partial<T>) => {
    const client = createClient()
    return (client as any).from(table).update(data)
  },
  
  select: async <T = any>(table: string, columns: string | string[] = '*') => {
    const client = createClient()
    return (client as any).from(table).select(columns) as Promise<{
      data: T[] | null
      error: any
    }>
  }
}
