'use server'

import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import {
  getConversationsForOrg,
  getMessagesForConv,
  markConvMessagesAsRead,
  type ChatMessage,
} from '@/lib/chat/queries'

export async function fetchConversations(organizationId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('UNAUTHORIZED')

  const adminClient = createAdminClient()
  const { data: member } = await adminClient
    .from('organization_members')
    .select('organization_id')
    .eq('user_id', user.id)
    .eq('organization_id', organizationId)
    .maybeSingle()

  if (!member) throw new Error('FORBIDDEN')

  return getConversationsForOrg(organizationId)
}

export async function fetchMessages(convId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) throw new Error('UNAUTHORIZED')

  return getMessagesForConv(convId)
}

export async function sendMessage(activeConvId: string, organizationId: string, userId: string, content: string): Promise<ChatMessage> {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user || user.id !== userId) throw new Error('UNAUTHORIZED')

  const adminClient = createAdminClient()
  const { data: inserted, error } = (await adminClient
    .from('messages')
    .insert({
      conversation_id: activeConvId,
      sender_org_id: organizationId,
      sender_user_id: userId,
      content: content,
    } as any)
    .select('id, content, created_at, sender_org_id')
    .single()) as { data: ChatMessage | null; error: any }

  if (error || !inserted) {
    throw new Error(error?.message || 'Failed to insert message')
  }

  await (adminClient.from('conversations') as any)
    .update({ updated_at: new Date().toISOString() })
    .eq('id', activeConvId)

  return {
    ...inserted,
    status: 'delivered',
  }
}

export async function markMessagesAsRead(convId: string, organizationId: string) {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()
  if (!user) return

  await markConvMessagesAsRead(convId, user.id, organizationId)
}
