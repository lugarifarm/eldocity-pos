import { createServerSupabaseClient } from '@/lib/supabase/server'
import { Header } from '@/components/layout/header'
import { Sidebar } from '@/components/layout/sidebar'
import { redirect } from 'next/navigation'

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createServerSupabaseClient()

  // Check if user is authenticated
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser()

  if (authError || !user) {
    redirect('/auth/login')
  }

  // Get user profile safely
  let profile = null
  try {
    const { data: profileData, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', user.id)
      .maybeSingle() // Use maybeSingle instead of single to handle no results

    if (!profileError && profileData) {
      profile = profileData
    }
  } catch (error) {
    console.error('Error fetching profile:', error)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="flex">
        <Sidebar user={user} profile={profile} />
        <div className="flex-1 lg:ml-64">
          <Header user={user} profile={profile} />
          <main className="min-h-screen">
            {children}
          </main>
        </div>
      </div>
    </div>
  )
}