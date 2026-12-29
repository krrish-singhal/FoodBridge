'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Star, Loader2, X } from 'lucide-react'
import { submitRating } from '@/app/actions/ratings'
import { toast } from 'sonner'

export function RatingModal({
  matchId,
  targetOrgId,
  targetOrgName,
  isOpen,
  onClose,
  onSuccess,
}: {
  matchId: string
  targetOrgId: string
  targetOrgName: string
  isOpen: boolean
  onClose: () => void
  onSuccess?: (score: number) => void
}) {
  const router = useRouter()
  const [score, setScore] = useState(5)
  const [hoverScore, setHoverScore] = useState(0)
  const [review, setReview] = useState('')
  const [loading, setLoading] = useState(false)

  if (!isOpen) return null

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setLoading(true)
    try {
      const res = await submitRating({
        matchId,
        targetOrgId,
        score,
        review,
      })
      if (res.error) {
        toast.error(res.error)
      } else {
        toast.success('Thank you! Your rating has been submitted.')
        onSuccess?.(score)
        router.refresh()
        onClose()
      }
    } catch {
      toast.error('Failed to submit rating.')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/35 p-4">
      <div className="bg-surface rounded-lg max-w-md w-full p-6 shadow-none border border-hairline animate-in fade-in zoom-in-95 duration-150">
        <div className="flex justify-between items-center border-b border-hairline pb-3">
          <h3 className="text-base font-bold text-ink">Rate Handover Experience</h3>
          <button onClick={onClose} className="text-muted-ink hover:text-body">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-muted-ink uppercase tracking-wider">Partner</label>
            <p className="text-sm font-bold text-body mt-0.5">{targetOrgName}</p>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-ink uppercase tracking-wider mb-2">
              Score (1 to 5 Stars)
            </label>
            <div className="flex items-center space-x-1.5">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  type="button"
                  key={star}
                  onClick={() => setScore(star)}
                  onMouseEnter={() => setHoverScore(star)}
                  onMouseLeave={() => setHoverScore(0)}
                  className="p-1  transition-transform hover:scale-110"
                >
                  <Star
                    className={`w-7 h-7 ${
                      (hoverScore || score) >= star
                        ? 'fill-ochre text-ochre-text'
                        : 'text-muted-ink'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-muted-ink uppercase tracking-wider mb-1">
              Feedback & Notes (Optional)
            </label>
            <textarea
              value={review}
              onChange={e => setReview(e.target.value)}
              placeholder="e.g. Prompt arrival, excellent food temperature, professional handover..."
              rows={3}
              className="w-full text-xs rounded-lg border border-hairline p-2.5 focus:border-brand focus:ring-1 focus:ring-brand"
            />
          </div>

          <div className="flex justify-end space-x-2 pt-2 border-t border-hairline">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg border border-hairline text-xs font-semibold text-body hover:bg-canvas"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-1.5 rounded-lg bg-brand text-white text-xs font-semibold hover:bg-brand-hover disabled:opacity-50 inline-flex items-center"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 mr-1.5 animate-spin" />}
              Submit Rating
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
