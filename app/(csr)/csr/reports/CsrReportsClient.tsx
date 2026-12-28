'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import { Download, BarChart3, Search } from 'lucide-react'
import { format } from 'date-fns'
import type { CsrAnalyticsPayload } from '../data'

type PeriodType = 'daily' | 'weekly' | 'monthly'
type MetricType = 'meals' | 'foodKg' | 'donations'
type ChartType = 'bar' | 'histogram' | 'area'
type ReportTab = 'organizations' | 'ngos' | 'donations'

export function CsrReportsClient({ data }: { data: CsrAnalyticsPayload }) {
  const [period, setPeriod] = useState<PeriodType>('monthly')
  const [metric, setMetric] = useState<MetricType>('meals')
  const [chartType, setChartType] = useState<ChartType>('bar')
  const [activeTab, setActiveTab] = useState<ReportTab>('organizations')
  const [searchQuery, setSearchQuery] = useState('')
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null)
  const [hoveredBinIdx, setHoveredBinIdx] = useState<number | null>(null)
  const [chartsReady, setChartsReady] = useState(false)

  const gradId = useId()

  useEffect(() => {
    const frame = requestAnimationFrame(() => setChartsReady(true))
    return () => cancelAnimationFrame(frame)
  }, [])

  const series = useMemo(() => {
    if (period === 'daily') return data.dailySeries
    if (period === 'weekly') return data.weeklySeries
    return data.monthlySeries
  }, [data.dailySeries, data.monthlySeries, data.weeklySeries, period])

  const getValue = (item: (typeof series)[number]) => {
    if (metric === 'foodKg') return Math.round(item.foodKg)
    if (metric === 'donations') return item.donations
    return item.meals
  }

  const maxVal = Math.max(...series.map(getValue), 10)
  const chartWidth = 720
  const chartHeight = 250
  const pad = { top: 28, right: 20, bottom: 44, left: 56 }

  const points = series.map((item, idx) => {
    const x =
      pad.left +
      (idx / Math.max(series.length - 1, 1)) * (chartWidth - pad.left - pad.right)
    const val = getValue(item)
    const y =
      chartHeight -
      pad.bottom -
      (val / maxVal) * (chartHeight - pad.top - pad.bottom)
    return { x, y, val, item }
  })

  const linePath = useMemo(() => {
    if (points.length === 0) return ''
    if (points.length === 1) return `M ${points[0].x} ${points[0].y}`
    return points
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
      .join(' ')
  }, [points])

  const areaPath =
    points.length > 0
      ? `${linePath} L ${points[points.length - 1].x} ${chartHeight - pad.bottom} L ${points[0].x} ${chartHeight - pad.bottom} Z`
      : ''

  // Histogram bins (5 bins over selected period)
  const vals = series.map(getValue)
  const hMin = vals.length ? Math.min(...vals) : 0
  const hMax = vals.length ? Math.max(...vals) : 10
  const binCount = 5
  const binSpan = Math.max(Math.ceil((hMax - hMin + 1) / binCount), 1)
  const histogramBins = Array.from({ length: binCount }, (_, bIdx) => {
    const start = hMin + bIdx * binSpan
    const end = start + binSpan - 1
    const matches = series.filter((pt) => {
      const v = getValue(pt)
      return bIdx === binCount - 1 ? v >= start : v >= start && v <= end
    })
    return {
      label: `${start.toLocaleString()}–${end.toLocaleString()}`,
      shortLabel: `${start >= 1000 ? `${(start / 1000).toFixed(1)}k` : start}–${end >= 1000 ? `${(end / 1000).toFixed(1)}k` : end}`,
      count: matches.length,
      periods: matches.map((m) => m.label),
    }
  })
  const maxBinCount = Math.max(...histogramBins.map((b) => b.count), 1)

  const q = searchQuery.trim().toLowerCase()
  const filteredProviders = data.providerLeaderboard.filter(
    (o) => !q || o.name.toLowerCase().includes(q) || o.city.toLowerCase().includes(q)
  )
  const filteredNgos = data.ngoLeaderboard.filter(
    (o) => !q || o.name.toLowerCase().includes(q) || o.city.toLowerCase().includes(q)
  )
  const filteredDonations = data.donationReports.filter(
    (d) =>
      !q ||
      d.foodName.toLowerCase().includes(q) ||
      d.providerName.toLowerCase().includes(q) ||
      d.ngoName.toLowerCase().includes(q)
  )

  const handleExportCsv = () => {
    const headers = ['Section', 'Name / Period', 'Metric 1', 'Metric 2', 'Metric 3', 'Status / Details']
    const rows: string[][] = [
      ['Summary', 'Total Meals Rescued', String(data.summary.totalMeals), 'meals', '', 'Platform total'],
      ['Summary', 'Food Saved', String(data.summary.foodSavedKg), 'kg', '', 'Platform total'],
      ['Summary', 'People Served (Est.)', String(data.summary.peopleServed), 'people', '', '1 meal = 1 person'],
      ['Summary', 'CO2 Avoided', String(data.summary.co2DivertedKg), 'kg CO2e', '', '2.5 kg CO2e / kg food'],
    ]

    series.forEach((s) => {
      rows.push([
        `${period.toUpperCase()} Trend`,
        s.label,
        `${s.meals} meals`,
        `${Math.round(s.foodKg)} kg`,
        `${s.donations} listings`,
        `${s.completed} completed`,
      ])
    })

    data.providerLeaderboard.forEach((p, idx) => {
      rows.push([
        'Provider Performance',
        `#${idx + 1} ${p.name}`,
        `${p.totalMeals} meals`,
        `${Math.round(p.totalFoodKg)} kg`,
        `${p.completedCount}/${p.donationsCount} completed`,
        `${p.city} | Reliability: ${p.reliabilityScore.toFixed(1)}`,
      ])
    })

    data.ngoLeaderboard.forEach((n, idx) => {
      rows.push([
        'NGO Performance',
        `#${idx + 1} ${n.name}`,
        `${n.totalMeals} meals`,
        `${Math.round(n.totalFoodKg)} kg`,
        `${n.completedCount}/${n.donationsCount} completed`,
        `${n.city} | Reliability: ${n.reliabilityScore.toFixed(1)}`,
      ])
    })

    const csv = [
      headers.join(','),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `foodbridge-csr-report-${period}-${new Date().toISOString().split('T')[0]}.csv`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">CSR Reports &amp; ESG Analytics</h1>
          <p className="text-sm text-gray-500 mt-1">
            Daily, weekly, and monthly impact reports across organizations, NGOs, and donation batches.
          </p>
        </div>

        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition-colors cursor-pointer"
        >
          <Download className="h-4 w-4" />
          Export CSR Report (CSV)
        </button>
      </div>

      {/* Period & Chart Card */}
      <div className="bg-white p-6 rounded-xl border border-gray-200 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700">
              <BarChart3 className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-base font-bold text-gray-900">Redistribution Volume Trends</h2>
              <p className="text-xs text-gray-500">Switch between daily, weekly, and monthly reporting periods</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {/* Period Selector */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs font-semibold">
              {(['daily', 'weekly', 'monthly'] as const).map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => {
                    setPeriod(p)
                    setHoveredIdx(null)
                    setHoveredBinIdx(null)
                  }}
                  className={`px-2.5 py-1 rounded-md capitalize transition-all cursor-pointer ${
                    period === p ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            {/* Chart Type Selector */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => setChartType('bar')}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  chartType === 'bar' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Bar
              </button>
              <button
                type="button"
                onClick={() => setChartType('histogram')}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  chartType === 'histogram' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Histogram
              </button>
              <button
                type="button"
                onClick={() => setChartType('area')}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  chartType === 'area' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Area
              </button>
            </div>

            {/* Metric Selector */}
            <div className="flex items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs font-semibold">
              <button
                type="button"
                onClick={() => setMetric('meals')}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  metric === 'meals' ? 'bg-white text-emerald-700 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Meals
              </button>
              <button
                type="button"
                onClick={() => setMetric('foodKg')}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  metric === 'foodKg' ? 'bg-white text-sky-700 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Food (kg)
              </button>
              <button
                type="button"
                onClick={() => setMetric('donations')}
                className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                  metric === 'donations' ? 'bg-white text-amber-700 shadow-xs' : 'text-gray-500 hover:text-gray-900'
                }`}
              >
                Donations
              </button>
            </div>
          </div>
        </div>

        <div className="relative w-full overflow-x-auto">
          {chartType === 'bar' && (
            <svg className="w-full min-w-[520px] h-64 overflow-visible" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
              {[0.25, 0.5, 0.75, 1].map((pct, i) => {
                const y = chartHeight - pad.bottom - pct * (chartHeight - pad.top - pad.bottom)
                return (
                  <g key={i}>
                    <line x1={pad.left} y1={y} x2={chartWidth - pad.right} y2={y} stroke="#f1f5f9" strokeDasharray="4 4" />
                    <text x={pad.left - 8} y={y + 4} textAnchor="end" className="text-[11px] font-mono fill-gray-500">
                      {Math.round(maxVal * pct).toLocaleString()}
                    </text>
                  </g>
                )
              })}
              <line x1={pad.left} y1={chartHeight - pad.bottom} x2={chartWidth - pad.right} y2={chartHeight - pad.bottom} stroke="#cbd5e1" strokeWidth="1.5" />
              {series.map((item, idx) => {
                const plotW = chartWidth - pad.left - pad.right
                const plotH = chartHeight - pad.top - pad.bottom
                const slotW = plotW / Math.max(series.length, 1)
                const barW = Math.min(slotW * 0.62, 34)
                const val = getValue(item)
                const targetH = val > 0 ? Math.max((val / maxVal) * plotH, 4) : 0
                const barH = chartsReady ? targetH : 0
                const x = pad.left + idx * slotW + (slotW - barW) / 2
                const y = chartHeight - pad.bottom - barH
                const isHovered = hoveredIdx === idx
                const fill =
                  metric === 'meals'
                    ? isHovered ? '#047857' : '#10b981'
                    : metric === 'foodKg'
                    ? isHovered ? '#0369a1' : '#0284c7'
                    : isHovered ? '#b45309' : '#d97706'

                return (
                  <g
                    key={item.key}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx="3"
                      fill={fill}
                      style={{ transition: 'all 550ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                    />
                    {isHovered && (
                      <text x={x + barW / 2} y={Math.max(y - 6, 14)} textAnchor="middle" className="text-[11px] font-bold fill-gray-800">
                        {val.toLocaleString()}
                      </text>
                    )}
                    {(series.length <= 10 || idx % 2 === 0) && (
                      <text x={x + barW / 2} y={chartHeight - 14} textAnchor="middle" className="text-[10px] font-medium fill-gray-600">
                        {item.label}
                      </text>
                    )}
                  </g>
                )
              })}
            </svg>
          )}

          {chartType === 'histogram' && (
            <svg className="w-full min-w-[520px] h-64 overflow-visible" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
              {[0.25, 0.5, 0.75, 1].map((pct, i) => {
                const y = chartHeight - pad.bottom - pct * (chartHeight - pad.top - pad.bottom)
                const tick = (maxBinCount * pct).toFixed(1).replace(/\.0$/, '')
                return (
                  <g key={i}>
                    <line x1={pad.left} y1={y} x2={chartWidth - pad.right} y2={y} stroke="#f1f5f9" strokeDasharray="4 4" />
                    <text x={pad.left - 8} y={y + 4} textAnchor="end" className="text-[11px] font-mono fill-gray-500">
                      {tick}
                    </text>
                  </g>
                )
              })}
              <line x1={pad.left} y1={chartHeight - pad.bottom} x2={chartWidth - pad.right} y2={chartHeight - pad.bottom} stroke="#cbd5e1" strokeWidth="1.5" />
              {histogramBins.map((bin, idx) => {
                const plotW = chartWidth - pad.left - pad.right
                const plotH = chartHeight - pad.top - pad.bottom
                const binW = plotW / binCount
                const barW = binW - 4
                const targetH = bin.count > 0 ? Math.max((bin.count / maxBinCount) * plotH, 6) : 0
                const barH = chartsReady ? targetH : 0
                const x = pad.left + idx * binW + 2
                const y = chartHeight - pad.bottom - barH
                const isHovered = hoveredBinIdx === idx

                return (
                  <g
                    key={bin.label}
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredBinIdx(idx)}
                    onMouseLeave={() => setHoveredBinIdx(null)}
                  >
                    <rect
                      x={x}
                      y={y}
                      width={barW}
                      height={barH}
                      rx="2"
                      fill={isHovered ? '#065f46' : '#059669'}
                      stroke="#ffffff"
                      strokeWidth="1"
                      style={{ transition: 'all 550ms cubic-bezier(0.22, 1, 0.36, 1)' }}
                    />
                    <text x={x + barW / 2} y={Math.max(y - 6, 14)} textAnchor="middle" className="text-[11px] font-bold fill-gray-700">
                      {bin.count}
                    </text>
                    <text x={x + barW / 2} y={chartHeight - 14} textAnchor="middle" className="text-[11px] font-medium fill-gray-600">
                      {bin.shortLabel}
                    </text>
                  </g>
                )
              })}
            </svg>
          )}

          {chartType === 'area' && (
            <svg className="w-full min-w-[520px] h-64 overflow-visible" viewBox={`0 0 ${chartWidth} ${chartHeight}`}>
              <defs>
                <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#059669" stopOpacity="0.28" />
                  <stop offset="100%" stopColor="#059669" stopOpacity="0.0" />
                </linearGradient>
              </defs>
              {[0.25, 0.5, 0.75, 1].map((pct, i) => {
                const y = chartHeight - pad.bottom - pct * (chartHeight - pad.top - pad.bottom)
                return (
                  <g key={i}>
                    <line x1={pad.left} y1={y} x2={chartWidth - pad.right} y2={y} stroke="#f1f5f9" strokeDasharray="4 4" />
                    <text x={pad.left - 8} y={y + 4} textAnchor="end" className="text-[11px] font-mono fill-gray-500">
                      {Math.round(maxVal * pct).toLocaleString()}
                    </text>
                  </g>
                )
              })}
              <line x1={pad.left} y1={chartHeight - pad.bottom} x2={chartWidth - pad.right} y2={chartHeight - pad.bottom} stroke="#cbd5e1" strokeWidth="1.5" />
              {areaPath && <path d={areaPath} fill={`url(#${gradId})`} />}
              {linePath && <path d={linePath} fill="none" stroke="#059669" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />}
              {points.map((pt, idx) => (
                <g key={pt.item.key}>
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r={hoveredIdx === idx ? 6 : 4}
                    fill="#ffffff"
                    stroke="#059669"
                    strokeWidth="2.5"
                    className="cursor-pointer"
                    onMouseEnter={() => setHoveredIdx(idx)}
                    onMouseLeave={() => setHoveredIdx(null)}
                  />
                  {(series.length <= 10 || idx % 2 === 0) && (
                    <text x={pt.x} y={chartHeight - 14} textAnchor="middle" className="text-[10px] font-medium fill-gray-600">
                      {pt.item.label}
                    </text>
                  )}
                </g>
              ))}
            </svg>
          )}
        </div>
      </div>

      {/* Organization-Level, NGO-Performance & Donation-Level Report Tabs */}
      <div className="bg-white rounded-xl border border-gray-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-gray-200 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
          <div className="flex flex-wrap items-center gap-1 bg-gray-100 p-1 rounded-lg text-xs font-semibold">
            <button
              type="button"
              onClick={() => setActiveTab('organizations')}
              className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                activeTab === 'organizations' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Organization-Level ({filteredProviders.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('ngos')}
              className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                activeTab === 'ngos' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              NGO Performance ({filteredNgos.length})
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('donations')}
              className={`px-3 py-1.5 rounded-md transition-all cursor-pointer ${
                activeTab === 'donations' ? 'bg-white text-gray-900 shadow-xs' : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Donation-Level ({filteredDonations.length})
            </button>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Filter report rows..."
              className="h-9 w-full rounded-lg border border-gray-200 bg-gray-50/70 pl-9 pr-3 text-sm text-gray-900 placeholder:text-gray-400 focus:bg-white focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
            />
          </div>
        </div>

        <div className="overflow-x-auto">
          {activeTab === 'organizations' && (
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-slate-100 border-b border-gray-200">
                <tr>
                  <th className="py-3 pl-6 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Provider</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Type</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">City</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Completed / Total</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Meals</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Food (kg)</th>
                  <th className="py-3 pl-3 pr-6 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Reliability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {filteredProviders.map((org) => (
                  <tr key={org.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pl-6 pr-3 font-semibold text-gray-900">{org.name}</td>
                    <td className="px-3 py-3 text-xs text-gray-600">{org.type.replace(/_/g, ' ')}</td>
                    <td className="px-3 py-3 text-gray-600">{org.city}</td>
                    <td className="px-3 py-3 text-right font-mono text-gray-700">
                      {org.completedCount} / {org.donationsCount}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-emerald-700">
                      {org.totalMeals.toLocaleString()}
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-gray-700">
                      {Math.round(org.totalFoodKg).toLocaleString()}
                    </td>
                    <td className="py-3 pl-3 pr-6 text-right font-mono text-gray-700">
                      {org.reliabilityScore.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'ngos' && (
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-slate-100 border-b border-gray-200">
                <tr>
                  <th className="py-3 pl-6 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">NGO Organization</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">City</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Verification</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Completed / Accepted</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Meals Distributed</th>
                  <th className="py-3 pl-3 pr-6 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Reliability</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {filteredNgos.map((ngo) => (
                  <tr key={ngo.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pl-6 pr-3 font-semibold text-gray-900">{ngo.name}</td>
                    <td className="px-3 py-3 text-gray-600">{ngo.city}</td>
                    <td className="px-3 py-3 text-xs">
                      <span className="inline-flex items-center rounded-md bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 ring-1 ring-inset ring-emerald-600/20">
                        {ngo.verificationStatus}
                      </span>
                    </td>
                    <td className="px-3 py-3 text-right font-mono text-gray-700">
                      {ngo.completedCount} / {ngo.donationsCount}
                    </td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-emerald-700">
                      {ngo.totalMeals.toLocaleString()}
                    </td>
                    <td className="py-3 pl-3 pr-6 text-right font-mono text-gray-700">
                      {ngo.reliabilityScore.toFixed(1)}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {activeTab === 'donations' && (
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-slate-100 border-b border-gray-200">
                <tr>
                  <th className="py-3 pl-6 pr-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Food Item</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Provider</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Receiving NGO</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Meals</th>
                  <th className="px-3 py-3 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Weight (kg)</th>
                  <th className="px-3 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-700">Status</th>
                  <th className="py-3 pl-3 pr-6 text-right text-xs font-semibold uppercase tracking-wider text-slate-700">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 bg-white">
                {filteredDonations.map((d) => (
                  <tr key={d.id} className="hover:bg-slate-50/70">
                    <td className="py-3 pl-6 pr-3 font-semibold text-gray-900">{d.foodName}</td>
                    <td className="px-3 py-3 text-gray-600">{d.providerName}</td>
                    <td className="px-3 py-3 text-gray-600">{d.ngoName}</td>
                    <td className="px-3 py-3 text-right font-mono font-semibold text-gray-900">{d.meals}</td>
                    <td className="px-3 py-3 text-right font-mono text-gray-700">{d.foodKg}</td>
                    <td className="px-3 py-3 text-xs font-medium text-gray-700">{d.status}</td>
                    <td className="py-3 pl-3 pr-6 text-right text-xs text-gray-500">
                      {format(new Date(d.createdAt), 'PP')}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  )
}

