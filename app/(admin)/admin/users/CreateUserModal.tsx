'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import {
  UserPlus,
  ShieldCheck,
  Building2,
  X,
  Loader2,
  Copy,
  Check,
  ExternalLink,
} from 'lucide-react'
import { toast } from 'sonner'
import { createUserByAdmin } from './actions'

interface CreatedCredentials {
  fullName: string
  email: string
  password: string
  role: string
  orgName: string | null
}

export function CreateUserModal() {
  const router = useRouter()
  const [isOpen, setIsOpen] = useState(false)
  const [role, setRole] = useState<'ADMIN' | 'NGO'>('ADMIN')
  const [loading, setLoading] = useState(false)
  const [created, setCreated] = useState<CreatedCredentials | null>(null)
  const [copiedCreds, setCopiedCreds] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)

  function openModal(initialRole: 'ADMIN' | 'NGO') {
    setRole(initialRole)
    setCreated(null)
    setIsOpen(true)
  }

  function closeModal() {
    setIsOpen(false)
    setCreated(null)
  }

  async function handleCopyApplyLink() {
    const url = `${window.location.origin}/apply-ngo`
    await navigator.clipboard.writeText(url)
    setCopiedLink(true)
    toast.success('Copied NGO application link (/apply-ngo)')
    setTimeout(() => setCopiedLink(false), 2000)
  }

  async function handleCopyCredentials() {
    if (!created) return
    const text = `FoodBridge ${created.role} Credentials\nName: ${created.fullName}\nEmail: ${created.email}\nPassword: ${created.password}${created.orgName ? `\nOrganization: ${created.orgName}` : ''}\nLogin: ${window.location.origin}/login`
    await navigator.clipboard.writeText(text)
    setCopiedCreds(true)
    toast.success('Credentials copied to clipboard!')
    setTimeout(() => setCopiedCreds(false), 2000)
  }

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setLoading(true)
    const formData = new FormData(e.currentTarget)
    formData.set('role', role)

    try {
      const res = await createUserByAdmin(formData)
      if (res.error) {
        toast.error(res.error)
      } else if (res.success && res.created) {
        setCreated(res.created)
        toast.success(`${res.created.role} account created successfully!`)
        router.refresh()
      }
    } catch {
      toast.error('Failed to create user.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-center gap-2.5">
        <button
          type="button"
          onClick={handleCopyApplyLink}
          className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 hover:bg-emerald-100 text-xs font-semibold transition-colors cursor-pointer"
          title="Copy public NGO application URL for NGO owners"
        >
          {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
          Copy /apply-ngo Link
        </button>

        <Link
          href="/apply-ngo"
          target="_blank"
          className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-gray-200 bg-white text-gray-700 hover:bg-gray-50 text-xs font-semibold transition-colors"
        >
          <ExternalLink className="w-3.5 h-3.5 text-emerald-600" />
          NGO Application Form
        </Link>

        <button
          type="button"
          onClick={() => openModal('NGO')}
          className="inline-flex items-center gap-1.5 h-10 px-3.5 rounded-lg border border-emerald-600 bg-white text-emerald-700 hover:bg-emerald-50 text-xs font-semibold transition-colors cursor-pointer"
        >
          <Building2 className="w-4 h-4" />
          + Create NGO
        </button>

        <button
          type="button"
          onClick={() => openModal('ADMIN')}
          className="inline-flex items-center gap-1.5 h-10 px-4 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold shadow-xs transition-colors cursor-pointer"
        >
          <UserPlus className="w-4 h-4" />
          + Create Admin
        </button>
      </div>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-gray-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-gray-100 pb-3">
              <div className="flex items-center gap-2">
                {role === 'ADMIN' ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-600" />
                ) : (
                  <Building2 className="w-5 h-5 text-emerald-600" />
                )}
                <h3 className="text-base font-bold text-gray-900">
                  {created
                    ? 'Account Created & Ready for Handover'
                    : role === 'ADMIN'
                    ? 'Create Trusted Admin Account'
                    : 'Create Verified NGO Account'}
                </h3>
              </div>
              <button
                type="button"
                onClick={closeModal}
                className="text-gray-400 hover:text-gray-600 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {created ? (
              <div className="mt-4 space-y-4">
                <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 space-y-2 text-sm">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase tracking-wider text-emerald-800">
                      Role Assigned
                    </span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-200 text-emerald-900 text-xs font-bold">
                      {created.role}
                    </span>
                  </div>
                  <p className="text-gray-800">
                    <strong>Name:</strong> {created.fullName}
                  </p>
                  {created.orgName && (
                    <p className="text-gray-800">
                      <strong>Organization:</strong> {created.orgName}
                    </p>
                  )}
                  <p className="text-gray-800">
                    <strong>Email:</strong>{' '}
                    <span className="font-mono">{created.email}</span>
                  </p>
                  <p className="text-gray-800">
                    <strong>Password:</strong>{' '}
                    <span className="font-mono">{created.password}</span>
                  </p>
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <button
                    type="button"
                    onClick={handleCopyCredentials}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-emerald-300 bg-emerald-50 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 cursor-pointer"
                  >
                    {copiedCreds ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    {copiedCreds ? 'Copied!' : 'Copy Credentials'}
                  </button>
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="mt-4 space-y-4">
                {/* Role Switcher */}
                <div className="grid grid-cols-2 gap-2 p-1 bg-gray-100 rounded-xl">
                  <button
                    type="button"
                    onClick={() => setRole('ADMIN')}
                    className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      role === 'ADMIN'
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    ADMIN Role
                  </button>
                  <button
                    type="button"
                    onClick={() => setRole('NGO')}
                    className={`py-2 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                      role === 'NGO'
                        ? 'bg-white text-gray-900 shadow-xs'
                        : 'text-gray-500 hover:text-gray-700'
                    }`}
                  >
                    NGO Role
                  </button>
                </div>

                {role === 'NGO' && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-xs text-blue-900">
                    Need the NGO owner to self-submit details for approval instead? Share{' '}
                    <Link href="/apply-ngo" target="_blank" className="font-bold underline">
                      /apply-ngo
                    </Link>{' '}
                    and approve it in{' '}
                    <Link href="/admin/verifications" className="font-bold underline">
                      Verifications
                    </Link>
                    .
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-semibold text-gray-700">
                      Full Name / Username <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="fullName"
                      required
                      placeholder={role === 'ADMIN' ? 'e.g. Rohan Sharma' : 'e.g. Priya Verma'}
                      className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700">
                      Login Email <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      placeholder="user@foodbridge.org"
                      className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700">
                      Password <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="password"
                      required
                      minLength={6}
                      placeholder="Min 6 characters"
                      className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700">Phone</label>
                    <input
                      type="tel"
                      name="phone"
                      placeholder="+91 9876543210"
                      className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700">Assigned Role</label>
                    <input
                      type="text"
                      readOnly
                      value={role}
                      className="mt-1 block w-full rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-sm font-semibold text-gray-700"
                    />
                  </div>

                  {role === 'NGO' && (
                    <>
                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-gray-700">
                          NGO Organization Name <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="orgName"
                          required
                          placeholder="e.g. HopeServe Foundation"
                          className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700">
                          City <span className="text-red-500">*</span>
                        </label>
                        <input
                          type="text"
                          name="city"
                          required
                          placeholder="e.g. Ghaziabad"
                          className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-gray-700">
                          Daily Meal Capacity
                        </label>
                        <input
                          type="number"
                          name="capacityMeals"
                          defaultValue={250}
                          min={10}
                          className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>

                      <div className="sm:col-span-2">
                        <label className="block text-xs font-semibold text-gray-700">
                          Address
                        </label>
                        <input
                          type="text"
                          name="address"
                          placeholder="Full NGO hub address"
                          className="mt-1 block w-full rounded-lg border border-gray-200 px-3 py-2 text-sm focus:border-emerald-500 focus:outline-none focus:ring-1 focus:ring-emerald-500"
                        />
                      </div>
                    </>
                  )}
                </div>

                <div className="flex justify-end gap-2 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={closeModal}
                    disabled={loading}
                    className="px-4 py-2 rounded-lg border border-gray-200 text-xs font-semibold text-gray-600 hover:bg-gray-50 cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                  >
                    {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                    {loading ? 'Creating...' : `Create ${role} Account`}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  )
}

