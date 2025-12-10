#!/usr/bin/env node
/**
 * Script to create an admin user
 * Usage: node scripts/create-admin-user.js
 * 
 * Requires SUPABASE_SERVICE_ROLE_KEY environment variable
 * Or set it in .env.local file
 */

require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY

if (!SUPABASE_URL) {
  console.error('❌ Error: NEXT_PUBLIC_SUPABASE_URL is not set')
  process.exit(1)
}

if (!SUPABASE_SERVICE_ROLE_KEY) {
  console.error('❌ Error: SUPABASE_SERVICE_ROLE_KEY is not set')
  console.error('   Please set it in your .env.local file or as an environment variable')
  console.error('   You can find it in Supabase Dashboard → Settings → API → service_role key')
  process.exit(1)
}

// Create Supabase admin client
const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
})

async function createAdminUser() {
  const username = 'ariba@eldocity.shop'
  const password = 'admin123'
  const fullName = 'Ariba Admin'
  const role = 'admin'

  console.log('🔐 Creating admin user...')
  console.log(`   Username: ${username}`)
  console.log(`   Role: ${role}`)
  console.log('')

  try {
    // Check if user already exists
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id, email, role')
      .eq('email', username)
      .single()

    if (existingProfile) {
      console.log('⚠️  User already exists!')
      console.log(`   User ID: ${existingProfile.id}`)
      console.log(`   Current Role: ${existingProfile.role || 'not set'}`)
      console.log('')
      
      // Update role to admin if not already
      if (existingProfile.role !== 'admin') {
        console.log('🔄 Updating role to admin...')
        const { error: updateError } = await supabase
          .from('profiles')
          .update({ role: 'admin' })
          .eq('id', existingProfile.id)

        if (updateError) {
          console.error('❌ Error updating role:', updateError.message)
          process.exit(1)
        }
        console.log('✅ Role updated to admin!')
      } else {
        console.log('✅ User already has admin role')
      }

      // Try to update password
      console.log('🔄 Updating password...')
      const { error: passwordError } = await supabase.auth.admin.updateUserById(
        existingProfile.id,
        { password: password }
      )

      if (passwordError) {
        console.error('⚠️  Warning: Could not update password:', passwordError.message)
        console.log('   You may need to reset it manually through Supabase Dashboard')
      } else {
        console.log('✅ Password updated successfully!')
      }

      console.log('')
      console.log('✅ User is ready to use!')
      console.log(`   Username: ${username}`)
      console.log(`   Password: ${password}`)
      return
    }

    // Create new auth user
    console.log('📝 Creating authentication user...')
    const { data: authData, error: authError } = await supabase.auth.admin.createUser({
      email: username,
      password: password,
      email_confirm: true, // Auto-confirm email
      user_metadata: {
        full_name: fullName,
      },
    })

    if (authError) {
      console.error('❌ Error creating auth user:', authError.message)
      console.error('   Full error:', JSON.stringify(authError, null, 2))
      
      // Check if it's a duplicate user error
      if (authError.message.includes('already registered') || authError.message.includes('already exists')) {
        console.log('')
        console.log('⚠️  User already exists in auth. Trying to find and update...')
        
        // Try to find the user
        const { data: { users } } = await supabase.auth.admin.listUsers()
        const existingAuthUser = users?.find(u => u.email === username)
        
        if (existingAuthUser) {
          console.log(`✅ Found existing auth user: ${existingAuthUser.id}`)
          authData = { user: existingAuthUser }
        } else {
          console.error('❌ Could not find existing user. Please check Supabase Dashboard.')
          process.exit(1)
        }
      } else {
        process.exit(1)
      }
    }

    if (!authData.user) {
      console.error('❌ Error: User creation failed - no user data returned')
      process.exit(1)
    }

    console.log('✅ Auth user created!')
    console.log(`   User ID: ${authData.user.id}`)

    // Create profile with admin role
    // All users are assigned to Eldocity Paints & Hardware tenant
    const ELDOCITY_TENANT_ID = '230850db-d528-4ed2-bc29-b786762dce8'
    console.log('📝 Creating user profile with admin role...')
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .insert({
        id: authData.user.id,
        email: username,
        full_name: fullName,
        role: role,
        tenant_id: ELDOCITY_TENANT_ID, // Assign to Eldocity tenant
      })
      .select()
      .single()

    if (profileError) {
      console.error('❌ Error creating profile:', profileError.message)
      
      // Try to clean up auth user
      console.log('🧹 Cleaning up auth user...')
      await supabase.auth.admin.deleteUser(authData.user.id)
      
      process.exit(1)
    }

    console.log('✅ Profile created!')
    console.log('')
    console.log('🎉 Admin user created successfully!')
    console.log('')
    console.log('📋 Login Credentials:')
    console.log(`   Username: ${username}`)
    console.log(`   Password: ${password}`)
    console.log(`   Role: ${role}`)
    console.log('')
    console.log('✅ You can now log in at /auth/login')

  } catch (error) {
    console.error('❌ Unexpected error:', error.message)
    console.error(error)
    process.exit(1)
  }
}

// Run the script
createAdminUser()
  .then(() => {
    console.log('')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
  })

