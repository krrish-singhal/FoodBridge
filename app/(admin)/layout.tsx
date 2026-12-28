import { AdminProfileMenu } from '@/components/AdminProfileMenu'
import { SignOutButton } from '@/components/SignOutButton'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth/getUser'
import { NotificationBell } from '@/components/NotificationBell'
import { AdminSidebar } from './AdminSidebar'
import { SessionTimeoutGuard } from '@/components/SessionTimeoutGuard'

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const auth = await getCurrentUser()
  
  if (!auth) {
    redirect('/login')
  }

  if (auth.profile.role !== 'ADMIN') {
    redirect('/')
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col md:flex-row">
      <SessionTimeoutGuard />
      <AdminSidebar userName={auth.profile.full_name || 'System Admin'} />

      {/* Main Content Area */}
      <main className="flex min-h-screen flex-1 flex-col bg-background text-foreground md:h-screen md:overflow-y-auto">
        <header className="h-16 bg-card border-b border-border flex items-center justify-end px-6 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <SignOutButton />
            <NotificationBell userId={auth.user.id} />
            <div className="h-6 w-px bg-border" />
            <AdminProfileMenu user={auth.profile} />
          </div>
        </header>
        <div className="flex-1 p-4 md:p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
