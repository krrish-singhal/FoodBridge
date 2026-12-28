'use client'

import { useState } from 'react'
import { CheckCircle2, Star } from 'lucide-react'
import { VerifyOtpForm } from './VerifyOtpForm'
import { UploadProofForm } from './UploadProofForm'
import { RatingModal } from '@/components/RatingModal'

export function ProviderPickupActions({
  pickupId,
  matchId,
  ngoOrgId,
  ngoName,
  pickupStatus,
  hasProof,
}: {
  pickupId: string
  matchId: string
  ngoOrgId: string
  ngoName: string
  pickupStatus: string
  hasProof: boolean
}) {
  const [showRating, setShowRating] = useState(false)

  if (pickupStatus === 'SCHEDULED' || pickupStatus === 'ON_THE_WAY') {
    return (
      <div className="bg-canvas p-4 rounded-lg border border-hairline min-w-[280px]">
        <h5 className="text-xs font-bold uppercase tracking-wider text-body mb-2">Verify Handover OTP</h5>
        <VerifyOtpForm pickupId={pickupId} />
      </div>
    )
  }

  if (['PICKED_UP', 'DELIVERED', 'DISTRIBUTED'].includes(pickupStatus)) {
    return (
      <div className="flex flex-col items-end space-y-2 min-w-[220px]">
        <div className="flex items-center text-brand bg-sage px-3 py-1.5 rounded-lg border border-hairline">
          <CheckCircle2 className="w-4 h-4 mr-1.5 text-brand" />
          <span className="font-bold text-xs">Handover Verified</span>
        </div>

        <div className="flex items-center space-x-2">
          {!hasProof ? (
            <UploadProofForm pickupId={pickupId} />
          ) : (
            <span className="text-[11px] text-brand font-medium">Proof verified</span>
          )}

          <button
            onClick={() => setShowRating(true)}
            className="inline-flex items-center px-3 py-1.5 rounded-lg border border-hairline bg-warning-surface text-ochre-text text-xs font-semibold hover:bg-warning-surface"
          >
            <Star className="w-3.5 h-3.5 mr-1 text-ochre-text fill-current" />
            Rate NGO
          </button>
        </div>

        <RatingModal
          isOpen={showRating}
          onClose={() => setShowRating(false)}
          matchId={matchId}
          targetOrgId={ngoOrgId}
          targetOrgName={ngoName}
        />
      </div>
    )
  }

  return (
    <span className="text-xs font-semibold text-muted-ink bg-canvas px-2.5 py-1 rounded-md">
      {pickupStatus}
    </span>
  )
}
