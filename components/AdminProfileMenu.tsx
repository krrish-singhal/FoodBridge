'use client'

import { useState, useRef, useEffect } from 'react'
import Link from 'next/link'
import { 
  ChevronDown, 
  ShieldCheck, 
  LogOut, 
  Activity, 
  BarChart3, 
  CheckCircle2, 
  LayoutDashboard,
  User
} from 'lucide-react'
import { logout } from '@/app/(auth)/logout/actions'

interface AdminProfileMenuProps {
  user: {
    id: string
    email?: string | null
    full_name?: string | null
    role?: string | null
  }
}

export function AdminProfileMenu({ user }: AdminProfileMenuProps) {
  const [isOpen, setIsOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  const displayName = user.full_name || 'System Admin'
  const displayEmail = user.email || 'admin@foodbridge.com'
  const initial = (displayName.charAt(0) || 'A').toUpperCase()

  // Close menu on click outside
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(event.target as Node)) {
        setIsOpen(false)
      }
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setIsOpen(false)
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      document.addEventListener('keydown', handleKeyDown)
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isOpen])

  return (
    <div className="relative inline-block text-left" ref={menuRef}>
      {/* Admin Profile Trigger Button */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        aria-haspopup="true"
        className="flex items-center gap-3 rounded-md border border-control bg-surface p-1.5 pr-3 transition-colors hover:bg-canvas focus-visible:ring-2 focus-visible:ring-brand/20 md:rounded-md"
      >
        <div className="relative">
          <div className="flex h-8 w-8 items-center justify-center rounded-md bg-brand text-xs font-semibold text-white">
            {initial}
          </div>
          <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 bg-brand border-2 border-surface rounded-full" />
        </div>

        <div className="hidden md:flex flex-col text-left">
          <span className="text-xs font-bold text-ink leading-tight">
            {displayName}
          </span>
          <span className="text-xs font-medium text-brand leading-tight flex items-center gap-1">
            <ShieldCheck className="w-2.5 h-2.5" /> Admin Profile
          </span>
        </div>

        <ChevronDown 
          className={`w-3.5 h-3.5 text-muted-ink transition-transform duration-200 ${
            isOpen ? 'rotate-180 text-body' : ''
          }`} 
        />
      </button>

      {/* Dropdown Menu Panel */}
      <div 
        className={`absolute right-0 z-50 mt-2 w-72 origin-top-right rounded-lg border border-hairline bg-surface p-2 shadow-none ring-1 ring-hairline transition-all duration-150 ${
          isOpen 
            ? 'opacity-100 scale-100 pointer-events-auto visible' 
            : 'opacity-0 scale-95 pointer-events-none invisible'
        }`}
        role="menu"
        aria-orientation="vertical"
        aria-hidden={!isOpen}
      >
        {/* Admin Header Details */}
        <div className="border-b border-hairline px-3.5 py-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-md bg-brand text-sm font-semibold text-white">
              {initial}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-ink truncate">
                {displayName}
              </p>
              <p className="text-xs text-muted-ink truncate">
                {displayEmail}
              </p>
            </div>
          </div>

          <div className="mt-2.5 flex items-center justify-between">
            <span className="inline-flex items-center rounded-md border border-hairline bg-sage px-2 py-0.5 text-xs font-medium text-brand">
              <ShieldCheck className="w-3 h-3 mr-1" /> SYSTEM ADMINISTRATOR
            </span>
            <span className="text-xs font-medium text-muted-ink">
              Full Access
            </span>
          </div>
        </div>

        {/* Quick Administrative Shortcuts */}
        <div className="py-1.5 space-y-0.5">
          <Link
            href="/admin/dashboard"
            onClick={() => setIsOpen(false)}
            className="flex items-center px-3 py-2 text-xs font-semibold text-body hover:text-ink hover:bg-canvas rounded-lg transition-colors"
          >
            <LayoutDashboard className="w-3.5 h-3.5 mr-2.5 text-muted-ink" />
            Platform Dashboard
          </Link>

          <Link
            href="/admin/verifications"
            onClick={() => setIsOpen(false)}
            className="flex items-center px-3 py-2 text-xs font-semibold text-body hover:text-ink hover:bg-canvas rounded-lg transition-colors"
          >
            <CheckCircle2 className="w-3.5 h-3.5 mr-2.5 text-muted-ink" />
            Pending Verifications
          </Link>

          <Link
            href="/admin/reports"
            onClick={() => setIsOpen(false)}
            className="flex items-center px-3 py-2 text-xs font-semibold text-body hover:text-ink hover:bg-canvas rounded-lg transition-colors"
          >
            <BarChart3 className="w-3.5 h-3.5 mr-2.5 text-muted-ink" />
            Reports & Analytics
          </Link>

          <Link
            href="/admin/activity"
            onClick={() => setIsOpen(false)}
            className="flex items-center px-3 py-2 text-xs font-semibold text-body hover:text-ink hover:bg-canvas rounded-lg transition-colors"
          >
            <Activity className="w-3.5 h-3.5 mr-2.5 text-muted-ink" />
            System Activity Logs
          </Link>
        </div>

        {/* Divider */}
        <div className="border-t border-hairline my-1" />

        {/* Sign Out Action Button inside Profile Menu */}
        <div className="p-1">
          <form action={logout}>
            <button
              type="submit"
              className="group flex w-full cursor-pointer items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-danger transition-colors hover:bg-danger-surface/80"
            >
              <span className="flex items-center">
                <LogOut className="mr-2.5 h-4 w-4" />
                Sign out
              </span>
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
