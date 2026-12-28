import { createAdminClient } from '@/lib/supabase/admin'
import { format, startOfWeek, subDays, subWeeks } from 'date-fns'

export interface PeriodPoint {
  key: string
  label: string
  donations: number
  meals: number
  foodKg: number
  completed: number
}

export interface OrgLeaderboardEntry {
  id: string
  name: string
  type: string
  city: string
  verificationStatus: string
  reliabilityScore: number
  donationsCount: number
  completedCount: number
  totalMeals: number
  totalFoodKg: number
}

export interface DonationReportRow {
  id: string
  foodName: string
  providerName: string
  ngoName: string
  meals: number
  foodKg: number
  status: string
  createdAt: string
}

export interface CsrAnalyticsPayload {
  summary: {
    totalMeals: number
    foodSavedKg: number
    peopleServed: number
    completedDonations: number
    totalDonations: number
    co2DivertedKg: number
    totalOrganizations: number
    verifiedOrganizations: number
  }
  dailySeries: PeriodPoint[]
  weeklySeries: PeriodPoint[]
  monthlySeries: PeriodPoint[]
  providerLeaderboard: OrgLeaderboardEntry[]
  ngoLeaderboard: OrgLeaderboardEntry[]
  donationReports: DonationReportRow[]
}

const COMPLETED_STATUSES = new Set(['PICKED_UP', 'DELIVERED', 'DISTRIBUTED'])

