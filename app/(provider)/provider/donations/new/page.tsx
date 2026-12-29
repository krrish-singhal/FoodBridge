import { createAdminClient } from '@/lib/supabase/admin'
import { NewDonationForm } from './NewDonationForm'

export default async function NewDonationPage() {
  const adminClient = createAdminClient()
  const { data: categories } = await adminClient
    .from('donation_categories')
    .select('id, name')
    .eq('is_active', true)

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-gray-900">Donate Surplus Food</h1>
        <p className="mt-1 text-sm text-gray-500">Provide details about the food so we can match it with the right NGO.</p>
      </div>

      <NewDonationForm categories={categories || []} />
    </div>
  )
}
