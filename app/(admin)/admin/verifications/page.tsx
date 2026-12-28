import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import { Shield } from 'lucide-react'
import { format } from 'date-fns'
import { VerificationActions } from './VerificationActions'
import { DataTablePagination } from '@/components/DataTablePagination'

export const dynamic = 'force-dynamic'
export const revalidate = 0

const ORG_TYPE_STYLES: Record<string, string> = {
  NGO: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20',
  CATERER: 'bg-amber-50 text-amber-800 ring-amber-600/20',
  RESTAURANT: 'bg-sky-50 text-sky-700 ring-sky-600/20',
  HOTEL: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20',
  EVENT_ORGANIZER: 'bg-rose-50 text-rose-700 ring-rose-600/20',
  SUPERMARKET: 'bg-teal-50 text-teal-700 ring-teal-600/20',
  OTHER: 'bg-purple-50 text-purple-700 ring-purple-600/20',
}

export default async function AdminVerificationsPage(props: {
  searchParams?: Promise<{
    page?: string
  }>
}) {
  const searchParams = await props.searchParams
  const page = Math.max(1, Number(searchParams?.page) || 1)
  const pageSize = 10

  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.user_metadata?.role !== 'ADMIN') {
    redirect('/login')
  }

  const adminClient = createAdminClient()

  const from = (page - 1) * pageSize
  const to = from + pageSize - 1

  // Fetch pending and under review verifications with exact count for pagination
  const { data: verifications, error, count } = await adminClient
    .from('organization_verification')
    .select(`
      id,
      status,
      created_at,
      organization:organizations(id, name, type, email, phone, city, country)
    `, { count: 'exact' })
    .in('status', ['PENDING', 'UNDER_REVIEW'])
    .order('created_at', { ascending: true })
    .range(from, to) as any

  const totalItems = count || 0
  const pageCount = Math.ceil(totalItems / pageSize)

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-gray-900">Pending Verifications</h1>
            {totalItems > 0 && (
              <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-semibold text-amber-800 ring-1 ring-inset ring-amber-600/20">
                {totalItems} pending
              </span>
            )}
          </div>
          <p className="text-sm text-gray-500 mt-1">Review and approve new organization registrations.</p>
        </div>
      </div>

      <div className="bg-white border border-gray-200 shadow-xs sm:rounded-xl overflow-hidden">
        {error ? (
          <div className="p-6 text-center text-red-500">Failed to load verifications.</div>
        ) : !verifications || verifications.length === 0 ? (
          <div className="p-12 text-center">
            <Shield className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-semibold text-gray-900">All caught up</h3>
            <p className="mt-1 text-sm text-gray-500">There are no pending organization verifications.</p>
          </div>
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-slate-100 border-b border-gray-200">
                  <tr>
                    <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700 sm:pl-6">
                      Organization
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Type
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Location
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Contact
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Status
                    </th>
                    <th scope="col" className="px-3 py-3.5 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">
                      Submitted
                    </th>
                    <th scope="col" className="py-3.5 pl-3 pr-4 text-right text-xs font-semibold uppercase tracking-wider text-slate-700 sm:pr-6">
                      Actions
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200 bg-white">
                  {verifications.map((v: any) => {
                    const orgType = v.organization?.type || 'OTHER'
                    const typeBadgeClass = ORG_TYPE_STYLES[orgType] || ORG_TYPE_STYLES.OTHER

                    return (
                      <tr key={v.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-gray-900 sm:pl-6">
                          <div className="font-semibold text-gray-900">{v.organization?.name || 'Unnamed Organization'}</div>
                          {v.organization?.phone && (
                            <div className="text-xs text-gray-500 mt-0.5">{v.organization.phone}</div>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          <span className={`inline-flex items-center rounded-md px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${typeBadgeClass}`}>
                            {orgType.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-600">
                          {[v.organization?.city, v.organization?.country].filter(Boolean).join(', ') || '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-600">
                          {v.organization?.email || '—'}
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold ring-1 ring-inset ${
                              v.status === 'PENDING'
                                ? 'bg-yellow-50 text-yellow-800 ring-yellow-600/20'
                                : 'bg-blue-50 text-blue-700 ring-blue-600/20'
                            }`}
                          >
                            {v.status.replace(/_/g, ' ')}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-4 text-sm text-gray-500">
                          {v.created_at ? format(new Date(v.created_at), 'PP') : '—'}
                        </td>
                        <td className="whitespace-nowrap py-4 pl-3 pr-4 text-right text-sm sm:pr-6">
                          <div className="inline-flex justify-end">
                            <VerificationActions verificationId={v.id} organizationId={v.organization?.id} />
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            <div className="border-t border-gray-200 px-4 bg-white">
              <DataTablePagination
                pageCount={pageCount}
                totalItems={totalItems}
                currentPage={page}
                pageSize={pageSize}
              />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
