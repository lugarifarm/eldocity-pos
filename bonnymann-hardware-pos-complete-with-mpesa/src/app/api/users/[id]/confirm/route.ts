// API route to confirm user email (admin only)
// POST: Confirm a user's email address

import { NextRequest, NextResponse } from 'next/server'
import { createAdminSupabaseClient } from '@/lib/supabase/admin'
import { checkAdmin } from '@/lib/auth/guards'

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    // Check if user is admin
    const adminUser = await checkAdmin()
    if (!adminUser) {
      return NextResponse.json(
        { error: 'Unauthorized. Admin access required.' },
        { status: 403 }
      )
    }

    const { id: userId } = await params

    if (!userId) {
      return NextResponse.json(
        { error: 'User ID is required' },
        { status: 400 }
      )
    }

    // Use admin client to confirm email (requires service role key)
    const adminSupabase = createAdminSupabaseClient()

    // Confirm user email
    const { data: updatedUser, error: updateError } = await adminSupabase.auth.admin.updateUserById(
      userId,
      {
        email_confirm: true
      }
    )

    if (updateError) {
      console.error('Error confirming user email:', updateError)
      return NextResponse.json(
        { error: 'Failed to confirm user email' },
        { status: 500 }
      )
    }

    return NextResponse.json({
      message: 'User email confirmed successfully',
      user: {
        id: updatedUser.user.id,
        email: updatedUser.user.email,
        email_confirmed_at: updatedUser.user.email_confirmed_at,
      },
    })
  } catch (error) {
    console.error('Error in POST /api/users/[id]/confirm:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

