import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import { Building2, Search } from 'lucide-react'
import { format } from 'date-fns'
import { AutoSubmitSelect } from '@/components/AutoSubmitSelect'
import { DataTablePagination } from '@/components/DataTablePagination'

export default async function AdminOrganizationsPage(
  props: {
    searchParams?: Promise<{
      query?: string
      type?: string
      status?: string
      page?: string
    }>
  }
) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.user_metadata?.role !== 'ADMIN') {
    redirect('/login')
  }

  const adminClient = createAdminClient()

  const searchParams = await props.searchParams
  const query = searchParams?.query || ''
  const typeFilter = searchParams?.type || ''
  const statusFilter = searchParams?.status || ''
  const page = Number(searchParams?.page) || 1
  const pageSize = 10

  // Fetch all organizations
  let dbQuery = adminClient
    .from('organizations')
    .select(`
      id,
      public_id,
      name,
      type,
      city,
      country,
      verification_status,
      created_at
    `, { count: 'exact' })
    .order('created_at', { ascending: false })
    
  if (query) {
    dbQuery = dbQuery.ilike('name', `%${query}%`)
  }
  
  if (typeFilter) {
    dbQuery = dbQuery.eq('type', typeFilter as any)
  }
  
  if (statusFilter) {
    dbQuery = dbQuery.eq('verification_status', statusFilter as any)
  }
  
  const from = (page - 1) * pageSize
  const to = from + pageSize - 1
  
  const { data: organizations, error, count } = await dbQuery.range(from, to)
  const totalItems = count || 0
  const pageCount = Math.ceil(totalItems / pageSize)
    
  if (error) {
    console.error('Error fetching organizations:', error)
  }

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">Organizations</h1>
          <p className="text-sm text-muted-ink mt-1">Manage registered providers and NGOs.</p>
        </div>
      </div>

      <div className="bg-surface p-4 shadow sm:rounded-lg flex flex-col sm:flex-row gap-4 items-center justify-between">
        <form className="flex-1 w-full sm:max-w-xs relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-ink" />
          <input 
            type="text" 
            name="query" 
            defaultValue={query} 
            placeholder="Search organizations..." 
            className="pl-9 w-full rounded-md border-control shadow-none focus:border-brand focus:ring-brand sm:text-sm"
          />
          {typeFilter && <input type="hidden" name="type" value={typeFilter} />}
          {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
        </form>
        <div className="flex gap-2 w-full sm:w-auto">
          <form className="flex items-center gap-2">
            {query && <input type="hidden" name="query" value={query} />}
            {statusFilter && <input type="hidden" name="status" value={statusFilter} />}
            <AutoSubmitSelect
              name="type"
              defaultValue={typeFilter}
              className="rounded-md border-control shadow-none focus:border-brand focus:ring-brand sm:text-sm"
            >
              <option value="">All Types</option>
              <option value="RESTAURANT">Restaurant</option>
              <option value="HOTEL">Hotel</option>
              <option value="EVENT_ORGANIZER">Event Organizer</option>
              <option value="CATERER">Caterer</option>
              <option value="NGO">NGO</option>
            </AutoSubmitSelect>
          </form>
          <form className="flex items-center gap-2">
            {query && <input type="hidden" name="query" value={query} />}
            {typeFilter && <input type="hidden" name="type" value={typeFilter} />}
            <AutoSubmitSelect
              name="status"
              defaultValue={statusFilter}
              className="rounded-md border-control shadow-none focus:border-brand focus:ring-brand sm:text-sm"
            >
              <option value="">All Statuses</option>
              <option value="PENDING">Pending</option>
              <option value="UNDER_REVIEW">Under Review</option>
              <option value="VERIFIED">Verified</option>
              <option value="REJECTED">Rejected</option>
            </AutoSubmitSelect>
          </form>
        </div>
      </div>

      <div className="bg-surface shadow sm:rounded-lg overflow-hidden">
        {error ? (
          <div className="p-6 text-center text-danger">Failed to load organizations.</div>
        ) : !organizations || organizations.length === 0 ? (
          <div className="p-12 text-center">
            <Building2 className="mx-auto h-12 w-12 text-muted-ink" />
            <h3 className="mt-2 text-sm font-semibold text-ink">No organizations found</h3>
            <p className="mt-1 text-sm text-muted-ink">There are no organizations registered on the platform yet.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-300">
              <thead className="bg-canvas">
                <tr>
                  <th scope="col" className="py-3.5 pl-4 pr-3 text-left text-sm font-semibold text-ink sm:pl-6">
                    Name
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-ink">
                    Type
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-ink">
                    Location
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-ink">
                    Status
                  </th>
                  <th scope="col" className="px-3 py-3.5 text-left text-sm font-semibold text-ink">
                    Registered
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-surface">
                {organizations.map((org) => (
                  <tr key={org.id}>
                    <td className="whitespace-nowrap py-4 pl-4 pr-3 text-sm font-medium text-ink sm:pl-6">
                      <div className="font-semibold">{org.name}</div>
                      {org.public_id && <div className="text-xs text-muted-ink font-mono mt-0.5">{org.public_id}</div>}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-muted-ink">
                      {org.type}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-muted-ink">
                      {org.city}, {org.country}
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm">
                      <span className={`inline-flex items-center rounded-md px-2 py-1 text-xs font-medium ring-1 ring-inset ${
                        org.verification_status === 'VERIFIED' ? 'bg-sage text-brand ring-brand/20' :
                        org.verification_status === 'REJECTED' ? 'bg-danger-surface text-danger ring-danger/20' :
                        'bg-warning-surface text-ochre-text ring-ochre/20'
                      }`}>
                        {org.verification_status}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-4 text-sm text-muted-ink">
                      {format(new Date(org.created_at), 'PP')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            
            <div className="border-t border-hairline px-4 py-2">
              <DataTablePagination
                pageCount={pageCount}
                totalItems={totalItems}
                currentPage={page}
                pageSize={pageSize}
              />
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
