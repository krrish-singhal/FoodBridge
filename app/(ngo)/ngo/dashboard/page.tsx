import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import Link from 'next/link'
import { CheckCircle2, MapPin, Truck, AlertCircle } from 'lucide-react'
import { format } from 'date-fns'

export default async function NgoDashboard() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.user_metadata?.role !== 'NGO') {
    redirect('/login')
  }

  const { createAdminClient } = await import('@/lib/supabase/admin')
  const adminClient = createAdminClient()
  const { data: memberData } = await adminClient
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', user.id)
    .single()

  if (!memberData) {
    return (
      <div className="p-12 text-center text-muted-ink">
        Please complete your organization registration first.
      </div>
    )
  }

  // Fetch real metrics
  const { count: pendingMatchesCount } = await adminClient.from('matches').select('*', { count: 'exact', head: true }).eq('ngo_id', memberData.organization_id).eq('status', 'PENDING')
  const { count: upcomingPickupsCount } = await adminClient.from('pickups').select('*, match:matches!inner(ngo_id)', { count: 'exact', head: true }).eq('match.ngo_id', memberData.organization_id).in('status', ['SCHEDULED', 'CONFIRMED', 'ON_THE_WAY'])
  
  // Recent Matches
  const { data: recentMatches } = await adminClient
    .from('matches')
    .select(`
      id,
      score,
      created_at,
      donation:donations(food_name, quantity, quantity_unit)
    `)
    .eq('ngo_id', memberData.organization_id)
    .eq('status', 'PENDING')
    .order('created_at', { ascending: false })
    .limit(3) as any

  const { data: orgData } = await adminClient.from('organizations').select('verification_status').eq('id', memberData.organization_id).single()

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Welcome & Status */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-semibold text-ink">NGO Dashboard</h1>
          <p className="text-sm text-muted-ink mt-1">
            Welcome back. Your organization is 
            {orgData?.verification_status === 'VERIFIED' ? (
              <span className="text-brand font-medium inline-flex items-center ml-1"><CheckCircle2 className="w-4 h-4 mr-1"/> Verified</span>
            ) : (
              <span className="text-ochre-text font-medium inline-flex items-center ml-1"><AlertCircle className="w-4 h-4 mr-1"/> {orgData?.verification_status}</span>
            )}
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 divide-y divide-hairline overflow-hidden rounded-lg border border-hairline bg-surface sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        <div className="p-5">
          <dt className="text-xs font-medium uppercase tracking-wider text-muted-ink">Available matches</dt>
          <dd className="mt-2 text-3xl font-semibold tracking-tight text-ink tabular-nums">{pendingMatchesCount || 0}</dd>
          <p className="mt-1 text-xs text-body">Awaiting response</p>
        </div>
        <div className="p-5">
          <dt className="text-xs font-medium uppercase tracking-wider text-muted-ink">Upcoming pickups</dt>
          <dd className="mt-2 text-3xl font-semibold tracking-tight text-ink tabular-nums">{upcomingPickupsCount || 0}</dd>
          <p className="mt-1 text-xs text-body">Scheduled or in progress</p>
        </div>
        <div className="p-5">
          <dt className="text-xs font-medium uppercase tracking-wider text-muted-ink">Food received</dt>
          <dd className="mt-2 text-3xl font-semibold tracking-tight text-ink">—</dd>
          <p className="mt-1 text-xs text-body">Total weight not tracked</p>
        </div>
        <div className="p-5">
          <dt className="text-xs font-medium uppercase tracking-wider text-muted-ink">Reliability score</dt>
          <dd className="mt-2 text-2xl font-semibold tracking-tight text-ink">Not tracked</dd>
          <p className="mt-1 text-xs text-body">No score available</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Recommended Matches Table */}
        <div className="bg-surface border border-hairline rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-4 sm:px-6 border-b border-hairline bg-subtle flex justify-between items-center">
            <h3 className="text-base font-semibold leading-6 text-foreground flex items-center">
              <MapPin className="w-5 h-5 mr-2 text-brand" />
              Recommended Matches
            </h3>
            <Link href="/ngo/donations" className="text-sm font-medium text-brand hover:underline">View all</Link>
          </div>
          <div className="flex-1 p-0">
            {!recentMatches || recentMatches.length === 0 ? (
              <div className="p-6 text-sm text-muted-ink">
                <p>No new matches available right now.</p>
              </div>
            ) : (
              <ul className="divide-y divide-hairline">
                {recentMatches.map((m: any) => (
                  <li key={m.id} className="p-4 hover:bg-canvas flex justify-between items-center">
                    <div>
                      {/* @ts-ignore */}
                      <p className="text-sm font-medium text-ink">{m.donation?.food_name}</p>
                      {/* @ts-ignore */}
                      <p className="text-xs text-muted-ink">{m.donation?.quantity} {m.donation?.quantity_unit} • Score {m.score}%</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Upcoming Pickups */}
        <div className="bg-surface border border-hairline rounded-lg overflow-hidden flex flex-col">
          <div className="px-4 py-4 sm:px-6 border-b border-hairline bg-subtle">
            <h3 className="text-base font-semibold leading-6 text-foreground flex items-center">
              <Truck className="w-5 h-5 mr-2 text-brand" />
              Upcoming Pickups
            </h3>
          </div>
          <div className="p-6 text-sm text-muted-ink flex-1 flex items-center justify-center">
            <p>No scheduled pickups.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
