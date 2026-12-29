'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { Star, Loader2, RefreshCw } from 'lucide-react'
import { updatePickupMilestone, regeneratePickupOtp } from './actions'
import { RatingModal } from '@/components/RatingModal'
import { toast } from 'sonner'

export function NgoPickupActions({
  pickupId,
  matchId,
  providerOrgId,
  providerName,
  pickupStatus,
  donationStatus,
  otpCode,
  isOtpUsed,
  existingRating = null,
}: {
  pickupId: string
  matchId: string
  providerOrgId: string
  providerName: string
  pickupStatus: string
  donationStatus: string
  otpCode?: string
  otpExpiresAt?: string
  isOtpUsed?: boolean
  existingRating?: number | null
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [regenerating, setRegenerating] = useState(false)
  const [activeOtp, setActiveOtp] = useState(otpCode)
  const [showRating, setShowRating] = useState(false)
  const [submittedRating, setSubmittedRating] = useState<number | null>(existingRating)

  useEffect(() => {
    setActiveOtp(otpCode)
  }, [otpCode])

  useEffect(() => {
    setSubmittedRating(existingRating)
  }, [existingRating])

  async function handleRegenerateOtp() {
    setRegenerating(true)
    try {
      const res = await regeneratePickupOtp(pickupId)
      if (res?.error) {
        toast.error(res.error)
      } else if (res?.otp) {
        setActiveOtp(res.otp)
        toast.success(`New OTP generated: ${res.otp}`)
        router.refresh()
      }
    } catch {
      toast.error('Failed to regenerate OTP')
    } finally {
      setRegenerating(false)
    }
  }

  async function handleMilestone(milestone: 'DELIVERED' | 'DISTRIBUTED') {
    setLoading(true)
    try {
      const res = await updatePickupMilestone(pickupId, milestone)
      if (res?.error) {
        toast.error(res.error)
      } else {
        toast.success(`Milestone updated: ${milestone}`)
      }
    } catch {
      toast.error('Failed to update milestone')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-end space-y-2 mt-3 sm:mt-0">
      {/* Active OTP Card for coordinator */}
      {activeOtp && !isOtpUsed && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center min-w-[210px]">
          <span className="text-[10px] font-bold uppercase tracking-wider text-emerald-800 block">
            Handover OTP (Share with Donor)
          </span>
          <span className="text-2xl font-mono font-extrabold text-emerald-900 tracking-widest block mt-0.5">
            {activeOtp}
          </span>
          <span className="text-[10px] text-emerald-600 font-medium block mt-0.5">
            Valid until verified or regenerated
          </span>
          <button
            type="button"
            onClick={handleRegenerateOtp}
            disabled={regenerating}
            className="mt-2 inline-flex items-center gap-1 rounded-md border border-emerald-300 bg-white px-2.5 py-1 text-[11px] font-semibold text-emerald-800 hover:bg-emerald-100 disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${regenerating ? 'animate-spin' : ''}`} />
            {regenerating ? 'Refreshing...' : 'Refresh / Regenerate OTP'}
          </button>
        </div>
      )}

      {/* Progress Milestones & Actions */}
      <div className="flex items-center space-x-2">
        {pickupStatus === 'PICKED_UP' && donationStatus !== 'DISTRIBUTED' && (
          <button
            onClick={() => handleMilestone('DELIVERED')}
            disabled={loading}
            className="inline-flex items-center px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-semibold hover:bg-emerald-700 disabled:opacity-50"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />}
            Confirm Delivered to Hub
          </button>
        )}

        {(donationStatus === 'DELIVERED' || pickupStatus === 'DELIVERED') && donationStatus !== 'DISTRIBUTED' && (
          <button
            onClick={() => handleMilestone('DISTRIBUTED')}
            disabled={loading}
            className="inline-flex items-center px-3 py-1.5 rounded-lg bg-teal-600 text-white text-xs font-semibold hover:bg-teal-700 disabled:opacity-50"
          >
            {loading && <Loader2 className="w-3.5 h-3.5 mr-1 animate-spin" />}
            Confirm Distributed to Beneficiaries
          </button>
        )}

        {/* Rating Button if Handover or Delivery is complete */}
        {['PICKED_UP', 'DELIVERED', 'DISTRIBUTED'].includes(donationStatus) && (
          submittedRating !== null ? (
            <button
              type="button"
              disabled
              className="inline-flex items-center px-3 py-1.5 rounded-lg border border-gray-200 bg-gray-100 text-gray-500 text-xs font-semibold cursor-not-allowed"
            >
              <Star className="w-3.5 h-3.5 mr-1 text-amber-400 fill-current" />
              Rating Submitted ({submittedRating}★)
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setShowRating(true)}
              className="inline-flex items-center px-3 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-semibold hover:bg-amber-100 cursor-pointer"
            >
              <Star className="w-3.5 h-3.5 mr-1 text-amber-500 fill-current" />
              Rate Donor
            </button>
          )
        )}
      </div>

      <RatingModal
        isOpen={showRating}
        onClose={() => setShowRating(false)}
        onSuccess={(score) => setSubmittedRating(score)}
        matchId={matchId}
        targetOrgId={providerOrgId}
        targetOrgName={providerName}
      />
    </div>
  )
}
