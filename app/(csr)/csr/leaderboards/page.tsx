import { redirect } from 'next/navigation'
import { Trophy, Medal, Building2, HeartHandshake } from 'lucide-react'
import { getCurrentUser } from '@/lib/auth/getUser'
import { getCsrAnalyticsData } from '../data'

export const dynamic = 'force-dynamic'
export const revalidate = 0

function RankBadge({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-100 px-2.5 py-0.5 text-xs font-bold text-amber-800">
        <Trophy className="h-3.5 w-3.5" /> #1
      </span>
    )
  }
  if (rank === 2) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-xs font-bold text-slate-800">
        <Medal className="h-3.5 w-3.5" /> #2
      </span>
    )
  }
  if (rank === 3) {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-orange-100 px-2.5 py-0.5 text-xs font-bold text-orange-800">
        <Medal className="h-3.5 w-3.5" /> #3
      </span>
    )
  }
  return <span className="font-mono text-xs font-semibold text-gray-500">#{rank}</span>
}

export default async function CsrLeaderboardsPage() {
  const auth = await getCurrentUser()
  if (!auth) redirect('/login')

  const { providerLeaderboard, ngoLeaderboard } = await getCsrAnalyticsData()
  const topProviders = providerLeaderboard.slice(0, 15)
  const topNgos = ngoLeaderboard.slice(0, 15)

  return (
    <div className="max-w-7xl mx-auto space-y-6 pb-10">
      <div>
        <h1 className="text-2xl font-bold text-gray-900">Participation Leaderboards</h1>
        <p className="text-sm text-gray-500 mt-1">
          Top Food Donors and NGO Partners ranked by cumulative meals rescued and distribution reliability.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top Food Donors */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-2">
              <Building2 className="h-5 w-5 text-emerald-700" />
              <h2 className="text-base font-bold text-gray-900">Top Food Donors</h2>
            </div>
            <span className="text-xs font-semibold text-gray-500">Top {topProviders.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-slate-100 border-b border-gray-200">
                <tr>
                  <th className="py-3 pl-5 pr-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Rank</th>
                  <th className="px-2 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Donor</th>
                  <th className="px-2 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Meals</th>
                  <th className="px-2 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Kg</th>
                  <th className="py-3 pl-2 pr-5 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {topProviders.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pl-5 pr-2"><RankBadge rank={idx + 1} /></td>
                    <td className="px-2 py-3">
                      <div className="font-semibold text-gray-900">{p.name}</div>
                      <div className="text-xs text-gray-500">{p.city} • {p.type.replace(/_/g, ' ')}</div>
                    </td>
                    <td className="px-2 py-3 text-right font-mono font-bold text-emerald-700">
                      {p.totalMeals.toLocaleString()}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-gray-700">
                      {Math.round(p.totalFoodKg).toLocaleString()}
                    </td>
                    <td className="py-3 pl-2 pr-5 text-right font-mono text-xs text-gray-600">
                      {p.reliabilityScore.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Top NGO Partners */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-gray-200 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-2">
              <HeartHandshake className="h-5 w-5 text-amber-600" />
              <h2 className="text-base font-bold text-gray-900">Top NGO Partners</h2>
            </div>
            <span className="text-xs font-semibold text-gray-500">Top {topNgos.length}</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-slate-100 border-b border-gray-200">
                <tr>
                  <th className="py-3 pl-5 pr-2 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Rank</th>
                  <th className="px-2 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">NGO</th>
                  <th className="px-2 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Meals</th>
                  <th className="px-2 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Pickups</th>
                  <th className="py-3 pl-2 pr-5 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Score</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {topNgos.map((n, idx) => (
                  <tr key={n.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pl-5 pr-2"><RankBadge rank={idx + 1} /></td>
                    <td className="px-2 py-3">
                      <div className="font-semibold text-gray-900">{n.name}</div>
                      <div className="text-xs text-gray-500">{n.city}</div>
                    </td>
                    <td className="px-2 py-3 text-right font-mono font-bold text-emerald-700">
                      {n.totalMeals.toLocaleString()}
                    </td>
                    <td className="px-2 py-3 text-right font-mono text-gray-700">
                      {n.completedCount}
                    </td>
                    <td className="py-3 pl-2 pr-5 text-right font-mono text-xs text-gray-600">
                      {n.reliabilityScore.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}

