import { createAdminClient } from '@/lib/supabase/admin'

export interface ChatConversation {
  id: string
  match_id: string
  created_at: string
  food_name: string
  other_org?: {
    id: string
    name: string
    type: string
  }
}

export interface ChatMessage {
  id: string
  content: string
  created_at: string
  sender_org_id: string
  sender_user_id?: string | null
  status?: 'sent' | 'delivered' | 'read'
}

export async function getConversationsForOrg(organizationId: string): Promise<ChatConversation[]> {
  const adminClient = createAdminClient()

  const { data: memberRows } = (await adminClient
    .from('conversation_members')
    .select('conversation_id')
    .eq('organization_id', organizationId)) as any

  if (!memberRows || memberRows.length === 0) {
    return []
  }

  const convIds = memberRows.map((m: any) => m.conversation_id)

  const { data: convData } = (await adminClient
    .from('conversations')
    .select(`
      id, match_id, created_at,
      match:matches(donation:donations(food_name)),
      members:conversation_members(organization:organizations(id, name, type))
    `)
    .in('id', convIds)
    .order('updated_at', { ascending: false })) as any

  if (!convData) return []

  return convData.map((c: any) => {
    const otherOrg = c.members?.find((m: any) => m.organization?.id !== organizationId)?.organization
    return {
      id: c.id,
      match_id: c.match_id,
      created_at: c.created_at,
      food_name: c.match?.donation?.food_name || 'Donation',
      other_org: otherOrg,
    }
  })
}

export async function getMessagesForConv(convId: string): Promise<ChatMessage[]> {
  const adminClient = createAdminClient()
  const { data } = (await adminClient
    .from('messages')
    .select(`
      id,
      content,
      created_at,
      sender_org_id,
      sender_user_id,
      read_receipts:message_read_status(user_id, read_at)
    `)
    .eq('conversation_id', convId)
    .order('created_at', { ascending: true })) as { data: any[] | null }

  return (data || []).map((m) => {
    const receipts = Array.isArray(m.read_receipts) ? m.read_receipts : []
    const isRead = receipts.some((r: any) => r.user_id && r.user_id !== m.sender_user_id)
    return {
      id: m.id,
      content: m.content,
      created_at: m.created_at,
      sender_org_id: m.sender_org_id,
      sender_user_id: m.sender_user_id,
      status: isRead ? 'read' : 'delivered',
    }
  })
}

export async function markConvMessagesAsRead(
  convId: string,
  userId: string,
  viewerOrgId: string
): Promise<void> {
  const adminClient = createAdminClient()
  const { data: unreadMsgs } = (await adminClient
    .from('messages')
    .select('id')
    .eq('conversation_id', convId)
    .neq('sender_org_id', viewerOrgId)) as { data: { id: string }[] | null }

  if (!unreadMsgs || unreadMsgs.length === 0) return

  const rows = unreadMsgs.map((m) => ({
    message_id: m.id,
    user_id: userId,
    read_at: new Date().toISOString(),
  }))

  await adminClient
    .from('message_read_status')
    .upsert(rows as any, { onConflict: 'message_id,user_id', ignoreDuplicates: true })
}
