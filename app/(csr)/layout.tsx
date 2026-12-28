import { SignOutButton } from '@/components/SignOutButton'
import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth/getUser'
import { NotificationBell } from '@/components/NotificationBell'

export default async function CsrLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const auth = await getCurrentUser()

  if (!auth) {
    redirect('/login')
  }

  if (auth.profile.role !== 'CSR') {
    redirect('/')
  }

  return (
    <div className="min-h-screen bg-canvas flex flex-col md:flex-row">
      <aside className="w-full shrink-0 border-b border-hairline bg-surface text-ink md:w-64 md:border-b-0 md:border-r">
        <div className="border-b border-hairline p-6">
          <div className="flex items-center space-x-2">
            <span className="text-lg font-semibold tracking-tight text-ink">FoodBridge</span>
            <span className="rounded-md border border-hairline bg-warning-surface px-2 py-0.5 text-xs font-medium text-ochre-text">
              CSR
            </span>
          </div>
          <p className="mt-1 text-xs text-muted-ink">Corporate Impact Portal</p>
        </div>
        <div className="flex items-center justify-between gap-4 p-4 md:block md:flex-1">
          <div className="mb-0 px-3 text-xs font-semibold uppercase tracking-wider text-muted-ink md:mb-2">
            Account
          </div>
          <div className="px-3 py-2 text-sm text-body">
            {auth.profile.full_name || 'CSR Partner'}
          </div>
        </div>
      </aside>

      <main className="flex min-h-screen flex-1 flex-col bg-background text-foreground md:h-screen md:overflow-y-auto">
        <header className="h-16 bg-card border-b border-border flex items-center justify-end px-6 sticky top-0 z-10">
          <div className="flex items-center gap-4">
            <SignOutButton />
            <NotificationBell userId={auth.user.id} />
          </div>
        </header>
        <div className="flex-1 p-4 md:p-6">
          {children}
        </div>
      </main>
    </div>
  )
}
