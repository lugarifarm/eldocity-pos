#!/usr/bin/env node
/**
 * Script to confirm all pending users' emails
 * Usage: node scripts/confirm-all-users.js
 * 
 * Requires SUPABASE_SERVICE_ROLE_KEY environment variable
 */

require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL || !SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Error: NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY are required')
  process.exit(1)
}

// Create Supabase admin client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function confirmAllUsers() {
  console.log('🔍 Fetching all users...')
  console.log('')

  try {
    // Get all users
    const { data: { users }, error: listError } = await supabase.auth.admin.listUsers()

    if (listError) {
      console.error('❌ Error fetching users:', listError.message)
      process.exit(1)
    }

    if (!users || users.length === 0) {
      console.log('⚠️  No users found')
      return
    }

    console.log(`📊 Found ${users.length} users`)
    console.log('')

    // Filter users with unconfirmed emails
    const pendingUsers = users.filter(u => !u.email_confirmed_at)
    const confirmedUsers = users.filter(u => u.email_confirmed_at)

    console.log(`✅ Confirmed: ${confirmedUsers.length}`)
    console.log(`❌ Pending: ${pendingUsers.length}`)
    console.log('')

    if (pendingUsers.length === 0) {
      console.log('🎉 All users are already confirmed!')
      return
    }

    console.log('🔄 Confirming pending users...')
    console.log('')

    // Confirm each pending user
    let successCount = 0
    let errorCount = 0

    for (const user of pendingUsers) {
      try {
        console.log(`   Confirming: ${user.email}...`)

        // Update user to confirm email
        const { data: updatedUser, error: updateError } = await supabase.auth.admin.updateUserById(
          user.id,
          {
            email_confirm: true
          }
        )

        if (updateError) {
          console.error(`   ❌ Error confirming ${user.email}:`, updateError.message)
          errorCount++
        } else {
          console.log(`   ✅ Confirmed: ${user.email}`)
          successCount++
        }
      } catch (error) {
        console.error(`   ❌ Error confirming ${user.email}:`, error.message)
        errorCount++
      }
    }

    console.log('')
    console.log('📊 Summary:')
    console.log(`   ✅ Successfully confirmed: ${successCount}`)
    console.log(`   ❌ Errors: ${errorCount}`)
    console.log('')

    if (successCount > 0) {
      console.log('🎉 Users confirmed successfully!')
      console.log('   They should now show as "Active" in the users management page.')
    }

  } catch (error) {
    console.error('❌ Unexpected error:', error.message)
    console.error(error)
    process.exit(1)
  }
}

// Run the script
confirmAllUsers()
  .then(() => {
    console.log('')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
  })

