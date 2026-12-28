import { createClient } from '@/lib/supabase/server'
import { Leaf, Users, CheckCircle } from 'lucide-react'
import Link from 'next/link'

export const revalidate = 3600 // Cache for 1 hour

export default async function ImpactDashboardPage() {
  const supabase = await createClient()

  // 1. Fetch total meals rescued (Donations marked as PICKED_UP, DELIVERED, DISTRIBUTED)
  const { data: donations } = await supabase
    .from('donations')
    .select('quantity, quantity_unit, status')
    .in('status', ['PICKED_UP', 'DELIVERED', 'DISTRIBUTED'])

  let totalMeals = 0
  if (donations) {
    totalMeals = donations.reduce((acc, d) => {
      // Very rough conversion: 1 kg = 2 meals, 1 unit = 1 meal, 1 lb = 1 meal
      let meals = d.quantity
      if (d.quantity_unit === 'KG') meals *= 2
      if (d.quantity_unit === 'LBS') meals *= 1
      return acc + meals
    }, 0)
  }

  // 2. Fetch total verified organizations
  const { count: orgCount } = await supabase
    .from('organizations')
    .select('*', { count: 'exact', head: true })
    .eq('verification_status', 'VERIFIED')

  // 3. Fetch recent successful donations for activity feed
  const { data: recentDonations } = await supabase
    .from('donations')
    .select(`
      id,
      food_name,
      quantity,
      quantity_unit,
      updated_at,
      provider:organizations!provider_id(type)
    `)
    .in('status', ['PICKED_UP', 'DELIVERED', 'DISTRIBUTED'])
    .order('updated_at', { ascending: false })
    .limit(5)

  return (
    <div className="min-h-screen bg-canvas flex flex-col">
      <header className="border-b border-hairline bg-surface">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <Link href="/" className="flex items-center space-x-2">
            <Leaf className="h-6 w-6 text-brand" />
            <span className="font-semibold text-xl text-ink">FoodBridge</span>
          </Link>
          <div className="flex space-x-4">
            <Link href="/login" className="text-body hover:text-brand px-3 py-2 text-sm font-medium">Log In</Link>
          </div>
        </div>
      </header>
      
      <main className="flex-grow py-14 md:py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          
          <div className="mb-12">
            <p className="mb-3 text-xs font-semibold uppercase tracking-[0.16em] text-brand">Community impact</p>
            <h1 className="text-4xl md:text-5xl text-ink tracking-tight mb-4">
              A clearer picture of food rescued
            </h1>
            <p className="text-base text-body leading-relaxed max-w-2xl">
              Live totals and recent completed donations show how FoodBridge connects surplus food with local communities.
            </p>
          </div>

          <div className="mb-14 grid grid-cols-1 overflow-hidden rounded-lg border border-hairline bg-surface md:grid-cols-2">
            <div className="p-6 md:border-r md:border-hairline">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-ink">
                <Leaf className="h-4 w-4 text-brand" aria-hidden="true" />
                Meals rescued
              </div>
              <h2 className="mt-3 text-4xl font-semibold tracking-tight text-ink tabular-nums">{totalMeals.toLocaleString()}</h2>
              <p className="mt-1 text-sm text-body">Meals estimated from completed donations</p>
            </div>
            <div className="border-t border-hairline p-6 md:border-t-0">
              <div className="flex items-center gap-2 text-sm font-medium text-muted-ink">
                <Users className="h-4 w-4 text-brand" aria-hidden="true" />
                Verified partners
              </div>
              <h2 className="mt-3 text-4xl font-semibold tracking-tight text-ink tabular-nums">{orgCount || 0}</h2>
              <p className="mt-1 text-sm text-body">Organizations currently verified on the platform</p>
            </div>
          </div>

          {/* Recent Activity */}
          <div className="rounded-lg border border-hairline bg-surface p-6 md:p-8">
            <h3 className="mb-5 text-xl font-semibold text-ink">Recent completed donations</h3>
            
            {recentDonations && recentDonations.length > 0 ? (
              <div className="divide-y divide-hairline">
                {recentDonations.map((d: any) => (
                  <div key={d.id} className="flex items-start gap-3 py-4 first:pt-0 last:pb-0">
                    <div className="mt-1 flex-shrink-0">
                      <CheckCircle className="h-4 w-4 text-brand" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-ink">
                        {d.quantity} {d.quantity_unit} of {d.food_name} completed
                      </p>
                      <p className="mt-1 text-xs text-muted-ink">
                        Donated by a verified {d.provider?.type?.replace('_', ' ')?.toLowerCase() || 'partner'} • {new Date(d.updated_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-muted-ink">No recent rescues found yet.</p>
            )}
          </div>

        </div>
      </main>

      <footer className="mt-auto border-t border-hairline bg-canvas">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col md:flex-row justify-between items-center">
          <div className="flex items-center space-x-2 mb-4 md:mb-0">
            <Leaf className="h-5 w-5 text-brand" />
            <span className="font-semibold text-ink">FoodBridge</span>
          </div>
          <p className="text-sm text-muted-ink">© 2026 FoodBridge. All rights reserved.</p>
        </div>
      </footer>
    </div>
  )
}
