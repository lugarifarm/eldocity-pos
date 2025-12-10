// API route for user management (admin only)
// GET: List all users
// POST: Create new user

import { NextRequest, NextResponse } from 'next/server'
import { createServerSupabaseClient } from '@/lib/supabase/server'
import { createAdminSupabaseClient } from '@/lib/supabase/admin'
import { checkAdmin } from '@/lib/auth/guards'
import { isValidEldocityUsername } from '@/lib/auth/roles'
import { DEFAULT_TENANT_ID } from '@/lib/constants/tenant'

export async function GET(request: NextRequest) {
  try {
    // Check if user is admin
    const adminUser = await checkAdmin()
    if (!adminUser) {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      )
    }

    const supabase = await createServerSupabaseClient()

    // Get all users with their profiles
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('id, email, full_name, role, created_at, updated_at')
      .order('created_at', { ascending: false })

    if (profilesError) {
      console.error('Error fetching profiles:', profilesError)
      return NextResponse.json(
        { error: 'Failed to fetch users' },
        { status: 500 }
      )
    }

    // Use admin client to get auth users (requires service role key)
    const adminSupabase = createAdminSupabaseClient()
    const { data: authData, error: authError } = await adminSupabase.auth.admin.listUsers()

    if (authError) {
      console.error('Error fetching auth users:', authError)
      // Continue without auth data if we can't fetch it
    }

    // Combine profile data with auth data
    const authUsers = authData?.users || []
    const usersWithAuth = (profiles || []).map(profile => {
      const authUser = authUsers.find(u => u.id === profile.id)
      return {
        id: profile.id,
        email: profile.email || authUser?.email || 'N/A',
        full_name: profile.full_name || 'N/A',
        role: profile.role || 'cashier',
        created_at: profile.created_at,
        updated_at: profile.updated_at,
        last_sign_in: authUser?.last_sign_in_at || null,
        email_confirmed: authUser?.email_confirmed_at ? true : false,
      }
    })

    return NextResponse.json({ users: usersWithAuth })
  } catch (error) {
    console.error('Error in GET /api/users:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

export async function POST(request: NextRequest) {
  try {
    // Check if user is admin
    const adminUser = await checkAdmin()
    if (!adminUser) {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      )
    }

    const body = await request.json()
    const { username, password, full_name, role } = body

    // Validate input
    if (!username || !password || !role) {
      return NextResponse.json(
        { error: 'Username, password, and role are required' },
        { status: 400 }
      )
    }

    // Ensure full_name has a value (required by database NOT NULL constraint)
    // Use username (without @domain) as fallback if not provided
    const userFullName = full_name?.trim() || username.split('@')[0] || 'User'

    // Validate username format
    if (!isValidEldocityUsername(username)) {
      return NextResponse.json(
        { error: 'Username must be in format: username@eldocity.shop' },
        { status: 400 }
      )
    }

    // Validate role
    if (!['admin', 'manager', 'cashier'].includes(role)) {
      return NextResponse.json(
        { error: 'Invalid role. Must be admin, manager, or cashier' },
        { status: 400 }
      )
    }

    // Validate password
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Password must be at least 6 characters' },
        { status: 400 }
      )
    }

    // Use admin client for user creation (requires service role key)
    const adminSupabase = createAdminSupabaseClient()
    const supabase = await createServerSupabaseClient()

    // All users are assigned to the Eldocity Paints & Hardware tenant
    const tenantId = DEFAULT_TENANT_ID

    // Check if user already exists by checking profiles
    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('id')
      .eq('email', username)
      .single()
    
    if (existingProfile) {
      return NextResponse.json(
        { error: 'User with this username already exists' },
        { status: 400 }
      )
    }

    // Create auth user with admin client (this properly sets email_confirm)
    const { data: authData, error: authError } = await adminSupabase.auth.admin.createUser({
      email: username,
      password: password,
      email_confirm: true, // Auto-confirm email - works with service role key
      user_metadata: {
        full_name: userFullName,
      },
    })

    if (authError || !authData.user) {
      console.error('Error creating auth user:', authError)
      return NextResponse.json(
        { error: 'Failed to create user account: ' + (authError?.message || 'Unknown error') },
        { status: 500 }
      )
    }

    // Verify email is confirmed
    if (!authData.user.email_confirmed_at) {
      console.log('⚠️  Email not confirmed after creation, attempting to confirm...')
      // Try to update and confirm
      const { data: updatedUser, error: updateError } = await adminSupabase.auth.admin.updateUserById(
        authData.user.id,
        {
          email_confirm: true
        }
      )
      if (updateError) {
        console.error('Error confirming email:', updateError)
        // Log but continue - user is created
      } else if (updatedUser?.user?.email_confirmed_at) {
        console.log('✅ Email confirmed successfully')
      }
    }

    // Create profile with role using admin client (bypasses RLS)
    const { data: profile, error: profileError } = await (adminSupabase as any)
      .from('profiles')
      .insert([{
        id: authData.user.id,
        email: username,
        full_name: userFullName, // Required: NOT NULL constraint in database
        role: role,
        tenant_id: tenantId, // Assign to Eldocity Paints & Hardware tenant
      }])
      .select()
      .single()

    if (profileError) {
      console.error('Error creating profile:', profileError)
      console.error('Profile error details:', JSON.stringify(profileError, null, 2))
      // Try to clean up auth user if profile creation fails
      try {
        await adminSupabase.auth.admin.deleteUser(authData.user.id)
      } catch (cleanupError) {
        console.error('Error cleaning up auth user:', cleanupError)
      }
      return NextResponse.json(
        { error: 'Failed to create user profile: ' + (profileError.message || 'Unknown error') },
        { status: 500 }
      )
    }

    return NextResponse.json({
      message: 'User created successfully',
      user: {
        id: profile.id,
        email: profile.email,
        full_name: profile.full_name,
        role: profile.role,
      },
    }, { status: 201 })
  } catch (error) {
    console.error('Error in POST /api/users:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

