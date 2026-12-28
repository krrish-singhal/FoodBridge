import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { redirect } from 'next/navigation'
import { ChatInterface } from '@/components/chat/ChatInterface'
import { getConversationsForOrg, getMessagesForConv, markConvMessagesAsRead } from '@/lib/chat/queries'

export default async function ProviderMessagesPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.user_metadata?.role !== 'PROVIDER') {
    redirect('/login')
  }

  const adminClient = createAdminClient()
  const { data: memberData } = await adminClient
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', user.id)
    .single()

  if (!memberData) return <div className="p-12 text-center">Unauthorized</div>

  const initialConversations = await getConversationsForOrg(memberData.organization_id)
  const initialActiveConvId = initialConversations[0]?.id ?? null
  if (initialActiveConvId) {
    await markConvMessagesAsRead(initialActiveConvId, user.id, memberData.organization_id)
  }
  const initialMessages = initialActiveConvId
    ? await getMessagesForConv(initialActiveConvId)
    : []

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-ink">Messages</h1>
        <p className="text-sm text-muted-ink mt-1">Coordinate directly with matched NGOs.</p>
      </div>

      <ChatInterface
        organizationId={memberData.organization_id}
        userId={user.id}
        initialConversations={initialConversations}
        initialMessages={initialMessages}
        initialActiveConvId={initialActiveConvId}
      />
    </div>
  )
}
