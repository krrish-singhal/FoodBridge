'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Clock, LogOut } from 'lucide-react'
import { toast } from 'sonner'
import { createClient } from '@/lib/supabase/client'

const INACTIVITY_LIMIT_MS = 10 * 60 * 1000 // 10 minutes
const WARNING_SECONDS = 5 // 5-second confirmation window

export function SessionTimeoutGuard() {
  const router = useRouter()
  const [showWarning, setShowWarning] = useState(false)
  const [countdown, setCountdown] = useState(WARNING_SECONDS)
  const [signingOut, setSigningOut] = useState(false)

  const inactivityTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const countdownIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null)
  const lastActivityRef = useRef<number>(Date.now())
  const signingOutRef = useRef(false)

  const clearAllTimers = useCallback(() => {
    if (inactivityTimerRef.current) {
      clearTimeout(inactivityTimerRef.current)
      inactivityTimerRef.current = null
    }
    if (countdownIntervalRef.current) {
      clearInterval(countdownIntervalRef.current)
      countdownIntervalRef.current = null
    }
  }, [])

  const handleForceLogout = useCallback(async () => {
    if (signingOutRef.current) return
    signingOutRef.current = true
    setSigningOut(true)
    clearAllTimers()
    try {
      const supabase = createClient()
      await supabase.auth.signOut()
    } catch {
      // Proceed to login redirect even if signOut request fails
    }
    toast.info('Session expired due to 10 minutes of inactivity.')
    router.replace('/login')
  }, [clearAllTimers, router])

  const startInactivityTimer = useCallback(() => {
    clearAllTimers()
    lastActivityRef.current = Date.now()
    inactivityTimerRef.current = setTimeout(() => {
      setCountdown(WARNING_SECONDS)
      setShowWarning(true)
    }, INACTIVITY_LIMIT_MS)
  }, [clearAllTimers])

  const handleContinueSession = useCallback(() => {
    setShowWarning(false)
    setCountdown(WARNING_SECONDS)
    startInactivityTimer()
  }, [startInactivityTimer])

  // Track user activity across the portal
  useEffect(() => {
    const events: Array<keyof WindowEventMap> = [
      'mousemove',
      'mousedown',
      'keydown',
      'scroll',
      'touchstart',
      'click',
    ]

    const onActivity = () => {
      if (showWarning || signingOut) return
      const now = Date.now()
      // Throttle timer resets to once per second
      if (now - lastActivityRef.current > 1000) {
        startInactivityTimer()
      }
    }

    startInactivityTimer()
    events.forEach((ev) => window.addEventListener(ev, onActivity, { passive: true }))

    return () => {
      clearAllTimers()
      events.forEach((ev) => window.removeEventListener(ev, onActivity))
    }
  }, [clearAllTimers, showWarning, signingOut, startInactivityTimer])

  // 5-second countdown once inactivity warning appears
  useEffect(() => {
    if (!showWarning) return

    countdownIntervalRef.current = setInterval(() => {
      setCountdown((prev) => {
        if (prev <= 1) {
          if (countdownIntervalRef.current) {
            clearInterval(countdownIntervalRef.current)
            countdownIntervalRef.current = null
          }
          void handleForceLogout()
          return 0
        }
        return prev - 1
      })
    }, 1000)

    return () => {
      if (countdownIntervalRef.current) {
        clearInterval(countdownIntervalRef.current)
        countdownIntervalRef.current = null
      }
    }
  }, [handleForceLogout, showWarning])

  if (!showWarning) return null

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-timeout-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
    >
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl border border-gray-200">
        <div className="flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-50 border border-amber-200 text-amber-700">
            <Clock className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h2 id="session-timeout-title" className="text-base font-bold text-gray-900">
              Session Timeout Warning
            </h2>
            <p className="mt-1.5 text-sm text-gray-600 leading-relaxed">
              You have been inactive for 10 minutes. For your security, you will be automatically signed out in{' '}
              <span className="font-mono font-bold text-red-600">{countdown}s</span>.
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-3">
          <button
            type="button"
            onClick={() => void handleForceLogout()}
            disabled={signingOut}
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Log Out</span>
          </button>
          <button
            type="button"
            onClick={handleContinueSession}
            disabled={signingOut}
            autoFocus
            className="inline-flex items-center rounded-lg bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 transition-colors shadow-xs cursor-pointer"
          >
            Continue Session ({countdown}s)
          </button>
        </div>
      </div>
    </div>
  )
}

