'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Heart, Home, PackageSearch, Truck, MessageSquare, Settings } from 'lucide-react'

const navItems = [
  { href: '/ngo/dashboard', label: 'Dashboard', icon: Home },
  { href: '/ngo/donations', label: 'Available Food', icon: PackageSearch },
  { href: '/ngo/pickups', label: 'Pickups', icon: Truck },
  { href: '/ngo/messages', label: 'Messages', icon: MessageSquare },
  { href: '/ngo/settings', label: 'Settings', icon: Settings },
]

export function NgoSidebar({ userName }: { userName: string }) {
  const pathname = usePathname()

  return (
    <aside className="w-full shrink-0 border-b border-hairline bg-surface md:w-64 md:border-b-0 md:border-r">
      <div className="flex h-16 items-center border-b border-hairline px-6">
        <Heart className="h-6 w-6 text-brand fill-current mr-2" />
        <span className="text-xl font-bold text-ink tracking-tight">FoodBridge</span>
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
        <div className="flex items-center">
          <div className="flex-shrink-0">
            <div className="h-8 w-8 rounded-md bg-subtle flex items-center justify-center text-body font-bold">
              {userName?.charAt(0) || 'N'}
            </div>
          </div>
          <div className="ml-3">
            <p className="text-sm font-medium text-body">{userName}</p>
            <p className="text-xs font-medium text-muted-ink">NGO Partner</p>
          </div>
        </div>
      </div>
    </aside>
  )
}
