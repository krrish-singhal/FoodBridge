'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Heart, BarChart3, Trophy, LayoutDashboard } from 'lucide-react'

const navItems = [
  { href: '/csr/dashboard', label: 'Impact Dashboard', icon: LayoutDashboard },
  { href: '/csr/reports', label: 'Reports & Analytics', icon: BarChart3 },
  { href: '/csr/leaderboards', label: 'Leaderboards', icon: Trophy },
]

export function CsrSidebar({ userName }: { userName: string }) {
  const pathname = usePathname()

  return (
    <aside className="w-full shrink-0 border-b border-hairline bg-surface md:w-64 md:border-b-0 md:border-r flex flex-col">
      <div className="flex h-16 items-center justify-between border-b border-hairline px-6">
        <div className="flex items-center">
          <Heart className="h-6 w-6 text-brand fill-current mr-2" />
          <span className="text-xl font-bold text-ink tracking-tight">FoodBridge</span>
        </div>
        <span className="rounded-md border border-hairline bg-warning-surface px-2 py-0.5 text-xs font-medium text-ochre-text">
          CSR
        </span>
      </div>

      <nav className="flex gap-1 overflow-x-auto px-3 py-2 md:flex-1 md:flex-col md:overflow-visible md:px-4 md:py-4">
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
                  : 'text-body hover:bg-subtle'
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
        <div className="flex items-center gap-3 px-2 py-1">
          <div className="h-8 w-8 rounded-md bg-subtle flex items-center justify-center text-xs font-bold text-body">
            {userName.charAt(0).toUpperCase()}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-body truncate">{userName}</p>
            <p className="text-xs text-muted-ink">Corporate Impact Partner</p>
          </div>
        </div>
      </div>
    </aside>
  )
}

