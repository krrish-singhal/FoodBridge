import { redirect } from 'next/navigation'
import { getCurrentUser } from '@/lib/auth/getUser'
import { getCsrAnalyticsData } from '../data'
import { CsrReportsClient } from './CsrReportsClient'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export default async function CsrReportsPage() {
  const auth = await getCurrentUser()
  if (!auth) redirect('/login')

  const data = await getCsrAnalyticsData()

  return (
    <div className="max-w-7xl mx-auto pb-10">
      <CsrReportsClient data={data} />
    </div>
  )
}