export async function getCsrAnalyticsData(): Promise<CsrAnalyticsPayload> {
  const adminClient = createAdminClient()

  const [
    { data: donationsRaw },
    { data: orgsRaw },
    { data: matchesRaw },
  ] = await Promise.all([
    adminClient
      .from('donations')
      .select('id, provider_id, food_name, meals_estimate, quantity, status, created_at')
      .order('created_at', { ascending: false }),
    adminClient
      .from('organizations')
      .select('id, name, type, city, verification_status'),
    adminClient
      .from('matches')
      .select('donation_id, ngo_id, status')
      .eq('status', 'ACCEPTED'),
  ])

  const donations = donationsRaw || []
  const orgs = orgsRaw || []
  const matches = matchesRaw || []

  const orgMap = new Map(orgs.map((o) => [o.id, o]))
  const acceptedNgoByDonation = new Map<string, string>()
  for (const m of matches) {
    if (!acceptedNgoByDonation.has(m.donation_id)) {
      acceptedNgoByDonation.set(m.donation_id, m.ngo_id)
    }
  }

  let totalMeals = 0
  let foodSavedKg = 0
  let completedDonations = 0

  // Period accumulators
  const dailyMap = new Map<string, PeriodPoint>()
  const weeklyMap = new Map<string, PeriodPoint>()
  const monthlyMap = new Map<string, PeriodPoint>()

  // Pre-seed last 14 days and last 8 weeks so charts have continuous axes
  const now = new Date()
  for (let i = 13; i >= 0; i--) {
    const d = subDays(now, i)
    const key = format(d, 'yyyy-MM-dd')
    dailyMap.set(key, { key, label: format(d, 'MMM d'), donations: 0, meals: 0, foodKg: 0, completed: 0 })
  }
  for (let i = 7; i >= 0; i--) {
    const w = startOfWeek(subWeeks(now, i), { weekStartsOn: 1 })
    const key = format(w, 'yyyy-MM-dd')
    weeklyMap.set(key, { key, label: `Wk ${format(w, 'MMM d')}`, donations: 0, meals: 0, foodKg: 0, completed: 0 })
  }

  // Org accumulators
  const providerStats = new Map<string, OrgLeaderboardEntry & { failedCount: number }>()
  const ngoStats = new Map<string, OrgLeaderboardEntry & { failedCount: number }>()

  for (const org of orgs) {
    const base = {
      id: org.id,
      name: org.name,
      type: org.type,
      city: org.city || 'India',
      verificationStatus: org.verification_status,
      reliabilityScore: 100,
      donationsCount: 0,
      completedCount: 0,
      failedCount: 0,
      totalMeals: 0,
      totalFoodKg: 0,
    }
    if (org.type === 'NGO') {
      ngoStats.set(org.id, base)
    } else {
      providerStats.set(org.id, base)
    }
  }

  const donationReports: DonationReportRow[] = []

  for (const d of donations) {
    const meals = Number(d.meals_estimate) || 0
    const kg = Number(d.quantity) || 0
    const isCompleted = COMPLETED_STATUSES.has(d.status)

    totalMeals += meals
    foodSavedKg += kg
    if (isCompleted) completedDonations++

    const dt = new Date(d.created_at)
    const dayKey = format(dt, 'yyyy-MM-dd')
    const weekKey = format(startOfWeek(dt, { weekStartsOn: 1 }), 'yyyy-MM-dd')
    const monthKey = format(dt, 'yyyy-MM')

    const dayBucket = dailyMap.get(dayKey)
    if (dayBucket) {
      dayBucket.donations += 1
      dayBucket.meals += meals
      dayBucket.foodKg += kg
      if (isCompleted) dayBucket.completed += 1
    }

    const weekBucket = weeklyMap.get(weekKey)
    if (weekBucket) {
      weekBucket.donations += 1
      weekBucket.meals += meals
      weekBucket.foodKg += kg
      if (isCompleted) weekBucket.completed += 1
    }

    if (!monthlyMap.has(monthKey)) {
      monthlyMap.set(monthKey, {
        key: monthKey,
        label: format(dt, 'MMM yyyy'),
        donations: 0,
        meals: 0,
        foodKg: 0,
        completed: 0,
      })
    }
    const monthBucket = monthlyMap.get(monthKey)!
    monthBucket.donations += 1
    monthBucket.meals += meals
    monthBucket.foodKg += kg
    if (isCompleted) monthBucket.completed += 1

    const isFailed = d.status === 'CANCELLED' || d.status === 'FAILED'

    const pStat = providerStats.get(d.provider_id)
    if (pStat) {
      pStat.donationsCount += 1
      pStat.totalMeals += meals
      pStat.totalFoodKg += kg
      if (isCompleted) pStat.completedCount += 1
      if (isFailed) pStat.failedCount += 1
    }

    const ngoId = acceptedNgoByDonation.get(d.id)
    if (ngoId) {
      const nStat = ngoStats.get(ngoId)
      if (nStat) {
        nStat.donationsCount += 1
        nStat.totalMeals += meals
        nStat.totalFoodKg += kg
        if (isCompleted) nStat.completedCount += 1
        if (isFailed) nStat.failedCount += 1
      }
    }

    if (donationReports.length < 150) {
      donationReports.push({
        id: d.id,
        foodName: d.food_name,
        providerName: orgMap.get(d.provider_id)?.name || 'Unknown Provider',
        ngoName: ngoId ? orgMap.get(ngoId)?.name || 'Matched NGO' : 'Unassigned',
        meals,
        foodKg: Math.round(kg * 10) / 10,
        status: d.status,
        createdAt: d.created_at,
      })
    }
  }

  const verifiedOrganizations = orgs.filter((o) => o.verification_status === 'VERIFIED').length
  const roundedKg = Math.round(foodSavedKg)
  const peopleServed = totalMeals // 1 rescued meal ≈ 1 person served

  const finalizeLeaderboard = (entries: Array<OrgLeaderboardEntry & { failedCount: number }>): OrgLeaderboardEntry[] =>
    entries
      .map(({ failedCount, ...entry }) => {
        const denom = entry.completedCount + failedCount
        return {
          ...entry,
          reliabilityScore: denom > 0 ? Math.round((entry.completedCount / denom) * 100) : 100,
        }
      })
      .sort((a, b) => b.totalMeals - a.totalMeals || b.completedCount - a.completedCount)
      .slice(0, 50)

  const providerLeaderboard = finalizeLeaderboard(Array.from(providerStats.values()))
  const ngoLeaderboard = finalizeLeaderboard(Array.from(ngoStats.values()))

  const monthlySeries = Array.from(monthlyMap.values()).sort((a, b) => a.key.localeCompare(b.key))

  return {
    summary: {
      totalMeals,
      foodSavedKg: roundedKg,
      peopleServed,
      completedDonations,
      totalDonations: donations.length,
      co2DivertedKg: Math.round(foodSavedKg * 2.5),
      totalOrganizations: orgs.length,
      verifiedOrganizations,
    },
    dailySeries: Array.from(dailyMap.values()),
    weeklySeries: Array.from(weeklyMap.values()),
    monthlySeries,
    providerLeaderboard,
    ngoLeaderboard,
    donationReports,
  }
}
