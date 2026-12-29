import { logout } from '@/app/(auth)/logout/actions'

export function SignOutButton() {
  return <form action={logout}><button type="submit" className="rounded-md border border-control bg-surface px-3 py-2 text-sm text-body transition-colors hover:bg-subtle hover:text-ink">Sign out</button></form>
}
