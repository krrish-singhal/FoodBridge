'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Heart, Home, Users, Building, ShieldCheck, Activity, BarChart, Package, Truck } from 'lucide-react'

const navItems = [
  { href: '/admin/dashboard', label: 'Dashboard', icon: Home },
  { href: '/admin/organizations', label: 'Organizations', icon: Building },
  { href: '/admin/verifications', label: 'Verifications', icon: ShieldCheck },
  { href: '/admin/donations', label: 'Donations', icon: Package },
  { href: '/admin/pickups', label: 'Pickups', icon: Truck },
  { href: '/admin/users', label: 'Users', icon: Users },
  { href: '/admin/activity', label: 'System Activity', icon: Activity },
  { href: '/admin/reports', label: 'Reports', icon: BarChart },
]

export function AdminSidebar({ userName }: { userName: string }) {
  const pathname = usePathname()

  return (
    <aside className="w-full shrink-0 border-b border-hairline bg-canvas text-body md:w-64 md:border-b-0 md:border-r">
      <div className="flex h-16 items-center border-b border-hairline px-6">
        <Heart className="h-6 w-6 text-brand fill-current mr-2" />
        <span className="text-lg font-semibold text-ink tracking-tight">FoodBridge Admin</span>
      </div>
      <nav className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-col md:overflow-visible md:px-4 md:py-4">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href)
          const Icon = item.icon
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={isActive ? 'page' : undefined}
              className={`flex shrink-0 items-center rounded-md px-3 py-2 text-sm font-medium ${
                isActive
                  ? 'text-brand bg-sage'
                  : 'text-body hover:bg-subtle hover:text-ink'
              }`}
            >
              <Icon
                className={`mr-3 h-4 w-4 ${
                  isActive ? 'text-brand' : 'text-muted-ink'
                }`}
              />
              {item.label}
            </Link>
          )
        })}
      </nav>
      <div className="hidden border-t border-hairline p-4 md:block">
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className="h-8 w-8 rounded-md bg-subtle flex items-center justify-center text-ink font-semibold">
              {userName?.charAt(0) || 'A'}
            </div>
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium text-ink">{userName}</p>
            <p className="text-xs font-medium text-muted-ink">System Admin</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
