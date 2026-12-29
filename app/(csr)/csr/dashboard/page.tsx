import Link from 'next/link'
import { redirect } from 'next/navigation'
import {
  Award,
  TrendingUp,
  Users,
  HeartHandshake,
  ShieldCheck,
  Leaf,
  Scale,
  UserCheck,
  BarChart3,
  Trophy,
  ArrowRight,
} from 'lucide-react'
import { getCurrentUser } from '@/lib/auth/getUser'
import { getCsrAnalyticsData } from '../data'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function CsrDashboardPage() {
  const auth = await getCurrentUser()
  if (!auth) redirect('/login')

  const { summary, providerLeaderboard } = await getCsrAnalyticsData()
  const topDonors = providerLeaderboard.slice(0, 5)

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-white p-6 rounded-xl border border-gray-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2.5">
            <h1 className="text-2xl font-bold text-gray-900">CSR Impact Dashboard</h1>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200">
              <Award className="w-3.5 h-3.5 mr-1" /> Corporate Impact Partner
            </span>
          </div>
          <p className="text-sm text-gray-500 mt-1">
            Corporate Social Responsibility &amp; ESG Surplus Food Rescue Tracking
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <Link
            href="/csr/reports"
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors"
          >
            <BarChart3 className="w-4 h-4" />
            Reports &amp; Export
          </Link>
          <Link
            href="/csr/leaderboards"
            className="inline-flex items-center gap-1.5 rounded-lg border border-gray-200 bg-white hover:bg-gray-50 px-3.5 py-2 text-xs font-semibold text-gray-700 transition-colors"
          >
            <Trophy className="w-4 h-4 text-amber-600" />
            Leaderboards
          </Link>
        </div>
      </div>

      {/* REQ-33 Impact KPI Grid (6 metrics) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-emerald-50 border border-emerald-100 text-emerald-700 rounded-lg">
            <HeartHandshake className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Total Meals Rescued</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{summary.totalMeals.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-sky-50 border border-sky-100 text-sky-700 rounded-lg">
            <Scale className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Food Saved (kg)</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{summary.foodSavedKg.toLocaleString()} kg</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-amber-50 border border-amber-100 text-amber-700 rounded-lg">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">People Served (Est.)</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{summary.peopleServed.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-indigo-50 border border-indigo-100 text-indigo-700 rounded-lg">
            <TrendingUp className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Donations Completed</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{summary.completedDonations.toLocaleString()}</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-teal-50 border border-teal-100 text-teal-700 rounded-lg">
            <Leaf className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">CO₂ Impact Avoided</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">{summary.co2DivertedKg.toLocaleString()} kg</p>
          </div>
        </div>

        <div className="bg-white p-5 rounded-xl border border-gray-200 shadow-xs flex items-center gap-4">
          <div className="p-3 bg-purple-50 border border-purple-100 text-purple-700 rounded-lg">
            <Users className="w-5 h-5" />
          </div>
          <div>
            <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider">Verified Partners</p>
            <p className="text-2xl font-bold text-gray-900 mt-0.5">
              {summary.verifiedOrganizations}{' '}
              <span className="text-xs font-medium text-gray-500">/ {summary.totalOrganizations}</span>
            </p>
          </div>
        </div>
      </div>

      {/* Top Food Donors Preview */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="px-6 py-4 border-b border-gray-100 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Trophy className="w-4 h-4 text-amber-600" />
            <h2 className="text-base font-bold text-gray-900">Top Food Donors</h2>
          </div>
          <Link
            href="/csr/leaderboards"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:text-emerald-800"
          >
            View full leaderboard
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200 text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="py-3 pl-6 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">Rank</th>
                <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">Organization</th>
                <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-600">City</th>
                <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-600">Meals Contributed</th>
                <th className="py-3 pl-3 pr-6 text-right text-xs font-semibold uppercase tracking-wider text-slate-600">Food Saved</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 bg-white">
              {topDonors.map((donor, idx) => (
                <tr key={donor.id} className="hover:bg-gray-50/70">
                  <td className="py-3 pl-6 pr-3 font-mono text-xs font-bold text-gray-600">#{idx + 1}</td>
                  <td className="px-3 py-3 font-semibold text-gray-900">{donor.name}</td>
                  <td className="px-3 py-3 text-gray-600">{donor.city}</td>
                  <td className="px-3 py-3 text-right font-mono font-semibold text-emerald-700">
                    {donor.totalMeals.toLocaleString()}
                  </td>
                  <td className="py-3 pl-3 pr-6 text-right font-mono text-gray-700">
                    {Math.round(donor.totalFoodKg).toLocaleString()} kg
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ESG Impact Overview */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-gray-900 flex items-center">
          <ShieldCheck className="w-5 h-5 mr-2 text-emerald-600" />
          UN Sustainable Development Goals (SDG) Alignment
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/50">
            <p className="text-xs font-bold text-amber-800">SDG 2: Zero Hunger</p>
            <p className="text-sm text-gray-700 mt-1">
              Directly funding and overseeing high-volume surplus food transfers to verified grassroots shelters.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/50">
            <p className="text-xs font-bold text-emerald-800">SDG 12: Responsible Consumption</p>
            <p className="text-sm text-gray-700 mt-1">
              Preventing commercial edible food from entering landfills through real-time matching.
            </p>
          </div>
          <div className="p-4 rounded-xl border border-sky-200 bg-sky-50/50">
            <p className="text-xs font-bold text-sky-800">SDG 13: Climate Action</p>
            <p className="text-sm text-gray-700 mt-1">
              Mitigating methane emissions from food decay with verified pickup proof and audit trails.
            </p>
          </div>
        </div>
      </div>
    </div>
  )
}
