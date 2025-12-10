#!/usr/bin/env node
/**
 * Alternative method: Create user via Supabase Auth API (signup endpoint)
 * This bypasses the admin API and uses the public signup endpoint
 */

require('dotenv').config({ path: '.env.local' })
const { createClient } = require('@supabase/supabase-js')

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL
const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
  console.error('❌ Error: NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY are required')
  process.exit(1)
}

// Use anon key to sign up (public endpoint)
const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

async function createUserViaSignup() {
  const email = 'ariba@eldocity.shop'
  const password = 'admin123'
  const fullName = 'Ariba Admin'

  console.log('🔐 Creating user via signup endpoint...')
  console.log(`   Email: ${email}`)
  console.log('')

  try {
    // Step 1: Sign up the user (this creates the auth user)
    console.log('📝 Step 1: Creating auth user via signup...')
    const { data: signupData, error: signupError } = await supabase.auth.signUp({
      email: email,
      password: password,
      options: {
        data: {
          full_name: fullName,
        },
        emailRedirectTo: undefined, // No email confirmation needed if auto-confirm is enabled
      },
    })

    if (signupError) {
      // Check if user already exists
      if (signupError.message.includes('already registered') || signupError.message.includes('already exists')) {
        console.log('⚠️  User already exists in auth. Proceeding to create profile...')
        
        // Try to sign in to get the user ID
        const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
          email: email,
          password: password,
        })

        if (signInError) {
          console.error('❌ Error signing in:', signInError.message)
          console.log('')
          console.log('💡 Try resetting the password via Supabase Dashboard first')
          process.exit(1)
        }

        if (signInData?.user) {
          console.log(`✅ Found existing user: ${signInData.user.id}`)
          await createProfile(signInData.user.id, email, fullName)
          return
        }
      } else {
        console.error('❌ Error signing up:', signupError.message)
        process.exit(1)
      }
    }

    if (!signupData?.user) {
      console.error('❌ Error: Signup failed - no user data returned')
      process.exit(1)
    }

    console.log('✅ Auth user created!')
    console.log(`   User ID: ${signupData.user.id}`)
    console.log(`   Email confirmed: ${signupData.user.email_confirmed_at ? 'Yes' : 'No'}`)
    console.log('')

    // Step 2: Create profile with admin role
    await createProfile(signupData.user.id, email, fullName)

  } catch (error) {
    console.error('❌ Unexpected error:', error.message)
    console.error(error)
    process.exit(1)
  }
}

async function createProfile(userId, email, fullName) {
  console.log('📝 Step 2: Creating profile with admin role...')
  
  // Use service role for profile creation (if available)
  const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY
  
  if (!SUPABASE_SERVICE_ROLE_KEY) {
    console.log('⚠️  SUPABASE_SERVICE_ROLE_KEY not found')
    console.log('   You will need to create the profile manually via SQL:')
    console.log('')
    console.log(`   INSERT INTO profiles (id, email, full_name, role, created_at, updated_at)`)
    console.log(`   VALUES ('${userId}', '${email}', '${fullName}', 'admin', NOW(), NOW())`)
    console.log(`   ON CONFLICT (id) DO UPDATE SET role = 'admin';`)
    console.log('')
    return
  }

  const adminSupabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: {
      autoRefreshToken: false,
      persistSession: false
    }
  })

  const { data: profile, error: profileError } = await adminSupabase
    .from('profiles')
    .upsert({
      id: userId,
      email: email,
      full_name: fullName,
      role: 'admin',
    }, {
      onConflict: 'id'
    })
    .select()
    .single()

  if (profileError) {
    console.error('❌ Error creating profile:', profileError.message)
    console.log('')
    console.log('💡 Run this SQL manually:')
    console.log('')
    console.log(`   INSERT INTO profiles (id, email, full_name, role, created_at, updated_at)`)
    console.log(`   VALUES ('${userId}', '${email}', '${fullName}', 'admin', NOW(), NOW())`)
    console.log(`   ON CONFLICT (id) DO UPDATE SET role = 'admin';`)
    console.log('')
    process.exit(1)
  }

  console.log('✅ Profile created with admin role!')
  console.log('')
  console.log('🎉 User setup complete!')
  console.log('')
  console.log('📋 Login Credentials:')
  console.log(`   Username: ${email}`)
  console.log(`   Password: admin123`)
  console.log(`   Role: admin`)
  console.log('')
  console.log('⚠️  Note: If email is not auto-confirmed, you may need to:')
  console.log('   1. Check your email for confirmation link, OR')
  console.log('   2. Confirm via Supabase Dashboard → Authentication → Users')
}

// Run the script
createUserViaSignup()
  .then(() => {
    console.log('')
    process.exit(0)
  })
  .catch((error) => {
    console.error('❌ Fatal error:', error)
    process.exit(1)
  })

