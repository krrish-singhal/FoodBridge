'use client'

import { useCallback, useEffect, useState, useRef } from 'react'
import { Send, Loader2, MessageSquare, ArrowLeft, Check, CheckCheck } from 'lucide-react'
import { format } from 'date-fns'
import { toast } from 'sonner'
import {
  fetchConversations,
  fetchMessages,
  sendMessage as sendChatMessage,
  markMessagesAsRead,
} from '@/app/actions/chat'
import { createClient } from '@/lib/supabase/client'

interface Conversation {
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

interface Message {
  id: string
  content: string
  created_at: string
  sender_org_id: string
  sender_user_id?: string | null
  status?: 'sent' | 'delivered' | 'read'
}

export function ChatInterface({
  organizationId,
  userId,
  initialConversations = [],
  initialMessages = [],
  initialActiveConvId = null,
}: {
  organizationId: string
  userId: string
  initialConversations?: Conversation[]
  initialMessages?: Message[]
  initialActiveConvId?: string | null
}) {
  const [conversations, setConversations] = useState<Conversation[]>(initialConversations)
  const [activeConvId, setActiveConvId] = useState<string | null>(
    initialActiveConvId ?? initialConversations[0]?.id ?? null
  )
  const [mobileShowChat, setMobileShowChat] = useState(false)
  const [messages, setMessages] = useState<Message[]>(initialMessages)
  const [loading, setLoading] = useState(initialConversations.length === 0 && !initialActiveConvId)
  const [messagesLoading, setMessagesLoading] = useState(false)
  const [msgInput, setMsgInput] = useState('')
  const [sending, setSending] = useState(false)
  const messagesEndRef = useRef<HTMLDivElement>(null)
  const messageCacheRef = useRef<Record<string, Message[]>>(
    initialActiveConvId ? { [initialActiveConvId]: initialMessages } : {}
  )
  const skippedInitialFetchRef = useRef(Boolean(initialActiveConvId))

  const loadConversations = useCallback(async (showSpinner = false) => {
    if (showSpinner) setLoading(true)
    try {
      const formatted = await fetchConversations(organizationId)
      setConversations(formatted)
      if (formatted.length > 0) {
        setActiveConvId((prev) => prev || formatted[0].id)
      }
    } catch (err) {
      console.error('Failed to load conversations:', err)
      toast.error('Could not load conversations. Please refresh.')
    } finally {
      setLoading(false)
    }
  }, [organizationId])

  const loadMessages = useCallback(async (convId: string, showSpinner = false) => {
    if (showSpinner) setMessagesLoading(true)
    try {
      const data = (await fetchMessages(convId)) as Message[]
      setMessages((prev) => {
        const base = prev.filter((m) => !m.id.startsWith('temp-'))
        if (data.length === 0 && base.length === 0) return prev
        const byId = new Map<string, Message>()
        for (const m of base) byId.set(m.id, m)
        for (const m of data) byId.set(m.id, m)
        const merged = Array.from(byId.values()).sort(
          (a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime()
        )
        messageCacheRef.current[convId] = merged
        return merged
      })
      if (data.some((m) => m.sender_org_id !== organizationId && m.status !== 'read')) {
        void markMessagesAsRead(convId, organizationId)
      }
    } catch (err) {
      console.error('Failed to load messages:', err)
    } finally {
      if (showSpinner) setMessagesLoading(false)
    }
  }, [organizationId])

  useEffect(() => {
    if (initialConversations.length === 0) {
      void loadConversations(true)
    }
  }, [initialConversations.length, loadConversations])

  useEffect(() => {
    let interval: ReturnType<typeof setInterval> | undefined
    let channel: any

    if (activeConvId) {
      const cached = messageCacheRef.current[activeConvId]
      if (cached) {
        setMessages(cached)
        setMessagesLoading(false)
      } else {
        setMessages([])
      }

      if (skippedInitialFetchRef.current && activeConvId === initialActiveConvId) {
        skippedInitialFetchRef.current = false
      } else {
        void loadMessages(activeConvId, !cached)
      }

      // Supabase Realtime live sync
      try {
        const supabase = createClient()
        channel = supabase
          .channel(`conversation:${activeConvId}`)
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'messages',
              filter: `conversation_id=eq.${activeConvId}`,
            },
            (payload: any) => {
              const newMsg = {
                ...(payload.new as Message),
                status: 'delivered' as const,
              }
              setMessages((prev) => {
                if (prev.some((m) => m.id === newMsg.id)) return prev
                const next = [...prev.filter((m) => !m.id.startsWith('temp-')), newMsg]
                messageCacheRef.current[activeConvId] = next
                return next
              })
              if (newMsg.sender_org_id !== organizationId) {
                void markMessagesAsRead(activeConvId, organizationId)
              }
            }
          )
          .on(
            'postgres_changes',
            {
              event: 'INSERT',
              schema: 'public',
              table: 'message_read_status',
            },
            (payload: any) => {
              const receipt = payload.new as { message_id?: string; user_id?: string }
              if (!receipt?.message_id || receipt.user_id === userId) return
              setMessages((prev) => {
                const updated = prev.map((m) =>
                  m.id === receipt.message_id ? { ...m, status: 'read' as const } : m
                )
                messageCacheRef.current[activeConvId] = updated
                return updated
              })
            }
          )
          .subscribe()
      } catch (err) {
        console.warn('Realtime channel subscription error:', err)
      }

      // Lightweight fallback poll only when tab is visible
      interval = setInterval(() => {
        if (typeof document === 'undefined' || document.visibilityState === 'visible') {
          void loadMessages(activeConvId, false)
        }
      }, 10000)
    }

    return () => {
      if (interval) clearInterval(interval)
      if (channel) {
        try {
          const supabase = createClient()
          supabase.removeChannel(channel)
        } catch {
          // ignore cleanup error
        }
      }
    }
  }, [activeConvId, initialActiveConvId, loadMessages, organizationId, userId])

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages])

  async function sendMessage(e: React.FormEvent) {
    e.preventDefault()
    if (!msgInput.trim() || !activeConvId || sending) return

    const content = msgInput.trim()
    const tempId = `temp-${Date.now()}`
    const optimisticMsg: Message = {
      id: tempId,
      content,
      created_at: new Date().toISOString(),
      sender_org_id: organizationId,
      status: 'sent',
    }

    setMsgInput('')
    setMessages((prev) => [...prev, optimisticMsg])
    setSending(true)
    try {
      const inserted = await sendChatMessage(activeConvId, organizationId, userId, content)
      if (inserted) {
        setMessages((prev) => {
          const next = prev
            .filter((m) => m.id !== tempId && m.id !== inserted.id)
            .concat(inserted as Message)
            .sort((a, b) => new Date(a.created_at).getTime() - new Date(b.created_at).getTime())
          messageCacheRef.current[activeConvId] = next
          return next
        })
      }
    } catch (error) {
      setMessages((prev) => prev.filter((m) => m.id !== tempId))
      setMsgInput(content)
      console.error('Send message failed:', error)
      toast.error('Failed to send message. Please try again.')
    } finally {
      setSending(false)
    }
  }

  if (loading) {
    return (
      <div className="p-12 flex justify-center">
        <Loader2 className="w-8 h-8 animate-spin text-muted-ink" />
      </div>
    )
  }

  const activeConv = conversations.find((c) => c.id === activeConvId)

  return (
    <div className="bg-surface rounded-lg shadow-none border border-hairline flex flex-col md:flex-row h-[calc(100vh-14rem)] min-h-[480px] overflow-hidden">
      {/* Conversations Sidebar */}
      <div
        className={`${
          mobileShowChat ? 'hidden md:flex' : 'flex'
        } w-full md:w-1/3 border-b md:border-b-0 md:border-r border-hairline bg-canvas flex-col h-full`}
      >
        <div className="p-4 border-b border-hairline bg-surface">
          <h2 className="font-semibold text-ink">Conversations</h2>
        </div>
        <div className="flex-1 overflow-y-auto">
          {conversations.length === 0 ? (
            <div className="p-6 text-center text-sm text-muted-ink">No active conversations.</div>
          ) : (
            <ul className="divide-y divide-hairline">
              {conversations.map((c) => (
                <li
                  key={c.id}
                  onClick={() => {
                    setActiveConvId(c.id)
                    setMobileShowChat(true)
                  }}
                  className={`p-4 cursor-pointer hover:bg-surface transition-colors ${
                    activeConvId === c.id ? 'bg-sage/60 border-l-4 border-brand' : ''
                  }`}
                >
                  <p className="font-semibold text-sm text-ink truncate">{c.other_org?.name || 'Partner'}</p>
                  <p className="text-xs text-muted-ink mt-1 line-clamp-1">{c.food_name}</p>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Main Chat Area */}
      <div className={`${mobileShowChat ? 'flex' : 'hidden md:flex'} flex-1 flex-col bg-surface h-full min-w-0`}>
        {!activeConvId ? (
          <div className="flex-1 flex flex-col items-center justify-center text-muted-ink p-6">
            <MessageSquare className="w-12 h-12 mb-2 opacity-50" />
            <p className="text-sm text-center">Select a conversation to start messaging</p>
          </div>
        ) : (
          <>
            {/* Chat Header */}
            <div className="p-4 border-b border-hairline bg-surface flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileShowChat(false)}
                className="md:hidden inline-flex items-center justify-center rounded-md border border-control p-1.5 text-body hover:bg-canvas"
                aria-label="Back to conversations"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <div className="min-w-0">
                <h3 className="font-semibold text-ink truncate">{activeConv?.other_org?.name}</h3>
                <p className="text-xs text-muted-ink truncate">Regarding: {activeConv?.food_name}</p>
              </div>
            </div>

            {/* Messages */}
            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-canvas">
              {messagesLoading && messages.length === 0 ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="w-6 h-6 animate-spin text-muted-ink" />
                </div>
              ) : messages.length === 0 ? (
                <div className="text-center py-8 text-xs text-muted-ink">
                  No messages yet. Start coordinating the pickup below.
                </div>
              ) : (
                messages.map((m) => {
                  const isMine = m.sender_org_id === organizationId
                  return (
                    <div key={m.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[80%] sm:max-w-[70%] rounded-lg px-4 py-2.5 shadow-none ${
                          isMine
                            ? 'bg-brand text-white'
                            : 'bg-surface border border-hairline text-ink'
                        }`}
                      >
                        <p className="text-sm break-words">{m.content}</p>
                        <div
                          className={`text-[10px] mt-1 flex items-center justify-end gap-1 ${
                            isMine ? 'text-white/80' : 'text-muted-ink'
                          }`}
                        >
                          <span>{format(new Date(m.created_at), 'h:mm a')}</span>
                          {isMine && (
                            m.id.startsWith('temp-') || m.status === 'sent' ? (
                              <span title="Sent" aria-label="Sent">
                                <Check className="w-3.5 h-3.5 text-white/80" />
                              </span>
                            ) : m.status === 'read' ? (
                              <span title="Read" aria-label="Read">
                                <CheckCheck className="w-3.5 h-3.5 text-sky-300" />
                              </span>
                            ) : (
                              <span title="Delivered" aria-label="Delivered">
                                <CheckCheck className="w-3.5 h-3.5 text-white/80" />
                              </span>
                            )
                          )}
                        </div>
                      </div>
                    </div>
                  )
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Input Area */}
            <form onSubmit={sendMessage} className="p-3 sm:p-4 border-t border-hairline bg-surface">
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={msgInput}
                  onChange={(e) => setMsgInput(e.target.value)}
                  placeholder="Type your message..."
                  className="flex-1 h-10 rounded-full border border-control bg-surface px-4 text-sm text-ink placeholder:text-muted-ink focus:outline-none focus:border-brand focus:ring-2 focus:ring-brand/20"
                />
                <button
                  type="submit"
                  disabled={!msgInput.trim() || sending}
                  className="h-10 w-10 inline-flex items-center justify-center rounded-full bg-brand text-white hover:opacity-90 disabled:opacity-50 transition-colors shrink-0 cursor-pointer"
                >
                  {sending ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
                </button>
              </div>
            </form>
          </>
        )}
      </div>
    </div>
  )
}
