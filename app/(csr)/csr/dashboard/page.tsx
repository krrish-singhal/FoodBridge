import { createAdminClient } from '@/lib/supabase/admin'
import { getCurrentUser } from '@/lib/auth/getUser'
import { redirect } from 'next/navigation'
import { Award, TrendingUp, Users, HeartHandshake, ShieldCheck, Leaf } from 'lucide-react'

export default async function CsrDashboardPage() {
  const auth = await getCurrentUser()
  if (!auth) redirect('/login')

  const adminClient = createAdminClient()

  // Fetch real aggregated impact stats from database
  const { data: donations } = await adminClient
    .from('donations')
    .select('id, meals_estimate, quantity, status, created_at')

  const totalMeals = (donations || []).reduce((acc, d) => acc + (d.meals_estimate || 0), 0)
  const totalCompleted = (donations || []).filter(d => ['PICKED_UP', 'DELIVERED', 'DISTRIBUTED'].includes(d.status)).length
  const totalQuantityKg = (donations || []).reduce((acc, d) => acc + (Number(d.quantity) || 0), 0)
  const co2DivertedKg = Math.round(totalQuantityKg * 2.5)

  const { count: orgCount } = await adminClient
    .from('organizations')
    .select('id', { count: 'exact', head: true })

  return (
    <div className="max-w-7xl mx-auto space-y-8">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-surface p-6 rounded-lg border border-hairline shadow-none">
        <div>
          <div className="flex items-center space-x-2">
            <h1 className="text-2xl font-bold text-ink">CSR Dashboard</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-md text-xs font-semibold bg-warning-surface text-ochre-text">
              <Award className="w-3.5 h-3.5 mr-1" /> Corporate Impact Partner
            </span>
          </div>
          <p className="text-sm text-muted-ink mt-1">
            Corporate Social Responsibility & ESG Surplus Food Rescue Tracking
          </p>
        </div>
      </div>

      {/* KPI Stats Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-surface p-6 rounded-lg border border-hairline shadow-none flex items-center gap-4">
          <div className="p-3 bg-sage text-brand rounded-lg">
            <HeartHandshake className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-ink uppercase tracking-wider">Total Meals Rescued</p>
            <p className="text-2xl font-bold text-ink mt-0.5">{totalMeals.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-surface p-6 rounded-lg border border-hairline shadow-none flex items-center gap-4">
          <div className="p-3 bg-subtle text-body rounded-lg">
            <TrendingUp className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-ink uppercase tracking-wider">Completed Distributions</p>
            <p className="text-2xl font-bold text-ink mt-0.5">{totalCompleted}</p>
          </div>
        </div>

        <div className="bg-surface p-6 rounded-lg border border-hairline shadow-none flex items-center gap-4">
          <div className="p-3 bg-sage text-brand rounded-lg">
            <Leaf className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-ink uppercase tracking-wider">CO₂ Emissions Saved</p>
            <p className="text-2xl font-bold text-ink mt-0.5">{co2DivertedKg.toLocaleString()} kg</p>
          </div>
        </div>

        <div className="bg-surface p-6 rounded-lg border border-hairline shadow-none flex items-center gap-4">
          <div className="p-3 bg-subtle text-body rounded-lg">
            <Users className="w-6 h-6" />
          </div>
          <div>
            <p className="text-xs font-semibold text-muted-ink uppercase tracking-wider">Network Organizations</p>
            <p className="text-2xl font-bold text-ink mt-0.5">{orgCount || 0}</p>
          </div>
        </div>
      </div>

      {/* ESG Impact Overview */}
      <div className="bg-surface p-6 rounded-lg border border-hairline shadow-none space-y-4">
        <h2 className="text-lg font-bold text-ink flex items-center">
          <ShieldCheck className="w-5 h-5 mr-2 text-brand" />
          UN Sustainable Development Goals (SDG) Alignment
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-lg border border-hairline bg-warning-surface/50">
            <p className="text-xs font-bold text-ochre-text">SDG 2: Zero Hunger</p>
            <p className="text-sm text-body mt-1">Directly funding and overseeing high-volume surplus food transfers to verified grassroots shelters.</p>
          </div>
          <div className="p-4 rounded-lg border border-hairline bg-sage/50">
            <p className="text-xs font-bold text-brand">SDG 12: Responsible Consumption</p>
            <p className="text-sm text-body mt-1">Preventing commercial edible food from entering landfills through real-time matching.</p>
          </div>
          <div className="p-4 rounded-lg border border-hairline bg-subtle/50">
            <p className="text-xs font-bold text-body">SDG 13: Climate Action</p>
            <p className="text-sm text-body mt-1">Mitigating methane emissions from food decay with verified pickup proof and audit trails.</p>
          </div>
        </div>
      </div>
    </div>
  )
}
