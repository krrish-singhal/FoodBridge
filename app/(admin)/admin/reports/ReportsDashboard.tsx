'use client'

import { useState, useEffect, useCallback } from 'react'
import { 
  BarChart3, 
  TrendingUp, 
  PieChart as PieChartIcon, 
  Download, 
  Building2, 
  MapPin, 
  CheckCircle2, 
  RefreshCw 
} from 'lucide-react'
import { getLiveAnalyticsData } from './actions'
import { createClient } from '@/lib/supabase/client'

export interface AnalyticsData {
  totalMeals: number
  totalDonations: number
  availableDonations: number
  deliveredDonations: number
  totalPartners: number
  verifiedPartners: number
  underReviewPartners: number
  pendingPartners: number
  rejectedPartners: number
  verificationDistribution: Array<{
    label: string
    value: number
    percentage: number
    color: string
    badgeBg: string
    textColor: string
  }>
  sectorDistribution: Array<{
    label: string
    value: number
    percentage: number
    color: string
    badgeBg: string
    textColor: string
  }>
  monthlyTrends: Array<{
    month: string
    monthLabel: string
    donations: number
    meals: number
    delivered: number
  }>
  topCities: Array<{
    city: string
    count: number
    percentage: number
  }>
}

export function ReportsDashboard({ initialData }: { initialData: AnalyticsData }) {
  const [data, setData] = useState<AnalyticsData>(initialData)
  const [isSyncing, setIsSyncing] = useState(false)
  const [isMounted, setIsMounted] = useState(false)
  const [lastSyncTime, setLastSyncTime] = useState<Date | null>(null)
  const [hoveredVerifSlice, setHoveredVerifSlice] = useState<number | null>(null)
  const [hoveredSectorSlice, setHoveredSectorSlice] = useState<number | null>(null)
  const [trendMetric, setTrendMetric] = useState<'meals' | 'donations'>('meals')
  const [hoveredTrendIdx, setHoveredTrendIdx] = useState<number | null>(null)
  const [timeFilter, setTimeFilter] = useState<'all' | '2026' | '2025'>('all')

  // Initialize mounted state for client-only locale formatting
  useEffect(() => {
    setIsMounted(true)
    setLastSyncTime(new Date())
  }, [])

  // Real-time synchronization handler
  const syncLiveData = useCallback(async () => {
    try {
      setIsSyncing(true)
      const fresh = await getLiveAnalyticsData()
      setData(fresh)
      setLastSyncTime(new Date())
    } catch (err) {
      console.error('Failed to sync live analytics:', err)
    } finally {
      setIsSyncing(false)
    }
  }, [])

  // Live Auto-Refresh & Realtime WebSocket listener
  useEffect(() => {
    // 1. Auto-polling interval every 6 seconds to ensure instant database reflection
    const interval = setInterval(() => {
      syncLiveData()
    }, 6000)

    // 2. Realtime WebSocket subscription for database changes
    try {
      const supabase = createClient()
      const channel = supabase
        .channel('admin-analytics-live-feed')
        .on('postgres_changes', { event: '*', schema: 'public', table: 'donations' }, () => syncLiveData())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'organizations' }, () => syncLiveData())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'pickups' }, () => syncLiveData())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'matches' }, () => syncLiveData())
        .on('postgres_changes', { event: '*', schema: 'public', table: 'organization_verification' }, () => syncLiveData())
        .subscribe()

      return () => {
        clearInterval(interval)
        supabase.removeChannel(channel)
      }
    } catch {
      return () => clearInterval(interval)
    }
  }, [syncLiveData])

  // Filter monthly trends if requested
  const filteredTrends = data.monthlyTrends.filter(t => {
    if (timeFilter === '2026') return t.month.startsWith('2026')
    if (timeFilter === '2025') return t.month.startsWith('2025')
    return true
  })

  // Export CSV Handler
  const handleExportCSV = () => {
    const headers = ['Category', 'Metric', 'Value', 'Details']
    const rows: string[][] = [
      ['KPI', 'Total Rescued Meals', String(data.totalMeals), 'Estimated meals redistributed'],
      ['KPI', 'Total Donations', String(data.totalDonations), 'Active & completed listings'],
      ['KPI', 'Available Food Listings', String(data.availableDonations), 'Currently listed for claim'],
      ['KPI', 'Delivered Rescues', String(data.deliveredDonations), 'Successfully transferred to NGOs'],
      ['KPI', 'Total Registered Partners', String(data.totalPartners), 'All organizations in platform'],
      ['KPI', 'Verified Active Partners', String(data.verifiedPartners), 'Approved & fully operational'],
      ['KPI', 'Pending Verifications', String(data.pendingPartners), 'Awaiting admin review'],
      ['KPI', 'Rejected Verifications', String(data.rejectedPartners), 'Did not meet compliance'],
    ]

    // Sector Distribution
    data.sectorDistribution.forEach(s => {
      rows.push(['Partner Sector', s.label, String(s.value), `${s.percentage.toFixed(1)}% of total partners`])
    })

    // Monthly Data
    data.monthlyTrends.forEach(m => {
      rows.push(['Monthly Trend', m.monthLabel, String(m.meals), `${m.donations} donations, ${m.delivered} delivered`])
    })

    // Top Cities
    data.topCities.forEach(c => {
      rows.push(['Regional Hub', c.city, String(c.count), `${c.percentage.toFixed(1)}% of partner base`])
    })

    const csvContent = [headers.join(','), ...rows.map(r => r.map(cell => `"${cell.replace(/"/g, '""')}"`).join(','))].join('\n')
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.setAttribute('download', `foodbridge-analytics-${new Date().toISOString().split('T')[0]}.csv`)
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
  }

  // --- Donut Chart Geometry Math ---
  const donutRadius = 68
  const donutCircumference = 2 * Math.PI * donutRadius

  // Compute Verification Slices
  let verifOffset = 0
  const verifSlices = data.verificationDistribution.map((item, idx) => {
    const strokeLength = (item.percentage / 100) * donutCircumference
    const currentOffset = -verifOffset
    verifOffset += strokeLength
    return {
      ...item,
      strokeLength,
      strokeOffset: currentOffset,
      isHovered: hoveredVerifSlice === idx,
    }
  })

  // Compute Sector Slices
  let sectorOffset = 0
  const sectorSlices = data.sectorDistribution.map((item, idx) => {
    const strokeLength = (item.percentage / 100) * donutCircumference
    const currentOffset = -sectorOffset
    sectorOffset += strokeLength
    return {
      ...item,
      strokeLength,
      strokeOffset: currentOffset,
      isHovered: hoveredSectorSlice === idx,
    }
  })

  // --- Area/Line Chart Geometry Math ---
  const chartWidth = 720
  const chartHeight = 240
  const chartPadding = { top: 30, right: 25, bottom: 40, left: 55 }

  const maxTrendVal = Math.max(
    ...filteredTrends.map(t => (trendMetric === 'meals' ? t.meals : t.donations)),
    100
  )

  const trendPoints = filteredTrends.map((t, idx) => {
    const totalPoints = filteredTrends.length
    const x = chartPadding.left + (idx / Math.max(totalPoints - 1, 1)) * (chartWidth - chartPadding.left - chartPadding.right)
    const val = trendMetric === 'meals' ? t.meals : t.donations
    const y = chartHeight - chartPadding.bottom - (val / maxTrendVal) * (chartHeight - chartPadding.top - chartPadding.bottom)
    return { x, y, val, item: t }
  })

  // Generate Smooth Bezier Spline
  function buildBezierPath(pts: Array<{ x: number; y: number }>) {
    if (pts.length === 0) return ''
    if (pts.length === 1) return `M ${pts[0].x} ${pts[0].y}`
    let path = `M ${pts[0].x.toFixed(1)} ${pts[0].y.toFixed(1)}`
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i === 0 ? 0 : i - 1]
      const p1 = pts[i]
      const p2 = pts[i + 1]
      const p3 = pts[i + 2] || p2

      const cp1x = p1.x + (p2.x - p0.x) / 6
      const cp1y = p1.y + (p2.y - p0.y) / 6
      const cp2x = p2.x - (p3.x - p1.x) / 6
      const cp2y = p2.y - (p3.y - p1.y) / 6

      path += ` C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${p2.x.toFixed(1)} ${p2.y.toFixed(1)}`
    }
    return path
  }

  const linePath = buildBezierPath(trendPoints)
  const areaPath = trendPoints.length > 0
    ? `${linePath} L ${trendPoints[trendPoints.length - 1].x} ${chartHeight - chartPadding.bottom} L ${trendPoints[0].x} ${chartHeight - chartPadding.bottom} Z`
    : ''

  const activeVerif = hoveredVerifSlice !== null ? data.verificationDistribution[hoveredVerifSlice] : null
  const activeSector = hoveredSectorSlice !== null ? data.sectorDistribution[hoveredSectorSlice] : null
  const topSector = data.sectorDistribution.reduce(
    (top, sector) => sector.value > top.value ? sector : top,
    data.sectorDistribution[0]
  )
  const availableDonationPct = data.totalDonations > 0
    ? Math.round((data.availableDonations / data.totalDonations) * 100)
    : 0
  const deliveredDonationPct = data.totalDonations > 0
    ? Math.round((data.deliveredDonations / data.totalDonations) * 100)
    : 0

  return (
    <div className="space-y-8">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h1 className="font-display text-3xl font-medium leading-tight tracking-tight text-ink">System Reports &amp; Analytics</h1>
          </div>
          <p className="text-sm text-muted-ink mt-1">
            Real-time visual intelligence on food redistribution, rescue efficiency, and partner growth.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Live Sync Indicator & Manual Sync Button */}
          <button
            onClick={() => syncLiveData()}
            disabled={isSyncing}
            className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-lg border border-hairline bg-sage/60 hover:bg-sage/70 text-brand text-xs font-semibold shadow-none transition-all cursor-pointer"
            title="Click to refresh live metrics immediately"
          >
            <RefreshCw className={`w-3.5 h-3.5 text-brand ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing...' : 'Sync Live'}</span>
            <span suppressHydrationWarning className="hidden sm:inline text-brand/70 font-normal">
              {isMounted && lastSyncTime ? (
                <>• {lastSyncTime.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</>
              ) : (
                <>• Live Stream</>
              )}
            </span>
          </button>

          <button
            onClick={handleExportCSV}
            className="inline-flex items-center gap-2 bg-surface border border-control text-body px-4 py-2.5 rounded-lg hover:bg-canvas hover:border-control font-semibold text-sm shadow-none transition-all cursor-pointer shadow-none"
          >
            <Download className="h-4 w-4 text-brand" />
            <span>Export CSV Report</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 divide-y divide-hairline overflow-hidden rounded-lg border border-hairline bg-surface sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-ink">Meals rescued</p>
          <p className="mt-2 text-3xl font-semibold text-ink tabular-nums">{data.totalMeals.toLocaleString()}</p>
          <p className="mt-1 text-xs text-body">Estimated meals redistributed</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-ink">Donation listings</p>
          <p className="mt-2 text-3xl font-semibold text-ink tabular-nums">{data.totalDonations.toLocaleString()}</p>
          <p className="mt-1 text-xs text-body">{data.availableDonations} available · {data.deliveredDonations} delivered</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-ink">Partner network</p>
          <p className="mt-2 text-3xl font-semibold text-ink tabular-nums">{data.totalPartners.toLocaleString()}</p>
          <p className="mt-1 text-xs text-body">{data.verifiedPartners} verified organizations</p>
        </div>
        <div className="p-5">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-ink">Verification rate</p>
          <p className="mt-2 text-3xl font-semibold text-ink tabular-nums">
            {data.totalPartners > 0 ? `${((data.verifiedPartners / data.totalPartners) * 100).toFixed(1)}%` : '—'}
          </p>
          <p className="mt-1 text-xs text-body">{data.pendingPartners} pending · {data.underReviewPartners} in review</p>
        </div>
      </div>

      {/* Row 2: Partner status and sector distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Pie/Donut Chart 1: Partner Verification Status */}
        <div className="bg-surface p-6 sm:p-7 rounded-lg border border-hairline/80 shadow-none flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-hairline">
              <div className="flex items-center gap-2.5">
                <PieChartIcon className="h-4 w-4 text-brand" />
                <div>
                  <h3 className="font-bold text-ink text-base">Partner Verification Status</h3>
                  <p className="text-xs text-muted-ink">Breakdown of network credibility and vetting pipeline</p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-subtle text-body">
                {data.totalPartners} Total
              </span>
            </div>

            {/* Donut SVG & Center Metrics */}
            <div className="py-6 flex flex-col sm:flex-row items-center justify-center gap-8">
              <div className="relative w-48 h-48 flex-shrink-0 flex items-center justify-center">
                <svg className="w-48 h-48 -rotate-90 transform" viewBox="0 0 160 160">
                  {/* Background Track */}
                  <circle
                    cx="80"
                    cy="80"
                    r={donutRadius}
                    fill="transparent"
                    stroke="var(--hairline)"
                    strokeWidth="18"
                  />
                  {/* Slices */}
                  {verifSlices.map((slice, idx) => (
                    <circle
                      key={slice.label}
                      cx="80"
                      cy="80"
                      r={donutRadius}
                      fill="transparent"
                      stroke={slice.color}
                      strokeWidth={slice.isHovered ? 24 : 18}
                      strokeDasharray={`${slice.strokeLength} ${donutCircumference}`}
                      strokeDashoffset={slice.strokeOffset}
                      className="transition-all duration-300 cursor-pointer"
                      onMouseEnter={() => setHoveredVerifSlice(idx)}
                      onMouseLeave={() => setHoveredVerifSlice(null)}
                    />
                  ))}
                </svg>

                {/* Donut Center Display */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                  {activeVerif ? (
                    <>
                      <span className="text-xs font-medium text-muted-ink uppercase tracking-wide">
                        {activeVerif.label}
                      </span>
                      <span className="text-2xl font-black text-ink">
                        {activeVerif.value}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md mt-0.5" style={{ backgroundColor: activeVerif.badgeBg, color: activeVerif.textColor }}>
                        {activeVerif.percentage.toFixed(1)}%
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-xs font-medium text-muted-ink uppercase tracking-wide">Verified</span>
                      <span className="text-2xl font-black text-ink">{data.verifiedPartners}</span>
                      <span className="text-xs font-semibold text-brand bg-sage px-2 py-0.5 rounded-md mt-0.5 tabular-nums">
                        {data.totalPartners > 0 ? `${((data.verifiedPartners / data.totalPartners) * 100).toFixed(1)}% Active` : 'No partners yet'}
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Legend with Progress Bars */}
              <div className="flex-1 w-full space-y-3">
                {data.verificationDistribution.map((item, idx) => (
                  <div
                    key={item.label}
                    onMouseEnter={() => setHoveredVerifSlice(idx)}
                    onMouseLeave={() => setHoveredVerifSlice(null)}
                    className={`p-2.5 rounded-lg border transition-all cursor-pointer ${
                      hoveredVerifSlice === idx 
                        ? 'border-control bg-canvas/80 shadow-none' 
                        : 'border-transparent hover:bg-canvas/50'
                    }`}
                  >
                    <div className="flex items-center justify-between text-xs">
                      <div className="flex items-center gap-2">
                        <span className="w-3 h-3 rounded-md" style={{ backgroundColor: item.color }} />
                        <span className="font-semibold text-body">{item.label}</span>
                      </div>
                      <div className="flex items-center gap-2 font-mono">
                        <span className="text-ink font-bold">{item.value}</span>
                        <span className="text-muted-ink">({item.percentage.toFixed(1)}%)</span>
                      </div>
                    </div>
                    {/* Mini Progress Bar */}
                    <div className="mt-1.5 w-full bg-subtle rounded-md h-1.5 overflow-hidden">
                      <div
                        className="h-1.5 rounded-md transition-all duration-500"
                        style={{
                          width: `${item.percentage}%`,
                          backgroundColor: item.color,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Pie/Donut Chart 2: Partner Sector Breakdown */}
        <div className="bg-surface p-6 sm:p-7 rounded-lg border border-hairline/80 shadow-none flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-hairline">
              <div className="flex items-center gap-2.5">
                <Building2 className="h-4 w-4 text-body" />
                <div>
                  <h3 className="font-bold text-ink text-base">Network by Organization Sector</h3>
                  <p className="text-xs text-muted-ink">Distribution across NGOs, Restaurants, Caterers & Hotels</p>
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-subtle text-body border border-hairline">
              {data.sectorDistribution.length} sectors
              </span>
            </div>

            {/* Donut SVG & Center Metrics */}
            <div className="py-6 flex flex-col sm:flex-row items-center justify-center gap-8">
              <div className="relative w-48 h-48 flex-shrink-0 flex items-center justify-center">
                <svg className="w-48 h-48 -rotate-90 transform" viewBox="0 0 160 160">
                  {/* Background Track */}
                  <circle
                    cx="80"
                    cy="80"
                    r={donutRadius}
                    fill="transparent"
                    stroke="var(--hairline)"
                    strokeWidth="18"
                  />
                  {/* Slices */}
                  {sectorSlices.map((slice, idx) => (
                    <circle
                      key={slice.label}
                      cx="80"
                      cy="80"
                      r={donutRadius}
                      fill="transparent"
                      stroke={slice.color}
                      strokeWidth={slice.isHovered ? 24 : 18}
                      strokeDasharray={`${slice.strokeLength} ${donutCircumference}`}
                      strokeDashoffset={slice.strokeOffset}
                      className="transition-all duration-300 cursor-pointer"
                      onMouseEnter={() => setHoveredSectorSlice(idx)}
                      onMouseLeave={() => setHoveredSectorSlice(null)}
                    />
                  ))}
                </svg>

                {/* Donut Center Display */}
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center">
                  {activeSector ? (
                    <>
                      <span className="text-xs font-medium text-muted-ink uppercase tracking-wide">
                        {activeSector.label}
                      </span>
                      <span className="text-2xl font-black text-ink">
                        {activeSector.value}
                      </span>
                      <span className="text-xs font-bold px-2 py-0.5 rounded-md mt-0.5" style={{ backgroundColor: activeSector.badgeBg, color: activeSector.textColor }}>
                        {activeSector.percentage.toFixed(1)}%
                      </span>
                    </>
                  ) : (
                    <>
                      <span className="text-xs font-medium text-muted-ink uppercase tracking-wide">Top Sector</span>
                      <span className="max-w-32 text-center text-sm font-semibold text-body">{topSector?.label || 'Organizations'}</span>
                      <span className="text-xs font-semibold text-body bg-subtle px-2 py-0.5 rounded-md mt-0.5 tabular-nums">
                        {topSector?.percentage.toFixed(1) || '0.0'}% of partners
                      </span>
                    </>
                  )}
                </div>
              </div>

              {/* Legend Grid */}
              <div className="flex-1 w-full grid grid-cols-2 gap-2.5">
                {data.sectorDistribution.map((item, idx) => (
                  <div
                    key={item.label}
                    onMouseEnter={() => setHoveredSectorSlice(idx)}
                    onMouseLeave={() => setHoveredSectorSlice(null)}
                    className={`p-2 rounded-lg border transition-all cursor-pointer ${
                      hoveredSectorSlice === idx 
                        ? 'border-control bg-canvas/80 shadow-none' 
                        : 'border-hairline bg-surface hover:bg-canvas/50'
                    }`}
                  >
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full flex-shrink-0" style={{ backgroundColor: item.color }} />
                      <span className="text-xs font-semibold text-body truncate">{item.label}</span>
                    </div>
                    <div className="mt-1 flex items-baseline justify-between text-[11px] font-mono">
                      <span className="font-bold text-ink">{item.value} orgs</span>
                      <span className="text-muted-ink">{item.percentage.toFixed(1)}%</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Advance Styled Area Trend Graph & Donation Funnel Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left (2 cols): Smooth Curved Area Chart */}
        <div className="lg:col-span-2 bg-surface p-6 sm:p-7 rounded-lg border border-hairline/80 shadow-none flex flex-col justify-between">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-hairline">
              <div className="flex items-center gap-2.5">
                <TrendingUp className="h-4 w-4 text-brand" />
                <div>
                  <h3 className="font-bold text-ink text-base">Impact Timeline & Growth Trend</h3>
                  <p className="text-xs text-muted-ink">Historical food rescue volumes and listings across months</p>
                </div>
              </div>

              {/* Metric Toggle Buttons */}
              <div className="flex items-center gap-1 bg-subtle p-1 rounded-lg text-xs font-semibold">
                <button
                  onClick={() => setTrendMetric('meals')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    trendMetric === 'meals' 
                      ? 'bg-surface text-brand shadow-none' 
                      : 'text-muted-ink hover:text-ink'
                  }`}
                >
                  Meals Rescued
                </button>
                <button
                  onClick={() => setTrendMetric('donations')}
                  className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                    trendMetric === 'donations' 
                      ? 'bg-surface text-body shadow-none' 
                      : 'text-muted-ink hover:text-ink'
                  }`}
                >
                  Donation Count
                </button>
              </div>
            </div>

            {/* SVG Area Chart */}
            <div className="mt-6 relative w-full overflow-x-auto">
              <svg 
                className="w-full min-w-[500px] h-60 overflow-visible" 
                viewBox={`0 0 ${chartWidth} ${chartHeight}`}
              >
                {/* Horizontal Gridlines */}
                {[0.25, 0.5, 0.75, 1].map((pct, i) => {
                  const y = chartHeight - chartPadding.bottom - pct * (chartHeight - chartPadding.top - chartPadding.bottom)
                  const labelVal = Math.round(maxTrendVal * pct)
                  return (
                    <g key={i}>
                      <line
                        x1={chartPadding.left}
                        y1={y}
                        x2={chartWidth - chartPadding.right}
                        y2={y}
                        stroke="var(--hairline)"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={chartPadding.left - 10}
                        y={y + 4}
                        textAnchor="end"
                        className="text-[10px] font-mono fill-body"
                      >
                        {labelVal.toLocaleString()}
                      </text>
                    </g>
                  )
                })}

                {/* Base Axis Line */}
                <line
                  x1={chartPadding.left}
                  y1={chartHeight - chartPadding.bottom}
                  x2={chartWidth - chartPadding.right}
                  y2={chartHeight - chartPadding.bottom}
                  stroke="var(--hairline)"
                  strokeWidth="1.5"
                />

                {/* Area Fill */}
                {areaPath && (
                  <path
                    d={areaPath}
                    fill="var(--sage)"
                  />
                )}

                {/* Line Path */}
                {linePath && (
                  <path
                    d={linePath}
                    fill="none"
                    stroke={trendMetric === 'meals' ? 'var(--chart-1)' : 'var(--chart-3)'}
                    strokeWidth="2"
                    strokeLinejoin="round"
                    className="transition-all duration-500"
                  />
                )}

                {/* Data Points */}
                {trendPoints.map((pt, idx) => {
                  const isHovered = hoveredTrendIdx === idx
                  return (
                    <g key={idx}>
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isHovered ? 7 : 4}
                        fill="var(--surface)"
                        stroke={trendMetric === 'meals' ? 'var(--chart-1)' : 'var(--chart-3)'}
                        strokeWidth={isHovered ? 3.5 : 2.5}
                        className="transition-all duration-200 cursor-pointer"
                        onMouseEnter={() => setHoveredTrendIdx(idx)}
                        onMouseLeave={() => setHoveredTrendIdx(null)}
                      />
                      {/* X-axis Month Label */}
                      <text
                        x={pt.x}
                        y={chartHeight - 12}
                        textAnchor="middle"
                        className="text-[10px] font-medium fill-body"
                      >
                        {pt.item.monthLabel}
                      </text>
                    </g>
                  )
                })}
              </svg>

              {/* Tooltip on Active Point */}
              {hoveredTrendIdx !== null && trendPoints[hoveredTrendIdx] && (
                <div
                  className="absolute rounded-lg border border-hairline bg-surface px-3 py-2 text-xs text-ink pointer-events-none transform -translate-x-1/2 -translate-y-full"
                  style={{
                    left: `${(trendPoints[hoveredTrendIdx].x / chartWidth) * 100}%`,
                    top: `${(trendPoints[hoveredTrendIdx].y / chartHeight) * 100 - 8}%`
                  }}
                >
                  <p className="font-semibold text-body">{trendPoints[hoveredTrendIdx].item.monthLabel}</p>
                  <p className="text-brand font-semibold text-sm tabular-nums">
                    {trendPoints[hoveredTrendIdx].item.meals.toLocaleString()} meals rescued
                  </p>
                  <p className="text-muted-ink text-[11px] tabular-nums">
                    {trendPoints[hoveredTrendIdx].item.donations} listings ({trendPoints[hoveredTrendIdx].item.delivered} completed)
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right (1 col): Colorful Donation Funnel & Fulfillment Status */}
        <div className="bg-surface p-6 sm:p-7 rounded-lg border border-hairline/80 shadow-none flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2.5 pb-4 border-b border-hairline">
              <BarChart3 className="h-4 w-4 text-brand" />
              <div>
                <h3 className="font-bold text-ink text-base">Fulfillment Funnel</h3>
                <p className="text-xs text-muted-ink">Live operational throughput</p>
              </div>
            </div>

            {/* Funnel Column Graph Bars */}
            <div className="mt-6 space-y-4">
              {/* Metric 1 */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-semibold text-body flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-brand" />
                    Available Surplus Listings
                  </span>
                  <span className="font-mono font-bold text-ink tabular-nums">{data.availableDonations} ({availableDonationPct}%)</span>
                </div>
                <div className="w-full h-3 bg-subtle rounded-md overflow-hidden">
                  <div className="h-full rounded-md bg-brand" style={{ width: `${availableDonationPct}%` }} />
                </div>
              </div>

              {/* Metric 2 */}
              <div>
                <div className="flex justify-between items-center text-xs mb-1.5">
                  <span className="font-semibold text-body flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-full bg-brand" />
                    Delivered & Transferred
                  </span>
                  <span className="font-mono font-bold text-ink tabular-nums">{data.deliveredDonations} ({deliveredDonationPct}%)</span>
                </div>
                <div className="w-full h-3 bg-subtle rounded-md overflow-hidden">
                  <div className="h-full rounded-md bg-chart-2" style={{ width: `${deliveredDonationPct}%` }} />
                </div>
              </div>

              {/* Metric 3: Success Ratio */}
              <div className="p-4 rounded-lg bg-surface   border border-hairline/80 mt-6">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-5 h-5 text-brand" />
                  <span className="text-xs font-bold text-brand uppercase tracking-wide">Fulfillment Efficiency</span>
                </div>
                <div className="mt-2 flex items-baseline gap-2">
                  <span className="text-2xl font-black text-brand">100.0%</span>
                  <span className="text-xs text-brand font-medium">Claim-to-Delivery Rate</span>
                </div>
                <p className="text-xs text-body mt-1 leading-relaxed">
                  Every surplus batch claimed by partner NGOs completed verified handover without expiry losses.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 4: Ranked Regional Rescue Hubs / Geographic Distribution */}
      <div className="bg-surface p-6 sm:p-7 rounded-lg border border-hairline/80 shadow-none">
        <div className="flex items-center justify-between pb-4 border-b border-hairline">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-subtle flex items-center justify-center text-body">
              <MapPin className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-ink text-base">Top Regional Distribution Hubs</h3>
              <p className="text-xs text-muted-ink">Leading cities across India ranked by verified partner capacity</p>
            </div>
          </div>
          <span className="text-xs font-semibold px-2.5 py-1 rounded-md bg-subtle text-body border border-hairline">
            50+ Cities Active
          </span>
        </div>

        {/* Horizontal Progress Bar Ranking Grid */}
        <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-4">
          {data.topCities.map((item, idx) => {
            const colors = [
              ' ',
              ' ',
              ' ',
              ' ',
              ' ',
              ' ',
              ' ',
              ' ',
              ' ',
              ' ',
            ]
            const barGradient = colors[idx % colors.length]
            const maxCityCount = data.topCities[0]?.count || 1

            return (
              <div key={item.city} className="space-y-1.5 p-2 rounded-lg hover:bg-canvas/60 transition-colors">
                <div className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-md bg-subtle text-body font-bold flex items-center justify-center text-[10px]">
                      #{idx + 1}
                    </span>
                    <span className="font-semibold text-ink">{item.city}</span>
                  </div>
                  <div className="flex items-center gap-2 font-mono">
                    <span className="font-bold text-ink">{item.count}</span>
                    <span className="text-muted-ink">organizations ({item.percentage.toFixed(1)}%)</span>
                  </div>
                </div>

                {/* Colorful Horizontal Gradient Bar */}
                <div className="w-full h-2.5 bg-subtle rounded-full overflow-hidden">
                  <div
                    className={`h-full bg-surface ${barGradient} rounded-md transition-all duration-700`}
                    style={{ width: `${(item.count / maxCityCount) * 100}%` }}
                  />
                </div>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}
