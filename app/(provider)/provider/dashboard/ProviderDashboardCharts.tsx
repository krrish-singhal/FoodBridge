'use client'

import { useState } from 'react'
import {
  Info,
  Calendar,
  X,
} from 'lucide-react'
import { HappyScoreBreakdown } from '@/lib/analytics/happy-score'

interface DonationSummaryItem {
  id: string
  food_name: string
  meals_estimate: number
  quantity: number
  quantity_unit: string
  status: string
  created_at: string
  category_name?: string
}

interface ProviderDashboardChartsProps {
  donations: DonationSummaryItem[]
  happyScore: HappyScoreBreakdown
  orgName: string
  dateRange: string
}

export function ProviderDashboardCharts({
  donations,
  happyScore,
  orgName,
  dateRange: initialDateRange,
}: ProviderDashboardChartsProps) {
  const [dateRange, setDateRange] = useState(initialDateRange || 'all')
  const [metricTab, setMetricTab] = useState<'meals' | 'weight'>('meals')
  const [showHappyModal, setShowHappyModal] = useState(false)
  const [hoveredStatusSlice, setHoveredStatusSlice] = useState<string | null>(null)
  // Standard conversion policy: 1 portion = 0.4 kg, 1 meal = 0.4 kg; 1 kg = 2.5 meals
  const toKg = (quantity: number, unit: string, meals: number) => {
    const u = (unit || '').toLowerCase()
    if (u === 'kg' || u === 'kgs' || u === 'kilograms') return quantity
    if (u === 'portions' || u === 'plates' || u === 'packets') return quantity * 0.4
    if (meals > 0) return meals * 0.4
    return quantity
  }

  // Filter donations by date range
  const now = new Date()
  const filteredDonations = donations.filter(d => {
    if (dateRange === 'all') return true
    const itemDate = new Date(d.created_at)
    const diffDays = (now.getTime() - itemDate.getTime()) / (1000 * 3600 * 24)
    if (dateRange === '7d') return diffDays <= 7
    if (dateRange === '30d') return diffDays <= 30
    if (dateRange === '90d') return diffDays <= 90
    return true
  })

  // KPI Calculations
  const totalDonations = filteredDonations.length
  const completedDonations = filteredDonations.filter(d =>
    ['DISTRIBUTED', 'DELIVERED', 'PICKED_UP'].includes(d.status)
  )
  const totalMealsSaved = completedDonations.reduce((sum, d) => sum + (d.meals_estimate || 0), 0)
  const totalWeightSavedKg = completedDonations.reduce(
    (sum, d) => sum + toKg(d.quantity, d.quantity_unit, d.meals_estimate),
    0
  )
  const successRate = totalDonations > 0 ? Math.round((completedDonations.length / totalDonations) * 100) : 100

  // Status Distribution
  const statusCounts: Record<string, number> = {}
  filteredDonations.forEach(d => {
    statusCounts[d.status] = (statusCounts[d.status] || 0) + 1
  })

  const statusColors: Record<string, { bg: string; stroke: string; label: string }> = {
    DELIVERED: { bg: 'var(--chart-1)', stroke: 'var(--chart-1)', label: 'Delivered / Rescued' },
    DISTRIBUTED: { bg: 'var(--chart-2)', stroke: 'var(--chart-2)', label: 'Distributed' },
    PICKED_UP: { bg: 'var(--chart-1)', stroke: 'var(--chart-1)', label: 'Picked Up' },
    AVAILABLE: { bg: 'var(--chart-3)', stroke: 'var(--chart-3)', label: 'Available (Listing)' },
    MATCHED: { bg: 'var(--chart-4)', stroke: 'var(--chart-4)', label: 'Matched with NGO' },
    PICKUP_SCHEDULED: { bg: 'var(--chart-2)', stroke: 'var(--chart-2)', label: 'Pickup Scheduled' },
    EXPIRED: { bg: 'var(--chart-3)', stroke: 'var(--chart-3)', label: 'Expired' },
    CANCELLED: { bg: 'var(--chart-4)', stroke: 'var(--chart-4)', label: 'Cancelled' },
  }

  const statusSlices = Object.entries(statusCounts).map(([status, count]) => ({
    status,
    count,
    label: statusColors[status]?.label || status,
    color: statusColors[status]?.bg || 'var(--chart-4)',
    percent: totalDonations > 0 ? Math.round((count / totalDonations) * 100) : 0,
  }))

  // Monthly Trend Data
  const monthlyData: Record<string, { meals: number; weight: number }> = {}
  filteredDonations.forEach(d => {
    const date = new Date(d.created_at)
    const monthKey = date.toLocaleString('default', { month: 'short' })
    if (!monthlyData[monthKey]) monthlyData[monthKey] = { meals: 0, weight: 0 }
    if (['DISTRIBUTED', 'DELIVERED', 'PICKED_UP'].includes(d.status)) {
      monthlyData[monthKey].meals += d.meals_estimate || 0
      monthlyData[monthKey].weight += toKg(d.quantity, d.quantity_unit, d.meals_estimate)
    }
  })

  const trendMonths = Object.keys(monthlyData).length > 0 ? Object.keys(monthlyData) : ['Past', 'Recent', 'Current']
  const trendValues = trendMonths.map(m =>
    metricTab === 'meals' ? monthlyData[m]?.meals || 0 : Math.round(monthlyData[m]?.weight || 0)
  )
  const maxTrendVal = Math.max(...trendValues, 10)

  // Category Distribution
  const categoryCounts: Record<string, number> = {}
  filteredDonations.forEach(d => {
    const cat = d.category_name || 'Cooked Meals'
    categoryCounts[cat] = (categoryCounts[cat] || 0) + 1
  })
  const categoryList = Object.entries(categoryCounts).map(([name, count]) => ({
    name,
    count,
    pct: totalDonations > 0 ? Math.round((count / totalDonations) * 100) : 0,
  }))

  return (
    <div className="space-y-6">
      {/* Date Range Selector & Global Actions */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-surface p-4 rounded-lg border border-hairline shadow-none">
        <div className="flex items-center space-x-2">
          <Calendar className="w-5 h-5 text-brand" />
          <span className="text-sm font-semibold text-body">Filter Analysis:</span>
          <div className="inline-flex rounded-lg border border-hairline bg-canvas p-1">
            {[
              { id: 'all', label: 'All Time' },
              { id: '90d', label: 'Past 90 Days' },
              { id: '30d', label: 'Past 30 Days' },
              { id: '7d', label: 'Past 7 Days' },
            ].map(r => (
              <button
                key={r.id}
                onClick={() => setDateRange(r.id)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-all ${
                  dateRange === r.id
                    ? 'bg-brand text-white shadow-none'
                    : 'text-body hover:text-ink'
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>
        </div>

        {/* Happy Score */}
        <button
          onClick={() => setShowHappyModal(true)}
          className="inline-flex items-center space-x-2 px-3.5 py-1.5 rounded-md bg-sage border border-hairline text-brand hover:bg-sage transition-colors shadow-none"
        >
          <span className="text-xs font-semibold">Happy Score:</span>
          <span className="text-sm font-semibold text-brand tabular-nums">{happyScore.score}/100</span>
          <span className="rounded-md bg-sage px-2 py-0.5 text-xs font-medium text-brand">
            {happyScore.tier}
          </span>
          <Info className="ml-1 h-4 w-4 text-brand" />
        </button>
      </div>

      <div className="grid grid-cols-1 divide-y divide-hairline overflow-hidden rounded-lg border border-hairline bg-surface sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-ink">Meals rescued</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-ink tabular-nums">{totalMealsSaved.toLocaleString()}</p>
          <p className="mt-1 text-xs text-body">Completed donations</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-ink">Weight diverted</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-ink tabular-nums">
            {Math.round(totalWeightSavedKg).toLocaleString()} <span className="text-base font-normal">kg</span>
          </p>
          <p className="mt-1 text-xs text-body">Estimated weight from completed donations</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-ink">Listing fulfillment</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-ink tabular-nums">
            {totalDonations > 0 ? `${successRate}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-body">
            {totalDonations > 0 ? `${completedDonations.length} of ${totalDonations} batches completed` : 'No donations in this period'}
          </p>
        </div>
        <button type="button" onClick={() => setShowHappyModal(true)} className="p-5 text-left transition-colors hover:bg-subtle">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-ink">Happy Score</p>
          <p className="mt-2 text-3xl font-semibold tracking-tight text-ink tabular-nums">{happyScore.score}<span className="ml-1 text-base font-normal text-muted-ink">/ 100</span></p>
          <p className="mt-1 text-xs text-body">{happyScore.tier}</p>
        </button>
      </div>

      {/* Visualizations Section: 2 Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Trend Spline Chart (2 cols) */}
        <div className="lg:col-span-2 bg-surface rounded-lg border border-hairline shadow-none p-6 flex flex-col justify-between">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 mb-6">
            <div>
              <h3 className="text-base font-bold text-ink">Donation Impact Trends</h3>
              <p className="text-xs text-muted-ink">Track monthly surplus food recovery and meal distribution.</p>
            </div>
            {/* Meals vs Weight Toggle */}
            <div className="inline-flex rounded-lg border border-hairline bg-canvas p-1">
              <button
                onClick={() => setMetricTab('meals')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                  metricTab === 'meals' ? 'bg-surface text-brand shadow-none' : 'text-muted-ink hover:text-body'
                }`}
              >
                Meals ({totalMealsSaved})
              </button>
              <button
                onClick={() => setMetricTab('weight')}
                className={`px-3 py-1 text-xs font-semibold rounded-md transition-colors ${
                  metricTab === 'weight' ? 'bg-surface text-ochre-text shadow-none' : 'text-muted-ink hover:text-body'
                }`}
              >
                Weight ({Math.round(totalWeightSavedKg)} kg)
              </button>
            </div>
          </div>

          {/* SVG Curved Spline Area Chart */}
          <div className="w-full h-64 relative flex items-end">
            <svg className="w-full h-full overflow-visible" viewBox="0 0 500 200" preserveAspectRatio="none">
              {/* Grid lines */}
              <line x1="0" y1="40" x2="500" y2="40" stroke="var(--hairline)" strokeDasharray="4 4" />
              <line x1="0" y1="100" x2="500" y2="100" stroke="var(--hairline)" strokeDasharray="4 4" />
              <line x1="0" y1="160" x2="500" y2="160" stroke="var(--hairline)" strokeDasharray="4 4" />

              {/* Area spline */}
              {(() => {
                const points = trendValues.map((v, i) => {
                  const x = (i / Math.max(trendValues.length - 1, 1)) * 480 + 10
                  const y = 180 - (v / maxTrendVal) * 140
                  return { x, y, v, month: trendMonths[i] }
                })

                if (points.length < 2) return null

                // Generate cubic bezier path
                let pathD = `M ${points[0].x} ${points[0].y}`
                for (let i = 0; i < points.length - 1; i++) {
                  const curr = points[i]
                  const next = points[i + 1]
                  const cp1x = curr.x + (next.x - curr.x) / 2
                  const cp1y = curr.y
                  const cp2x = curr.x + (next.x - curr.x) / 2
                  const cp2y = next.y
                  pathD += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${next.x} ${next.y}`
                }

                const areaD = `${pathD} L ${points[points.length - 1].x} 190 L ${points[0].x} 190 Z`

                return (
                  <g>
                    <path d={areaD} fill="var(--sage)" />
                    <path
                      d={pathD}
                      fill="none"
                      stroke={metricTab === 'meals' ? 'var(--chart-1)' : 'var(--chart-3)'}
                      strokeWidth="3.5"
                      strokeLinecap="round"
                    />
                    {points.map((p, idx) => (
                      <g key={idx} className="cursor-pointer group">
                        <circle
                          cx={p.x}
                          cy={p.y}
                          r="5"
                          fill="var(--surface)"
                          stroke={metricTab === 'meals' ? 'var(--chart-1)' : 'var(--chart-3)'}
                          strokeWidth="2.5"
                        />
                        <text
                          x={p.x}
                          y={p.y - 12}
                          textAnchor="middle"
                          className="text-[11px] font-bold fill-body"
                        >
                          {p.v}
                        </text>
                      </g>
                    ))}
                  </g>
                )
              })()}
            </svg>
          </div>

          {/* Month labels */}
          <div className="flex justify-between text-xs font-semibold text-muted-ink pt-3 border-t border-hairline">
            {trendMonths.map((m, i) => (
              <span key={i}>{m}</span>
            ))}
          </div>
        </div>

        {/* Right Column: Status Breakdown Donut Chart (1 col) */}
        <div className="bg-surface rounded-lg border border-hairline shadow-none p-6 flex flex-col justify-between">
          <div>
            <h3 className="text-base font-bold text-ink">Donation Lifecycle</h3>
            <p className="text-xs text-muted-ink">Live statuses across active & delivered batches.</p>
          </div>

          {/* Donut Chart */}
          <div className="relative my-4 flex items-center justify-center h-48">
            <svg className="w-40 h-40 transform -rotate-90" viewBox="0 0 100 100">
              <circle cx="50" cy="50" r="38" fill="none" stroke="var(--hairline)" strokeWidth="12" />
              {(() => {
                let accumulatedPercent = 0
                return statusSlices.map((slice, idx) => {
                  const circumference = 2 * Math.PI * 38
                  const strokeDasharray = `${(slice.percent / 100) * circumference} ${circumference}`
                  const strokeDashoffset = -((accumulatedPercent / 100) * circumference)
                  accumulatedPercent += slice.percent

                  return (
                    <circle
                      key={idx}
                      cx="50"
                      cy="50"
                      r="38"
                      fill="none"
                      stroke={slice.color}
                      strokeWidth="12"
                      strokeDasharray={strokeDasharray}
                      strokeDashoffset={strokeDashoffset}
                      className="transition-all duration-300 hover:opacity-80 cursor-pointer"
                      onMouseEnter={() => setHoveredStatusSlice(slice.status)}
                      onMouseLeave={() => setHoveredStatusSlice(null)}
                    />
                  )
                })
              })()}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
              <span className="text-2xl font-extrabold text-ink">{totalDonations}</span>
              <span className="text-[11px] font-medium text-muted-ink uppercase tracking-wider">Total Listings</span>
            </div>
          </div>

          {/* Legend */}
          <div className="space-y-1.5 pt-3 border-t border-hairline max-h-40 overflow-y-auto">
            {statusSlices.map((slice, idx) => (
              <div
                key={idx}
                className={`flex items-center justify-between text-xs p-1 rounded-md transition-colors ${
                  hoveredStatusSlice === slice.status ? 'bg-subtle font-semibold' : ''
                }`}
              >
                <div className="flex items-center space-x-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: slice.color }} />
                  <span className="text-body">{slice.label}</span>
                </div>
                <span className="font-bold text-ink">
                  {slice.count} ({slice.percent}%)
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Category Breakdown Bar Progress */}
      <div className="rounded-lg border border-hairline bg-surface p-6">
        <h3 className="text-base font-bold text-ink mb-1">Food Category Distribution</h3>
        <p className="text-xs text-muted-ink mb-4">Breakdown of surplus food streams donated by your kitchen.</p>

        <div className="divide-y divide-hairline">
          {categoryList.map(cat => (
            <div key={cat.name} className="py-3 first:pt-0 last:pb-0">
              <div className="mb-1.5 flex justify-between items-center text-xs font-semibold text-body">
                <span>{cat.name}</span>
                <span className="text-brand tabular-nums">{cat.count} listings ({cat.pct}%)</span>
              </div>
              <div className="h-2 w-full overflow-hidden rounded-md bg-subtle">
                <div
                  className="h-2 rounded-md bg-brand transition-all duration-500"
                  style={{ width: `${cat.pct}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Happy Score Transparency Modal */}
      {showHappyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4">
          <div className="bg-surface rounded-lg max-w-lg w-full p-6 shadow-none border border-hairline animate-in fade-in zoom-in-95 duration-150">
            <div className="flex justify-between items-start border-b border-hairline pb-4">
              <div>
                <h3 className="text-lg font-bold text-ink">Happy Score Breakdown</h3>
                <p className="text-xs text-muted-ink">{orgName} • Transparent Scoring Model</p>
              </div>
              <button
                onClick={() => setShowHappyModal(false)}
                className="text-muted-ink hover:text-body rounded-lg p-1"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="my-5 border-y border-hairline py-4 text-center">
              <span className="text-4xl font-extrabold text-brand">{happyScore.score}</span>
              <span className="text-base text-muted-ink font-semibold"> / 100</span>
              <p className="text-xs font-bold uppercase tracking-wider text-brand mt-1">
                Tier: {happyScore.tier} ({happyScore.change >= 0 ? `+${happyScore.change}` : happyScore.change} pts in last 30d)
              </p>
              <p className="text-xs text-brand/80 mt-2 font-medium">{happyScore.summary}</p>
            </div>

            <div className="max-h-60 overflow-y-auto pr-1">
              <h4 className="text-xs font-bold uppercase tracking-wider text-muted-ink">Score Factors</h4>
              {happyScore.factors.map((f, i) => (
                <div key={i} className="flex justify-between items-start border-t border-hairline py-3 text-xs">
                  <div>
                    <span className="font-semibold text-ink">{f.category}</span>
                    <p className="text-muted-ink text-[11px] mt-0.5">{f.explanation}</p>
                  </div>
                  <span className="ml-3 whitespace-nowrap font-semibold text-brand tabular-nums">
                    +{f.points} / {f.maxPoints}
                  </span>
                </div>
              ))}

              {happyScore.penalties.length > 0 && (
                <>
                  <h4 className="border-t border-hairline pt-3 text-xs font-bold uppercase tracking-wider text-danger">Deductions</h4>
                  {happyScore.penalties.map((p, i) => (
                    <div key={i} className="flex justify-between items-center border-t border-hairline py-3 text-xs text-danger">
                      <span>{p.reason}</span>
                      <span className="font-bold">-{p.deduction} pts</span>
                    </div>
                  ))}
                </>
              )}
            </div>

            <div className="mt-6 pt-4 border-t border-hairline flex justify-end">
              <button
                onClick={() => setShowHappyModal(false)}
                className="px-4 py-2 bg-brand text-white rounded-lg text-xs font-semibold hover:bg-brand-hover transition-colors"
              >
                Done
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
