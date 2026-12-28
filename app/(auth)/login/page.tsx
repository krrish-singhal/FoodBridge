'use client'

import Link from 'next/link'
import { login } from './actions'
import { toast } from 'sonner'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Eye, EyeOff, Loader2 } from 'lucide-react'
import { createClient } from '@/lib/supabase/client'

export default function LoginPage() {
  const router = useRouter()
  const [pending, setPending] = useState(false)
  const [googleLoading, setGoogleLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  async function handleGoogleSignIn() {
    setGoogleLoading(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/api/auth/callback`,
        },
      })
      if (error) {
        toast.error(error.message)
      }
    } catch {
      toast.error('Google OAuth initialization failed. Please check provider configuration.')
    } finally {
      setGoogleLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen bg-canvas">
      {/* Left Branding Side */}
      <div className="hidden w-1/2 flex-col justify-center border-r border-hairline bg-canvas p-12 text-ink lg:flex">
        <div className="max-w-lg">
          <h1 className="text-4xl tracking-tight text-brand">FoodBridge</h1>
          <p className="mt-6 max-w-prose text-lg leading-relaxed text-body">
            Connect surplus food providers with verified local organizations for a clear, coordinated handoff.
          </p>
        </div>
      </div>

      {/* Right Form Side */}
      <div className="flex w-full items-center justify-center p-4 lg:w-1/2">
        <div className="w-full max-w-md space-y-6 rounded-lg bg-surface p-8 shadow-none border border-hairline">
          <div className="text-center">
            <h2 className="text-3xl font-bold tracking-tight text-ink">Sign in to FoodBridge</h2>
            <p className="mt-2 text-xs text-muted-ink">
              Welcome back to the surplus food redistribution platform.
            </p>
          </div>

          {/* Google OAuth Button */}
          <div>
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading}
              className="w-full flex items-center justify-center space-x-2.5 rounded-lg border border-hairline bg-surface px-4 py-2.5 text-xs font-bold text-body shadow-none hover:bg-canvas  transition-colors"
            >
              {googleLoading ? (
                <Loader2 className="w-4 h-4 animate-spin text-muted-ink" />
              ) : (
                <svg className="w-4 h-4" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="#4285F4"
                    d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
                  />
                  <path
                    fill="#34A853"
                    d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
                  />
                  <path
                    fill="#FBBC05"
                    d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
                  />
                  <path
                    fill="#EA4335"
                    d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
                  />
                </svg>
              )}
              <span>Continue with Google</span>
            </button>
          </div>

          <div className="relative flex items-center justify-center">
            <div className="w-full border-t border-hairline" />
            <span className="bg-surface px-3 text-[11px] font-semibold text-muted-ink uppercase tracking-wider">
              Or with email
            </span>
            <div className="w-full border-t border-hairline" />
          </div>

          <form
            onSubmit={async (e) => {
              e.preventDefault()
              const formData = new FormData(e.currentTarget)
              setPending(true)
              try {
                const res = await login(formData)
                if (res?.error) {
                  toast.error(res.error)
                } else if (res?.success && res.redirectTo) {
                  toast.success('Successfully logged in!')
                  router.replace(res.redirectTo)
                  router.refresh()
                }
              } catch {
                toast.error('Unable to sign in. Please try again.')
              } finally {
                setPending(false)
              }
            }}
            className="space-y-4"
          >
            <div>
              <label htmlFor="email" className="block text-xs font-semibold text-body uppercase tracking-wider">
                Email address
              </label>
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                className="mt-1 block w-full rounded-lg border border-hairline px-3.5 py-2.5 text-sm text-ink placeholder-gray-400 focus:border-brand focus:ring-1 focus:ring-brand"
                placeholder="you@organization.com"
              />
            </div>

            <div>
              <div className="flex justify-between items-center">
                <label htmlFor="password" className="block text-xs font-semibold text-body uppercase tracking-wider">
                  Password
                </label>
                <Link
                  href="/forgot-password"
                  className="text-xs font-semibold text-brand hover:text-brand hover:underline"
                >
                  Forgot password?
                </Link>
              </div>
              <div className="relative mt-1">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  required
                  className="block w-full rounded-lg border border-hairline px-3.5 py-2.5 text-sm text-ink placeholder-gray-400 focus:border-brand focus:ring-1 focus:ring-brand pr-10"
                  placeholder="••••••••"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-muted-ink hover:text-body"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={pending}
              className="w-full flex justify-center items-center rounded-lg bg-brand px-4 py-3 text-sm font-bold text-white shadow-none hover:bg-brand-hover  focus:ring-2 focus:ring-brand disabled:opacity-50 transition-colors"
            >
              {pending ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" /> Signing in...
                </>
              ) : (
                'Sign In'
              )}
            </button>
          </form>

          <div className="pt-2 text-center space-y-2 border-t border-hairline text-xs">
            <p className="text-muted-ink">
              Food Donor?{' '}
              <Link href="/register" className="font-bold text-brand hover:underline">
                Register as a Provider
              </Link>
            </p>
            <p className="text-muted-ink">
              Non-profit / NGO?{' '}
              <Link href="/apply-ngo" className="font-bold text-brand hover:underline">
                Apply for Verified NGO Access
              </Link>
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
